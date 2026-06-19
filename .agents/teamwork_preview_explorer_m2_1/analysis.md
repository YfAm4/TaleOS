# WebSocket Integration & Verification Strategy

This document outlines the detailed implementation strategy for enhancing the TaleOS FastAPI backend to support dynamic, multi-client WebSockets with dice-rolling commands, chat routing, and graceful disconnect handling. It also provides the design and code for a programmatic verification script (`backend/test_ws.py`).

---

## 1. Current State Analysis

The existing `backend/main.py` defines a basic WebSocket route `/ws/{client_id}` and a simple connection tracker `ConnectionManager`:

*   **`ConnectionManager`**:
    *   Tracks active connections in a dictionary `self.active_connections: dict[str, WebSocket]`.
    *   Accepts connections and stores them by `client_id`.
    *   Supports deleting connections by `client_id` and sending a personal text message to a specific client.
    *   **Limitation**: Lacks broadcast capabilities, which are essential for routing chat messages and command results to other participants.
*   **WebSocket Route (`/ws/{client_id}`)**:
    *   Accepts the socket, registers it with the manager.
    *   Enters an infinite loop receiving messages as text.
    *   Echos the received text back to the sender with a `"Server received: {data}"` prefix.
    *   Disconnects cleanly when `WebSocketDisconnect` is caught.
    *   **Limitation**: Does not broadcast join/leave notifications, does not parse commands, and does not route messages to other clients.

---

## 2. Proposed Enhancements

To support interactive RPG sessions, the backend must be upgraded to act as a chat/action router.

### A. Enhanced `ConnectionManager`
1.  **Broadcast capability (`broadcast`)**: Iterate through all active socket connections and send text messages. Use exception handling (`try-except`) for each connection to avoid single-client failures from interrupting broadcasts to other clients.
2.  **Lifecycle Notifications**: Broadcast messages automatically when clients connect and disconnect (e.g., `"Client {client_id} joined the session."` and `"Client {client_id} left the session."`).

### B. Command Parser: Dice Rolls (`/roll`)
1.  **Command Detection**: Check if the stripped input starts with `/roll`.
2.  **Regular Expression Matching**: Parse command parameters using:
    ```regex
    ^/roll\s+(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$
    ```
    *   `Group 1`: Number of dice ($N$)
    *   `Group 2`: Number of sides per die ($S$)
    *   `Group 3`: Modifier sign (`+` or `-`)
    *   `Group 4`: Modifier value ($M$)
3.  **Abuse Prevention (Constraints)**:
    *   To prevent CPU exhaustion (e.g., a client sending `/roll 1000000d1000000`), enforce limits:
        *   Number of dice ($N$): Max 100.
        *   Sides per die ($S$): Max 1000.
    *   If constraints are violated, send a personal error message back to the sender.
4.  **Roll Evaluation**:
    *   Generate $N$ random integers between $1$ and $S$.
    *   Apply the modifier if present.
    *   Format a message showing both the individual results and the total sum.
    *   Broadcast the final roll result to all connected clients.
5.  **Invalid Formats**: If the input starts with `/roll` but does not match the regex, reply with a personal error message clarifying the syntax: `"Error: Invalid roll format. Use /roll NdS[+-]M (e.g., /roll 1d20 or /roll 2d6+4)"`.

### C. Chat Routing
*   If the message is not a `/roll` command, prefix the message with the sender's identity (e.g., `"Client {client_id}: {data}"`) and broadcast it to all connected clients.

---

## 3. Implementation Code Proposals

### A. Proposed changes to `backend/main.py`

Below is the proposed implementation logic for `backend/main.py`.

```python
import re
import random
from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
import database
from models import UserLogin, GameAction, WebSocketMessage, CharacterCreate, CharacterResponse
from fastapi.middleware.cors import CORSMiddleware
from typing import List

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database on startup
    database.init_db()
    yield

app = FastAPI(title="TaleOS Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
        # Broadcast connection event
        await self.broadcast(f"Client {client_id} joined the session.")

    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            del self.active_connections[client_id]

    async def send_personal_message(self, message: str, client_id: str):
        if client_id in self.active_connections:
            await self.active_connections[client_id].send_text(message)

    async def broadcast(self, message: str):
        # Create static list to prevent dictionary mutation errors during iteration
        for connection in list(self.active_connections.values()):
            try:
                await connection.send_text(message)
            except Exception:
                # Silently handle disconnected/stale sockets during broadcast
                pass

manager = ConnectionManager()

@app.post("/login")
async def login(user: UserLogin):
    if database.authenticate_user(user.username, user.pin):
        character = database.get_character(user.username)
        return {"status": "success", "character": character}
    raise HTTPException(status_code=401, detail="Invalid username or PIN")

@app.get("/characters/{username}", response_model=List[CharacterResponse])
async def get_characters(username: str):
    characters = database.get_characters_by_user(username)
    return characters

@app.post("/characters")
async def create_character(character: CharacterCreate):
    if not database.authenticate_user(character.username, character.pin):
        raise HTTPException(status_code=401, detail="Invalid username or PIN")
    char_id = database.create_character(character.dict())
    return {"status": "success", "character_id": char_id}

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await manager.connect(websocket, client_id)
    try:
        while True:
            data = await websocket.receive_text()
            data = data.strip()
            if not data:
                continue

            if data.startswith("/roll"):
                # Matches format: /roll NdS [+-] M
                match = re.match(r"^/roll\s+(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$", data)
                if match:
                    num_dice = int(match.group(1))
                    sides = int(match.group(2))
                    sign = match.group(3)
                    mod = int(match.group(4)) if match.group(4) else 0

                    # Safety check limits
                    if num_dice <= 0 or num_dice > 100 or sides <= 0 or sides > 1000:
                        await manager.send_personal_message(
                            "Error: Dice roll limit exceeded. Max 100 dice and 1000 sides.",
                            client_id
                        )
                        continue

                    # Execute rolls
                    rolls = [random.randint(1, sides) for _ in range(num_dice)]
                    sum_rolls = sum(rolls)
                    
                    if sign == "+":
                        total = sum_rolls + mod
                        mod_str = f" + {mod}"
                    elif sign == "-":
                        total = sum_rolls - mod
                        mod_str = f" - {mod}"
                    else:
                        total = sum_rolls
                        mod_str = ""
                    
                    roll_details = f"[{', '.join(map(str, rolls))}]" if num_dice > 1 else str(rolls[0])
                    result_msg = f"Client {client_id} rolled {num_dice}d{sides}{mod_str}: {roll_details}{mod_str} = {total}"
                    await manager.broadcast(result_msg)
                else:
                    await manager.send_personal_message(
                        "Error: Invalid roll format. Use /roll NdS[+-]M (e.g., /roll 1d20 or /roll 2d6+4)",
                        client_id
                    )
            else:
                # Standard chat routing
                await manager.broadcast(f"Client {client_id}: {data}")

    except WebSocketDisconnect:
        manager.disconnect(client_id)
        await manager.broadcast(f"Client {client_id} left the session.")
```

---

## 4. Programmatic Verification Script Design

To verify this implementation, we will create `backend/test_ws.py`. This script will launch the FastAPI backend in a background subprocess, connect multiple clients, and assert that messaging, commands, error messages, and disconnects work correctly.

### Features of the Test Script:
1.  **Automated Server Management**: Spawns `uvicorn` using `subprocess.Popen` on a test port (`8002`) and shuts it down in a `finally` block to prevent port locking.
2.  **Concurrency Testing**: Uses `asyncio` to manage two parallel client connections.
3.  **Broadcast Assertion**: Verifies that client 1 is notified when client 2 connects/disconnects, and when client 2 sends chat or rolls.
4.  **Error Isolation Assertion**: Verifies that if a client sends an invalid command, only that client receives the error response, and other clients remain unaffected.

### Proposed Code for `backend/test_ws.py`:

```python
import asyncio
import subprocess
import time
import socket
import sys
import websockets
import re
import os

PORT = 8002
WS_URL = f"ws://127.0.0.1:{PORT}/ws"

def is_port_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(('127.0.0.1', port)) == 0

async def run_tests():
    print("Connecting Client 1...")
    async with websockets.connect(f"{WS_URL}/client_1") as ws1:
        # Assert join notification for Client 1
        msg1 = await ws1.recv()
        assert "client_1 joined" in msg1, f"Expected join message, got: {msg1}"
        print("Client 1 connected.")

        print("Connecting Client 2...")
        async with websockets.connect(f"{WS_URL}/client_2") as ws2:
            # Assert join notification for Client 2
            msg2 = await ws2.recv()
            assert "client_2 joined" in msg2, f"Expected join message, got: {msg2}"

            # Client 1 should see Client 2 join
            msg1_join = await ws1.recv()
            assert "client_2 joined" in msg1_join, f"Client 1 did not receive Client 2 join notification: {msg1_join}"
            print("Client 2 connected. Join broadcast verified.")

            # 1. Test standard chat message broadcast
            print("Testing chat message routing...")
            await ws1.send("Hello everyone!")
            
            res1 = await ws1.recv()
            res2 = await ws2.recv()
            assert "Client client_1: Hello everyone!" in res1, f"Unexpected message on client 1: {res1}"
            assert "Client client_1: Hello everyone!" in res2, f"Unexpected message on client 2: {res2}"
            print("Chat broadcast verified.")

            # 2. Test valid /roll command
            print("Testing /roll 2d6+4 command broadcast...")
            await ws1.send("/roll 2d6+4")
            roll_res1 = await ws1.recv()
            roll_res2 = await ws2.recv()
            
            # Pattern: Client client_1 rolled 2d6 + 4: [x, y] + 4 = z
            pattern = r"Client client_1 rolled 2d6 \+ 4: \[\d+, \d+\] \+ 4 = \d+"
            assert re.search(pattern, roll_res1), f"Unexpected roll format on client 1: {roll_res1}"
            assert re.search(pattern, roll_res2), f"Unexpected roll format on client 2: {roll_res2}"
            print("Valid roll command verified.")

            # 3. Test invalid /roll command error isolation
            print("Testing invalid /roll format routing...")
            await ws2.send("/roll invalid_input")
            err_res2 = await ws2.recv()
            assert "Error: Invalid roll format" in err_res2, f"Expected error message on client 2, got: {err_res2}"
            
            # Verify that client 1 did NOT receive the error message
            try:
                msg_ignored = await asyncio.wait_for(ws1.recv(), timeout=0.2)
                assert False, f"Client 1 should not receive error message meant for Client 2, got: {msg_ignored}"
            except asyncio.TimeoutError:
                pass # Success: Client 1 did not receive it
            print("Invalid roll error isolation verified.")

            # 4. Test limits check
            print("Testing dice roll bounds enforcement...")
            await ws1.send("/roll 200d6")
            err_res1 = await ws1.recv()
            assert "Error: Dice roll limit exceeded" in err_res1, f"Expected limit warning, got: {err_res1}"
            print("Dice limits verified.")

        # Client 2 goes out of scope (disconnects)
        print("Testing graceful disconnect notification...")
        leave_msg = await ws1.recv()
        assert "client_2 left" in leave_msg, f"Expected leave message, got: {leave_msg}"
        print("Graceful disconnect broadcast verified.")

    print("\nAll WebSocket integration tests passed successfully!")

def main():
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    print(f"Starting FastAPI server in {backend_dir} on port {PORT}...")
    
    # Run uvicorn as a subprocess in backend directory
    server_process = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", str(PORT)],
        cwd=backend_dir,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE
    )

    # Wait for the port to open (up to 6 seconds)
    retries = 30
    while retries > 0:
        if is_port_open(PORT):
            break
        time.sleep(0.2)
        retries -= 1
    else:
        print("Error: Could not start FastAPI server (timeout).")
        server_process.terminate()
        sys.exit(1)

    try:
        asyncio.run(run_tests())
    except Exception as e:
        print(f"Tests failed: {e}")
        sys.exit(1)
    finally:
        print("Stopping test FastAPI server...")
        server_process.terminate()
        server_process.wait()

if __name__ == "__main__":
    main()
```

---

## 5. Verification Plan

After implementation, the developer should:
1.  Run the tests by running the command:
    ```bash
    python backend/test_ws.py
    ```
2.  Review console outputs to ensure that all 4 assertion phases (Connection, Chat Routing, Commands, and Disconnects) complete successfully and print `All WebSocket integration tests passed successfully!`.

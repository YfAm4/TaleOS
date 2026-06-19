# Handoff Report — Milestone 2 WebSockets Investigation

## 1. Observation
I investigated the following files and directories:

*   **`backend/main.py`** (Lines 23-39, 60-70):
    ```python
    class ConnectionManager:
        def __init__(self):
            self.active_connections: dict[str, WebSocket] = {}

        async def connect(self, websocket: WebSocket, client_id: str):
            await websocket.accept()
            self.active_connections[client_id] = websocket

        def disconnect(self, client_id: str):
            if client_id in self.active_connections:
                del self.active_connections[client_id]

        async def send_personal_message(self, message: str, client_id: str):
            if client_id in self.active_connections:
                await self.active_connections[client_id].send_text(message)

    manager = ConnectionManager()
    ...
    @app.websocket("/ws/{client_id}")
    async def websocket_endpoint(websocket: WebSocket, client_id: str):
        await manager.connect(websocket, client_id)
        try:
            while True:
                data = await websocket.receive_text()
                # Basic echo for now
                await manager.send_personal_message(f"Server received: {data}", client_id)
        except WebSocketDisconnect:
            manager.disconnect(client_id)
    ```
*   **`frontend/src/components/GameUI.jsx`** (Lines 14-25, 62-64):
    ```javascript
    const wsUrl = `ws://127.0.0.1:8000/ws/user_1`;
    const ws = new WebSocket(wsUrl);
    ...
    ws.onmessage = (event) => {
      setLogs(prev => [...prev, { type: 'system', text: event.data }]);
    };
    ...
    if (bottomRef.current.ws && bottomRef.current.ws.readyState === WebSocket.OPEN) {
      bottomRef.current.ws.send(input);
    }
    ```
*   **`backend/requirements.txt`** (Line 3):
    ```text
    websockets
    ```

---

## 2. Logic Chain
1.  **Requirement 1 (Message Exchange Protocol)**: Since `GameUI.jsx` (Lines 62-64) calls `ws.send(input)` with raw text inputs and `ws.onmessage` expects raw text strings to print directly (Lines 23-25), the WebSocket communication must exchange plain strings rather than complex nested JSON packages.
2.  **Requirement 2 (Routing & Broadcasting)**: Currently, `ConnectionManager` (Lines 23-39) can only send messages back to the originator. For chat and roll results to be visible to all users, `ConnectionManager` needs a `broadcast` method that iterates through all connections and sends the text.
3.  **Requirement 3 (Graceful Disconnects)**: In `websocket_endpoint` (Lines 68-69), catching `WebSocketDisconnect` only deletes the connection. We need to append a broadcast call inside the handler (e.g. `await manager.broadcast(...)`) so other active clients are notified.
4.  **Requirement 4 (Command Parsing)**: To evaluate `/roll` commands, we need a regex like `^/roll\s+(\d+)d(\d+)(?:\s*([+-])\s*(\d+))?$` to parse standard D&D dice specifications ($NdS$ or $NdS \pm M$), validate limits to avoid denial-of-service CPU loops, roll using `random.randint`, and broadcast results.
5.  **Requirement 5 (Verification Script)**: Since `websockets` is listed in `requirements.txt`, we can use the `websockets` library inside a test script (`backend/test_ws.py`) to spin up `uvicorn` as a background process and simulate multiple concurrent client socket sessions programmatically.

---

## 3. Caveats
*   The implementation assumes uvicorn is ran in an environment where standard packages (`websockets`, `fastapi`, `uvicorn`) are installed.
*   The tests use a fixed port `8002` for verification to avoid colliding with any running servers on `8000`. If port `8002` is in use, the test server startup will fail.

---

## 4. Conclusion
The backend is ready to support WebSocket-based chat and dice rolls. We should:
1.  Extend `ConnectionManager` with a `broadcast` method.
2.  Add regex-based `/roll` parsing, evaluation, and safety constraint validations to the WebSocket handler.
3.  Implement join/leave broadcasts in the endpoint lifecycle.
4.  Write `backend/test_ws.py` to spawn the server and run programmatic assertions using `asyncio` and `websockets` client connections.

Detailed designs and code blueprints are saved in `analysis.md` in the working directory.

---

## 5. Verification Method
1.  Apply the proposed changes to `backend/main.py`.
2.  Create `backend/test_ws.py`.
3.  Execute the test script in the backend virtualenv:
    ```bash
    python backend/test_ws.py
    ```
4.  The test verifies successful socket Handshake, Chat Routing, `/roll` command outputs, Invalid command error isolation, and Disconnect messages. The presence of the terminal line `All WebSocket integration tests passed successfully!` verifies compliance.

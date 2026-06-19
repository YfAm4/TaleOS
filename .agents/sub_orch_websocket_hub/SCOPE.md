# Scope: FastAPI WebSocket Hub (M2)

## Goal
- Enhance the FastAPI backend (`backend/main.py`) to provide a robust WebSocket endpoint `/ws/{client_id}` for real-time bidirectional communication.
- Create a test script (`backend/test_ws.py`) to programmatically verify the WebSocket endpoint connection, handshake, and messaging.

## Requirements
- **WebSocket Endpoint `/ws/{client_id}`**:
  - Accept incoming connections and manage them.
  - On open: send a handshake welcome message, e.g. `{"type": "system", "text": "Connection established."}`.
  - Handle incoming messages (either plain text or JSON format).
  - Interpret `/roll` commands (e.g. `/roll d20`, `/roll 2d6`) and return a parsed roll outcome with dice value, dice type, and total.
  - Support basic chat echo or engine routing (e.g., if a combat roll is simulated, return expected results).
  - Gracefully handle disconnects without crashing the server.
- **Verification Script `backend/test_ws.py`**:
  - Connect to the FastAPI WebSocket endpoint using the `websockets` python library or `asyncio`.
  - Receive the handshake welcome message.
  - Send a test message (e.g., a roll command or chat text) and verify the response is received successfully.
  - Output verification results and exit with code 0 on success.

## Verification Criteria
- Starting the FastAPI server via `uvicorn main:app --port 8000` and executing `python backend/test_ws.py` completes without errors and logs a successful connection handshake.

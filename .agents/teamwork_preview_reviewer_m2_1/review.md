## Review Summary

**Verdict**: REQUEST_CHANGES

The implementation of the WebSocket endpoint and the corresponding test script in Milestone 2 are functionally correct under happy path scenarios, and all integration tests pass. However, there are critical correctness and robustness issues related to error handling, connection leak vulnerabilities, and state corruption that must be resolved before approval.

---

## Findings

### [Critical] Finding 1: AttributeError Crash on JSON Payloads with Non-Dict or Null "data" Fields

- **What**: An uncaught `AttributeError` exception is raised when parsing certain JSON structures.
- **Where**: `backend/main.py`, line 91:
  ```python
  extracted_text = parsed_json.get("text") or parsed_json.get("message") or parsed_json.get("data", {}).get("text") or parsed_json.get("data", {}).get("message")
  ```
- **Why**: The expression uses `parsed_json.get("data", {})` to get the value of `"data"`, falling back to `{}` if the key is missing. However, if the key `"data"` is present but is not a dictionary (e.g., it is a string `"hello"`, a list, or `None`), the method returns that value. Calling `.get("text")` or `.get("message")` on a string, list, or `NoneType` object raises an `AttributeError`. Because this exception is not caught, it propagates out of the websocket endpoint and abruptly terminates the connection handler.
- **Suggestion**: Ensure that the value of `"data"` is actually a dictionary before attempting to call `.get()` on it. For example:
  ```python
  data_field = parsed_json.get("data")
  extracted_text = (
      parsed_json.get("text")
      or parsed_json.get("message")
      or (data_field.get("text") or data_field.get("message") if isinstance(data_field, dict) else None)
  )
  ```

---

### [Major] Finding 2: WebSocket Connection Leak on Uncaught Exceptions

- **What**: Connection cleanup is not guaranteed when the connection handler exits due to uncaught exceptions.
- **Where**: `backend/main.py`, lines 77-80 and 140-143
- **Why**: `manager.disconnect(client_id)` is only called inside the `except WebSocketDisconnect:` block. If the message loop exits due to any other exception (such as the `AttributeError` described in Finding 1, or network-related `ConnectionResetError` / `OSError`), the exception bypasses the catch block. The connection handler exits, but the dead WebSocket remains registered in `manager.active_connections`. This causes a memory leak and degrades broadcast performance.
- **Suggestion**: Wrap the connection process and message loop in a `try...finally` block to guarantee that the connection is cleaned up:
  ```python
  @app.websocket("/ws/{client_id}")
  async def websocket_endpoint(websocket: WebSocket, client_id: str):
      try:
          await manager.connect(websocket, client_id)
          while True:
              data = await websocket.receive_text()
              # ... message processing ...
      except WebSocketDisconnect:
          pass
      finally:
          manager.disconnect(client_id)
          await manager.broadcast(f"Client {client_id} left the session.")
  ```

---

### [Major] Finding 3: Connection State Corruption on Client ID Collision

- **What**: Duplicate client connections can corrupt active connection tracking.
- **Where**: `backend/main.py`, lines 32-34 and 40-42
- **Why**: When a new connection is accepted with a `client_id` that is already active, the new connection overwrites the old entry in `self.active_connections`. If the old socket subsequently disconnects, its handler calls `manager.disconnect(client_id)`, which deletes the `client_id` key. This deletes the connection reference for the *new* socket from the active connections dictionary, leaving the new socket active but isolated from receiving broadcasts.
- **Suggestion**: In `manager.connect`, check if `client_id` is already in `self.active_connections`. If it is, either explicitly close the old connection before registering the new one, or reject the new connection.

---

### [Minor] Finding 4: PEP 8 Violations (Imports and Blank Lines)

- **What**: Non-compliance with PEP 8 import grouping and formatting guidelines.
- **Where**: `backend/main.py` and `backend/test_ws.py`
- **Why**:
  - Standard library imports, third-party library imports, and local application imports are mixed together instead of being grouped separately.
  - In `backend/main.py`, top-level functions are separated by only 1 blank line instead of 2.
  - Many lines exceed the PEP 8 recommended 79-character limit (e.g., line 91 in `backend/main.py` is 178 characters).
- **Suggestion**: Group imports by standard library, third-party, and local imports, separated by blank lines. Use an auto-formatter like `black` and a linter like `flake8` to enforce line length limits and spacing conventions.

---

## Verified Claims

- **WebSocket Connection Handshake** → verified by running `backend/test_ws.py` → **PASS**
  - Logs: `Client 1 welcome handshake verified.`, `Client 2 welcome handshake verified.`
  - The server correctly sends the handshake welcome message `{"type": "system", "text": "Connection established."}`.
- **Connection and Disconnection Broadcasts** → verified by running `backend/test_ws.py` → **PASS**
  - Logs: `Client 1 connection broadcast verified.`, `Client 2 connection broadcast verified.`, `Graceful disconnect broadcast verified.`
- **Chat and JSON Message Routing** → verified by running `backend/test_ws.py` → **PASS**
  - Logs: `Chat broadcast verified.`, `JSON chat routing verified.`
- **Dice Roll Command Parsing (/roll)** → verified by running `backend/test_ws.py` → **PASS**
  - Logs: `Valid roll command with modifiers verified.`, `Valid roll command without modifiers verified.`
- **Invalid Roll Command Error Isolation** → verified by running `backend/test_ws.py` → **PASS**
  - Logs: `Invalid roll error isolation verified.`
  - Only the client sending the invalid command receives the error message; other clients do not.
- **Dice roll and sides bounds enforcement** → verified by running `backend/test_ws.py` → **PASS**
  - Logs: `Dice limits verified.`, `Dice sides limits verified.`
  - The limits of maximum 100 dice and 1000 sides are correctly enforced.

---

## Coverage Gaps

- **Non-dict/Null `"data"` Payload Test** — risk level: **HIGH** — recommendation: **Investigate/Add tests**
  - The current test suite does not send payloads with non-dict or null `"data"` values, which allowed the `AttributeError` bug to go unnoticed.
- **Client ID Collision Test** — risk level: **MEDIUM** — recommendation: **Investigate/Add tests**
  - The behavior of duplicate connections is not covered by the current integration tests.
- **Concurrency & Load testing** — risk level: **LOW** — recommendation: **Accept risk**
  - Multiple simultaneous active connections and broadcast latency are not tested.

---

## Unverified Items

- None. All requirements defined in `SCOPE.md` were covered by the test assertions and executed during verification.

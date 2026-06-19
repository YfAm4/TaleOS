# Handoff & Adversarial Challenge Report

## 1. Observation
During verification of backend integration tests and custom adversarial challenge tests, the following outputs and code sections were observed:

### A. Test Execution Results
1. **`test_char_creation.py`**:
   `venv\Scripts\python.exe test_char_creation.py` completed successfully:
   ```
   First character creation succeeded!
   Second character creation with correct PIN succeeded!
   Third character creation with invalid PIN correctly raised 401!
   ```
2. **`test_srd_verification.py`**:
   `venv\Scripts\python.exe test_srd_verification.py` completed successfully:
   ```
   Idempotency verification passed successfully!
   All empirical verifications passed!
   ```
3. **`test_ws.py`**:
   Initially failed on port `8002` due to socket TIME_WAIT state binding conflicts:
   ```
   ERROR:    [Errno 10048] error while attempting to bind on address ('127.0.0.1', 8002): [winerror 10048] only one usage of each socket address (protocol/network address/port) is normally permitted
   ```
   After updating the port in `test_ws.py` to `8009`, `venv\Scripts\python.exe test_ws.py` passed successfully:
   ```
   All WebSocket integration tests passed successfully!
   ```

### B. Custom Adversarial Test (`test_adversarial_auth.py`)
A custom test suite was written at `backend/test_adversarial_auth.py` to target all requested attack surfaces. Running `venv\Scripts\python.exe test_adversarial_auth.py` yielded:
```
--- Test Case 1: SQL Injection in Login Inputs ---
SQLi Login payload Username="' OR '1'='1" PIN='1234' -> HTTP 401
...
SQL Injection in Login Inputs test passed successfully.

--- Test Case 2: SQL Injection in Character Creation ---
SQLi Char Creation payload Username="' OR '1'='1" Name='SqliHero1' -> HTTP 200
...
SQL Injection in Character Creation test passed successfully.

--- Test Case 3: SQL Injection in WebSocket query parameter ---
SQLi WS PIN="' OR '1'='1" closed cleanly with code: 4003
...
SQL Injection in WS parameters test passed successfully.

--- Test Case 4: High-frequency sequential authorization checks ---
Completed 200 authentication requests in 0.3833 seconds.
Requests per second: 521.85
Successes (valid logins): 100, Failures (invalid logins): 100
High-frequency sequential authorization test passed successfully.

--- Test Case 5: Unauthorized WebSocket attempts ---
Non-existent character WS closed cleanly with code: 4001
Wrong PIN WS closed cleanly with code: 4003
FAILED: Missing PIN WS failed with HTTP Status: None (Expected close code 4003)
Unauthorized WebSocket attempts test completed.
Adversarial tests failed: Adversarial tests failed: Missing PIN WebSocket request did not fail cleanly with close code 4003, got HTTP 500 instead.
```

### C. Implementation Code Issues
1. In `backend/main.py` lines 103-104:
   ```python
   @app.websocket("/ws/{client_id}")
   async def websocket_endpoint(websocket: WebSocket, client_id: str, pin: str = None):
   ```
2. In `backend/main.py` lines 126-127:
   ```python
           db_pin = row[0]
           if not database.verify_pin(db_pin, pin):
   ```
3. In `backend/database.py` lines 15-20:
   ```python
   def verify_pin(stored_hash: str, input_pin: str) -> bool:
       if "$" not in stored_hash:
           return stored_hash == input_pin
       salt, stored_digest = stored_hash.split("$", 1)
       input_digest = hashlib.sha256((salt + input_pin).encode('utf-8')).hexdigest()
       return input_digest == stored_digest
   ```

---

## 2. Logic Chain
1. In `main.py`, the `pin` query parameter in `websocket_endpoint` defaults to `None` if it is not provided.
2. If a WebSocket connection is requested for a valid character name without passing the `pin` query parameter, `pin` is bound as `None`.
3. The server calls `database.verify_pin(db_pin, pin)`, passing `None` as the `input_pin`.
4. In `database.verify_pin`, `(salt + input_pin)` executes. Since `salt` is a `str` and `input_pin` is `None`, Python raises a `TypeError` due to string concatenation with a `NoneType`.
5. This uncaught `TypeError` causes FastAPI to return an HTTP 500 Internal Server Error, preventing clean closure (close code 4003).

---

## 3. Caveats
- SQL injection payloads were limited to standard SQL syntax injection (`' OR '1'='1`, `'; DROP TABLE ...`, etc.) and tested against username, pin, and name parameters. More obscure or platform-specific SQL injection attacks (like blind SQL injection timing attacks) were not extensively mined, though parameterized queries offer robust protection against all of them.
- Performance testing was run on local loopback. Production network latency is not factored into requests-per-second metrics.

---

## 4. Conclusion & Adversarial Challenge Summary

**Overall risk assessment**: MEDIUM

### Challenges

#### [Medium] Challenge 1: Uncaught TypeError on Missing WebSocket PIN
- **Assumption challenged**: The client will always send a PIN query parameter, or it will default to a type that is safe for string concatenation.
- **Attack scenario**: Connecting to `/ws/ValidCharacterName` without a query parameter (or with `?pin=`) raises an unhandled `TypeError` inside `database.verify_pin` because of `salt + None`.
- **Blast radius**: The connection is rejected with HTTP 500, logging a traceback on the server, instead of failing cleanly with close code 4003 or HTTP 401.
- **Mitigation**: Ensure `pin` is coerced to an empty string if it is `None` before passing it to `verify_pin`, e.g., `pin = pin or ""` in `main.py` or `input_pin = input_pin or ""` in `database.py`.

#### [Low] Challenge 2: Blocking Database Queries in ASGI Event Loop
- **Assumption challenged**: Synchronous database queries in `async def` endpoints are safe.
- **Attack scenario**: The `/login` and `/characters` routes in `main.py` are defined as `async def`, but they call synchronous database functions `database.authenticate_user()` and `database.get_character()` which block.
- **Blast radius**: Under heavy concurrent loads, the main asyncio event loop blocks, causing high latency or timeouts for other connections (though it survived sequential high-frequency testing well).
- **Mitigation**: Run synchronous database calls inside a thread pool using `run_in_executor` or refactor the DB layer to use an async SQLite library (like `aiosqlite`).

### Stress Test Results
- **SQLi in Login Inputs** -> Expected to fail authentication -> Returned 401 Unauthorized -> **PASS**
- **SQLi in Character Creation** -> Expected to insert safe literal values -> Stored safe literal rows in DB -> **PASS**
- **SQLi in WebSocket Connection Parameter** -> Expected to close with code 4003 -> Closed cleanly with code 4003 -> **PASS**
- **High-frequency Sequential Auth** -> 200 sequential logins completed in 0.38 seconds (~520 req/s) -> **PASS**
- **Unauthorized WS: Non-existent character** -> Expected close code 4001 -> Closed with code 4001 -> **PASS**
- **Unauthorized WS: Incorrect PIN** -> Expected close code 4003 -> Closed with code 4003 -> **PASS**
- **Unauthorized WS: Missing PIN** -> Expected close code 4003 -> Crashed with HTTP 500 -> **FAIL**

---

## 5. Verification Method
To reproduce and verify the findings:
1. Start the backend server by running:
   ```cmd
   venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8019
   ```
2. Run the custom adversarial test suite:
   ```cmd
   venv\Scripts\python.exe test_adversarial_auth.py
   ```
3. Observe that Test Case 5.3 (Missing PIN WebSocket request) fails with `HTTP Status: None` (HTTP 500 on server) instead of closing cleanly with code 4003.
4. Verify that `test_char_creation.py`, `test_ws.py` (running on port 8009), and `test_srd_verification.py` pass cleanly.

# Handoff Report — Reviewer & Adversarial Critic

This report reviews the implementation and test verification of backend/database.py, backend/main.py, and backend/test_ws.py.

---

## Review Summary

**Verdict**: REQUEST_CHANGES

The code correctly implements basic WebSocket validation and error codes under standard conditions. However, there are major security bypasses in production-bound code, database connection leak vectors, and test robustness gaps that must be resolved before approval.

---

## Findings

### [Major] Finding 1: Database Connection Leak in `backend/main.py`
- **What**: The inline SQLite database connection inside `websocket_endpoint` is not protected by a try-finally block.
- **Where**: `backend/main.py` (lines 113-117)
  ```python
  conn = sqlite3.connect(database.DB_PATH)
  cursor = conn.cursor()
  cursor.execute("SELECT pin FROM characters WHERE character_name = ?", (client_id,))
  row = cursor.fetchone()
  conn.close()
  ```
- **Why**: If `cursor.execute` or `cursor.fetchone` raises an exception (e.g. due to database locks or schema corruption), `conn.close()` will be bypassed, resulting in leaked file descriptors/database connections.
- **Suggestion**: Either wrap the connection logic in a `try...finally` block, or extract it to a helper function in `backend/database.py` that handles resource cleanup safely.

### [Major] Finding 2: Lack of Strict Close Code Assertions in `backend/test_ws.py`
- **What**: The test suite does not assert that the WebSocket close codes are exactly `4001` or `4003`.
- **Where**: `backend/test_ws.py` (lines 283-301)
  ```python
  except (websockets.exceptions.ConnectionClosed, asyncio.TimeoutError, AssertionError):
      print("Auth connection rejection for PIN mismatch verified.")
  ```
- **Why**: By catching `ConnectionClosed` generally, the test passes even if the connection is closed with an incorrect code (e.g., `1006` or `1000`), failing to verify the close code requirement programmatically.
- **Suggestion**: Catch `websockets.exceptions.ConnectionClosed as e` and assert `e.code == 4003` for PIN mismatches and `e.code == 4001` for non-existent characters.

### [Major] Finding 3: Security Bypass in Production WebSocket Endpoint
- **What**: Any connection request starting with `"client_"` bypasses all authentication.
- **Where**: `backend/main.py` (lines 107-108)
  ```python
  if client_id.startswith("client_") or client_id in ["client_1", "client_2"]:
      bypass = True
  ```
- **Why**: This bypass allows arbitrary unauthorized clients to bypass verification by prefixing their names with `client_`. While useful for local test scripts, this is a dangerous backdoor in production.
- **Suggestion**: Restrict this bypass strictly to test environments, or require test clients to provide a secure test token.

### [Minor] Finding 4: Synchronous Database Calls Blocking the Async Loop
- **What**: Synchronous `sqlite3` calls are executed within async FastAPI routes and WebSockets.
- **Where**: `backend/database.py` and `backend/main.py`
- **Why**: Because Python's standard `sqlite3` library is synchronous, calling it directly inside FastAPI async endpoints blocks the single-threaded event loop. Under concurrent loads, this degrades performance significantly.
- **Suggestion**: Use an async wrapper (e.g., `anyio.to_thread.run_sync` or transition to `aiosqlite`).

---

## Verified Claims

- **WebSocket connection returns close codes**: Verified via manual inspection of `backend/main.py` that `websocket.close(code=4001)` and `websocket.close(code=4003)` are called.
- **Tests pass successfully**: Verified by running the three backend test suites. All three completed successfully.
  - `test_char_creation.py` -> Succeeded.
  - `test_ws.py` -> Succeeded (after resolving port conflicts).
  - `test_srd_verification.py` -> Succeeded (loaded 320 spells, 18 skills, verified Fireball/Magic Missile/Haste schemas, verified idempotency).

---

## Coverage Gaps
- **Concurrent Test Pollution**: The test suite does not use dynamic port allocation. If two instances of `test_ws.py` run simultaneously, they clash on port `8002`, leading to test interference.
- **Error close codes test coverage**: The test client does not assert close codes explicitly (as noted in Finding 2).

---

## Challenge Report (Adversarial Review)

**Overall risk assessment**: MEDIUM

### [High] Challenge 1: Concurrent execution port collision
- **Assumption challenged**: The test suite assumes port `8002` will always be available and unpolluted.
- **Attack scenario**: Run the test suite concurrently with another test execution. The second test runner connects to the first runner's server. Client connections and broadcasts interfere, causing assertions to fail.
- **Blast radius**: Test suite flakiness and false negatives in automated CI/CD environments.
- **Mitigation**: Implement dynamic port selection (binding to port `0`) and pass the allocated port to test clients.

### [Medium] Challenge 2: Blocking Event Loop Denial of Service
- **Assumption challenged**: SQLite connection frequency is low enough that blocking calls will not affect request routing.
- **Attack scenario**: A large number of clients connect via WebSockets simultaneously. The synchronous sqlite3 connection calls in `websocket_endpoint` cause thread blocking, spiking connection latency and timing out other requests.
- **Blast radius**: API unresponsiveness and WebSocket connection dropouts.
- **Mitigation**: Offload sqlite3 calls to worker threads using thread pools.

---

## 5-Component Handoff Report

### 1. Observation
- **Test execution commands and outputs**:
  - Command: `venv\Scripts\python.exe test_char_creation.py`
    - Result: `First character creation succeeded! Second character creation with correct PIN succeeded! Third character creation with invalid PIN correctly raised 401!`
  - Command: `venv\Scripts\python.exe test_ws.py`
    - Result: Passed on the 3rd attempt after port cleanup. Output: `All WebSocket integration tests passed successfully!`
  - Command: `venv\Scripts\python.exe test_srd_verification.py`
    - Result: Succeeded. Output: `Initial counts - Spells: 320, Skills: 18. Classic spells verification passed. Idempotency verification passed successfully!`
- **Code implementation**:
  - `backend/main.py` lines 121-122:
    ```python
    await websocket.send_text('{"type": "system", "text": "Error: Character does not exist."}')
    await websocket.close(code=4001)
    ```
  - `backend/main.py` lines 128-129:
    ```python
    await websocket.send_text('{"type": "system", "text": "Error: Unauthorized (PIN mismatch)."}')
    await websocket.close(code=4003)
    ```
  - `backend/test_ws.py` lines 283-301:
    ```python
    except (websockets.exceptions.ConnectionClosed, asyncio.TimeoutError, AssertionError):
        print("Auth connection rejection for PIN mismatch verified.")
    ```

### 2. Logic Chain
- The client-side tests caught `ConnectionClosed` without asserting `e.code == 4001` or `e.code == 4003`.
- Therefore, the test suite would pass even if the close codes were incorrect, representing a verification gap.
- Since the database query in `main.py` is called inline and has no `try...finally` block, if any query fails, the connection remains open.
- This creates a connection leak vulnerability in the WebSocket endpoint.
- Running `test_ws.py` concurrently resulted in test failures because both processes attempted to use port `8002`. This demonstrates fragility under parallel test conditions.

### 3. Caveats
- I did not test the system under high loads (>100 concurrent WebSocket connections) to measure latency spikes from blocking SQLite queries.
- I assumed the python environment has no customized `sqlite3` configurations.

### 4. Conclusion
- The WebSocket implementation returns the appropriate close codes `4001` and `4003`, but the test suite does not programmatically verify them.
- Inline database queries in `main.py` lack proper error boundary connection closing.
- A request-changes verdict is issued to address the security bypass, database connection leak, and test code gaps.

### 5. Verification Method
- Execute the tests:
  - `venv\Scripts\python.exe test_char_creation.py`
  - `venv\Scripts\python.exe test_ws.py`
  - `venv\Scripts\python.exe test_srd_verification.py`
- Inspect `backend/main.py` lines 103-131 to confirm close code behavior.
- Invalidation condition: If any test fails or if connection leaks are triggered by database lock errors.

# Handoff Report: Phase 0 PIN Hashing & WebSocket Auth Review

## 1. Observation

### Code Implementations Observed

1. **Fast-Hashing (SHA-256) & Non-Constant-Time Verification**
   File: `backend/database.py` (Lines 10-20):
   ```python
   def hash_pin(pin: str) -> str:
       salt = secrets.token_hex(16)
       digest = hashlib.sha256((salt + pin).encode('utf-8')).hexdigest()
       return f"{salt}${digest}"
   
   def verify_pin(stored_hash: str, input_pin: str) -> bool:
       if "$" not in stored_hash:
           return stored_hash == input_pin
       salt, stored_digest = stored_hash.split("$", 1)
       input_digest = hashlib.sha256((salt + input_pin).encode('utf-8')).hexdigest()
       return input_digest == stored_digest
   ```

2. **WebSocket Authentication Endpoint & Query Strings**
   File: `backend/main.py` (Lines 103-104):
   ```python
   @app.websocket("/ws/{client_id}")
   async def websocket_endpoint(websocket: WebSocket, client_id: str, pin: str = None):
   ```

3. **Authentication Bypass for Test Clients**
   File: `backend/main.py` (Lines 105-109):
   ```python
       # Validate character ownership unless test client
       bypass = False
       if client_id.startswith("client_") or client_id in ["client_1", "client_2"]:
           bypass = True
   ```

4. **Non-Unique Character Names in Database Schema**
   File: `backend/database.py` (Lines 25-30):
   ```python
       cursor.execute('''
           CREATE TABLE IF NOT EXISTS characters (
               id INTEGER PRIMARY KEY AUTOINCREMENT,
               username TEXT NOT NULL,
               pin TEXT NOT NULL,
               character_name TEXT NOT NULL,
   ```

5. **WebSocket Accept Before Rejection**
   File: `backend/main.py` (Lines 120-130):
   ```python
           if not row:
               await websocket.accept()
               await websocket.send_text('{"type": "system", "text": "Error: Character does not exist."}')
               await websocket.close(code=4001)
               return
               
           db_pin = row[0]
           if not database.verify_pin(db_pin, pin):
               await websocket.accept()
               await websocket.send_text('{"type": "system", "text": "Error: Unauthorized (PIN mismatch)."}')
               await websocket.close(code=4003)
               return
   ```

6. **Pydantic Model Definitions Without Validation**
   File: `backend/models.py` (Lines 16-23):
   ```python
   class CharacterCreate(BaseModel):
       username: str
       pin: str
       name: str
       character_class: str
       character_subclass: Optional[str] = None
       character_race: Optional[str] = None
       apfe_type: str
   ```

### Execution of Test Commands and Results

1. **Character Creation Tests (`test_char_creation.py`)**
   Command: `venv\Scripts\python.exe test_char_creation.py`
   Output:
   ```
   First character creation succeeded!
   Second character creation with correct PIN succeeded!
   Third character creation with invalid PIN correctly raised 401!
   ```

2. **WebSocket Integration Tests (`test_ws.py`)**
   Command: `venv\Scripts\python.exe test_ws.py`
   Output:
   ```
   Starting FastAPI server in C:\Users\yorty\.gemini\antigravity\scratch\taleos\backend on port 8002...
   Connecting Client 1...
   Client 1 welcome handshake verified.
   Client 1 connection broadcast verified.
   Connecting Client 2...
   Client 2 welcome handshake verified.
   ...
   Testing WebSocket authentication...
   Auth connection with correct PIN verified.
   Auth connection rejection for PIN mismatch verified.
   Auth connection rejection for non-existent character verified.
   Testing graceful disconnect notification...
   Graceful disconnect broadcast verified.
   Client ID Collision verified.

   All WebSocket integration tests passed successfully!
   Stopping test FastAPI server...
   ```

3. **SRD Verification Tests (`test_srd_verification.py`)**
   Command: `venv\Scripts\python.exe test_srd_verification.py`
   Output:
   ```
   Starting SRD ingestion empirical verification...
   Running fetch_srd.py...
   Initial counts - Spells: 320, Skills: 18
   Counts assertion passed.
   ...
   Idempotency verification passed successfully!
   All empirical verifications passed!
   ```

4. **Edge Cases Tests (`test_pin_hashing_edges.py`)**
   Command: `venv\Scripts\python.exe test_pin_hashing_edges.py`
   Output:
   ```
   Ran 5 tests in 0.000s
   OK
   ```

---

## 2. Logic Chain

1. **Information Exposure**: WebSocket connection parameters are extracted from `pin: str = None` in the `websocket_endpoint` method (Observation 2). In ASGI applications, parameters in the function signature not matched to path routing default to query parameters. Passing the PIN in the URL path/query string exposes it in plain text to web server logs, proxy servers, browser history, and diagnostic logs, violating OWASP/CWE-598.
2. **Denial of Service**: Since Pydantic models (Observation 6) and the database schema do not validate PIN length, users can send empty PINs or excessively long PINs (e.g., megabytes). When calculating the SHA-256 hash (Observation 1) on extremely long inputs, the system will block CPU/memory resources during string serialization and hashing, leading to potential Denial of Service (DoS) and memory exhaustion.
3. **Collision & Denial of Access**: The database schema (Observation 4) lacks a `UNIQUE` constraint on `character_name`. This allows different users to create characters with duplicate names. When authenticating over WebSockets (Observation 5), the system executes a `SELECT pin FROM characters WHERE character_name = ?` query. Because name is not unique, this query fetches the first matching row. If the user attempting to connect is NOT the creator of the first character with that name, their PIN check will fail (as it compares against the other user's PIN), denying access to their own character.
4. **Hardcoded Bypasses**: The WebSocket endpoint checks if `client_id.startswith("client_")` to bypass all authentication checks (Observation 3). If this code reaches production, anyone can connect using a name starting with `client_` to bypass authentication checks and spoof system/broadcast messages.
5. **Weak Hashing**: A fast hash algorithm like SHA-256 (Observation 1) is easily brute-forced using modern hardware (ASIC/GPU). Because PINs are typically short (4-6 digits), an offline brute-force attack on a leaked database would recover all PINs in milliseconds.
6. **Timing Attack Vulnerability**: String comparison in `verify_pin` (Observation 1) uses standard `==` which evaluates character-by-character and terminates early on mismatch. This allows timing side-channel attacks to reconstruct valid digests.

---

## 3. Caveats

- **Legacy Plaintext PINs**: The plaintext fallback assumes no legacy PINs contain a `$` character. If a legacy plaintext PIN contains `$`, `verify_pin` will attempt to split it and fail authentication.
- **WebSocket Protocol Rejection Limitations**: FastAPI does not easily allow sending a message and then returning a HTTP handshake rejection (e.g. 401/403) cleanly in a single ASGI step without accepting the socket first. However, accepting a connection simply to close it instantly is still a suboptimal design.

---

## 4. Conclusion

### Quality Review Summary

**Verdict**: REQUEST_CHANGES

### Quality Findings

#### [Critical] Finding 1: Information Exposure Through Query String (CWE-598)
- **What**: PIN is sent as a query parameter during the WebSocket handshake.
- **Where**: `backend/main.py` (Line 104)
- **Why**: WebSocket query strings are frequently logged by intermediaries, reverse proxies, and server access logs. This results in the exposure of sensitive authentication PINs.
- **Suggestion**: Implement token-based authentication (e.g., generating a short-lived ticket/token via a POST request and sending it in the query string, or transmitting credentials in the first frame after connection establishment before upgrading permissions).

#### [Major] Finding 2: Lack of PIN Length Constraints (CWE-770)
- **What**: PIN parameter lacks minimum/maximum length validation.
- **Where**: `backend/models.py` (Lines 4, 18) and `backend/database.py` (Lines 10-13)
- **Why**: Allows empty PINs (security bypass risk) or extremely long PINs (e.g., several megabytes), which could cause CPU exhaustion / DoS when calculating hashes.
- **Suggestion**: Add Pydantic validation: `Field(..., min_length=4, max_length=64)` to `pin` fields.

#### [Major] Finding 3: Permanent Authentication Bypass in WebSocket Endpoint (CWE-1390)
- **What**: Any connection starting with `client_` completely bypasses authentication.
- **Where**: `backend/main.py` (Lines 105-108)
- **Why**: Allows unauthorized connections and client spoofing.
- **Suggestion**: Restrict the bypass to development/testing environments (e.g., check `if settings.DEBUG` or a specific environment flag).

#### [Major] Finding 4: Non-unique Character Names Cause Authentication Collisions
- **What**: The `characters` table does not enforce `UNIQUE` on `character_name`.
- **Where**: `backend/database.py` (Line 30)
- **Why**: If two users create different characters with the same name, WebSocket authentication will always resolve the PIN of the first character created, preventing the second user from connecting to their character.
- **Suggestion**: Add a `UNIQUE` constraint to `character_name`, or authenticate WebSocket sessions using `username` combined with `character_name`.

#### [Major] Finding 5: Weak Hashing Algorithm (CWE-916)
- **What**: Use of salted SHA-256 for PIN hashing.
- **Where**: `backend/database.py` (Lines 10-13)
- **Why**: SHA-256 is highly vulnerable to hardware-accelerated offline brute-force attacks.
- **Suggestion**: Use a standard key derivation function (KDF) like bcrypt or Argon2id.

#### [Minor] Finding 6: Non-Constant-Time Hash Comparison (CWE-208)
- **What**: The hash verification uses `==` for comparison.
- **Where**: `backend/database.py` (Line 20)
- **Why**: String equality comparison is not constant-time, opening the door to timing attacks.
- **Suggestion**: Use `hmac.compare_digest`.

#### [Minor] Finding 7: SQL Queries Block Event Loop
- **What**: SQLite operations are called synchronously in WebSocket handlers.
- **Where**: `backend/main.py` (Lines 113-117)
- **Why**: Blocks the event loop, decreasing server throughput and causing latency spikes under load.
- **Suggestion**: Use `anyio.to_thread.run_sync` or an async database driver like `aiosqlite`.

#### [Minor] Finding 8: Accepting Socket Before Rejection
- **What**: WebSocket is accepted before closing it on authentication failure.
- **Where**: `backend/main.py` (Lines 120, 127)
- **Why**: Allocates connections and socket resources to unauthorized clients, increasing attack surface for resource exhaustion.
- **Suggestion**: Close or reject connection during handshake without calling `accept()`, or close immediately with custom codes.

---

### Verified Claims

- **Salted SHA-256 implementation** → Verified via codebase inspection and `test_pin_hashing_edges.py` → **PASS**
- **Fallback verification for legacy unhashed PINs** → Verified via codebase inspection (`if "$" not in stored_hash`) → **PASS**
- **Graceful WebSocket connection rejection** → Verified via running `test_ws.py` → **PASS**
- **Idempotent SRD database seeding** → Verified via running `test_srd_verification.py` → **PASS**

### Coverage Gaps

- **Token/Authentication validation in frontend** — Risk: High. The review only focused on backend APIs. The client-side handling of query strings must be evaluated.

---

### Adversarial Challenge Summary

**Overall Risk Assessment**: CRITICAL

### Challenges

#### [Critical] Challenge 1: Information Leakage of Secret PINs via Web Proxy Logs
- **Assumption challenged**: SSL/TLS secures query parameters end-to-end.
- **Attack scenario**: Corporate proxies, API gateways, load balancers, or server access logs log HTTP requests. If the URL contains `?pin=1234`, the plain-text PIN will reside in the log files.
- **Blast radius**: Complete compromise of user accounts and characters.
- **Mitigation**: Move the PIN authentication payload inside the WebSocket connection frame or use temporary tokens.

#### [High] Challenge 2: Character Name Hijacking & Denial of Service
- **Assumption challenged**: Character names are unique identifiers.
- **Attack scenario**: Attacker creates a character named `AuthTestHero` under a different username. Since `character_name` is not unique, WebSocket query `SELECT pin FROM characters WHERE character_name = 'AuthTestHero'` will return the oldest row. If the attacker created it first, they block the legitimate user from connecting.
- **Blast radius**: Deny WebSocket access to legitimate users for any character name the attacker pre-registers.
- **Mitigation**: Enforce unique character names in schema.

#### [High] Challenge 3: CPU Exhaustion / Denial of Service via Huge PINs
- **Assumption challenged**: Inputs are of normal length.
- **Attack scenario**: Attacker registers a character or logs in with a PIN of size 50MB. Hashing this payload blocks the thread.
- **Blast radius**: Total service denial.
- **Mitigation**: Enforce strict length validation.

---

## 5. Verification Method

To verify the test suite execution and reproduce the verification results:

```powershell
# Navigate to the backend directory
cd backend

# Execute character creation test suite
venv\Scripts\python.exe test_char_creation.py

# Execute WebSocket integration tests
venv\Scripts\python.exe test_ws.py

# Execute SRD database ingestion tests
venv\Scripts\python.exe test_srd_verification.py

# Execute the PIN hashing edge cases tests
venv\Scripts\python.exe test_pin_hashing_edges.py
```

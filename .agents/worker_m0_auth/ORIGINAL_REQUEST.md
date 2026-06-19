## 2026-06-18T19:52:10Z
You are teamwork_preview_worker. Your working directory is C:\Users\yorty\.gemini\antigravity\scratch\taleos\.agents\worker_m0_auth.
Your task is to implement password/PIN hashing for user accounts in TaleOS V1 to fix the 401 login blocker and establish secure storage.

Please follow these guidelines:
1. Standardize on using Python's standard library `hashlib` for SHA-256 salted hashing.
   - Implement `hash_pin(pin: str) -> str` using a random 16-byte salt (e.g. format: `salt$hex_digest`).
   - Implement `verify_pin(stored_hash: str, input_pin: str) -> bool` using the same salt extraction.
   - Add a plaintext fallback to `verify_pin`: if `$` is not in `stored_hash`, fall back to a direct equality check `stored_hash == input_pin`. This ensures backward compatibility with existing databases.
2. In `backend/database.py`:
   - Add `hash_pin` and `verify_pin` helper functions.
   - Modify `create_character` to hash the incoming PIN using `hash_pin` before executing the SQL insert.
   - Modify `authenticate_user` to verify the retrieved PIN using `verify_pin`.
3. In `backend/main.py`:
   - In `websocket_endpoint`, import `verify_pin` from `database` and replace the direct SQL `db_pin != pin` plaintext validation with `not database.verify_pin(db_pin, pin)`.
4. In `backend/test_ws.py`:
   - In the WebSocket authentication test section, import `database` and update the manual SQL insert for 'AuthTestHero' so that the PIN stored is `database.hash_pin("5678")` instead of plain text "5678".
5. Run the verification tests:
   - Run `venv\Scripts\python.exe test_char_creation.py`
   - Run `venv\Scripts\python.exe test_ws.py`
   - Run `venv\Scripts\python.exe test_srd_verification.py`
   Ensure all tests compile and pass successfully.
6. Write a detailed handoff report to C:\Users\yorty\.gemini\antigravity\scratch\taleos\.agents\worker_m0_auth\handoff.md detailing the exact changes, test execution commands, and output results.

DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

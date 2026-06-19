# Investigation Report: Database PIN Storage & Code Mismatches

## Observation

1. **Database Schema & Table Structure**:
   `backend/database.py` (lines 12-24) defines the `characters` table:
   ```sql
   CREATE TABLE IF NOT EXISTS characters (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       username TEXT NOT NULL,
       pin TEXT NOT NULL,
       character_name TEXT NOT NULL,
       character_class TEXT,
       character_subclass TEXT,
       character_race TEXT,
       level INTEGER DEFAULT 1,
       hp INTEGER DEFAULT 100,
       apfe_type TEXT
   )
   ```

2. **Plain-Text PIN Verification in Database Layer**:
   `backend/database.py` (lines 75-83) performs a direct equality check for user login verification:
   ```python
   def authenticate_user(username: str, pin: str) -> bool:
       conn = sqlite3.connect(DB_PATH)
       cursor = conn.cursor()
       cursor.execute("SELECT pin FROM characters WHERE username = ?", (username,))
       row = cursor.fetchone()
       conn.close()
       if row and row[0] == pin:
           return True
       return False
   ```

3. **Inline SQLite Query & Comparison in FastAPI Route (WebSocket)**:
   `backend/main.py` (lines 111-128) implements inline SQLite connection and query to authenticate WebSocket connections:
   ```python
   if not bypass:
       import sqlite3
       conn = sqlite3.connect(database.DB_PATH)
       cursor = conn.cursor()
       cursor.execute("SELECT pin FROM characters WHERE character_name = ?", (client_id,))
       row = cursor.fetchone()
       conn.close()
       
       if not row:
           await websocket.accept()
           await websocket.send_text('{"type": "system", "text": "Error: Character does not exist."}')
           await websocket.close(code=4001)
           return
           
       db_pin = row[0]
       if db_pin != pin:
           await websocket.accept()
           await websocket.send_text('{"type": "system", "text": "Error: Unauthorized (PIN mismatch)."}')
           await websocket.close(code=4003)
           return
   ```

4. **Direct Database Check Output**:
   Running `check_db.py` outputs a plaintext PIN for the character `Cameron`:
   ```
   Tables: [('characters',), ('sqlite_sequence',), ('world_state',), ('spells',), ('skills',)]
   Characters: [(44, 'Cameron', 'test 1 (delete me eventually)', '0504')]
   ```

5. **Plain-Text insertion during Character Creation**:
   `backend/database.py` (lines 105-115) inserts characters with plaintext values:
   ```python
   def create_character(data: dict) -> int:
       conn = sqlite3.connect(DB_PATH)
       cursor = conn.cursor()
       cursor.execute('''
           INSERT INTO characters (username, pin, character_name, character_class, character_subclass, character_race, apfe_type)
           VALUES (?, ?, ?, ?, ?, ?, ?)
       ''', (data.get('username'), data.get('pin', ''), data.get('name'), data.get('character_class'), data.get('character_subclass'), data.get('character_race'), data.get('apfe_type')))
       conn.commit()
       char_id = cursor.lastrowid
       conn.close()
       return char_id
   ```

---

## Logic Chain

1. **Plaintext Storage**: 
   The database query (`check_db.py`) results directly confirm that characters like `Cameron` have their PIN stored as `'0504'` (plaintext string). This is supported by the `create_character` function which inserts the PIN directly from user input without any hashing/transformation.

2. **Plaintext Comparisons**:
   - `authenticate_user` in `database.py` evaluates `row[0] == pin`.
   - `websocket_endpoint` in `main.py` evaluates `db_pin != pin`.
   Both comparisons are direct string comparisons, expecting exact plaintext matching.

3. **Mismatches & Critical Implementation Risk**:
   - **Verification Logic Location**: `database.py` defines helper functions for DB interactions, but `main.py`'s WebSocket endpoint implements *inline* SQLite access and authentication logic.
   - **Risk of Out-of-Sync Verification**: If an implementer updates `database.py` to hash PINs (e.g. at character creation) and updates `authenticate_user` to verify using a hash comparison (e.g., `bcrypt.checkpw`), they might miss the inline plaintext validation in the `/ws` route in `main.py`. This will cause the WebSocket authentication to fail because `db_pin` (hashed in DB) will be compared directly to the query parameter `pin` (plaintext) via `db_pin != pin`.

---

## Caveats

- We did not modify any source code (due to the read-only constraint of this investigation role).
- It is assumed that all characters created for a given `username` must share the same PIN. This is enforced by `main.py`'s `create_character` route. However, this is not enforced in the database schema itself, nor in the test harness mock insertions (e.g., `test_ws.py` inserting directly into SQLite).

---

## Conclusion

- **Status**: PINs are currently stored in plain text in the SQLite database (`characters.pin`).
- **Mismatches / Design Deficiencies**:
  - `main.py` bypasses the DB abstraction layer and replicates the plaintext verification logic inline for WebSockets.
  - A simple upgrade to hashed PINs in `database.py` will break the `/ws` WebSocket route unless the inline SQL and verification in `main.py` are also modified.
- **Actionable Recommendations**:
  1. Add a unified verification function to `backend/database.py`, such as:
     ```python
     def authenticate_character(character_name: str, pin: str) -> bool:
         # Query by character_name, retrieve pin, and verify.
     ```
  2. Replace the inline database query and validation in `backend/main.py`'s `websocket_endpoint` with a call to this unified function.
  3. Update both helper functions to utilize a single hashing library (e.g., `bcrypt` or standard `hashlib` SHA256) when implementing secure storage.

---

## Verification Method

To verify the findings and the state of the database authentication:
1. **Manual DB Inspection**:
   Run the database query utility:
   ```powershell
   cd backend
   .\venv\Scripts\python.exe check_db.py
   ```
   *Expected Output*: Displays tables and `Characters: [(..., 'Cameron', ..., '0504')]` showing plaintext PIN.

2. **Integration Tests Execution**:
   Run the character creation integration tests:
   ```powershell
   cd backend
   .\venv\Scripts\python.exe test_char_creation.py
   ```
   Run the WebSocket server integration tests:
   ```powershell
   cd backend
   .\venv\Scripts\python.exe test_ws.py
   ```
   *Expected Output*: Both tests pass successfully under plaintext assumptions.

3. **Invalidation Conditions**:
   The findings are invalidated if:
   - `check_db.py` output shows hashed strings (e.g. bcrypt hashes starting with `$2b$`).
   - `main.py` no longer accesses SQLite directly inside `websocket_endpoint`.

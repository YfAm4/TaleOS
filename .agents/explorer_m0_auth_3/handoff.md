# Handoff Report: Phase 0 — PIN Authentication and Hashing Analysis

## 1. Observation

During my investigation of the backend codebase, I observed that PIN receipt, storage, and validation are currently handled entirely in plain text across all endpoints and modules.

### A. PIN Storage
In `backend/database.py` (lines 105-115), the `create_character` function inserts the PIN directly into the database as received from the request body:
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

### B. Login and Creation Validation
In `backend/database.py` (lines 75-83), the `authenticate_user` function verifies the PIN using a plaintext string comparison:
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

Similarly, the `POST /characters` endpoint in `backend/main.py` (lines 93-100) relies on `database.authenticate_user`:
```python
@app.post("/characters")
async def create_character(character: CharacterCreate):
    existing_chars = database.get_characters_by_user(character.username)
    if existing_chars:
        if not database.authenticate_user(character.username, character.pin):
            raise HTTPException(status_code=401, detail="Invalid username or PIN")
    char_id = database.create_character(character.dict())
    return {"status": "success", "character_id": char_id}
```

### C. WebSocket Validation
In `backend/main.py` (lines 103-130), the `websocket_endpoint` retrieves the PIN for a character name directly from the database and performs a plaintext comparison with the query parameter `pin`:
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

### D. Frontend Transmission
In `frontend/src/components/GameUI.jsx` (lines 32-35), the client constructs the WebSocket URL using the plaintext PIN stored in the React state as a query parameter:
```javascript
    const clientId = character
      ? (character.character_name || character.username || 'unknown_user')
      : 'unknown_user';
    const wsUrl = `ws://127.0.0.1:8000/ws/${encodeURIComponent(clientId)}?pin=${encodeURIComponent(pin)}`;
```

---

## 2. Logic Chain

1. **Observation A & B** show that when a character is created, the user's PIN is stored as plain text in the SQLite database column `pin`. When a user attempts to log in or create a secondary character, the system queries the `characters` table for that username, retrieves the plain-text PIN, and validates it using simple string comparison (`row[0] == pin`).
2. **Observation C** shows that the WebSocket connection verifies the character owner by querying the database for the character name, extracting the plain-text PIN, and matching it against the query parameter `pin` using string comparison (`db_pin != pin`).
3. **Observation D** shows that the client sends the PIN in plaintext as a query parameter over the WebSocket connection.
4. **Observation E (PowerShell Search)** confirms that no hashing logic (such as `bcrypt` or standard library `hashlib`) is currently used anywhere in the custom codebase.
5. **Conclusion**: Cryptographic hashing of user PINs is completely missing from the implementation. This is a mismatch against the security expectations detailed in `PROJECT.md` and `SCOPE.md`.

---

## 3. Caveats

* **Bypassed Login Route**: The frontend React app does not call `POST /login` at all. It handles routing locally and goes straight to the character selection view. Since `GET /characters/{username}` requires no PIN or auth verification on the backend, any user can fetch the character list for any username. Correcting this completely requires modifying both backend endpoints and frontend fetch calls.
* **Test Dependency on Raw SQL Inserts**: The WebSocket test `backend/test_ws.py` inserts dummy test users directly into the SQLite database with plaintext PINs:
  ```python
  cursor.execute(
      "INSERT INTO characters (username, pin, character_name, character_class, apfe_type) "
      "VALUES ('authtestuser', '5678', 'AuthTestHero', 'Fighter', 'martial')"
  )
  ```
  If hashing is introduced, `test_ws.py`'s manual inserts must use the hashing utility, or the backend must allow plaintext fallbacks for verification.

---

## 4. Conclusion & Recommended Strategy

To implement secure password/PIN hashing without introducing complex third-party dependencies, we should use the built-in `hashlib` library.

### Proposed Diff Patch: `backend/database.py`

1. **Add Hashing Helper Functions**:
   We will use standard SHA-256 with a random salt:
   ```python
   import hashlib
   import os

   def hash_pin(pin: str) -> str:
       """Hash the PIN with a random 16-byte salt using SHA-256."""
       salt = os.urandom(16).hex()
       hashed = hashlib.sha256((pin + salt).encode('utf-8')).hexdigest()
       return f"{salt}${hashed}"

   def verify_pin(stored_hash: str, input_pin: str) -> bool:
       """Verify an input PIN against a stored hash, with a plaintext fallback for backward compatibility."""
       if "$" not in stored_hash:
           return stored_hash == input_pin
       salt, hashed = stored_hash.split("$", 1)
       return hashlib.sha256((input_pin + salt).encode('utf-8')).hexdigest() == hashed
   ```

2. **Integrate Hashing into Creation**:
   Update `create_character` in `backend/database.py`:
   ```python
   def create_character(data: dict) -> int:
       conn = sqlite3.connect(DB_PATH)
       cursor = conn.cursor()
       hashed_pin = hash_pin(data.get('pin', ''))
       cursor.execute('''
           INSERT INTO characters (username, pin, character_name, character_class, character_subclass, character_race, apfe_type)
           VALUES (?, ?, ?, ?, ?, ?, ?)
       ''', (data.get('username'), hashed_pin, data.get('name'), data.get('character_class'), data.get('character_subclass'), data.get('character_race'), data.get('apfe_type')))
       conn.commit()
       char_id = cursor.lastrowid
       conn.close()
       return char_id
   ```

3. **Integrate Hashing into Authentication**:
   Update `authenticate_user` in `backend/database.py`:
   ```python
   def authenticate_user(username: str, pin: str) -> bool:
       conn = sqlite3.connect(DB_PATH)
       cursor = conn.cursor()
       cursor.execute("SELECT pin FROM characters WHERE username = ?", (username,))
       row = cursor.fetchone()
       conn.close()
       if row and verify_pin(row[0], pin):
           return True
       return False
   ```

4. **Integrate Hashing into WebSocket Endpoint**:
   Modify the WebSocket authentication in `backend/main.py`. Instead of manual SQLite operations, import and use the new helper function:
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
           # Validate using verify_pin
           if not database.verify_pin(db_pin, pin):
               await websocket.accept()
               await websocket.send_text('{"type": "system", "text": "Error: Unauthorized (PIN mismatch)."}')
               await websocket.close(code=4003)
               return
   ```

5. **Update integration tests (`backend/test_ws.py`)**:
   Ensure `test_ws.py` hashes the manually inserted PIN so that authentication succeeds:
   ```python
   # In backend/test_ws.py (inside the WebSocket auth section)
   import database
   hashed_pin = database.hash_pin("5678")
   cursor.execute(
       "INSERT INTO characters (username, pin, character_name, character_class, apfe_type) "
       "VALUES ('authtestuser', ?, 'AuthTestHero', 'Fighter', 'martial')",
       (hashed_pin,)
   )
   ```

---

## 5. Verification Method

To verify the implementation once applied:
1. Run character creation unit test:
   ```bash
   .\venv\Scripts\python test_char_creation.py
   ```
2. Run WebSocket connection and authentication integration tests:
   ```bash
   .\venv\Scripts\python test_ws.py
   ```
3. Verify that the table entries in `taleos.db` contain hashes (e.g. `salt$hash_string`) instead of plaintext numbers/passwords:
   ```bash
   .\venv\Scripts\python check_db.py
   ```

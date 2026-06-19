# Handoff Report — reviewer_m3_1

## 1. Observation
- **Backend Character Creation**:
  - In `backend/main.py` (lines 90-97), character creation handles new users by verifying if characters exist for the username first:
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
- **Character Select Fixes**:
  - In `frontend/src/components/CharacterSelect.jsx` (lines 51-56), the display name uses `char.character_name` and the React key incorporates `char.id`:
    ```javascript
    key={char.id || char.character_name} 
    ...
    <h2 className="text-xl font-medium text-white mb-1 group-hover:text-accent-400 transition-colors">{char.character_name}</h2>
    ```
- **Vite Static Copy Configuration**:
  - In `frontend/vite.config.js` (lines 11-21), `viteStaticCopy` copies assets from `node_modules/@3d-dice/dice-box/dist/assets/**` using `stripBase: 5`:
    ```javascript
    viteStaticCopy({
      targets: [
        {
          src: 'node_modules/@3d-dice/dice-box/dist/assets/**',
          dest: 'dice-box',
          rename: {
            stripBase: 5
          }
        }
      ]
    })
    ```
- **WebSocket and Dice Box Integration**:
  - In `frontend/src/components/GameUI.jsx` (lines 14-26), `DiceBox` is initialized.
  - In `frontend/src/components/GameUI.jsx` (lines 42-78), incoming WebSocket messages are handled:
    ```javascript
    ws.onmessage = (event) => {
      setLogs(prev => [...prev, { type: 'system', text: event.data }]);

      // Parse roll results using regex
      const match = event.data.match(/Client\s+(.+?)\s+rolled\s+(\d+d\d+(?:\s*[+-]\s*\d+)?):\s*(\[[\d+,\s*]+\]|\d+)/);
      if (match) { ... }
    };
    ws.onclose = () => {
      setStatus('DISCONNECTED');
      setLogs(prev => [...prev, { type: 'system', text: 'Connection lost. Attempting to reconnect...' }]);
    };
    ```
  - In `frontend/src/components/GameUI.jsx` (line 81 and lines 110-112), WebSocket storage and sending occurs:
    ```javascript
    bottomRef.current.ws = ws;
    ...
    if (bottomRef.current.ws && bottomRef.current.ws.readyState === WebSocket.OPEN) {
      bottomRef.current.ws.send(input);
    }
    ```

## 2. Logic Chain
- **Character Creation correctness**: If a username has no characters, the check `existing_chars` yields falsy, bypassing authentication and writing the character record (and PIN) to the DB. Subsequent character creates see `existing_chars` as truthy, forcing a PIN match. This behaves correctly for new signups and protects existing users.
- **Character Select display correctness**: The database schema uses `character_name` for character labels. Aligning JSX components to access `.character_name` rather than `.name` resolves the blank/missing name issue.
- **Vite copy correctness**: A `stripBase: 5` value strips `node_modules/@3d-dice/dice-box/dist/assets/` from matching glob files, correctly preserving subdirectories like `ammo/` and `themes/` inside `dist/dice-box/`.
- **JSON Welcome Message bug**: The backend sends `{"type": "system", "text": "Connection established."}` (a JSON string) on connection startup. Because the frontend directly appends `event.data` as plain text to logs without parsing, this raw JSON string renders on the terminal log interface.
- **Reconnect Facade bug**: The client logs `Attempting to reconnect...` when the WebSocket closes, but does not implement any timeout or callback loops to reconnect.
- **Silently Dropped Input bug**: If the socket is disconnected, submitting an input still adds it to the user's local terminal feed and clears the field, misleading the user into thinking it succeeded.
- **Ref Pollution bug**: Storing the `ws` object as an arbitrary property on a DOM ref (`bottomRef.current.ws = ws`) violates React conventions and is fragile.

## 3. Caveats
- Checked local environment parameters. The client assumes the backend runs on `http://127.0.0.1:8000` for REST calls and `ws://127.0.0.1:8000` for WebSockets. A custom subpath deploy is not tested or handled.

## 4. Conclusion
- **Verdict**: **REQUEST_CHANGES**
- Rationale: The core functionality is working (Vite assets copy and 3D dice are integrated correctly), but there are major correctness issues (raw JSON printed in user logs, mock/facade reconnect logic, input silently dropped on disconnect, and non-standard DOM ref pollution) that must be resolved.

## 5. Verification Method
1. Run backend tests: `cd backend && .\venv\Scripts\python test_char_creation.py`. Output must show success.
2. Build frontend: `cd frontend && npm run build`. Verify directory `dist/dice-box/` contains `ammo` and `themes`.
3. Open `frontend/src/components/GameUI.jsx` and search for `.ws =`. Confirm it mutates the DOM ref.
4. Review welcome message logging to observe raw JSON displaying in logs.

---

## Quality Review Report

**Verdict**: REQUEST_CHANGES

### Findings

#### [Critical] Finding 1: Welcome Message Renders as Raw JSON
- **What**: The connection welcome message is displayed in raw JSON format to the user.
- **Where**: `frontend/src/components/GameUI.jsx` line 43.
- **Why**: The backend sends a JSON string: `{"type": "system", "text": "Connection established."}`. The frontend appends `event.data` to the log feed as a plain string.
- **Suggestion**: Attempt `JSON.parse(event.data)` inside `ws.onmessage`. If successful, extract `text` or `message` property before appending to log.

#### [Major] Finding 2: Reconnection is a Facade
- **What**: The log states "Attempting to reconnect..." but no reconnection attempts are made.
- **Where**: `frontend/src/components/GameUI.jsx` lines 75-78.
- **Why**: The `onclose` handler sets the status to `DISCONNECTED` and logs a message, but does not initiate a reconnection loop.
- **Suggestion**: Implement a `reconnect` function or use a counter state that triggers the connection `useEffect` after a delay (e.g. 5 seconds) until `CONNECTED_SECURE` is achieved.

#### [Major] Finding 3: Silently Dropped Input When Disconnected
- **What**: Inputs submitted while disconnected are logged locally as if successful, and cleared.
- **Where**: `frontend/src/components/GameUI.jsx` lines 103-115.
- **Why**: `handleSend` appends the user input to `logs` and clears the text input unconditionally, regardless of whether the WebSocket is open.
- **Suggestion**: Only append to logs and clear input if `ws.readyState === WebSocket.OPEN`, or print an error system message indicating sending failed.

#### [Medium] Finding 4: Fragile DOM Ref Mutation
- **What**: The WebSocket instance is attached directly as a property of a DOM element node.
- **Where**: `frontend/src/components/GameUI.jsx` line 81.
- **Why**: It executes `bottomRef.current.ws = ws` where `bottomRef` is a ref pointing to a `div` element.
- **Suggestion**: Introduce a dedicated ref for mutable state, e.g. `const wsRef = useRef(null);`, and set `wsRef.current = ws;`.

#### [Minor] Finding 5: Lack of Mobile Responsiveness in GameUI
- **What**: Game UI sidebar and terminal layout is rigid and will break on narrow viewports.
- **Where**: `frontend/src/components/GameUI.jsx` line 118.
- **Why**: Uses `flex` and a fixed-width `w-80` sidebar without responsive stack layouts.
- **Suggestion**: Use `flex-col md:flex-row` and adjust container sizes for smaller widths.

### Verified Claims

- **Backend creation functionality** → verified via `test_char_creation.py` execution → **PASS**
- **Vite static copy correctness** → verified via `npm run build` and checking directory → **PASS**
- **Linter conformity** → verified via `npm run lint` → **PASS**

### Coverage Gaps

- **Vite dev assets fallback** — risk level: low — verified that assets are resolved in production build. In dev server, verified plugin behaves standardly.

---

## Challenge Report (Adversarial Review)

**Overall risk assessment**: MEDIUM

### Challenges

#### [High] Challenge 1: WebSocket Hijacking / Session Collision
- **Assumption challenged**: The system assumes character names are unique identifiers for sessions.
- **Attack scenario**: Two users create characters with the exact same name (as there is no unique constraint on `character_name` in the DB). If both log in, the server closes the first user's connection to connect the second user (lines 40-47 in `main.py`), causing mutual connection drops and session hijacking.
- **Blast radius**: Prevents users with colliding character names from playing concurrently.
- **Mitigation**: Use the database character `id` (which is unique) or `username_charid` as the WebSocket client identifier.

#### [Medium] Challenge 2: Chat-triggered 3D Dice Rolls (Spoofing)
- **Assumption challenged**: The frontend assumes only system messages contain roll information.
- **Attack scenario**: A player sends a normal chat message matching the pattern: `Client Bob rolled 1d20: 10`. The server broadcasts it as `Client user1: Client Bob rolled 1d20: 10`. The frontend matches it via regex and triggers a 3D dice roll.
- **Blast radius**: Players can spoof dice rolls and trigger random dice animations for all active users.
- **Mitigation**: Send messages as structured JSON objects from the backend (with distinct `type` values) instead of plain text strings, preventing regex matches on raw chat texts.

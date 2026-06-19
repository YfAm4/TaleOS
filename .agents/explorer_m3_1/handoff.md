# TaleOS Milestone 3 Frontend & 3D Dice Exploration Handoff Report

## 1. Observation

### A. Frontend Package Configuration and Dependencies
- **File Path**: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/package.json`
- **Current Dependencies**:
  - `react`: `^19.2.6` (line 15)
  - `react-dom`: `^19.2.6` (line 16)
  - `@tailwindcss/postcss`: `^4.3.1` (line 13)
  - `@tailwindcss/vite`: `^4.3.1` (line 14)
- **Current DevDependencies**:
  - `vite`: `^8.0.12` (line 30)
  - `@vitejs/plugin-react`: `^6.0.1` (line 22)
- `@3d-dice/dice-box` is **not** currently listed in the dependencies or installed in `node_modules` (confirmed via directory search of `frontend/node_modules`).

### B. Current Structure and Contents of `GameUI.jsx`
- **File Path**: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/frontend/src/components/GameUI.jsx`
- **Internal Structure**:
  - Receives `pin` as a prop: `export default function GameUI({ pin })` (line 4). Note: it does *not* currently receive the selected character.
  - State hooks:
    - `logs` (line 5): Array of log objects `{ type, text }`.
    - `input` (line 6): String representing current input in the chat box.
    - `status` (line 7): Connection state string, initially `'CONNECTING...'`.
    - `stats` (line 8): Object `{ hp: 100, maxHp: 100, energy: 50, maxEnergy: 100 }`.
    - `entities` (line 9): Coordinates for the `TacticalRadar`.
  - WebSocket Effect (lines 13-48):
    - Connects to hardcoded WebSocket URL: `ws://127.0.0.1:8000/ws/user_1` (line 14).
    - Sets up event handlers: `onopen` (lines 17-21), `onmessage` (lines 23-25), and `onclose` (lines 27-30).
    - Stores the raw `WebSocket` instance on `bottomRef.current.ws` (line 33).
    - Triggers a 2-second mock interval setting random coordinates on the `entities` state (lines 36-42) to feed the `TacticalRadar`.
  - Auto-Scroll Effect (lines 51-53):
    - Scrolls log container into view when `logs` change using `bottomRef.current?.scrollIntoView()`.
  - Event Handlers:
    - `handleSend` (lines 55-67): Prevents form default, verifies input, appends user message to `logs` state, transmits raw input text over the WebSocket via `bottomRef.current.ws.send(input)`, and clears the input state.
  - JSX Return (lines 69-153):
    - Multi-column glassmorphic dark layout containing Uplink status, Agent ID, `<TacticalRadar>`, HP/Energy progress bars, scrollable terminal output area, and the chat input form.

### C. Backend WebSocket Interface
- **File Path**: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/backend/main.py`
- **Endpoint**: `@app.websocket("/ws/{client_id}")` (line 98)
- **Data Flow Protocol**:
  - Connection Establishment: Sends welcoming JSON message: `{"type": "system", "text": "Connection established."}` (lines 49-51) and broadcasts raw string `Client {client_id} joined the session.` to all other connected clients (line 53).
  - Message Parsing:
    - Checks if incoming message is JSON (lines 109-127). If valid, extracts message text from keys: `.text`, `.message`, `.data.text`, or `.data.message`. If invalid, treats the raw payload as a plain-text message string.
    - If the message text starts with `/roll` (line 132), it executes a dice simulation locally and broadcasts the string format result:
      `Client {client_id} rolled {num_dice}d{sides}{mod_str}: {roll_details}{mod_str} = {total}` (lines 172-175).
    - Otherwise, broadcasts plain-text chat message: `Client {client_id}: {data}` (line 184).

### D. Critical Logical Discrepancy & Bug Findings
1. **First Character Creation Blocker (Backend)**:
   - In `backend/main.py`'s `create_character` endpoint:
     ```python
     91: @app.post("/characters")
     92: async def create_character(character: CharacterCreate):
     93:     if not database.authenticate_user(character.username, character.pin):
     94:         raise HTTPException(status_code=401, detail="Invalid username or PIN")
     ```
   - In `backend/database.py`'s `authenticate_user` function:
     ```python
     75: def authenticate_user(username: str, pin: str) -> bool:
     76:     conn = sqlite3.connect(DB_PATH)
     77:     cursor = conn.cursor()
     78:     cursor.execute("SELECT pin FROM characters WHERE username = ?", (username,))
     79:     row = cursor.fetchone()
     ...
     81:     if row and row[0] == pin:
     82:         return True
     83:     return False
     ```
   - *Logic flow failure*: When a user with a brand new PIN tries to register their first character, there is no existing row in the `characters` table for that PIN. Thus `authenticate_user` returns `False`, and the backend returns a `401 Unauthorized` HTTP error. The user is blocked from creating their very first operative.
2. **Character Name Display Mismatch (Frontend)**:
   - In `frontend/src/components/CharacterSelect.jsx` (lines 46, 51):
     ```javascript
     46: key={char.id || char.name}
     ...
     51: <h2 className="text-xl font-medium text-white mb-1 group-hover:text-accent-400 transition-colors">{char.name}</h2>
     ```
   - However, in `backend/models.py`, `CharacterResponse` defines the name property as:
     ```python
     25: class CharacterResponse(BaseModel):
     26:     id: int
     27:     username: str
     28:     character_name: str
     ```
   - *Logic flow failure*: Because the backend returns the character name under the key `character_name` and the frontend expects `char.name`, the names of the operatives will show up as completely blank in the character selection UI.

---

## 2. Logic Chain

### A. Embedding `@3d-dice/dice-box` into `GameUI.jsx`
1. **Container Requirement**: A dedicated full-screen overlay container is required in `GameUI.jsx` to render the canvas on top of all terminal logs and stats.
   - *Rationale*: Dice must roll dynamically across the screen. We need to assign `position: absolute` or `fixed` and ensure it sits at `z-index: 50`.
   - *Pointer-Events Isolation*: Setting `pointer-events-none` on the container ensures that the user can still click, select, and interact with the terminal and inputs underneath the dice layer. If click-to-throw or click-to-clear is required, the pointer events style must be toggled to `auto` programmatically during the roll and set back to `none` once finished.
2. **Initialization Sequence**:
   - Install the library: `npm install @3d-dice/dice-box`.
   - Setup a `useRef` to store the instance and initialize the box within a React `useEffect` hook.
   - Execute `box.init().then(...)` to load assets and boot the Web Worker.
3. **Asset Resolution (Vite integration)**:
   - `@3d-dice/dice-box` runs physics calculations in an offscreen worker and relies on WebAssembly binaries (Ammo/Cannon), 3D GLTF models, and materials/textures. These must be served statically.
   - Rather than manually copying these files from `node_modules/@3d-dice/dice-box/dist/assets/` to `public/`, we should install `vite-plugin-static-copy` to automate this on build/dev.
   - Configure the static copy plugin in `vite.config.js` to place assets under `public/dice-box/`, and configure the `DiceBox` instance option `assetPath` to reference `/dice-box/`.

### B. Connecting the FastAPI WebSocket endpoint dynamically
1. **Dynamic Client Identification**:
   - Currently, `GameUI.jsx` hardcodes `user_1` as the client ID (line 14).
   - In `App.jsx` line 43, `GameUI` is instantiated with the selected character object:
     `<GameUI pin={userPin} character={activeCharacter} />`
   - Therefore, `GameUI.jsx` should receive `character` as a prop and use it to dynamically set the client ID:
     `const clientId = character?.character_name || 'unknown_user';`
2. **URL-Encoding client IDs**:
   - Because character names can contain spaces (e.g. "Kaelen Shadowweaver") which are invalid in raw WebSocket URLs, we must URL-encode the client ID:
     `const wsUrl = \`ws://127.0.0.1:8000/ws/\${encodeURIComponent(clientId)}\`;`
3. **Message Transmission and Parsing**:
   - The user inputs text, which is captured and sent over the socket in `handleSend`.
   - Currently, the backend expects either raw text or JSON. If we transition to structured JSON messages, we can pass:
     `ws.send(JSON.stringify({ text: input }));`
   - For incoming messages, the frontend must parse `event.data`. Since the backend sends a combination of JSON welcome handshakes and plain-text broadcasts, a hybrid parser is needed:
     - Check if `event.data` can be parsed as JSON. If yes, extract fields (`type`, `text`).
     - If no, treat as plain text. If a plain-text roll broadcast is received (e.g., `Client X rolled 2d6: [4, 2] = 6`), apply regex to extract the count, sides, and individual die values, then feed them into the 3D dice box (using `box.roll(notation, { results })`) to show the visual roll matching the backend values.

---

## 3. Caveats

- **Package Installation**: Did not execute `npm install @3d-dice/dice-box` or configure/run the frontend code directly in this environment, as we are operating in a read-only investigation archetype.
- **Three.js rendering performance**: `@3d-dice/dice-box` uses WebGL. In lower-end systems or virtualization, there might be frame rate issues. We assume hardware acceleration is available.
- **WASM MIME Types**: Depending on the hosting server (e.g., in production), WebAssembly files (`.wasm`) might require specific MIME headers (`application/wasm`) to load correctly. Vite handles this locally, but production deployments might need explicit web server configuration.

---

## 4. Conclusion

The React frontend has a clean glassmorphic structure, but its integration with the backend and 3D dice box is currently blocked by three issues:
1. **Backend authentication logic error** which prevents first-time character creation for new PINs.
2. **Frontend naming discrepancy** (`char.name` vs `char.character_name`) causing blank operative cards.
3. **Hardcoded client IDs** in `GameUI.jsx` WebSocket connection.

Integrating `@3d-dice/dice-box` is highly feasible by setting up `vite-plugin-static-copy` to automate asset delivery, placing an absolute overlay container with `pointer-events-none` in `GameUI.jsx`, and parsing incoming roll broadcasts (either via regex or upgrading the backend to structured JSON) to trigger identical physical rolls in the 3D canvas.

---

## 5. Verification Method

### A. To Verify Backend Character Creation Fix:
1. Apply the suggested modification to `backend/main.py`'s `create_character` function to only authenticate existing PINs or permit registrations when a PIN does not yet have associated characters.
2. Test by running the backend server and sending a `POST` request to `/characters` with a new, unused `username` (PIN) value, confirming it returns a `200 OK` (success) status and registers the user instead of returning `401 Unauthorized`.

### B. To Verify Character Name Mismatch Fix:
1. Modify `frontend/src/components/CharacterSelect.jsx` lines 46 and 51 to replace `char.name` with `char.character_name`.
2. Launch the frontend and verify that character names are displayed correctly on the operatives selection cards.

### C. To Verify WebSocket & 3D Dice Integration:
1. Run `python backend/test_ws.py` to ensure uvicorn starts and WebSocket messages are correctly routed between multiple clients.
2. In `GameUI.jsx`, verify that changing the hardcoded `user_1` to `encodeURIComponent(character.character_name)` resolves to a valid connection (e.g., `ws://127.0.0.1:8000/ws/Kaelen%20Shadowweaver`).
3. Send `/roll 2d6` in the terminal input, and verify that the message broadcast triggers `box.roll("2d6", { results: [...] })` with the correct values on the 3D canvas.

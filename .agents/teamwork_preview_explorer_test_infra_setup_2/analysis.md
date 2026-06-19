# TaleOS V1 E2E Testing Infrastructure Analysis

## 1. Executive Summary
This report defines the End-to-End (E2E) testing layout, environment requirements, and test harness configuration for **TaleOS V1**. 
TaleOS V1 consists of a FastAPI-based backend storing data in SQLite (`taleos.db`) and a React-based Vite frontend using TailwindCSS and a 3D dice rolling library. The system uses WebSockets for real-time multiplayer coordination.

Through read-only inspection of the codebase and environment, the following has been determined:
- The backend venv does not contain `pytest`, `pytest-asyncio`, `pytest-cov`, or `httpx` (for testing REST). It contains `websockets` and `fastapi`.
- The frontend `package.json` lacks any testing dependencies (no Vitest, Testing Library, or Playwright).
- Tests must be run in a Windows environment, which introduces issues regarding the Python asyncio event loop policy, subprocess cleanup, and shell executions for npm commands.

This document proposes a dual-track testing layout:
- **Track A (Backend & API/WS Integration)**: Driven by `pytest` and `pytest-asyncio` inside the `backend/tests/` folder.
- **Track B (Frontend UI & Browser E2E)**: Driven by `Vitest` (for component tests) and `Playwright` (for browser-based E2E flows) inside the `frontend/` folder.

---

## 2. Codebase Structure & Dependency Audit

### 2.1 Backend Structure & Dependencies
The backend lives in the `backend/` directory:
- **Core Files**: `main.py` (FastAPI and WebSocket endpoints), `database.py` (SQLite schema/queries), `models.py` (Pydantic models), `fetch_srd.py` (SRD ingestion).
- **Engine Logic**: `backend/engine/combat.py` (ECT and Swarm calculation), `backend/engine/llm_bridge.py` (Gemini API bridge).
- **Venv Status**: Python 3.12.
- **Missing python packages**: `pytest`, `pytest-asyncio`, `pytest-cov`, `httpx`.
- **Existing packages**: `fastapi`, `uvicorn`, `websockets`, `pydantic`, `google-genai`.

### 2.2 Frontend Structure & Dependencies
The frontend lives in the `frontend/` directory:
- **Core Files**: `src/main.jsx`, `src/App.jsx`, `src/index.css`.
- **Components**: `src/components/Login.jsx`, `CharacterSelect.jsx`, `CharacterCreate.jsx` (Soul Forge), `GameUI.jsx` (WebSocket terminal logs & stats), `TacticalRadar.jsx` (Canvas-based radar sweep).
- **Missing packages**: `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `@playwright/test`.
- **Existing packages**: `@3d-dice/dice-box`, `react` (v19), `tailwindcss` (v4), `vite` (v8).

---

## 3. Proposed Test Directory Layout

Following the `PROJECT.md` directive of **co-located tests**, all tests will reside within their respective module folders under dedicated test subdirectories.

```
taleos/
├── backend/
│   ├── ... (source files)
│   └── tests/
│       ├── conftest.py              # Pytest configuration & database/server fixtures
│       ├── test_auth.py             # Feature 1: Login & WebSocket authorization
│       ├── test_character.py        # Feature 2: Character creation & DB persistence
│       ├── test_ws_routing.py       # Feature 3: WS envelope & custom roll/text routing
│       └── test_dm_engine.py        # Feature 4: Combat math, ECT iteration, & LLM bridge fallback
│
└── frontend/
    ├── ... (source files)
    ├── playwright.config.js         # Playwright E2E browser test configuration
    ├── tests/
    │   └── e2e/
    │       ├── auth.spec.js         # Tier 4: Browser Login & PIN validation E2E
    │       ├── character.spec.js    # Tier 4: Soul Forge operative creation E2E
    │       └── game_loop.spec.js    # Tier 4: Tactical radar, chat, & dice rolls E2E
    └── src/
        └── components/
            └── __tests__/           # Vitest component unit tests
                ├── Login.test.jsx   # Login form input validation & submission
                ├── GameUI.test.jsx  # Chat console appends & WebSocket state rendering
                └── TacticalRadar.test.jsx # Canvas drawing calls & entity rendering
```

---

## 4. Test Harness & Configuration Proposals

### 4.1 Backend Pytest Setup (`backend/tests/conftest.py`)
To isolate tests from the active database and avoid port binding collisions during parallel execution on Windows, we propose a fixture-based `conftest.py`:

```python
import asyncio
import os
import socket
import sqlite3
import subprocess
import sys
import time
import pytest

# Force selector event loop on Windows to avoid Proactor event loop errors during process termination
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

@pytest.fixture(scope="session")
def test_db_path(tmp_path_factory):
    """Creates a temporary, isolated SQLite database path for the test run."""
    db_dir = tmp_path_factory.mktemp("db")
    db_path = os.path.join(db_dir, "taleos_test.db")
    # Set DB_PATH environment variable for backend to read
    os.environ["DB_PATH"] = db_path
    
    # Initialize the database schema
    import database
    database.DB_PATH = db_path
    database.init_db()
    
    yield db_path
    
    # Clean up DB file
    if os.path.exists(db_path):
        os.remove(db_path)

def get_free_port():
    """Dynamically finds a free port to avoid 'Address already in use' errors on Windows."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("", 0))
        return s.getsockname()[1]

@pytest.fixture(scope="session")
def server_port():
    return get_free_port()

@pytest.fixture(scope="session")
def backend_server(test_db_path, server_port):
    """Spins up the FastAPI server in a background subprocess on an ephemeral port."""
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    
    env = os.environ.copy()
    env["DB_PATH"] = test_db_path
    
    server_process = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(server_port),
        ],
        cwd=backend_dir,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    
    # Wait for the port to open (up to 5 seconds)
    retries = 25
    while retries > 0:
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            if s.connect_ex(("127.0.0.1", server_port)) == 0:
                break
        time.sleep(0.2)
        retries -= 1
    else:
        server_process.terminate()
        raise RuntimeError("FastAPI server failed to start in time.")
        
    yield f"http://127.0.0.1:{server_port}", f"ws://127.0.0.1:{server_port}"
    
    # Terminate process cleanly
    server_process.terminate()
    try:
        server_process.wait(timeout=3)
    except subprocess.TimeoutExpired:
        server_process.kill()
```

### 4.2 Frontend Vitest Setup (`frontend/vite.config.js`)
Extend the current `vite.config.js` to support Vitest unit/component tests in `jsdom`:

```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    css: true,
  },
})
```

`frontend/tests/setup.js` will contain Jest DOM assertions:
```javascript
import '@testing-library/jest-dom';
```

### 4.3 Playwright E2E Setup (`frontend/playwright.config.js`)
Configures the browser E2E test suite. Crucially, it manages spinning up both the frontend and backend servers automatically:

```javascript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 2,
  workers: 1, // Keep single-threaded to prevent database locks on SQLite
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 10000,
    },
    {
      command: '..\\backend\\venv\\Scripts\\python.exe -m uvicorn main:app --port 8000',
      cwd: '..\\backend',
      url: 'http://127.0.0.1:8000/characters/health', // Mock health endpoint
      reuseExistingServer: !process.env.CI,
      timeout: 10000,
    }
  ]
});
```

---

## 5. Windows Environment Clean Run Guide

Running tests in Windows requires specific accommodations. Below are the commands to initialize, run, and clean up.

### 5.1 Step 1: Install Dependencies
Run the following from the root directory in **PowerShell**:

```powershell
# 1. Install Python testing packages in the virtual environment
.\backend\venv\Scripts\python.exe -m pip install pytest pytest-asyncio pytest-cov httpx

# 2. Install Frontend testing packages
cd frontend
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom @playwright/test

# 3. Install Playwright browser engines
npx playwright install chromium
```

### 5.2 Step 2: Execute Pytest (Backend)
Run this command from `backend/`:
```powershell
# Set test database path to avoid polluting production DB
$env:DB_PATH = "C:\Users\yorty\.gemini\antigravity\scratch\taleos\backend\taleos_test.db"
# Run pytest with coverage report for engine and main routes
.\venv\Scripts\pytest -v --cov=engine --cov=main tests/
```

### 5.3 Step 3: Execute Vitest (Frontend Components)
Run this command from `frontend/`:
```powershell
# Runs tests in watch-free mode
npx vitest run
```

### 5.4 Step 4: Execute Playwright (E2E Browser Journeys)
Run this command from `frontend/`:
```powershell
npx playwright test
```

### 5.5 Windows Quirks & Mitigations
1. **`npm.cmd` vs `npm`**: Inside Python subprocess code or batch scripts, calling `npm` fails on Windows. Always use `npm.cmd` when calling npm programmatically.
2. **Proactor Event Loop**: Pytest-asyncio on Windows uses `ProactorEventLoop` by default. Under Python 3.12, terminating a server subprocess inside `ProactorEventLoop` throws a deluge of `RuntimeError: Event loop is closed` logs. The mitigation is forcing `WindowsSelectorEventLoopPolicy` in `conftest.py`.
3. **Port Collisions**: Windows keeps ports occupied in `TIME_WAIT` for 2-4 minutes. Running multiple test files that attempt to bind to `8000` consecutively will fail. Pytest must dynamically search for a free socket port (using `get_free_port`) rather than binding to hardcoded ports.

---

## 6. Concrete Test Case Layout (Tiers 1-4)

### 6.1 Tier 1: Feature Coverage (Opaque-Box Baseline)
Ensures baseline functionality works under normal conditions. Must have at least 5 test cases per feature.

#### Feature 1: Authentication
1. **`test_login_success`**: Valid username and PIN retrieves correct character details with 200 OK.
2. **`test_login_invalid_pin`**: Valid username with incorrect PIN returns 401 Unauthorized.
3. **`test_login_nonexistent_user`**: Attempting to login with a username not in DB returns 401.
4. **`test_ws_auth_success`**: Connecting to WebSocket endpoint `/ws/{character_name}?pin={pin}` with matching PIN establishes connection.
5. **`test_ws_auth_failure`**: Connecting to WebSocket with mismatched PIN returns error envelope and closes connection with code 4003.

#### Feature 2: Character Creation
6. **`test_create_character_new_user`**: POST to `/characters` with a new username saves the character details and registers the access PIN.
7. **`test_create_character_existing_user_correct_pin`**: POST to `/characters` with an existing username and correct PIN saves a second character.
8. **`test_get_characters_list`**: GET to `/characters/{username}` returns an array of all characters created under that username.
9. **`test_character_field_persistence`**: Verify character `class`, `subclass`, `race`, and `apfe_type` columns are written exactly to the database upon creation.
10. **`test_db_initialization_on_startup`**: Verify that if `taleos.db` is deleted, startup routine initializes tables with correct schemas and constraints.

#### Feature 3: WebSocket Hub Routing
11. **`test_ws_welcome_handshake`**: Establishing connection yields a welcome message `{"type": "system", "text": "Connection established."}`.
12. **`test_ws_join_broadcast`**: Active clients receive a broadcast notification when a new client connects: `"Client {client_id} joined the session."`.
13. **`test_ws_plain_chat_broadcast`**: Sending a plain text message broadcasts it verbatim: `"Client {client_id}: {message}"` to all connected sockets.
14. **`test_ws_json_chat_broadcast`**: Sending a message inside a JSON envelope (e.g. `{"text": "Hello"}`) is parsed and broadcast properly.
15. **`test_ws_roll_broadcast`**: Sending `/roll 2d6+4` broadcasts the dice result to all clients matching the regex output format.

#### Feature 4: Backend DM Engine Flow
16. **`test_combat_command_trigger`**: Sending `/combat horde=10 ac=15 bonus=+3` triggers the swarm causality calculations and broadcasts a prose result.
17. **`test_swarm_causality_math`**: Verify swarm mathematics yield correct expected hits: `target_to_hit = ac - bonus`, `hit_chance = (21-target) / 20`, `expected_hits = size * hit_chance`.
18. **`test_ect_command_trigger`**: Sending `/ect levels=1,2,3` returns the calculated Effective Combat Tier and list of protected wards.
19. **`test_ect_fixed_point_iteration`**: Assert level inputs (e.g. `[10, 10, 2]`) execute fixed point iterations correctly, discarding the level 2 character from the ECT weight and classifying them as a ward.
20. **`test_llm_bridge_fallback`**: Mocking a Gemini API failure returns a raw system log outcome without raising an unhandled exception or crashing the server.

#### Feature 5: GameUI Dashboard (Frontend)
21. **`test_login_form_submits`**: Typing user details and clicking login calls the API endpoint.
22. **`test_character_select_renders`**: Fetched operatives are listed on screen with their names and classes.
23. **`test_init_operative_navigates`**: Clicking "+ INIT NEW OPERATIVE" transitions UI to the Soul Forge creation questionnaire.
24. **`test_dashboard_tab_switching`**: Clicking the tabs (Character, spellbook, journal) updates the active subpanel rendering.
25. **`test_terminal_logs_append`**: Receiving a WebSocket message appends a new scroll item to the chat console logs.

#### Feature 6: Tactical Radar
26. **`test_radar_canvas_initialization`**: TacticalRadar component mounts and queries canvas 2D context.
27. **`test_radar_render_player_dot`**: Entity of type 'player' draws a green circle (`#4ade80`) on the radar canvas.
28. **`test_radar_render_enemy_dot`**: Entity of type 'enemy' draws a red circle (`#ef4444`) on the radar canvas.
29. **`test_radar_label_truncation`**: Verify entity labels display only the first 4 characters of the ID.
30. **`test_radar_animation_loop`**: Confirm `requestAnimationFrame` triggers redraw sweeps periodically.

---

### 6.2 Tier 2: Boundary & Corner Cases (Robustness Testing)
Ensures the system fails gracefully or handles unusual/extreme inputs. Must have at least 5 test cases per feature.

#### Feature 1: Authentication
1. **`test_ws_auth_no_character`**: Connecting to WebSocket using a character name not registered in database raises a 4001 error.
2. **`test_login_sql_injection`**: Injecting `' OR '1'='1` in the username or PIN fields does not bypass security or cause SQLite errors.
3. **`test_auth_extreme_input_lengths`**: Submitting usernames of 1,000+ characters or PINs of 100+ characters returns 422 or 401 without buffer overflow.
4. **`test_auth_empty_strings`**: Sending empty username or PIN returns a structured validation error.
5. **`test_auth_case_sensitivity`**: Verify PIN matching is exact and username lookup is case-insensitive.

#### Feature 2: Character Creation
6. **`test_create_character_incorrect_pin_existing_user`**: Attempting to add a character to an existing account with the wrong PIN fails with 401.
7. **`test_create_character_missing_mandatory_fields`**: POSTing character creation missing `apfe_type` or `username` returns 422 Validation Error.
8. **`test_create_character_sql_injection`**: Passing SQL statements as the character name or race is stored as literal string data rather than executed.
9. **`test_create_character_special_characters`**: Check that character name containing emojis or special symbols (e.g. `!@#$`) is stored and retrieved properly.
10. **`test_db_id_stability`**: Assert that performing UPSERTs on the spells/skills DB does not alter existing primary key IDs.

#### Feature 3: WebSocket Hub Routing
11. **`test_ws_invalid_roll_format`**: Inputting `/roll 2d6++4` or `/roll invalid` returns a personal error message: `Error: Invalid roll format...` instead of broadcasting to other clients.
12. **`test_ws_dice_roll_limits`**: Inputting `/roll 101d6` or `/roll 2d1001` returns `Error: Dice roll limit exceeded. Max 100 dice and 1000 sides.`.
13. **`test_ws_client_id_collision`**: Connecting a client with an ID that is already active closes the first connection and accepts the second.
14. **`test_ws_malformed_json`**: Sending raw invalid JSON (e.g. `{` or `{"type": "roll",`) does not crash the socket handler and is treated as plain text or ignored.
15. **`test_ws_graceful_disconnect`**: When a client terminates connection abruptly (TCP reset), the server cleans up the active connection map immediately.

#### Feature 4: Backend DM Engine Flow
16. **`test_combat_invalid_params`**: Sending `/combat horde=0` or `/combat ac=-5` or `/combat bonus=abc` returns a syntax format error message.
17. **`test_combat_extreme_params`**: Sending `/combat horde=1000 ac=50 bonus=-20` handles bounds gracefully (minimum hit probability is clamped to 1/20 due to standard d20 rules).
18. **`test_ect_invalid_levels`**: Sending `/ect levels=` or `/ect levels=abc` returns a syntax validation message.
19. **`test_ect_negative_levels`**: Verify level numbers below 1 are ignored or rejected in ECT computation.
20. **`test_swarm_crits_cap`**: Verify that under high random variance, exact crits calculation never mathematically exceeds the exact hits.

#### Feature 5: GameUI Dashboard (Frontend)
21. **`test_login_frontend_pin_length`**: Submit button is disabled or validation error shown if user types a PIN shorter than 4 digits.
22. **`test_empty_operative_list_ui`**: UI correctly displays "No registered operatives found" and shows the initialization button.
23. **`test_server_offline_error_handling`**: When API server is offline, UI shows a clear connection error overlay rather than hanging indefinitely.
24. **`test_logs_max_limit`**: If logs array exceeds 500 lines, verify layout does not slow down (virtualization or truncation checks).
25. **`test_empty_chat_input_prevented`**: Pressing Enter on an empty input does not transmit empty WebSocket packets.

#### Feature 6: Tactical Radar
26. **`test_radar_out_of_bounds_coords`**: Entity coordinates like `{x: 150, y: -200}` are clamped to the canvas borders rather than drawing outside canvas area.
27. **`test_radar_missing_coords`**: Handling entities with `x` or `y` as undefined does not halt the rendering loop.
28. **`test_radar_high_density_render`**: Verify rendering 200 entities does not drop frames below 30 FPS.
29. **`test_radar_id_collision`**: Multiple entities with identical IDs render as separate dots.
30. **`test_radar_empty_entities`**: If entities array is empty, radar sweeps normally with no dots.

---

### 6.3 Tier 3: Cross-Feature Integration Flows
Verifies integrated functionality across subsystems (e.g., character creation affecting WebSocket authorization). Must include at least 5 scenarios.

1. **`test_registration_to_session_flow`**:
   - **Step 1**: Register a new user and character via `POST /characters`.
   - **Step 2**: Authenticate credentials via `POST /login` and retrieve the new character.
   - **Step 3**: Establish WebSocket connection using the character's name and registered PIN.
   - **Step 4**: Assert welcome handshake and confirm username appears in the active connections list.
2. **`test_combat_narrative_generation_flow`**:
   - **Step 1**: Establish client socket session.
   - **Step 2**: Client sends `/combat horde=5 ac=14 bonus=2`.
   - **Step 3**: Server computes math outcome, calls LLM engine for narrative.
   - **Step 4**: Verify that a WebSocket narrative message `{"type": "prose", ...}` is received by the client containing details of the combat.
3. **`test_character_level_up_ect_impact`**:
   - **Step 1**: Create a party of three characters (Level 1, 1, 1).
   - **Step 2**: Query `/ect` for the party levels, verifying ECT is 1.0 and no characters are protected wards.
   - **Step 3**: Level up one character to Level 8.
   - **Step 4**: Query `/ect` again. Verify ECT shifts and the two remaining Level 1 characters are now classified as `Protected Wards`.
4. **`test_disconnect_and_reconnect_session`**:
   - **Step 1**: Connect Client A to `/ws/ClientA?pin=1234`. Send message "Initial message".
   - **Step 2**: Terminate Client A websocket connection.
   - **Step 3**: Reconnect Client A to `/ws/ClientA?pin=1234`.
   - **Step 4**: Verify client joins the session again, is recognized, and receives new broadcasts without DB lockups.
5. **`test_roll_command_to_3d_dice_call`**:
   - **Step 1**: Establish websocket connection.
   - **Step 2**: Send `/roll 2d6+4` message.
   - **Step 3**: Parse the returned broadcast string on the client side using the frontend regex pattern.
   - **Step 4**: Verify that the extracted parameters are correctly passed to `diceBox.roll("2d6+4", {results})` with matching math results.

---

### 6.4 Tier 4: Real-world Application Scenarios (System Workloads)
Simulates actual user gameplay, multi-player coordination, and high-concurrency situations. Must include at least 5 scenarios.

1. **`test_multi_client_chat_party`**:
   - Playwright script launches three browser pages (Fighter, Rogue, Cleric).
   - Each registers and logs in.
   - Fighter types chat "Hello team!".
   - Rogue and Cleric browsers verify receipt of "Client Fighter: Hello team!".
   - Cleric types `/roll 1d20` and all screens verify the dice result and corresponding 3D dice animation.
2. **`test_horde_combat_gameplay_turn`**:
   - Fighter token is placed on coordinates `{x: 10, y: 10}`.
   - DM spawns a horde of 15 Orcs at `{x: 20, y: 20}`.
   - Both entities display on the Tactical Radar.
   - DM inputs `/combat horde=15 ac=16 bonus=+4`.
   - All player terminals display the combat narrative.
   - Fighter takes damage, updating the HP bar widget in the frontend dashboard.
3. **`test_websocket_load_concurrency`**:
   - Spawns 50 simultaneous websocket connections using python `asyncio.gather`.
   - Each socket logs in, performs connection handshakes, and periodically sends `/ping` and chat packets.
   - Verify backend server maintains <50ms response time, doesn't leak file descriptors, and handles the load without dropping packets.
4. **`test_network_dropout_auto_recovery`**:
   - Playwright loads the dashboard active session.
   - Terminate the backend FastAPI server process.
   - Frontend UI must display a `CONNECTING...` reconnection notice.
   - Restart the backend FastAPI server.
   - Frontend must automatically re-establish the WebSocket connection and restore the session without requiring the player to log back in.
5. **`test_complete_dungeon_crawl_session`**:
   - E2E script walks through a complete gameplay session:
     - Login -> Character Creation -> Welcome message -> Tactical Radar validation -> Token Movement -> Swarm Encounter -> Roll to Hit -> Damage applied -> Character selection logout.

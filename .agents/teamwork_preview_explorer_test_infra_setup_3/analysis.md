# TaleOS V1 E2E Testing Track - Test Infrastructure & Execution Plan

## 1. Executive Summary
This report defines the complete E2E testing framework, directory layout, and harness configuration for TaleOS V1. By analyzing current dependencies, we have formulated a robust testing strategy for Windows that avoids port conflicts, process orphaning, and database locks, divided into four logical test tiers.

---

## 2. Current Codebase Audit & Dependencies

### Backend Investigation
- **Location**: `backend/`
- **Dependencies (`backend/requirements.txt`)**: `fastapi`, `uvicorn`, `websockets`, `pydantic`, `google-genai` (currently installed in `backend/venv/`).
- **Core Files**:
  - `database.py`: Handles SQLite schema creation (`characters`, `world_state`, `spells`, `skills`) and query helpers.
  - `main.py`: FastAPI server containing CORS configuration, a websocket manager (`ConnectionManager`), API routes (`/login`, `/characters`), and `/ws/{client_id}` websocket logic supporting `/roll`, `/combat` (Gemini narrative generation), and `/ect` commands.
  - `engine/combat.py` & `engine/llm_bridge.py`: Core mechanics logic (combat tier calculation, swarm math, LLM bridge).
- **Existing Tests**: There are four standalone test scripts:
  - `test_srd.py`: Local DB insertion and collation test.
  - `test_srd_verification.py`: DB validation and idempotency checking (expects >=300 spells, >=18 skills).
  - `test_char_creation.py`: Direct async character creation route validation.
  - `test_ws.py`: Subprocess-based WebSocket client connection integration testing.
- **Dependency Gap**: No standard test runner or async test library is specified in `requirements.txt`. We must install:
  - `pytest` (test runner)
  - `pytest-asyncio` (async test support)
  - `pytest-cov` (coverage checks)
  - `httpx` (for async HTTP API requests)

### Frontend Investigation
- **Location**: `frontend/`
- **Dependencies (`frontend/package.json`)**: React 19, Vite 8, Tailwind CSS v4, and `@3d-dice/dice-box` for 3D dice rendering.
- **Core Files**:
  - `src/App.jsx`: Global view router (`'login'`, `'select'`, `'create'`, `'game'`).
  - `src/components/Login.jsx`: User authorization form capturing username and PIN.
  - `src/components/CharacterSelect.jsx`: Queries backend to list operatives.
  - `src/components/CharacterCreate.jsx`: Soul Forge Enneagram survey generating character recommendations.
  - `src/components/GameUI.jsx`: Main interface containing the WebSocket terminal chat logs, character diagnostics, and Tactical Radar.
- **Dependency Gap**: There are zero testing utilities or test runners in `devDependencies`. We must install:
  - `vitest` (component and unit runner)
  - `@testing-library/react` & `@testing-library/jest-dom` (React assertion helpers)
  - `jsdom` (simulated browser environment)
  - `@playwright/test` (browser-driven E2E browser tests)

---

## 3. E2E Test Architecture & Directory Layout

To maintain layout compliance and keep test files cleanly structured, the following layout is proposed:

```text
taleos/
├── backend/
│   ├── tests/
│   │   ├── conftest.py             # Pytest setup, DB migrations, lifespan client
│   │   ├── test_auth.py            # API authentication routes & validation
│   │   ├── test_database.py        # Database schema, idempotency, SRD integrity
│   │   ├── test_engine.py          # Math logic (ECT, Swarm Matrix) & LLM stubs
│   │   └── test_websocket.py       # WebSocket routing, connection limits, and rolls
├── frontend/
│   ├── tests/
│   │   ├── setup.js                # Vitest global environment setup (mocks jsdom)
│   │   ├── Login.test.jsx          # Login view and form submission tests
│   │   ├── CharacterSelect.test.jsx# Character list rendering and navigation
│   │   ├── CharacterCreate.test.jsx# Survey answers calculation and POST call
│   │   └── GameUI.test.jsx         # WebSockets event handling & terminal logs
├── tests/
│   ├── e2e/
│   │   ├── playwright.config.js    # Playwright E2E configuration file
│   │   ├── global-setup.js         # Starts test backend and seeds SQLite DB
│   │   ├── auth.spec.js            # E2E test for Login -> Select -> Create character flow
│   │   └── gameplay.spec.js        # E2E test for WebSocket connection, commands, & log feed
```

---

## 4. Harness Configuration

### A. Pytest (Backend) Configuration
File: `backend/tests/conftest.py`
```python
import os
import pytest
import sqlite3
from fastapi.testclient import TestClient
from main import app
import database

# Override database path to use a dedicated test file
TEST_DB_PATH = os.path.join(os.path.dirname(__file__), "taleos_test.db")

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    # Patch database DB_PATH
    original_db_path = database.DB_PATH
    database.DB_PATH = TEST_DB_PATH
    
    # Initialize schema
    database.init_db()
    
    yield
    
    # Clean up test database
    database.DB_PATH = original_db_path
    if os.path.exists(TEST_DB_PATH):
        try:
            os.remove(TEST_DB_PATH)
        except PermissionError:
            pass

@pytest.fixture
def client():
    # Returns an in-process TestClient that manages the FastAPI lifecycle
    with TestClient(app) as c:
        yield c
```

File: `backend/pytest.ini`
```ini
[pytest]
asyncio_mode = auto
asyncio_default_fixture_loop_scope = function
testpaths = tests
python_files = test_*.py
```

### B. Vitest (Frontend Component) Configuration
File: `frontend/vite.config.js` (add test block)
```javascript
export default defineConfig({
  plugins: [react(), tailwindcss(), viteStaticCopy({...})],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
  }
})
```

File: `frontend/tests/setup.js`
```javascript
import { expect, afterEach, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import * as matchers from '@testing-library/jest-dom/matchers';

expect.extend(matchers);

// Mock WebGL/Canvas dependencies for 3D Dice Box
vi.mock('@3d-dice/dice-box', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      init: vi.fn().mockResolvedValue(true),
      roll: vi.fn().mockResolvedValue([]),
      clear: vi.fn(),
    }))
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
```

### C. Playwright (Browser E2E) Configuration
File: `tests/e2e/playwright.config.js`
```javascript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './',
  timeout: 30000,
  expect: { timeout: 5000 },
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  // Automatically boot the frontend dev server
  webServer: {
    command: 'npm run dev --prefix ../../frontend',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 10000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
```

---

## 5. Windows Test Execution Cleanliness Strategy

Windows systems require specific strategies to avoid flaky runs and hanging processes:

1. **In-Process Integration Testing (WebSockets & APIs)**:
   - Always run FastAPI integration tests in-process using `fastapi.testclient.TestClient`. It executes WebSockets in-process, bypassing the need to bind to localhost ports, which avoids port conflicts and orphan subprocesses.
2. **Process Tree Termination**:
   - For E2E tests (Playwright) which must spin up actual HTTP/WS servers, use Node’s `tree-kill` library or the Windows shell command `taskkill /F /T /PID <pid>` on teardown to kill both the parent Python runner and child uvicorn processes.
3. **Database Concurrency & Locks**:
   - SQLite can raise `database is locked` on Windows. Tests should enable WAL mode and set a busy timeout during connection setups:
     ```python
     conn = sqlite3.connect(DB_PATH)
     conn.execute("PRAGMA journal_mode=WAL;")
     conn.execute("PRAGMA busy_timeout=5000;")
     ```
4. **Isolated Test Database**:
   - The test runner must execute using a separate SQLite file (`taleos_test.db`), initialized before runs and completely unlinked upon teardown.

---

## 6. Detailed Test Case Tiers (Tiers 1-4)

### Tier 1: Critical Path / Smoke Tests (Auth & DB Verification)
- **Scope**: User authentication, character creation DB mapping, and basic API endpoints.
- **Key Verifications**:
  - `POST /login` with correct credentials returns 200 OK and character object.
  - `POST /login` with incorrect pin returns 401 Unauthorized.
  - `POST /characters` maps character properties (race, class, subclass, enneagram apfe_type) and returns a success status.
  - Querying `GET /characters/{username}` returns the correct array of characters.
- **Execution Command (Backend)**:
  ```powershell
  cd backend
  .\venv\Scripts\pytest.exe tests/test_auth.py
  ```

### Tier 2: Interactive Session (WebSocket Commands & Narratives)
- **Scope**: Bidirectional WebSocket communication and server command executors.
- **Key Verifications**:
  - Connecting with invalid credentials immediately closes the socket with close code `4003`.
  - Connecting with a duplicate Client ID successfully closes the first connection with close code `1000` (collision handler).
  - Sending `/roll 2d6+4` returns a broadcast message matching regex `Client \w+ rolled 2d6 \+ 4: \[\d+, \d+\] \+ 4 = \d+`.
  - Sending invalid roll formats returns a targeted error message sent to that client only.
  - Sending `/ect levels=3,4,5` executes the fixed-point average and returns the correct ECT and protected wards string.
  - Sending `/combat horde=10 ac=15 bonus=+3` runs the Swarm matrix and calls the prose generator.
- **Execution Command (Backend)**:
  ```powershell
  cd backend
  .\venv\Scripts\pytest.exe tests/test_websocket.py
  ```

### Tier 3: UI & Tabbed Dashboard Integrity (Frontend Component Tests)
- **Scope**: Frontend rendering and core React component functionality in a mocked browser environment.
- **Key Verifications**:
  - `Login.jsx` properly triggers callback `onLogin` with values upon button press.
  - `CharacterSelect.jsx` lists returned operative cards or displays fallback text if none exist.
  - `CharacterCreate.jsx` calculates the correct Enneagram profile based on answered questions and registers the selected operative.
  - `GameUI.jsx` displays the connection status, renders the Tactical Radar, and formats incoming logs.
- **Execution Command (Frontend)**:
  ```powershell
  cd frontend
  npm run test
  ```

### Tier 4: Integrated Systems & Edge Cases (Browser-driven E2E Tests)
- **Scope**: Full browser tests using Playwright simulating a live player journey.
- **Key Verifications**:
  - Playwright loads the frontend, registers a new character through the Enneagram survey, selects the character, and joins the Game UI.
  - Submits a `/roll` command inside the input box and validates that the 3D dice canvas is invoked.
  - Simulates a sudden backend disconnect and verifies that the UI displays a reconnection warning and recovers when the backend is restored.
- **Execution Command (Root)**:
  ```powershell
  cd tests/e2e
  npx playwright test
  ```

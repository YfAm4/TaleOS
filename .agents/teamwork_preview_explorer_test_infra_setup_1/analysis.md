# TaleOS V1 E2E Test Infra Setup — Detailed Analysis

## 1. Directory Structure and Dependencies Analysis

We conducted an empirical analysis of the codebase at `C:\Users\yorty\.gemini\antigravity\scratch\taleos`. The repository contains two distinct modular folders: `backend/` and `frontend/`.

### 1.1 Backend Module Structure
The backend is a FastAPI application with SQLite database persistence and custom mechanics.
- **Entry Point**: `backend/main.py`
- **Database Schema & Actions**: `backend/database.py` (defines schema for `characters`, `world_state`, `spells`, `skills`)
- **Pydantic Models**: `backend/models.py`
- **Core DM Engine**: `backend/engine/` (includes `combat.py` for swarm combat and ECT calculations, `llm_bridge.py` for text generation)
- **Virtual Environment**: `backend/venv/` (contains a Windows python environment with `Scripts/`)

#### Backend Dependency Inventory (pip list):
- `fastapi` (0.137.1)
- `uvicorn` (0.49.0)
- `pydantic` (2.13.4)
- `websockets` (16.0)
- `google-genai` (2.8.0)
- `httpx` (0.28.1)
- *Note*: Lacks dedicated testing packages (`pytest`, `pytest-asyncio`, `pytest-cov`).

### 1.2 Frontend Module Structure
The frontend is a single-page React app bundled with Vite and TailwindCSS.
- **Entry Point**: `frontend/index.html` and `frontend/src/main.jsx`
- **Vite Configuration**: `frontend/vite.config.js` (uses React plugin and `vite-plugin-static-copy` to move 3D dice box assets)
- **State & Views**: `frontend/src/App.jsx` (views: `'login'`, `'select'` (CharacterSelect), `'create'` (CharacterCreate/Soul Forge), `'game'` (GameUI/Dashboard))
- **Core Components**:
  - `Login.jsx` (PIN authentication)
  - `CharacterSelect.jsx` (Awaken Champion selection)
  - `CharacterCreate.jsx` (Soul Forge flow)
  - `GameUI.jsx` (Dashboard tabs: Character, Spellbook, Journal, Quests, Inventory, Map, Combat, Settings)
  - `TacticalRadar.jsx` (2D grid radar visualization)

#### Frontend Dependency Inventory (package.json):
- **Core Dependencies**: `react` (^19.2.6), `react-dom` (^19.2.6), `@3d-dice/dice-box` (^1.1.4), `@tailwindcss/postcss` (^4.3.1), `@tailwindcss/vite` (^4.3.1), `vite-plugin-static-copy` (^4.1.1)
- **Dev Dependencies**: `vite` (^8.0.12), `eslint` (^10.3.0), `postcss` (^8.5.15), `tailwindcss` (^4.3.1)
- *Note*: Lacks unit/component testing packages (`vitest`, `jsdom`, `@testing-library/react`) and E2E browser testing packages (`@playwright/test`).

---

## 2. E2E Test Harness Configuration

To support co-located testing (as per layout guidelines), we propose integrating the tests into the existing backend/ and frontend/ modules, plus a root-level E2E runner script.

### 2.1 Backend Pytest Harness
A pytest-based harness inside `backend/tests/` to run unit, DB, API, and WebSocket protocol tests in isolation.

#### `backend/pytest.ini`
```ini
[pytest]
asyncio_mode = auto
testpaths = tests
python_files = test_*.py
```

#### `backend/tests/conftest.py`
Provides a temporary SQLite database to prevent polluting dev data, setups an async event loop suitable for Windows, and exposes client fixtures:
```python
import os
import sys
import pytest
import asyncio
import sqlite3

# Inject backend root to Python path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import database
from main import app

@pytest.fixture(scope="session", autouse=True)
def test_db():
    original_db_path = database.DB_PATH
    test_db_path = os.path.join(os.path.dirname(database.DB_PATH), "taleos_test.db")
    database.DB_PATH = test_db_path
    
    # Initialize the test DB schema
    database.init_db()
    
    yield
    
    # Tear down test DB
    if os.path.exists(test_db_path):
        try:
            os.remove(test_db_path)
        except Exception:
            pass
    database.DB_PATH = original_db_path

@pytest.fixture(scope="session")
def event_loop():
    if sys.platform == "win32":
        loop = asyncio.ProactorEventLoop()
    else:
        loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()
```

### 2.2 Frontend Vitest Harness (Component & Unit)
Integrated into the `frontend/` package to test React rendering and UI actions in a virtual browser context.

#### `frontend/vitest.config.js`
```javascript
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/tests/setup.js',
    include: ['src/**/*.{test,spec}.{js,jsx}'],
  },
})
```

#### `frontend/src/tests/setup.js`
```javascript
import '@testing-library/jest-dom'
```

### 2.3 Playwright E2E Harness (System Integration)
Configured to drive browser flows through Chromium, targeting the fully integrated React frontend and FastAPI backend.

#### `frontend/playwright.config.js`
```javascript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30 * 1000,
  expect: { timeout: 5000 },
  fullyParallel: false, // E2E tests are run sequentially to avoid DB locking
  workers: 1,
  reporter: 'list',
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
});
```

---

## 3. Concrete Test Tier Proposal

We propose dividing the test suite into 4 tiers to verify the application from low-level algorithms up to full system simulations.

### 3.1 Tier 1: Unit & Database Tests
Tests isolated backend DB queries, algorithms, and static frontend lookup databases.
- **Backend Tests (`backend/tests/`)**:
  - `test_database.py`: Verifies SQLite schema initialization, character insertion (`create_character`), authentication hashing/matching (`authenticate_user`), and bulk operations for spells/skills.
  - `test_combat.py`: Verifies ECT calculations (`calculate_ect`) and swarm combat resolution (`swarm_causality_matrix`).
  - `test_dice.py`: Verifies `/roll` parsing and generation bounds.
- **Frontend Tests (`frontend/src/tests/`)**:
  - `entityDB.test.js`: Verifies `entityDB.js` lookup functionality.
  - `FeatureTooltip.test.jsx`: Verifies tooltips display the correct class/race D&D data.

### 3.2 Tier 2: API & Integration Tests
Tests HTTP endpoints, WebSocket authentication, client collision, and socket protocol envelopes.
- **Backend HTTP API Tests (`backend/tests/`)**:
  - `test_api_auth.py`: Tests `/login` responses (valid PIN vs invalid PIN).
  - `test_api_character.py`: Tests `/characters` endpoints for retrieval and creation.
- **Backend WebSocket Protocol Tests (`backend/tests/`)**:
  - `test_ws_auth.py`: Validates WebSocket auth query parameters (PIN validation, database matching, invalid characters rejection).
  - `test_ws_collision.py`: Verifies that a duplicate connection under the same client ID kills the old connection with code 1000 and retains the new connection.
  - `test_ws_commands.py`: Exercises `/roll`, `/combat`, and `/ect` command routing, error isolation (errors returned only to sender), and standard message broadcasts.

### 3.3 Tier 3: Frontend UI Flow & Component Tests
Tests DOM interactions, form validations, view transitions, and layout configurations.
- **Frontend Component Tests (`frontend/src/tests/`)**:
  - `Login.test.jsx`: Simulates entering a username and PIN, submitting, and validating view transition callbacks.
  - `CharacterCreate.test.jsx`: Tests "Soul Forge" inputs (Race, Class, Subclass, PIN), validation errors, and submission.
  - `CharacterSelect.test.jsx`: Verifies rendering character cards, selecting one, and clicking "Awaken Champion".
  - `GameUI.test.jsx`: Verifies sidebar layout, chat logs, terminal entry, and the 8 tabs (switching panel visibility).

### 3.4 Tier 4: E2E Full-System Simulation
Tests full multi-component user journeys running against a live backend and frontend server.
- **Playwright Tests (`frontend/e2e/`)**:
  - `auth_flow.spec.js`: E2E journey from the Login screen, entering invalid credentials, entering correct credentials, selecting a character, and asserting successful WebSocket connectivity on the dashboard.
  - `soul_forge.spec.js`: E2E journey from registration, navigating to the Character Creator, choosing race/class, naming the character, submitting, and verifying the new character shows up in the selection screen.
  - `gameplay.spec.js`: Connects to a session, types chat messages and `/roll` commands, and verifies that the frontend UI parses the WebSocket envelopes correctly and updates the terminal history and character stat bars.
  - `multi_client.spec.js`: Simulates two separate browser sessions (Player 1 and Player 2). Verifies that Player 1's actions (chat, rolls) are broadcasted to Player 2 in real-time, and that Player 2's disconnection sends a proper system notification to Player 1.

---

## 4. Windows Execution Plan

### 4.1 Dependency Verification
To support these test frameworks, run the following commands to install dependencies:

**Backend (Python)**:
```powershell
backend\venv\Scripts\pip install pytest pytest-asyncio pytest-cov httpx
```

**Frontend (Node)**:
```powershell
cd frontend
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom jsdom @playwright/test
npx playwright install chromium
```

### 4.2 Windows Safe Execution Command Commands

#### Run Tier 1 & 2 tests (Pytest):
```powershell
# Set PYTHONPATH and execute pytest in the backend directory
$env:PYTHONPATH="backend"
backend\venv\Scripts\pytest backend/tests/
```

#### Run Tier 3 tests (Vitest):
```powershell
cd frontend
npx vitest run
```

### 4.3 Unified E2E Test Runner for Windows (`run_e2e.py`)
To prevent the common Windows pitfall of orphaned Node or Uvicorn processes locking up ports (8000 and 5173), we propose a top-level runner script that automatically releases ports before/after runs, initializes a clean database, and runs the E2E suite.

We propose placing this script at `C:\Users\yorty\.gemini\antigravity\scratch\taleos\run_e2e.py` (read-only proposed content):

```python
import os
import sys
import subprocess
import time
import socket

PORT_BACKEND = 8000
PORT_FRONTEND = 5173

def is_port_in_use(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(('127.0.0.1', port)) == 0

def kill_process_on_port(port):
    if sys.platform == "win32":
        try:
            # Query netstat for the PID occupying the port
            output = subprocess.check_output(f'netstat -ano | findstr :{port}', shell=True).decode()
            pids = set()
            for line in output.strip().split('\n'):
                parts = line.split()
                if len(parts) >= 5:
                    pids.add(parts[-1])
            for pid in pids:
                if pid != '0':
                    print(f"Killing process {pid} on port {port}...")
                    subprocess.run(f"taskkill /F /PID {pid}", shell=True)
        except subprocess.CalledProcessError:
            pass

def main():
    print("Pre-flight check: cleaning ports...")
    kill_process_on_port(PORT_BACKEND)
    kill_process_on_port(PORT_FRONTEND)

    # Isolated test database path
    env = os.environ.copy()
    env["DB_PATH"] = os.path.abspath("backend/taleos_test.db")

    print("Starting backend FastAPI server...")
    backend_proc = subprocess.Popen(
        ["backend/venv/Scripts/python", "-m", "uvicorn", "main:app", "--host", "127.0.0.1", "--port", str(PORT_BACKEND)],
        cwd="backend",
        env=env
    )

    print("Starting frontend Vite server...")
    frontend_proc = subprocess.Popen(
        ["npm", "run", "dev"],
        cwd="frontend",
        shell=True # Required on Windows to execute npm cmd wrapper
    )

    # Polling ports
    print("Waiting for servers to start...")
    retries = 30
    while retries > 0:
        if is_port_in_use(PORT_BACKEND) and is_port_in_use(PORT_FRONTEND):
            print("Both servers are successfully running!")
            break
        time.sleep(0.5)
        retries -= 1
    else:
        print("Timeout waiting for servers. Aborting...")
        backend_proc.terminate()
        frontend_proc.terminate()
        sys.exit(1)

    print("Running Playwright E2E tests...")
    try:
        res = subprocess.run(
            ["npx", "playwright", "test"],
            cwd="frontend",
            shell=True
        )
        exit_code = res.returncode
    except Exception as e:
        print(f"Error running playwright: {e}")
        exit_code = 1
    finally:
        print("Cleaning up processes...")
        backend_proc.terminate()
        backend_proc.wait()
        
        frontend_proc.terminate()
        frontend_proc.wait()
        # Ensure Vitest/Vite children are fully killed on Windows
        kill_process_on_port(PORT_FRONTEND)
        kill_process_on_port(PORT_BACKEND)
        
        # Remove test database
        test_db = os.path.abspath("backend/taleos_test.db")
        if os.path.exists(test_db):
            try:
                os.remove(test_db)
                print("Cleaned up E2E test database.")
            except Exception as e:
                print(f"Could not remove test database: {e}")

    sys.exit(exit_code)

if __name__ == "__main__":
    main()
```

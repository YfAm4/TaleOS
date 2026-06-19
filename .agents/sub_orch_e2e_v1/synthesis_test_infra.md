# Synthesis Report — E2E Test Infra Setup (Milestone 1)

## Consensus Findings
- **Missing Dependencies**: All three explorers confirmed that the workspace currently lacks any testing frameworks. `pytest`, `pytest-asyncio`, `httpx` (for backend) and `vitest`, `jsdom`, `@playwright/test` (for frontend) must be installed.
- **Port/Process Orphaning on Windows**: Direct execution of subprocesses for Uvicorn and Vite is highly flaky on Windows. Terminating Uvicorn leaves orphaned child processes running on port 8000, causing subsequent runs to crash or connect to stale processes.
- **Testing Approach**:
  - Backend unit/integration tests: Use in-process testing using `FastAPI` / `httpx.AsyncClient` or `TestClient` via `pytest` to bypass port-binding flakiness.
  - Frontend component tests: Use `Vitest` with `jsdom`.
  - E2E flow tests: Use `Playwright` to launch real browsers.
- **Directory Layout**:
  - Backend tests in `backend/tests/`.
  - Frontend component tests in `frontend/src/tests/`.
  - Playwright E2E browser tests in `frontend/e2e/`.

## Resolved Conflicts / Unique Strategies
- **Database Isolation (Explorer 2)**: To avoid contaminating or corrupting `backend/taleos.db` (used in development/manual play), backend testing must run on an isolated test database (e.g. `test_taleos.db`). This will be configured in `backend/tests/conftest.py` by dynamically setting `os.environ["DB_PATH"]`.
- **Orphan Process Cleanup (Explorer 1 & 3)**: A unified python test runner script (`run_e2e.py`) at the project root will manage the Uvicorn and Vite server lifecycles for Playwright E2E runs. It will query port status using `netstat` and run `taskkill` to force-kill orphaned processes on ports 8000 and 5173 before and after test execution.
- **Mocking Constraints (Explorer 3)**:
  - **WebGL/Dice Box**: Vitest component tests run in `jsdom` which lacks WebGL support. We must mock `@3d-dice/dice-box` to prevent rendering crashes in UI tests.
  - **LLM/GenAI**: The LLM Dungeon Master call uses the `google-genai` client, which depends on `GEMINI_API_KEY`/`GOOGLE_API_KEY`. The test suite must include mock wrappers or fallback paths to run correctly when keys are absent.

## Action Plan
1. **Dependency Installation**:
   - Backend: Install `pytest`, `pytest-asyncio`, `pytest-cov`, `httpx` and update `backend/requirements.txt`.
   - Frontend: Install `vitest`, `@testing-library/react`, `jsdom`, `@playwright/test` and update `frontend/package.json`.
2. **Directory & Harness Setup**:
   - Create `backend/tests/` and write `conftest.py`.
   - Create `frontend/src/tests/` and write Vitest mocks for `@3d-dice/dice-box`.
   - Create `frontend/e2e/` and write `playwright.config.js`.
3. **Execution Scripts**:
   - Write a PowerShell script or a Python runner (`run_e2e.py`) to run tests.

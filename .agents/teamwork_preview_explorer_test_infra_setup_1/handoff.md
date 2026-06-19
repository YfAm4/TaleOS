# Handoff Report — TaleOS V1 E2E Test Infra Setup

## 1. Observation
- **Codebase Layout**:
  - Backend directory contains: `main.py`, `database.py`, `models.py`, `requirements.txt`, `venv/`, and scripts `test_srd.py`, `test_srd_verification.py`, `test_char_creation.py`, and `test_ws.py`.
  - Frontend directory contains: `package.json`, `vite.config.js`, `src/App.jsx`, and folders `src/components/`, `node_modules/`.
- **Existing Dependencies**:
  - `backend/requirements.txt` includes only: `fastapi`, `uvicorn`, `websockets`, `pydantic`, `google-genai`.
  - Running `backend\venv\Scripts\python -m pip list` confirmed that testing libraries (`pytest`, `pytest-asyncio`, `pytest-cov`, `httpx`) are missing.
  - `frontend/package.json` includes React, Tailwind, and static copy plugins, but lacks `vitest`, `jsdom`, `@testing-library/react`, and `@playwright/test`.
- **Existing Test Execution**:
  - Running `backend\venv\Scripts\python backend\test_srd.py` outputs: `"Database helper tests passed successfully!"`
  - Running `backend\venv\Scripts\python backend\test_srd_verification.py` outputs: `"All empirical verifications passed!"`
  - Running `backend\venv\Scripts\python backend\test_char_creation.py` outputs: `"Third character creation with invalid PIN correctly raised 401!"`
  - Running `backend\venv\Scripts\python backend\test_ws.py` outputs: `"All WebSocket integration tests passed successfully!"`

## 2. Logic Chain
1. **Co-location of Tests**: To comply with the `PROJECT.md` co-location layout constraint, unit/integration tests for the backend must go to `backend/tests/` and frontend unit/component tests to `frontend/src/tests/`.
2. **Missing Test Tooling**: Because the project files (`requirements.txt`, `package.json`) do not reference testing frameworks, we must explicitly add `pytest`, `pytest-asyncio`, `vitest`, and `@playwright/test` to the respective configuration files.
3. **Windows Execution Compatibility**: Standard bash commands (e.g. `export PYTHONPATH=backend`) and shell environment activation (e.g. `source venv/bin/activate`) fail or act inconsistently across Windows PowerShell and Cmd. Calling `backend\venv\Scripts\python` directly and using Powershell env assignment (e.g. `$env:PYTHONPATH="backend"`) ensures consistent environment invocation.
4. **Subprocess Port Locking**: On Windows, child processes started by `npm run dev` (Vite) and `uvicorn` may not terminate when the parent runner process receives a termination signal. To prevent port locking, we need a unified runner (`run_e2e.py`) that uses `netstat` and `taskkill` to force-kill processes on ports `8000` and `5173` before and after E2E runs.

## 3. Caveats
- **Fixed Ports**: The proposed configurations and scripts assume that the backend runs on port 8000 and the frontend on port 5173.
- **Internet Access for Playwright**: Installing Playwright requires `npx playwright install`, which triggers network requests to download browser binaries. In a completely offline environment, these binaries must be pre-installed or cached.

## 4. Conclusion
We have formulated a clean testing infrastructure layout. Backend unit/integration tests will live in `backend/tests/` using `pytest`. Frontend unit/component tests will live in `frontend/src/tests/` using `vitest`. Full-system E2E tests will live in `frontend/e2e/` using `playwright`. A python-based unified runner `run_e2e.py` will orchestrate the E2E lifecycle (start, test, cleanup, kill orphaned ports) on Windows.

## 5. Verification Method
- **Verify Existing Tests**: Execute the existing WebSocket test suite using the virtual environment:
  ```powershell
  backend\venv\Scripts\python backend\test_ws.py
  ```
- **Inspect Proposal**: Read the detailed layouts and proposed file contents in `analysis.md` inside this working directory.
- **Validate Invalidation Conditions**: Any changes to port configurations (e.g. changing frontend port from 5173) will require updating `playwright.config.js` and `run_e2e.py`.

# Milestone 4 E2E Verification Context

## Codebase under verification
1. **SQLite Database (`taleos.db`)**: Located at `backend/taleos.db`. Managed via `backend/database.py` and populated via `backend/fetch_srd.py`.
2. **FastAPI Backend (`backend/main.py`)**: Hosts rest endpoints and WebSockets at `/ws/{client_id}`.
3. **React Frontend (`frontend/`)**: Vite SPA that communicates with Backend WebSockets and loads `@3d-dice/dice-box` for physics-based dice rolls.

## Test Suites
1. `backend/test_srd.py`: Checks DB helpers, bulk insertion, ID stability, case-insensitivity, and level parsing.
2. `backend/test_srd_verification.py`: Checks spell/skill count, classic spells verification, and idempotency.
3. `backend/test_ws.py`: Tests real-time WebSocket connection, message routing, /roll command handling, limits check, and client ID collisions.
4. `frontend/` Scripts:
   - `npm run build`: Bundling/compilation safety check.
   - `npm run lint`: ES linting check.

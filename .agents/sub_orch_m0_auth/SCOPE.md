# Scope: Phase 0 — Auth Blocker Fix

## Architecture
- FastAPI Backend (`backend/main.py`)
- SQLite Database interface (`backend/database.py`)

## Objectives
- Resolve 401 blocker on `POST /login` with valid credentials.
- Ensure consistent password/PIN hashing at character creation vs validation.
- Fix WebSocket `/ws/{character_name}?pin={pin}` authentication connection logic.
- Add meaningful logging.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Investigate & Fix | Check PIN hashing mismatch between `database.py` and `main.py`. Standardize on a single hash verification logic (e.g. bcrypt/sha256). | None | IN_PROGRESS |
| 2 | Verify Auth Endpoint | Run automated pytest suite for `/login` and WebSocket connections. | M1 | PLANNED |

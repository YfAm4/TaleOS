# Project: TaleOS

## Architecture
TaleOS is an AI-powered D&D Engine consisting of:
- **SQLite Database (`taleos.db`)**: Stores character data, world state, spells, and skills.
- **FastAPI Backend (`backend/main.py`)**: Exposes REST endpoints for user authentication and character management, and a WebSocket endpoint (`/ws/{client_id}`) for real-time bidirectional game state updates, messages, and roll outcomes.
- **React Frontend (`frontend/`)**: Vite-based SPA with TailwindCSS, containing a Chat UI terminal that communicates with the backend WebSocket hub and embeds `@3d-dice/dice-box` to show 3D physics-based dice rolls.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | SRD Ingestion (M1) | Create `backend/fetch_srd.py` to ingest 300+ spells and skills into `taleos.db` | None | DONE |
| 2 | WebSocket Hub (M2) | Implement WebSocket endpoints in `backend/main.py` and verification script `backend/test_ws.py` | M1 | DONE |
| 3 | React Frontend (M3) | Integrate `@3d-dice/dice-box` and build Chat UI in React frontend | M2 | DONE |
| 4 | E2E Integration (M4) | E2E verification of dice rolls, chat commands, and database querying | M3 | DONE |

## Interface Contracts
### WebSocket Communication protocol
- **Client to Server**: Plain text or JSON message.
  - Plain text: message or command (e.g. `/roll d20`)
  - JSON message: `{"type": "roll", "dice": "d20"}` or `{"type": "chat", "text": "hello"}`
- **Server to Client**:
  - Echo or narrative prose: text string from engine.
  - JSON message: `{"type": "system", "text": "..."}` or `{"type": "roll_result", "result": 15}`

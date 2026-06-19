# TaleOS Execution Plan

## Objectives
Successfully design, implement, and verify the TaleOS D&D Engine per ORIGINAL_REQUEST.md.

## Execution Path & Milestones

### Milestone 1: SRD Ingestion (M1)
- **Goal**: Implement `backend/fetch_srd.py` to populate `taleos.db` with at least 300 spells and standard skills.
- **Approach**:
  1. Define database schema for `spells` and `skills` in `backend/database.py`.
  2. Implement `backend/fetch_srd.py` to attempt downloading an open-source D&D 5E JSON dataset.
  3. Since network mode is restricted, implement an offline fallback in `backend/fetch_srd.py` that generates 300+ standard spells and skills procedurally or from a static internal list, ensuring it succeeds offline.
  4. Verify by running the script and querying `taleos.db`.

### Milestone 2: FastAPI WebSocket Hub (M2)
- **Goal**: Implement WebSocket communication in `backend/main.py` and build `backend/test_ws.py` to verify it.
- **Approach**:
  1. Update `backend/main.py` to expand the WebSocket endpoint `/ws/{client_id}` to handle structured D&D messages (e.g. Chat, Roll, Narrative).
  2. Implement `backend/test_ws.py` using `websockets` or `asyncio` to connect to the backend, perform a handshake, and send/receive a test message.
  3. Verify by running the FastAPI server and executing the test script.

### Milestone 3: React Frontend with 3D Dice (M3)
- **Goal**: Embed `@3d-dice/dice-box` in React and implement the Chat UI.
- **Approach**:
  1. Add `@3d-dice/dice-box` to `frontend/package.json` and install dependencies.
  2. Implement the Chat UI in `frontend/src/components/GameUI.jsx` to communicate with the WebSocket endpoint.
  3. Integrate 3D Dice Box inside `GameUI.jsx` so that users can roll dice or view dice animation when a dice command is triggered.
  4. Ensure `npm run build` executes without errors.

### Milestone 4: Integration and Verification (M4)
- **Goal**: Verify the end-to-end integration and run forensic audits.
- **Approach**:
  1. Run the backend, database ingestion, and frontend.
  2. Validate that the components communicate seamlessly.
  3. Perform final verification audits.

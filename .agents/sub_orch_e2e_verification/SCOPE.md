# Scope: E2E Integration & Verification (M4)

## Goal
- Verify that the TaleOS application modules (SQLite database, SRD ingestion, FastAPI WebSocket hub, and React frontend) are fully integrated and functional.
- Validate that all acceptance criteria from `ORIGINAL_REQUEST.md` are completely met.

## Verification Requirements
1. **D&D 5E SRD Ingestion**:
   - Run `python backend/fetch_srd.py` and ensure it runs successfully.
   - Run verification scripts (`backend/test_srd.py` and `backend/test_srd_verification.py`) to confirm that `taleos.db` has >= 300 spells and 18 skills with stable primary keys and case insensitivity.
2. **FastAPI WebSocket Hub**:
   - Run the integration tests (`backend/test_ws.py`) to confirm that the WebSocket endpoint accepts connections, performs the handshake, processes message routing (including `/roll` commands), and handles error states.
3. **React Frontend**:
   - Run `npm run build` in the `frontend/` folder and ensure it finishes successfully.
   - Verify that all static assets and the `@3d-dice/dice-box` library are bundle-safe and compilation-safe.
4. **Code Quality and Integrity Forensics**:
   - Run a Forensic Audit to check that there are no integrity violations (no hardcoded test inputs/outputs, genuine implementations only).

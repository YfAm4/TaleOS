## 2026-06-18T09:29:36Z
You are Worker 1 for Milestone 4 (E2E Integration & Verification) of TaleOS.
Your working directory is C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/worker_m4_1/.
Your task is to implement the integration, packaging, and authentication fixes requested by the parent orchestrator.

Here are the detailed implementation requirements:

1. Requirements & Packaging:
   - Add `google-genai` to `backend/requirements.txt`.
   - Run the virtual environment's pip install to install the new package (`backend/venv/Scripts/pip install -r backend/requirements.txt`).
   - In `backend/engine/llm_bridge.py`, make sure that the `genai.Client()` instantiation does NOT crash the server if `GEMINI_API_KEY` is missing (e.g. wrap it lazily in `generate_prose` or handle the exception robustly).

2. Combat/Prose Engine Integration:
   - In `backend/main.py`, import `calculate_ect`, `swarm_causality_matrix` from `engine.combat`, and `generate_prose` from `engine.llm_bridge`.
   - In the WebSocket endpoint `/ws/{client_id}` message handler, check if the incoming message starts with `/combat` or `/ect`:
     - Command `/combat horde=H ac=A bonus=B` (parse using regex, e.g., `r"^/combat\s+horde=(\d+)\s+ac=(\d+)\s+bonus=([+-]?\d+)"`):
       - Parse `horde` (integer), `ac` (integer), and `bonus` (integer).
       - Call `swarm_causality_matrix(horde, ac, bonus)` to get the outcome dictionary.
       - Pass the outcome dictionary to `generate_prose(outcome)` to generate the narrative text.
       - Broadcast the resulting prose narration (e.g., as a WebSocket text message) to all connected clients.
     - Command `/ect levels=L1,L2,...` (parse using regex, e.g., `r"^/ect\s+levels=([\d,]+)"`):
       - Parse the comma-separated levels into a list of integers.
       - Call `calculate_ect(levels)` to get `ect` and `wards`.
       - Send the resulting ECT value and protected wards list as a direct personal WebSocket message back to the client who sent the command.
     - If the inputs do not match the expected formats, send an appropriate error message back to the sender.

3. Authentication & Security Integration:
   - Refactor `frontend/src/components/Login.jsx` to collect both `Username` and `Access PIN` fields in the login form.
   - Refactor `frontend/src/App.jsx` to track both `userUsername` and `userPin` in the main application state and pass them appropriately to downstream components.
   - In `frontend/src/components/CharacterSelect.jsx` and `frontend/src/components/CharacterCreate.jsx`, perform credentials checks via `POST /login` with username and pin.
   - Specifically, in `CharacterCreate.jsx`, ensure the post body to `POST /characters` uses the actual logged-in user's username and pin rather than setting both to the pin.
   - In `backend/main.py`, validate the WebSocket connection `/ws/{client_id}` (where client_id is character name) by querying the database to ensure the character exists and is owned by the user (the user's pin can be passed via a query parameter `?pin=...` or verified).
   - Ensure that test clients `client_1` and `client_2` in `backend/test_ws.py` are handled gracefully in `backend/main.py` (e.g., bypass database character checking for client IDs starting with `client_` or matching test names, or seed them dynamically) so that the automated test suite continues to pass cleanly.

4. Run and verify tests:
   - Run backend tests: `backend/venv/Scripts/python backend/test_srd.py`, `backend/test_srd_verification.py`, and `test_ws.py`. If there are any other test files, run them.
   - Run `npm run build` and `npm run lint` in `frontend/`.
   - Ensure all build and test commands run cleanly with 0 exit codes.

Write your execution logs, code changes, and test results to handoff.md in your working directory.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your parent is C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/sub_orch_e2e_verification (Conversation ID: 12fd9534-b995-4647-b105-7f425f45f05f).
Once complete, send a message back to the parent.

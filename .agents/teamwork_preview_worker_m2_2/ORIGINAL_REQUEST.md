## 2026-06-18T09:07:54Z
You are Milestone 2 Worker (teamwork_preview_worker) - Generation 2.
Your working directory is C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/teamwork_preview_worker_m2_2/.
Your goal is to address the feedback and bugs reported by Reviewers 1 and 2 on backend/main.py and backend/test_ws.py.

Reviewers' Reports to address:
1. Reviewer 1 Report: C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/teamwork_preview_reviewer_m2_1/review.md
2. Reviewer 2 Report: C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/teamwork_preview_reviewer_m2_2/review.md

Requirements:
1. AttributeError Crash: Safeguard JSON parsing in backend/main.py so that non-dictionary / null `"data"` values do not throw an AttributeError and crash the websocket connection.
2. WebSocket Connection Leak: Wrap backend/main.py's websocket endpoint's connection and loop in a try...finally block. Ensure that `manager.disconnect(client_id)` is always called upon handler exit, regardless of exceptions.
3. Connection State Corruption / Client ID Collision: In `manager.connect`, if the `client_id` is already in `self.active_connections`, close the older websocket connection cleanly (e.g., call `await self.active_connections[client_id].close(code=1000)`) before overwriting it with the new connection.
4. Test Script Enhancements: Enhance `backend/test_ws.py` to programmatically assert the new edge cases:
   - Send JSON message containing a non-dictionary `"data"` key and verify it does not crash the server connection.
   - Verify client ID collision: client 1 connects, a second connection with client_id="client_1" connects, the first connection is terminated cleanly, and the second connection remains active and functional.
5. PEP 8 Spacing and Imports: Organize imports into standard library, third-party, and local groupings. Limit line lengths to 79/88 characters where appropriate, and separate route handlers and class definitions with proper blank lines.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

When finished, write your handoff report to C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/teamwork_preview_worker_m2_2/handoff.md and send me a message with a summary.

# Context — TaleOS

## Overview
TaleOS is a D&D Engine built with a FastAPI backend and a React frontend. This directory (.agents/orchestrator) contains the Project Orchestrator state and coordination files.

## Project Structure
- `backend/`: FastAPI backend, database models, database files, and game engine code.
- `frontend/`: React + Vite + TailwindCSS frontend code.
- `.agents/`: Coordination folders for the project orchestrator and subagents.

## External Libraries
- Backend: `fastapi`, `uvicorn`, `websockets`, `pydantic`, `sqlite3`
- Frontend: `react`, `react-dom`, `@3d-dice/dice-box` (to be embedded)

## Key References
- Verbatim user request: `.agents/orchestrator/ORIGINAL_REQUEST.md`
- Project specification: `.agents/orchestrator/PROJECT.md`
- Execution plan: `.agents/orchestrator/plan.md`
- Status tracker: `.agents/orchestrator/progress.md`

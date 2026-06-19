# Context & Environment

## Environment Information
- OS: Windows
- Work Directory: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/`
- Agent Work Directory: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/sub_orch_srd_ingestion/`
- SQLite Database: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/backend/taleos.db`
- Python Executable / Venv: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/backend/venv`

## Code Layout
- `backend/database.py`: Manages SQLite schemas and helper operations. Needs tables `spells` and `skills`.
- `backend/fetch_srd.py`: To-be-written D&D 5E SRD offline-first ingestion script.
- `backend/models.py`: Database models/DTOs (if applicable).
- `backend/main.py`: FastAPI server (to be modified in later milestones).

# Scope: SRD Ingestion (M1)

## Architecture & Goal
- Build a Python script `backend/fetch_srd.py` that downloads an open-source D&D 5E SRD JSON dataset and populates a SQLite database `taleos.db` with standard spells and skills.
- The SQLite database is located at `backend/taleos.db`.
- Since we are in `CODE_ONLY` network mode, the script must attempt downloading from the GitHub API or public URLs (e.g. BoBerfly's D&D 5E SRD or equivalent spells.json/skills.json), but must implement a robust fallback to generate at least 300 parsed spells and standard skills programmatically if the internet fetch fails.

## Milestones
- Sub-Milestone 1.1: Design table schemas for spells and skills in `backend/database.py`.
- Sub-Milestone 1.2: Implement `backend/fetch_srd.py` with offline fallback.
- Sub-Milestone 1.3: Run the script, verify that querying `taleos.db` returns at least 300 parsed spells.

## Interface Contracts
- SQLite database tables:
  - `spells` (id, name, level, school, casting_time, range, components, duration, description)
  - `skills` (id, name, ability_score, description)
- `python backend/fetch_srd.py` runs without arguments and populates the tables.

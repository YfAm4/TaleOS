# Project: TaleOS V1

## Architecture
TaleOS V1 is a dark fantasy D&D Virtual Tabletop (VTT) and AI Dungeon Master (DM) Engine containing:
- **FastAPI / SQLite Backend**: Authenticates players, persists game sessions, manages the Master Causality Weaver, and runs the DM Engine calling LLM models.
- **React (Vite) Frontend**: Glassmorphic dark-fantasy interface with a permanent terminal console, tabbed gameplay dashboard, and 3D physics dice box.
- **WebSocket Protocol**: Real-time structured JSON messages coordinating narrative flow, player actions, dice requests, and spatial state updates.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| M0 | Auth Blocker Fix | Fix `POST /login` 401 blocker, correct password/PIN hashing in `database.py` and `main.py`, support WebSocket credentials. | None | PLANNED |
| M1 | Soul Forge Polish | Add `entityDB.js`, `<FeatureTooltip>`, character creation saving of class/race, and frontend UI terminology changes. | M0 | PLANNED |
| M2 | Backend DM Engine | Implement structured WebSocket protocol, Session state persistence schema, and prompt-driven DM narrative engine with LLM parser. | M1 | PLANNED |
| M3 | GameUI Dashboard | Split-screen layout (60% chat, 40% dashboard) with 8 functional tabs (Character, Spellbook, Journal, Quests, Inventory, Map, Combat, Settings). | M2 | PLANNED |
| M4 | Tactical Grid & Spatial | 3D tilted DungeonGrid with HP rings, movement parsing on backend, and map transitions to WorldMap. | M3 | PLANNED |
| M5 | E2E Pass & Hardening | Pass 100% of E2E Test Suite (Tiers 1-4) and complete Adversarial Hardening (Tier 5) with Challenger/Reviewer. | M4, E2E-Track | PLANNED |
| E2E | E2E Testing Track | (Parallel Track) Design opaque-box test runner, feature inventory, 4 test tiers, and publish `TEST_READY.md`. | M0 | PLANNED |

## Interface Contracts

### WebSocket Protocol (JSON Envelope)
#### Client -> Server
- `PLAYER_ACTION`: `{ "type": "PLAYER_ACTION", "content": "<action string>" }`
- `DICE_RESULT`: `{ "type": "DICE_RESULT", "content": { "check": "<name>", "result": int, "modifier": int, "total": int } }`
- `PING`: `{ "type": "PING" }`

#### Server -> Client
- `DM_NARRATIVE`: `{ "type": "DM_NARRATIVE", "content": "<prose>" }`
- `DICE_REQUEST`: `{ "type": "DICE_REQUEST", "content": { "check": "<name>", "modifier": "<str>", "dc": int_or_null } }`
- `STATE_UPDATE`: `{ "type": "STATE_UPDATE", "content": { "player": { "hp_current": int, "position": { "x": int, "y": int } }, "entities": [ { "id": "entity_id", "name": "name", "type": "player"|"enemy"|"npc", "position": { "x": int, "y": int }, "hp_current": int, "hp_max": int, "ac": int, "conditions": [...], "relationship": "hostile"|"neutral"|"friendly" } ] } }`
- `QUEST_UPDATE`: `{ "type": "QUEST_UPDATE", "content": { "quest_id": "<id>", "objectives": [ { "text": "<str>", "current": int, "max": int } ] } }`
- `JOURNAL_APPEND`: `{ "type": "JOURNAL_APPEND", "content": "<narrative block>" }`
- `COMBAT_START`: `{ "type": "COMBAT_START", "content": { "round": int, "initiative_order": [ { "name": "name", "initiative": int } ] } }`
- `COMBAT_END`: `{ "type": "COMBAT_END", "content": { "outcome": "victory"|"defeat", "xp_gained": int } }`
- `ERROR`: `{ "type": "ERROR", "content": "<message>" }`

## Code Layout
- `backend/`: Fast API server, SQLite database interface, DM Engine
  - `backend/main.py`: FastAPI server routes & WebSocket endpoints
  - `backend/database.py`: SQLite DB schema, queries, character creation
  - `backend/models.py`: Pydantic input/output schemas
  - `backend/engine/`: Core DM & mechanics logic
    - `backend/engine/session.py`: Game session data schema & serialization
    - `backend/engine/dm_engine.py`: LLM prompt building, narrative loop, tag parsing
    - `backend/engine/dice.py`: Server rolls & validation
- `frontend/src/`: React frontend
  - `components/Login.jsx`: Login / registration UI
  - `components/CharacterSelect.jsx`: Character select / Awaken Champion UI
  - `components/CharacterCreate.jsx`: Soul Forge / Character creation flow
  - `components/GameUI.jsx`: Main interface containing the chat terminal and tabs
  - `components/FeatureTooltip.jsx`: Floating descriptions of spells, classes, races
  - `components/tabs/`: Dashboard panels
    - `CharacterSheetTab.jsx`, `SpellbookTab.jsx`, `JournalTab.jsx`, `QuestsTab.jsx`, `InventoryTab.jsx`, `MapTab.jsx`, `CombatLogTab.jsx`, `SettingsTab.jsx`
  - `components/DungeonGrid.jsx`: Tactical map grid
  - `components/WorldMap.jsx`: Regions and cities map
  - `data/entityDB.js`: Lookup database for D&D features and races

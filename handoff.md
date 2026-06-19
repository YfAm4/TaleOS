# TaleOS V1 — Session Handoff

**Date:** 2026-06-18  
**Handing off to:** New conversation  
**Working directory:** `C:\Users\yorty\Documents\TaleOS`

---

## What This Project Is

TaleOS is a full-stack D&D Virtual Tabletop + AI Dungeon Master engine.

- **Frontend:** React + Vite at `frontend/`, runs on `http://localhost:5173`
- **Backend:** FastAPI + uvicorn at `backend/`, runs on `http://localhost:8000`
- **Database:** SQLite at `backend/taleos.db`

The player creates a character via an Enneagram-based psych assessment (APFE) that maps to a D&D class/race/subclass, then enters a live game session with an AI DM over WebSocket.

---

## Current State: What Is Built and Working

### ✅ Character Creation Flow (CharacterCreate.jsx)
- Full Enneagram assessment with D&D-flavored questions and answers.
- 9 answer options per question (maps 1:1 to APFE scoring).
- Results screen shows 3 recommended builds based on Enneagram type.
- Each build shows: Class, Subclass, Race, Key Stats, Base HP, Proficiencies, Core Features.
- The Enneagram profile titles are purely descriptive (e.g., "The Reformer") — no "Type X" phrasing.
- All 27 possible builds (9 types × 3 options) are defined in `SUGGESTION_MATRIX`.

### ✅ Backend Auth (database.py + main.py) — PARTIALLY FIXED
The subagent swarm completed the auth rewrite before quota exhaustion:
- `database.py` now has `hash_pin(pin)` and `verify_pin(stored_hash, input_pin)` using salted SHA-256.
- `create_character()` now hashes the PIN before storage.
- `authenticate_user()` now uses `verify_pin()`.
- The WebSocket handler in `main.py` now calls `database.verify_pin()` instead of raw string comparison.
- `character_class`, `character_subclass`, `character_race` columns added to the DB schema.

**⚠️ CRITICAL BLOCKER REMAINING:** The existing "Cameron" user and "test 1 (delete me eventually)" character in `taleos.db` were created before hashing was added. Their PIN is stored as plaintext `"0504"`. The new `verify_pin()` function will try to split on `"$"` — since there is no `"$"` in `"0504"`, it falls back to a direct string comparison (`stored_hash == input_pin`), which should actually still work. **Verify this is true by testing login before assuming it is broken.**

### ✅ Backend Engine (engine/llm_bridge.py)
- A `generate_prose()` function exists that calls `gemini-2.5-pro` to narrate combat outcomes.
- Uses `google.genai` SDK — requires `GOOGLE_API_KEY` or `GEMINI_API_KEY` in the environment.
- Currently only wired to the `/combat` WebSocket command. **NOT connected to free-form player text input.**

### ✅ WebSocket Dice Rolling
- `/roll NdS[+-]M` command works (e.g., `/roll 1d20+5`).

### ⚠️ GameUI.jsx — Shell Only
- Renders a split view: Left = terminal/chat, Right = tactical radar.
- The radar is purely decorative (fake animated dots, not real entity positions).
- Text typed into the terminal broadcasts to all connected clients but does **NOT** call the LLM. Free-form text just echoes back.
- Stats sidebar shows "INTEGRITY (HP)" and "ENERGY" — not class-aware.

### ⚠️ CharacterSelect.jsx — Needs Wording/Visual Overhaul
- Shows "SELECT OPERATIVE", "USER ALIAS", "TYPE: APFE-1", "STATUS: ACTIVE".
- Must be redesigned (see implementation plan Phase 1B).

---

## What the Subagent Swarm Touched (Before Quota Exhaustion)

The swarm made it through approximately **Phase 0 (Auth Fix)** before dying:

| File | Change Made |
|---|---|
| `backend/database.py` | Added `hash_pin()`, `verify_pin()`, updated `create_character()`, `authenticate_user()`, and added `character_class/subclass/race` columns |
| `backend/main.py` | WebSocket now calls `database.verify_pin()` instead of inline plaintext check |
| `backend/requirements.txt` | Updated (check for any new deps) |
| `backend/test_adversarial_auth.py` | New adversarial auth test file written |
| `backend/test_pin_hashing_edges.py` | New edge-case PIN hashing tests |
| `backend/tests/` | New tests directory created |

**Nothing was touched in the frontend.** `CharacterCreate.jsx`, `CharacterSelect.jsx`, `GameUI.jsx` are all unmodified from the pre-swarm state.

---

## Full Outstanding Work (Ordered by Dependency)

### Phase 0 — ALMOST DONE
- [ ] Test login with "Cameron" / PIN "0504" to confirm `verify_pin` fallback works.
- [ ] If it fails, run a one-time migration to re-hash the existing plaintext PIN in `taleos.db`.
- [ ] Run `backend/test_adversarial_auth.py` to verify the auth tests pass.

### Phase 1 — Soul Forge Polish (Frontend)
- [ ] Create `frontend/src/data/entityDB.js` — centralized dictionary for all D&D features and races.
- [ ] Create `frontend/src/components/FeatureTooltip.jsx` — hover-activated glassmorphic tooltip, colored by entity category.
- [ ] Modify `CharacterCreate.jsx` — wrap feature names and race names in `<FeatureTooltip>`.
- [ ] Overhaul `CharacterSelect.jsx` — "Awaken, Champion" wording, show class/race from DB, glassmorphic cards.
- [ ] Modify `CharacterCreate.jsx` confirm action — POST `character_class`, `character_subclass`, `character_race` to backend on confirm.

### Phase 2 — Backend DM Engine
- [ ] Create `backend/engine/dm_engine.py` — assembles the LLM system prompt from character state + session context, calls the LLM, parses structured `##TAG##` responses.
- [ ] Create `backend/engine/session.py` — `Session`, `MapEntity`, `Quest`, `CombatState` dataclasses + SQLite persistence.
- [ ] Refactor `main.py` WebSocket handler — parse incoming JSON envelopes by `type` field (`PLAYER_ACTION`, `DICE_RESULT`). Route free-form text through `dm_engine.py`. Emit typed response messages (`DM_NARRATIVE`, `DICE_REQUEST`, `STATE_UPDATE`, `QUEST_UPDATE`, `JOURNAL_APPEND`, `COMBAT_START`, `COMBAT_END`).
- [ ] Create `backend/engine/dice.py` — server-side dice rolling, `DICE_RESULT` validation.
- [ ] Create `frontend/src/components/DiceRoller.jsx` — animated dice that fires on `DICE_REQUEST` messages, sends result back.

### Phase 3 — GameUI Tabbed Dashboard
- [ ] Completely overhaul `GameUI.jsx` to a split-screen layout (60% Terminal, 40% Tabs).
- [ ] Create these tab components (in `frontend/src/components/tabs/`):
  - `CharacterSheetTab.jsx` — all 6 stats, HP bar, AC, class-aware resource tracker (spell slots vs rage vs ki).
  - `SpellbookTab.jsx` — known/prepared spells by level, remaining slots, `<FeatureTooltip>` on each spell.
  - `JournalTab.jsx` — campaign log entries, character backstory. Updates on **rest/level-up only**.
  - `QuestsTab.jsx` — active/completed/failed quests with objective progress bars.
  - `InventoryTab.jsx` — item grid with tooltips.
  - `MapTab.jsx` — container that shows either `<DungeonGrid>` or `<WorldMap>` based on `scene.type`.
  - `CombatLogTab.jsx` — rolling feed of combat events, color-coded by type. Visible only during active combat.
  - `SettingsTab.jsx` — LLM verbosity, text size, dice animation toggle.
- [ ] Replace `TacticalRadar.jsx` with `DungeonGrid.jsx` — SVG/Canvas top-down square grid, real token positions driven by `STATE_UPDATE` WebSocket messages, fog of war (fully black for unexplored cells).
- [ ] Create `WorldMap.jsx` — macro overland map with player location dot.

### Phase 4 — Tactical Spatial System
- [ ] Movement parsing in `dm_engine.py` — convert "15 feet north" → `{dx: 0, dy: -3}`, validate legality, emit `STATE_UPDATE`.
- [ ] Scene transition logic — LLM emits scene type change, backend updates session, frontend auto-switches `MapTab` view.

---

## Key Architectural Decisions Already Made

| Decision | Detail |
|---|---|
| WebSocket message protocol | JSON envelopes with `type` field. See implementation_plan.md for full schema. |
| LLM tag protocol | Backend strips `##TAG:data##` lines from narrative, converts to typed WS messages |
| Journal update frequency | **Only on rest or level-up** (not after every encounter) |
| Fog of War | **Fully black** for unexplored cells |
| Spellbook | **Fully functional** in V1 |
| Character naming | Already handled in creation flow. Do not re-add. |
| Split-screen layout | Terminal always left (60%), Tabs always right (40%). Terminal is never hidden. |
| Dungeon Grid aesthetic | Dark top-down square grid with glowing lines. Optional CSS perspective tilt. |

---

## Environment Notes

- **LLM SDK:** `google.genai` already installed in `backend/venv`. Requires `GOOGLE_API_KEY` env var.
- **Backend venv:** `backend/venv/` (not `.venv`). Activate with `.\venv\Scripts\Activate.ps1`.
- **Start Services (Manual):**
  - **Backend:** `cd backend && .\venv\Scripts\Activate.ps1 && uvicorn main:app --reload --port 8000`
  - **Frontend:** `cd frontend && npm run dev`
- **Start Services (Quick):**
  - A desktop shortcut `TaleOS.lnk` exists on the user's Desktop with a custom `TaleOS.ico` image. Double-clicking it runs `Start-TaleOS.bat` located at the root of this project. It will boot both servers and launch a Chrome wrapper window in App mode (`--app=http://localhost:5173`).
- **Agent Task Force:**
  - DO NOT use `/teamwork-preview`. Instead, invoke the workspace skill `spawn-taleos-team`. This will instruct you exactly how to define and launch the 3 isolated agents (Backend Architect, Frontend Engineer, QA Tester) required to execute the remainder of this project without context bloat.

---

## Files To Read First (Priority Order)

1. `C:\Users\yorty\Documents\TaleOS\implementation_plan.md` — Full engineering plan with schemas and acceptance criteria.
2. `backend/main.py` — Current WebSocket handler and routes.
3. `backend/database.py` — Current auth and DB layer.
4. `frontend/src/components/CharacterCreate.jsx` — The big file. 40KB. Contains `SUGGESTION_MATRIX`, `ENNEAGRAM_PROFILES`, the full quiz and results logic.
5. `frontend/src/components/GameUI.jsx` — The game shell that needs a complete overhaul.

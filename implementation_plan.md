# TaleOS V1 — Full Engineering Implementation Plan

---

## Dependency Chain (Read First)
Each phase is a hard prerequisite for the next.

```
Phase 0 (Auth Fix)
  └─► Phase 1 (Soul Forge Polish)
        └─► Phase 2 (Backend DM Engine)
              └─► Phase 3 (GameUI Tabbed Dashboard)
                    └─► Phase 4 (Tactical Grid & Spatial System)
```

---

## Phase 0 — Auth Blocker Fix (Prerequisite)

**Problem:** `POST /login` returns `401` consistently, even with correct credentials. The entire app is unreachable until this is resolved.

**Root Cause Investigation:**
- Read `main.py` `/login` endpoint.
- Read `database.py` to check how the PIN is stored at creation time (plaintext? bcrypt? sha256?).
- Compare against what the login endpoint checks.

### Files
#### [MODIFY] `backend/main.py`
- Fix PIN comparison in the `/login` route. Ensure hash algorithm used at creation matches hash algorithm used at verification.
- Add meaningful error logging to distinguish "user not found" from "wrong PIN."

#### [MODIFY] `backend/database.py`
- Ensure `create_character` consistently hashes the PIN before storage.
- If PIN was ever stored as plaintext, add a migration step.

### Acceptance Criteria
- `POST /login` with correct PIN → `200 OK` + token.
- `POST /login` with wrong PIN → `401` with a clear error message.
- WebSocket `/ws/{character_name}?pin={pin}` connects successfully with a valid character + correct PIN.
- `GET /characters/{username}` returns the character's stored class, subclass, and race fields (needed for Phase 1).

---

## Phase 1 — The Soul Forge (Frontend Polish)

### 1A. Global Entity Tooltip System

#### [NEW] `frontend/src/data/entityDB.js`
A single source of truth for all D&D entities referenced anywhere in the app. Any component can import and look up a feature or race by name.

**Color Categories & Their Colors:**
| Category | Color |
|---|---|
| Class Feature | `#f59e0b` Amber |
| Subclass Feature | `#fb923c` Orange |
| Racial Trait | `#34d399` Emerald |
| Spell (Cantrip) | `#60a5fa` Sky Blue |
| Spell (Leveled) | `#a78bfa` Purple |
| Race | `#2dd4bf` Teal |

**Schema for a Feature:**
```js
"Divine Smite": {
  category: "Class Feature",       // determines color
  activation: "Action / On Hit",   // passive, action, bonus action, reaction
  description: "When you hit a creature with a melee weapon attack, you can expend one Paladin spell slot to deal radiant damage in addition to the weapon's damage. The damage is 2d8 per spell level (3d8 vs undead and fiends).",
}
```

**Schema for a Race:**
```js
"Aasimar": {
  category: "Race",
  description: "Mortals who carry a spark of the Upper Planes within their souls. Called to serve as champions of the gods, they walk between mortal frailty and celestial power.",
  stats: { "CHA": "+2" },
  size: "Medium",
  speed: "30 ft.",
  features: ["Darkvision", "Celestial Resistance", "Healing Hands", "Light Bearer"]
}
```

All 27 build races and all ~50 features currently listed across all builds will be defined here.

#### [NEW] `frontend/src/components/FeatureTooltip.jsx`
- Accepts a `name` prop.
- On mount, looks up `name` in `entityDB.js`.
- Renders the name as a colored, underlined span.
- On hover, renders a `position: fixed` glassmorphic tooltip that cannot be clipped by any `overflow: hidden` parent.
- Tooltip layout differs by category: Features show activation + description; Races show description + stat table + feature list.
- Renders nothing special if the name is not found in the DB (graceful fallback).

#### [MODIFY] `frontend/src/components/CharacterCreate.jsx`
- Split `mechanics.keyFeatures` from a comma string into an array of strings.
- Map each string through `<FeatureTooltip>` in the `SynergyCard` render.
- Wrap `suggestion.race` in `<FeatureTooltip>`.

---

### 1B. Select Operative / Awaken Champion Overhaul

#### [MODIFY] `frontend/src/components/CharacterSelect.jsx`

**Wording Changes:**
- Title: `SELECT OPERATIVE` → `AWAKEN, CHAMPION`
- Subtitle: `USER ALIAS: {name}` → `The Oracle awaits thy soul, {name}`
- Card `TYPE: APFE-1` → replaced with actual class/race from DB (e.g., `Aasimar Paladin`)
- Card `STATUS: ACTIVE` → the character's Enneagram title from `ENNEAGRAM_PROFILES` (e.g., `The Reformer`)
- Button `LOGOUT` → `Depart the Sanctum`
- Button `+ INIT NEW OPERATIVE` → `+ Forge a New Soul`

**Visual Changes:**
- Each character card gets the same glassmorphic dark panel treatment as the CharacterCreate matrix cards.
- Add a hovering glow border effect on the selected card.
- Add a subtle animated shimmer on card hover.

---

### 1C. Character Confirmation Write (Critical Data Fix)

**Problem:** When the player finishes the ritual and selects a build, the chosen `class`, `subclass`, and `race` are never written to the backend. The DB record is missing these fields.

#### [MODIFY] `frontend/src/components/CharacterCreate.jsx`
- On the final confirm action (`handleConfirm` or equivalent), include `class`, `subclass`, and `race` from the selected `SynergyCard` in the `POST /characters` or `PATCH /characters/{name}` payload.

#### [MODIFY] `backend/main.py`
- Ensure the create/update character endpoint accepts and persists `class`, `subclass`, `race` fields.

#### [MODIFY] `backend/database.py`
- Add `char_class`, `subclass`, `race` columns to the characters table if not already present.

### Acceptance Criteria for Phase 1
- Every feature name in the `SynergyCard` mechanical profile is colored by category and triggers a correct tooltip on hover.
- Every race name triggers a tooltip showing description, stat bonuses, and linked racial features.
- `CharacterSelect` shows "Aasimar Paladin" and "The Reformer" for the test character, not "APFE-1".
- After confirming a build, a database read confirms `char_class`, `subclass`, and `race` are populated.

---

## Phase 2 — The Backend DM Engine

This is the most architecturally complex phase. Everything the player does in-game passes through here.

### 2A. WebSocket Message Protocol

All communication over the WebSocket must use a structured JSON envelope. Raw text strings are forbidden.

**Client → Server:**
```json
{ "type": "PLAYER_ACTION", "content": "I draw my sword and attack the goblin" }
{ "type": "DICE_RESULT",   "content": { "check": "Attack Roll", "result": 17, "modifier": 5, "total": 22 } }
{ "type": "PING" }
```

**Server → Client:**
```json
{ "type": "DM_NARRATIVE",  "content": "You lunge forward, steel glinting..." }
{ "type": "DICE_REQUEST",  "content": { "check": "Attack Roll", "modifier": "+5", "dc": null } }
{ "type": "STATE_UPDATE",  "content": { "player": { "hp_current": 18, "position": { "x": 3, "y": 5 } }, "entities": [ { "id": "goblin_1", "hp_current": 4, "position": { "x": 5, "y": 5 } } ] } }
{ "type": "QUEST_UPDATE",  "content": { "quest_id": "q1", "objectives": [ { "text": "Slay the goblins", "current": 1, "max": 3 } ] } }
{ "type": "JOURNAL_APPEND","content": "After the skirmish at the crossroads, the party pressed deeper into the Thornwood..." }
{ "type": "COMBAT_START",  "content": { "round": 1, "initiative_order": [ { "name": "Player", "initiative": 18 }, { "name": "Goblin", "initiative": 11 } ] } }
{ "type": "COMBAT_END",    "content": { "outcome": "victory", "xp_gained": 150 } }
{ "type": "ERROR",         "content": "LLM engine failed to respond. Retrying..." }
```

#### [MODIFY] `backend/main.py`
- Refactor WebSocket handler to parse incoming JSON and route by `type`.
- Strip all raw text passing.

---

### 2B. Session State Schema

The session is the living game world. It is persisted to the DB after every LLM turn.

```python
# engine/session.py

@dataclass
class MapEntity:
    id: str
    name: str
    type: str            # "player" | "enemy" | "npc" | "object"
    position: dict       # { "x": int, "y": int }
    hp_current: int
    hp_max: int
    ac: int
    conditions: list     # ["Frightened", "Poisoned"]
    relationship: str    # "hostile" | "neutral" | "friendly"

@dataclass
class QuestObjective:
    text: str
    current: int
    max: int
    type: str            # "kill" | "collect" | "explore" | "deliver" | "talk"

@dataclass
class Quest:
    id: str
    name: str
    description: str
    status: str          # "active" | "completed" | "failed"
    objectives: list     # List[QuestObjective]

@dataclass
class CombatState:
    active: bool
    round: int
    initiative_order: list  # [{ "name": str, "initiative": int }]
    current_turn_index: int

@dataclass
class Session:
    character_id: str
    scene: dict          # { "id": str, "name": str, "type": "dungeon" | "overworld" | "town" }
    entities: list       # List[MapEntity]
    quests: list         # List[Quest]
    journal: list        # [{ "timestamp": str, "entry": str }]
    combat_state: CombatState | None
    conversation_history: list  # Raw LLM message history (compressed periodically)
```

#### [NEW] `backend/engine/session.py`
Implements the above schema with load/save to `taleos.db`.

#### [MODIFY] `backend/database.py`
Add session table with JSON blob storage for the serialized Session object.

---

### 2C. DM Engine & LLM Prompt Architecture

#### [NEW] `backend/engine/dm_engine.py`

The engine's job is:
1. **Assemble the system prompt** from current session state.
2. **Call the LLM** with the assembled prompt + conversation history.
3. **Parse the LLM response** for structured tags.
4. **Emit WebSocket messages** for each parsed event.
5. **Update session state** and persist it.

**System Prompt Structure (assembled fresh every turn):**
```
You are the Dungeon Master of TaleOS, a dark-fantasy tabletop RPG.

[PLAYER PROFILE]
Name: {name} | Class: {class} ({subclass}) | Race: {race} | Level: {level}
STR: {str} DEX: {dex} CON: {con} INT: {int} WIS: {wis} CHA: {cha}
HP: {hp_current}/{hp_max} | AC: {ac} | {class_resource}: {resource_current}/{resource_max}
Active Conditions: {conditions or "None"}

[CURRENT SCENE]
{scene.name} — {scene.description}
Scene Type: {scene.type}

[NEARBY ENTITIES]
{for each entity: name, relationship, HP, position, conditions}

[ACTIVE QUESTS]
{for each quest: name, objectives with current/max progress}

[RECENT HISTORY]
{last 10 compressed turns}

[RULES YOU MUST FOLLOW]
- Never narrate the outcome of a dice roll. When a check is needed, emit a DICE_REQUEST tag and wait.
- When the player moves, parse the direction and distance, then emit a STATE_UPDATE with their new coordinates.
- When combat begins, emit a COMBAT_START tag with initiative order before any narrative.
- When an enemy takes damage, emit a STATE_UPDATE with their new HP.
- When a quest objective is completed, emit a QUEST_UPDATE tag.
- When a scene ends meaningfully, emit a JOURNAL_APPEND with a 2-3 sentence narrative summary.
- Emit tags on their own lines, separated from narrative prose.

[TAG FORMAT]
##DICE_REQUEST:Attack Roll:+5:null##
##STATE_UPDATE:{"player":{"position":{"x":3,"y":5}}}##
##QUEST_UPDATE:{"quest_id":"q1","objectives":[{"text":"Kill goblins","current":1,"max":3}]}##
##COMBAT_START:{"initiative_order":[...]}##
##COMBAT_END:{"outcome":"victory","xp_gained":150}##
##JOURNAL_APPEND:The hero stood victorious...##
```

**Response Parser:**
- Strips all `##TAG##` lines from narrative before sending `DM_NARRATIVE` to client.
- Parses each tag and sends the corresponding typed WebSocket message.
- Updates session state based on tag data (moves entities, updates HP, etc.).

---

### 2D. Dice Engine

#### [NEW] `backend/engine/dice.py`
- `roll(dice_string)` → rolls e.g., `"2d6+3"` server-side for NPC actions.
- On `DICE_RESULT` messages from the client, validates the result is plausible (anti-cheat basic sanity check) and injects it into the next LLM prompt turn.

#### [NEW] `frontend/src/components/DiceRoller.jsx`
- Renders when a `DICE_REQUEST` message is received.
- Shows animated rolling dice with the correct die type (d20, d12, etc.).
- On animation completion, sends the `DICE_RESULT` message back.
- Displays: roll result, modifier, and total in a clear overlay.

### Acceptance Criteria for Phase 2
- Typing "hello" in the terminal produces a contextual LLM DM narrative response within 10 seconds.
- Typing "I attack the goblin" triggers a `DICE_REQUEST` → dice roller appears → result returns to backend → DM narrates the outcome.
- Backend logs show the full pipeline: received → assembled prompt → LLM called → tags parsed → messages emitted.
- Session state is persisted to DB after each turn (verified by closing and reopening the session).

---

## Phase 3 — GameUI Tabbed Dashboard Overhaul

### Layout

**Split-screen, permanent:**
```
┌─────────────────────────┬──────────────────────────┐
│                         │  [ Tab Bar ]              │
│   Terminal / Chat       │  [ Active Tab Content ]   │
│   (always visible)      │                           │
│                         │                           │
│   60% width             │  40% width                │
│                         │                           │
│   [ Input Bar ]         │                           │
└─────────────────────────┴──────────────────────────┘
```

The terminal is never hidden. The right panel cycles through tabs.

### Tab List

| Tab | Icon | Notes |
|---|---|---|
| Character Sheet | Shield | Always visible |
| Spellbook | Tome | Only for spellcasting classes |
| Journal | Scroll | Always visible |
| Quests | Compass | Always visible |
| Inventory | Bag | Always visible |
| Map | Map | World or Dungeon Grid depending on scene |
| Combat Log | Swords | Only visible when combat is active |
| Settings | Gear | Always visible |

---

### Files

#### [MODIFY] `frontend/src/components/GameUI.jsx`
- Refactor to the split-screen layout.
- Render left Terminal panel as a permanent fixture.
- Render right panel with tab bar and active tab content.
- Maintain a `gameState` object in React state / context that holds the latest `STATE_UPDATE` data from the WebSocket.
- Conditionally show Spellbook tab based on `character.char_class`.
- Conditionally show Combat Log tab based on `gameState.combat.active`.

#### [NEW] `frontend/src/components/tabs/CharacterSheetTab.jsx`
- Displays all six ability scores as large styled stat blocks.
- Shows HP bar, AC, Proficiency Bonus, Speed.
- Shows class resource bar that is class-aware:
  - Paladin/Cleric/Wizard/etc → Spell Slot grid (Level 1 through 9, circles showing used/remaining).
  - Barbarian → Rage Uses.
  - Monk → Ki Points.
  - Rogue/Fighter → Second Wind / Action Surge (binary, recharge on rest).
- Shows Saving Throw bonuses and Skill proficiencies.

#### [NEW] `frontend/src/components/tabs/SpellbookTab.jsx`
- Lists all known/prepared spells organized by spell level.
- Each spell name is wrapped in `<FeatureTooltip>` for instant hover details.
- Shows remaining spell slots per level as a visual tracker.

#### [NEW] `frontend/src/components/tabs/JournalTab.jsx`
- Renders the `session.journal` array as styled narrative cards, newest at the top.
- Each card has a timestamp and the narrative entry text.
- The character's backstory is a pinned entry at the bottom, updated as the LLM meaningfully grows it.

#### [NEW] `frontend/src/components/tabs/QuestsTab.jsx`
- Renders active, completed, and failed quests in separate accordion sections.
- Each objective renders a progress bar or fraction display: `Slay goblins: 1 / 3`.
- Objective types use different visual cues (skull for kill, herb icon for collect, etc.).

#### [NEW] `frontend/src/components/tabs/InventoryTab.jsx`
- A visual grid of item slots.
- Item names use `<FeatureTooltip>` for weapon/armor stats.
- Shows gold and encumbrance.

#### [NEW] `frontend/src/components/tabs/MapTab.jsx`
- A container that switches between `<WorldMap>` and `<DungeonGrid>` based on `gameState.scene.type`.

#### [NEW] `frontend/src/components/tabs/CombatLogTab.jsx`
- A rolling feed of every combat event this session: attack rolls, damage, saves, conditions.
- Distinct color per event type (hit = amber, miss = gray, crit = gold, condition = purple, death = red).

#### [NEW] `frontend/src/components/tabs/SettingsTab.jsx`
- LLM verbosity slider (Brief / Balanced / Epic).
- Text size adjustment.
- Dice roller animation toggle (on/off).
- Show/hide mechanical tags in DM narrative toggle.

### Acceptance Criteria for Phase 3
- All 8 tabs render without console errors.
- Spellbook tab does not appear for a Barbarian character.
- Combat Log tab only appears during active combat.
- Character Sheet shows "Rage Uses: 2/3" for a Barbarian, not "Energy."
- Journal correctly displays the latest LLM-appended narrative summaries.

---

## Phase 4 — Tactical Grid & Spatial System

### 4A. Dungeon Grid

#### [NEW] `frontend/src/components/DungeonGrid.jsx`

**Aesthetic:** Dark stone floor tiles, glowing blue-green grid lines (not radar circles). Optional CSS perspective tilt `rotateX(25deg)` for that tabletop feeling.

**Structure:**
- SVG or Canvas-based, scaling to fill the Map tab container.
- Grid cells represent 5ft squares.
- Tokens are circles with initials/icons, colored by relationship: Player = indigo, Enemy = red, Neutral NPC = amber.
- Token HP shown as a thin arc around the token perimeter (full circle = full HP).
- Fog of War: unexplored cells rendered dark. The backend tracks explored cell IDs per session.

**Real-Time Updates:**
- Listens to `STATE_UPDATE` messages from WebSocket.
- On receiving updated `entities[]`, smoothly animates each token to its new `{x, y}` grid position.
- No pre-scripted or fake movements. The token is only in the position the backend says it is in.

**Map Transition Logic:**
- When `gameState.scene.type` changes from `dungeon` to `overworld`, `MapTab` unmounts `DungeonGrid` and mounts `WorldMap`.
- The scene type is set by the backend in `STATE_UPDATE` when the LLM emits a scene transition tag.

---

### 4B. Movement Parsing in the Backend

#### [MODIFY] `backend/engine/dm_engine.py`
- When the LLM emits `##STATE_UPDATE##` containing a player position change, the engine:
  1. Validates the move is legal (not through a wall, not exceeding movement speed).
  2. Updates `session.player.position`.
  3. Emits the `STATE_UPDATE` WebSocket message.
- Movement parsing must map natural language ("15 feet north", "I charge east") to grid delta (`{dx: 0, dy: -3}` for 15ft north).

---

### 4C. World Map

#### [NEW] `frontend/src/components/WorldMap.jsx`
- A stylized illustrated world map of the campaign region.
- A glowing dot marks the player's current macro-location (city/region name).
- When traveling, an animated path traces the route.
- Locations the player has visited are labeled. Unvisited locations are obscured.

### Acceptance Criteria for Phase 4
- Typing "I move 15 feet north" results in the player token on the Dungeon Grid sliding 3 squares north.
- Enemy token HP ring visually decreases when the LLM reports damage dealt.
- Changing scene from dungeon to overworld automatically switches the Map tab to World Map.
- Fog of War hides cells the player has not visited.
- No entity moves on screen without a corresponding `STATE_UPDATE` from the backend.

---

## Open Questions (Need Your Answers Before Execution)

> [!IMPORTANT]
> **Q1 — Journal Update Frequency:** Do you want the Journal to update after every major encounter automatically (the backend LLM appends a summary), or only when the character explicitly rests/levels up?

> [!IMPORTANT]
> **Q2 — Spellbook Scope for V1:** Should the Spellbook tab be fully functional in V1 (showing all spells, tracking slots) or is a placeholder panel acceptable for first release while we focus on core combat and grid?

> [!IMPORTANT]
> **Q3 — Fog of War:** Should unexplored dungeon cells be fully black, or partially visible (dark silhouette of the room shape)? Partially visible is more immersive but harder to implement.

> [!IMPORTANT]
> **Q4 — Character Naming:** Where in the creation flow does the player name their character? Is there currently a name input step we have not reviewed, or does it need to be added?

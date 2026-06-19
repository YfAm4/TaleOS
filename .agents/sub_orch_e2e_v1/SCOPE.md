# Scope: E2E Testing Track

## Architecture
- Dual-track opaque-box testing for TaleOS V1.
- Derived from requirements in `ORIGINAL_REQUEST.md`.

## Test Philosophy
- Opaque-box, requirement-driven. No dependency on implementation design.
- Methodology: Category-Partition + BVA + Pairwise + Workload Testing.

## Feature Inventory & Test Coverage Goals
1. Authentication (`POST /login` and WebSocket PIN validation)
2. Character Creation Confirmation (persisting `class`, `subclass`, and `race` to SQLite DB)
3. WebSocket Hub routing (parsing JSON envelope, handling `PLAYER_ACTION`, `DICE_RESULT`, `PING`)
4. Backend DM Engine flow (LLM bridge, structured XML/tag parsing, narrative prose emission)
5. GameUI Dashboard (8 tabs rendering, state updates)
6. Tactical Grid (HP rings, smooth token transition, perspective tilt, coordinate movement parsing)

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Test Infra Setup | Establish pytest and Vitest / Playwright test harness, directory layouts, and execution command scripts. | None | PLANNED |
| 2 | Tier 1 & 2 Test Cases | Implement Feature Coverage (>=5 per feature) and Boundary/Corner (>=5 per feature) tests. | M1 | PLANNED |
| 3 | Tier 3 & 4 Test Cases | Implement Cross-Feature Combinations (pairwise) and Real-World Application Scenarios (Tier 4). | M2 | PLANNED |
| 4 | Publish TEST_READY.md | Create and verify `TEST_READY.md` containing test execution instructions. | M3 | PLANNED |

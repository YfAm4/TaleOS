# Plan: Milestone 1 (SRD Ingestion)

## Phase 1: Exploration
- [ ] Spawn 3 Explorers (teamwork_preview_explorer) to analyze code and design schema extensions/offline fallback.
  - Path: `backend/database.py` and `backend/fetch_srd.py`
  - Focus: Database schema design for `spells` and `skills` tables, robust offline fallback that programmatically generates at least 300 mock/parsed spells and skills if online download fails.
- [ ] Aggregate Explorer findings and synthesize the implementation strategy.

## Phase 2: Implementation
- [ ] Spawn 1 Worker (teamwork_preview_worker) with aggregated findings.
  - Objective: Extend `backend/database.py` with tables `spells` and `skills` (and insert methods if needed).
  - Objective: Implement `backend/fetch_srd.py` that downloads D&D 5E SRD or falls back offline to insert 300+ parsed spells and skills.
  - Constraints: MANDATORY INTEGRITY WARNING must be included in the dispatch prompt.
  - Verification: Worker runs script and verifies table populations.

## Phase 3: Review
- [ ] Spawn 2 Reviewers (teamwork_preview_reviewer) to independently check implementation correctness, schema integrity, python syntax, and interface compliance.

## Phase 4: Verification (Challenger & Auditor)
- [ ] Spawn 2 Challengers (teamwork_preview_challenger) to verify script execution, db query counts, offline fallback functionality, and edge cases.
- [ ] Spawn 1 Forensic Auditor (teamwork_preview_auditor) to run static analysis, runtime verification, and integrity checks.

## Phase 5: Handoff & Synthesis
- [ ] Synthesize findings, ensure 100% test success and CLEAN auditor verdict.
- [ ] Send success message to parent.

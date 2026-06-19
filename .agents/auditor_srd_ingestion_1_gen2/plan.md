# Verification Plan

This plan outlines the steps to forensically audit the SQLite schema, codebase integrity, and behaviors for the SRD ingestion component in TaleOS.

## Steps

1. **Static Analysis of Database Schema (`backend/database.py`)**
   - Verify that the table structure for `spells` and `skills` contains correct columns.
   - Verify `COLLATE NOCASE` is applied to the `name` column (as a UNIQUE constraint or column collation).
   - Verify that SQLite UPSERT helper queries (`ON CONFLICT(name) DO UPDATE`) are correctly used for both tables.

2. **Codebase Integrity Audit**
   - Check if there are bypasses, fake databases, or pre-calculated hardcoded counts in `backend/database.py` and `backend/fetch_srd.py`.
   - Verify that the generation logic and downloading/parsing are fully authentic.
   - Check for pre-existing `taleos.db` or log files (Pre-populated artifact detection).

3. **Behavioral Verification / Execution**
   - Run `backend/test_srd.py` using the project's Python environment to test the database helper functions, case-insensitivity, and UPSERT logic.
   - Run `backend/test_srd_verification.py` to check standard ingestion, database populate limits, idempotency (multiple runs without duplication), and classic spell details.

4. **Produce Forensic Audit and Handoff Reports**
   - Document all observations, evidence, and conclusions.
   - Notify the parent agent with the verdict.

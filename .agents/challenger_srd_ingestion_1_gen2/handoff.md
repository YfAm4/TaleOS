# Handoff Report - SRD Ingestion (M1) Empirical Verification

## 1. Observation

### Execution of Ingestion Script
Running `python backend/fetch_srd.py` populated the SQLite database using the programmatic fallbacks (due to network sandbox restrictions):
```
Initializing database...
Attempting to fetch spells from network...
Network spell fetch failed (HTTP Error 404: Not Found). Falling back to programmatic generator...
Generated 320 spells programmatically.
Attempting to fetch skills from network...
Network skill fetch failed (HTTP Error 404: Not Found). Falling back to programmatic standard skills...
Loaded 18 standard skills programmatically.
Inserting 320 spells into database...
Inserting 18 skills into database...
SRD Ingestion complete!
```

### Database Counts and Spells Verification
Executing the test verification suite (`python backend/test_srd_verification.py`) passed and verified spelling database contents:
- **Record Counts**: Spells = 320 (satisfying `>= 300`), Skills = 18.
- **Classic Spells Verification**: Values for "Fireball" (level 3, school Evocation, range 150 feet, components with "bat guano", duration Instantaneous), "Magic Missile", and "Haste" were successfully verified.
- **Idempotency**: Repeated runs of the ingestion script did not duplicate records or alter counts.

### ID Stability & Case-Insensitivity Check
Using a custom Python validation block to test table constraints and behavior, we observed:
- Re-running the `bulk_insert` helpers on existing records preserved their original integer Primary Keys (no ID shifting).
- The `COLLATE NOCASE` unique constraint on the `name` column resolved case-mismatched inserts (e.g., `fiReBaLl` or `aThLeTiCs`) by updating the existing rows in-place (via UPSERT) and preserving the original Primary Key ID.

### Uncaught TypeError Vulnerability
When parsing a `level` value that is a dictionary or an array (e.g., `normalize_spell({"level": {}})`), `fetch_srd.py` crashes due to an uncaught `TypeError` at line 127:
```
Traceback (most recent call last):
  File "<string>", line 1, in <module>
  File "C:\Users\yorty\.gemini\antigravity\scratch\taleos\backend\fetch_srd.py", line 127, in normalize_spell
    level = int(level_raw)
            ^^^^^^^^^^^^^^
TypeError: int() argument must be a string, a bytes-like object or a real number, not 'dict'
```

---

## 2. Logic Chain

1. **Observation 1**: Populating the database via `fetch_srd.py` generates 320 spells and 18 skills.
   - **Conclusion**: Meets the milestone contract requirements of Spells >= 300 and Skills = 18.
2. **Observation 2**: Multiple executions of `fetch_srd.py` do not increment database record counts, and custom tests verify that IDs do not shift on re-inserts.
   - **Conclusion**: ID primary keys are stable and persistent across multiple ingestion runs.
3. **Observation 3**: Inserting case-variant spell names (e.g. `fiReBaLl`) triggers `ON CONFLICT` and updates the existing record without appending a new row.
   - **Conclusion**: `COLLATE NOCASE` constraints on the `name` column function correctly in SQLite and match the uniqueness criteria case-insensitively.
4. **Observation 4**: Executing `test_srd.py` leaves no database records starting with `Test Spell %` or `Test Skill %`.
   - **Conclusion**: The test script database cleanup works and leaves no polluted records in the DB.
5. **Observation 5**: `normalize_spell()` catches `ValueError` but does not catch `TypeError` during conversion to integer `int(level_raw)`.
   - **Conclusion**: If the remote SRD JSON database contains structured objects in the `level` field, the crawler will crash.

---

## 3. Caveats

- Since this verification ran in an offline sandbox, network fetches were skipped and the programmatic fallbacks were tested. Production network behavior depends on the remote repository structure staying consistent.
- No other tables (e.g. `characters` or `world_state`) were cleaned up or modified during verification as they were out of scope.

---

## 4. Conclusion

The database updates in `database.py` and `fetch_srd.py` are robust, idempotent, and successfully enforce case-insensitive uniqueness constraints without ID shifting. However, `normalize_spell` in `fetch_srd.py` has a minor vulnerability: it lacks exception handling for `TypeError` when casting a non-convertible type (like a `dict` or `list`) to `int` in the `level` parsing logic.

*Recommended Action*: Update line 128 in `backend/fetch_srd.py` from `except ValueError:` to `except (ValueError, TypeError):` to make the level parser completely crash-proof.

---

## 5. Verification Method

To independently verify:
1. Run the test suite:
   ```powershell
   python backend/test_srd.py
   python backend/test_srd_verification.py
   ```
2. Verify stability and parser logic using the following Python command:
   ```powershell
   python -c "
   import sys, os, sqlite3
   sys.path.append(os.path.join(os.getcwd(), 'backend'))
   import database
   from fetch_srd import normalize_spell
   # Check level parser edge cases
   assert normalize_spell({'level': 'level 10'})['level'] == 10
   assert normalize_spell({'level': 'cantrip'})['level'] == 0
   "
   ```

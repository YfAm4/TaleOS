# Handoff Report — SRD Ingestion Review (M1)

## 1. Observation

During my review, I examined the files:
- `backend/database.py`
- `backend/fetch_srd.py`
- `backend/test_srd.py`

I ran the following commands and observed their outputs:
1. Running helper tests:
   ```powershell
   python backend/test_srd.py
   ```
   **Output:**
   ```
   Running database helper tests...
   Database helper tests passed successfully!
   ```

2. Running fetch script:
   ```powershell
   python backend/fetch_srd.py
   ```
   **Output:**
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

3. Verification of database counts:
   ```powershell
   python -c "import sqlite3; conn = sqlite3.connect('backend/taleos.db'); c = conn.cursor(); c.execute('select count(*) from spells'); print('spells:', c.fetchone()); c.execute('select count(*) from skills'); print('skills:', c.fetchone())"
   ```
   **Output:**
   ```
   spells: (320,)
   skills: (18,)
   ```

Specific code patterns observed:
- In `backend/fetch_srd.py` (lines 12-13):
  ```python
  SPELLS_URL = "https://raw.githubusercontent.com/boberfly/DND5eSRD/master/spells.json"
  SKILLS_URL = "https://raw.githubusercontent.com/boberfly/DND5eSRD/master/skills.json"
  ```
- In `backend/fetch_srd.py` (lines 121-122):
  ```python
  digits = [c for c in level_str if c.isdigit()]
  level = int(digits[0]) if digits else 1
  ```
- In `backend/database.py` (lines 53 and 67):
  ```sql
  name TEXT UNIQUE NOT NULL
  ```
- In `backend/test_srd.py` (lines 72-77):
  ```python
  # Clean up test records
  conn = sqlite3.connect(database.DB_PATH)
  cursor = conn.cursor()
  cursor.execute("DELETE FROM spells WHERE name LIKE 'Test Spell %'")
  cursor.execute("DELETE FROM skills WHERE name LIKE 'Test Skill %'")
  conn.commit()
  conn.close()
  ```

---

## 2. Logic Chain

1. **Network Fetch Failure**: Lines 12-13 of `fetch_srd.py` define URLs on the `master` branch of `boberfly/DND5eSRD`. Execution of the script yields an `HTTP Error 404: Not Found`. This means the network ingestion path is currently broken, and the system is permanently relying on fallback local data.
2. **Level Parsing Logic Bug**: Lines 121-122 of `fetch_srd.py` parse string level values by checking `digits[0]`. If a spell is level 10 (or higher), the string containing `"10"` is converted to a list of digits `['1', '0']`. Taking `digits[0]` parses this as level `1` instead of `10`. This is a correctness bug for multi-digit numbers.
3. **Weak SQLite Unique Constraints**: In `database.py`, the `spells` and `skills` tables enforce unique name columns but lack `COLLATE NOCASE`. Consequently, SQLite allows duplicate records with different casing (e.g. `"Magic Missile"` and `"magic missile"`) to bypass uniqueness checks.
4. **Test Database Pollution Risk**: In `test_srd.py`, the cleanup queries are written sequentially at the end of the test function. If any assertion (e.g., checking if a test spell exists) fails earlier in the execution, the function crashes, skipping cleanup. This pollutes the developer/production `taleos.db` database with test items.

---

## 3. Caveats

- **Network Restrictions**: Since we are running under the `CODE_ONLY` network sandbox, the 404 could potentially be caused by proxy interference. However, typical GitHub branches have migrated from `master` to `main`, which could be the source of the 404.
- **SQLite Single-Connection Focus**: The code does not implement WAL mode or handle sqlite concurrency locks (e.g. `SQLITE_BUSY` when multiple connections write), but this is acceptable since TaleOS is currently a local single-user sandbox.

---

## 4. Conclusion

### Quality Review Summary

**Verdict**: REQUEST_CHANGES

#### Findings

##### [Major] Finding 1: Broken Remote Asset URLs (HTTP 404)
- **What**: The URLs for the SRD JSON data return HTTP 404.
- **Where**: `backend/fetch_srd.py` lines 12-13.
- **Why**: Prevents fetching actual SRD content, forcing the fallback generator to run.
- **Suggestion**: Verify the repository branch (e.g., `main` instead of `master`) or embed the JSON assets locally in the repository.

##### [Minor] Finding 2: Multi-digit Level Parsing Logic Bug
- **What**: Parsing logic only reads the first character digit of a multi-digit spell level.
- **Where**: `backend/fetch_srd.py` line 122.
- **Why**: Parses "level 10" as level 1.
- **Suggestion**: Join the list of digits: `int("".join(digits))` instead of `int(digits[0])`.

##### [Minor] Finding 3: Missing COLLATE NOCASE on UNIQUE Columns
- **What**: `spells` and `skills` table name columns do not have case-insensitive unique constraints.
- **Where**: `backend/database.py` lines 53 and 67.
- **Why**: Allows duplicate entries if casing differs (e.g. `"Fireball"` vs `"fireball"`).
- **Suggestion**: Change column definitions to: `name TEXT UNIQUE NOT NULL COLLATE NOCASE`.

---

### Adversarial Review Summary

**Overall risk assessment**: MEDIUM

#### Challenges

##### [Medium] Challenge 1: Database Pollution from Unhandled Test Failures
- **Assumption challenged**: The test script assumes assertions will always pass or that pollution of the development database is acceptable.
- **Attack scenario**: An assertion fails early in the test; cleanup code at the end is bypassed; test records remain in the development database.
- **Blast radius**: Disrupts subsequent tests or local developer runs due to leftover test records.
- **Mitigation**: Run tests against an isolated, temporary SQLite database (e.g. `test_taleos.db`) or run cleanup in a `try...finally` block.

##### [Medium] Challenge 2: Duplicate Ingestion via Casing
- **Assumption challenged**: Unique constraint on names is sufficient to prevent duplicate items.
- **Attack scenario**: Raw data contains slightly different casings of the same spells (e.g., `"Mage Hand"` and `"mage hand"`).
- **Blast radius**: The database ends up with duplicate entries for the same spell, causing ambiguity in lookup and character sheets.
- **Mitigation**: Apply `COLLATE NOCASE` to the unique constraints.

---

## 5. Verification Method

- Run helper tests:
  ```powershell
  python backend/test_srd.py
  ```
- Run the ingestion pipeline script:
  ```powershell
  python backend/fetch_srd.py
  ```
- Check database record counts:
  ```powershell
  python -c "import sqlite3; conn = sqlite3.connect('backend/taleos.db'); c = conn.cursor(); c.execute('select count(*) from spells'); print('spells:', c.fetchone()); c.execute('select count(*) from skills'); print('skills:', c.fetchone())"
  ```

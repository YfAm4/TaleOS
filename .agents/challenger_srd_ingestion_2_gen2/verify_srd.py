import os
import sys
import sqlite3
import subprocess

# Add backend directory to path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "backend"))
sys.path.append(backend_dir)

import database
from fetch_srd import normalize_spell, normalize_skill

def run_fetch_srd():
    script_path = os.path.join(backend_dir, "fetch_srd.py")
    res = subprocess.run([sys.executable, script_path], capture_output=True, text=True)
    if res.returncode != 0:
        print("fetch_srd.py output:", res.stdout)
        print("fetch_srd.py errors:", res.stderr)
        raise RuntimeError(f"fetch_srd.py failed with returncode {res.returncode}")
    return res.stdout

def get_db_connection():
    return sqlite3.connect(database.DB_PATH)

def query_counts():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM spells")
    spells_count = cursor.fetchone()[0]
    cursor.execute("SELECT COUNT(*) FROM skills")
    skills_count = cursor.fetchone()[0]
    conn.close()
    return spells_count, skills_count

def get_id_mappings():
    conn = get_db_connection()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, name FROM spells")
    spell_ids = {row["name"]: row["id"] for row in cursor.fetchall()}
    
    cursor.execute("SELECT id, name FROM skills")
    skill_ids = {row["name"]: row["id"] for row in cursor.fetchall()}
    
    conn.close()
    return spell_ids, skill_ids

def cleanup_test_records():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("DELETE FROM spells WHERE name LIKE 'CHALLENGER_TEST_%'")
    cursor.execute("DELETE FROM skills WHERE name LIKE 'CHALLENGER_TEST_%'")
    conn.commit()
    conn.close()

def main():
    print("=== STARTING TALEOS SRD EMPIRICAL VERIFICATION AND STRESS TESTING ===")
    
    # Ensure clean slate from any previous interrupted runs
    cleanup_test_records()
    
    # Task 1: Run fetch_srd.py to populate database
    print("\n--- Task 1: Running fetch_srd.py to populate the database ---")
    run_fetch_srd()
    print("Database populated successfully.")
    
    # Task 2: Verify record counts
    print("\n--- Task 2: Verifying record counts ---")
    spells_count, skills_count = query_counts()
    print(f"Record counts - Spells: {spells_count}, Skills: {skills_count}")
    assert spells_count >= 300, f"Error: Spells count ({spells_count}) is less than 300"
    assert skills_count == 18, f"Error: Skills count ({skills_count}) is not exactly 18"
    print("Record count verification PASSED.")
    
    # Task 3: Test ID stability
    print("\n--- Task 3: Testing ID stability on multiple runs ---")
    spells_before, skills_before = get_id_mappings()
    
    print("Running fetch_srd.py second time...")
    run_fetch_srd()
    spells_after, skills_after = get_id_mappings()
    
    # Verify no new records were added and IDs are identical
    spells_count_2, skills_count_2 = query_counts()
    assert spells_count_2 == spells_count, f"Spells count changed: {spells_count} -> {spells_count_2}"
    assert skills_count_2 == skills_count, f"Skills count changed: {skills_count} -> {skills_count_2}"
    
    for name, id_val in spells_before.items():
        assert spells_after.get(name) == id_val, f"Spell ID changed for '{name}': {id_val} -> {spells_after.get(name)}"
    for name, id_val in skills_before.items():
        assert skills_after.get(name) == id_val, f"Skill ID changed for '{name}': {id_val} -> {skills_after.get(name)}"
        
    print("Running fetch_srd.py third time...")
    run_fetch_srd()
    spells_after_3, skills_after_3 = get_id_mappings()
    
    for name, id_val in spells_before.items():
        assert spells_after_3.get(name) == id_val, f"Spell ID changed on 3rd run for '{name}': {id_val} -> {spells_after_3.get(name)}"
    for name, id_val in skills_before.items():
        assert skills_after_3.get(name) == id_val, f"Skill ID changed on 3rd run for '{name}': {id_val} -> {skills_after_3.get(name)}"
        
    print("ID stability verification PASSED.")
    
    # Task 4: Test COLLATE NOCASE unique constraint
    print("\n--- Task 4: Testing COLLATE NOCASE unique constraint ---")
    test_spells_initial = [
        {
            "name": "challenger_test_spell_nocase",
            "level": 3,
            "school": "Evocation",
            "casting_time": "1 action",
            "range": "60 feet",
            "components": "V, S",
            "duration": "Instantaneous",
            "description": "Initial test spell description"
        }
    ]
    test_skills_initial = [
        {
            "name": "challenger_test_skill_nocase",
            "ability_score": "Intelligence",
            "description": "Initial test skill description"
        }
    ]
    
    # 4a. Perform initial insert
    database.bulk_insert_spells(test_spells_initial)
    database.bulk_insert_skills(test_skills_initial)
    
    # Retrieve initial IDs
    conn = get_db_connection()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT id, description FROM spells WHERE name = 'challenger_test_spell_nocase'")
    spell_row = cursor.fetchone()
    assert spell_row is not None
    spell_id_initial = spell_row["id"]
    assert spell_row["description"] == "Initial test spell description"
    
    cursor.execute("SELECT id, description FROM skills WHERE name = 'challenger_test_skill_nocase'")
    skill_row = cursor.fetchone()
    assert skill_row is not None
    skill_id_initial = skill_row["id"]
    assert skill_row["description"] == "Initial test skill description"
    conn.close()
    
    # Verify counts increased
    spells_count_after_insert, skills_count_after_insert = query_counts()
    assert spells_count_after_insert == spells_count + 1, "Spell insert failed"
    assert skills_count_after_insert == skills_count + 1, "Skill insert failed"
    
    # 4b. Perform duplicate insert with different casing and modified description
    test_spells_cased = [
        {
            "name": "CHALLENGER_TEST_SPELL_NOCASE",
            "level": 3,
            "school": "Evocation",
            "casting_time": "1 action",
            "range": "60 feet",
            "components": "V, S",
            "duration": "Instantaneous",
            "description": "Updated test spell description"
        }
    ]
    test_skills_cased = [
        {
            "name": "ChAlLeNgEr_TeSt_SkIlL_nOcAsE",
            "ability_score": "Intelligence",
            "description": "Updated test skill description"
        }
    ]
    
    database.bulk_insert_spells(test_spells_cased)
    database.bulk_insert_skills(test_skills_cased)
    
    # Verify counts did not increase further
    spells_count_after_cased, skills_count_after_cased = query_counts()
    assert spells_count_after_cased == spells_count_after_insert, "Cased duplicate insert created a new row for spell!"
    assert skills_count_after_cased == skills_count_after_insert, "Cased duplicate insert created a new row for skill!"
    
    # Verify values updated in-place and ID is unchanged
    conn = get_db_connection()
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT id, name, description FROM spells WHERE name = 'challenger_test_spell_nocase'")
    spell_row_updated = cursor.fetchone()
    assert spell_row_updated is not None
    assert spell_row_updated["id"] == spell_id_initial, "Spell ID shifted on cased duplicate insert!"
    assert spell_row_updated["description"] == "Updated test spell description", "Spell description not updated!"
    print(f"Spell retrieved after cased update: ID={spell_row_updated['id']}, Name='{spell_row_updated['name']}', Desc='{spell_row_updated['description']}'")
    
    cursor.execute("SELECT id, name, description FROM skills WHERE name = 'challenger_test_skill_nocase'")
    skill_row_updated = cursor.fetchone()
    assert skill_row_updated is not None
    assert skill_row_updated["id"] == skill_id_initial, "Skill ID shifted on cased duplicate insert!"
    assert skill_row_updated["description"] == "Updated test skill description", "Skill description not updated!"
    print(f"Skill retrieved after cased update: ID={skill_row_updated['id']}, Name='{skill_row_updated['name']}', Desc='{skill_row_updated['description']}'")
    conn.close()
    
    print("COLLATE NOCASE unique constraint verification PASSED.")
    
    # Task 5: Verify multi-digit level parsing logic
    print("\n--- Task 5: Verifying multi-digit level parsing logic ---")
    test_cases = [
        ("level 10", 10),
        ("level 12", 12),
        ("level 99", 99),
        ("cantrip", 0),
        ("cantrips", 0),
        ("1st-level", 1),
        ("2nd-level", 2),
        (None, 0),
        ("abc", 1), # fallback behavior when no digits present
        (15, 15)
    ]
    for raw_level, expected in test_cases:
        res = normalize_spell({"name": "Test Spell Level", "level": raw_level})
        assert res["level"] == expected, f"Failed for level {raw_level}: expected {expected}, got {res['level']}"
        print(f"  Parsed {repr(raw_level)} -> {res['level']} (expected {expected})")
        
    print("Multi-digit level parsing logic verification PASSED.")
    
    # Task 6: Verify database cleanup works and leaves no polluted records
    print("\n--- Task 6: Verifying database cleanup works and leaves no polluted records ---")
    cleanup_test_records()
    
    # Verify counts returned to original levels
    spells_count_final, skills_count_final = query_counts()
    print(f"Final counts after cleanup - Spells: {spells_count_final}, Skills: {skills_count_final}")
    assert spells_count_final == spells_count, f"Database polluted! Spells count not restored: expected {spells_count}, got {spells_count_final}"
    assert skills_count_final == skills_count, f"Database polluted! Skills count not restored: expected {skills_count}, got {skills_count_final}"
    
    # Verify no CHALLENGER_TEST records exist
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM spells WHERE name LIKE 'CHALLENGER_TEST_%'")
    assert cursor.fetchone()[0] == 0, "Spells table still contains test records"
    cursor.execute("SELECT COUNT(*) FROM skills WHERE name LIKE 'CHALLENGER_TEST_%'")
    assert cursor.fetchone()[0] == 0, "Skills table still contains test records"
    conn.close()
    
    print("Database cleanup verification PASSED.")
    print("\n=== ALL EMPIRICAL VERIFICATIONS AND STRESS TESTS PASSED SUCCESSFULLY ===")

if __name__ == "__main__":
    main()

import os
import sys
import sqlite3
import subprocess

PROJECT_ROOT = r"C:\Users\yorty\.gemini\antigravity\scratch\taleos"
BACKEND_DIR = os.path.join(PROJECT_ROOT, "backend")
DB_PATH = os.path.join(BACKEND_DIR, "taleos.db")
FETCH_SRD_PATH = os.path.join(BACKEND_DIR, "fetch_srd.py")

# Determine which python executable to use. Check for venv first.
VENV_PYTHON = os.path.join(BACKEND_DIR, "venv", "Scripts", "python.exe")
PYTHON_EXE = VENV_PYTHON if os.path.exists(VENV_PYTHON) else sys.executable

print(f"Using Python: {PYTHON_EXE}")

def run_fetch_srd():
    print(f"Executing: {PYTHON_EXE} {FETCH_SRD_PATH}")
    result = subprocess.run([PYTHON_EXE, FETCH_SRD_PATH], cwd=PROJECT_ROOT, capture_output=True, text=True)
    if result.returncode != 0:
        print("Error executing fetch_srd.py:")
        print(result.stderr)
        raise RuntimeError(f"fetch_srd.py failed with exit code {result.returncode}")
    print("Execution output:")
    print(result.stdout)

def get_counts():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM spells")
    spells_count = cursor.fetchone()[0]
    
    cursor.execute("SELECT COUNT(*) FROM skills")
    skills_count = cursor.fetchone()[0]
    
    conn.close()
    return spells_count, skills_count

def verify_classic_spells():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    classic_spells = ["Fireball", "Magic Missile", "Haste"]
    for spell_name in classic_spells:
        cursor.execute("SELECT * FROM spells WHERE name = ?", (spell_name,))
        row = cursor.fetchone()
        if not row:
            raise AssertionError(f"Classic spell '{spell_name}' not found in database!")
        
        spell = dict(row)
        print(f"\nVerifying Spell details for '{spell_name}':")
        for col, val in spell.items():
            print(f"  {col}: {repr(val)}")
            
        # Assertions to make sure all schema columns have reasonable/correct values
        assert spell["name"] == spell_name
        assert isinstance(spell["level"], int)
        assert spell["school"] is not None and len(spell["school"]) > 0
        assert spell["casting_time"] is not None and len(spell["casting_time"]) > 0
        assert spell["range"] is not None and len(spell["range"]) > 0
        assert spell["components"] is not None and len(spell["components"]) > 0
        assert spell["duration"] is not None and len(spell["duration"]) > 0
        assert spell["description"] is not None and len(spell["description"]) > 0
        
    conn.close()

def main():
    # 1. Run fetch_srd.py first time
    print("--- Step 1: Running fetch_srd.py first time ---")
    run_fetch_srd()
    
    # 2. Query record counts
    print("--- Step 2: Querying database record counts ---")
    spells_count_1, skills_count_1 = get_counts()
    print(f"First run counts - Spells: {spells_count_1}, Skills: {skills_count_1}")
    
    # 3. Assert counts >= 300 spells and >= 18 skills
    assert spells_count_1 >= 300, f"Spells count {spells_count_1} is less than 300!"
    assert skills_count_1 >= 18, f"Skills count {skills_count_1} is less than 18!"
    print("Spells and Skills counts satisfy minimum requirements.")
    
    # 4. Verify classic spells
    print("--- Step 3: Verifying classic seeded spells schema values ---")
    verify_classic_spells()
    
    # 5. Verify idempotency: run multiple times and ensure database counts do not increase or error
    print("--- Step 4: Running fetch_srd.py second time ---")
    run_fetch_srd()
    spells_count_2, skills_count_2 = get_counts()
    print(f"Second run counts - Spells: {spells_count_2}, Skills: {skills_count_2}")
    
    assert spells_count_1 == spells_count_2, f"Idempotency failed: Spell count changed from {spells_count_1} to {spells_count_2}"
    assert skills_count_1 == skills_count_2, f"Idempotency failed: Skill count changed from {skills_count_1} to {skills_count_2}"
    print("Idempotency verified successfully (second run counts match first run).")
    
    print("--- Step 5: Running fetch_srd.py third time ---")
    run_fetch_srd()
    spells_count_3, skills_count_3 = get_counts()
    print(f"Third run counts - Spells: {spells_count_3}, Skills: {skills_count_3}")
    
    assert spells_count_1 == spells_count_3, f"Idempotency failed: Spell count changed from {spells_count_1} to {spells_count_3}"
    assert skills_count_1 == skills_count_3, f"Idempotency failed: Skill count changed from {skills_count_1} to {skills_count_3}"
    print("Idempotency verified successfully (third run counts match first run).")
    
    print("\nAll empirical verifications passed successfully!")

if __name__ == "__main__":
    main()

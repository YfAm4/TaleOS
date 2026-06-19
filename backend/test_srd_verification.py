import os
import sys
import sqlite3
import subprocess

# Add current directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import database

def query_counts():
    conn = sqlite3.connect(database.DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM spells")
    spells_count = cursor.fetchone()[0]
    cursor.execute("SELECT COUNT(*) FROM skills")
    skills_count = cursor.fetchone()[0]
    conn.close()
    return spells_count, skills_count

def check_classic_spells():
    conn = sqlite3.connect(database.DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    classic_spells = ["Fireball", "Magic Missile", "Haste"]
    for spell_name in classic_spells:
        cursor.execute("SELECT * FROM spells WHERE name = ?", (spell_name,))
        row = cursor.fetchone()
        assert row is not None, f"Spell {spell_name} not found in database"
        spell = dict(row)
        print(f"\nVerifying spell: {spell_name}")
        for col in ["name", "level", "school", "casting_time", "range", "components", "duration", "description"]:
            val = spell.get(col)
            print(f"  {col}: {repr(val)}")
            assert val is not None, f"Column {col} is None for spell {spell_name}"
            
        # Verify specific classic spell values match the expected seeded values
        if spell_name == "Fireball":
            assert spell["level"] == 3
            assert spell["school"] == "Evocation"
            assert spell["casting_time"] == "1 action"
            assert spell["range"] == "150 feet"
            assert "bat guano" in spell["components"]
            assert spell["duration"] == "Instantaneous"
        elif spell_name == "Magic Missile":
            assert spell["level"] == 1
            assert spell["school"] == "Evocation"
            assert spell["casting_time"] == "1 action"
            assert spell["range"] == "120 feet"
            assert spell["components"] == "V, S"
            assert spell["duration"] == "Instantaneous"
        elif spell_name == "Haste":
            assert spell["level"] == 3
            assert spell["school"] == "Transmutation"
            assert spell["casting_time"] == "1 action"
            assert spell["range"] == "30 feet"
            assert "licorice root" in spell["components"]
            assert "Concentration" in spell["duration"]
            
    conn.close()

def run_fetch_srd():
    script_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fetch_srd.py")
    res = subprocess.run([sys.executable, script_path], capture_output=True, text=True)
    if res.returncode != 0:
        print(res.stdout)
        print(res.stderr)
        raise RuntimeError(f"fetch_srd.py failed with return code {res.returncode}")
    return res.stdout

def main():
    print("Starting SRD ingestion empirical verification...")
    
    # 1. Run first time
    print("Running fetch_srd.py...")
    run_fetch_srd()
    
    # 2. Query counts
    spells_count, skills_count = query_counts()
    print(f"Initial counts - Spells: {spells_count}, Skills: {skills_count}")
    
    # 3. Assert counts
    assert spells_count >= 300, f"Spells count {spells_count} is less than 300"
    assert skills_count >= 18, f"Skills count {skills_count} is less than 18"
    print("Counts assertion passed.")
    
    # 4. Verify classic spells schema and values
    check_classic_spells()
    print("Classic spells verification passed.")
    
    # 5. Verify Idempotency (run multiple times)
    print("Running fetch_srd.py second time...")
    run_fetch_srd()
    sc2, sk2 = query_counts()
    print(f"Second run counts - Spells: {sc2}, Skills: {sk2}")
    assert sc2 == spells_count, f"Spells count changed on second run: {spells_count} -> {sc2}"
    assert sk2 == skills_count, f"Skills count changed on second run: {skills_count} -> {sk2}"
    
    print("Running fetch_srd.py third time...")
    run_fetch_srd()
    sc3, sk3 = query_counts()
    print(f"Third run counts - Spells: {sc3}, Skills: {sk3}")
    assert sc3 == spells_count, f"Spells count changed on third run: {spells_count} -> {sc3}"
    assert sk3 == skills_count, f"Skills count changed on third run: {skills_count} -> {sk3}"
    
    print("Idempotency verification passed successfully!")
    print("All empirical verifications passed!")

if __name__ == "__main__":
    main()

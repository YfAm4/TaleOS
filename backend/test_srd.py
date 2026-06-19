import os
import sys
import sqlite3

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import database

def test_database_helpers():
    print("Running database helper tests...")
    
    # 1. Initialize DB
    database.init_db()
    
    try:
        # 2. Check DB path is absolute
        assert os.path.isabs(database.DB_PATH), f"DB_PATH must be absolute: {database.DB_PATH}"
        
        # 3. Test bulk insert spells
        test_spells = [
            {
                "name": "Test Spell Alpha",
                "level": 1,
                "school": "Evocation",
                "casting_time": "1 action",
                "range": "60 feet",
                "components": "V, S",
                "duration": "Instantaneous",
                "description": "Test description Alpha"
            },
            {
                "name": "Test Spell Beta",
                "level": 2,
                "school": "Abjuration",
                "casting_time": "1 reaction",
                "range": "Self",
                "components": "S",
                "duration": "1 round",
                "description": "Test description Beta"
            }
        ]
        
        database.bulk_insert_spells(test_spells)
        spells = database.get_all_spells()
        
        # Ensure our test spells are in the database (since bulk_insert uses UPSERT)
        spell_names = [s["name"] for s in spells]
        assert "Test Spell Alpha" in spell_names, "Test Spell Alpha missing"
        assert "Test Spell Beta" in spell_names, "Test Spell Beta missing"
        
        # Check details of Test Spell Alpha
        alpha_spell = next(s for s in spells if s["name"] == "Test Spell Alpha")
        assert alpha_spell["level"] == 1
        assert alpha_spell["school"] == "Evocation"
        
        # 4. Test bulk insert skills
        test_skills = [
            {
                "name": "Test Skill Alpha",
                "ability_score": "Intelligence",
                "description": "Test skill description Alpha"
            }
        ]
        database.bulk_insert_skills(test_skills)
        skills = database.get_all_skills()
        
        skill_names = [s["name"] for s in skills]
        assert "Test Skill Alpha" in skill_names, "Test Skill Alpha missing"
        
        alpha_skill = next(s for s in skills if s["name"] == "Test Skill Alpha")
        assert alpha_skill["ability_score"] == "Intelligence"

        # 5. Verify ID stability (Primary Key does not shift on UPSERT)
        alpha_spell_id_before = alpha_spell["id"]
        alpha_skill_id_before = alpha_skill["id"]
        
        test_spells[0]["description"] = "Test description Alpha updated"
        test_skills[0]["description"] = "Test skill description Alpha updated"
        
        database.bulk_insert_spells(test_spells)
        database.bulk_insert_skills(test_skills)
        
        spells_after = database.get_all_spells()
        skills_after = database.get_all_skills()
        
        alpha_spell_after = next(s for s in spells_after if s["name"] == "Test Spell Alpha")
        alpha_skill_after = next(s for s in skills_after if s["name"] == "Test Skill Alpha")
        
        assert alpha_spell_after["id"] == alpha_spell_id_before, "Spell ID shifted!"
        assert alpha_skill_after["id"] == alpha_skill_id_before, "Skill ID shifted!"
        assert alpha_spell_after["description"] == "Test description Alpha updated", "Spell description not updated!"
        assert alpha_skill_after["description"] == "Test skill description Alpha updated", "Skill description not updated!"
        
        # 6. Verify COLLATE NOCASE on UNIQUE constraints
        test_spells_cased = [
            {
                "name": "tEsT sPeLl AlPhA",
                "level": 9,
                "school": "Evocation",
                "casting_time": "1 action",
                "range": "60 feet",
                "components": "V, S",
                "duration": "Instantaneous",
                "description": "Cased description"
            }
        ]
        test_skills_cased = [
            {
                "name": "tEsT sKiLl AlPhA",
                "ability_score": "Strength",
                "description": "Cased description"
            }
        ]
        
        spells_count_before = len(database.get_all_spells())
        skills_count_before = len(database.get_all_skills())
        
        database.bulk_insert_spells(test_spells_cased)
        database.bulk_insert_skills(test_skills_cased)
        
        spells_count_after = len(database.get_all_spells())
        skills_count_after = len(database.get_all_skills())
        
        assert spells_count_after == spells_count_before, "New row added for case-insensitive duplicate spell name!"
        assert skills_count_after == skills_count_before, "New row added for case-insensitive duplicate skill name!"
        
        alpha_spell_cased = next(s for s in database.get_all_spells() if s["name"].lower() == "test spell alpha")
        assert alpha_spell_cased["id"] == alpha_spell_id_before, "Cased insert shifted Spell ID!"
        
        # 7. Verify multi-digit level parsing
        from fetch_srd import normalize_spell
        parsed_10 = normalize_spell({"name": "Test Spell 10", "level": "level 10"})
        assert parsed_10["level"] == 10, f"Expected level 10, got {parsed_10['level']}"
        
        parsed_cantrip = normalize_spell({"name": "Test Spell Cantrip", "level": "cantrip"})
        assert parsed_cantrip["level"] == 0, f"Expected level 0, got {parsed_cantrip['level']}"
    finally:
        # Clean up test records
        conn = sqlite3.connect(database.DB_PATH)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM spells WHERE name LIKE 'Test Spell %'")
        cursor.execute("DELETE FROM skills WHERE name LIKE 'Test Skill %'")
        conn.commit()
        conn.close()
    
    print("Database helper tests passed successfully!")

if __name__ == "__main__":
    test_database_helpers()

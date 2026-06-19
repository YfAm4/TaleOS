import asyncio
import sqlite3
from main import create_character
from models import CharacterCreate
import database
from fastapi import HTTPException

async def test_creation():
    database.init_db()
    # clean up first
    conn = sqlite3.connect(database.DB_PATH)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM characters WHERE username = 'test_temp_user'")
    conn.commit()
    conn.close()

    try:
        # Create character for new user
        char = CharacterCreate(
            username="test_temp_user",
            pin="1234",
            name="Alpha Hero",
            character_class="Fighter",
            character_subclass="Champion",
            character_race="Human",
            apfe_type="martial"
        )
        res = await create_character(char)
        assert res["status"] == "success"
        print("First character creation succeeded!")

        # Create another character for the same user, with CORRECT pin
        char2 = CharacterCreate(
            username="test_temp_user",
            pin="1234",
            name="Beta Hero",
            character_class="Wizard",
            character_subclass="Evocation",
            character_race="Elf",
            apfe_type="caster"
        )
        res2 = await create_character(char2)
        assert res2["status"] == "success"
        print("Second character creation with correct PIN succeeded!")

        # Try to create a character for same user with WRONG pin - should raise 401
        char3 = CharacterCreate(
            username="test_temp_user",
            pin="9999",
            name="Gamma Hero",
            character_class="Rogue",
            character_subclass="Thief",
            character_race="Halfling",
            apfe_type="martial"
        )
        try:
            await create_character(char3)
            assert False, "Should have raised HTTPException for invalid PIN"
        except HTTPException as e:
            assert e.status_code == 401
            print("Third character creation with invalid PIN correctly raised 401!")

    finally:
        # Clean up database
        conn = sqlite3.connect(database.DB_PATH)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM characters WHERE username = 'test_temp_user'")
        conn.commit()
        conn.close()

if __name__ == "__main__":
    asyncio.run(test_creation())

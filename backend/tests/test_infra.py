import os
import sqlite3
import database

def test_database_initialization():
    # Verify the database path is indeed our test database
    assert "test_taleos.db" in database.DB_PATH
    assert os.path.exists(database.DB_PATH)

def test_database_connectivity():
    # Test that we can insert and retrieve a character using database.py methods
    char_data = {
        'username': 'infra_test_user',
        'pin': '1234',
        'name': 'Test Knight',
        'character_class': 'Fighter',
        'character_subclass': 'Champion',
        'character_race': 'Human',
        'apfe_type': 'test'
    }
    char_id = database.create_character(char_data)
    assert char_id > 0
    
    char = database.get_character('infra_test_user')
    assert char is not None
    assert char['character_name'] == 'Test Knight'
    assert char['character_class'] == 'Fighter'

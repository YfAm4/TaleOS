import sqlite3
import os
from typing import Optional

# Dynamically set DB_PATH to be in the same folder as database.py
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "taleos.db")

def init_db():
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # 1. Characters Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS characters (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL,
            pin TEXT NOT NULL,
            character_name TEXT NOT NULL,
            character_class TEXT,
            character_subclass TEXT,
            character_race TEXT,
            level INTEGER DEFAULT 1,
            hp INTEGER DEFAULT 100,
            apfe_type TEXT
        )
    ''')
    
    # Try to add character_class if it doesn't exist (for existing DBs)
    try:
        cursor.execute("ALTER TABLE characters ADD COLUMN character_class TEXT")
    except sqlite3.OperationalError:
        pass

    try:
        cursor.execute("ALTER TABLE characters ADD COLUMN character_subclass TEXT")
    except sqlite3.OperationalError:
        pass

    try:
        cursor.execute("ALTER TABLE characters ADD COLUMN character_race TEXT")
    except sqlite3.OperationalError:
        pass

    # 2. Spells Table (SRD Ingestion)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS spells (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            level INTEGER NOT NULL,
            school TEXT,
            casting_time TEXT,
            range TEXT,
            components TEXT,
            duration TEXT,
            description TEXT
        )
    ''')

    # 3. Skills Table (SRD Ingestion)
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS skills (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            ability_score TEXT NOT NULL,
            description TEXT
        )
    ''')

    # 4. World State Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS world_state (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            state_key TEXT UNIQUE NOT NULL,
            state_value TEXT NOT NULL
        )
    ''')
    
    conn.commit()
    conn.close()

def authenticate_user(username: str, pin: str) -> bool:
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT pin FROM characters WHERE username = ?", (username,))
    row = cursor.fetchone()
    conn.close()
    if row and row[0] == pin:
        return True
    return False

def get_character(username: str) -> Optional[dict]:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM characters WHERE username = ?", (username,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return dict(row)
    return None

def get_characters_by_user(username: str) -> list[dict]:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM characters WHERE username = ?", (username,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def create_character(data: dict) -> int:
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO characters (username, pin, character_name, character_class, character_subclass, character_race, apfe_type)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    ''', (data.get('username'), data.get('pin', ''), data.get('name'), data.get('character_class'), data.get('character_subclass'), data.get('character_race'), data.get('apfe_type')))
    conn.commit()
    char_id = cursor.lastrowid
    conn.close()
    return char_id

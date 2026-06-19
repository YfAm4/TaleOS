import hashlib
import os
import secrets
from typing import Optional
import psycopg2
from psycopg2.extras import RealDictCursor
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

def get_connection():
    return psycopg2.connect(DATABASE_URL)

def hash_pin(pin: str) -> str:
    salt = secrets.token_hex(16)
    digest = hashlib.sha256((salt + pin).encode('utf-8')).hexdigest()
    return f"{salt}${digest}"

def verify_pin(stored_hash: str, input_pin: str) -> bool:
    if input_pin is None:
        return False
    if "$" not in stored_hash:
        return stored_hash == input_pin
    salt, stored_digest = stored_hash.split("$", 1)
    input_digest = hashlib.sha256((salt + input_pin).encode('utf-8')).hexdigest()
    return input_digest == stored_digest

def init_db():
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS characters (
            id SERIAL PRIMARY KEY,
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
    
    cursor.execute("ALTER TABLE characters ADD COLUMN IF NOT EXISTS character_class TEXT")
    cursor.execute("ALTER TABLE characters ADD COLUMN IF NOT EXISTS character_subclass TEXT")
    cursor.execute("ALTER TABLE characters ADD COLUMN IF NOT EXISTS character_race TEXT")

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS world_state (
            id SERIAL PRIMARY KEY,
            state_key TEXT UNIQUE NOT NULL,
            state_value TEXT NOT NULL
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            character_id TEXT PRIMARY KEY,
            session_data TEXT NOT NULL
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS spells (
            id SERIAL PRIMARY KEY,
            name TEXT UNIQUE NOT NULL,
            level INTEGER,
            school TEXT,
            casting_time TEXT,
            range TEXT,
            components TEXT,
            duration TEXT,
            description TEXT
        )
    ''')

    cursor.execute('''
        CREATE TABLE IF NOT EXISTS skills (
            id SERIAL PRIMARY KEY,
            name TEXT UNIQUE NOT NULL,
            ability_score TEXT,
            description TEXT
        )
    ''')
    conn.commit()
    conn.close()

def authenticate_user(username: str, pin: str) -> bool:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT pin FROM characters WHERE username = %s", (username,))
    row = cursor.fetchone()
    conn.close()
    if row and verify_pin(row[0], pin):
        return True
    return False

def get_character(username: str) -> Optional[dict]:
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM characters WHERE username = %s", (username,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return dict(row)
    return None

def get_character_by_name(character_name: str) -> Optional[dict]:
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM characters WHERE character_name = %s", (character_name,))
    row = cursor.fetchone()
    conn.close()
    if row:
        return dict(row)
    return None

def get_characters_by_user(username: str) -> list[dict]:
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM characters WHERE username = %s", (username,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def create_character(data: dict) -> int:
    hashed_pin = hash_pin(data.get('pin', ''))
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO characters (username, pin, character_name, character_class, character_subclass, character_race, apfe_type)
        VALUES (%s, %s, %s, %s, %s, %s, %s)
        RETURNING id
    ''', (data.get('username'), hashed_pin, data.get('name'), data.get('character_class'), data.get('character_subclass'), data.get('character_race'), data.get('apfe_type')))
    char_id = cursor.fetchone()[0]
    conn.commit()
    conn.close()
    return char_id

def bulk_insert_spells(spells: list[dict]):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.executemany('''
        INSERT INTO spells (name, level, school, casting_time, range, components, duration, description)
        VALUES (%(name)s, %(level)s, %(school)s, %(casting_time)s, %(range)s, %(components)s, %(duration)s, %(description)s)
        ON CONFLICT(name) DO UPDATE SET
            level=EXCLUDED.level,
            school=EXCLUDED.school,
            casting_time=EXCLUDED.casting_time,
            range=EXCLUDED.range,
            components=EXCLUDED.components,
            duration=EXCLUDED.duration,
            description=EXCLUDED.description
    ''', spells)
    conn.commit()
    conn.close()

def bulk_insert_skills(skills: list[dict]):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.executemany('''
        INSERT INTO skills (name, ability_score, description)
        VALUES (%(name)s, %(ability_score)s, %(description)s)
        ON CONFLICT(name) DO UPDATE SET
            ability_score=EXCLUDED.ability_score,
            description=EXCLUDED.description
    ''', skills)
    conn.commit()
    conn.close()

def get_all_spells() -> list[dict]:
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM spells")
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def get_all_skills() -> list[dict]:
    conn = get_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    cursor.execute("SELECT * FROM skills")
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]


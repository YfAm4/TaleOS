import sqlite3
import os

DB_PATH = r"C:\Users\yorty\.gemini\antigravity\scratch\taleos\backend\taleos.db"

def print_spell_ids(label):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("SELECT id, name FROM spells WHERE name IN ('Fireball', 'Magic Missile', 'Haste')")
    rows = cursor.fetchall()
    print(f"{label}:")
    for r in rows:
        print(f"  {r[1]}: ID = {r[0]}")
    conn.close()

print_spell_ids("Current IDs in DB")

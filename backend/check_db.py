import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "taleos.db")
conn = sqlite3.connect(DB_PATH)
c = conn.cursor()
c.execute("SELECT name FROM sqlite_master WHERE type='table'")
print("Tables:", c.fetchall())
c.execute("SELECT id, username, character_name, pin FROM characters LIMIT 10")
rows = c.fetchall()
print("Characters:", rows)
conn.close()

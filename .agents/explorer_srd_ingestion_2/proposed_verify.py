#!/usr/bin/env python3
import os
import sqlite3

def verify():
    # Find database.py relative directory
    current_dir = os.path.dirname(os.path.abspath(__file__))
    
    # Try to find taleos.db in the backend folder
    backend_db = os.path.abspath(os.path.join(current_dir, "..", "backend", "taleos.db"))
    
    if not os.path.exists(backend_db):
        # Check current folder too in case it ran locally in this directory
        backend_db = os.path.join(current_dir, "taleos.db")
        
    print(f"Verifying SQLite database at: {backend_db}")
    if not os.path.exists(backend_db):
        print("Error: taleos.db does not exist!")
        return False
        
    conn = sqlite3.connect(backend_db)
    cursor = conn.cursor()
    
    # Check spells
    try:
        cursor.execute("SELECT COUNT(*) FROM spells")
        spell_count = cursor.fetchone()[0]
        print(f"Found {spell_count} spells in database.")
    except sqlite3.OperationalError as e:
        print(f"Error checking spells: {e}")
        spell_count = 0
        
    # Check skills
    try:
        cursor.execute("SELECT COUNT(*) FROM skills")
        skill_count = cursor.fetchone()[0]
        print(f"Found {skill_count} skills in database.")
    except sqlite3.OperationalError as e:
        print(f"Error checking skills: {e}")
        skill_count = 0
        
    conn.close()
    
    # Validate expectations
    success = True
    if spell_count < 300:
        print(f"Failure: Expected at least 300 spells, found {spell_count}.")
        success = False
    if skill_count < 18:
        print(f"Failure: Expected at least 18 skills, found {skill_count}.")
        success = False
        
    if success:
        print("All database validation criteria MET successfully!")
        return True
    return False

if __name__ == "__main__":
    verify()

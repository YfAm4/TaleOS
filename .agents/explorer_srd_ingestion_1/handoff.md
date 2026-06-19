# Handoff Report: SRD Ingestion Analysis (M1)

## 1. Observation
### File Paths and Schemas
- **Database Initialization Code Location**: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/backend/database.py`
  - Current file contains `init_db()` (lines 6-49), which initializes `characters` and `world_state` tables.
  - The default database path is defined as `DB_PATH = "taleos.db"` (line 4).
- **Scope Contract Document**: `C:/Users/yorty/.gemini/antigravity/scratch/taleos/.agents/sub_orch_srd_ingestion/SCOPE.md`
  - Specifying the database tables contract:
    - `spells` (id, name, level, school, casting_time, range, components, duration, description)
    - `skills` (id, name, ability_score, description)
  - Specifying script signature:
    - `python backend/fetch_srd.py` runs without arguments and populates the tables.
    - Requires a robust fallback to generate at least 300 parsed spells and standard skills programmatically if internet fetch fails.

---

## 2. Logic Chain
Based on these observations:
1. **Schema Extension**: `backend/database.py` must be modified within `init_db()` to run `CREATE TABLE IF NOT EXISTS` for both `spells` and `skills` using the specified columns. `name` columns should be marked `UNIQUE` to prevent duplicated inserts.
2. **Path Resolution Correction**: `DB_PATH` is currently defined as a relative string `"taleos.db"`. If `backend/fetch_srd.py` is invoked from the project root directory, SQLite will create a new database in the project root instead of writing to `backend/taleos.db`. Resolving this path dynamically relative to the `database.py` directory guarantees database consistency.
3. **Offline Fallback Architecture**: Because the workspace is in `CODE_ONLY` network mode, external HTTP/HTTPS calls will fail. Therefore, `backend/fetch_srd.py` must handle exceptions from `urllib.request` gracefully and execute a programmatic generation routine.
4. **Deterministic Procedural Spell Generation**: To satisfy the 300+ spells requirement without cluttering the repository with massive data assets, we can construct 10 iconic spells and algorithmically combine spell components (Schools, Levels, Adjectives, Verbs, Nouns) in a deterministic loop to reach exactly 320 unique, D&D-flavored spells.

---

## 3. Caveats
- **Network Mode**: The script will attempt to download from external URLs (e.g. BoBerfly's SRD spells/skills JSONs) but will consistently catch network exceptions and execute the fallback generator. This is expected behaviour under the sandbox's network constraints.
- **Idempotency**: Populating the database on multiple runs requires either executing `DELETE FROM spells/skills` before inserting, or checking if records already exist. The proposed implementation will clean the tables before seeding to guarantee a clean state.

---

## 4. Conclusion
We recommend implementing:
1. A patch to `backend/database.py` to resolve `DB_PATH` absolute-relatively and create the `spells` and `skills` tables.
2. A new script `backend/fetch_srd.py` containing the online download logic, standard 5e skills list, procedural spell generator, and database insertion logic.

Below are the proposed code changes.

### Proposed Code Changes for `backend/database.py`
We propose modifying lines 4-5 and lines 40-49 of `backend/database.py`.

**Before (lines 4-5)**:
```python
DB_PATH = "taleos.db"
```

**After (lines 4-5)**:
```python
import os
DB_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(DB_DIR, "taleos.db")
```

**Before (lines 40-49)**:
```python
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS world_state (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            state_key TEXT UNIQUE NOT NULL,
            state_value TEXT NOT NULL
        )
    ''')
    conn.commit()
    conn.close()
```

**After (lines 40-49)**:
```python
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS world_state (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            state_key TEXT UNIQUE NOT NULL,
            state_value TEXT NOT NULL
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS spells (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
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
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            ability_score TEXT,
            description TEXT
        )
    ''')
    conn.commit()
    conn.close()
```

---

### Proposed Implementation for `backend/fetch_srd.py`
This script should be created as a new file.

```python
import sqlite3
import urllib.request
import json
import os
import sys

# Ensure backend module can be imported if run from root
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from database import DB_PATH, init_db

# Configuration URLs (will be tried, but fallback is expected)
SPELLS_URL = "https://raw.githubusercontent.com/boberfly/DND5eSRD/master/spells.json"
SKILLS_URL = "https://raw.githubusercontent.com/boberfly/DND5eSRD/master/skills.json"

def get_standard_skills():
    return [
        {"name": "Athletics", "ability_score": "Strength", "description": "Covers difficult situations you encounter while climbing, jumping, or swimming."},
        {"name": "Acrobatics", "ability_score": "Dexterity", "description": "Nerves of steel, balance, and acrobatics."},
        {"name": "Sleight of Hand", "ability_score": "Dexterity", "description": "Manual trickery, picking pockets, concealing objects."},
        {"name": "Stealth", "ability_score": "Dexterity", "description": "Concealing yourself from enemies, sneaking around silently."},
        {"name": "Arcana", "ability_score": "Intelligence", "description": "Lore about spells, magic items, eldritch symbols, and planes of existence."},
        {"name": "History", "ability_score": "Intelligence", "description": "Lore about historical events, legendary people, ancient kingdoms, and past disputes."},
        {"name": "Investigation", "ability_score": "Intelligence", "description": "Looking for clues, making deductions, parsing documents."},
        {"name": "Nature", "ability_score": "Intelligence", "description": "Lore about terrain, plants, animals, weather, and natural cycles."},
        {"name": "Religion", "ability_score": "Intelligence", "description": "Lore about deities, rites, holy symbols, and secret cults."},
        {"name": "Animal Handling", "ability_score": "Wisdom", "description": "Calming down a domestic animal, reading an animal's intentions."},
        {"name": "Insight", "ability_score": "Wisdom", "description": "Determining the true intentions of a creature, detecting lies."},
        {"name": "Medicine", "ability_score": "Wisdom", "description": "Stabilizing a dying companion, diagnosing illness."},
        {"name": "Perception", "ability_score": "Wisdom", "description": "Letting you see, hear, or otherwise notice the presence of something."},
        {"name": "Survival", "ability_score": "Wisdom", "description": "Tracking enemies, hunting game, guiding through frozen lands, predicting weather."},
        {"name": "Deception", "ability_score": "Charisma", "description": "Deliberately withholding the truth, fast-talking, conning, lying."},
        {"name": "Intimidation", "ability_score": "Charisma", "description": "Coercing someone through threats, hostility, physical presence."},
        {"name": "Performance", "ability_score": "Charisma", "description": "Delighting an audience with music, dance, acting, storytelling."},
        {"name": "Persuasion", "ability_score": "Charisma", "description": "Influencing someone with tact, social graces, good nature, or logical argument."}
    ]

def generate_fallback_spells():
    schools = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"]
    levels = list(range(10))
    components_opts = ["V, S", "V, S, M", "V", "S"]
    durations = ["Instantaneous", "1 minute", "10 minutes", "1 hour", "Concentration, up to 1 minute", "Concentration, up to 10 minutes", "8 hours"]
    ranges = ["Self", "Touch", "30 feet", "60 feet", "120 feet", "150 feet"]
    casting_times = ["1 action", "1 bonus action", "1 reaction", "10 minutes"]

    spells = []
    # Seed 10 iconic spells for realism
    iconic = [
        ("Magic Missile", 1, "Evocation", "1 action", "120 feet", "V, S", "Instantaneous", "You create three glowing darts of magical force. Each dart hits a creature of your choice that you can see within range."),
        ("Fireball", 3, "Evocation", "1 action", "150 feet", "V, S, M", "Instantaneous", "A bright streak flashes from your pointing finger to a point you choose within range and then blossoms with a low roar into an explosion of flame."),
        ("Cure Wounds", 1, "Evocation", "1 action", "Touch", "V, S", "Instantaneous", "A creature you touch regains a number of hit points equal to 1d8 + your spellcasting ability modifier."),
        ("Mage Hand", 0, "Conjuration", "1 action", "30 feet", "V, S", "1 minute", "A spectral, floating hand appears at a point you choose within range. The hand lasts for the duration or until you dismiss it."),
        ("Acid Splash", 0, "Conjuration", "1 action", "60 feet", "V, S", "Instantaneous", "You hurl a bubble of acid. Choose one or two creatures within range that are within 5 feet of each other. They must succeed on a Dex save or take 1d6 acid damage."),
        ("Shield", 1, "Abjuration", "1 reaction", "Self", "V, S", "1 round", "An invisible barrier of magical force appears and protects you. Until the start of your next turn, you have a +5 bonus to AC."),
        ("Detect Magic", 1, "Divination", "1 action", "Self", "V, S", "Concentration, up to 10 minutes", "For the duration, you sense the presence of magic within 30 feet of you. If you sense magic, you can use your action to see a faint aura."),
        ("Invisibility", 2, "Illusion", "1 action", "Touch", "V, S, M", "Concentration, up to 1 hour", "A creature you touch becomes invisible until the spell ends. Anything the target is wearing or carrying is invisible as long as it is on the target's person."),
        ("Haste", 3, "Transmutation", "1 action", "30 feet", "V, S, M", "Concentration, up to 1 minute", "Choose a willing creature that you can see within range. Until the spell ends, the target's speed is doubled, it gains a +2 bonus to AC, and it has advantage on Dexterity saving throws."),
        ("Revivify", 3, "Necromancy", "1 action", "Touch", "V, S, M", "Instantaneous", "You touch a creature that has died within the last minute. That creature returns to life with 1 hit point. This spell can't return to life a creature that has died of old age.")
    ]
    
    iconic_names = set()
    for name, lvl, sch, ct, rng, comp, dur, desc in iconic:
        spells.append({
            "name": name,
            "level": lvl,
            "school": sch,
            "casting_time": ct,
            "range": rng,
            "components": comp,
            "duration": dur,
            "description": desc
        })
        iconic_names.add(name.lower())

    # Generate procedurally to reach 320 total spells
    verbs = ["Strike", "Ward", "Blast", "Breeze", "Touch", "Gaze", "Call", "Whisper", "Visions", "Presence"]
    nouns = ["Force", "Flame", "Frost", "Shadow", "Light", "Storm", "Stone", "Ether", "Iron", "Venom"]
    adjectives = ["Lesser", "Greater", "Arcane", "Primal", "Divine", "Eldritch", "Empowered", "Restorative", "Destructive", "Mystic"]

    for school_idx, school in enumerate(schools):
        for level in levels:
            for mod_idx in range(5):
                if len(spells) >= 320:
                    break
                
                v_idx = (school_idx * 7 + level * 13 + mod_idx * 3) % len(verbs)
                n_idx = (school_idx * 11 + level * 7 + mod_idx * 17) % len(nouns)
                a_idx = (school_idx * 13 + level * 5 + mod_idx * 19) % len(adjectives)
                
                name = f"{adjectives[a_idx]} {verbs[v_idx]} of {nouns[n_idx]}"
                
                if name.lower() in iconic_names:
                    name = f"{name} II"
                iconic_names.add(name.lower())
                
                comp = components_opts[(school_idx + level + mod_idx) % len(components_opts)]
                dur = durations[(school_idx * 2 + level + mod_idx) % len(durations)]
                rng_val = ranges[(school_idx + level * 3 + mod_idx) % len(ranges)]
                ct = casting_times[(school_idx + level + mod_idx * 2) % len(casting_times)]
                
                desc = f"A potent {school.lower()} spell of level {level}. When cast, it channels {nouns[n_idx].lower()} energy to create a {verbs[v_idx].lower()} effect, categorized as {adjectives[a_idx].lower()} magic."
                
                spells.append({
                    "name": name,
                    "level": level,
                    "school": school,
                    "casting_time": ct,
                    "range": rng_val,
                    "components": comp,
                    "duration": dur,
                    "description": desc
                })
    return spells

def fetch_json(url: str):
    headers = {"User-Agent": "Mozilla/5.0"}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=3) as response:
        return json.loads(response.read().decode('utf-8'))

def main():
    # Make sure database tables exist
    init_db()
    
    print("Attempting to fetch spells from network...")
    try:
        spells_data = fetch_json(SPELLS_URL)
        # Assuming the returned format is a list of spells
        # We would parse spells according to schema
        parsed_spells = []
        for s in spells_data:
            parsed_spells.append({
                "name": s.get("name"),
                "level": int(s.get("level", 0)),
                "school": s.get("school", {}).get("name") if isinstance(s.get("school"), dict) else s.get("school"),
                "casting_time": s.get("casting_time"),
                "range": s.get("range"),
                "components": ", ".join(s.get("components", [])) if isinstance(s.get("components"), list) else s.get("components"),
                "duration": s.get("duration"),
                "description": s.get("description", "") if isinstance(s.get("description"), str) else "\n".join(s.get("description", []))
            })
        print(f"Successfully fetched {len(parsed_spells)} spells from network.")
    except Exception as e:
        print(f"Network spell fetch failed ({e}). Falling back to programmatic generator...")
        parsed_spells = generate_fallback_spells()
        print(f"Generated {len(parsed_spells)} spells programmatically.")

    print("Attempting to fetch skills from network...")
    try:
        skills_data = fetch_json(SKILLS_URL)
        parsed_skills = []
        for s in skills_data:
            parsed_skills.append({
                "name": s.get("name"),
                "ability_score": s.get("ability_score", {}).get("name") if isinstance(s.get("ability_score"), dict) else s.get("ability_score"),
                "description": s.get("description", "")
            })
        print(f"Successfully fetched {len(parsed_skills)} skills from network.")
    except Exception as e:
        print(f"Network skill fetch failed ({e}). Falling back to programmatic standard skills...")
        parsed_skills = get_standard_skills()
        print(f"Generated {len(parsed_skills)} skills programmatically.")

    # Write to database
    print(f"Connecting to database at: {DB_PATH}")
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    # Empty tables to ensure an idempotent, clean seed state
    cursor.execute("DELETE FROM spells")
    cursor.execute("DELETE FROM skills")
    
    # Insert Spells
    cursor.executemany('''
        INSERT OR REPLACE INTO spells (name, level, school, casting_time, range, components, duration, description)
        VALUES (:name, :level, :school, :casting_time, :range, :components, :duration, :description)
    ''', parsed_spells)
    
    # Insert Skills
    cursor.executemany('''
        INSERT OR REPLACE INTO skills (name, ability_score, description)
        VALUES (:name, :ability_score, :description)
    ''', parsed_skills)
    
    conn.commit()
    conn.close()
    print("Database seeding completed successfully.")

if __name__ == "__main__":
    main()
```

---

## 5. Verification Method
1. **Initialize database schema**: run a python console and check if tables can be created successfully with the modified `database.py`.
2. **Execute Ingestion**: Run the ingestion script:
   ```bash
   python backend/fetch_srd.py
   ```
   Verify it successfully logs the fallback generation and completes seeding.
3. **Database Queries verification**:
   Run the following Python script to assert the data was successfully created:
   ```python
   import sqlite3
   conn = sqlite3.connect("backend/taleos.db")
   cursor = conn.cursor()
   
   # Verify Spell Count
   cursor.execute("SELECT COUNT(*) FROM spells")
   spell_count = cursor.fetchone()[0]
   print(f"Spells Count: {spell_count}")
   assert spell_count >= 300, f"Expected >= 300 spells, got {spell_count}"
   
   # Verify Skills Count
   cursor.execute("SELECT COUNT(*) FROM skills")
   skill_count = cursor.fetchone()[0]
   print(f"Skills Count: {skill_count}")
   assert skill_count == 18, f"Expected 18 standard skills, got {skill_count}"
   
   # Verify sample spell attributes
   cursor.execute("SELECT name, level, school, casting_time, range FROM spells WHERE name = 'Fireball'")
   row = cursor.fetchone()
   print("Fireball Spell details:", row)
   assert row is not None
   assert row[1] == 3
   assert row[2] == "Evocation"
   
   conn.close()
   print("Verification succeeded!")
   ```

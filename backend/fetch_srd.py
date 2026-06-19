import sys
import os
import json
import urllib.request
import urllib.error

# Ensure backend module can be imported if run from root or from backend folder
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
import database

# URLs for spells and skills
SPELLS_URL = "https://raw.githubusercontent.com/boberfly/DND5eSRD/master/spells.json"
SKILLS_URL = "https://raw.githubusercontent.com/boberfly/DND5eSRD/master/skills.json"


def get_standard_skills() -> list[dict]:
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


def generate_fallback_spells() -> list[dict]:
    spells = []

    # 10+ standard/iconic spells seeded
    iconic = [
        {"name": "Magic Missile", "level": 1, "school": "Evocation", "casting_time": "1 action", "range": "120 feet", "components": "V, S", "duration": "Instantaneous", "description": "You create three glowing darts of magical force. Each dart hits a creature of your choice that you can see within range."},
        {"name": "Fireball", "level": 3, "school": "Evocation", "casting_time": "1 action", "range": "150 feet", "components": "V, S, M (a tiny ball of bat guano and sulfur)", "duration": "Instantaneous", "description": "A bright streak flashes from your pointing finger to a point you choose within range and then blossoms with a low roar into a 20-foot-radius sphere of fire."},
        {"name": "Cure Wounds", "level": 1, "school": "Evocation", "casting_time": "1 action", "range": "Touch", "components": "V, S", "duration": "Instantaneous", "description": "A creature you touch regains a number of hit points equal to 1d8 + your spellcasting ability modifier."},
        {"name": "Shield", "level": 1, "school": "Abjuration", "casting_time": "1 reaction", "range": "Self", "components": "V, S", "duration": "1 round", "description": "An invisible barrier of magical force appears and protects you. Until the start of your next turn, you have a +5 bonus to AC, including against the triggering attack, and you take no damage from magic missile."},
        {"name": "Mage Hand", "level": 0, "school": "Conjuration", "casting_time": "1 action", "range": "30 feet", "components": "V, S", "duration": "1 minute", "description": "A spectral, floating hand appears at a point you choose within range. The hand lasts for the duration or until you dismiss it as an action."},
        {"name": "Acid Splash", "level": 0, "school": "Conjuration", "casting_time": "1 action", "range": "60 feet", "components": "V, S", "duration": "Instantaneous", "description": "You hurl a bubble of acid. Choose one creature within range, or choose two creatures within range that are within 5 feet of each other."},
        {"name": "Detect Magic", "level": 1, "school": "Divination", "casting_time": "1 action", "range": "Self", "components": "V, S", "duration": "Concentration, up to 10 minutes", "description": "For the duration, you sense the presence of magic within 30 feet of you."},
        {"name": "Invisibility", "level": 2, "school": "Illusion", "casting_time": "1 action", "range": "Touch", "components": "V, S, M (an eyelash encased in gum arabic)", "duration": "Concentration, up to 1 hour", "description": "A creature you touch becomes invisible until the spell ends."},
        {"name": "Haste", "level": 3, "school": "Transmutation", "casting_time": "1 action", "range": "30 feet", "components": "V, S, M (a shaving of licorice root)", "duration": "Concentration, up to 1 minute", "description": "Choose a willing creature that you can see within range. Until the spell ends, the target's speed is doubled, it gains a +2 bonus to AC, and it has advantage on Dexterity saving throws."},
        {"name": "Revivify", "level": 3, "school": "Necromancy", "casting_time": "1 action", "range": "Touch", "components": "V, S, M (diamonds worth 300 gp, which the spell consumes)", "duration": "Instantaneous", "description": "You touch a creature that has died within the last minute. That creature returns to life with 1 hit point."},
    ]

    seen_names = set(spell["name"].lower() for spell in iconic)
    spells.extend(iconic)

    schools = ["Abjuration", "Conjuration", "Divination", "Enchantment", "Evocation", "Illusion", "Necromancy", "Transmutation"]
    casting_times = ["1 action", "1 bonus action", "1 reaction", "1 minute"]
    ranges = ["Self", "Touch", "30 feet", "60 feet", "120 feet", "150 feet"]
    components_list = ["V", "V, S", "V, S, M"]
    durations = ["Instantaneous", "1 minute", "Concentration, up to 1 minute", "10 minutes", "1 hour", "Concentration, up to 10 minutes"]

    adjectives = [
        "Arcane", "Divine", "Shadow", "Fiery", "Frosty", "Thunderous", "Lightning", "Acidic",
        "Ethereal", "Celestial", "Necrotic", "Radiant", "Psychic", "Astral", "Prismatic", "Eldritch",
        "Golden", "Silver", "Iron", "Silent", "Whispering", "Screaming", "Vampiric", "Spectral",
        "Searing", "Freezing", "Blazing", "Caustic", "Shocking", "Tremoring", "Howling", "Venomous"
    ]
    nouns = [
        "Bolt", "Shield", "Blast", "Strike", "Ward", "Touch", "Whip", "Wave", "Burst",
        "Orb", "Ray", "Arrow", "Sphere", "Cloud", "Storm", "Gaze", "Aura", "Wall",
        "Circle", "Rune", "Sigil", "Mark", "Beacon", "Command", "Whisper", "Portal",
        "Vortex", "Gate", "Armor", "Weapon", "Hammer", "Blade", "Chain", "Cage"
    ]

    gen_index = 0
    for adj in adjectives:
        for noun in nouns:
            if len(spells) >= 320:
                break
            name = f"{adj} {noun}"
            if name.lower() in seen_names:
                continue

            level = gen_index % 10
            school = schools[(gen_index + 3) % len(schools)]
            casting_time = casting_times[(gen_index + 1) % len(casting_times)]
            s_range = ranges[(gen_index + 2) % len(ranges)]
            components = components_list[(gen_index + 4) % len(components_list)]
            duration = durations[(gen_index + 5) % len(durations)]
            description = f"A procedurally generated fallback spell representing {name}. It evokes {adj.lower()} energy to manifest a {noun.lower()} with various magical effects."

            spells.append({
                "name": name,
                "level": level,
                "school": school,
                "casting_time": casting_time,
                "range": s_range,
                "components": components,
                "duration": duration,
                "description": description
            })
            seen_names.add(name.lower())
            gen_index += 1

    return spells


def normalize_spell(s: dict) -> dict:
    name = s.get("name", "")

    # force level to integer
    level_raw = s.get("level", 0)
    if isinstance(level_raw, str):
        level_str = level_raw.lower()
        if "cantrip" in level_str:
            level = 0
        else:
            digits = [c for c in level_str if c.isdigit()]
            level = int("".join(digits)) if digits else 1
    elif level_raw is None:
        level = 0
    else:
        try:
            level = int(level_raw)
        except ValueError:
            level = 0

    school_raw = s.get("school")
    if isinstance(school_raw, dict):
        school = school_raw.get("name", "")
    else:
        school = str(school_raw or "")

    casting_time = str(s.get("casting_time") or "")
    range_val = str(s.get("range") or "")

    components_raw = s.get("components", "")
    if isinstance(components_raw, list):
        components = ", ".join(str(c) for c in components_raw)
    elif isinstance(components_raw, dict):
        components = components_raw.get("raw", "") or ", ".join([k for k, v in components_raw.items() if v])
    else:
        components = str(components_raw or "")

    duration = str(s.get("duration") or "")

    desc_raw = s.get("description") or s.get("desc") or ""
    if isinstance(desc_raw, list):
        description = "\n".join(str(d) for d in desc_raw)
    else:
        description = str(desc_raw)

    return {
        "name": name,
        "level": level,
        "school": school,
        "casting_time": casting_time,
        "range": range_val,
        "components": components,
        "duration": duration,
        "description": description
    }


def normalize_skill(s: dict) -> dict:
    name = s.get("name", "")

    ability_score_raw = s.get("ability_score")
    if isinstance(ability_score_raw, dict):
        ability_score = ability_score_raw.get("name") or ability_score_raw.get("index") or ""
    else:
        ability_score = str(ability_score_raw or "")

    ability_map = {
        "STR": "Strength",
        "DEX": "Dexterity",
        "CON": "Constitution",
        "INT": "Intelligence",
        "WIS": "Wisdom",
        "CHA": "Charisma"
    }
    ability_score = ability_score.upper()
    if ability_score in ability_map:
        ability_score = ability_map[ability_score]
    else:
        ability_score = ability_score.title()

    desc_raw = s.get("description") or s.get("desc") or ""
    if isinstance(desc_raw, list):
        description = "\n".join(str(d) for d in desc_raw)
    else:
        description = str(desc_raw)

    return {
        "name": name,
        "ability_score": ability_score,
        "description": description
    }


def fetch_json(url: str, timeout: int = 3) -> list:
    headers = {"User-Agent": "Mozilla/5.0"}
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return json.loads(response.read().decode('utf-8'))


def main():
    # Make sure database tables exist
    print("Initializing database...")
    database.init_db()

    # Attempt fetching spells
    print("Attempting to fetch spells from network...")
    try:
        raw_spells = fetch_json(SPELLS_URL)
        spells = [normalize_spell(s) for s in raw_spells if s.get("name")]
        print(f"Successfully fetched {len(spells)} spells from network.")
    except Exception as e:
        print(f"Network spell fetch failed ({e}). Falling back to programmatic generator...")
        spells = generate_fallback_spells()
        print(f"Generated {len(spells)} spells programmatically.")

    # Attempt fetching skills
    print("Attempting to fetch skills from network...")
    try:
        raw_skills = fetch_json(SKILLS_URL)
        skills = [normalize_skill(s) for s in raw_skills if s.get("name")]
        print(f"Successfully fetched {len(skills)} skills from network.")
    except Exception as e:
        print(f"Network skill fetch failed ({e}). Falling back to programmatic standard skills...")
        skills = get_standard_skills()
        print(f"Loaded {len(skills)} standard skills programmatically.")

    # Write parsed spells and skills to the database using bulk_insert helpers
    print(f"Inserting {len(spells)} spells into database...")
    database.bulk_insert_spells(spells)

    print(f"Inserting {len(skills)} skills into database...")
    database.bulk_insert_skills(skills)

    print("SRD Ingestion complete!")


if __name__ == "__main__":
    main()

import json
import re
from typing import List, Dict, Any, Tuple
from google import genai

from engine.session import Session, save_session

def assemble_prompt(character: dict, session: Session, new_input: str) -> str:
    # Character info
    char_name = character.get("character_name", "Unknown")
    char_class = character.get("character_class", "Unknown")
    subclass = character.get("character_subclass", "None")
    race = character.get("character_race", "Unknown")
    level = character.get("level", 1)
    hp = character.get("hp", 100)
    
    # Defaults for stats
    c_str = character.get("str", 10)
    c_dex = character.get("dex", 10)
    c_con = character.get("con", 10)
    c_int = character.get("int", 10)
    c_wis = character.get("wis", 10)
    c_cha = character.get("cha", 10)
    
    # Entities
    entities_str = "\n".join([f"- {e.name} ({e.relationship}) HP: {e.hp_current}/{e.hp_max} pos: ({e.position.get('x',0)}, {e.position.get('y',0)})" for e in session.entities])
    if not entities_str:
        entities_str = "None"
        
    quests_str = "None"
    if session.quests:
        q_lines = []
        for q in session.quests:
            q_lines.append(f"- {q.name} ({q.status})")
            for obj in q.objectives:
                q_lines.append(f"  * {obj.text} [{obj.current}/{obj.max}]")
        quests_str = "\n".join(q_lines)

    prompt = f"""You are the Dungeon Master of TaleOS, a dark-fantasy tabletop RPG.

[PLAYER PROFILE]
Name: {char_name} | Class: {char_class} ({subclass}) | Race: {race} | Level: {level}
STR: {c_str} DEX: {c_dex} CON: {c_con} INT: {c_int} WIS: {c_wis} CHA: {c_cha}
HP: {hp}
Active Conditions: None

[CURRENT SCENE]
{session.scene.get('name', 'Unknown')} — {session.scene.get('description', '')}
Scene Type: {session.scene.get('type', 'Unknown')}

[NEARBY ENTITIES]
{entities_str}

[ACTIVE QUESTS]
{quests_str}

[RECENT HISTORY]
"""
    recent = session.conversation_history[-10:] if len(session.conversation_history) > 10 else session.conversation_history
    for msg in recent:
        prompt += f"{msg['role'].upper()}: {msg['content']}\n"
        
    prompt += f"\nUSER: {new_input}\n\n"
    prompt += """[RULES YOU MUST FOLLOW]
- Never narrate the outcome of a dice roll. When a check is needed, emit a DICE_REQUEST tag and wait.
- When the player moves, map their natural language (e.g., "15 feet north") to a grid delta (e.g., dx: 0, dy: -3, assuming 5ft per square) to calculate their new absolute position. Emit a STATE_UPDATE with their new coordinates.
- If the player transitions to a new area type (e.g., leaving a dungeon for the overworld), emit a STATE_UPDATE with a scene transition (e.g. {"scene": {"type": "overworld"}}).
- When combat begins, emit a COMBAT_START tag with initiative order before any narrative.
- When an enemy takes damage, emit a STATE_UPDATE with their new HP.
- When a quest objective is completed, emit a QUEST_UPDATE tag.
- When a scene ends meaningfully, emit a JOURNAL_APPEND with a 2-3 sentence narrative summary.
- Emit tags on their own lines, separated from narrative prose.

[TAG FORMAT]
##DICE_REQUEST:Attack Roll:+5:null##
##STATE_UPDATE:{"player":{"position":{"x":3,"y":5}}}##
##QUEST_UPDATE:{"quest_id":"q1","objectives":[{"text":"Kill goblins","current":1,"max":3}]}##
##COMBAT_START:{"initiative_order":[...]}##
##COMBAT_END:{"outcome":"victory","xp_gained":150}##
##JOURNAL_APPEND:The hero stood victorious...##
"""
    return prompt

def parse_llm_response(response: str) -> Tuple[str, List[Dict[str, Any]]]:
    messages = []
    lines = response.split('\n')
    narrative_lines = []
    tag_pattern = re.compile(r"^##([^:]+):?(.*)##$")
    
    for line in lines:
        stripped = line.strip()
        match = tag_pattern.match(stripped)
        if match:
            tag_type = match.group(1)
            tag_data_str = match.group(2)
            
            content = None
            if tag_type == "DICE_REQUEST":
                parts = tag_data_str.split(':')
                check_name = parts[0] if len(parts) > 0 else "Unknown Check"
                mod = parts[1] if len(parts) > 1 else "+0"
                dc = parts[2] if len(parts) > 2 and parts[2] != "null" else None
                content = {"check": check_name, "modifier": mod, "dc": dc}
            else:
                if tag_data_str:
                    try:
                        content = json.loads(tag_data_str)
                    except json.JSONDecodeError:
                        content = tag_data_str
            
            messages.append({"type": tag_type, "content": content})
        else:
            narrative_lines.append(line)
            
    narrative = "\n".join(narrative_lines).strip()
    return narrative, messages

def call_llm(prompt: str) -> str:
    try:
        client = genai.Client()
        response = client.models.generate_content(
            model='gemini-2.5-pro',
            contents=prompt,
        )
        return response.text
    except Exception as e:
        return f"[SYSTEM ERROR] LLM generation failed: {str(e)}"

def process_turn(character: dict, session: Session, new_input: str) -> Tuple[str, List[Dict[str, Any]]]:
    # 1. Assemble prompt
    prompt = assemble_prompt(character, session, new_input)
    
    # 2. Call LLM
    llm_response_text = call_llm(prompt)
    
    # 3. Parse tags
    narrative, tags = parse_llm_response(llm_response_text)
    
    # 4. Update conversation history
    session.conversation_history.append({"role": "user", "content": new_input})
    session.conversation_history.append({"role": "dm", "content": llm_response_text})
    
    # 5. Apply basic state updates based on tags
    for tag in tags:
        t_type = tag["type"]
        t_content = tag["content"]
        
        if t_type == "STATE_UPDATE" and isinstance(t_content, dict):
            # Handle player position updates
            if "player" in t_content and "position" in t_content["player"]:
                new_pos = t_content["player"]["position"]
                player_entity = next((e for e in session.entities if e.type == "player"), None)
                if player_entity:
                    old_pos = player_entity.position
                    dx = abs(new_pos.get("x", 0) - old_pos.get("x", 0))
                    dy = abs(new_pos.get("y", 0) - old_pos.get("y", 0))
                    
                    # Basic movement validation (assuming ~30ft speed = 6 squares Chebyshev)
                    if max(dx, dy) > 6:
                        # Cap movement or reject. For V1, we log a warning but allow the DM LLM to override for narrative reasons (e.g., teleporting, dashing).
                        print(f"[DM_ENGINE WARNING] Player moved {max(dx, dy)} squares, exceeding typical 30ft speed.")
                        
                    player_entity.position = new_pos

            # Handle scene transitions
            if "scene" in t_content:
                scene_update = t_content["scene"]
                if "type" in scene_update:
                    session.scene["type"] = scene_update["type"]
                if "name" in scene_update:
                    session.scene["name"] = scene_update["name"]
                if "description" in scene_update:
                    session.scene["description"] = scene_update["description"]

            # Handle entity updates (e.g. enemy takes damage, moves)
            if "entities" in t_content and isinstance(t_content["entities"], list):
                for e_update in t_content["entities"]:
                    e_id = e_update.get("id")
                    if not e_id:
                        continue
                    entity = next((e for e in session.entities if e.id == e_id), None)
                    if entity:
                        if "hp_current" in e_update:
                            entity.hp_current = e_update["hp_current"]
                        if "position" in e_update:
                            entity.position = e_update["position"]
                        if "conditions" in e_update:
                            entity.conditions = e_update["conditions"]
                
        elif t_type == "JOURNAL_APPEND" and isinstance(t_content, str):
            import datetime
            session.journal.append({
                "timestamp": datetime.datetime.now().isoformat(),
                "entry": t_content
            })
            
    # Save the mutated session
    save_session(session)
    
    return narrative, tags

import json
import os
import sys
from dataclasses import dataclass, asdict
from typing import List, Dict, Optional, Any

backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if backend_dir not in sys.path:
    sys.path.append(backend_dir)
from database import get_connection

@dataclass
class MapEntity:
    id: str
    name: str
    type: str            # "player" | "enemy" | "npc" | "object"
    position: dict       # { "x": int, "y": int }
    hp_current: int
    hp_max: int
    ac: int
    conditions: list     # ["Frightened", "Poisoned"]
    relationship: str    # "hostile" | "neutral" | "friendly"

@dataclass
class QuestObjective:
    text: str
    current: int
    max: int
    type: str            # "kill" | "collect" | "explore" | "deliver" | "talk"

@dataclass
class Quest:
    id: str
    name: str
    description: str
    status: str          # "active" | "completed" | "failed"
    objectives: List[QuestObjective]

@dataclass
class CombatState:
    active: bool
    round: int
    initiative_order: list  # [{ "name": str, "initiative": int }]
    current_turn_index: int

@dataclass
class Session:
    character_id: str
    scene: dict          # { "id": str, "name": str, "type": "dungeon" | "overworld" | "town" }
    entities: List[MapEntity]
    quests: List[Quest]
    journal: list        # [{ "timestamp": str, "entry": str }]
    combat_state: Optional[CombatState]
    conversation_history: list  # Raw LLM message history (compressed periodically)

    def to_dict(self) -> dict:
        return asdict(self)

    @classmethod
    def from_dict(cls, data: dict) -> 'Session':
        entities = [MapEntity(**e) for e in data.get("entities", [])]
        quests = []
        for q in data.get("quests", []):
            objectives = [QuestObjective(**o) for o in q.get("objectives", [])]
            q_copy = dict(q)
            q_copy["objectives"] = objectives
            quests.append(Quest(**q_copy))
            
        combat_data = data.get("combat_state")
        combat_state = CombatState(**combat_data) if combat_data else None

        return cls(
            character_id=data.get("character_id"),
            scene=data.get("scene", {"id": "scene_1", "name": "The Beginning", "type": "town"}),
            entities=entities,
            quests=quests,
            journal=data.get("journal", []),
            combat_state=combat_state,
            conversation_history=data.get("conversation_history", [])
        )

def load_session(character_id: str) -> Session:
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute("SELECT session_data FROM sessions WHERE character_id = %s", (character_id,))
    row = cursor.fetchone()
    conn.close()
    
    if row:
        data = json.loads(row[0])
        return Session.from_dict(data)
    else:
        # Default fresh session
        return Session(
            character_id=character_id,
            scene={"id": "tavern_1", "name": "The Rusty Boar", "type": "town", "description": "A dimly lit tavern with a smell of stale ale."},
            entities=[],
            quests=[],
            journal=[],
            combat_state=None,
            conversation_history=[]
        )

def save_session(session: Session):
    conn = get_connection()
    cursor = conn.cursor()
    session_data = json.dumps(session.to_dict())
    cursor.execute('''
        INSERT INTO sessions (character_id, session_data)
        VALUES (%s, %s)
        ON CONFLICT(character_id) DO UPDATE SET
            session_data=EXCLUDED.session_data
    ''', (session.character_id, session_data))
    conn.commit()
    conn.close()

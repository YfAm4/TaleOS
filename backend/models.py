from pydantic import BaseModel
from typing import Any, Dict, Optional

class UserLogin(BaseModel):
    username: str
    pin: str

class GameAction(BaseModel):
    action_type: str
    payload: Dict[str, Any]

class WebSocketMessage(BaseModel):
    message_type: str
    data: Dict[str, Any]

class CharacterCreate(BaseModel):
    username: str
    pin: str
    name: str
    character_class: str
    character_subclass: Optional[str] = None
    character_race: Optional[str] = None
    apfe_type: str

class CharacterResponse(BaseModel):
    id: int
    username: str
    character_name: str
    character_class: Optional[str] = None
    character_subclass: Optional[str] = None
    character_race: Optional[str] = None
    level: int
    hp: int
    apfe_type: Optional[str] = None

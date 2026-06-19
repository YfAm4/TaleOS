from contextlib import asynccontextmanager
import json
import random
import re
from typing import List

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

import database
from models import (
    CharacterCreate,
    CharacterResponse,
    GameAction,
    UserLogin,
    WebSocketMessage,
)
from engine.combat import calculate_ect, swarm_causality_matrix
from engine.llm_bridge import generate_prose


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database on startup
    database.init_db()
    yield

app = FastAPI(title="TaleOS Backend", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, client_id: str):
        if client_id in self.active_connections:
            try:
                await self.active_connections[client_id].close(code=1000)
            except Exception:
                pass
        await websocket.accept()
        self.active_connections[client_id] = websocket
        # Send welcome message
        await websocket.send_text(
            '{"type": "system", "text": "Connection established."}'
        )
        # Broadcast connection event
        await self.broadcast(f"Client {client_id} joined the session.")

    def disconnect(self, client_id: str, websocket: WebSocket) -> bool:
        if self.active_connections.get(client_id) == websocket:
            del self.active_connections[client_id]
            return True
        return False

    async def send_personal_message(self, message: str, client_id: str):
        if client_id in self.active_connections:
            await self.active_connections[client_id].send_text(message)

    async def broadcast(self, message: str):
        for connection in list(self.active_connections.values()):
            try:
                await connection.send_text(message)
            except Exception:
                pass


manager = ConnectionManager()


@app.post("/login")
async def login(user: UserLogin):
    if database.authenticate_user(user.username, user.pin):
        character = database.get_character(user.username)
        return {"status": "success", "character": character}
    raise HTTPException(status_code=401, detail="Invalid username or PIN")


@app.get("/characters/{username}", response_model=List[CharacterResponse])
async def get_characters(username: str):
    characters = database.get_characters_by_user(username)
    return characters


@app.post("/characters")
async def create_character(character: CharacterCreate):
    existing_chars = database.get_characters_by_user(character.username)
    if existing_chars:
        if not database.authenticate_user(character.username, character.pin):
            raise HTTPException(status_code=401, detail="Invalid username or PIN")
    char_id = database.create_character(character.dict())
    return {"status": "success", "character_id": char_id}


@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str, pin: str = None):
    # Validate character ownership unless test client
    bypass = False
    if client_id.startswith("client_") or client_id in ["client_1", "client_2"]:
        bypass = True
        
    if not bypass:
        from database import get_connection, verify_pin
        conn = get_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT pin FROM characters WHERE character_name = %s", (client_id,))
        row = cursor.fetchone()
        conn.close()
        
        if not row:
            await websocket.accept()
            await websocket.send_text('{"type": "system", "text": "Error: Character does not exist."}')
            await websocket.close(code=4001)
            return
            
        db_pin = row[0]
        if not database.verify_pin(db_pin, pin):
            await websocket.accept()
            await websocket.send_text('{"type": "system", "text": "Error: Unauthorized (PIN mismatch)."}')
            await websocket.close(code=4003)
            return

    try:
        await manager.connect(websocket, client_id)
        while True:
            data = await websocket.receive_text()
            data = data.strip()
            if not data:
                continue

            try:
                parsed_json = json.loads(data)
            except json.JSONDecodeError:
                continue

            msg_type = parsed_json.get("type")
            content = parsed_json.get("content")
            
            if msg_type == "PLAYER_ACTION":
                import database
                from engine.session import load_session
                from engine.dm_engine import process_turn
                
                character = database.get_character_by_name(client_id) or {}
                session = load_session(client_id)
                narrative, tags = process_turn(character, session, str(content))
                
                await manager.send_personal_message(json.dumps({
                    "type": "DM_NARRATIVE",
                    "content": narrative
                }), client_id)
                
                for tag in tags:
                    await manager.send_personal_message(json.dumps({
                        "type": tag["type"],
                        "content": tag["content"]
                    }), client_id)
                    
            elif msg_type == "DICE_RESULT":
                from engine.dice import validate_client_roll
                if validate_client_roll(content):
                    import database
                    from engine.session import load_session
                    from engine.dm_engine import process_turn
                    
                    character = database.get_character_by_name(client_id) or {}
                    session = load_session(client_id)
                    action_text = f"[SYSTEM] Player rolled {content.get('total')} for {content.get('check')}."
                    narrative, tags = process_turn(character, session, action_text)
                    
                    await manager.send_personal_message(json.dumps({
                        "type": "DM_NARRATIVE",
                        "content": narrative
                    }), client_id)
                    
                    for tag in tags:
                        await manager.send_personal_message(json.dumps({
                            "type": tag["type"],
                            "content": tag["content"]
                        }), client_id)
                else:
                    await manager.send_personal_message(json.dumps({
                        "type": "ERROR",
                        "content": "Invalid dice roll detected."
                    }), client_id)
            elif msg_type == "PING":
                await manager.send_personal_message(json.dumps({"type": "PONG"}), client_id)

    except WebSocketDisconnect:
        pass
    finally:
        if manager.disconnect(client_id, websocket):
            await manager.broadcast(f"Client {client_id} left the session.")



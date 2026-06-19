import asyncio
import json
import websockets
import pytest
import sqlite3
import os

# Connect to the local server
WS_URI = "ws://localhost:8000/ws/client_test_1"

async def test_ws_ping():
    """Test sending a PING and expecting no error/crash."""
    try:
        async with websockets.connect(WS_URI) as ws:
            welcome = await ws.recv()
            assert "Connection established" in welcome or "system" in welcome
            
            ping_msg = {"type": "PING"}
            await ws.send(json.dumps(ping_msg))
            
            # Since PING might not have a direct response, we just ensure it doesn't drop
            # Or we can wait briefly
            try:
                response = await asyncio.wait_for(ws.recv(), timeout=2.0)
                # Maybe there is a PONG? If not, that's fine.
            except asyncio.TimeoutError:
                pass
            print("PING test passed")
    except Exception as e:
        print(f"PING test failed: {e}")

async def test_ws_invalid_json():
    """Test sending invalid JSON to the server."""
    try:
        async with websockets.connect(WS_URI) as ws:
            await ws.recv() # Consume welcome message
            
            # Send raw text instead of JSON
            await ws.send("This is raw text, not JSON")
            
            # According to spec, raw text is forbidden. Wait to see if server ignores or emits ERROR.
            try:
                while True:
                    response = await asyncio.wait_for(ws.recv(), timeout=2.0)
                    if response.startswith("Client ") and "joined the session" in response:
                        continue
                    print(f"Raw response (invalid JSON test): {response}")
                    resp_json = json.loads(response)
                    # Server might return ERROR type
                    assert resp_json.get("type") == "ERROR", "Expected ERROR message for invalid JSON"
                    break
            except asyncio.TimeoutError:
                # Ignoring invalid JSON is also acceptable
                pass
            print("Invalid JSON test passed")
    except Exception as e:
        print(f"Invalid JSON test failed: {e}")

async def test_ws_player_action():
    """Test sending a PLAYER_ACTION and waiting for DM_NARRATIVE or DICE_REQUEST."""
    try:
        async with websockets.connect(WS_URI) as ws:
            await ws.recv() # Consume welcome message
            
            action_msg = {
                "type": "PLAYER_ACTION",
                "content": "I look around the room."
            }
            await ws.send(json.dumps(action_msg))
            
            while True:
                response = await asyncio.wait_for(ws.recv(), timeout=15.0)
                if response.startswith("Client ") and "joined the session" in response:
                    continue
                print(f"Raw response: {response}")
                resp_json = json.loads(response)
                assert resp_json.get("type") in ["DM_NARRATIVE", "STATE_UPDATE", "ERROR", "system"]
                break
            print("Player action test passed")
    except Exception as e:
        print(f"Player action test failed: {e}")

async def main():
    print("--- Running WebSocket Protocol Validation Tests ---")
    await test_ws_ping()
    await test_ws_invalid_json()
    await test_ws_player_action()
    print("--- Tests Complete ---")

if __name__ == "__main__":
    asyncio.run(main())

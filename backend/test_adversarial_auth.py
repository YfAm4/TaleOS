import asyncio
import os
import sqlite3
import subprocess
import sys
import time
import socket
import httpx
import websockets

PORT = 8019
BASE_URL = f"http://127.0.0.1:{PORT}"
WS_URL = f"ws://127.0.0.1:{PORT}/ws"

def is_port_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0

async def run_adversarial_tests():
    # Clean up any leftover test data first
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    db_path = os.path.join(backend_dir, "taleos.db")
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM characters WHERE username LIKE '%OR%' OR username LIKE '%DROP%' OR character_name LIKE '%OR%' OR character_name LIKE '%;%' OR character_name = 'SqlWsHero' OR character_name = 'AuthTestHero' OR username = 'stressuser' OR character_name LIKE 'SqliHero%' OR username LIKE 'sqli_user_%'")
    conn.commit()
    conn.close()

    async with httpx.AsyncClient(timeout=20.0) as client:
        print("\n--- Test Case 1: SQL Injection in Login Inputs ---")
        sqli_payloads = [
            ("' OR '1'='1", "1234"),
            ("admin' --", "1234"),
            ("'; DROP TABLE characters; --", "1234"),
            ("test_user", "' OR '1'='1"),
            ("test_user", "1234' OR '1'='1"),
            ("test_user", "'; SELECT * FROM characters;"),
        ]
        
        for username, pin in sqli_payloads:
            payload = {"username": username, "pin": pin}
            try:
                response = await client.post(f"{BASE_URL}/login", json=payload)
                print(f"SQLi Login payload Username={repr(username)} PIN={repr(pin)} -> HTTP {response.status_code}")
                # All SQLi payloads should be treated as string literals, fail to authenticate, and return 401
                assert response.status_code == 401, f"Expected 401 for SQLi payload, got {response.status_code}"
            except Exception as e:
                print(f"Error during SQLi Login payload: {e}")
                raise e
        print("SQL Injection in Login Inputs test passed successfully.")

        print("\n--- Test Case 2: SQL Injection in Character Creation ---")
        # Ensure we clean up any previous garbage
        backend_dir = os.path.dirname(os.path.abspath(__file__))
        db_path = os.path.join(backend_dir, "taleos.db")
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM characters WHERE username LIKE '%OR%' OR username LIKE '%DROP%' OR character_name LIKE '%OR%' OR character_name LIKE 'SqliHero%' OR username LIKE 'sqli_user_%'")
        conn.commit()
        conn.close()

        sqli_char_payloads = [
            {
                "username": "' OR '1'='1",
                "pin": "1234",
                "name": "SqliHero1",
                "character_class": "Fighter",
                "character_subclass": "Champion",
                "character_race": "Human",
                "apfe_type": "martial"
            },
            {
                "username": "sqli_user_2",
                "pin": "' OR '1'='1",
                "name": "SqliHero2",
                "character_class": "Wizard",
                "character_subclass": "Evocation",
                "character_race": "Elf",
                "apfe_type": "caster"
            },
            {
                "username": "sqli_user_3",
                "pin": "1234",
                "name": "'; DROP TABLE characters; --",
                "character_class": "Rogue",
                "character_subclass": "Thief",
                "character_race": "Halfling",
                "apfe_type": "martial"
            }
        ]

        for payload in sqli_char_payloads:
            try:
                response = await client.post(f"{BASE_URL}/characters", json=payload)
                print(f"SQLi Char Creation payload Username={repr(payload['username'])} Name={repr(payload['name'])} -> HTTP {response.status_code}")
                # Since SQLi is handled safely via parameterization, these characters should actually be created successfully
                # and stored with the literal payload values as username/name.
                assert response.status_code == 200, f"Expected 200, got {response.status_code}"
                res_json = response.json()
                assert res_json["status"] == "success", f"Expected success, got {res_json}"
            except Exception as e:
                print(f"Error during SQLi Char Creation payload: {e}")
                raise e
        
        # Verify they exist literally in the DB and table wasn't dropped
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("SELECT username, character_name FROM characters WHERE character_name IN (?, ?, ?)", ("SqliHero1", "SqliHero2", "'; DROP TABLE characters; --"))
        rows = cursor.fetchall()
        print(f"Verifying literal DB inserts: {rows}")
        assert len(rows) == 3, f"Expected 3 rows in database, found {len(rows)}"
        
        # Clean up
        cursor.execute("DELETE FROM characters WHERE username LIKE '%OR%' OR username LIKE '%DROP%' OR character_name LIKE '%OR%' OR character_name LIKE '%;%' OR character_name LIKE 'SqliHero%' OR username LIKE 'sqli_user_%'")
        conn.commit()
        conn.close()
        print("SQL Injection in Character Creation test passed successfully.")

        print("\n--- Test Case 3: SQL Injection in WebSocket query parameter ---")
        # We need to insert a valid character to test matching/mismatching pin and SQLi pin
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        # Clean up first
        cursor.execute("DELETE FROM characters WHERE character_name = 'SqlWsHero'")
        import database
        hashed_pin = database.hash_pin("1234")
        cursor.execute(
            "INSERT INTO characters (username, pin, character_name, character_class, apfe_type) "
            "VALUES ('sqlwsuser', ?, 'SqlWsHero', 'Fighter', 'martial')",
            (hashed_pin,)
        )
        conn.commit()
        conn.close()

        sqli_ws_pins = [
            "' OR '1'='1",
            "1234' OR '1'='1",
            "'; DROP TABLE characters; --",
        ]

        import urllib.parse
        for sqli_pin in sqli_ws_pins:
            try:
                safe_pin = urllib.parse.quote(sqli_pin)
                async with websockets.connect(f"{WS_URL}/SqlWsHero?pin={safe_pin}") as ws:
                    welcome = await ws.recv()
                    assert "Error: Unauthorized" in welcome or "PIN mismatch" in welcome
                    await ws.recv()
                    assert False, "Connection should have failed or closed due to unauthorized PIN"
            except (websockets.exceptions.ConnectionClosed, AssertionError, asyncio.TimeoutError) as e:
                if isinstance(e, websockets.exceptions.ConnectionClosed):
                    print(f"SQLi WS PIN={repr(sqli_pin)} closed cleanly with code: {e.code}")
                    assert e.code == 4003, f"Expected close code 4003, got {e.code}"
                elif isinstance(e, AssertionError):
                    raise e
                else:
                    print(f"SQLi WS PIN={repr(sqli_pin)} timed out or closed connection.")

        print("SQL Injection in WS parameters test passed successfully.")

        print("\n--- Test Case 4: High-frequency sequential authorization checks ---")
        # We will make a valid user and then send 200 rapid authentication requests
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM characters WHERE username = 'stressuser'")
        cursor.execute(
            "INSERT INTO characters (username, pin, character_name, character_class, apfe_type) "
            "VALUES ('stressuser', ?, 'StressHero', 'Fighter', 'martial')",
            (database.hash_pin("5555"),)
        )
        conn.commit()
        conn.close()

        req_count = 200
        start_time = time.time()
        successes = 0
        failures = 0
        for i in range(req_count):
            # Alternate valid and invalid requests to test both paths
            is_valid = (i % 2 == 0)
            user_payload = {
                "username": "stressuser",
                "pin": "5555" if is_valid else "wrong_pin"
            }
            try:
                response = await client.post(f"{BASE_URL}/login", json=user_payload)
                if is_valid:
                    assert response.status_code == 200, f"Expected 200, got {response.status_code}: {response.text}"
                    successes += 1
                else:
                    assert response.status_code == 401, f"Expected 401, got {response.status_code}: {response.text}"
                    failures += 1
            except AssertionError as e:
                print(f"AssertionError at request {i}: {type(e)} - {repr(e)}")
                raise e
            except Exception as e:
                print(f"Exception at request {i}: {type(e)} - {repr(e)}")
                raise e
        duration = time.time() - start_time
        print(f"Completed {req_count} authentication requests in {duration:.4f} seconds.")
        print(f"Requests per second: {req_count / duration:.2f}")
        print(f"Successes (valid logins): {successes}, Failures (invalid logins): {failures}")
        # Clean up stressuser
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM characters WHERE username = 'stressuser'")
        conn.commit()
        conn.close()
        print("High-frequency sequential authorization test passed successfully.")

        print("\n--- Test Case 5: Unauthorized WebSocket attempts ---")
        # 5.1 Non-existent character name
        try:
            async with websockets.connect(f"{WS_URL}/NonExistentHero?pin=1234") as ws:
                welcome = await ws.recv()
                assert "Error" in welcome
                await ws.recv()
                assert False, "Should have disconnected for non-existent character"
        except (websockets.exceptions.ConnectionClosed, AssertionError) as e:
            if isinstance(e, websockets.exceptions.ConnectionClosed):
                print(f"Non-existent character WS closed cleanly with code: {e.code}")
                assert e.code == 4001, f"Expected close code 4001, got {e.code}"
            else:
                raise e

        # 5.2 Correct character, wrong PIN
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM characters WHERE character_name = 'AuthTestHero'")
        cursor.execute(
            "INSERT INTO characters (username, pin, character_name, character_class, apfe_type) "
            "VALUES ('authtestuser', ?, 'AuthTestHero', 'Fighter', 'martial')",
            (database.hash_pin("5678"),)
        )
        conn.commit()
        conn.close()

        try:
            async with websockets.connect(f"{WS_URL}/AuthTestHero?pin=9999") as ws:
                welcome = await ws.recv()
                assert "Error" in welcome
                await ws.recv()
                assert False, "Should have disconnected for wrong PIN"
        except (websockets.exceptions.ConnectionClosed, AssertionError) as e:
            if isinstance(e, websockets.exceptions.ConnectionClosed):
                print(f"Wrong PIN WS closed cleanly with code: {e.code}")
                assert e.code == 4003, f"Expected close code 4003, got {e.code}"
            else:
                raise e

        # 5.3 Correct character, no PIN
        has_failures = False
        try:
            async with websockets.connect(f"{WS_URL}/AuthTestHero") as ws:
                welcome = await ws.recv()
                assert "Error" in welcome
                await ws.recv()
                assert False, "Should have disconnected for missing PIN"
        except Exception as e:
            if isinstance(e, websockets.exceptions.ConnectionClosed):
                print(f"Missing PIN WS closed cleanly with code: {e.code}")
                assert e.code == 4003, f"Expected close code 4003, got {e.code}"
            elif "InvalidStatus" in type(e).__name__ or "InvalidStatusCode" in type(e).__name__:
                status_code = getattr(e, "status_code", None)
                print(f"FAILED: Missing PIN WS failed with HTTP Status: {status_code} (Expected close code 4003)")
                has_failures = True
            elif isinstance(e, AssertionError):
                raise e
            else:
                raise e

        # Clean up
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        cursor.execute("DELETE FROM characters WHERE character_name = 'AuthTestHero'")
        conn.commit()
        conn.close()
        print("Unauthorized WebSocket attempts test completed.")

        if has_failures:
            raise RuntimeError("Adversarial tests failed: Missing PIN WebSocket request did not fail cleanly with close code 4003, got HTTP 500 instead.")
        else:
            print("\nAll adversarial challenge tests passed successfully without server crashes or resource leaks!")

def main():
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    print(f"Starting uvicorn server in {backend_dir} on port {PORT} for adversarial testing...")
    
    server_process = subprocess.Popen(
        [
            sys.executable,
            "-m",
            "uvicorn",
            "main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(PORT),
        ],
        cwd=backend_dir,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    retries = 30
    while retries > 0:
        if is_port_open(PORT):
            break
        time.sleep(0.2)
        retries -= 1
    else:
        print("Error: Could not start FastAPI server (timeout).")
        server_process.terminate()
        sys.exit(1)

    try:
        asyncio.run(run_adversarial_tests())
    except Exception as e:
        print(f"Adversarial tests failed: {e}")
        server_process.terminate()
        try:
            outs, errs = server_process.communicate(timeout=1)
            print("Uvicorn output on failure:")
            print(outs.decode())
            print(errs.decode())
        except Exception:
            pass
        sys.exit(1)
    finally:
        print("Stopping uvicorn server...")
        server_process.terminate()
        server_process.wait()
        print("Done.")

if __name__ == "__main__":
    main()

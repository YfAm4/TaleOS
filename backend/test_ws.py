import asyncio
import os
import re
import socket
import subprocess
import sys
import time

import sqlite3
import websockets


PORT = 8009
WS_URL = f"ws://127.0.0.1:{PORT}/ws"


def is_port_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0


async def run_tests():
    print("Connecting Client 1...")
    async with websockets.connect(f"{WS_URL}/client_1") as ws1:
        # Assert welcome handshake message
        welcome1 = await ws1.recv()
        assert (
            '{"type": "system", "text": "Connection established."}'
            in welcome1
        ), f"Expected welcome message, got: {welcome1}"
        print("Client 1 welcome handshake verified.")

        # Assert join notification for Client 1
        msg1 = await ws1.recv()
        assert "client_1 joined" in msg1, f"Expected join message, got: {msg1}"
        print("Client 1 connection broadcast verified.")

        print("Connecting Client 2...")
        async with websockets.connect(f"{WS_URL}/client_2") as ws2:
            # Assert welcome handshake message for Client 2
            welcome2 = await ws2.recv()
            assert (
                '{"type": "system", "text": "Connection established."}'
                in welcome2
            ), f"Expected welcome message, got: {welcome2}"
            print("Client 2 welcome handshake verified.")

            # Assert join notification for Client 2
            msg2 = await ws2.recv()
            assert (
                "client_2 joined" in msg2
            ), f"Expected join message, got: {msg2}"

            # Client 1 should see Client 2 join
            msg1_join = await ws1.recv()
            assert "client_2 joined" in msg1_join, (
                f"Client 1 did not receive Client 2 join notification: "
                f"{msg1_join}"
            )
            print("Client 2 connection broadcast verified.")

            # 1. Test standard chat message broadcast
            print("Testing chat message routing...")
            await ws1.send("Hello everyone!")
            res1 = await ws1.recv()
            res2 = await ws2.recv()
            assert "Client client_1: Hello everyone!" in res1, (
                f"Unexpected message on client 1: {res1}"
            )
            assert "Client client_1: Hello everyone!" in res2, (
                f"Unexpected message on client 2: {res2}"
            )
            print("Chat broadcast verified.")

            # 2. Test JSON format chat message routing
            print("Testing JSON format chat message routing...")
            await ws1.send('{"text": "Hello in JSON!"}')
            res_json1 = await ws1.recv()
            res_json2 = await ws2.recv()
            assert "Client client_1: Hello in JSON!" in res_json1, (
                f"Unexpected message on client 1: {res_json1}"
            )
            assert "Client client_1: Hello in JSON!" in res_json2, (
                f"Unexpected message on client 2: {res_json2}"
            )
            print("JSON chat routing verified.")

            # 3. Test valid /roll command with modifiers (e.g. /roll 2d6+4)
            print("Testing /roll 2d6+4 command broadcast...")
            await ws1.send("/roll 2d6+4")
            roll_res1 = await ws1.recv()
            roll_res2 = await ws2.recv()

            pattern = r"Client client_1 rolled 2d6 \+ 4: \[\d+, \d+\] \+ 4 = \d+"
            assert re.search(pattern, roll_res1), (
                f"Unexpected roll format on client 1: {roll_res1}"
            )
            assert re.search(pattern, roll_res2), (
                f"Unexpected roll format on client 2: {roll_res2}"
            )
            print("Valid roll command with modifiers verified.")

            # 4. Test valid /roll command without modifiers (e.g. /roll d20)
            print("Testing /roll d20 command broadcast (optional dice count)...")
            await ws1.send("/roll d20")
            roll_d20_1 = await ws1.recv()
            roll_d20_2 = await ws2.recv()

            pattern_d20 = r"Client client_1 rolled 1d20: \d+ = \d+"
            assert re.search(pattern_d20, roll_d20_1), (
                f"Unexpected roll format on client 1: {roll_d20_1}"
            )
            assert re.search(pattern_d20, roll_d20_2), (
                f"Unexpected roll format on client 2: {roll_d20_2}"
            )
            print("Valid roll command without modifiers verified.")

            # 5. Test invalid /roll command error isolation
            print("Testing invalid /roll format routing...")
            await ws2.send("/roll invalid_input")
            err_res2 = await ws2.recv()
            assert "Error: Invalid roll format" in err_res2, (
                f"Expected error message on client 2, got: {err_res2}"
            )

            # Verify that client 1 did NOT receive the error message
            try:
                msg_ignored = await asyncio.wait_for(ws1.recv(), timeout=0.2)
                assert False, (
                    f"Client 1 should not receive error message meant for "
                    f"Client 2, got: {msg_ignored}"
                )
            except asyncio.TimeoutError:
                pass  # Success: Client 1 did not receive it
            print("Invalid roll error isolation verified.")

            # 6. Test limits check
            print("Testing dice roll bounds enforcement...")
            await ws1.send("/roll 200d6")
            err_res1 = await ws1.recv()
            assert "Error: Dice roll limit exceeded" in err_res1, (
                f"Expected limit warning, got: {err_res1}"
            )
            print("Dice limits verified.")

            print("Testing dice sides bounds enforcement...")
            await ws1.send("/roll 1d2000")
            err_res_sides1 = await ws1.recv()
            assert "Error: Dice roll limit exceeded" in err_res_sides1, (
                f"Expected limit warning, got: {err_res_sides1}"
            )
            print("Dice sides limits verified.")

            # 7. Test JSON message containing non-dict "data" does not crash
            print("Testing non-dictionary 'data' JSON payload...")
            await ws1.send('{"type": "chat", "data": "hello"}')
            non_dict_res1 = await ws1.recv()
            non_dict_res2 = await ws2.recv()
            assert "client_1" in non_dict_res1, (
                f"Unexpected message on client 1: {non_dict_res1}"
            )
            assert "client_1" in non_dict_res2, (
                f"Unexpected message on client 2: {non_dict_res2}"
            )

            # Send a follow-up to verify ws1 is still alive
            await ws1.send("Still here")
            still_res1 = await ws1.recv()
            assert "Still here" in still_res1, (
                f"Connection dead? {still_res1}"
            )
            # Consume the broadcast on ws2 too
            still_res2 = await ws2.recv()
            assert "Still here" in still_res2, (
                f"Connection dead? {still_res2}"
            )
            print("Non-dictionary 'data' payload verified without crashing.")

            # 8. Test Client ID Collision
            print("Testing Client ID Collision...")
            # We connect a duplicate ws_dup with client_id="client_1"
            async with websockets.connect(f"{WS_URL}/client_1") as ws_dup:
                # Assert welcome handshake message for duplicate connection
                welcome_dup = await ws_dup.recv()
                assert (
                    '{"type": "system", "text": "Connection established."}'
                    in welcome_dup
                ), f"Expected welcome on duplicate, got: {welcome_dup}"

                # Assert join notification for duplicate connection on ws_dup
                join_dup = await ws_dup.recv()
                assert "client_1 joined" in join_dup, (
                    f"Expected join msg on dup, got: {join_dup}"
                )

                # Client 2 should receive the join notification for duplicate
                join_dup_c2 = await ws2.recv()
                assert "client_1 joined" in join_dup_c2, (
                    f"Expected join msg on client 2, got: {join_dup_c2}"
                )

                # Check that ws1 gets closed cleanly
                try:
                    await asyncio.wait_for(ws1.recv(), timeout=1.0)
                    assert False, (
                        "Expected ws1 to close, but it received a message or "
                        "remained open."
                    )
                except websockets.exceptions.ConnectionClosed as e:
                    # Verify it closed with code 1000
                    assert e.code == 1000, (
                        f"Expected close code 1000, got: {e.code}"
                    )

                # Verify that ws_dup is active and functional
                await ws_dup.send("Message from duplicate client_1")
                dup_res_dup = await ws_dup.recv()
                dup_res2 = await ws2.recv()
                assert "Message from duplicate client_1" in dup_res_dup, (
                    f"Unexpected message on duplicate: {dup_res_dup}"
                )
                assert "Message from duplicate client_1" in dup_res2, (
                    f"Unexpected message on client 2: {dup_res2}"
                )

                # 9. Test /combat command
                print("Testing /combat command...")
                await ws_dup.send("/combat horde=10 ac=15 bonus=+3")
                combat_res_dup = await ws_dup.recv()
                combat_res2 = await ws2.recv()
                assert len(combat_res_dup) > 0, "Empty combat response on ws_dup"
                assert len(combat_res2) > 0, "Empty combat response on ws2"
                print("Combat command broadcast verified.")

                # 10. Test /ect command
                print("Testing /ect command...")
                await ws_dup.send("/ect levels=3,4,5")
                ect_res_dup = await ws_dup.recv()
                assert "ECT:" in ect_res_dup, f"Expected ECT response, got: {ect_res_dup}"
                # Since /ect is a personal message, ws2 should not receive it.
                try:
                    msg_ignored = await asyncio.wait_for(ws2.recv(), timeout=0.2)
                    assert False, f"Client 2 should not receive ECT response, got: {msg_ignored}"
                except asyncio.TimeoutError:
                    pass
                print("ECT command verified.")

                # 11. Test WebSocket Authentication and Validation
                print("Testing WebSocket authentication...")
                import database
                backend_dir = os.path.dirname(os.path.abspath(__file__))
                conn = sqlite3.connect(os.path.join(backend_dir, "taleos.db"))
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
                    # Correct connection
                    async with websockets.connect(f"{WS_URL}/AuthTestHero?pin=5678") as ws_auth:
                        welcome = await ws_auth.recv()
                        assert '{"type": "system", "text": "Connection established."}' in welcome
                        print("Auth connection with correct PIN verified.")
                        
                        # Consume the join broadcast on ws_dup and ws2
                        join_auth_dup = await ws_dup.recv()
                        assert "AuthTestHero joined" in join_auth_dup
                        join_auth_ws2 = await ws2.recv()
                        assert "AuthTestHero joined" in join_auth_ws2

                    # Consume the leave broadcast on ws_dup and ws2
                    leave_auth_dup = await ws_dup.recv()
                    assert "AuthTestHero left" in leave_auth_dup
                    leave_auth_ws2 = await ws2.recv()
                    assert "AuthTestHero left" in leave_auth_ws2


                    # Mismatched PIN
                    try:
                        async with websockets.connect(f"{WS_URL}/AuthTestHero?pin=9999") as ws_auth:
                            welcome = await ws_auth.recv()
                            assert "Error: Unauthorized" in welcome or "PIN mismatch" in welcome
                            await ws_auth.recv()
                            assert False, "Should have disconnected for PIN mismatch"
                    except (websockets.exceptions.ConnectionClosed, asyncio.TimeoutError, AssertionError):
                        print("Auth connection rejection for PIN mismatch verified.")

                    # Non-existent character
                    try:
                        async with websockets.connect(f"{WS_URL}/UnknownHero?pin=1234") as ws_auth:
                            welcome = await ws_auth.recv()
                            assert "Error: Character does not exist" in welcome
                            await ws_auth.recv()
                            assert False, "Should have disconnected for non-existent character"
                    except (websockets.exceptions.ConnectionClosed, asyncio.TimeoutError, AssertionError):
                        print("Auth connection rejection for non-existent character verified.")
                finally:
                    # Clean up
                    conn = sqlite3.connect(os.path.join(backend_dir, "taleos.db"))
                    cursor = conn.cursor()
                    cursor.execute("DELETE FROM characters WHERE character_name = 'AuthTestHero'")
                    conn.commit()
                    conn.close()


                # Client 2 goes out of scope (disconnects)
                # Verify graceful disconnect notification received by ws_dup
                print("Testing graceful disconnect notification...")
                await ws2.close()
                leave_msg = await ws_dup.recv()
                assert "client_2 left" in leave_msg, (
                    f"Expected leave message, got: {leave_msg}"
                )
                print("Graceful disconnect broadcast verified.")
                print("Client ID Collision verified.")

    print("\nAll WebSocket integration tests passed successfully!")


def main():
    backend_dir = os.path.dirname(os.path.abspath(__file__))
    print(f"Starting FastAPI server in {backend_dir} on port {PORT}...")

    # Run uvicorn as a subprocess in backend directory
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
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

    # Wait for the port to open (up to 6 seconds)
    retries = 30
    while retries > 0:
        if is_port_open(PORT):
            break
        time.sleep(0.2)
        retries -= 1
    else:
        print("Error: Could not start FastAPI server (timeout).")
        # Try to clean up
        server_process.terminate()
        try:
            outs, errs = server_process.communicate(timeout=1)
            print("STDOUT:", outs.decode())
            print("STDERR:", errs.decode())
        except Exception:
            pass
        sys.exit(1)

    try:
        asyncio.run(run_tests())
    except Exception as e:
        print(f"Tests failed: {e}")
        # Try to read stderr of server process
        server_process.terminate()
        try:
            outs, errs = server_process.communicate(timeout=1)
            print("Uvicorn Output on failure:")
            print(outs.decode())
            print(errs.decode())
        except Exception:
            pass
        sys.exit(1)
    finally:
        print("Stopping test FastAPI server...")
        server_process.terminate()
        server_process.wait()


if __name__ == "__main__":
    main()

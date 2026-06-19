import sys
import traceback

# Add backend to path so we can import run_tests
sys.path.append(r"C:\Users\yorty\.gemini\antigravity\scratch\taleos\backend")

import test_ws

# We can override main() or copy its setup but capture full traceback
import asyncio
import os
import subprocess
import time
import socket

PORT = 8002

def is_port_open(port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        return s.connect_ex(("127.0.0.1", port)) == 0

def main():
    backend_dir = r"C:\Users\yorty\.gemini\antigravity\scratch\taleos\backend"
    print(f"[DEBUG] Starting FastAPI server in {backend_dir} on port {PORT}...")

    # Run uvicorn as a subprocess in backend directory using virtualenv python
    venv_python = os.path.join(backend_dir, "venv", "Scripts", "python.exe")
    server_process = subprocess.Popen(
        [
            venv_python,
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
        print("[DEBUG] Error: Could not start FastAPI server (timeout).")
        server_process.terminate()
        sys.exit(1)

    try:
        asyncio.run(test_ws.run_tests())
        print("[DEBUG] Success!")
    except Exception as e:
        print("[DEBUG] Tests failed with exception:")
        traceback.print_exc()
        server_process.terminate()
        try:
            outs, errs = server_process.communicate(timeout=1)
            print("[DEBUG] Uvicorn Output on failure:")
            print(outs.decode())
            print(errs.decode())
        except Exception:
            pass
        sys.exit(1)
    finally:
        print("[DEBUG] Stopping test FastAPI server...")
        server_process.terminate()
        server_process.wait()

if __name__ == "__main__":
    main()

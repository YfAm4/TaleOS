import subprocess
import re
import os
import sys
import time
import socket

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.join(PROJECT_ROOT, "backend")
FRONTEND_DIR = os.path.join(PROJECT_ROOT, "frontend")

def kill_process_on_port(port):
    print(f"[*] Identifying and killing active processes on port {port}...")
    try:
        # Run netstat -ano
        output = subprocess.check_output("netstat -ano", shell=True).decode('utf-8', errors='ignore')
        pids = set()
        for line in output.splitlines():
            line = line.strip()
            if not line:
                continue
            # Match listening connection on the specific port
            if f":{port}" in line and "LISTENING" in line:
                parts = line.split()
                if len(parts) >= 5:
                    pid = parts[-1]
                    pids.add(pid)
        
        for pid in pids:
            if pid != "0":
                print(f"[*] Found PID {pid} on port {port}. Terminating...")
                subprocess.run(f"taskkill /F /T /PID {pid}", shell=True)
    except Exception as e:
        print(f"Error checking/killing port {port}: {e}")

def wait_for_port(port, timeout=20):
    print(f"[*] Waiting for port {port} to become active...")
    start_time = time.time()
    while time.time() - start_time < timeout:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=1):
                print(f"[+] Port {port} is active and responding!")
                return True
        except (socket.timeout, ConnectionRefusedError):
            time.sleep(0.5)
    print(f"[-] Timed out waiting for port {port}!")
    return False

def run_tests():
    all_passed = True
    
    # 1. Run Pytest
    print("\n" + "="*50)
    print(" Running Backend Pytest ")
    print("="*50)
    pytest_cmd = [
        os.path.join(BACKEND_DIR, "venv", "Scripts", "pytest"),
        "-v",
        "tests"
    ]
    res_pytest = subprocess.run(pytest_cmd, cwd=BACKEND_DIR)
    if res_pytest.returncode != 0:
        print("[-] Backend pytest failed!")
        all_passed = False
    else:
        print("[+] Backend pytest passed!")

    # 2. Run Vitest
    print("\n" + "="*50)
    print(" Running Frontend Vitest ")
    print("="*50)
    vitest_cmd = "npx vitest run -c src/tests/vitest.config.js"
    res_vitest = subprocess.run(vitest_cmd, shell=True, cwd=FRONTEND_DIR)
    if res_vitest.returncode != 0:
        print("[-] Frontend Vitest failed!")
        all_passed = False
    else:
        print("[+] Frontend Vitest passed!")

    # 3. Run Playwright
    print("\n" + "="*50)
    print(" Running Playwright E2E Tests ")
    print("="*50)
    playwright_cmd = "npx playwright test -c e2e/playwright.config.js"
    res_playwright = subprocess.run(playwright_cmd, shell=True, cwd=FRONTEND_DIR)
    if res_playwright.returncode != 0:
        print("[-] Playwright E2E tests failed!")
        all_passed = False
    else:
        print("[+] Playwright E2E tests passed!")
        
    return all_passed

def main():
    print("[*] Starting E2E test runner...")
    
    # Clean up port 8000 and 5173
    kill_process_on_port(8000)
    kill_process_on_port(5173)
    
    backend_proc = None
    frontend_proc = None
    
    try:
        # Launch backend (Uvicorn)
        print("[*] Launching backend server...")
        backend_python = os.path.join(BACKEND_DIR, "venv", "Scripts", "python.exe")
        backend_proc = subprocess.Popen(
            [backend_python, "-m", "uvicorn", "main:app", "--port", "8000"],
            cwd=BACKEND_DIR,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL
        )
        
        # Launch frontend (Vite)
        print("[*] Launching frontend server...")
        frontend_proc = subprocess.Popen(
            "npx vite --host 127.0.0.1 --port 5173",
            shell=True,
            cwd=FRONTEND_DIR,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL
        )
        
        # Wait for servers to be ready
        backend_ready = wait_for_port(8000)
        frontend_ready = wait_for_port(5173)
        
        if not (backend_ready and frontend_ready):
            print("[-] Server startup failed. Aborting tests.")
            sys.exit(1)
            
        # Run tests
        success = run_tests()
        
    finally:
        print("\n[*] Cleaning up background processes...")
        # Terminate processes
        if backend_proc:
            try:
                backend_proc.terminate()
                backend_proc.wait(timeout=2)
            except Exception:
                pass
        if frontend_proc:
            try:
                frontend_proc.terminate()
                frontend_proc.wait(timeout=2)
            except Exception:
                pass
                
        # Force kill any lingering processes on ports
        kill_process_on_port(8000)
        kill_process_on_port(5173)
        
    if success:
        print("\n[+] All test suites completed successfully!")
        sys.exit(0)
    else:
        print("\n[-] Some test suites failed.")
        sys.exit(1)

if __name__ == "__main__":
    main()

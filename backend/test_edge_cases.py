from fastapi.testclient import TestClient
from main import app
import string
import random

client = TestClient(app)

def run_tests():
    print("--- Proactive Edge Case Tests ---")
    
    # Test 1: Empty username
    resp = client.post("/characters", json={"username": "", "pin": "1234", "name": "EmptyUser", "character_class": "Fighter", "apfe_type": "The Challenger"})
    print("Empty username status:", resp.status_code) # expecting 200 or 4xx if validated
    
    # Test 2: Very long username
    long_user = "a" * 1024
    resp = client.post("/characters", json={"username": long_user, "pin": "1234", "name": "LongUser", "character_class": "Fighter", "apfe_type": "The Challenger"})
    print("Long username status:", resp.status_code)
    
    # Test 3: Very long PIN (Checking for DoS via hashing)
    long_pin = "1" * 100000
    resp = client.post("/characters", json={"username": "dos_user", "pin": long_pin, "name": "DosUser", "character_class": "Fighter", "apfe_type": "The Challenger"})
    print("Long PIN status:", resp.status_code)
    
    # Test 4: Missing fields in login
    resp = client.post("/login", json={"username": "dos_user"})
    print("Missing PIN in login:", resp.status_code) # expecting 422
    
    # Test 5: Try to get characters for non-existent user
    resp = client.get("/characters/non_existent_user_999")
    print("Get characters for non-existent user:", resp.status_code, resp.json()) # expecting 200 with []
    
    # Test 6: Verify duplicate character creation handling
    resp = client.post("/characters", json={"username": "dup_user", "pin": "1234", "name": "DupChar1", "character_class": "Fighter", "apfe_type": "The Challenger"})
    print("First char creation:", resp.status_code)
    resp = client.post("/characters", json={"username": "dup_user", "pin": "1234", "name": "DupChar1", "character_class": "Fighter", "apfe_type": "The Challenger"})
    print("Duplicate char creation:", resp.status_code)

if __name__ == "__main__":
    run_tests()

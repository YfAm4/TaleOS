import os
import sys
from unittest.mock import MagicMock

# Ensure backend directory is in the import path
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

# Override database DB_PATH before importing other application code
import database
test_db_path = os.path.join(database.DB_DIR, "test_taleos.db")
database.DB_PATH = test_db_path

# Mock google-genai Client before other imports can use it
import google.genai

class MockClient:
    def __init__(self, *args, **kwargs):
        self.models = MagicMock()
        mock_response = MagicMock()
        mock_response.text = "Mocked LLM Response for TaleOS E2E test"
        self.models.generate_content.return_value = mock_response

google.genai.Client = MockClient

import pytest

@pytest.fixture(scope="session", autouse=True)
def clean_test_db():
    # Remove database if it exists from previous run
    if os.path.exists(test_db_path):
        try:
            os.remove(test_db_path)
        except Exception:
            pass
    
    # Initialize the test database
    database.init_db()
    
    yield
    
    # Cleanup test database at the end of session
    if os.path.exists(test_db_path):
        try:
            os.remove(test_db_path)
        except Exception:
            pass

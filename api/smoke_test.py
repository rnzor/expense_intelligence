import os
# Set env before importing app so main.py uses it
os.environ["DATABASE_URL"] = "sqlite:///./test.db"
os.environ["STORAGE_DIR"] = "./test_uploads"

import uvicorn
from main import app
from sqlmodel import SQLModel, create_engine

# Use SQLite for a smoke test
TEST_DB_URL = os.environ["DATABASE_URL"]
engine = create_engine(TEST_DB_URL)

if __name__ == "__main__":
    # Ensure tables are created
    SQLModel.metadata.create_all(engine)
    # Monkeypatch the engine in main.py if possible, or just set env
    os.environ["DATABASE_URL"] = TEST_DB_URL
    uvicorn.run(app, host="127.0.0.1", port=8000)

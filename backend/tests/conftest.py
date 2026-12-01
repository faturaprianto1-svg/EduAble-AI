import os
import tempfile
from pathlib import Path

import pytest

root = tempfile.TemporaryDirectory()
os.environ.update(
    STORAGE_DIR=root.name,
    DATABASE_URL="sqlite:///" + root.name + "/test.sqlite",
    JWT_SECRET="test-only-secret-with-at-least-thirty-two-bytes",
    TTS_PROVIDER="mock",
    LLM_API_KEY="",
    STT_PROVIDER="mock",
    VISION_PROVIDER="mock",
)
from app.db.models import engine, meta
from app.db.seed import PASSWORD, seed
from app.main import app
from fastapi.testclient import TestClient


@pytest.fixture
def client():
    meta.drop_all(engine)
    meta.create_all(engine)
    seed()
    return TestClient(app)


def auth(client, account):
    r = client.post(
        "/api/v1/auth/login",
        json={"email": account + "@eduable.local", "password": PASSWORD},
    )
    assert r.status_code == 200, r.text
    return {"Authorization": "Bearer " + r.json()["token"]}

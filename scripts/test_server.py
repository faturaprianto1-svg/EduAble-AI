"""One disposable seeded FastAPI instance per Playwright suite."""

import os
import sys
import tempfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
with tempfile.TemporaryDirectory() as tmp:
    os.environ.update(
        STORAGE_DIR=tmp,
        DATABASE_URL="sqlite:///" + tmp + "/e2e.sqlite",
        DEMO_MODE="1",
        TTS_PROVIDER="mock",
        LLM_API_KEY="",
    )
    os.environ.setdefault("FRONTEND_DIST", str(root / "frontend/dist"))
    import uvicorn
    from app.db.models import engine, meta
    from app.db.seed import seed

    meta.create_all(engine)
    seed()
    uvicorn.run("app.main:app", host="127.0.0.1", port=8194, log_level="warning")

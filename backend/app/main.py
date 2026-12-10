import hashlib
import os
import re

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy.exc import IntegrityError
from starlette.concurrency import run_in_threadpool

from app.api.v1.common import routes
from app.api.v1.router import execute
from app.core.security import (
    Problem,
    class_ids,
    identity,
    limit,
    require,
    student_access,
)
from app.db.models import audio_grants, engine, first, materials, rows, storage

app = FastAPI(
    title="EduAble AI",
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)


@app.exception_handler(Problem)
async def handled(_, exc):
    return JSONResponse({"detail": exc.message}, status_code=exc.status)


@app.exception_handler(IntegrityError)
async def conflict(_, exc):
    return JSONResponse(
        {"detail": "Data berubah. Muat ulang sebelum menyimpan."}, status_code=409
    )


@app.middleware("http")
async def headers(request, call_next):
    if int(request.headers.get("content-length", "0") or 0) > 15_000_000:
        return JSONResponse({"detail": "Berkas terlalu besar."}, 413)
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers.setdefault("Cache-Control", "no-store")
    return response


def bearer(r):
    return r.headers.get("Authorization", "").removeprefix("Bearer ")


def endpoint(entry):
    async def handler(request: Request):
        try:
            body = (
                dict(request.query_params)
                if request.method == "GET"
                else (await request.json() if await request.body() else {})
            )
        except ValueError:
            raise Problem(422, "JSON tidak valid.")
        require(isinstance(body, dict), "JSON objek diperlukan.", 422)

        def call():
            if entry[1] in ("/auth/login", "/auth/register"):
                with engine.begin() as conn:
                    limit(
                        conn,
                        "login-"
                        + hashlib.sha256(
                            (
                                request.client.host if request.client else "local"
                            ).encode()
                        ).hexdigest(),
                        40,
                    )
            with engine.begin() as conn:
                return execute(conn, entry, bearer(request), body, request.path_params)

        return await run_in_threadpool(call)

    return handler


for entry in routes:
    path = re.sub(r"\{(\w+)\}", r"{\1:int}", entry[1])
    app.add_api_route(
        "/api/v1" + path, endpoint(entry), methods=[entry[0]], name=entry[3].__name__
    )


@app.get("/api/v1/tts/audio/{key}.wav")
def audio(key: str, request: Request):
    require(re.fullmatch(r"[0-9a-f]{64}", key), "Audio tidak ditemukan.", 404)
    with engine.begin() as c:
        u = identity(c, bearer(request))
        if u["role"] == "student":
            student_access(c, u, u["id"])
        require(
            first(
                c,
                audio_grants,
                audio_grants.c.user_id == u["id"],
                audio_grants.c.cache_key == key,
            ),
            "Audio tidak ditemukan.",
            404,
        )
    return FileResponse(
        storage / "tts_cache" / (key + ".wav"),
        media_type="audio/wav",
        headers={
            "Cache-Control": "private, max-age=86400",
            "Accept-Ranges": "bytes",
            "Vary": "Authorization",
        },
    )


@app.get("/api/v1/media/{filename}")
def media(filename: str, request: Request):
    with engine.begin() as c:
        u = identity(c, bearer(request))
        if u["role"] == "student":
            student_access(c, u, u["id"])
        require(u["role"] in ("student", "teacher", "gpk"))
        allowed = any(
            "/api/v1/media/" + filename in m["media_urls"].values()
            and (u["role"] != "student" or m["status"] == "approved")
            for m in rows(c, materials, materials.c.class_id.in_(class_ids(c, u)))
        )
        require(allowed, "Media tidak ditemukan.", 404)
    return FileResponse(storage / "uploads" / filename)


@app.get("/api/health")
def health():
    return {"status": "ok", "demo": os.getenv("DEMO_MODE", "0") == "1"}


static = os.getenv("FRONTEND_DIST")
if static:
    app.mount("/", StaticFiles(directory=static, html=True), name="frontend")

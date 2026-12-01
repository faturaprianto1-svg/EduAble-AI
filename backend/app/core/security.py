import hashlib
import hmac
import os
import secrets
import time
from functools import lru_cache

import jwt
from sqlalchemy import delete

from app.db.models import (
    assignments,
    classes,
    consents,
    engine,
    first,
    quotas,
    rows,
    storage,
    users,
)


class Problem(Exception):
    def __init__(self, status, message):
        self.status = status
        self.message = message
        super().__init__(message)


def require(condition, message="Akses tidak diizinkan.", status=403):
    if not condition:
        raise Problem(status, message)


def hashed(password, salt=None):
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), salt.encode(), 310000
    ).hex()
    return salt + "$" + digest


@lru_cache
def signing_key():
    key = os.getenv("JWT_SECRET")
    if key:
        require(len(key) >= 32, "JWT_SECRET minimal 32 karakter.", 500)
        return key
    path = storage / ".signing-key"
    try:
        with open(
            os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), "w"
        ) as file:
            file.write(secrets.token_urlsafe(48))
    except FileExistsError:
        pass
    return path.read_text()


def token(uid):
    return jwt.encode(
        {"sub": str(uid), "exp": int(time.time()) + 3600 * 4, "aud": "eduable"},
        signing_key(),
        algorithm="HS256",
    )


def identity(c, bearer):
    try:
        uid = int(
            jwt.decode(bearer, signing_key(), algorithms=["HS256"], audience="eduable")[
                "sub"
            ]
        )
    except (ValueError, jwt.InvalidTokenError):
        raise Problem(401, "Silakan masuk kembali.")
    user = first(c, users, users.c.id == uid)
    require(user, "Akun tidak ditemukan.", 401)
    return user


def public(u):
    data = {
        k: u[k] for k in ("id", "role", "class_id", "school_id", "full_name", "email")
    }
    data["username"] = u["email"].split("@")[0] if "@" in u["email"] else u["email"]
    return data


def staff(u):
    require(u["role"] in ("gpk", "teacher"))


def class_ids(c, u):
    if u["role"] in ("gpk", "teacher"):
        return [
            r["class_id"]
            for r in rows(c, assignments, assignments.c.teacher_id == u["id"])
        ]
    if u["role"] == "admin":
        return [
            r["id"] for r in rows(c, classes, classes.c.school_id == u["school_id"])
        ]
    return [u["class_id"]] if u["class_id"] else []


def student_access(c, u, sid, active=True):
    s = first(
        c,
        users,
        users.c.id == sid,
        users.c.school_id == u["school_id"],
        users.c.role == "student",
    )
    require(s, "Siswa tidak ditemukan.", 404)
    links = rows(c, consents, consents.c.student_id == sid)
    if u["role"] == "parent":
        require(any(r["parent_id"] == u["id"] for r in links))
    elif u["role"] == "student":
        require(u["id"] == sid)
    else:
        require(s["class_id"] in class_ids(c, u))
    if active:
        require(
            any(r["consent_status"] for r in links), "Persetujuan orang tua diperlukan."
        )
    return s


def limit(c, bucket, maximum):
    from sqlalchemy.dialects.postgresql import insert as pg_insert
    from sqlalchemy.dialects.sqlite import insert as sqlite_insert

    minute = int(time.time() // 60)
    c.execute(delete(quotas).where(quotas.c.minute < minute - 1))
    insert = sqlite_insert if engine.dialect.name == "sqlite" else pg_insert
    stmt = (
        insert(quotas)
        .values(bucket=bucket, minute=minute, count=1)
        .on_conflict_do_update(
            index_elements=["bucket", "minute"], set_={"count": quotas.c.count + 1}
        )
    )
    c.execute(stmt)
    require(
        first(c, quotas, quotas.c.bucket == bucket, quotas.c.minute == minute)["count"]
        <= maximum,
        "Kuota menit ini tercapai. Coba lagi sebentar.",
        429,
    )

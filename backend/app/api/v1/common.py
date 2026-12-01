import base64
import binascii
import hashlib
import math
import os
import re
from pathlib import Path

from app.core.security import Problem, class_ids, require, staff
from app.db.content import MODULES
from app.db.models import (
    adaptations,
    consents,
    first,
    materials,
    profiles,
    progress,
    rows,
    storage,
    users,
)
from app.services.llm.provider import complete, draft, grounded_answer

routes = []


def route(method, pattern, roles=()):
    def register(fn):
        routes.append((method, pattern, roles, fn))
        return fn

    return register


def string(b, key, maximum=5000, optional=False):
    value = b.get(key, "")
    require(
        isinstance(value, str)
        and len(value) <= maximum
        and (optional or value.strip()),
        "Periksa isian " + key + ".",
        422,
    )
    return value.strip()


def number(value, lo, hi):
    require(
        type(value) in (int, float) and math.isfinite(value) and lo <= value <= hi,
        "Angka di luar rentang.",
        422,
    )
    return value


def boolean(value):
    require(type(value) is bool, "Pilihan tidak valid.", 422)
    return value


def owned_material(c, u, mid, edit=False):
    if edit:
        staff(u)
    m = first(
        c, materials, materials.c.id == mid, materials.c.class_id.in_(class_ids(c, u))
    )
    require(
        m and (u["role"] in ("teacher", "gpk") or m["status"] == "approved"),
        "Materi tidak tersedia.",
        404,
    )
    return m


def exercise_set(m, p):
    if p and p["approved_level"] == "foundation":
        return (
            [m["foundation_question"]]
            if m["foundation_question"]
            else m["questions"][:1]
        ), True
    return m["questions"], False


def lesson(c, u, m):
    teacher = u["role"] in ("teacher", "gpk")
    out = dict(m)
    a = rows(c, adaptations, adaptations.c.material_id == m["id"])
    if teacher:
        out["adaptations"] = a
    else:
        out.pop("foundation_question", None)
        out["adaptations"] = {
            r["adaptation_type"]: (
                r["teacher_edited_output"] or r["ai_generated_output"]
            )
            for r in a
            if r["review_status"] == "approved" and r["enabled"]
        }
        p = first(
            c,
            progress,
            progress.c.student_id == u["id"],
            progress.c.material_id == m["id"],
        )
        questions, reinforcement = exercise_set(m, p)
        out["questions"] = [q[:2] for q in questions]
        out["reinforcement"] = reinforcement
        out["progress"] = (
            dict(
                completion_pct=p["completion_pct"],
                attempts=p["attempts"],
                recommendation=(p["teacher_override"] or p["recommended_next_step"])
                if p["review_status"] == "approved"
                else "",
            )
            if p
            else {}
        )
    return out


def names(c):
    return [
        n
        for r in rows(c, users, users.c.role == "student")
        for n in [r["full_name"], *r["full_name"].split()]
        if len(n) > 1
    ]


def member_profile(c, sid):
    return first(c, profiles, profiles.c.student_id == sid)


def students_for(c, u):
    if u["role"] == "parent":
        ids = [
            r["student_id"] for r in rows(c, consents, consents.c.parent_id == u["id"])
        ]
        return rows(c, users, users.c.id.in_(ids))
    return rows(
        c, users, users.c.class_id.in_(class_ids(c, u)), users.c.role == "student"
    )


def media_path(item):
    if not item or not item.startswith("/api/v1/media/"):
        return None
    filename = item.rsplit("/", 1)[1]
    return storage / "uploads" / filename


def store_media(data, kind):
    m = re.fullmatch(
        r"data:(image/(?:png|jpeg|webp)|audio/(?:mpeg|wav|x-wav|ogg|webm|mp4));base64,(.+)",
        data,
        re.DOTALL,
    )
    require(m and m[1].startswith(kind + "/"), "Format media belum didukung.", 422)
    try:
        raw = base64.b64decode(m[2], validate=True)
    except (ValueError, binascii.Error):
        raise Problem(422, "Berkas rusak.")
    require(0 < len(raw) <= 5_000_000, "Batas berkas 5 MB.", 413)
    ext = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
        "audio/wav": "wav",
        "audio/x-wav": "wav",
        "audio/mpeg": "mp3",
        "audio/ogg": "ogg",
        "audio/webm": "webm",
        "audio/mp4": "m4a",
    }[m[1]]
    valid = {
        "png": raw.startswith(b"\x89PNG\r\n\x1a\n"),
        "jpg": raw.startswith(b"\xff\xd8\xff"),
        "webp": raw[:4] == b"RIFF" and raw[8:12] == b"WEBP",
        "wav": raw[:4] == b"RIFF" and raw[8:12] == b"WAVE",
        "mp3": raw[:3] == b"ID3" or raw[:1] == b"\xff",
        "ogg": raw[:4] == b"OggS",
        "webm": raw[:4] == b"\x1a\x45\xdf\xa3",
        "m4a": raw[4:8] == b"ftyp",
    }
    require(valid[ext], "Isi berkas tidak sesuai format.", 422)
    name = hashlib.sha256(raw).hexdigest() + "." + ext
    directory = storage / "uploads"
    directory.mkdir(exist_ok=True)
    (directory / name).write_bytes(raw)
    return "/api/v1/media/" + name

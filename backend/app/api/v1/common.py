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
    exam_attempts,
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


MIN_MODULE_QUESTIONS = 10
MAX_MODULE_QUESTIONS = 15


def validate_questions(questions, require_bounds=False):
    require(isinstance(questions, list) and len(questions) <= 20, "Daftar soal tidak valid.", 422)
    seen_prompts = set()
    for q in questions:
        require(
            isinstance(q, list)
            and len(q) >= 3
            and isinstance(q[0], str)
            and 0 < len(q[0].strip()) <= 500
            and isinstance(q[1], list)
            and 2 <= len(q[1]) <= 6
            and all(isinstance(x, str) and 0 < len(x.strip()) <= 300 for x in q[1])
            and len({x.strip().lower() for x in q[1]}) == len(q[1])
            and type(q[2]) is int
            and 0 <= q[2] < len(q[1]),
            "Soal latihan tidak valid atau kunci di luar opsi.",
            422,
        )
        key_prompt = q[0].strip().lower()
        require(
            key_prompt not in seen_prompts,
            "Tidak boleh ada soal identik dalam satu paket latihan.",
            422,
        )
        seen_prompts.add(key_prompt)
    if require_bounds:
        require(
            MIN_MODULE_QUESTIONS <= len(questions) <= MAX_MODULE_QUESTIONS,
            f"Bank soal memerlukan {MIN_MODULE_QUESTIONS} sampai {MAX_MODULE_QUESTIONS} soal.",
            422,
        )


def exercise_set(m, p, use_main=False):
    questions = m["questions"] or []
    is_module = (m.get("activity_type") or "module") == "module"
    main = questions[:MAX_MODULE_QUESTIONS] if is_module else questions
    if not use_main and p and p["approved_level"] == "foundation":
        foundation = m.get("foundation_question") or next(iter(questions), None)
        if not foundation:
            return [], True
        if not is_module:
            return [foundation], True
        return ([foundation] + [q for q in questions if q[0] != foundation[0]])[:len(main)], True
    return main, False



def _student_progress_dict(c, u, m):
    if m.get("activity_type") in ("uts", "uas"):
        hist = sorted(
            rows(
                c,
                exam_attempts,
                exam_attempts.c.student_id == u["id"],
                exam_attempts.c.lesson_id == m["id"],
            ),
            key=lambda r: r["attempt_number"],
            reverse=True,
        )
        if not hist:
            return {}
        latest = hist[0]
        return dict(
            completion_pct=latest["score"],
            quiz_score=latest["score"],
            attempts=len(hist),
            recommendation="",
            weak_modules=latest.get("weak_modules", []),
        )
    p = first(
        c,
        progress,
        progress.c.student_id == u["id"],
        progress.c.material_id == m["id"],
    )
    if not p:
        return {}
    return dict(
        completion_pct=p["completion_pct"],
        quiz_score=p["quiz_score"],
        attempts=p["attempts"],
        recommendation=(p["teacher_override"] or p["recommended_next_step"])
        if p["review_status"] == "approved"
        else "",
    )


def lesson_summary(c, u, m):
    teacher = u["role"] in ("teacher", "gpk")
    qs = m.get("questions") or []
    out = {
        "id": m["id"],
        "class_id": m["class_id"],
        "teacher_id": m["teacher_id"],
        "stable_key": m.get("stable_key"),
        "curriculum_version": m.get("curriculum_version", "KM-2025.1"),
        "level": m.get("level") or ("SMP" if str(m.get("subject", "")).upper().startswith("SMP ") else "SD"),
        "grade": m.get("grade"),
        "subject_key": m.get("subject_key", ""),
        "variant_key": m.get("variant_key", "default"),
        "activity_type": m.get("activity_type", "module"),
        "module_number": m.get("module_number"),
        "exam_after_module": m.get("exam_after_module"),
        "learning_objective": m.get("learning_objective", ""),
        "cp_reference": m.get("cp_reference", ""),
        "needs_mapping": bool(m.get("needs_mapping", False)),
        "question_count": m.get("question_count") or len(qs),
        "title": m["title"],
        "subject": m["subject"],
        "topic": m["topic"],
        "status": m["status"],
        "updated_at": m["updated_at"],
    }
    if not teacher:
        if out["activity_type"] == "module":
            out["question_count"] = min(MAX_MODULE_QUESTIONS, out["question_count"])
        out["progress"] = _student_progress_dict(c, u, m)
    return out


def lesson(c, u, m):
    teacher = u["role"] in ("teacher", "gpk")
    out = dict(m)
    out.setdefault("level", "SMP" if str(m.get("subject", "")).upper().startswith("SMP ") else "SD")
    out["question_count"] = m.get("question_count") or len(m.get("questions") or [])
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
        if (m.get("activity_type") or "module") == "module":
            out["question_count"] = len(questions)
        out["questions"] = [q[:2] for q in questions]
        out["reinforcement"] = reinforcement
        if reinforcement:
            out["main_questions"] = [q[:2] for q in exercise_set(m, p, use_main=True)[0]]
        out["progress"] = _student_progress_dict(c, u, m)
        if m.get("activity_type") in ("uts", "uas"):
            hist = sorted(
                rows(
                    c,
                    exam_attempts,
                    exam_attempts.c.student_id == u["id"],
                    exam_attempts.c.lesson_id == m["id"],
                ),
                key=lambda r: r["attempt_number"],
                reverse=True,
            )
            out["exam_history"] = [
                {
                    "id": h["id"],
                    "attempt_number": h["attempt_number"],
                    "score": h["score"],
                    "weak_modules": h.get("weak_modules", []),
                    "submitted_at": h["submitted_at"],
                }
                for h in hist
            ]
        elif (p and isinstance(p.get("last_result"), dict)
              and len(p["last_result"].get("correct", [])) == len(questions)
              and bool(p["last_result"].get("reinforcement")) == reinforcement):
            out["last_result"] = p["last_result"]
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

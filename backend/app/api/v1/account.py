import hmac
import re

from app.api.v1.common import (
    boolean,
    member_profile,
    number,
    route,
    string,
    students_for,
)
from app.core.security import hashed, public, require, student_access, token
from app.db.models import (
    HEARING,
    VISUAL,
    add,
    assignments,
    classes,
    consents,
    first,
    now,
    profiles,
    rows,
    schools,
    users,
)


def _find_user(c, identifier: str):
    row = first(c, users, users.c.email == identifier)
    if not row and "@" not in identifier:
        row = first(c, users, users.c.email == f"{identifier}@eduable.local")
    return row


@route("POST", "/auth/login")
def login(c, u, b):
    identifier = (
        string(b, "username", 180, True) or string(b, "email", 180, True)
    ).lower()
    require(identifier, "Username wajib diisi.", 422)
    pwd = string(b, "password", 200)
    row = _find_user(c, identifier)
    require(
        row,
        "Akun belum terdaftar. Silakan buat akun anonim terlebih dahulu.",
        401,
    )
    require(
        hmac.compare_digest(
            hashed(pwd, row["password_hash"].split("$")[0]), row["password_hash"]
        ),
        "Kata sandi kurang tepat.",
        401,
    )
    return {"token": token(row["id"]), "user": public(row)}


@route("POST", "/auth/register")
def register(c, u, b):
    role = string(b, "role", 20)
    require(
        role in ("student", "teacher"),
        "Pendaftaran anonim hanya tersedia untuk siswa atau guru.",
        422,
    )
    username = string(b, "username", 40).lower()
    pwd = string(b, "password", 200)
    require(
        re.fullmatch(r"[a-z0-9._-]{3,40}", username),
        "Username harus 3–40 karakter (huruf, angka, titik, strip, atau garis bawah).",
        422,
    )
    require(len(pwd) >= 6, "Kata sandi minimal 6 karakter.", 422)
    require(
        not _find_user(c, username),
        "Username sudah dipakai. Pilih username lain.",
        409,
    )

    school = first(c, schools)
    if not school:
        sid = add(c, schools, name="Sekolah Inklusi Pelita (SD & SMP)")
        school = first(c, schools, schools.c.id == sid)
    school_classes = rows(c, classes, classes.c.school_id == school["id"])
    if not school_classes:
        cid = add(c, classes, school_id=school["id"], name="Kelas Inklusif SD & SMP")
        school_classes = rows(c, classes, classes.c.id == cid)
    default_class = school_classes[0]

    uid = add(
        c,
        users,
        role=role,
        school_id=school["id"],
        class_id=default_class["id"] if role == "student" else None,
        full_name=username,
        email=username,
        password_hash=hashed(pwd),
    )

    if role == "student":
        parent = first(
            c,
            users,
            users.c.school_id == school["id"],
            users.c.role == "parent",
        )
        add(
            c,
            consents,
            student_id=uid,
            parent_id=parent["id"] if parent else uid,
            consent_status=True,
            consented_at=now(),
            retention_policy_version=school["policy_version"],
        )
        add(
            c,
            profiles,
            student_id=uid,
            visual_settings=VISUAL,
            hearing_settings=HEARING,
        )
    else:
        for cl in school_classes:
            add(c, assignments, teacher_id=uid, class_id=cl["id"])

    row = first(c, users, users.c.id == uid)
    return {"token": token(uid), "user": public(row)}


@route("GET", "/auth/me")
def me(c, u, b):
    return public(u)


@route("GET", "/students", ("teacher", "gpk", "parent", "admin"))
def roster(c, u, b):
    result = []
    for s in students_for(c, u):
        conditions = [consents.c.student_id == s["id"]]
        if u["role"] == "parent":
            conditions.append(consents.c.parent_id == u["id"])
        active = any(r["consent_status"] for r in rows(c, consents, *conditions))
        result.append(
            dict(id=s["id"], name=s["full_name"], class_id=s["class_id"], active=active)
        )
    return result


@route("PUT", "/consent/{sid}", ("parent",))
def consent(c, u, b, sid):
    student_access(c, u, sid, False)
    school = first(c, schools, schools.c.id == u["school_id"])
    c.execute(
        consents.update()
        .where(consents.c.student_id == sid, consents.c.parent_id == u["id"])
        .values(
            consent_status=boolean(b.get("active")),
            consented_at=now(),
            retention_policy_version=school["policy_version"],
        )
    )
    return {"ok": True}


@route("GET", "/profiles/{sid}", ("student", "teacher", "gpk", "parent"))
def get_profile(c, u, b, sid):
    student_access(c, u, sid)
    return member_profile(c, sid)


@route("PUT", "/profiles/{sid}", ("student", "teacher", "gpk", "parent"))
def save_profile(c, u, b, sid):
    student_access(c, u, sid)
    p = member_profile(c, sid)
    data = {}
    for key, template in [("visual_settings", VISUAL), ("hearing_settings", HEARING)]:
        values = b.get(key, {})
        require(
            isinstance(values, dict) and not (values.keys() - template.keys()),
            "Preferensi tidak valid.",
            422,
        )
        data[key] = {
            **p[key],
            **{
                k: (number(v, 1, 2) if k == "caption_size" else boolean(v))
                for k, v in values.items()
            },
        }
    for k, low, high in [("speech_rate", 0.75, 2), ("font_scale", 1, 2)]:
        data[k] = number(b.get(k, p[k]), low, high)
    c.execute(
        profiles.update()
        .where(profiles.c.student_id == sid)
        .values(**data, updated_by=u["id"], updated_at=now())
    )
    return member_profile(c, sid)

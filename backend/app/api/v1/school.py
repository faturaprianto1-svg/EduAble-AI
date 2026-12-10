import re
from datetime import timedelta

from app.api.v1.common import (
    boolean,
    member_profile,
    number,
    owned_material,
    route,
    string,
    students_for,
)
from app.core.security import class_ids, hashed, limit, public, require, student_access
from app.db.models import (
    HEARING,
    VISUAL,
    add,
    assignments,
    classes,
    consents,
    first,
    materials,
    now,
    plans,
    profiles,
    progress,
    reports,
    rows,
    schools,
    users,
)
from app.services.llm.provider import complete


@route("GET", "/dashboard", ("teacher", "gpk", "admin"))
def dashboard(c, u, b):
    cl = class_ids(c, u)
    issued = rows(c, materials, materials.c.class_id.in_(cl))
    issued_modules = [x for x in issued if (x.get("activity_type") or "module") == "module"]
    students = roster_active(c, u)
    ids = [s["id"] for s in students]
    ps = rows(
        c,
        progress,
        progress.c.student_id.in_(ids),
        progress.c.material_id.in_([x["id"] for x in issued_modules]),
    )
    week = now() - timedelta(days=7)
    recent = [p for p in ps if p["updated_at"] >= week]
    bars = []
    for s in students:
        own = [p for p in ps if p["student_id"] == s["id"]]
        count = sum(
            1
            for m in issued_modules
            if m["class_id"] == s["class_id"] and m["status"] == "approved"
        )
        bars.append(
            {
                "id": s["id"],
                "name": s["full_name"],
                "value": round(sum(p["completion_pct"] for p in own) / max(count, 1)),
            }
        )
    label = {m["id"]: m["title"] for m in issued}
    smap = {s["id"]: s["full_name"] for s in students}
    return dict(
        active=len(set(p["student_id"] for p in recent)),
        adapted=sum(
            m["status"] == "approved" and m["updated_at"] >= week for m in issued
        ),
        average=round(sum(p["completion_pct"] for p in recent) / len(recent))
        if recent
        else 0,
        bars=bars,
        queue=[
            {"id": m["id"], "title": m["title"], "subject": m["subject"]}
            for m in issued
            if m["status"] == "draft_ai"
        ],
        paths=[
            {**p, "name": smap[p["student_id"]], "title": label[p["material_id"]]}
            for p in ps
        ],
        classes=[
            {"id": r["id"], "name": r["name"]}
            for r in rows(c, classes, classes.c.id.in_(cl))
        ],
    )


def roster_active(c, u):
    return [
        s
        for s in students_for(c, u)
        if first(
            c,
            consents,
            consents.c.student_id == s["id"],
            consents.c.consent_status == True,
        )
    ]


@route("PUT", "/adaptive/{pid}", ("teacher", "gpk"))
def approve_path(c, u, b, pid):
    p = first(c, progress, progress.c.id == pid)
    require(p, "Usulan tidak tersedia.", 404)
    student_access(c, u, p["student_id"])
    owned_material(c, u, p["material_id"], True)
    level = b.get("level", "foundation" if p["quiz_score"] < 70 else "standard")
    require(level in ("foundation", "standard"), "Pilih tingkat latihan.", 422)
    c.execute(
        progress.update()
        .where(progress.c.id == pid)
        .values(
            approved_level=level,
            teacher_override=string(b, "text", 1500, True),
            review_status="approved",
        )
    )
    return {"ok": True}


@route("GET", "/reports", ("parent", "teacher", "gpk"))
def shared(c, u, b):
    ids = [r["id"] for r in roster_active(c, u)]
    return rows(c, reports, reports.c.student_id.in_(ids))


@route("POST", "/reports/{sid}", ("teacher", "gpk"))
def share(c, u, b, sid):
    student_access(c, u, sid)
    add(c, reports, teacher_id=u["id"], student_id=sid, body=string(b, "body", 2000))
    return {"ok": True}


@route("GET", "/ppi", ("teacher", "gpk"))
def list_ppi(c, u, b):
    return rows(
        c, plans, plans.c.student_id.in_([s["id"] for s in roster_active(c, u)])
    )


@route("POST", "/ppi/{sid}", ("teacher", "gpk"))
def make_ppi(c, u, b, sid):
    s = student_access(c, u, sid)
    limit(c, "ppi-teacher-" + str(u["id"]), 8)
    limit(c, "ppi-class-" + str(s["class_id"]), 24)
    p = member_profile(c, sid)
    assist = []
    if p["visual_settings"]["screen_reader"]:
        assist.append("pembaca suara")
    if p["hearing_settings"]["auto_caption"]:
        assist.append("teks keterangan")
    if p["visual_settings"]["high_contrast"]:
        assist.append("kontras tinggi")
    assist = assist or ["teks terstruktur"]
    history = rows(c, progress, progress.c.student_id == sid)
    avg = round(sum(x["quiz_score"] for x in history) / len(history)) if history else 0
    instruction = (
        "Susun satu tujuan belajar terukur untuk profil fungsional anonim ini."
    )
    goal = complete(
        instruction,
        f"Dukungan: {', '.join(assist)}. Rerata latihan: {avg}%.",
        "Menjawab dua dari tiga soal konsep secara mandiri dalam dua pertemuan.",
    )
    body = {
        "tujuan": goal,
        "proses": "Gunakan contoh konkret, lalu ulangi satu latihan dengan umpan balik tertulis.",
        "akomodasi": "Sediakan "
        + ", ".join(assist)
        + " dan waktu baca sesuai kebutuhan.",
    }
    pid = add(
        c,
        plans,
        student_id=sid,
        created_by=u["id"],
        ai_draft=body,
        accommodations_json=assist,
    )
    return first(c, plans, plans.c.id == pid)


@route("PUT", "/ppi/{pid}", ("teacher", "gpk"))
def edit_ppi(c, u, b, pid):
    p = first(c, plans, plans.c.id == pid)
    require(p, "PPI tidak tersedia.", 404)
    student_access(c, u, p["student_id"])
    doc = {k: string(b, k, 3000) for k in ("tujuan", "proses", "akomodasi")}
    approved = boolean(b.get("approved", False))
    c.execute(
        plans.update()
        .where(plans.c.id == pid)
        .values(
            ai_draft=doc,
            approved_content=doc if approved else None,
            status="approved" if approved else "draft_ai",
            updated_at=now(),
        )
    )
    return first(c, plans, plans.c.id == pid)


@route("GET", "/admin", ("admin",))
def overview(c, u, b):
    return dict(
        users=[public(s) for s in rows(c, users, users.c.school_id == u["school_id"])],
        classes=rows(c, classes, classes.c.school_id == u["school_id"]),
        school=first(c, schools, schools.c.id == u["school_id"]),
        assignments=rows(c, assignments, assignments.c.class_id.in_(class_ids(c, u))),
    )


@route("POST", "/admin/classes", ("admin",))
def newclass(c, u, b):
    return {"id": add(c, classes, school_id=u["school_id"], name=string(b, "name", 80))}


@route("PUT", "/admin/retention", ("admin",))
def retention(c, u, b):
    days = number(b.get("days"), 7, 3650)
    c.execute(
        schools.update()
        .where(schools.c.id == u["school_id"])
        .values(retention_days=int(days), policy_version=schools.c.policy_version + 1)
    )
    return {"ok": True}


@route("POST", "/admin/users", ("admin",))
def newuser(c, u, b):
    role = b.get("role")
    require(
        role in ("student", "teacher", "parent", "gpk", "admin"),
        "Peran tidak valid.",
        422,
    )
    email = string(b, "email", 180).lower()
    pwd = string(b, "password", 200)
    require(
        re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email) and len(pwd) >= 10,
        "Periksa email dan kata sandi (minimal 10 karakter).",
        422,
    )
    require(not first(c, users, users.c.email == email), "Email sudah terdaftar.", 409)
    cid = b.get("class_id")
    if role in ("student", "teacher", "gpk"):
        require(cid in class_ids(c, u), "Pilih kelas sekolah ini.", 422)
    uid = add(
        c,
        users,
        role=role,
        class_id=cid if role == "student" else None,
        school_id=u["school_id"],
        email=email,
        password_hash=hashed(pwd),
        full_name=string(b, "name", 120),
    )
    if role == "student":
        parent = first(
            c,
            users,
            users.c.id == b.get("parent_id"),
            users.c.role == "parent",
            users.c.school_id == u["school_id"],
        )
        require(parent, "Pilih wali siswa.", 422)
        add(c, consents, student_id=uid, parent_id=parent["id"])
        add(
            c,
            profiles,
            student_id=uid,
            visual_settings=VISUAL,
            hearing_settings=HEARING,
        )
    if role in ("teacher", "gpk"):
        add(c, assignments, teacher_id=uid, class_id=cid)
    return {"id": uid}


@route("POST", "/admin/assign", ("admin",))
def assign(c, u, b):
    cid = b.get("class_id")
    uid = b.get("user_id")
    require(cid in class_ids(c, u))
    teacher = first(
        c,
        users,
        users.c.id == uid,
        users.c.role.in_(["teacher", "gpk"]),
        users.c.school_id == u["school_id"],
    )
    require(teacher, "Pilih guru sekolah ini.", 422)
    if not first(
        c, assignments, assignments.c.teacher_id == uid, assignments.c.class_id == cid
    ):
        add(c, assignments, teacher_id=uid, class_id=cid)
    return {"ok": True}

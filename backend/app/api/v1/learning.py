import os

from app.api.v1.common import (
    boolean,
    exercise_set,
    lesson,
    media_path,
    member_profile,
    names,
    number,
    owned_material,
    route,
    store_media,
    string,
)
from app.core.security import class_ids, limit, require
from app.db.content import MODULES
from app.db.models import (
    adaptations,
    add,
    attempts,
    audio_grants,
    first,
    materials,
    now,
    progress,
    rows,
)
from app.services.llm.provider import draft, grounded_answer
from app.services.stt.provider import transcribe
from app.services.vision.provider import describe


@route("GET", "/materials", ("teacher", "gpk", "student"))
def library(c, u, b):
    ms = rows(c, materials, materials.c.class_id.in_(class_ids(c, u)))
    return [
        lesson(c, u, m)
        for m in ms
        if u["role"] != "student" or m["status"] == "approved"
    ]


@route("GET", "/materials/{mid}", ("teacher", "gpk", "student"))
def read(c, u, b, mid):
    return lesson(c, u, owned_material(c, u, mid))


@route("POST", "/materials", ("teacher", "gpk"))
def create(c, u, b):
    cid = b.get("class_id")
    require(cid in class_ids(c, u))
    questions = b.get("questions", [])
    require(
        isinstance(questions, list) and len(questions) <= 15, "Maksimal 15 soal.", 422
    )
    for q in questions:
        require(
            isinstance(q, list)
            and len(q) == 3
            and isinstance(q[0], str)
            and 0 < len(q[0]) <= 500
            and isinstance(q[1], list)
            and 2 <= len(q[1]) <= 6
            and all(isinstance(x, str) and 0 < len(x) <= 300 for x in q[1])
            and type(q[2]) is int
            and 0 <= q[2] < len(q[1]),
            "Soal latihan tidak valid.",
            422,
        )
    media = {}
    for kind in ("image", "audio"):
        if b.get(kind):
            media[kind] = store_media(b[kind], kind)
    mid = add(
        c,
        materials,
        class_id=cid,
        teacher_id=u["id"],
        title=string(b, "title", 180),
        subject=string(b, "subject", 80),
        topic=string(b, "topic", 100),
        original_content=string(b, "original_content", 12000),
        questions=questions,
        media_urls=media,
    )
    return generate(c, u, b, mid)


@route("POST", "/materials/{mid}/adapt", ("teacher", "gpk"))
def generate(c, u, b, mid):
    m = owned_material(c, u, mid, True)
    media = m["media_urls"]
    source = m["original_content"]
    kinds = ["summary", "simplified"]
    if media.get("image"):
        kinds.append("alt_text")
    if media.get("audio") or b.get("transcript"):
        kinds.append("caption")
    for kind in kinds:
        if first(
            c,
            adaptations,
            adaptations.c.material_id == mid,
            adaptations.c.adaptation_type == kind,
        ):
            continue
        if kind == "alt_text":
            body = describe(media_path(media.get("image")))
        elif kind == "caption":
            body = transcribe(
                media_path(media.get("audio")), string(b, "transcript", 8000, True)
            )
        else:
            body = draft(kind, source, names(c))
        add(
            c,
            adaptations,
            material_id=mid,
            adaptation_type=kind,
            ai_generated_output=body,
        )
    return lesson(c, u, m)


@route("PUT", "/materials/{mid}/review", ("teacher", "gpk"))
def review(c, u, b, mid):
    m = owned_material(c, u, mid, True)
    if b.get("expected_updated_at"):
        require(
            str(m["updated_at"]) == str(b["expected_updated_at"]).replace("T", " "),
            "Draf berubah. Muat ulang sebelum meninjau kembali.",
            409,
        )
    changes = b.get("adaptations")
    require(isinstance(changes, list), "Periksa adaptasi.", 422)
    known = rows(c, adaptations, adaptations.c.material_id == mid)
    require(
        {x["id"] for x in known}
        == {x.get("id") for x in changes if isinstance(x, dict)},
        "Daftar adaptasi berubah. Muat ulang.",
        409,
    )
    publish = boolean(b.get("publish", False))
    for x in changes:
        enabled = boolean(x.get("enabled", True))
        text = string(x, "text", 8000, optional=not enabled)
        c.execute(
            adaptations.update()
            .where(adaptations.c.id == x["id"], adaptations.c.material_id == mid)
            .values(
                teacher_edited_output=text,
                enabled=enabled,
                review_status="approved" if publish and enabled else "pending",
                reviewed_by=u["id"] if publish else None,
                reviewed_at=now() if publish else None,
            )
        )
    saved = c.execute(
        materials.update()
        .where(materials.c.id == mid, materials.c.updated_at == m["updated_at"])
        .values(status="approved" if publish else "draft_ai", updated_at=now())
    )
    require(saved.rowcount == 1, "Draf berubah. Muat ulang.", 409)
    return read(c, u, b, mid)


@route("POST", "/materials/{mid}/quiz", ("student",))
def quiz(c, u, b, mid):
    m = owned_material(c, u, mid)
    answers = b.get("answers")
    p = first(
        c, progress, progress.c.student_id == u["id"], progress.c.material_id == mid
    )
    qs, foundation = exercise_set(m, p)
    require(
        qs
        and isinstance(answers, list)
        and len(answers) == len(qs)
        and all(type(a) == int and 0 <= a < len(q[1]) for a, q in zip(answers, qs)),
        "Jawab semua soal terlebih dahulu.",
        422,
    )
    correct = [a == q[2] for a, q in zip(answers, qs)]
    score = round(100 * sum(correct) / len(qs))
    tries = (p["attempts"] if p else 0) + 1
    suggestion = (
        "Mulai dari soal pertama dengan "
        + (
            "penjelasan suara."
            if member_profile(c, u["id"])["visual_settings"]["screen_reader"]
            else "contoh tertulis."
        )
        if score < 70
        else "Lanjut ke materi berikutnya."
    )
    if tries > 1 and score < 70:
        suggestion += " Ulangi bersama guru."
    values = dict(
        quiz_score=score,
        completion_pct=max(
            round(score / 2) if foundation else score, p["completion_pct"] if p else 0
        ),
        attempts=tries,
        recommended_next_step=suggestion,
        teacher_override="",
        review_status="pending",
        updated_at=now(),
    )
    if p:
        c.execute(progress.update().where(progress.c.id == p["id"]).values(**values))
    else:
        add(c, progress, student_id=u["id"], material_id=mid, **values)
    return dict(score=score, correct=correct, attempts=tries)


@route("POST", "/materials/{mid}/assistant", ("student",))
def assistant(c, u, b, mid):
    m = owned_material(c, u, mid)
    limit(c, "assistant-user-" + str(u["id"]), 12)
    limit(c, "assistant-class-" + str(m["class_id"]), 100)
    source = lesson(c, u, m)["adaptations"].get("simplified", "")
    answer, matched = grounded_answer(string(b, "question", 450), m, source, names(c))
    return {"answer": answer, "grounded": matched}


@route("POST", "/tts/synthesize", ("student", "teacher", "gpk"))
def speech(c, u, b):
    from app.services.tts.provider import synthesize

    if b.get("material_id"):
        owned_material(c, u, b["material_id"])
    p = member_profile(c, u["id"]) if u["role"] == "student" else {}
    rate = number(b.get("speed", (p or {}).get("speech_rate", 1)), 0.75, 2)
    limit(c, "voice-" + str(u["id"]), 30)
    result = synthesize(
        string(b, "text", 16000),
        rate,
        string(b, "voice", 48, True) or os.getenv("KOKORO_VOICE", "af_heart"),
        string(b, "lang_code", 8, True) or "id-ID",
    )
    if result["cache_key"] and not first(
        c,
        audio_grants,
        audio_grants.c.user_id == u["id"],
        audio_grants.c.cache_key == result["cache_key"],
    ):
        add(c, audio_grants, user_id=u["id"], cache_key=result["cache_key"])
    return result


@route("GET", "/literacy", ("student", "teacher", "gpk"))
def literacy(c, u, b):
    result = []
    for i, (title, body, pre, post) in enumerate(MODULES, 1):
        a = first(c, attempts, attempts.c.user_id == u["id"], attempts.c.module_id == i)
        result.append(
            dict(id=i, title=title, body=body, pre=pre[:3], post=post[:3], attempt=a)
        )
    return result


@route("POST", "/literacy/{mid}", ("student", "teacher", "gpk"))
def test(c, u, b, mid):
    require(1 <= mid <= len(MODULES), "Modul tidak ditemukan.", 404)
    pre = b.get("phase") == "pre"
    answer = b.get("answer")
    require(
        b.get("phase") in ("pre", "post") and type(answer) == int and answer in (0, 1),
        "Pilih jawaban.",
        422,
    )
    a = first(c, attempts, attempts.c.user_id == u["id"], attempts.c.module_id == mid)
    score = 100 if answer == MODULES[mid - 1][2 if pre else 3][3] else 0
    if pre:
        require(not a, "Tes awal sudah disimpan.", 409)
        add(c, attempts, user_id=u["id"], module_id=mid, pretest_score=score)
    else:
        require(
            a and a["posttest_score"] is None,
            "Selesaikan tes awal sebelum tes akhir.",
            409,
        )
        c.execute(
            attempts.update()
            .where(attempts.c.id == a["id"])
            .values(posttest_score=score, completed_at=now())
        )
    return {"score": score}

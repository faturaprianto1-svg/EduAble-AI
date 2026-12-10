import os

from app.api.v1.common import (
    boolean,
    exercise_set,
    lesson,
    lesson_summary,
    media_path,
    member_profile,
    names,
    number,
    owned_material,
    route,
    store_media,
    string,
    validate_questions,
)
from app.core.security import class_ids, limit, require
from app.db.content import MODULES
from app.db.models import (
    adaptations,
    add,
    attempts,
    audio_grants,
    curriculum_matrix,
    exam_attempts,
    first,
    materials,
    now,
    progress,
    rows,
)
from app.services.llm.provider import draft, grounded_answer
from app.services.stt.provider import transcribe
from app.services.vision.provider import describe


@route("GET", "/matrix", ("teacher", "gpk", "student", "admin"))
def matrix(c, u, b):
    entries = rows(c, curriculum_matrix)
    all_lessons = rows(c, materials, materials.c.class_id.in_(class_ids(c, u)))
    counts = {}
    for m in all_lessons:
        key = (
            m.get("curriculum_version") or "KM-2025.1",
            m.get("level") or "SD",
            m.get("grade"),
            m.get("subject_key") or "",
            m.get("variant_key") or "default",
        )
        stat = counts.setdefault(
            key,
            {
                "published_modules": 0,
                "draft_modules": 0,
                "has_uts": False,
                "has_uas": False,
                "uts_published": False,
                "uas_published": False,
                "min_questions": None,
                "max_questions": None,
            },
        )
        act = m.get("activity_type") or "module"
        qc = m.get("question_count") or len(m.get("questions") or [])
        if act == "module":
            if m["status"] == "approved":
                stat["published_modules"] += 1
            else:
                stat["draft_modules"] += 1
            stat["min_questions"] = (
                qc if stat["min_questions"] is None else min(stat["min_questions"], qc)
            )
            stat["max_questions"] = (
                qc if stat["max_questions"] is None else max(stat["max_questions"], qc)
            )
        elif act == "uts":
            stat["has_uts"] = True
            if m["status"] == "approved":
                stat["uts_published"] = True
        elif act == "uas":
            stat["has_uas"] = True
            if m["status"] == "approved":
                stat["uas_published"] = True
    out = []
    for row in entries:
        key = (
            row["curriculum_version"],
            row["level"],
            row["grade"],
            row["subject_key"],
            row["variant_key"],
        )
        out.append({**row, "coverage": counts.get(key, {})})
    return out


@route("GET", "/materials", ("teacher", "gpk", "student"))
def library(c, u, b):
    ms = rows(c, materials, materials.c.class_id.in_(class_ids(c, u)))
    level_f = str(b.get("level") or "").upper()
    grade_f = b.get("grade")
    subject_f = str(b.get("subject_key") or "").strip().lower()
    variant_f = str(b.get("variant_key") or "").strip().lower()
    activity_f = str(b.get("activity_type") or "").strip().lower()
    results = []
    for m in ms:
        if u["role"] == "student" and m["status"] != "approved":
            continue
        m_level = (
            m.get("level")
            or ("SMP" if str(m.get("subject", "")).upper().startswith("SMP ") else "SD")
        ).upper()
        if level_f and m_level != level_f:
            continue
        if grade_f not in (None, ""):
            if str(m.get("grade") if m.get("grade") is not None else "") != str(grade_f):
                continue
        if subject_f and str(m.get("subject_key") or "").lower() != subject_f:
            continue
        if variant_f and str(m.get("variant_key") or "default").lower() != variant_f:
            continue
        if activity_f and str(m.get("activity_type") or "module").lower() != activity_f:
            continue
        results.append(lesson_summary(c, u, m))
    return results


@route("GET", "/materials/{mid}", ("teacher", "gpk", "student"))
def read(c, u, b, mid):
    return lesson(c, u, owned_material(c, u, mid))


def _validate_level_grade(level: str, grade: int | None) -> None:
    if grade is None:
        return
    if level == "SMP":
        require(7 <= grade <= 9, "Kelas SMP harus 7 sampai 9.", 422)
    else:
        require(1 <= grade <= 6, "Kelas SD harus 1 sampai 6.", 422)


@route("POST", "/materials", ("teacher", "gpk"))
def create(c, u, b):
    cid = b.get("class_id")
    require(cid in class_ids(c, u))
    questions = b.get("questions", [])
    validate_questions(questions, require_bounds=False)
    media = {}
    for kind in ("image", "audio"):
        if b.get(kind):
            media[kind] = store_media(b[kind], kind)
    level = "SMP" if str(b.get("level") or "").upper() == "SMP" else "SD"
    grade = int(b["grade"]) if b.get("grade") not in (None, "", 0, "0") else None
    _validate_level_grade(level, grade)
    activity_type = str(b.get("activity_type") or "module").lower()
    require(activity_type in ("module", "uts", "uas"), "Jenis kegiatan tidak valid.", 422)
    mod_num = (
        int(b["module_number"])
        if b.get("module_number") not in (None, "", 0, "0")
        else None
    )
    mid = add(
        c,
        materials,
        class_id=cid,
        teacher_id=u["id"],
        curriculum_version=str(b.get("curriculum_version") or "KM-2025.1")[:32],
        level=level,
        grade=grade,
        subject_key=str(b.get("subject_key") or "")[:64],
        variant_key=str(b.get("variant_key") or "default")[:40],
        activity_type=activity_type,
        module_number=mod_num,
        exam_after_module=(6 if activity_type == "uts" else 12 if activity_type == "uas" else None),
        learning_objective=str(b.get("learning_objective") or "")[:1000],
        cp_reference=str(b.get("cp_reference") or "")[:200],
        worked_example=str(b.get("worked_example") or "")[:4000],
        needs_mapping=(grade is None),
        question_count=len(questions),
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
    level = str(b.get("level") or m.get("level") or "SD").upper()
    level = "SMP" if level == "SMP" else "SD"
    grade = (
        int(b["grade"])
        if b.get("grade") not in (None, "", 0, "0")
        else (None if "grade" in b else m.get("grade"))
    )
    _validate_level_grade(level, grade)
    subject_key = str(b.get("subject_key") if "subject_key" in b else m.get("subject_key") or "")[:64]
    variant_key = str(b.get("variant_key") if "variant_key" in b else m.get("variant_key") or "default")[:40]
    activity_type = str(b.get("activity_type") if "activity_type" in b else m.get("activity_type") or "module")
    require(activity_type in ("module", "uts", "uas"), "Jenis kegiatan tidak valid.", 422)
    module_number = (
        int(b["module_number"])
        if b.get("module_number") not in (None, "", 0, "0")
        else (None if "module_number" in b else m.get("module_number"))
    )
    title_val = string(b, "title", 180) if "title" in b else m["title"]
    topic_val = string(b, "topic", 100) if "topic" in b else m["topic"]
    content_val = (
        string(b, "original_content", 12000)
        if "original_content" in b
        else m["original_content"]
    )
    questions_val = b["questions"] if "questions" in b else (m.get("questions") or [])
    if publish:
        require(
            bool(str(title_val).strip() and str(topic_val).strip() and str(content_val).strip()),
            "Judul, topik, dan isi materi tidak boleh kosong saat terbit.",
            422,
        )
        require_bounds = (
            len(questions_val) > 0
            or activity_type in ("uts", "uas")
            or module_number is not None
            or grade is not None
        )
        validate_questions(questions_val, require_bounds=require_bounds)
        if grade is not None and (module_number is not None or activity_type in ("uts", "uas")):
            same_slot = [
                other
                for other in rows(c, materials, materials.c.class_id == m["class_id"])
                if other["id"] != mid
                and other["status"] == "approved"
                and (other.get("curriculum_version") or "KM-2025.1")
                == (m.get("curriculum_version") or "KM-2025.1")
                and other.get("level") == level
                and other.get("grade") == grade
                and other.get("subject_key") == subject_key
                and (other.get("variant_key") or "default") == variant_key
                and (other.get("activity_type") or "module") == activity_type
                and (activity_type in ("uts", "uas") or other.get("module_number") == module_number)
            ]
            require(
                not same_slot,
                "Urutan modul atau posisi ujian ganda untuk kelas dan mata pelajaran ini.",
                409,
            )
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
    needs_map = bool(grade is None)
    saved = c.execute(
        materials.update()
        .where(materials.c.id == mid, materials.c.updated_at == m["updated_at"])
        .values(
            level=level,
            grade=grade,
            subject_key=subject_key,
            variant_key=variant_key,
            activity_type=activity_type,
            module_number=module_number,
            exam_after_module=(6 if activity_type == "uts" else 12 if activity_type == "uas" else None),
            title=title_val,
            topic=topic_val,
            original_content=content_val,
            questions=questions_val,
            question_count=len(questions_val),
            needs_mapping=needs_map,
            status="approved" if publish else "draft_ai",
            updated_at=now(),
        )
    )
    require(saved.rowcount == 1, "Draf berubah. Muat ulang.", 409)
    return read(c, u, b, mid)


@route("POST", "/materials/{mid}/quiz", ("student",))
def quiz(c, u, b, mid):
    m = owned_material(c, u, mid)
    answers = b.get("answers")
    sub_id = str(b.get("client_submission_id") or "").strip()[:80]
    use_main = bool(b.get("use_main", False))
    act = m.get("activity_type") or "module"
    p = first(
        c, progress, progress.c.student_id == u["id"], progress.c.material_id == mid
    )
    if sub_id:
        if act in ("uts", "uas"):
            dup = first(
                c,
                exam_attempts,
                exam_attempts.c.student_id == u["id"],
                exam_attempts.c.lesson_id == mid,
                exam_attempts.c.client_submission_id == sub_id,
            )
            if dup:
                explanations = [q[3] if len(q) > 3 else "" for q in m["questions"]]
                return dict(
                    score=dup["score"],
                    correct=dup["correct_flags"],
                    attempts=dup["attempt_number"],
                    attempt_id=dup["id"],
                    explanations=explanations,
                    weak_modules=dup.get("weak_modules", []),
                    duplicate=True,
                )
        elif p and p.get("last_submission_id") == sub_id and isinstance(p.get("last_result"), dict) and p["last_result"]:
            return {**p["last_result"], "duplicate": True}

    qs, reinforcement = exercise_set(m, p, use_main=use_main)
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
    explanations = [q[3] if len(q) > 3 else "" for q in qs]
    weak_modules = []
    for ok, q in zip(correct, qs):
        if not ok and len(q) > 4 and q[4] is not None and q[4] not in weak_modules:
            weak_modules.append(q[4])

    if act in ("uts", "uas"):
        import uuid

        existing_hist = rows(
            c,
            exam_attempts,
            exam_attempts.c.student_id == u["id"],
            exam_attempts.c.lesson_id == mid,
        )
        attempt_no = len(existing_hist) + 1
        eid = add(
            c,
            exam_attempts,
            student_id=u["id"],
            lesson_id=mid,
            activity_type=act,
            client_submission_id=sub_id or uuid.uuid4().hex,
            score=score,
            answers=answers,
            correct_flags=correct,
            weak_modules=weak_modules,
            attempt_number=attempt_no,
        )
        return dict(
            score=score,
            correct=correct,
            attempts=attempt_no,
            attempt_id=eid,
            explanations=explanations,
            weak_modules=weak_modules,
        )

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
    result_payload = dict(
        reinforcement=reinforcement,
        score=score,
        correct=correct,
        attempts=tries,
        explanations=explanations,
        weak_modules=weak_modules,
    )
    values = dict(
        quiz_score=score,
        completion_pct=max(
            round(score / 2) if reinforcement else score,
            p["completion_pct"] if p else 0,
        ),
        attempts=tries,
        recommended_next_step=suggestion,
        teacher_override="",
        review_status="pending",
        last_submission_id=sub_id or None,
        last_result=result_payload,
        updated_at=now(),
    )
    if p:
        c.execute(progress.update().where(progress.c.id == p["id"]).values(**values))
    else:
        add(c, progress, student_id=u["id"], material_id=mid, **values)
    return result_payload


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

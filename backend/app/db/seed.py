"""Run explicitly for a fictitious school. Never provisions demo users at normal server startup."""

import json
from pathlib import Path
from typing import Any

from app.core.security import hashed
from app.db.content import LESSONS
from app.db.curriculum.matrix_and_builder import (
    adaptations_dict,
    build_all_curriculum_units,
    build_curriculum_matrix,
)
from app.db.models import (
    HEARING,
    VISUAL,
    adaptations,
    add,
    assignments,
    classes,
    consents,
    curriculum_matrix,
    engine,
    first,
    materials,
    now,
    profiles,
    progress,
    rows,
    schools,
    users,
)

PASSWORD = "BelajarDemo!26"

DEFAULT_IMAGE_BY_SUBJECT = {
    "matematika": "/pecahan.png",
    "ipas": "/fotosintesis.png",
    "ipa": "/fotosintesis.png",
    "ips": "/kelas.webp",
    "bahasa_indonesia": "/ide-pokok.png",
    "bahasa_inggris": "/ide-pokok.png",
    "pendidikan_agama": "/kelas.webp",
    "pendidikan_pancasila": "/kelas.webp",
    "pjok": "/kelas.webp",
    "informatika": "/kelas.webp",
    "seni_budaya": "/kelas.webp",
    "prakarya": "/kelas.webp",
    "koding_ka": "/kelas.webp",
}


def _timed_caption(text: str) -> str:
    sentences = [s.strip().rstrip(".") + "." for s in text.split(". ") if s.strip()]
    t = 0.0
    lines = []
    for s in sentences:
        dur = max(2.0, round(len(s.split()) * 0.42, 2))
        lines.append(f"[{t:.2f}-{t + dur:.2f}] {s}")
        t = round(t + dur, 2)
    return "\n".join(lines)


def _normalize_legacy_slot(
    slot_id: int,
    unit: dict[str, Any],
    captions: list[str],
) -> tuple[dict[str, Any], dict[str, str]]:
    legacy_raw = LESSONS[slot_id - 1]
    base_adapt = adaptations_dict(unit)
    legacy_adapt = legacy_raw.get("adaptations") or {}
    caption_body = (
        captions[slot_id - 1]
        if slot_id - 1 < len(captions)
        else _timed_caption(legacy_adapt.get("caption") or base_adapt["caption"])
    )
    adapt = {**base_adapt, **legacy_adapt, "caption": caption_body}
    qs = unit["questions"]
    payload = {
        "stable_key": unit["stable_key"],
        "curriculum_version": unit.get("curriculum_version", "KM-2025.1"),
        "level": unit.get("level", "SD"),
        "grade": unit["grade"],
        "subject_key": unit["subject_key"],
        "variant_key": unit.get("variant_key", "default"),
        "activity_type": unit.get("activity_type", "module"),
        "module_number": unit.get("module_number"),
        "exam_after_module": unit.get("exam_after_module"),
        "learning_objective": unit.get("learning_objective", ""),
        "cp_reference": unit.get("cp_reference", ""),
        "worked_example": unit.get("worked_example", ""),
        "needs_mapping": False,
        "question_count": len(qs),
        "title": unit["title"],
        "subject": unit["subject"],
        "topic": unit["topic"],
        "original_content": unit["original_content"],
        "questions": qs,
        "foundation_question": unit.get("foundation_question", []),
        "media_urls": {
            "image": unit.get("image_url") or legacy_raw.get("image") or DEFAULT_IMAGE_BY_SUBJECT.get(unit["subject_key"], "/pecahan.png"),
            "audio": unit.get("audio_url") or f"/rekaman-{((slot_id - 1) % 2) + 1}.wav",
        },
        "status": "approved",
    }
    return payload, adapt


def _legacy_11_slot() -> tuple[dict[str, Any], dict[str, str]]:
    qs = [
        ["Mana yang lebih besar antara 1/4 dan 3/4?", ["1/4", "3/4", "Keduanya sama", "0"], 1],
        ["Antara 2/5 dan 4/5, pecahan yang lebih kecil adalah …", ["2/5", "4/5", "5/5", "1"], 0],
        ["Tanda yang tepat untuk membandingkan 3/6 dan 5/6 adalah …", [">", "=", "<", "+"], 2],
        ["Jika pembilang lebih besar saat penyebut sama, nilainya menjadi …", ["Lebih kecil", "Lebih besar", "Sama dengan nol", "Hilang"], 1],
        ["Urutan pecahan dari terkecil antara 4/7, 1/7, dan 3/7 adalah …", ["4/7, 3/7, 1/7", "1/7, 4/7, 3/7", "1/7, 3/7, 4/7", "3/7, 1/7, 4/7"], 2],
        ["Antara 5/8 dan 2/8, manakah yang lebih besar?", ["2/8", "1/8", "Keduanya sama", "5/8"], 3],
        ["Pecahan 3/4 memiliki pembilang bernilai …", ["3", "4", "7", "1"], 0],
        ["Jika dua kue dibagi 8 sama besar, memakan 6 potong berarti lebih banyak daripada memakan …", ["7 potong", "8 potong", "3 potong", "9 potong"], 2],
        ["Pernyataan yang benar tentang 2/3 dan 1/3 adalah …", ["2/3 lebih besar dari 1/3", "1/3 lebih besar dari 2/3", "2/3 sama dengan 1/3", "Tidak bisa dibandingkan"], 0],
        ["Antara 7/10 dan 9/10, manakah yang mendekati 1 utuh?", ["7/10", "9/10", "1/10", "3/10"], 1],
    ]
    payload = {
        "stable_key": "legacy:sd:11",
        "curriculum_version": "KM-2025.1",
        "level": "SD",
        "grade": None,
        "subject_key": "matematika",
        "variant_key": "default",
        "activity_type": "module",
        "module_number": None,
        "exam_after_module": None,
        "learning_objective": "Membandingkan dua pecahan berpenyebut sama (perlu pemetaan kelas guru).",
        "cp_reference": "",
        "worked_example": "Bandingkan 1/4 dan 3/4. Tiga potong lebih banyak daripada satu potong.",
        "needs_mapping": True,
        "question_count": len(qs),
        "title": "Membandingkan Dua Pecahan",
        "subject": "SD · Matematika",
        "topic": "Pecahan",
        "original_content": "Jika penyebut sama, pecahan dengan pembilang lebih besar memiliki nilai lebih besar.",
        "questions": qs,
        "foundation_question": [],
        "media_urls": {"image": "/pecahan.png", "audio": ""},
        "status": "draft_ai",
    }
    adapt = {
        "simplified": "Bandingkan 1/4 dan 3/4. Tiga potong lebih banyak daripada satu potong.",
    }
    return payload, adapt


def _normalize_sd_unit(idx: int, unit: dict[str, Any]) -> tuple[dict[str, Any], dict[str, str]]:
    qs = unit["questions"]
    img = unit.get("image_url") or DEFAULT_IMAGE_BY_SUBJECT.get(unit["subject_key"], "/kelas.webp")
    aud = unit.get("audio_url") or f"/rekaman-{(idx % 2) + 1}.wav"
    payload = {
        "stable_key": unit["stable_key"],
        "curriculum_version": unit.get("curriculum_version", "KM-2025.1"),
        "level": unit.get("level", "SD"),
        "grade": unit["grade"],
        "subject_key": unit["subject_key"],
        "variant_key": unit.get("variant_key", "default"),
        "activity_type": unit.get("activity_type", "module"),
        "module_number": unit.get("module_number"),
        "exam_after_module": unit.get("exam_after_module"),
        "learning_objective": unit.get("learning_objective", ""),
        "cp_reference": unit.get("cp_reference", ""),
        "worked_example": unit.get("worked_example", ""),
        "needs_mapping": bool(unit.get("needs_mapping", False)),
        "question_count": len(qs),
        "title": unit["title"],
        "subject": unit["subject"],
        "topic": unit["topic"],
        "original_content": unit["original_content"],
        "questions": qs,
        "foundation_question": unit.get("foundation_question", []),
        "media_urls": {"image": img, "audio": aud},
        "status": unit.get("status", "approved"),
    }
    return payload, adaptations_dict(unit)


def seed() -> None:
    """Seed schools, demo accounts, 120 SD matrix entries, legacy 1..11, and 896 SD units idempotently."""
    with engine.begin() as c:
        existing_school = first(c, schools)
        school_id = (
            existing_school["id"]
            if existing_school
            else add(c, schools, name="Sekolah Inklusi Pelita (SD & SMP)")
        )
        existing_class = first(c, classes, classes.c.school_id == school_id)
        cl = (
            existing_class["id"]
            if existing_class
            else add(c, classes, school_id=school_id, name="Kelas Inklusif SD & SMP")
        )

        ids: dict[str, int] = {}
        pw = hashed(PASSWORD)
        for ident, name, role in [
            ("admin", "Admin Sekolah", "admin"),
            ("guru", "Ibu Rani", "teacher"),
            ("gpk", "Pak Bayu", "gpk"),
            ("ortu", "Wali Demo", "parent"),
            ("siswa.tunanetra", "Nara", "student"),
            ("siswa.tunarungu", "Arka", "student"),
        ]:
            email = ident + "@eduable.local"
            existing_user = first(c, users, users.c.email == email)
            uid = (
                existing_user["id"]
                if existing_user
                else add(
                    c,
                    users,
                    school_id=school_id,
                    class_id=cl if role == "student" else None,
                    role=role,
                    full_name=name,
                    email=email,
                    password_hash=pw,
                )
            )
            ids[ident] = uid
            if role in ("teacher", "gpk") and not first(
                c, assignments, assignments.c.teacher_id == uid, assignments.c.class_id == cl
            ):
                add(c, assignments, teacher_id=uid, class_id=cl)
            if role == "student":
                if not first(
                    c,
                    consents,
                    consents.c.student_id == uid,
                    consents.c.parent_id == ids["ortu"],
                ):
                    add(
                        c,
                        consents,
                        student_id=uid,
                        parent_id=ids["ortu"],
                        consent_status=True,
                        consented_at=now(),
                    )
                if not first(c, profiles, profiles.c.student_id == uid):
                    add(
                        c,
                        profiles,
                        student_id=uid,
                        visual_settings={
                            **VISUAL,
                            "screen_reader": ident.endswith("tunanetra"),
                        },
                        hearing_settings={
                            **HEARING,
                            "auto_caption": ident.endswith("tunarungu"),
                        },
                    )

        # 1. Upsert all 198 curriculum matrix rows (120 SD + 78 SMP)
        matrix_rows = build_curriculum_matrix()
        existing_matrix_keys = {
            r["stable_key"]: r["id"] for r in rows(c, curriculum_matrix)
        }
        new_matrix = [r for r in matrix_rows if r["stable_key"] not in existing_matrix_keys]
        if new_matrix:
            c.execute(curriculum_matrix.insert(), new_matrix)

        # 2. Prepare materials + track existing rows and adaptations
        captions_path = Path(__file__).with_name("narration.json")
        captions: list[str] = json.loads(captions_path.read_text(encoding="utf-8")) if captions_path.exists() else []
        all_units = build_all_curriculum_units()
        legacy_map = {
            int(u["legacy_id"]): u for u in all_units if u.get("legacy_id") is not None
        }

        existing_materials = rows(c, materials)
        by_stable_key = {
            m["stable_key"]: m for m in existing_materials if m.get("stable_key")
        }
        by_id = {m["id"]: m for m in existing_materials}
        existing_adapt_pairs = {
            (a["material_id"], a["adaptation_type"]) for a in rows(c, adaptations)
        }
        pending_adaptations: list[dict[str, Any]] = []
        demo_scores = [[67, 100], [0, 67]]
        review_ts = now()

        def ensure_unit(
            slot_id: int | None,
            payload: dict[str, Any],
            adapt_map: dict[str, str],
            is_approved: bool,
        ) -> int:
            existing = by_stable_key.get(payload["stable_key"])
            if existing is None and slot_id is not None and slot_id in by_id:
                existing = by_id[slot_id]

            if existing is None:
                mid = add(
                    c,
                    materials,
                    class_id=cl,
                    teacher_id=ids["guru"],
                    **payload,
                )
            else:
                mid = existing["id"]
                c.execute(
                    materials.update()
                    .where(materials.c.id == mid)
                    .values(**payload)
                )

            for typ, body in adapt_map.items():
                if (mid, typ) not in existing_adapt_pairs:
                    pending_adaptations.append(
                        {
                            "material_id": mid,
                            "adaptation_type": typ,
                            "ai_generated_output": body,
                            "teacher_edited_output": body if is_approved else None,
                            "review_status": "approved" if is_approved else "pending",
                            "enabled": True,
                            "reviewed_by": ids["guru"] if is_approved else None,
                            "reviewed_at": review_ts if is_approved else None,
                        }
                    )
                    existing_adapt_pairs.add((mid, typ))
            return mid

        # Preserve exact legacy order for IDs 1..11
        for slot_id in range(1, 11):
            payload, adapt = _normalize_legacy_slot(
                slot_id, legacy_map[slot_id], captions
            )
            mid = ensure_unit(slot_id, payload, adapt, is_approved=True)
            if slot_id <= len(demo_scores):
                for j, name in enumerate(["siswa.tunanetra", "siswa.tunarungu"]):
                    pct = demo_scores[slot_id - 1][j]
                    if pct and not first(
                        c,
                        progress,
                        progress.c.student_id == ids[name],
                        progress.c.material_id == mid,
                    ):
                        add(
                            c,
                            progress,
                            student_id=ids[name],
                            material_id=mid,
                            attempts=1,
                            quiz_score=pct,
                            completion_pct=pct,
                            recommended_next_step=(
                                "Latih konsep dengan contoh konkret."
                                if pct < 100
                                else "Lanjutkan ke materi berikutnya."
                            ),
                        )

        p11, a11 = _legacy_11_slot()
        ensure_unit(11, p11, a11, is_approved=False)

        # Insert remaining 1,642 SD + SMP curriculum units
        remaining_units = [u for u in all_units if u.get("legacy_id") is None]
        for idx, unit in enumerate(remaining_units):
            payload, adapt = _normalize_sd_unit(idx, unit)
            ensure_unit(None, payload, adapt, is_approved=True)

        if pending_adaptations:
            c.execute(adaptations.insert(), pending_adaptations)


if __name__ == "__main__":
    seed()

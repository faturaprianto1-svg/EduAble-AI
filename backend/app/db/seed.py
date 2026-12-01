"""Run explicitly for a fictitious school. Never provisions demo users at normal server startup."""

import json
import os
from pathlib import Path

from app.core.security import hashed
from app.db.content import LESSONS
from app.db.models import (
    HEARING,
    VISUAL,
    adaptations,
    add,
    assignments,
    classes,
    consents,
    engine,
    first,
    materials,
    now,
    profiles,
    progress,
    schools,
    users,
)

PASSWORD = "BelajarDemo!26"


def _timed_caption(text: str) -> str:
    sentences = [s.strip().rstrip(".") + "." for s in text.split(". ") if s.strip()]
    t = 0.0
    lines = []
    for s in sentences:
        dur = max(2.0, round(len(s.split()) * 0.42, 2))
        lines.append(f"[{t:.2f}-{t + dur:.2f}] {s}")
        t = round(t + dur, 2)
    return "\n".join(lines)


def seed():
    with engine.begin() as c:
        if first(c, schools):
            return
        school = add(c, schools, name="Sekolah Inklusi Pelita (SD & SMP)")
        cl = add(c, classes, school_id=school, name="Kelas Inklusif SD & SMP")
        ids = {}
        pw = hashed(PASSWORD)
        for ident, name, role in [
            ("admin", "Admin Sekolah", "admin"),
            ("guru", "Ibu Rani", "teacher"),
            ("gpk", "Pak Bayu", "gpk"),
            ("ortu", "Wali Demo", "parent"),
            ("siswa.tunanetra", "Nara", "student"),
            ("siswa.tunarungu", "Arka", "student"),
        ]:
            uid = add(
                c,
                users,
                school_id=school,
                class_id=cl if role == "student" else None,
                role=role,
                full_name=name,
                email=ident + "@eduable.local",
                password_hash=pw,
            )
            ids[ident] = uid
            if role in ("teacher", "gpk"):
                add(c, assignments, teacher_id=uid, class_id=cl)
            if role == "student":
                add(
                    c,
                    consents,
                    student_id=uid,
                    parent_id=ids["ortu"],
                    consent_status=True,
                    consented_at=now(),
                )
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
        captions = json.loads(Path(__file__).with_name("narration.json").read_text())
        demo_scores = [[67, 100], [0, 67]]
        for i, m in enumerate(LESSONS):
            caption_body = (
                captions[i]
                if i < len(captions)
                else _timed_caption(m["adaptations"]["caption"])
            )
            mid = add(
                c,
                materials,
                class_id=cl,
                teacher_id=ids["guru"],
                **{
                    k: m[k]
                    for k in (
                        "title",
                        "subject",
                        "topic",
                        "original_content",
                        "questions",
                    )
                },
                foundation_question=m.get("foundation_question", []),
                media_urls={
                    "image": m["image"],
                    "audio": f"/rekaman-{(i % 2) + 1}.wav",
                },
                status="approved",
            )
            for typ, body in {**m["adaptations"], "caption": caption_body}.items():
                add(
                    c,
                    adaptations,
                    material_id=mid,
                    adaptation_type=typ,
                    ai_generated_output=body,
                    teacher_edited_output=body,
                    review_status="approved",
                    reviewed_by=ids["guru"],
                    reviewed_at=now(),
                )
            if i < len(demo_scores):
                for j, name in enumerate(["siswa.tunanetra", "siswa.tunarungu"]):
                    pct = demo_scores[i][j]
                    if pct:
                        add(
                            c,
                            progress,
                            student_id=ids[name],
                            material_id=mid,
                            attempts=1,
                            quiz_score=pct,
                            completion_pct=pct,
                            recommended_next_step="Latih konsep dengan contoh konkret."
                            if pct < 100
                            else "Lanjutkan ke materi berikutnya.",
                        )
        mid = add(
            c,
            materials,
            class_id=cl,
            teacher_id=ids["guru"],
            title="Membandingkan Dua Pecahan",
            subject="SD · Matematika",
            topic="Pecahan",
            original_content="Jika penyebut sama, pecahan dengan pembilang lebih besar memiliki nilai lebih besar.",
            questions=[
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
            ],
        )
        add(
            c,
            adaptations,
            material_id=mid,
            adaptation_type="simplified",
            ai_generated_output="Bandingkan 1/4 dan 3/4. Tiga potong lebih banyak daripada satu potong.",
        )


if __name__ == "__main__":
    seed()

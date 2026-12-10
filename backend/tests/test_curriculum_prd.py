"""Regression tests for PRD curriculum hierarchy, exams, publish rules, and idempotency."""

from app.db.models import curriculum_matrix, engine, exam_attempts, materials, progress, rows
from app.db.seed import seed
from conftest import auth

P = "/api/v1"


def _dummy_questions(n: int, prefix: str = "Soal"):
    return [
        [
            f"{prefix} nomor {i + 1} berapakah hasil {i + 1} + 1?",
            [str(i + 1), str(i + 2), str(i + 3), str(i + 4)],
            1,
            f"Karena {i + 1} ditambah 1 sama dengan {i + 2}.",
            i + 1,
        ]
        for i in range(n)
    ]


def test_summary_vs_detail_and_404(client):
    student = auth(client, "siswa.tunanetra")
    summary_list = client.get(P + "/materials?level=SD&grade=4", headers=student).json()
    assert len(summary_list) == 154  # 11 mapel/cabang * (12 modul + UTS + UAS)
    sample = next(m for m in summary_list if m["activity_type"] == "module")
    assert "questions" not in sample
    assert "original_content" not in sample
    assert sample["question_count"] == 12
    assert sample["level"] == "SD"
    assert sample["grade"] == 4

    detail = client.get(P + "/materials/1", headers=student)
    assert detail.status_code == 200
    d = detail.json()
    assert len(d["questions"]) == 12
    assert isinstance(d["original_content"], str) and len(d["original_content"]) > 10
    assert "summary" in d["adaptations"] and "caption" in d["adaptations"]

    assert client.get(P + "/materials/999999", headers=student).status_code == 404


def test_sd_grade_separation_smp_and_empty_filters(client):
    student = auth(client, "siswa.tunarungu")

    sd4 = client.get(P + "/materials?level=SD&grade=4", headers=student).json()
    assert sd4 and all(x["level"] == "SD" and x["grade"] == 4 for x in sd4)

    smp = client.get(P + "/materials?level=SMP", headers=student).json()
    assert len(smp) == 756
    assert {6, 7, 8, 9, 10}.issubset({x["id"] for x in smp})
    assert all(x["level"] == "SMP" and x["grade"] in (7, 8, 9) for x in smp)

    smp7_mat = client.get(
        P + "/materials?level=SMP&grade=7&subject_key=matematika",
        headers=student,
    ).json()
    assert len(smp7_mat) == 14
    assert any(x["id"] == 6 and x["module_number"] == 1 for x in smp7_mat)
    assert (
        len(
            client.get(
                P + "/materials?level=SMP&grade=8&subject_key=prakarya&variant_key=kerajinan",
                headers=student,
            ).json()
        )
        == 14
    )
    assert (
        len(
            client.get(
                P + "/materials?level=SMP&grade=9&subject_key=informatika",
                headers=student,
            ).json()
        )
        == 14
    )

    assert client.get(P + "/materials?level=SD&grade=1&subject_key=koding_ka", headers=student).json() == []
    assert (
        client.get(
            P + "/materials?level=SD&grade=2&subject_key=pendidikan_agama&variant_key=kristen",
            headers=student,
        ).json()
        == []
    )
    assert (
        client.get(
            P + "/materials?level=SMP&grade=7&subject_key=pendidikan_agama&variant_key=kristen",
            headers=student,
        ).json()
        == []
    )


def test_matrix_coverage_and_unmapped_legacy_11(client):
    teacher = auth(client, "guru")
    matrix = client.get(P + "/matrix", headers=teacher).json()
    assert len(matrix) == 198

    published = [r for r in matrix if r["availability_status"] == "published"]
    awaiting = [r for r in matrix if r["availability_status"] == "awaiting_school_source"]
    integrated = [r for r in matrix if r["availability_status"] == "integrated"]
    not_app = [r for r in matrix if r["availability_status"] == "not_applicable"]
    assert (len(published), len(awaiting), len(integrated), len(not_app)) == (118, 72, 2, 6)
    smp_rows = [r for r in matrix if r["level"] == "SMP"]
    assert len(smp_rows) == 78

    for row in published:
        cov = row["coverage"]
        assert cov["published_modules"] == 12
        assert cov["uts_published"] is True
        assert cov["uas_published"] is True
        assert cov["min_questions"] == 12 and cov["max_questions"] == 12

    m11 = client.get(P + "/materials/11", headers=teacher).json()
    assert m11["needs_mapping"] is True
    assert m11["status"] == "draft_ai"
    assert m11["title"] == "Membandingkan Dua Pecahan"


def test_double_seed_idempotency(client):
    with engine.begin() as c:
        before = (
            len(rows(c, materials)),
            len(rows(c, curriculum_matrix)),
        )
    seed()
    with engine.begin() as c:
        after = (
            len(rows(c, materials)),
            len(rows(c, curriculum_matrix)),
        )
    assert before == after == (1653, 198)


def test_two_account_progress_isolation(client):
    nara = auth(client, "siswa.tunanetra")
    arka = auth(client, "siswa.tunarungu")
    mat4_m2 = next(
        x
        for x in client.get(
            P + "/materials?level=SD&grade=4&subject_key=matematika&activity_type=module",
            headers=nara,
        ).json()
        if x["module_number"] == 2
    )
    mid = mat4_m2["id"]
    detail_nara = client.get(P + f"/materials/{mid}", headers=nara).json()
    res = client.post(
        P + f"/materials/{mid}/quiz",
        headers=nara,
        json={"answers": [0] * len(detail_nara["questions"]), "client_submission_id": "iso-nara-1"},
    )
    assert res.status_code == 200

    arka_detail = client.get(P + f"/materials/{mid}", headers=arka).json()
    assert arka_detail["progress"] == {}


def test_publish_question_validation_bounds_and_duplicates(client):
    teacher = auth(client, "guru")
    created = client.post(
        P + "/materials",
        headers=teacher,
        json={
            "class_id": 1,
            "level": "SD",
            "grade": 2,
            "subject_key": "bahasa_inggris",
            "title": "Draft Validasi Soal",
            "subject": "SD · Kelas 2 · Bahasa Inggris",
            "topic": "Greetings",
            "original_content": "Salam pagi adalah Good morning.",
            "questions": _dummy_questions(10, "Awal"),
        },
    ).json()
    mid = created["id"]
    adapt_changes = [
        {"id": a["id"], "enabled": True, "text": "Ringkasan guru."}
        for a in created["adaptations"]
    ]

    def try_publish(questions, extra=None):
        payload = {
            "publish": True,
            "adaptations": adapt_changes,
            "questions": questions,
            **(extra or {}),
        }
        return client.put(P + f"/materials/{mid}/review", headers=teacher, json=payload)

    # Reject 9, 16, empty prompt, duplicate prompt/option, invalid answer key, empty title
    assert try_publish(_dummy_questions(9)).status_code == 422
    assert try_publish(_dummy_questions(16)).status_code == 422
    bad_empty = _dummy_questions(10)
    bad_empty[0][0] = "   "
    assert try_publish(bad_empty).status_code == 422

    bad_dup_prompt = _dummy_questions(10)
    bad_dup_prompt[1][0] = bad_dup_prompt[0][0]
    assert try_publish(bad_dup_prompt).status_code == 422

    bad_dup_opt = _dummy_questions(10)
    bad_dup_opt[0][1] = ["Satu", "satu", "Tiga", "Empat"]
    assert try_publish(bad_dup_opt).status_code == 422

    bad_key = _dummy_questions(10)
    bad_key[0][2] = 9
    assert try_publish(bad_key).status_code == 422
    assert try_publish(_dummy_questions(10), {"title": "   "}).status_code == 422

    # Accept 10 and 15
    assert try_publish(_dummy_questions(10, "Sepuluh")).status_code == 200
    assert try_publish(_dummy_questions(15, "LimaBelas")).status_code == 200

    # Reject out-of-range SMP grade (6 or 10) and conflict on published SMP slot (Kelas 7 Mat Mod 1 = id 6)
    bad_smp = client.post(
        P + "/materials",
        headers=teacher,
        json={
            "class_id": 1,
            "level": "SMP",
            "grade": 6,
            "subject_key": "informatika",
            "title": "Salah Kelas SMP",
            "subject": "SMP · Informatika",
            "topic": "Logika",
            "original_content": "Isi uji validasi kelas SMP.",
        },
    )
    assert bad_smp.status_code == 422

    smp_draft = client.post(
        P + "/materials",
        headers=teacher,
        json={
            "class_id": 1,
            "level": "SMP",
            "grade": 7,
            "subject_key": "matematika",
            "module_number": 1,
            "title": "Duplikat SMP 7 Mat Mod 1",
            "subject": "SMP · Kelas 7 · Matematika",
            "topic": "Aljabar",
            "original_content": "Uji konflik modul SMP.",
            "questions": _dummy_questions(10, "SMP"),
        },
    ).json()
    conflict_res = client.put(
        P + f"/materials/{smp_draft['id']}/review",
        headers=teacher,
        json={
            "level": "SMP",
            "grade": 7,
            "subject_key": "matematika",
            "module_number": 1,
            "publish": True,
            "adaptations": [
                {"id": a["id"], "enabled": True, "text": "Ringkasan guru."}
                for a in smp_draft["adaptations"]
            ],
            "questions": _dummy_questions(10, "SMPPub"),
        },
    )
    assert conflict_res.status_code == 409

    # Valid SMP publish on empty muatan_lokal grade 8 slot succeeds
    valid_smp = client.put(
        P + f"/materials/{smp_draft['id']}/review",
        headers=teacher,
        json={
            "level": "SMP",
            "grade": 8,
            "subject_key": "muatan_lokal",
            "variant_key": "daerah",
            "module_number": 1,
            "publish": True,
            "adaptations": [
                {"id": a["id"], "enabled": True, "text": "Ringkasan guru mulok SMP."}
                for a in smp_draft["adaptations"]
            ],
            "questions": _dummy_questions(10, "MulokSMP"),
        },
    )
    assert valid_smp.status_code == 200
    assert valid_smp.json()["level"] == "SMP" and valid_smp.json()["grade"] == 8


def test_uts_uas_exam_separation_and_idempotent_submission(client):
    student = auth(client, "siswa.tunarungu")
    uts_list = client.get(
        P + "/materials?level=SD&grade=4&subject_key=matematika&activity_type=uts",
        headers=student,
    ).json()
    assert len(uts_list) == 1
    uts_id = uts_list[0]["id"]

    with engine.begin() as c:
        prog_before = len(rows(c, progress))

    sub_payload = {"answers": [3] * 12, "client_submission_id": "uts-sub-001"}
    r1 = client.post(P + f"/materials/{uts_id}/quiz", headers=student, json=sub_payload)
    assert r1.status_code == 200
    d1 = r1.json()
    assert d1["attempts"] == 1
    assert isinstance(d1["weak_modules"], list)

    # Re-submitting same client_submission_id returns duplicate=True and creates no 2nd attempt
    r2 = client.post(P + f"/materials/{uts_id}/quiz", headers=student, json=sub_payload)
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["duplicate"] is True
    assert d2["attempts"] == 1

    with engine.begin() as c:
        assert len(rows(c, progress)) == prog_before
        attempts_rows = rows(c, exam_attempts, exam_attempts.c.lesson_id == uts_id)
        assert len(attempts_rows) == 1


def test_reinforcement_use_main_unlocks_full_questions(client):
    student = auth(client, "siswa.tunarungu")
    me = client.get(P + "/auth/me", headers=student).json()
    with engine.begin() as c:
        mat1 = next(
            m
            for m in rows(c, materials)
            if m.get("grade") == 4 and m.get("subject_key") == "matematika" and m.get("module_number") == 1
        )
        mid = mat1["id"]
        foundation = mat1["foundation_question"]
        foundation_answers = [foundation[2], *[q[2] for q in mat1["questions"] if q[0] != foundation[0]][:len(mat1["questions"]) - 1]]
        correct_main_answers = [q[2] for q in mat1["questions"]]
        c.execute(
            progress.insert().values(
                student_id=me["id"],
                material_id=mid,
                completion_pct=30,
                quiz_score=30,
                attempts=1,
                approved_level="foundation",
                review_status="approved",
            )
        )

    detail = client.get(P + f"/materials/{mid}", headers=student).json()
    assert detail["reinforcement"] is True
    assert len(detail["questions"]) == 12
    assert len(detail["main_questions"]) == 12

    # A previous three-question payload cannot complete the current exercise.
    assert client.post(P + f"/materials/{mid}/quiz", headers=student,
                       json={"answers": foundation_answers[:3]}).status_code == 422
    r_found = client.post(
        P + f"/materials/{mid}/quiz",
        headers=student,
        json={"answers": foundation_answers, "client_submission_id": "rf-1"},
    )
    assert r_found.status_code == 200
    assert r_found.json()["score"] == 100

    r_main = client.post(
        P + f"/materials/{mid}/quiz",
        headers=student,
        json={"answers": correct_main_answers, "use_main": True, "client_submission_id": "main-1"},
    )
    assert r_main.status_code == 200
    assert r_main.json()["score"] == 100

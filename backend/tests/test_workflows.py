import io
import wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from app.core.pii_sanitizer import clean
from app.db.models import add, classes, consents, engine, materials
from app.services.tts.provider import synthesize
from conftest import auth

P = "/api/v1"


def test_role_and_class_scope(client):
    teacher = auth(client, "guru")
    student = auth(client, "siswa.tunanetra")
    assert client.get(P + "/materials").status_code == 401
    assert client.get(P + "/admin", headers=teacher).status_code == 403
    assert client.get(P + "/dashboard", headers=student).status_code == 403
    with engine.begin() as c:
        cl = add(c, classes, school_id=1, name="Kelas lain")
        mid = add(
            c,
            materials,
            class_id=cl,
            teacher_id=2,
            title="Materi kelas lain",
            subject="IPA",
            topic="Air",
            original_content="Air.",
            status="approved",
        )
    for actor in (teacher, student):
        assert client.get(P + f"/materials/{mid}", headers=actor).status_code == 404
        assert not any(
            x["id"] == mid for x in client.get(P + "/materials", headers=actor).json()
        )


def test_publication_and_withdrawal(client):
    teacher = auth(client, "guru")
    student = auth(client, "siswa.tunanetra")
    r = client.post(
        P + "/materials",
        headers=teacher,
        json=dict(
            class_id=1,
            title="Air hujan",
            subject="IPA",
            topic="Hujan",
            original_content="Hujan turun dari awan.",
            transcript="[0.00-3.00] Hujan turun.",
        ),
    )
    assert r.status_code == 200, r.text
    m = r.json()
    mid = m["id"]
    assert all(x["review_status"] == "pending" for x in m["adaptations"])
    assert client.get(P + f"/materials/{mid}", headers=student).status_code == 404
    data = {
        "publish": True,
        "adaptations": [
            {
                "id": x["id"],
                "enabled": x["adaptation_type"] != "summary",
                "text": "Versi guru.",
            }
            for x in m["adaptations"]
        ],
    }
    assert (
        client.put(
            P + f"/materials/{mid}/review", headers=teacher, json=data
        ).status_code
        == 200
    )
    out = client.get(P + f"/materials/{mid}", headers=student).json()
    assert out["adaptations"] == {"caption": "Versi guru.", "simplified": "Versi guru."}
    data["publish"] = False
    client.put(P + f"/materials/{mid}/review", headers=teacher, json=data)
    assert client.get(P + f"/materials/{mid}", headers=student).status_code == 404


def test_parent_gate_and_child_scope(client):
    parent = auth(client, "ortu")
    student = auth(client, "siswa.tunanetra")
    teacher = auth(client, "guru")
    sid = client.get(P + "/auth/me", headers=student).json()["id"]
    assert (
        client.put(
            P + f"/consent/{sid}", headers=parent, json={"active": False}
        ).status_code
        == 200
    )
    assert client.get(P + "/materials", headers=student).status_code == 403
    assert (
        client.post(
            P + "/materials/1/quiz", headers=student, json={"answers": [0] * 12}
        ).status_code
        == 403
    )
    assert client.get(P + f"/profiles/{sid}", headers=teacher).status_code == 403
    assert client.get(P + "/reports", headers=parent).json() == []
    client.put(P + f"/consent/{sid}", headers=parent, json={"active": True})
    changed = client.put(
        P + f"/profiles/{sid}",
        headers=parent,
        json={"speech_rate": 1.25, "hearing_settings": {"auto_caption": True}},
    )
    assert changed.json()["speech_rate"] == 1.25
    with engine.begin() as c:
        c.execute(consents.delete().where(consents.c.student_id == sid))
    assert (
        client.put(
            P + f"/consent/{sid}", headers=parent, json={"active": True}
        ).status_code
        == 403
    )


def test_quiz_recommendation_share_and_ppi(client):
    student = auth(client, "siswa.tunanetra")
    teacher = auth(client, "guru")
    parent = auth(client, "ortu")
    m = client.get(P + "/materials/1", headers=student).json()
    assert len(m["questions"]) == 12
    assert all(len(x) == 2 and len(x[1]) == 4 for x in m["questions"])
    bank = client.get(P + "/materials/1", headers=teacher).json()["questions"]
    wrong_answers = [(q[2] + 1) % len(q[1]) for q in bank]
    assert (
        client.post(
            P + "/materials/1/quiz", headers=student, json={"answers": wrong_answers}
        ).json()["score"]
        == 0
    )
    assert not client.get(P + "/materials/1", headers=student).json()["progress"][
        "recommendation"
    ]
    p = next(
        x
        for x in client.get(P + "/dashboard", headers=teacher).json()["paths"]
        if x["name"] == "Nara" and x["material_id"] == 1
    )
    client.put(
        P + "/adaptive/" + str(p["id"]),
        headers=teacher,
        json={"text": "Ulangi bersama guru."},
    )
    assert (
        client.get(P + "/materials/1", headers=student).json()["progress"][
            "recommendation"
        ]
        == "Ulangi bersama guru."
    )
    client.post(
        P + "/reports/" + str(p["student_id"]),
        headers=teacher,
        json={"body": "Sudah berlatih."},
    )
    assert (
        client.get(P + "/reports", headers=parent).json()[0]["body"]
        == "Sudah berlatih."
    )
    plan = client.post(P + "/ppi/" + str(p["student_id"]), headers=teacher).json()
    assert plan["status"] == "draft_ai" and "Nara" not in str(plan["ai_draft"])
    assert client.put(
        P + "/ppi/" + str(plan["id"]),
        headers=teacher,
        json={**plan["ai_draft"], "approved": True},
    ).json()["approved_content"]
    assert client.get(P + "/ppi", headers=student).status_code == 403


def test_scoped_assistant_and_literacy(client):
    s = auth(client, "siswa.tunarungu")
    for q, ok in [
        ("Apa itu pecahan?", True),
        ("Bagaimana cara bermain sepak bola?", False),
    ]:
        r = client.post(P + "/materials/1/assistant", headers=s, json={"question": q})
        assert r.json()["grounded"] == ok, r.json()
    assert (
        client.post(
            P + "/literacy/1", headers=s, json={"phase": "post", "answer": 0}
        ).status_code
        == 409
    )
    for phase in ("pre", "post"):
        assert (
            client.post(
                P + "/literacy/1", headers=s, json={"phase": phase, "answer": 0}
            ).json()["score"]
            == 100
        )
    assert client.get(P + "/literacy", headers=s).json()[0]["attempt"]["completed_at"]


def test_pii():
    out = clean(
        "Nara Putri, Nara, anak@sekolah.id, +62 812 3456 7890", ["Nara Putri", "Nara"]
    )
    assert all(x not in out for x in ["Nara", "Putri", "@", "812"])


def test_audio_cache_range_and_auth(client):
    s = auth(client, "siswa.tunanetra")
    t = auth(client, "guru")

    def post(text):
        return client.post(
            P + "/tts/synthesize", headers=s, json={"text": text, "material_id": 1}
        )

    a = post("Bagian sama besar.").json()
    b = post("Bagian   sama besar.").json()
    assert a["cache_key"] == b["cache_key"] and b["cached"] and a["duration_sec"] > 0
    r = client.get(a["audio_url"], headers=s)
    assert r.headers["content-type"] == "audio/wav"
    assert wave.open(io.BytesIO(r.content)).getframerate() == 24000
    assert (
        client.get(a["audio_url"], headers={**s, "Range": "bytes=0-43"}).status_code
        == 206
    )
    assert client.get(a["audio_url"], headers=t).status_code == 404


def test_parallel_cache(client):
    def render(_):
        return synthesize("Baca ulang untuk uji paralel.", 1, "af_heart", "a")

    with ThreadPoolExecutor(max_workers=6) as pool:
        values = list(pool.map(render, range(6)))
    assert len({v["cache_key"] for v in values}) == 1
    assert sum(not v["cached"] for v in values) <= 1


def test_new_child_waits_for_consent(client):
    admin = auth(client, "admin")
    p = auth(client, "ortu")
    body = dict(
        role="student",
        name="Siswa Fiktif",
        email="baru@demo.local",
        password="SandiDemo123",
        parent_id=4,
        class_id=1,
    )
    r = client.post(P + "/admin/users", headers=admin, json=body)
    assert r.status_code == 200
    s = {
        "Authorization": "Bearer "
        + client.post(P + "/auth/login", json=body).json()["token"]
    }
    assert client.get(P + "/materials", headers=s).status_code == 403
    client.put(P + f"/consent/{r.json()['id']}", headers=p, json={"active": True})
    assert client.get(P + "/materials", headers=s).status_code == 200


def test_approved_difficulty_and_stale_review(client):
    teacher = auth(client, "guru")
    student = auth(client, "siswa.tunanetra")
    d = client.get(P + "/dashboard", headers=teacher).json()
    p = next(x for x in d["paths"] if x["material_id"] == 1 and x["name"] == "Nara")
    assert (
        client.put(
            P + f"/adaptive/{p['id']}", headers=teacher, json={"level": "foundation"}
        ).status_code
        == 200
    )
    lesson = client.get(P + "/materials/1", headers=student).json()
    assert lesson["reinforcement"] and len(lesson["questions"]) == 12
    teacher_lesson = client.get(P + "/materials/1", headers=teacher).json()
    bank = [teacher_lesson["foundation_question"], *teacher_lesson["questions"]]
    keys = {q[0]: q[2] for q in bank if q}
    answers = [keys[q[0]] for q in lesson["questions"]]
    response = client.post(
        P + "/materials/1/quiz", headers=student, json={"answers": answers}
    )
    assert response.json()["score"] == 100
    m = client.get(P + "/materials/3", headers=teacher).json()
    review = {
        "expected_updated_at": m["updated_at"],
        "publish": True,
        "adaptations": [
            {"id": x["id"], "text": "Teks sudah dikoreksi.", "enabled": True}
            for x in m["adaptations"]
        ],
    }
    assert (
        client.put(P + "/materials/3/review", headers=teacher, json=review).status_code
        == 200
    )
    assert (
        client.put(P + "/materials/3/review", headers=teacher, json=review).status_code
        == 409
    )


def test_media_approval_and_quota(client):
    import base64

    from PIL import Image

    im = io.BytesIO()
    Image.new("RGB", (8, 8)).save(im, format="PNG")
    image = "data:image/png;base64," + base64.b64encode(im.getvalue()).decode()
    teacher = auth(client, "guru")
    student = auth(client, "siswa.tunanetra")
    r = client.post(
        P + "/materials",
        headers=teacher,
        json={
            "class_id": 1,
            "title": "Bentuk",
            "topic": "Bangun datar",
            "subject": "Matematika",
            "original_content": "Persegi memiliki empat sisi.",
            "image": image,
        },
    )
    assert r.status_code == 200
    m = r.json()
    url = m["media_urls"]["image"]
    assert client.get(url, headers=student).status_code == 404
    assert client.get(url, headers=teacher).content == im.getvalue()
    client.put(
        P + f"/materials/{m['id']}/review",
        headers=teacher,
        json={
            "publish": True,
            "adaptations": [
                {"id": x["id"], "text": "Persegi hitam.", "enabled": True}
                for x in m["adaptations"]
            ],
        },
    )
    assert client.get(url, headers=student).content == im.getvalue()
    for _ in range(12):
        assert (
            client.post(
                P + "/materials/1/assistant",
                headers=student,
                json={"question": "Apa itu pecahan?"},
            ).status_code
            == 200
        )
    assert (
        client.post(
            P + "/materials/1/assistant",
            headers=student,
            json={"question": "Apa itu pecahan?"},
        ).status_code
        == 429
    )

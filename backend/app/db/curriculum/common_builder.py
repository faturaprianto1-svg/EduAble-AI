"""Shared builders and strict quality validators for EduAble AI SD curriculum."""

from __future__ import annotations

import hashlib
import random
from typing import Any


def _seeded_rng(seed_str: str) -> random.Random:
    digest = hashlib.sha256(seed_str.encode("utf-8")).hexdigest()
    return random.Random(int(digest[:16], 16))


def shuffle_question(
    prompt: str,
    correct_answer: str,
    distractors: list[str],
    explanation: str,
    seed_key: str,
    source_module: int | None = None,
) -> list[Any]:
    """Assemble a 4-option MCQ with deterministically shuffled choices."""
    clean_correct = str(correct_answer).strip()
    seen = {clean_correct.lower()}
    opts = [clean_correct]
    for d in distractors:
        cand = str(d).strip()
        if cand and cand.lower() not in seen:
            seen.add(cand.lower())
            opts.append(cand)
        if len(opts) == 4:
            break
    if len(opts) < 4:
        raise ValueError(f"Kurang dari 4 opsi unik untuk soal: {prompt}")
    rng = _seeded_rng(seed_key + "::" + prompt)
    rng.shuffle(opts)
    key = opts.index(clean_correct)
    item: list[Any] = [prompt.strip(), opts, key, explanation.strip()]
    if source_module is not None:
        item.append(source_module)
    return item


def build_conceptual_unit_questions(
    module_spec: dict[str, Any],
    sibling_specs: list[dict[str, Any]],
    grade: int,
    subject_name: str,
    level: str = "SD",
) -> tuple[list[list[Any]], list[list[Any]], list[list[Any]]]:
    """
    Build 12 distinct module MCQs plus separate UTS (2 Qs) and UAS (1 Q) fresh items
    from curated module concept tuples & scenarios.
    """
    mod_num = module_spec["module_number"]
    title = module_spec["title"]
    concepts: list[tuple[str, str, str, list[str]]] = module_spec["concepts"]
    # concepts item: (term_or_focus, true_statement, real_example, [wrong1, wrong2, wrong3])
    authored: list[dict[str, Any]] = module_spec.get("extra_mcqs", [])

    other_concepts = [
        c
        for sib in sibling_specs
        if sib["module_number"] != mod_num
        for c in sib["concepts"]
    ]
    seed_base = f"{level}:{grade}:{subject_name}:{mod_num}"
    module_qs: list[list[Any]] = []
    used_prompts: set[str] = set()

    def add_unique(q_list: list[list[Any]], item: list[Any]):
        p = item[0].strip().lower()
        if p in used_prompts:
            return False
        used_prompts.add(p)
        q_list.append(item)
        return True

    # 1. Include any hand-authored contextual questions first
    for idx, aq in enumerate(authored):
        item = shuffle_question(
            aq["prompt"],
            aq["answer"],
            aq["distractors"],
            aq["explanation"],
            f"{seed_base}:authored:{idx}",
        )
        add_unique(module_qs, item)

    # 2. Generate concept understanding, example application, and statement truth checks
    for c_idx, (term, truth, example, wrongs) in enumerate(concepts):
        if len(module_qs) >= 12:
            break
        q1 = shuffle_question(
            f"Dalam materi {title}, pernyataan yang benar mengenai {term} adalah …",
            truth,
            wrongs,
            f"Pembahasan: {truth}",
            f"{seed_base}:c1:{c_idx}",
        )
        add_unique(module_qs, q1)

        if len(module_qs) >= 12:
            break
        sibling_examples = [oc[2] for oc in other_concepts if oc[2] != example]
        rng = _seeded_rng(f"{seed_base}:ex:{c_idx}")
        rng.shuffle(sibling_examples)
        distractor_exs = sibling_examples[:3]
        if len(distractor_exs) == 3:
            q2 = shuffle_question(
                f"Manakah contoh nyata yang tepat untuk menerapkan {term}?",
                example,
                distractor_exs,
                f"Contoh yang tepat: {example} Karena itu sesuai dengan konsep {term}.",
                f"{seed_base}:c2:{c_idx}",
            )
            add_unique(module_qs, q2)

    # 3. Term identification from description
    for c_idx, (term, truth, example, wrongs) in enumerate(concepts):
        if len(module_qs) >= 12:
            break
        other_terms = list(
            dict.fromkeys(
                [oc[0] for oc in concepts + other_concepts if oc[0].lower() != term.lower()]
            )
        )
        rng = _seeded_rng(f"{seed_base}:id:{c_idx}")
        rng.shuffle(other_terms)
        if len(other_terms) >= 3:
            q3 = shuffle_question(
                f'Keterangan "{truth}" berkaitan langsung dengan konsep …',
                term,
                other_terms[:3],
                f"Keterangan tersebut menjelaskan {term}.",
                f"{seed_base}:c3:{c_idx}",
            )
            add_unique(module_qs, q3)

    # 4. Misconception identification ("manakah yang TIDAK tepat")
    for c_idx, (term, truth, example, wrongs) in enumerate(concepts):
        if len(module_qs) >= 12:
            break
        other_truths = [
            oc[1] for oc in concepts + other_concepts if oc[1] != truth and oc[0] != term
        ]
        rng = _seeded_rng(f"{seed_base}:misc:{c_idx}")
        rng.shuffle(other_truths)
        if len(other_truths) >= 2 and wrongs:
            q4 = shuffle_question(
                f"Pada topik {title}, pernyataan berikut yang KELIRU dan perlu diperbaiki adalah …",
                wrongs[0],
                [truth, other_truths[0], other_truths[1]],
                f"Yang benar adalah: {truth}",
                f"{seed_base}:c4:{c_idx}",
            )
            add_unique(module_qs, q4)

    if len(module_qs) < 12:
        raise ValueError(
            f"Modul {seed_base} hanya menghasilkan {len(module_qs)} soal (<12)."
        )
    module_qs = module_qs[:12]

    # Separate fresh questions for UTS (2 Qs) & UAS (1 Q) targeting this module's objectives
    uts_pool: list[list[Any]] = []
    if mod_num <= 6:
        for idx, (term, truth, example, wrongs) in enumerate(concepts[:3]):
            item = shuffle_question(
                f"[Uji {title}] Mengapa kita perlu memahami {term} dalam belajar di kelas {grade}?",
                truth,
                wrongs,
                f"Tujuan {module_spec['objective']}: {truth}",
                f"{seed_base}:uts:{idx}",
                source_module=mod_num,
            )
            if item[0].lower() not in used_prompts:
                used_prompts.add(item[0].lower())
                uts_pool.append(item)
            if len(uts_pool) == 2:
                break
        if len(uts_pool) < 2 and len(concepts) >= 2:
            t, tr, ex, wr = concepts[1]
            extra_item = shuffle_question(
                f"[Evaluasi Modul {mod_num}] Penerapan {t} yang benar adalah …",
                ex,
                [oc[2] for oc in other_concepts[:3]],
                f"Penerapan {t}: {ex}",
                f"{seed_base}:uts:fallback",
                source_module=mod_num,
            )
            if extra_item[0].lower() not in used_prompts:
                used_prompts.add(extra_item[0].lower())
                uts_pool.append(extra_item)

    c_candidates = list(reversed(concepts))
    uas_item = None
    for idx_u, c_cand in enumerate(c_candidates):
        cand_q = shuffle_question(
            f"[Evaluasi Akhir Modul {mod_num}: {title}] Manakah simpulan utama tentang {c_cand[0]}?",
            c_cand[1],
            c_cand[3] if len(c_cand[3]) >= 3 else [oc[1] for oc in other_concepts if oc[1] != c_cand[1]][:3],
            f"Rangkuman Modul {mod_num} ({title}): {c_cand[1]}",
            f"{seed_base}:uas:{idx_u}",
            source_module=mod_num,
        )
        if cand_q[0].lower() not in used_prompts:
            used_prompts.add(cand_q[0].lower())
            uas_item = cand_q
            break
    if uas_item is None:
        c0 = concepts[-1]
        uas_item = shuffle_question(
            f"[Evaluasi Akhir Tahun Modul {mod_num}] Penerapan terbaik konsep {c0[0]} adalah …",
            c0[2],
            [oc[2] for oc in other_concepts if oc[2] != c0[2]][:3],
            f"Penerapan Modul {mod_num} ({title}): {c0[2]}",
            f"{seed_base}:uas:alt",
            source_module=mod_num,
        )
    return module_qs, uts_pool[:2], [uas_item]


def build_pair_from_specs(
    *,
    grade: int,
    subject_key: str,
    subject_name: str,
    variant_key: str = "default",
    variant_label: str = "",
    cp_reference: str,
    module_specs: list[dict[str, Any]],
    legacy_overrides: dict[int, dict[str, Any]] | None = None,
    level: str = "SD",
) -> list[dict[str, Any]]:
    """Compile 12 modules + 1 UTS + 1 UAS from curated syllabus specs and run validator."""
    assert len(module_specs) == 12, f"{subject_key} kelas {grade}: harus tepat 12 modul"
    legacy_overrides = legacy_overrides or {}
    units: list[dict[str, Any]] = []
    uts_questions: list[list[Any]] = []
    uas_questions: list[list[Any]] = []

    for spec in module_specs:
        m_num = spec["module_number"]
        mod_qs, uts_q, uas_q = build_conceptual_unit_questions(
            spec, module_specs, grade, f"{subject_name}:{variant_key}", level=level
        )
        override = legacy_overrides.get(m_num)
        if override:
            qs_final = override["questions"]
            paragraphs = override["paragraphs"]
            summary_text = override["summary_text"]
            simplified_text = override["simplified_text"]
            worked_example = override["worked_example"]
            legacy_id = override["legacy_id"]
            image_url = override.get("image_url", "")
            audio_url = override.get("audio_url", "")
            title = override.get("title", spec["title"])
            topic = override.get("topic", spec["topic"])
        else:
            qs_final = mod_qs
            paragraphs = spec["paragraphs"]
            summary_text = spec["summary"]
            simplified_text = spec["simplified"]
            worked_example = spec["worked_example"]
            legacy_id = None
            image_url = ""
            audio_url = ""
            title = spec["title"]
            topic = spec["topic"]

        units.append(
            build_module_record(
                grade=grade,
                subject_key=subject_key,
                subject_name=subject_name,
                variant_key=variant_key,
                variant_label=variant_label,
                module_number=m_num,
                title=title,
                topic=topic,
                learning_objective=spec["objective"],
                cp_reference=cp_reference,
                paragraphs=paragraphs,
                worked_example=worked_example,
                summary_text=summary_text,
                simplified_text=simplified_text,
                questions=qs_final,
                legacy_id=legacy_id,
                image_url=image_url,
                audio_url=audio_url,
                level=level,
            )
        )
        if not override:
            units[-1]["animation_concepts"] = [
                [term, explanation, example]
                for term, explanation, example, _ in spec["concepts"]
            ]
        uts_questions.extend(uts_q)
        uas_questions.extend(uas_q)

    units.append(
        build_exam_record(
            grade=grade,
            subject_key=subject_key,
            subject_name=subject_name,
            variant_key=variant_key,
            variant_label=variant_label,
            activity_type="uts",
            cp_reference=cp_reference,
            questions=uts_questions,
            level=level,
        )
    )
    units.append(
        build_exam_record(
            grade=grade,
            subject_key=subject_key,
            subject_name=subject_name,
            variant_key=variant_key,
            variant_label=variant_label,
            activity_type="uas",
            cp_reference=cp_reference,
            questions=uas_questions,
            level=level,
        )
    )
    validate_pair_package(units, f"{level} Kelas {grade} {subject_name} ({variant_key})")
    return units


def make_specs_from_compact(
    code_prefix: str,
    grade: int,
    compact_rows: list[
        tuple[
            str,  # title
            str,  # topic
            str,  # objective_body
            str,  # intro_detail
            str,  # worked_example
            list[tuple[str, str, str, list[str]]],  # concepts
        ]
    ],
    level: str = "SD",
) -> list[dict[str, Any]]:
    """Expand 12 compact authored syllabus rows into full module_spec dicts."""
    specs: list[dict[str, Any]] = []
    for idx, (title, topic, obj_body, intro_detail, worked_ex, concepts) in enumerate(
        compact_rows, start=1
    ):
        fact_lines = " ".join(c[1] for c in concepts[:3])
        example_lines = " ".join(c[2] for c in concepts[:2])
        specs.append(
            {
                "module_number": idx,
                "title": title,
                "topic": topic,
                "objective": f"{code_prefix}-{grade}-{idx:02d}: {obj_body}",
                "paragraphs": [
                    f"{title} membahas topik {topic} untuk siswa Kelas {grade} {level}. {intro_detail}",
                    fact_lines,
                    f"Dalam kegiatan sehari-hari, siswa dapat mengamati penerapannya seperti berikut. {example_lines}",
                ],
                "worked_example": worked_ex,
                "summary": f"{title}: {concepts[0][1]} {concepts[1][1]}",
                "simplified": f"Topik: {title}. Inti belajar: {concepts[0][1]} Contoh: {concepts[0][2]}",
                "concepts": concepts,
            }
        )
    return specs


def legacy_slot_override(slot_id: int, worked_example: str, explain_topic: str) -> dict[str, Any]:
    """Build a legacy_overrides dict preserving legacy LESSONS[slot_id - 1] ID, content, and MCQs."""
    from app.db.content import LESSONS as LEGACY_LESSONS

    leg = LEGACY_LESSONS[slot_id - 1]
    qs = []
    for q in leg["questions"]:
        expl = q[3] if len(q) >= 4 else f"Pembahasan: {q[1][q[2]]} adalah jawaban yang benar mengenai {explain_topic}."
        qs.append([q[0], q[1], q[2], expl])
    return {
        "legacy_id": slot_id,
        "title": leg["title"],
        "topic": leg["topic"],
        "image_url": leg.get("image", ""),
        "audio_url": f"/rekaman-{((slot_id - 1) % 2) + 1}.wav",
        "paragraphs": [leg["original_content"]],
        "summary_text": leg["adaptations"]["summary"],
        "simplified_text": leg["adaptations"]["simplified"],
        "worked_example": worked_example,
        "questions": qs,
    }


def build_module_record(
    *,
    grade: int,
    subject_key: str,
    subject_name: str,
    variant_key: str = "default",
    variant_label: str = "",
    module_number: int,
    title: str,
    topic: str,
    learning_objective: str,
    cp_reference: str,
    paragraphs: list[str],
    worked_example: str,
    summary_text: str,
    simplified_text: str,
    questions: list[list[Any]],
    legacy_id: int | None = None,
    image_url: str = "",
    audio_url: str = "",
    level: str = "SD",
) -> dict[str, Any]:
    prefix = f"{level} · Kelas {grade} · {subject_name}"
    if variant_label:
        prefix += f" ({variant_label})"
    stable_key = f"KM-2025.1:{level}:{grade}:{subject_key}:{variant_key}:module:{module_number:02d}"
    orig = "\n\n".join(p.strip() for p in paragraphs if p.strip())
    q0 = questions[0]
    foundation_q = [q0[0], q0[1], q0[2]]
    return {
        "legacy_id": legacy_id,
        "stable_key": stable_key,
        "curriculum_version": "KM-2025.1",
        "level": level,
        "grade": grade,
        "subject_key": subject_key,
        "variant_key": variant_key,
        "activity_type": "module",
        "module_number": module_number,
        "exam_after_module": None,
        "learning_objective": learning_objective,
        "cp_reference": cp_reference,
        "worked_example": worked_example,
        "title": title,
        "subject": prefix,
        "topic": topic,
        "original_content": orig,
        "image_url": image_url,
        "audio_url": audio_url,
        "questions": questions,
        "question_count": len(questions),
        "foundation_question": foundation_q,
        "adaptations": [
            {
                "id": module_number * 100 + 1,
                "adaptation_type": "summary",
                "ai_generated_output": summary_text,
                "teacher_edited_output": summary_text,
                "enabled": True,
                "review_status": "approved",
            },
            {
                "id": module_number * 100 + 2,
                "adaptation_type": "simplified",
                "ai_generated_output": simplified_text,
                "teacher_edited_output": simplified_text,
                "enabled": True,
                "review_status": "approved",
            },
        ],
        "status": "approved",
        "needs_mapping": False,
    }


def build_exam_record(
    *,
    grade: int,
    subject_key: str,
    subject_name: str,
    variant_key: str = "default",
    variant_label: str = "",
    activity_type: str,  # "uts" | "uas"
    cp_reference: str,
    questions: list[list[Any]],
    level: str = "SD",
) -> dict[str, Any]:
    prefix = f"{level} · Kelas {grade} · {subject_name}"
    if variant_label:
        prefix += f" ({variant_label})"
    after_mod = 6 if activity_type == "uts" else 12
    exam_name = (
        f"UTS Semester 1: {subject_name} Kelas {grade}"
        if activity_type == "uts"
        else f"UAS Akhir Tahun: {subject_name} Kelas {grade}"
    )
    if variant_label:
        exam_name += f" ({variant_label})"
    scope_desc = (
        "Ujian Tengah Semester ini menguji dua butir tujuan belajar dari masing-masing Modul 1 sampai 6."
        if activity_type == "uts"
        else "Ujian Akhir Semester ini menguji satu butir kumulatif dari seluruh Modul 1 sampai 12."
    )
    return {
        "legacy_id": None,
        "stable_key": f"KM-2025.1:{level}:{grade}:{subject_key}:{variant_key}:{activity_type}",
        "curriculum_version": "KM-2025.1",
        "level": level,
        "grade": grade,
        "subject_key": subject_key,
        "variant_key": variant_key,
        "activity_type": activity_type,
        "module_number": None,
        "exam_after_module": after_mod,
        "learning_objective": scope_desc,
        "cp_reference": cp_reference,
        "worked_example": "Baca setiap pertanyaan ujian dengan tenang. Gunakan pembaca soal jika perlu, lalu kirim jawaban satu kali setelah seluruh 12 soal terisi.",
        "title": exam_name,
        "subject": prefix,
        "topic": "Ujian Tengah Semester" if activity_type == "uts" else "Ujian Akhir Semester",
        "original_content": (
            f"{exam_name} disusun untuk mengukur ketercapaian tujuan belajar {subject_name} "
            f"Kelas {grade} {level}.\n\n{scope_desc} Skor ujian dicatat terpisah dari progres modul agar kamu dan guru dapat memetakan topik yang perlu diperkuat."
        ),
        "image_url": "",
        "audio_url": "",
        "questions": questions,
        "question_count": len(questions),
        "foundation_question": [],
        "adaptations": [
            {
                "id": after_mod * 1000 + 1,
                "adaptation_type": "summary",
                "ai_generated_output": scope_desc,
                "teacher_edited_output": scope_desc,
                "enabled": True,
                "review_status": "approved",
            },
            {
                "id": after_mod * 1000 + 2,
                "adaptation_type": "simplified",
                "ai_generated_output": f"{exam_name}. Jawab 12 soal dengan cermat.",
                "teacher_edited_output": f"{exam_name}. Jawab 12 soal dengan cermat.",
                "enabled": True,
                "review_status": "approved",
            },
        ],
        "status": "approved",
        "needs_mapping": False,
    }


def validate_pair_package(units: list[dict[str, Any]], label: str):
    mods = [u for u in units if u["activity_type"] == "module"]
    uts = [u for u in units if u["activity_type"] == "uts"]
    uas = [u for u in units if u["activity_type"] == "uas"]
    assert len(mods) == 12, f"{label}: expected 12 modules, got {len(mods)}"
    assert [m["module_number"] for m in mods] == list(range(1, 13)), f"{label}: module order invalid"
    assert len(uts) == 1 and uts[0]["exam_after_module"] == 6, f"{label}: missing/misplaced UTS"
    assert len(uas) == 1 and uas[0]["exam_after_module"] == 12, f"{label}: missing/misplaced UAS"
    for u in units:
        assert len(u["original_content"].strip()) >= 80, f"{u['stable_key']}: empty/short content"
        assert u["learning_objective"].strip(), f"{u['stable_key']}: empty objective"
        assert u["worked_example"].strip(), f"{u['stable_key']}: empty example"
        qs = u["questions"]
        assert 10 <= len(qs) <= 15, f"{u['stable_key']}: {len(qs)} questions out of 10-15 bounds"
        prompts = {q[0].strip().lower() for q in qs}
        assert len(prompts) == len(qs), f"{u['stable_key']}: duplicate question stem"
        for q in qs:
            assert len(q[1]) == 4 and len(set(x.strip().lower() for x in q[1])) == 4, (
                f"{u['stable_key']}: options must be 4 distinct strings"
            )
            assert isinstance(q[2], int) and 0 <= q[2] < 4, f"{u['stable_key']}: bad key"
            assert q[3].strip(), f"{u['stable_key']}: missing explanation"
    assert len(uts[0]["questions"]) == 12
    assert sorted(q[4] for q in uts[0]["questions"]) == [1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6]
    assert len(uas[0]["questions"]) == 12
    assert sorted(q[4] for q in uas[0]["questions"]) == list(range(1, 13))


def build_grades_units(
    *,
    data_by_grade: dict[int, list[Any]],
    code_prefix: str,
    subject_key: str,
    subject_name: str,
    cp_by_grade: dict[int, str],
    level: str = "SMP",
    variant_key: str = "default",
    variant_label: str = "",
    overrides_by_grade: dict[int, dict[int, dict[str, Any]]] | None = None,
) -> list[dict[str, Any]]:
    """Build all grade pairs (12 modules + UTS + UAS per grade) for a subject/variant."""
    units: list[dict[str, Any]] = []
    ov_map = overrides_by_grade or {}
    for grade in sorted(data_by_grade):
        specs = make_specs_from_compact(code_prefix, grade, data_by_grade[grade], level=level)
        units.extend(
            build_pair_from_specs(
                grade=grade,
                subject_key=subject_key,
                subject_name=subject_name,
                variant_key=variant_key,
                variant_label=variant_label,
                cp_reference=cp_by_grade[grade],
                module_specs=specs,
                legacy_overrides=ov_map.get(grade),
                level=level,
            )
        )
    return units

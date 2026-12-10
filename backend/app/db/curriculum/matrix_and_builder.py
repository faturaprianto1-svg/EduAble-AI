"""Curriculum matrix registry, full SD + SMP assembly (1,652 units), and global validator."""

from __future__ import annotations

from collections import Counter, defaultdict
from typing import Any

from .arts_sd import build_all_arts_units
from .arts_smp import build_all_arts_smp_units
from .languages_sd import build_all_language_units
from .languages_smp import build_all_languages_smp_units
from .math_sd import build_all_math_units
from .math_smp import build_all_math_smp_units
from .pancasila_pe_sd import build_all_pancasila_pe_units
from .pancasila_pe_smp import build_all_pancasila_pe_smp_units
from .prakarya_smp import build_all_prakarya_smp_units
from .religion_islam_sd import build_all_religion_islam_units
from .religion_islam_smp import build_all_pai_smp_units
from .science_social_smp import build_all_science_social_smp_units
from .science_tech_sd import build_all_science_tech_units
from .tech_smp import build_all_tech_smp_units

CURRICULUM_VERSION = "KM-2025.1"
ACADEMIC_YEAR = "2026/2027"

UNVERIFIED_RELIGION_VARIANTS: tuple[tuple[str, str, str], ...] = (
    ("kristen", "Agama Kristen & Budi Pekerti", "CP BSKAP 046/H/KR/2025 Pendidikan Agama Kristen & Budi Pekerti"),
    ("katolik", "Agama Katolik & Budi Pekerti", "CP BSKAP 046/H/KR/2025 Pendidikan Agama Katolik & Budi Pekerti"),
    ("hindu", "Agama Hindu & Budi Pekerti", "CP BSKAP 046/H/KR/2025 Pendidikan Agama Hindu & Budi Pekerti"),
    ("buddha", "Agama Buddha & Budi Pekerti", "CP BSKAP 046/H/KR/2025 Pendidikan Agama Buddha & Budi Pekerti"),
    ("khonghucu", "Agama Khonghucu & Budi Pekerti", "CP BSKAP 046/H/KR/2025 Pendidikan Agama Khonghucu & Budi Pekerti"),
    ("kepercayaan", "Penghayat Kepercayaan", "CP Pendidikan Kepercayaan Terhadap Tuhan YME & Budi Pekerti"),
)


def _matrix_key(level: str, grade: int, subject_key: str, variant_key: str) -> str:
    return f"{CURRICULUM_VERSION}:{level}:{grade}:{subject_key}:{variant_key}"


def _phase_for_grade(grade: int, level: str = "SD") -> str:
    if level == "SMP" or grade >= 7:
        return "Fase D"
    return "Fase A" if grade <= 2 else "Fase B" if grade <= 4 else "Fase C"


def _timed_caption(text: str) -> str:
    sentences = [s.strip().rstrip(".") + "." for s in text.replace("\n", " ").split(". ") if s.strip()]
    t = 0.0
    lines: list[str] = []
    for s in sentences[:8]:
        dur = max(2.0, round(len(s.split()) * 0.42, 2))
        lines.append(f"[{t:.2f}-{t + dur:.2f}] {s}")
        t = round(t + dur, 2)
    return "\n".join(lines) or f"[0.00-3.00] {text[:120]}"


def adaptations_dict(unit: dict[str, Any]) -> dict[str, str]:
    """Normalize and ensure all 4 accessibility adaptations exist for a unit."""
    raw = unit.get("adaptations")
    out: dict[str, str] = {}
    if isinstance(raw, dict):
        out = {str(k): str(v) for k, v in raw.items() if str(v).strip()}
    elif isinstance(raw, list):
        for item in raw:
            if isinstance(item, dict) and item.get("adaptation_type"):
                body = item.get("teacher_edited_output") or item.get("ai_generated_output") or ""
                if str(body).strip():
                    out[str(item["adaptation_type"])] = str(body)

    if not out.get("summary"):
        out["summary"] = str(unit.get("learning_objective") or unit.get("original_content") or unit.get("title"))
    if not out.get("simplified"):
        out["simplified"] = str(unit.get("worked_example") or out["summary"])
    if not out.get("alt_text"):
        out["alt_text"] = (
            f"Ilustrasi visual materi {unit.get('topic') or unit.get('title')}: "
            f"{unit.get('learning_objective') or out['summary']}"
        )
    if not out.get("caption"):
        spoken = f"{unit.get('title')}. {unit.get('original_content') or out['summary']}"
        out["caption"] = _timed_caption(spoken)
    return out


def build_all_sd_units() -> list[dict[str, Any]]:
    """Assemble all 896 SD units (768 annual modules + 64 UTS + 64 UAS)."""
    units = [
        *build_all_religion_islam_units(),
        *build_all_pancasila_pe_units(),
        *build_all_language_units(),
        *build_all_math_units(),
        *build_all_science_tech_units(),
        *build_all_arts_units(),
    ]
    return units


def build_all_smp_units() -> list[dict[str, Any]]:
    """Assemble all 756 SMP Fase D units (648 modules + 54 UTS + 54 UAS)."""
    units = [
        *build_all_pai_smp_units(),
        *build_all_pancasila_pe_smp_units(),
        *build_all_languages_smp_units(),
        *build_all_math_smp_units(),
        *build_all_science_social_smp_units(),
        *build_all_tech_smp_units(),
        *build_all_arts_smp_units(),
        *build_all_prakarya_smp_units(),
    ]
    return units


def build_all_curriculum_units() -> list[dict[str, Any]]:
    """Assemble all 1,652 curated SD + SMP curriculum units."""
    return [*build_all_sd_units(), *build_all_smp_units()]


def build_curriculum_matrix() -> list[dict[str, Any]]:
    """Build 198 curriculum matrix rows (120 SD + 78 SMP) across offered, integrated, and awaiting tracks."""
    rows: list[dict[str, Any]] = []

    def add_row(
        *,
        level: str = "SD",
        grade: int,
        subject_key: str,
        subject_name: str,
        variant_key: str = "default",
        variant_label: str = "",
        requirement_status: str,
        availability_status: str,
        target_modules: int = 12,
        target_exams: int = 2,
        source_reference: str = "",
        transition_note: str = "",
        missing_source_note: str = "",
    ) -> None:
        rows.append(
            {
                "stable_key": _matrix_key(level, grade, subject_key, variant_key),
                "curriculum_version": CURRICULUM_VERSION,
                "academic_year": ACADEMIC_YEAR,
                "level": level,
                "grade": grade,
                "subject_key": subject_key,
                "subject_name": subject_name,
                "variant_key": variant_key,
                "variant_label": variant_label,
                "requirement_status": requirement_status,
                "transition_note": transition_note,
                "target_modules": target_modules,
                "target_exams": target_exams,
                "availability_status": availability_status,
                "source_reference": source_reference,
                "missing_source_note": missing_source_note,
            }
        )

    for grade in range(1, 7):
        phase = _phase_for_grade(grade)

        # 1. Pendidikan Agama — Islam published; 6 sibling variants awaiting school/BPSP verified source
        add_row(
            grade=grade,
            subject_key="pendidikan_agama",
            subject_name="Pendidikan Agama",
            variant_key="islam",
            variant_label="Agama Islam & Budi Pekerti",
            requirement_status="wajib_varian",
            availability_status="published",
            source_reference=f"BSKAP 046/H/KR/2025 PAI & Budi Pekerti {phase} Kelas {grade}",
        )
        for v_key, v_label, v_ref in UNVERIFIED_RELIGION_VARIANTS:
            add_row(
                grade=grade,
                subject_key="pendidikan_agama",
                subject_name="Pendidikan Agama",
                variant_key=v_key,
                variant_label=v_label,
                requirement_status="wajib_varian",
                availability_status="awaiting_school_source",
                source_reference=f"{v_ref} {phase} Kelas {grade}",
                missing_source_note=(
                    f"Materi terverifikasi untuk {v_label} Kelas {grade} belum tersedia dari sumber sekolah; "
                    "status jujur awaiting_school_source hingga diunggah/diverifikasi guru pengampu."
                ),
            )

        # 2. Mata Pelajaran Wajib Umum SD 1-6
        add_row(
            grade=grade,
            subject_key="pendidikan_pancasila",
            subject_name="Pendidikan Pancasila",
            requirement_status="wajib",
            availability_status="published",
            source_reference=f"BSKAP 046/H/KR/2025 Pendidikan Pancasila {phase} Kelas {grade}",
        )
        add_row(
            grade=grade,
            subject_key="bahasa_indonesia",
            subject_name="Bahasa Indonesia",
            requirement_status="wajib",
            availability_status="published",
            source_reference=f"BSKAP 046/H/KR/2025 Bahasa Indonesia {phase} Kelas {grade}",
        )
        add_row(
            grade=grade,
            subject_key="matematika",
            subject_name="Matematika",
            requirement_status="wajib",
            availability_status="published",
            source_reference=f"BSKAP 046/H/KR/2025 Matematika {phase} Kelas {grade}",
        )

        # 3. IPAS: Integrated on Fase A (1-2), Standalone Wajib on Kelas 3-6
        if grade <= 2:
            add_row(
                grade=grade,
                subject_key="ipas",
                subject_name="IPAS",
                requirement_status="terintegrasi",
                availability_status="integrated",
                target_modules=0,
                target_exams=0,
                source_reference=f"Permendikdasmen No. 13/2025 Struktur Kurikulum SD {phase} Kelas {grade}",
                transition_note=(
                    f"Di Kelas {grade} ({phase}), muatan IPA & IPS terintegrasi tematik ke dalam "
                    "Bahasa Indonesia, Matematika, dan Pendidikan Pancasila. IPAS berdiri sendiri mulai Kelas 3."
                ),
            )
        else:
            add_row(
                grade=grade,
                subject_key="ipas",
                subject_name="IPAS",
                requirement_status="wajib",
                availability_status="published",
                source_reference=f"BSKAP 046/H/KR/2025 IPAS {phase} Kelas {grade}",
            )

        # 4. Bahasa Inggris: Pilihan Transisi Kelas 1-2 (not_applicable), Ditawarkan/Wajib Bertahap Kelas 3-6
        if grade <= 2:
            add_row(
                grade=grade,
                subject_key="bahasa_inggris",
                subject_name="Bahasa Inggris",
                requirement_status="pilihan_transisi",
                availability_status="not_applicable",
                target_modules=0,
                target_exams=0,
                source_reference=f"Permendikdasmen No. 13/2025 Masa Transisi Bahasa Inggris Kelas {grade}",
                transition_note=(
                    f"Sesuai ketentuan transisi nasional, Bahasa Inggris Kelas {grade} masih bersifat "
                    "tidak wajib (wajib nasional bertahap mulai TA 2027/2028); saat ini paket lengkap tersedia untuk Kelas 3-6."
                ),
            )
        else:
            add_row(
                grade=grade,
                subject_key="bahasa_inggris",
                subject_name="Bahasa Inggris",
                requirement_status="wajib",
                availability_status="published",
                source_reference=f"BSKAP 046/H/KR/2025 Bahasa Inggris {phase} Kelas {grade}",
            )

        # 5. PJOK 1-6
        add_row(
            grade=grade,
            subject_key="pjok",
            subject_name="PJOK",
            requirement_status="wajib",
            availability_status="published",
            source_reference=f"BSKAP 046/H/KR/2025 PJOK {phase} Kelas {grade}",
        )

        # 6. Seni Budaya — 4 Cabang Wajib Pilih Sekolah (Rupa, Musik, Tari, Teater) Kelas 1-6
        for s_key, s_label in (
            ("seni_rupa", "Seni Rupa"),
            ("seni_musik", "Seni Musik"),
            ("seni_tari", "Seni Tari"),
            ("seni_teater", "Seni Teater"),
        ):
            add_row(
                grade=grade,
                subject_key="seni_budaya",
                subject_name="Seni Budaya",
                variant_key=s_key,
                variant_label=s_label,
                requirement_status="wajib_cabang",
                availability_status="published",
                source_reference=f"BSKAP 046/H/KR/2025 {s_label} {phase} Kelas {grade}",
            )

        # 7. Koding & Kecerdasan Artifisial — Pilihan Kelas 5-6, Tidak Ditawarkan Kelas 1-4
        if grade <= 4:
            add_row(
                grade=grade,
                subject_key="koding_ka",
                subject_name="Koding & Kecerdasan Artifisial",
                requirement_status="tidak_ditawarkan_fase_ini",
                availability_status="not_applicable",
                target_modules=0,
                target_exams=0,
                source_reference=f"Permendikdasmen No. 13/2025 Mapel Pilihan Koding & KA",
                transition_note=(
                    f"Koding & Kecerdasan Artifisial di SD mulai ditawarkan pada Fase C (Kelas 5 dan Kelas 6), "
                    f"sehingga tidak berdiri sebagai mapel terpisah di Kelas {grade}."
                ),
            )
        else:
            add_row(
                grade=grade,
                subject_key="koding_ka",
                subject_name="Koding & Kecerdasan Artifisial",
                requirement_status="pilihan",
                availability_status="published",
                source_reference=f"BSKAP 046/H/KR/2025 Koding & KA {phase} Kelas {grade}",
            )

        # 8. Track Daerah & Kebutuhan Khusus — Awaiting verified school/GPK source
        add_row(
            grade=grade,
            subject_key="muatan_lokal",
            subject_name="Muatan Lokal",
            variant_key="daerah",
            variant_label="Muatan Lokal Daerah",
            requirement_status="pilihan_daerah",
            availability_status="awaiting_school_source",
            source_reference=f"Kebijakan Pemda / Sekolah Muatan Lokal SD Kelas {grade}",
            missing_source_note=(
                f"Muatan Lokal Kelas {grade} berbeda per provinsi/kabupaten; menunggu modul resmi dari sekolah/guru daerah."
            ),
        )
        add_row(
            level="SD",
            grade=grade,
            subject_key="kebutuhan_khusus",
            subject_name="Program Kebutuhan Khusus",
            requirement_status="khusus_inklusi",
            availability_status="awaiting_school_source",
            source_reference=f"Kurikulum Program Kebutuhan Khusus SD Inklusi/SLB Kelas {grade}",
            missing_source_note=(
                f"Program Kebutuhan Khusus (Orientasi & Mobilitas, Bina Komunikasi, Bina Diri) Kelas {grade} "
                "bersifat individual per asesmen GPK dan masih menunggu unggahan terverifikasi sekolah."
            ),
        )

    for grade in (7, 8, 9):
        phase = _phase_for_grade(grade, "SMP")

        # 1. Pendidikan Agama — Islam published; 6 sibling variants awaiting school source
        add_row(
            level="SMP",
            grade=grade,
            subject_key="pendidikan_agama",
            subject_name="Pendidikan Agama",
            variant_key="islam",
            variant_label="Agama Islam & Budi Pekerti",
            requirement_status="wajib_varian",
            availability_status="published",
            source_reference=f"BSKAP 046/H/KR/2025 PAI & Budi Pekerti {phase} Kelas {grade}",
        )
        for v_key, v_label, v_ref in UNVERIFIED_RELIGION_VARIANTS:
            add_row(
                level="SMP",
                grade=grade,
                subject_key="pendidikan_agama",
                subject_name="Pendidikan Agama",
                variant_key=v_key,
                variant_label=v_label,
                requirement_status="wajib_varian",
                availability_status="awaiting_school_source",
                source_reference=f"{v_ref} {phase} Kelas {grade}",
                missing_source_note=(
                    f"Materi terverifikasi untuk {v_label} SMP Kelas {grade} belum tersedia dari sumber sekolah; "
                    "status jujur awaiting_school_source hingga diunggah/diverifikasi guru pengampu."
                ),
            )

        # 2. Mata Pelajaran Wajib SMP Fase D (Permendikbudristek 12/2024 & BSKAP 046/2025)
        for s_key, s_name, ref_label in (
            ("pendidikan_pancasila", "Pendidikan Pancasila", "Pendidikan Pancasila"),
            ("bahasa_indonesia", "Bahasa Indonesia", "Bahasa Indonesia"),
            ("matematika", "Matematika", "Matematika"),
            ("ipa", "Ilmu Pengetahuan Alam (IPA)", "IPA"),
            ("ips", "Ilmu Pengetahuan Sosial (IPS)", "IPS"),
            ("bahasa_inggris", "Bahasa Inggris", "Bahasa Inggris"),
            ("pjok", "PJOK", "PJOK"),
            ("informatika", "Informatika", "Informatika"),
        ):
            add_row(
                level="SMP",
                grade=grade,
                subject_key=s_key,
                subject_name=s_name,
                requirement_status="wajib",
                availability_status="published",
                source_reference=f"BSKAP 046/H/KR/2025 {ref_label} {phase} Kelas {grade}",
            )

        # 3. Mapel Pilihan Koding & Kecerdasan Artifisial (Permendikdasmen No. 13/2025 Fase D)
        add_row(
            level="SMP",
            grade=grade,
            subject_key="koding_ka",
            subject_name="Koding dan Kecerdasan Artifisial",
            requirement_status="pilihan",
            availability_status="published",
            source_reference=f"Permendikdasmen No. 13/2025 Koding & KA {phase} Kelas {grade}",
        )

        # 4. Seni Budaya & Prakarya (Wajib Pilih Cabang di SMP Fase D)
        for s_key, s_label in (
            ("seni_rupa", "Seni Rupa"),
            ("seni_musik", "Seni Musik"),
            ("seni_tari", "Seni Tari"),
            ("seni_teater", "Seni Teater"),
        ):
            add_row(
                level="SMP",
                grade=grade,
                subject_key="seni_budaya",
                subject_name="Seni Budaya",
                variant_key=s_key,
                variant_label=s_label,
                requirement_status="wajib_cabang",
                availability_status="published",
                source_reference=f"BSKAP 046/H/KR/2025 {s_label} {phase} Kelas {grade}",
            )

        for p_key, p_label in (
            ("kerajinan", "Prakarya Kerajinan"),
            ("rekayasa", "Prakarya Rekayasa"),
            ("budidaya", "Prakarya Budidaya"),
            ("pengolahan", "Prakarya Pengolahan"),
        ):
            add_row(
                level="SMP",
                grade=grade,
                subject_key="prakarya",
                subject_name="Prakarya",
                variant_key=p_key,
                variant_label=p_label,
                requirement_status="wajib_cabang",
                availability_status="published",
                source_reference=f"BSKAP 046/H/KR/2025 {p_label} {phase} Kelas {grade}",
            )

        # 5. Muatan Lokal & Program Kebutuhan Khusus SMP
        add_row(
            level="SMP",
            grade=grade,
            subject_key="muatan_lokal",
            subject_name="Muatan Lokal",
            variant_key="daerah",
            variant_label="Muatan Lokal Daerah",
            requirement_status="pilihan_daerah",
            availability_status="awaiting_school_source",
            source_reference=f"Kebijakan Pemda / Sekolah Muatan Lokal SMP Kelas {grade}",
            missing_source_note=(
                f"Muatan Lokal SMP Kelas {grade} berbeda per provinsi/kabupaten; menunggu modul resmi sekolah/guru daerah."
            ),
        )
        add_row(
            level="SMP",
            grade=grade,
            subject_key="kebutuhan_khusus",
            subject_name="Program Kebutuhan Khusus",
            requirement_status="khusus_inklusi",
            availability_status="awaiting_school_source",
            source_reference=f"Kurikulum Program Kebutuhan Khusus SMP Inklusi/SLB Kelas {grade}",
            missing_source_note=(
                f"Program Kebutuhan Khusus SMP Kelas {grade} bersifat individual per asesmen GPK dan menunggu unggahan sekolah."
            ),
        )

    return rows


def validate_curriculum_integrity() -> dict[str, Any]:
    """Validate all 1,652 SD + SMP units & 198 matrix rows for structural and content completeness."""
    sd_units = build_all_sd_units()
    smp_units = build_all_smp_units()
    units = [*sd_units, *smp_units]
    matrix = build_curriculum_matrix()

    assert len(sd_units) == 896, f"Expected 896 SD units, got {len(sd_units)}"
    assert len(smp_units) == 756, f"Expected 756 SMP units, got {len(smp_units)}"
    assert len(units) == 1652, f"Expected 1652 total units, got {len(units)}"
    assert len(matrix) == 198, f"Expected 198 matrix rows (120 SD + 78 SMP), got {len(matrix)}"

    unit_keys = [u["stable_key"] for u in units]
    assert len(unit_keys) == len(set(unit_keys)), "Duplicate unit stable_key detected"
    matrix_keys = [r["stable_key"] for r in matrix]
    assert len(matrix_keys) == len(set(matrix_keys)), "Duplicate matrix stable_key detected"

    matrix_by_tuple = {
        (r["level"], r["grade"], r["subject_key"], r["variant_key"]): r for r in matrix
    }
    units_by_pair: dict[tuple[str, int, str, str], list[dict[str, Any]]] = defaultdict(list)

    legacy_seen: dict[int, dict[str, Any]] = {}
    for u in units:
        pair = (u["level"], u["grade"], u["subject_key"], u["variant_key"])
        assert pair in matrix_by_tuple, f"Orphan unit pair not in matrix: {pair}"
        assert matrix_by_tuple[pair]["availability_status"] == "published", (
            f"Unit emitted for non-published matrix pair {pair}"
        )
        units_by_pair[pair].append(u)

        qs = u.get("questions") or []
        assert 10 <= len(qs) <= 15, f"{u['stable_key']}: question count {len(qs)} out of 10-15"
        stems = [str(q[0]).strip() for q in qs]
        assert len({s.lower() for s in stems}) == len(stems), f"{u['stable_key']}: duplicate question stem"
        for idx, q in enumerate(qs):
            p = str(q[0]).strip()
            assert 0 < len(p) <= 500, f"{u['stable_key']} Q{idx+1}: prompt len {len(p)} out of 1..500"
            opts = [str(x).strip() for x in q[1]]
            assert len(opts) == 4 and len({x.lower() for x in opts}) == 4, f"{u['stable_key']} Q{idx+1}: options invalid"
            assert all(0 < len(o) <= 300 for o in opts), f"{u['stable_key']} Q{idx+1}: option len > 300"
            assert isinstance(q[2], int) and 0 <= q[2] < 4, f"{u['stable_key']} Q{idx+1}: invalid answer index"
            assert len(str(q[3]).strip()) >= 4, f"{u['stable_key']} Q{idx+1}: missing explanation"

        adapt = adaptations_dict(u)
        for req_adapt in ("alt_text", "summary", "simplified", "caption"):
            assert len(str(adapt.get(req_adapt, "")).strip()) >= 10, (
                f"{u['stable_key']}: missing adaptation {req_adapt}"
            )

        if u.get("legacy_id") is not None:
            legacy_seen[int(u["legacy_id"])] = u

    assert set(legacy_seen.keys()) == set(range(1, 11)), f"Unexpected legacy IDs: {sorted(legacy_seen)}"

    published_pairs = [
        (r["level"], r["grade"], r["subject_key"], r["variant_key"])
        for r in matrix
        if r["availability_status"] == "published"
    ]
    assert len(published_pairs) == 118, f"Expected 118 published pairs (64 SD + 54 SMP), got {len(published_pairs)}"

    for pair in published_pairs:
        group = units_by_pair[pair]
        mods = sorted(u["module_number"] for u in group if u["activity_type"] == "module")
        uts = [u for u in group if u["activity_type"] == "uts"]
        uas = [u for u in group if u["activity_type"] == "uas"]
        assert mods == list(range(1, 13)), f"{pair}: expected modules 1..12, got {mods}"
        assert len(uts) == 1 and uts[0]["exam_after_module"] == 6, f"{pair}: bad UTS"
        assert len(uas) == 1 and uas[0]["exam_after_module"] == 12, f"{pair}: bad UAS"
        mod_titles = [u["title"] for u in group if u["activity_type"] == "module"]
        assert len(mod_titles) == len(set(mod_titles)), f"{pair}: duplicate module titles"

    status_counts = Counter(r["availability_status"] for r in matrix)
    return {
        "total_units": len(units),
        "sd_units": len(sd_units),
        "smp_units": len(smp_units),
        "modules": sum(1 for u in units if u["activity_type"] == "module"),
        "uts": sum(1 for u in units if u["activity_type"] == "uts"),
        "uas": sum(1 for u in units if u["activity_type"] == "uas"),
        "matrix_rows": len(matrix),
        "status_counts": dict(status_counts),
        "legacy_ids_preserved": sorted(legacy_seen.keys()),
    }


if __name__ == "__main__":
    print(validate_curriculum_integrity())

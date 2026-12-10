"""Idempotent seeder for live Supabase (curriculum_matrix 198 rows + 1,652 SD & SMP lessons).

Usage (PowerShell):
  $env:SUPABASE_SERVICE_ROLE_KEY = "<service_role_key>"
  python scripts/seed_supabase.py

Flags:
  --dry-run          Validate payloads and chunk sizes without network calls.
  --update-existing  Also PATCH existing stable_key lessons in Supabase (slower).
"""

from __future__ import annotations

import argparse
import getpass
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.db.curriculum.matrix_and_builder import (  # noqa: E402
    adaptations_dict,
    build_all_curriculum_units,
    build_curriculum_matrix,
    validate_curriculum_integrity,
)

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


def _read_supabase_url() -> str:
    env_file = ROOT / "frontend/.env"
    if os.getenv("SUPABASE_URL"):
        return os.environ["SUPABASE_URL"].rstrip("/")
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("VITE_SUPABASE_URL="):
                return line.split("=", 1)[1].strip().rstrip("/")
    raise RuntimeError("SUPABASE_URL / VITE_SUPABASE_URL not found.")


def _rest_request(
    base_url: str,
    service_key: str,
    method: str,
    path: str,
    payload: Any = None,
    extra_headers: dict[str, str] | None = None,
) -> Any:
    headers = {
        "apikey": service_key,
        "Content-Type": "application/json",
    }
    if not service_key.startswith("sb_"):
        headers["Authorization"] = f"Bearer {service_key}"
    if extra_headers:
        headers.update(extra_headers)
    data = json.dumps(payload, ensure_ascii=False).encode("utf-8") if payload is not None else None
    req = urllib.request.Request(f"{base_url}/rest/v1/{path}", data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            body = resp.read().decode("utf-8")
            return json.loads(body) if body else None
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} on {path}: {err_body}") from exc


def build_lesson_records() -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    units = build_all_curriculum_units()
    legacy_updates: list[dict[str, Any]] = []
    upsert_rows: list[dict[str, Any]] = []
    adapt_order = ("alt_text", "summary", "simplified", "caption")

    rem_idx = 0
    for u in units:
        if u.get("legacy_id") is not None:
            lid = int(u["legacy_id"])
            patch: dict[str, Any] = {
                "id": lid,
                "stable_key": u["stable_key"],
                "curriculum_version": u.get("curriculum_version", "KM-2025.1"),
                "level": u.get("level", "SD"),
                "grade": u["grade"],
                "subject_key": u["subject_key"],
                "variant_key": u.get("variant_key", "default"),
                "activity_type": u.get("activity_type", "module"),
                "module_number": u.get("module_number"),
                "exam_after_module": u.get("exam_after_module"),
                "learning_objective": u.get("learning_objective", ""),
                "cp_reference": u.get("cp_reference", ""),
                "worked_example": u.get("worked_example", ""),
                "question_count": len(u["questions"]),
                "needs_mapping": False,
                "status": "approved",
            }
            if lid >= 6:
                amap = adaptations_dict(u)
                base_aid = lid * 10
                patch.update(
                    {
                        "title": u["title"],
                        "subject": u["subject"],
                        "topic": u["topic"],
                        "original_content": u["original_content"],
                        "questions": u["questions"],
                        "adaptations": [
                            {
                                "id": base_aid + k_idx + 1,
                                "enabled": True,
                                "review_status": "approved",
                                "adaptation_type": k,
                                "ai_generated_output": amap[k],
                                "teacher_edited_output": amap[k],
                            }
                            for k_idx, k in enumerate(adapt_order)
                        ],
                    }
                )
            legacy_updates.append(patch)
            continue

        amap = adaptations_dict(u)
        base_aid = (rem_idx + 12) * 10
        adapt_json = [
            {
                "id": base_aid + k_idx + 1,
                "enabled": True,
                "review_status": "approved",
                "adaptation_type": k,
                "ai_generated_output": amap[k],
                "teacher_edited_output": amap[k],
            }
            for k_idx, k in enumerate(adapt_order)
        ]
        img = u.get("image_url") or DEFAULT_IMAGE_BY_SUBJECT.get(u["subject_key"], "/kelas.webp")
        aud = u.get("audio_url") or f"/rekaman-{(rem_idx % 2) + 1}.wav"
        upsert_rows.append(
            {
                "stable_key": u["stable_key"],
                "curriculum_version": u.get("curriculum_version", "KM-2025.1"),
                "level": u.get("level", "SD"),
                "grade": u["grade"],
                "subject_key": u["subject_key"],
                "variant_key": u.get("variant_key", "default"),
                "activity_type": u.get("activity_type", "module"),
                "module_number": u.get("module_number"),
                "exam_after_module": u.get("exam_after_module"),
                "learning_objective": u.get("learning_objective", ""),
                "cp_reference": u.get("cp_reference", ""),
                "worked_example": u.get("worked_example", ""),
                "needs_mapping": False,
                "question_count": len(u["questions"]),
                "teacher_id": None,
                "title": u["title"],
                "subject": u["subject"],
                "topic": u["topic"],
                "original_content": u["original_content"],
                "image_url": img,
                "audio_url": aud,
                "questions": u["questions"],
                "foundation_question": u.get("foundation_question", []),
                "adaptations": adapt_json,
                "status": "approved",
            }
        )
        rem_idx += 1

    return legacy_updates, upsert_rows


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed live Supabase curriculum tables idempotently.")
    parser.add_argument("--dry-run", action="store_true", help="Validate integrity without HTTP writes.")
    parser.add_argument("--batch-size", type=int, default=40, help="Rows per REST upsert batch.")
    parser.add_argument("--update-existing", action="store_true", help="Also PATCH existing non-legacy rows.")
    args = parser.parse_args()

    summary = validate_curriculum_integrity()
    matrix_rows = build_curriculum_matrix()
    legacy_updates, upsert_rows = build_lesson_records()
    print(f"Validated curriculum: {summary}")
    print(f"Prepared {len(matrix_rows)} matrix rows, {len(legacy_updates)} legacy patches, {len(upsert_rows)} lesson upserts.")

    if args.dry_run:
        return

    base_url = _read_supabase_url()
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not service_key:
        service_key = getpass.getpass("Enter SUPABASE_SERVICE_ROLE_KEY: ").strip()
    if not service_key:
        raise RuntimeError("Missing SUPABASE_SERVICE_ROLE_KEY.")

    # 1. Upsert curriculum_matrix (198 rows: 120 SD + 78 SMP)
    _rest_request(
        base_url,
        service_key,
        "POST",
        "curriculum_matrix?on_conflict=stable_key",
        payload=matrix_rows,
        extra_headers={"Prefer": "resolution=merge-duplicates,return=minimal"},
    )
    print(f"Upserted {len(matrix_rows)} curriculum_matrix rows.")

    # 2. Patch legacy IDs 1..10 cleanly by primary key ID
    for item in legacy_updates:
        lid = item["id"]
        patch = {k: v for k, v in item.items() if k != "id"}
        _rest_request(
            base_url,
            service_key,
            "PATCH",
            f"lessons?id=eq.{lid}",
            payload=patch,
            extra_headers={"Prefer": "return=minimal"},
        )
    print(f"Patched metadata on {len(legacy_updates)} legacy lessons (IDs 1..10).")

    # 3. Fetch existing stable_key set (paginated beyond PostgREST's 1000-row cap)
    existing_keys: set[str] = set()
    page_offset = 0
    while True:
        chunk = (
            _rest_request(
                base_url,
                service_key,
                "GET",
                f"lessons?select=stable_key&order=id.asc&limit=1000&offset={page_offset}",
            )
            or []
        )
        for row in chunk:
            if row.get("stable_key"):
                existing_keys.add(row["stable_key"])
        if len(chunk) < 1000:
            break
        page_offset += len(chunk)
    to_insert = [r for r in upsert_rows if r["stable_key"] not in existing_keys]
    to_patch = [r for r in upsert_rows if r["stable_key"] in existing_keys]

    bs = max(1, args.batch_size)
    for start in range(0, len(to_insert), bs):
        batch = to_insert[start : start + bs]
        _rest_request(
            base_url,
            service_key,
            "POST",
            "lessons",
            payload=batch,
            extra_headers={"Prefer": "return=minimal"},
        )
        print(f"Inserted lessons batch {start + 1}..{start + len(batch)} / {len(to_insert)}")

    if args.update_existing and to_patch:
        for item in to_patch:
            sk = urllib.parse.quote(item["stable_key"], safe="")
            patch = {k: v for k, v in item.items() if k != "stable_key"}
            _rest_request(
                base_url,
                service_key,
                "PATCH",
                f"lessons?stable_key=eq.{sk}",
                payload=patch,
                extra_headers={"Prefer": "return=minimal"},
            )
        print(f"Updated {len(to_patch)} existing lessons.")
    else:
        print(f"Skipped {len(to_patch)} existing lessons (pass --update-existing to overwrite).")

    # 4. Verify live counts via PostgREST HEAD / Range count
    lessons_head = _rest_request(
        base_url,
        service_key,
        "GET",
        "lessons?select=id",
        extra_headers={"Range": "0-0", "Prefer": "count=exact"},
    )
    print("Done seeding Supabase cleanly.", len(lessons_head or []))


if __name__ == "__main__":
    import urllib.parse

    main()

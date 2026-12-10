"""Clean up leftover test/verification user accounts in live Supabase.

By default removes only accounts matching verification prefixes (`uji_siswa_`,
`uji_guru_`, `cek_live_`). When `--keep` is passed (for example `--keep fha
--keep fatur`), deletes every account NOT in the keep allowlist. Deleting from
`auth.users` via the Auth Admin API cascades cleanly to `user_accounts`,
`learning_progress`, `iep_plans`, and `accessibility_profiles`.

Usage:
  python3 scripts/cleanup_test_accounts.py --wipe-all --dry-run
  python3 scripts/cleanup_test_accounts.py --wipe-all --confirm
  python3 scripts/cleanup_test_accounts.py --keep fha --keep fatur --confirm
"""

from __future__ import annotations

import argparse
import getpass
import json
import os
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
TEST_PREFIXES = ("uji_siswa_", "uji_guru_", "cek_live_")


def _read_supabase_url() -> str:
    env_file = ROOT / "frontend/.env"
    if os.getenv("SUPABASE_URL"):
        return os.environ["SUPABASE_URL"].rstrip("/")
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.startswith("VITE_SUPABASE_URL="):
                return line.split("=", 1)[1].strip().rstrip("/")
    raise RuntimeError("SUPABASE_URL / VITE_SUPABASE_URL not found.")


def _admin_request(
    base_url: str,
    service_key: str,
    method: str,
    path: str,
) -> Any:
    headers = {
        "apikey": service_key,
        "Content-Type": "application/json",
    }
    if not service_key.startswith("sb_"):
        headers["Authorization"] = f"Bearer {service_key}"
    req = urllib.request.Request(f"{base_url}{path}", headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            body = resp.read().decode("utf-8")
            return json.loads(body) if body else None
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="replace")
        raise RuntimeError(f"HTTP {exc.code} on {path}: {err_body}") from exc


def main() -> None:
    parser = argparse.ArgumentParser(description="Remove leftover accounts from Supabase Auth.")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="List accounts targeted for removal without deleting them.",
    )
    parser.add_argument(
        "--confirm",
        action="store_true",
        help="Actually delete targeted accounts.",
    )
    parser.add_argument(
        "--wipe-all",
        action="store_true",
        help="Remove ALL existing accounts (0 accounts kept) so everyone starts fresh.",
    )
    parser.add_argument(
        "--keep",
        action="append",
        default=[],
        help="Username allowlist to keep (repeatable, e.g. --keep fha --keep fatur). When set, removes all other accounts.",
    )
    parser.add_argument(
        "--extra-username",
        action="append",
        default=[],
        help="Optional extra exact username to delete when not using --keep.",
    )
    args = parser.parse_args()

    if not args.dry_run and not args.confirm:
        args.dry_run = True

    base_url = _read_supabase_url()
    service_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not service_key:
        service_key = getpass.getpass("Enter SUPABASE_SERVICE_ROLE_KEY: ").strip()
    if not service_key:
        raise RuntimeError("Missing SUPABASE_SERVICE_ROLE_KEY.")

    resp = _admin_request(base_url, service_key, "GET", "/auth/v1/admin/users?page=1&per_page=200")
    users = resp.get("users", []) if isinstance(resp, dict) else []
    keep_set = {x.strip().lower() for x in args.keep if x.strip()}
    extra = {x.strip().lower() for x in args.extra_username if x.strip()}

    targets: list[dict[str, str]] = []
    kept: list[str] = []
    for u in users:
        meta = u.get("user_metadata") or {}
        uname = str(meta.get("username") or str(u.get("email") or "").split("@", 1)[0]).strip()
        low = uname.lower()
        should_remove = (
            True
            if args.wipe_all
            else (low not in keep_set)
            if keep_set
            else (low.startswith(TEST_PREFIXES) or low in extra)
        )
        if should_remove:
            targets.append({"id": u["id"], "username": uname, "email": str(u.get("email") or "")})
        else:
            kept.append(uname)

    print(f"Found {len(targets)} account(s) to remove; keeping {len(kept)} account(s): {kept}")
    for item in targets:
        print(f"  - {item['username']} ({item['id']})")

    if args.dry_run:
        print("Dry-run only. Re-run with --confirm to delete the accounts listed above.")
        return

    for item in targets:
        _admin_request(base_url, service_key, "DELETE", f"/auth/v1/admin/users/{item['id']}")
        print(f"Deleted {item['username']} ({item['id']})")

    print("Cleanup completed.")


if __name__ == "__main__":
    main()

"""Build a self-contained, single-tab demo using the same Python domain and database."""

import concurrent.futures
import hashlib
import json
import shutil
import urllib.request
import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
dest = root / "frontend/public/engine"
dest.mkdir(parents=True, exist_ok=True)
origin = "https://cdn.jsdelivr.net/pyodide/v0.28.3/full/"


def fetch(name, url=None, digest=None):
    path = dest / name
    if not path.exists():
        path.write_bytes(
            urllib.request.urlopen(url or origin + name, timeout=120).read()
        )
    if digest and hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError("Checksum: " + name)
    return path


lock = json.loads(fetch("pyodide-lock.json").read_text())["packages"]
files = [
    ("pyodide.js", None, None),
    ("pyodide.asm.js", None, None),
    ("pyodide.asm.wasm", None, None),
    ("python_stdlib.zip", None, None),
]
needed = set()


def add_pkg(name):
    if name in needed:
        return
    needed.add(name)
    for dep in lock[name]["depends"]:
        add_pkg(dep)
    files.append((lock[name]["file_name"], None, lock[name]["sha256"]))


for name in ["sqlalchemy", "sqlite3", "hashlib", "ssl"]:
    add_pkg(name)
with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
    list(pool.map(lambda args: fetch(*args), files))
jwt = json.load(urllib.request.urlopen("https://pypi.org/pypi/PyJWT/2.10.1/json"))
wheel = next(f for f in jwt["urls"] if f["filename"].endswith(".whl"))
import tempfile

with tempfile.TemporaryDirectory() as temp:
    wh = Path(temp) / "jwt.whl"
    wh.write_bytes(urllib.request.urlopen(wheel["url"]).read())
    assert hashlib.sha256(wh.read_bytes()).hexdigest() == wheel["digests"]["sha256"]
    with (
        zipfile.ZipFile(dest / "app.zip", "w", zipfile.ZIP_DEFLATED) as out,
        zipfile.ZipFile(wh) as source,
    ):
        for f in sorted((root / "backend/app").rglob("*.py")):
            out.write(f, f.relative_to(root / "backend"))
        out.write(root / "backend/app/db/narration.json", "app/db/narration.json")
        for name in source.namelist():
            if name.startswith("jwt/"):
                out.writestr(name, source.read(name))

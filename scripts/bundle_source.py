"""Package only distributable project files, never local state or credentials."""

import zipfile
from pathlib import Path

root = Path(__file__).resolve().parents[1]
dest = root / "frontend/public/EduAble-AI.zip"
skip = {
    ".git",
    ".openai",
    ".netlify",
    ".vercel",
    ".wrangler",
    ".env",
    ".venv",
    "storage",
    "node_modules",
    "dist",
    "test-results",
    "__pycache__",
    "engine",
    ".pytest_cache",
    "playwright-report",
}
with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED, compresslevel=7) as out:

    def visit(directory):
        for path in sorted(directory.iterdir()):
            if (
                path.name in skip
                or (path.name.startswith(".env.") and path != root / ".env.example")
                or path == dest
                or path.suffix in {".pyc", ".sqlite", ".log"}
                or path.is_symlink()
            ):
                continue
            if path.is_dir():
                visit(path)
            else:
                out.write(path, "eduable-ai/" + str(path.relative_to(root)))

    visit(root)
with zipfile.ZipFile(dest) as doc:
    assert doc.testzip() is None and "eduable-ai/README.md" in doc.namelist()
print(f"{dest.name}: {dest.stat().st_size} bytes")

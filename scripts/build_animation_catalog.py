"""Export the learning concepts for each published module, grouped by grade."""
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "backend"))
from app.db.curriculum.matrix_and_builder import build_all_curriculum_units

def fingerprint(body):
    value = 2166136261
    for byte in " ".join(body.split()).encode("utf-8"):
        value = ((value ^ byte) * 16777619) & 0xFFFFFFFF
    return format(value, "x")

def key_sentence(text):
    return re.split(r"(?<=[.!?])\s+(?=[A-Z])", text.strip(), maxsplit=1)[0].strip()

def lesson_points(unit):
    if re.search(r"pencak silat|bela diri",unit["title"],re.I):
        return [
            ["Sikap hormat","Salam membuka dan menutup latihan pencak silat sebagai tanda saling menghormati.","Dua peserta memberi salam sebelum latihan seni dimulai."],
            ["Ruang latihan","Sebelum bergerak, peserta dan guru memeriksa jarak, lantai, dan ruang di sekitarnya.","Pilih area rata dan kosong agar rangkaian gerak seni dapat diamati dengan aman."],
            ["Keselarasan","Amati kesamaan irama, arah pandang, serta awal dan akhir rangkaian seni.","Seorang teman memberi hitungan, sementara kelompok mengamati apakah gerak dimulai bersama."],
        ]
    concepts = unit.get("animation_concepts")
    if concepts:
        return concepts[:3]
    body = unit["original_content"]
    parts = [p.strip() for p in body.split("\n\n") if p.strip()]
    clean = re.sub(r"^.*?membahas topik .*? untuk siswa Kelas \d+ (?:SD|SMP)\.\s*", "", parts[0])
    facts = [key_sentence(clean)]
    if len(parts) > 1:
        facts.append(key_sentence(parts[1]))
    example = unit["worked_example"].strip()
    focus = re.sub(r"^[A-Za-z0-9-]+:\s*", "", unit["learning_objective"]).strip()
    points = []
    used = set()
    for label, caption, related in [(unit["topic"],facts[0],""),("Cara membaca",facts[-1],""),("Contoh penerapan",example,""),("Tujuan belajar",focus,"")]:
        if caption and caption not in used:
            points.append([label,caption,related])
            used.add(caption)
    return points[:3]

by_grade = defaultdict(dict)
for unit in build_all_curriculum_units():
    if unit["activity_type"] != "module":
        continue
    points = lesson_points(unit)
    assert points and all(len(row) == 3 and row[0] and row[1] for row in points)
    by_grade[unit["grade"]][unit["stable_key"]] = [
        fingerprint(unit["original_content"]), points,
    ]
dest = root / "frontend/src/components/animated/catalog"
dest.mkdir(exist_ok=True)
for grade, lessons in sorted(by_grade.items()):
    (dest / f"grade-{grade}.json").write_text(json.dumps(lessons, ensure_ascii=False,separators=(",",":"))+"\n")
print(sum(map(len,by_grade.values())), "modules,", sum(len(v[1]) for group in by_grade.values() for v in group.values()), "concept scenes")

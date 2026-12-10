import type { Data } from "../../services/types";
import { lessonTopic, type Frame, type Lesson, type Topic } from "./lessons";

export type Concept = [label: string, explanation: string, example: string];
type Catalog = Record<string, [string, Concept[]]>;
const grades = import.meta.glob<Catalog>("./catalog/grade-*.json", {
  import: "default",
});
const canonicalLessons: Record<Topic, [string, string]> = {
  hitung: ["Membilang Benda 1 sampai 10", "c6463bb0"],
  puluhan: ["Bilangan 1 sampai 100 dan Nilai Tempat", "c492fc1d"],
  kupu: ["Siklus Hidup Makhluk Hidup", "57f51fac"],
  pecahan: ["Mengenal Pecahan Sederhana", "51678ea7"],
  air: ["Perjalanan Setetes Air", "4c956532"],
  garis: ["Bilangan Bulat dan Garis Bilangan", "8ef7f497"],
  neraca: ["Persamaan Linear Satu Variabel (PLSV)", "acc6bc04"],
  pola: ["Pola Bilangan dan Barisan Suku", "1986b7a5"],
  geser: [
    "Transformasi Geometri: Translasi, Refleksi, Rotasi, Dilatasi",
    "d0c7650e",
  ],
};

export function dedicatedSession(material: Data) {
  const selected = lessonTopic(
    material.title || "",
    material.topic || "",
    material.activity_type,
    material.grade,
    material.module_number,
    material.subject_key,
  );
  if (!selected) return null;
  const [title, signature] = canonicalLessons[selected];
  return material.title?.trim().toLowerCase() === title.toLowerCase() &&
    fingerprint(String(material.original_content || "")) === signature
    ? selected
    : null;
}

// The content signature keeps a teacher's edited material authoritative.
function fingerprint(text: string) {
  let value = 2166136261;
  for (const b of new TextEncoder().encode(text.trim().replace(/\s+/g, " ")))
    value = Math.imul(value ^ b, 16777619);
  return (value >>> 0).toString(16);
}

function authoredConcepts(m: Data): Concept[] {
  const body = String(m.original_content || "").replace(
    /^.*?membahas topik .*? untuk siswa Kelas \d+ (?:SD|SMP)\.\s*/i,
    "",
  );
  const sentences = body
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z])/)
    .map((s) => s.trim())
    .filter(Boolean);
  const candidates: Concept[] = [
    [m.topic || m.title, sentences[0] || m.learning_objective || m.title, ""],
    ["Penjelasan", sentences[1] || m.adaptations?.summary || "", ""],
    [
      "Contoh",
      m.worked_example || sentences[2] || m.learning_objective || "",
      "",
    ],
  ];
  const seen = new Set<string>();
  return candidates.filter(([, s]) => {
    if (!s || seen.has(s)) return false;
    seen.add(s);
    return true;
  });
}

export async function sessionForMaterial(material: Data): Promise<Lesson> {
  let concepts: Concept[] | undefined;
  const load = grades[`./catalog/grade-${Number(material.grade)}.json`];
  if (load && material.stable_key) {
    try {
      const entry = (await load())[material.stable_key];
      if (
        entry &&
        entry[0] === fingerprint(String(material.original_content || ""))
      )
        concepts = entry[1];
    } catch {
      /* The material itself also works offline when a grade chunk is unavailable. */
    }
  }
  const frames: Frame[] = (concepts || authoredConcepts(material)).map(
    ([raw, caption, example]) => {
      const title = raw.charAt(0).toLocaleUpperCase("id") + raw.slice(1);
      return {
        title,
        caption,
        example,
        description: `Konsep ${title} pada materi ${material.topic || material.title}. ${caption}`,
      };
    },
  );
  const rawSubject = String(material.subject || "Materi")
    .split(" · ")
    .at(-1)!;
  const variantRaw = String(material.variant_key || "").trim();
  const variantNice =
    variantRaw && variantRaw !== "default"
      ? variantRaw
          .replace(/_/g, " ")
          .replace(/\b\w/g, (ch) => ch.toLocaleUpperCase("id"))
      : "";
  const subjectWithBranch =
    variantNice && !rawSubject.toLowerCase().includes(variantNice.toLowerCase())
      ? `${rawSubject} (${variantNice})`
      : rawSubject;
  return {
    name: material.topic || material.title,
    grade: Number(material.grade) || 0,
    module: Number(material.module_number) || 0,
    subject: subjectWithBranch,
    frames,
  };
}

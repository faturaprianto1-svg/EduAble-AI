import { useState } from "react";
import {
  MAX_MODULE_QUESTIONS,
  MIN_MODULE_QUESTIONS,
} from "../services/exerciseSet";

type Question = [string, string[], number, string];
type Props = {
  existing: unknown[][];
  additions: Question[];
  change: (questions: Question[]) => void;
};

export function ModuleQuestionAdditions({
  existing,
  additions,
  change,
}: Props) {
  const [optionsText, setOptionsText] = useState("");
  const [key, setKey] = useState(0);
  const [error, setError] = useState("");
  const options = optionsText
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const count = existing.length + additions.length;
  return (
    <details className="panel">
      <summary>Bank soal modul · {count} soal</summary>
      {count < MIN_MODULE_QUESTIONS && (
        <p>
          Tambahkan {MIN_MODULE_QUESTIONS - count} soal lagi agar modul kelas
          dapat diterbitkan.
        </p>
      )}
      <ol>
        {[...existing, ...additions].map((q, i) => (
          <li key={i}>
            {String(q[0])}
            {i >= existing.length && (
              <button
                type="button"
                className="secondary"
                aria-label={"Batalkan tambahan soal " + (i + 1)}
                onClick={() =>
                  change(additions.filter((_, j) => j !== i - existing.length))
                }
              >
                Batalkan
              </button>
            )}
          </li>
        ))}
      </ol>
      {count < MAX_MODULE_QUESTIONS && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const fields = new FormData(form);
            const prompt = String(fields.get("prompt") || "").trim();
            const normalize = (value: unknown) =>
              String(value).trim().toLowerCase();
            if (
              !prompt ||
              [...existing, ...additions].some(
                (q) => normalize(q[0]) === normalize(prompt),
              )
            ) {
              setError("Masukkan pertanyaan yang berbeda dari soal lainnya.");
              return;
            }
            if (
              options.length < 2 ||
              options.length > 6 ||
              options.some((s) => s.length > 300) ||
              new Set(options.map(normalize)).size !== options.length
            ) {
              setError(
                "Isi 2–6 pilihan berbeda, masing-masing hingga 300 karakter.",
              );
              return;
            }
            change([
              ...additions,
              [
                prompt,
                options,
                key,
                String(fields.get("explanation") || "").trim(),
              ],
            ]);
            form.reset();
            setOptionsText("");
            setKey(0);
            setError("");
          }}
        >
          <label>
            Pertanyaan baru
            <textarea name="prompt" required maxLength={500} />
          </label>
          <label>
            Pilihan jawaban (satu per baris)
            <textarea
              required
              value={optionsText}
              onChange={(e) => {
                setOptionsText(e.target.value);
                setKey(0);
              }}
            />
          </label>
          <label>
            Kunci jawaban
            <select
              value={key}
              onChange={(e) => setKey(Number(e.target.value))}
            >
              {options.map((s, i) => (
                <option key={i} value={i}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label>
            Pembahasan (opsional)
            <textarea name="explanation" />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="secondary" type="submit">
            Tambahkan ke bank soal
          </button>
        </form>
      )}
    </details>
  );
}

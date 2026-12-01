import { Contrast, Volume2, Captions, TextCursorInput } from "lucide-react";
import { usePrefs } from "../context/AccessibilityContext";
import { useAction } from "./ui";
export function AccessibilityToolbar({ simple }: { simple: boolean }) {
  const { p, save } = usePrefs(),
    a = useAction();
  const configs = [
    ["visual_settings", "high_contrast", "Kontras", Contrast],
    ["visual_settings", "screen_reader", "Suara", Volume2],
    ["hearing_settings", "auto_caption", "Teks otomatis", Captions],
    ["hearing_settings", "simplified_text", "Teks sederhana", TextCursorInput],
  ] as const;
  return (
    <>
      <div className="toolbar" role="group" aria-label="Bilah aksesibilitas">
        <button
          aria-label="A− Perkecil ukuran teks"
          disabled={p.font_scale <= 1}
          onClick={() =>
            a.run(() =>
              save({ ...p, font_scale: Math.max(1, p.font_scale - 0.1) }),
            )
          }
        >
          A−
        </button>
        <button
          aria-label="A+ Perbesar ukuran teks"
          disabled={p.font_scale >= 2}
          onClick={() =>
            a.run(() =>
              save({ ...p, font_scale: Math.min(2, p.font_scale + 0.1) }),
            )
          }
        >
          A+
        </button>
        {configs.map(([g, k, l, I]) => (
          <button
            key={k}
            disabled={k === "simplified_text" && !simple}
            aria-pressed={!!p[g][k]}
            onClick={() =>
              a.run(() => save({ ...p, [g]: { ...p[g], [k]: !p[g][k] } }))
            }
          >
            <I />
            {l}
          </button>
        ))}
      </div>
      {a.feedback}
    </>
  );
}

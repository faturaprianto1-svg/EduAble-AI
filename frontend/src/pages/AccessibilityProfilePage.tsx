import { useEffect, useState } from "react";
import { Eye, Ear, Save } from "lucide-react";
import { api, type Data, type User } from "../services/api";
import { usePrefs } from "../context/AccessibilityContext";
import { Title, useAction, useLoad, Result } from "../components/ui";
const options = {
  visual_settings: {
    screen_reader: "Pembaca layar dan suara",
    high_contrast: "Kontras tinggi",
    enlarge_text: "Perbesar teks",
    auto_alt_text: "Deskripsi gambar otomatis",
    braille_support: "Dukungan layar Braille",
  },
  hearing_settings: {
    auto_caption: "Teks otomatis",
    written_summary: "Ringkasan tertulis",
    simplified_text: "Teks sederhana",
    visual_alerts: "Peringatan visual",
  },
};
export function ProfilePage({ user, sid }: { user: User; sid: number | string }) {
  const { data, error } = useLoad("/profiles/" + sid),
    [p, set] = useState<Data | null>(null),
    prefs = usePrefs(),
    a = useAction();
  useEffect(() => {
    set(data);
  }, [data]);
  function change(v: Data) {
    set(v);
    if (user.role === "student") prefs.set(v);
  }
  return (
    <>
      <Title
        title="Profil aksesibilitas"
        description="Pilih dukungan yang sesuai dengan cara belajar siswa."
      />
      <Result data={p} error={error} />
      {p && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void a.run(async () => {
              if (user.role === "student") await prefs.save(p);
              else await api("/profiles/" + sid, "PUT", p);
              a.setMessage("Profil tersimpan.");
            });
          }}
        >
          <div className="two-col">
            {(Object.keys(options) as (keyof typeof options)[]).map(
              (group, i) => (
                <section className="panel" key={group}>
                  <span className={"tile-icon " + (i ? "green" : "lilac")}>
                    {i ? <Ear /> : <Eye />}
                  </span>
                  <h2>{i ? "Tunarungu" : "Tunanetra dan low vision"}</h2>
                  {Object.entries(options[group]).map(([k, label]) => (
                    <label className="switch-row" key={k}>
                      {label}
                      <input
                        type="checkbox"
                        checked={p[group][k]}
                        onChange={(e) =>
                          change({
                            ...p,
                            [group]: { ...p[group], [k]: e.target.checked },
                          })
                        }
                      />
                    </label>
                  ))}
                  {i === 1 && (
                    <label>
                      Ukuran teks keterangan · {p.hearing_settings.caption_size}
                      ×
                      <input
                        type="range"
                        min={1}
                        max={2}
                        step={0.25}
                        value={p.hearing_settings.caption_size}
                        onChange={(e) =>
                          change({
                            ...p,
                            hearing_settings: {
                              ...p.hearing_settings,
                              caption_size: +e.target.value,
                            },
                          })
                        }
                      />
                    </label>
                  )}
                </section>
              ),
            )}
          </div>
          <section className="panel">
            <h2>Ukuran dan kecepatan</h2>
            {[
              ["font_scale", "Ukuran teks", 1],
              ["speech_rate", "Kecepatan suara", 0.75],
            ].map(([k, l, min]) => (
              <label key={k}>
                {l} · {p[k]}×
                <input
                  type="range"
                  min={min}
                  max="2"
                  step="0.25"
                  value={p[k]}
                  onChange={(e) => change({ ...p, [k]: +e.target.value })}
                />
              </label>
            ))}
            <button className="primary" disabled={a.busy}>
              <Save /> Simpan profil
            </button>
            {a.feedback}
          </section>
        </form>
      )}
    </>
  );
}

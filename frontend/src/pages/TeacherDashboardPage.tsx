import { useState } from "react";
import {
  UsersRound,
  BookOpenCheck,
  ChartNoAxesCombined,
  Plus,
  ClipboardList,
  Layers3,
  Sparkles,
} from "lucide-react";
import { type Data, type User, api } from "../services/api";
import {
  Title,
  Result,
  subjectTone,
  useLoad,
  useAction,
  AI,
} from "../components/ui";
function Graph({ d }: { d: Data }) {
  return (
    <section className="panel">
      <h2>Progres per siswa</h2>
      <p className="sub">Penyelesaian seluruh materi yang telah terbit.</p>
      <div className="bars" aria-hidden="true">
        {d.bars.map((s: Data) => (
          <div key={s.id}>
            <span>{s.name}</span>
            <div className="track">
              <i style={{ width: s.value + "%" }} />
            </div>
            <strong>{s.value}%</strong>
          </div>
        ))}
      </div>
      <details>
        <summary>Lihat tabel data</summary>
        <table>
          <caption>Progres per siswa</caption>
          <thead>
            <tr>
              <th scope="col">Siswa</th>
              <th scope="col">Progres</th>
            </tr>
          </thead>
          <tbody>
            {d.bars.map((s: Data) => (
              <tr key={s.id}>
                <th scope="row">{s.name}</th>
                <td>{s.value}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  );
}
export function TeacherDashboard({ user }: { user: User }) {
  const { data: d, error } = useLoad("/dashboard");
  return (
    <>
      <Title
        kicker="Ruang guru"
        title={"Selamat datang, " + user.full_name}
        description="Lihat perkembangan belajar dan materi yang perlu ditinjau."
      />
      <Result data={d} error={error} />
      {d && (
        <>
          <div className="dash-banner">
            <div>
              <p className="hero-tag">
                <Sparkles size={14} aria-hidden="true" /> Materi adaptif
              </p>
              <h2>Siapkan pelajaran berikutnya.</h2>
              <div className="actions">
                <a className="primary" href="#buat">
                  <Plus /> Buat materi adaptif
                </a>
                <a className="secondary" href="#ppi">
                  <ClipboardList /> Susun rencana (PPI)
                </a>
              </div>
            </div>
            <img src="/kelas.webp" alt="" width="1368" height="912" />
          </div>
          <h2>Ringkasan minggu ini</h2>
          <div className="metrics">
            {[
              [UsersRound, "Siswa aktif", d.active, "peach"],
              [BookOpenCheck, "Materi diadaptasi", d.adapted, "lilac"],
              [
                ChartNoAxesCombined,
                "Rata-rata progres",
                d.average + "%",
                "green",
              ],
            ].map(([Icon, label, value, color]: any) => (
              <div className="metric" key={label}>
                <span className={"tile-icon " + color}>
                  <Icon />
                </span>
                <div>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              </div>
            ))}
          </div>
          <div className="two-col">
            <Graph d={d} />
            <section className="panel">
              <h2>
                <Layers3 /> Antrean tinjauan
              </h2>
              <p className="sub">Draf AI yang menunggu persetujuan guru.</p>
              {d.queue.length ? (
                d.queue.map((m: Data) => (
                  <a className="list-card" key={m.id} href={"#edit/" + m.id}>
                    <div className="list-card-meta">
                      <span
                        className={"lesson-dot tone-" + subjectTone(m.subject)}
                        aria-hidden="true"
                      />
                      <div>
                        <small>{m.subject}</small>
                        <strong>{m.title}</strong>
                      </div>
                    </div>
                    <span className="chip">Tinjau</span>
                  </a>
                ))
              ) : (
                <p>Semua draf sudah ditinjau.</p>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
export function Reports() {
  const [version, v] = useState(0),
    { data: d, error } = useLoad("/dashboard", version),
    [texts, set] = useState<Record<string, string>>({}),
    a = useAction();
  return (
    <>
      <Title
        title="Laporan dan jalur belajar"
        description="Tinjau saran latihan, lalu bagikan ringkasan yang sesuai kepada wali siswa."
      />
      <Result data={d} error={error} />
      {d && (
        <>
          <Graph d={d} />
          <section className="panel">
            <h2>
              Usulan jalur belajar <AI />
            </h2>
            {d.paths.length === 0 && <p>Belum ada hasil latihan.</p>}
            {d.paths.map((p: Data) => (
              <form
                className="subsection"
                key={p.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  void a.run(async () => {
                    await api("/adaptive/" + p.id, "PUT", {
                      text: texts["p" + p.id] ?? p.teacher_override ?? "",
                      level:
                        texts["l" + p.id] ??
                        (p.quiz_score < 70 ? "foundation" : "standard"),
                    });
                    v((x) => x + 1);
                    a.setMessage("Jalur belajar disetujui.");
                  });
                }}
              >
                <strong>
                  {p.name} · {p.title}
                </strong>
                <p>
                  Skor {p.quiz_score}% · {p.attempts} percobaan ·{" "}
                  {p.review_status === "approved"
                    ? "Disetujui"
                    : "Menunggu tinjauan"}
                </p>
                <label>
                  Tingkat latihan
                  <select
                    value={
                      texts["l" + p.id] ??
                      (p.quiz_score < 70 ? "foundation" : "standard")
                    }
                    onChange={(e) =>
                      set({ ...texts, ["l" + p.id]: e.target.value })
                    }
                  >
                    <option value="foundation">Penguatan dasar</option>
                    <option value="standard">Latihan lengkap</option>
                  </select>
                </label>
                <label>
                  Saran atau perubahan guru
                  <textarea
                    value={
                      texts["p" + p.id] ??
                      (p.teacher_override || p.recommended_next_step)
                    }
                    onChange={(e) =>
                      set({ ...texts, ["p" + p.id]: e.target.value })
                    }
                  />
                </label>
                <button className="secondary" disabled={a.busy}>
                  Setujui saran
                </button>
              </form>
            ))}
          </section>
          <section className="panel">
            <h2>Bagikan ringkasan ke orang tua</h2>
            {d.bars.map((s: Data) => (
              <form
                key={s.id}
                className="subsection"
                onSubmit={(e) => {
                  e.preventDefault();
                  void a.run(async () => {
                    await api("/reports/" + s.id, "POST", {
                      body:
                        texts["s" + s.id] ??
                        "Progres belajar " +
                          s.name +
                          " mencapai " +
                          s.value +
                          "%.",
                    });
                    a.setMessage(
                      "Ringkasan dibagikan kepada wali " + s.name + ".",
                    );
                  });
                }}
              >
                <label>
                  Ringkasan untuk wali {s.name}
                  <textarea
                    value={
                      texts["s" + s.id] ??
                      "Progres belajar " +
                        s.name +
                        " mencapai " +
                        s.value +
                        "%."
                    }
                    onChange={(e) =>
                      set({ ...texts, ["s" + s.id]: e.target.value })
                    }
                  />
                </label>
                <button className="secondary" disabled={a.busy}>
                  Bagikan ringkasan
                </button>
              </form>
            ))}
          </section>
          {a.feedback}
        </>
      )}
    </>
  );
}

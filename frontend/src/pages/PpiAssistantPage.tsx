import { useState } from "react";
import { Printer, Sparkles } from "lucide-react";
import { api, type Data } from "../services/api";
import { Title, Result, useAction, useLoad } from "../components/ui";
export function PpiPage() {
  const [ver, refresh] = useState(0),
    { data: plans, error } = useLoad<Data[]>("/ppi", ver),
    roster = useLoad<Data[]>("/students"),
    [current, set] = useState<Data | null>(null),
    [fields, edit] = useState<Data>({}),
    a = useAction();
  function open(p: Data) {
    set(p);
    edit({ ...p.ai_draft });
  }
  async function store(approved: boolean) {
    const p = await api("/ppi/" + current!.id, "PUT", { ...fields, approved });
    open(p);
    refresh((n) => n + 1);
    a.setMessage(
      approved ? "PPI disetujui. Dokumen siap dicetak." : "Draf tersimpan.",
    );
  }
  return (
    <>
      <Title
        title="Rencana individual"
        description="Susun Program Pembelajaran Individual dari profil fungsional dan hasil latihan siswa."
      />
      <Result data={plans && roster.data} error={error || roster.error} />
      {roster.data && (
        <form
          className="panel no-print"
          onSubmit={(e) => {
            e.preventDefault();
            const sid = new FormData(e.currentTarget).get("student");
            void a.run(async () => {
              open(await api("/ppi/" + sid, "POST", {}));
              refresh((n) => n + 1);
            });
          }}
        >
          <label>
            Siswa
            <select required name="student">
              {roster.data
                .filter((x) => x.active)
                .map((s) => (
                  <option value={s.id} key={s.id}>
                    {s.name}
                  </option>
                ))}
            </select>
          </label>
          <button
            className="primary"
            disabled={a.busy || !roster.data.some((x) => x.active)}
          >
            <Sparkles /> Buat draf PPI
          </button>
        </form>
      )}
      {plans && plans.length > 0 && (
        <section className="panel no-print">
          <h2>Rencana tersimpan</h2>
          {plans.map((p) => (
            <button key={p.id} className="list-card" onClick={() => open(p)}>
              <strong>
                PPI {roster.data?.find((x) => x.id === p.student_id)?.name} · #
                {p.id}
              </strong>
              <span className="chip">
                {p.status === "approved" ? "Disetujui" : "Draf AI"}
              </span>
            </button>
          ))}
        </section>
      )}
      {current && (
        <section className="panel print-plan">
          <h2>
            PPI · {roster.data?.find((x) => x.id === current.student_id)?.name}
          </h2>
          <p>
            {current.status === "approved"
              ? "Disetujui guru"
              : "Draf AI · menunggu tinjauan"}
          </p>
          {[
            ["tujuan", "Tujuan belajar"],
            ["proses", "Penyesuaian materi dan proses"],
            ["akomodasi", "Akomodasi yang disarankan"],
          ].map(([k, l]) => (
            <div key={k}>
              <label className="no-print">
                {l}
                <textarea
                  rows={3}
                  value={fields[k] || ""}
                  onChange={(e) => edit({ ...fields, [k]: e.target.value })}
                />
              </label>
              <div className="print-only">
                <h3>{l}</h3>
                <p>{current.approved_content?.[k]}</p>
              </div>
            </div>
          ))}
          <div className="actions no-print">
            <button
              className="primary"
              disabled={a.busy}
              onClick={() => a.run(() => store(true))}
            >
              Setujui PPI
            </button>
            <button
              className="secondary"
              disabled={a.busy}
              onClick={() => a.run(() => store(false))}
            >
              Simpan draf
            </button>
            {current.status === "approved" && (
              <button className="secondary" onClick={() => window.print()}>
                <Printer /> Cetak / PDF
              </button>
            )}
          </div>
        </section>
      )}
      {a.feedback}
    </>
  );
}

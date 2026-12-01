import { useEffect, useState } from "react";
import {
  BookOpen,
  FileCheck2,
  Plus,
  Save,
  UploadCloud,
  Layers3,
} from "lucide-react";
import { api, asData, type Data } from "../services/api";
import { TeacherNarrationPlayer } from "../components/TtsAudioPlayer";
import { isDemoRecording } from "../services/speechVoice";
import {
  Title,
  Result,
  labels,
  subjectTone,
  toneToTileColor,
  useAction,
  useLoad,
  AI,
  useMedia,
} from "../components/ui";
function isSmpMaterial(m: Data) {
  return (
    String(m.level || "").toUpperCase() === "SMP" ||
    String(m.subject || "")
      .toUpperCase()
      .startsWith("SMP ")
  );
}
export function Materials() {
  const { data, error } = useLoad<Data[]>("/materials");
  const groups = data
    ? [
        {
          title: "Jenjang SD",
          items: data.filter((m) => !isSmpMaterial(m)),
        },
        {
          title: "Jenjang SMP",
          items: data.filter((m) => isSmpMaterial(m)),
        },
      ]
    : [];
  return (
    <>
      <Title
        title="Materi adaptif"
        description="Kelola materi SD dan SMP serta versi aksesibel secara terpisah."
        action={
          <a className="primary" href="#buat">
            <Plus /> Buat materi adaptif
          </a>
        }
      />
      <Result data={data} error={error} />
      {groups.map(
        (g) =>
          g.items.length > 0 && (
            <section className="page-stack" key={g.title}>
              <h2>
                {g.title} ({g.items.length} materi)
              </h2>
              <div className="library-grid">
                {g.items.map((m) => (
                  <a href={"#edit/" + m.id} key={m.id} className="panel lib-card">
                    <span
                      className={
                        "tile-icon " + toneToTileColor[subjectTone(m.subject)]
                      }
                    >
                      <BookOpen />
                    </span>
                    <p className="eyebrow">
                      {m.subject} / {m.topic}
                    </p>
                    <h3>{m.title}</h3>
                    <span
                      className={
                        "chip " + (m.status === "approved" ? "ok" : "")
                      }
                    >
                      {m.status === "approved"
                        ? "Disetujui guru"
                        : "Menunggu tinjauan"}
                    </span>
                  </a>
                ))}
              </div>
            </section>
          ),
      )}
    </>
  );
}
export function CreateMaterial() {
  const { data: d, error } = useLoad("/dashboard"),
    a = useAction(),
    [q, question] = useState(false);
  async function submit(form: HTMLFormElement) {
    const f = new FormData(form),
      b: Data = Object.fromEntries(f);
    b.class_id = Number(b.class_id);
    b.questions = [];
    for (const key of ["image", "audio"]) {
      const file = f.get(key) as File;
      b[key] = file?.size ? await asData(file) : "";
    }
    if (q) b.questions = [[b.question, [b.a, b.b], Number(b.correct)]];
    const m = await api("/materials", "POST", b);
    location.hash = "edit/" + m.id;
  }
  return (
    <>
      <Title
        title="Buat materi adaptif"
        description="Masukkan materi sumber. Hasil adaptasi akan masuk ke antrean tinjauan."
      />
      <Result data={d} error={error} />
      {d && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            const f = e.currentTarget;
            void a.run(() => submit(f));
          }}
        >
          <h2>
            <BookOpen /> Materi sumber
          </h2>
          <label>
            Judul materi
            <input name="title" maxLength={180} required />
          </label>
          <div className="two-col">
            <label>
              Jenjang
              <select name="level" defaultValue="SD" required>
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
              </select>
            </label>
            <label>
              Mata pelajaran
              <input required name="subject" maxLength={80} />
            </label>
          </div>
          <label>
            Topik
            <input required name="topic" maxLength={100} />
          </label>
          <label>
            Kelas
            <select name="class_id" required>
              {d.classes.map((c: Data) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Isi materi
            <textarea
              rows={6}
              required
              name="original_content"
              maxLength={12000}
            />
          </label>
          <label>
            Gambar pendukung (opsional, maksimum 5 MB)
            <input
              type="file"
              name="image"
              accept="image/png,image/jpeg,image/webp"
            />
          </label>
          <label>
            Audio penjelasan (opsional, maksimum 5 MB)
            <input
              type="file"
              name="audio"
              accept="audio/wav,audio/mpeg,audio/ogg,audio/webm,audio/mp4"
            />
          </label>
          <label>
            Transkrip atau teks keterangan (opsional)
            <textarea
              name="transcript"
              placeholder="[0.00-5.00] Penjelasan guru"
              maxLength={8000}
            />
          </label>
          <label className="option">
            <input
              type="checkbox"
              checked={q}
              onChange={(e) => question(e.target.checked)}
            />{" "}
            Tambahkan soal latihan
          </label>
          {q && (
            <fieldset>
              <legend>Latihan</legend>
              <label>
                Pertanyaan
                <input name="question" required />
              </label>
              <label>
                Pilihan A<input name="a" required />
              </label>
              <label>
                Pilihan B<input name="b" required />
              </label>
              <label>
                Jawaban benar
                <select name="correct">
                  <option value={0}>A</option>
                  <option value={1}>B</option>
                </select>
              </label>
            </fieldset>
          )}
          <button className="primary" disabled={a.busy}>
            <UploadCloud />
            {a.busy ? "Membuat draf…" : "Buat draf adaptasi"}
          </button>
          {a.feedback}
        </form>
      )}
    </>
  );
}
export function Review({ id }: { id: number }) {
  const [ver, reload] = useState(0),
    { data: m, error } = useLoad("/materials/" + id, ver),
    [items, set] = useState<Data[]>([]),
    a = useAction();
  const image = useMedia(m?.media_urls.image),
    audio = useMedia(m?.media_urls.audio);
  useEffect(() => {
    set(
      m?.adaptations.map((x: Data) => ({
        id: x.id,
        type: x.adaptation_type,
        text: x.teacher_edited_output ?? x.ai_generated_output,
        enabled: x.enabled,
      })) || [],
    );
  }, [m]);
  function change(i: number, v: Data) {
    set(items.map((x, j) => (j === i ? { ...x, ...v } : x)));
  }
  async function store(publish: boolean) {
    await api("/materials/" + id + "/review", "PUT", {
      adaptations: items,
      publish,
      expected_updated_at: m?.updated_at,
    });
    reload((x) => x + 1);
    a.setMessage(
      publish
        ? "Materi diterbitkan dan dapat dibuka siswa."
        : "Perubahan disimpan sebagai draf.",
    );
  }
  return (
    <>
      <Title kicker="Materi adaptif" title="Tinjauan guru" />
      <Result data={m} error={error} />
      {m && (
        <>
          <section className="panel">
            <span className="chip">
              {m.status === "approved"
                ? "Disetujui guru"
                : "Draf menunggu tinjauan"}
            </span>
            <h2>{m.title}</h2>
            <p className="prose">{m.original_content}</p>
            {image.url && (
              <img
                className="lesson-image"
                alt="Gambar sumber untuk ditinjau guru"
                src={image.url}
              />
            )}{" "}
            {audio.url &&
              (isDemoRecording(m.media_urls.audio) ? (
                <TeacherNarrationPlayer
                  caption={
                    items.find((x) => x.type === "caption")?.text ||
                    m.adaptations.find(
                      (x: Data) => x.adaptation_type === "caption",
                    )?.teacher_edited_output ||
                    m.adaptations.find(
                      (x: Data) => x.adaptation_type === "caption",
                    )?.ai_generated_output ||
                    ""
                  }
                  fallbackUrl={audio.url}
                  label="Putar rekaman sumber"
                />
              ) : (
                <audio controls aria-label="Rekaman sumber" src={audio.url} />
              ))}
          </section>
          <section className="panel">
            <h2>
              <Layers3 /> Adaptasi materi <AI />
            </h2>
            <p className="sub">
              Periksa makna, angka, dan deskripsi. Hanya versi aktif yang
              diterbitkan kepada siswa.
            </p>
            {items.map((x, i) => (
              <div key={x.id} className="subsection">
                <label>
                  {labels[x.type]}
                  <textarea
                    rows={3}
                    value={x.text}
                    onChange={(e) => change(i, { text: e.target.value })}
                  />
                </label>
                <label className="option">
                  <input
                    type="checkbox"
                    checked={x.enabled}
                    onChange={(e) => change(i, { enabled: e.target.checked })}
                  />{" "}
                  Gunakan {labels[x.type]?.toLowerCase()} ini
                </label>
              </div>
            ))}
            <div className="actions">
              <button
                className="primary"
                disabled={a.busy}
                onClick={() => a.run(() => store(true))}
              >
                <FileCheck2 /> Setujui &amp; publikasikan
              </button>
              <button
                className="secondary"
                disabled={a.busy}
                onClick={() => a.run(() => store(false))}
              >
                <Save /> Simpan draf
              </button>
            </div>
            {a.feedback}
          </section>
        </>
      )}
    </>
  );
}

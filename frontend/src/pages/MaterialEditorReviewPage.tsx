import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  ClipboardCheck,
  FileCheck2,
  Layers3,
  Plus,
  Save,
  Table2,
  UploadCloud,
} from "lucide-react";
import { api, asData, type Data } from "../services/api";
import {
  SyncedNativeAudio,
  TeacherNarrationPlayer,
} from "../components/TtsAudioPlayer";
import { ModuleQuestionAdditions } from "../components/ModuleQuestionAdditions";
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

const SUBJECT_OPTIONS = [
  ["pendidikan_pancasila", "Pendidikan Pancasila"],
  ["bahasa_indonesia", "Bahasa Indonesia"],
  ["matematika", "Matematika"],
  ["ipas", "IPAS (SD)"],
  ["ipa", "Ilmu Pengetahuan Alam (IPA - SMP)"],
  ["ips", "Ilmu Pengetahuan Sosial (IPS - SMP)"],
  ["pjok", "PJOK"],
  ["bahasa_inggris", "Bahasa Inggris"],
  ["informatika", "Informatika (SMP)"],
  ["koding_ka", "Koding dan Kecerdasan Artifisial"],
  ["seni_budaya", "Seni Budaya"],
  ["prakarya", "Prakarya (SMP)"],
  ["pendidikan_agama", "Pendidikan Agama & Budi Pekerti"],
  ["muatan_lokal", "Muatan Lokal"],
];

const SUBJECT_KEY_ORDER = [
  "pendidikan_pancasila",
  "bahasa_indonesia",
  "matematika",
  "ipas",
  "ipa",
  "ips",
  "bahasa_inggris",
  "pjok",
  "informatika",
  "koding_ka",
  "seni_budaya",
  "prakarya",
  "pendidikan_agama",
  "muatan_lokal",
  "kebutuhan_khusus",
];

function teacherSubjectGroupKey(m: Data): string {
  return `${m.subject_key || "lainnya"}::${m.variant_key || "default"}`;
}

function teacherSubjectOrderWeight(a: Data, b: Data): number {
  const ai = SUBJECT_KEY_ORDER.indexOf(String(a.subject_key || ""));
  const bi = SUBJECT_KEY_ORDER.indexOf(String(b.subject_key || ""));
  const aw = ai === -1 ? 999 : ai;
  const bw = bi === -1 ? 999 : bi;
  if (aw !== bw) return aw - bw;
  return String(a.variant_key || "").localeCompare(String(b.variant_key || ""));
}

function itemSeqWeight(m: Data): number {
  const act = m.activity_type || "module";
  if (act === "uts") return 100;
  if (act === "uas") return 200;
  return Number(m.module_number ?? 99);
}

export function Materials() {
  const { data, error } = useLoad<Data[]>("/materials");
  const matrixLoad = useLoad<Data[]>("/matrix");
  const [tab, setTab] = useState<string>("SD_1");
  const [subjectFilter, setSubjectFilter] = useState<string>("ALL");

  const unmapped = (data || []).filter((m) => m.needs_mapping);
  const matrixNameMap = new Map<string, string>();
  for (const row of matrixLoad.data || []) {
    const key = `${row.level || "SD"}|${row.grade ?? ""}|${row.subject_key || ""}|${row.variant_key || "default"}`;
    const label = row.variant_label
      ? `${row.subject_name} (${row.variant_label})`
      : row.subject_name;
    matrixNameMap.set(key, label);
  }

  function switchTab(nextTab: string) {
    setTab(nextTab);
    setSubjectFilter("ALL");
  }

  function gradeStats(isSmp: boolean, g: number) {
    const matching = (data || []).filter((m) =>
      isSmp
        ? isSmpMaterial(m) && Number(m.grade) === g
        : !isSmpMaterial(m) && Number(m.grade) === g,
    );
    const modCount = matching.filter(
      (m) => (m.activity_type || "module") === "module",
    ).length;
    const examCount = matching.length - modCount;
    return { total: matching.length, modCount, examCount };
  }

  function renderCards(items: Data[]) {
    if (!items.length) {
      return <p className="sub">Belum ada materi untuk pilihan ini.</p>;
    }
    return (
      <div className="library-grid">
        {items.map((m) => {
          const isExam = m.activity_type === "uts" || m.activity_type === "uas";
          const iconBadge = isExam
            ? String(m.activity_type).toUpperCase()
            : m.module_number
              ? `M${m.module_number}`
              : null;
          return (
            <a
              href={"#edit/" + m.id}
              key={m.id}
              className={"panel lib-card" + (isExam ? " exam-card" : "")}
            >
              <span className="icon-count-wrap">
                <span
                  className={
                    "tile-icon " + toneToTileColor[subjectTone(m.subject)]
                  }
                >
                  {isExam ? <ClipboardCheck /> : <BookOpen />}
                </span>
                {iconBadge && (
                  <span className="icon-count-badge" aria-hidden="true">
                    {iconBadge}
                  </span>
                )}
              </span>
              <p className="eyebrow">
                {m.subject} / {m.topic}
              </p>
              <h3>{m.title}</h3>
              <div className="actions" style={{ marginTop: "0.35rem" }}>
                <span className={"chip " + (m.status === "approved" ? "ok" : "")}>
                  {m.status === "approved"
                    ? "Disetujui guru"
                    : "Menunggu tinjauan"}
                </span>
                {isExam ? (
                  <span className="chip">{String(m.activity_type).toUpperCase()}</span>
                ) : m.module_number ? (
                  <span className="chip">Modul {m.module_number}</span>
                ) : null}
                <span className="chip">{m.question_count ?? 0} soal</span>
              </div>
            </a>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <Title
        title="Materi adaptif & kurikulum"
        description="Kelola materi SD (Kelas 1–6) & SMP (Kelas 7–9) terpisah per jenjang, kelas, dan mata pelajaran."
        action={
          <a className="primary" href="#buat">
            <Plus /> Buat materi adaptif
          </a>
        }
      />
      <Result data={data} error={error} />

      {unmapped.length > 0 && (
        <section className="panel" aria-label="Materi menunggu pemetaan kelas">
          <h2>
            <AlertTriangle /> Perlu pemetaan kelas ({unmapped.length} materi)
          </h2>
          <p className="sub">
            Materi warisan di bawah ini mempertahankan ID serta riwayat siswa,
            namun kelas atau mata pelajaran terstrukturnya belum ditetapkan.
          </p>
          {renderCards(unmapped)}
        </section>
      )}

      {data && (
        <>
          <section className="panel level-tabs-stack" aria-label="Filter jenjang dan kelas">
            <div className="level-tab-row">
              <span className="level-tab-label" id="tab-label-sd">Jenjang SD</span>
              <div className="actions" role="tablist" aria-labelledby="tab-label-sd" style={{ margin: 0 }}>
                {[1, 2, 3, 4, 5, 6].map((g) => {
                  const st = gradeStats(false, g);
                  return (
                    <button
                      key={`SD_${g}`}
                      type="button"
                      role="tab"
                      aria-selected={tab === `SD_${g}`}
                      className={tab === `SD_${g}` ? "primary" : "secondary"}
                      onClick={() => switchTab(`SD_${g}`)}
                    >
                      <span>SD Kelas {g}</span>
                      <span className="tab-count-pill">{st.modCount} modul</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="level-tab-row">
              <span className="level-tab-label" id="tab-label-smp">Jenjang SMP</span>
              <div className="actions" role="tablist" aria-labelledby="tab-label-smp" style={{ margin: 0 }}>
                {[7, 8, 9].map((g) => {
                  const st = gradeStats(true, g);
                  return (
                    <button
                      key={`SMP_${g}`}
                      type="button"
                      role="tab"
                      aria-selected={tab === `SMP_${g}`}
                      className={tab === `SMP_${g}` ? "primary" : "secondary"}
                      onClick={() => switchTab(`SMP_${g}`)}
                    >
                      <span>SMP Kelas {g}</span>
                      <span className="tab-count-pill">{st.modCount} modul</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="level-tab-row">
              <span className="level-tab-label" id="tab-label-matrix">Ringkasan</span>
              <div className="actions" role="tablist" aria-labelledby="tab-label-matrix" style={{ margin: 0 }}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "MATRIX"}
                  className={tab === "MATRIX" ? "primary" : "secondary"}
                  onClick={() => switchTab("MATRIX")}
                >
                  <Table2 size={16} aria-hidden="true" /> Matriks Cakupan
                  {matrixLoad.data && (
                    <span className="tab-count-pill">
                      {matrixLoad.data.length} baris
                    </span>
                  )}
                </button>
              </div>
            </div>
          </section>

          {tab === "MATRIX" ? (
            <section className="panel">
              <h2>Matriks Cakupan Kurikulum SD &amp; SMP (Versi KM-2025.1)</h2>
              <Result data={matrixLoad.data} error={matrixLoad.error} />
              {matrixLoad.data && (
                <div className="coverage-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th scope="col">Jenjang &amp; Kelas</th>
                        <th scope="col">Mata Pelajaran / Varian</th>
                        <th scope="col">Status</th>
                        <th scope="col">Modul</th>
                        <th scope="col">Rentang Soal</th>
                        <th scope="col">UTS</th>
                        <th scope="col">UAS</th>
                        <th scope="col">Keterangan Sumber</th>
                      </tr>
                    </thead>
                    <tbody>
                      {matrixLoad.data.map((row: Data) => {
                        const cov = row.coverage || {};
                        const label = row.variant_label
                          ? `${row.subject_name} (${row.variant_label})`
                          : row.subject_name;
                        return (
                          <tr key={row.stable_key}>
                            <td>
                              {row.level || "SD"} {row.grade}
                            </td>
                            <td>{label}</td>
                            <td>{row.requirement_status}</td>
                            <td>
                              {cov.published_modules ?? 0}/{row.target_modules}
                            </td>
                            <td>
                              {cov.min_questions != null
                                ? `${cov.min_questions}-${cov.max_questions}`
                                : "-"}
                            </td>
                            <td>{cov.uts_published ? "Terbit" : cov.has_uts ? "Draf" : "-"}</td>
                            <td>{cov.uas_published ? "Terbit" : cov.has_uas ? "Draf" : "-"}</td>
                            <td>
                              {row.missing_source_note ||
                                row.transition_note ||
                                row.availability_status}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : (
            (() => {
              const isSmp = tab.startsWith("SMP_");
              const lvl = isSmp ? "SMP" : "SD";
              const gNum = Number(tab.replace(/^(SD|SMP)_/, ""));
              const items = data.filter((m) =>
                isSmp
                  ? isSmpMaterial(m) && Number(m.grade) === gNum
                  : !isSmpMaterial(m) && Number(m.grade) === gNum,
              );
              const groupMap = new Map<string, { label: string; sample: Data; items: Data[] }>();
              for (const m of items) {
                const gk = teacherSubjectGroupKey(m);
                const mKey = `${lvl}|${gNum}|${m.subject_key || ""}|${m.variant_key || "default"}`;
                const cleanFallback = String(m.subject || "Mata Pelajaran").replace(
                  /^(SD|SMP)\s*·\s*(Kelas\s*\d+\s*·\s*)?/i,
                  "",
                );
                const label = matrixNameMap.get(mKey) || cleanFallback;
                const existing = groupMap.get(gk);
                if (existing) {
                  existing.items.push(m);
                } else {
                  groupMap.set(gk, { label, sample: m, items: [m] });
                }
              }
              const groups = Array.from(groupMap.entries())
                .map(([key, val]) => ({
                  key,
                  label: val.label,
                  sample: val.sample,
                  items: [...val.items].sort((a, b) => itemSeqWeight(a) - itemSeqWeight(b)),
                }))
                .sort((a, b) => teacherSubjectOrderWeight(a.sample, b.sample));
              const totalClassMods = items.filter(
                (m) => (m.activity_type || "module") === "module",
              ).length;
              const visibleGroups =
                subjectFilter === "ALL"
                  ? groups
                  : groups.filter((g) => g.key === subjectFilter);

              return (
                <section className="page-stack">
                  <div className="panel" style={{ marginBottom: 0 }}>
                    <div className="teacher-subject-head" style={{ marginBottom: "0.35rem" }}>
                      <div>
                        <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
                          Ruang Kelas · {lvl} Kelas {gNum}
                        </p>
                        <h2 style={{ margin: 0 }}>
                          Jenjang {lvl} Kelas {gNum} ({groups.length} mapel · {totalClassMods} modul)
                        </h2>
                      </div>
                      <span className="chip">{items.length} total materi &amp; ujian</span>
                    </div>
                    <p className="sub" style={{ margin: "0.25rem 0 0.5rem" }}>
                      Setiap mata pelajaran ditempatkan terpisah agar modul IPA bersama IPA, IPS bersama IPS, dan mudah disortir per mata pelajaran.
                    </p>
                    {groups.length > 0 && (
                      <div
                        className="subject-filter-bar"
                        role="group"
                        aria-label={`Filter mata pelajaran ${lvl} Kelas ${gNum}`}
                      >
                        <button
                          type="button"
                          className={subjectFilter === "ALL" ? "primary" : "secondary"}
                          onClick={() => setSubjectFilter("ALL")}
                        >
                          Semua Mapel
                          <span className="tab-count-pill">{groups.length}</span>
                        </button>
                        {groups.map((grp) => {
                          const mCount = grp.items.filter(
                            (m) => (m.activity_type || "module") === "module",
                          ).length;
                          return (
                            <button
                              key={grp.key}
                              type="button"
                              className={
                                subjectFilter === grp.key ? "primary" : "secondary"
                              }
                              onClick={() => setSubjectFilter(grp.key)}
                            >
                              {grp.label}
                              <span className="tab-count-pill">{mCount}m</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {!visibleGroups.length ? (
                    <section className="panel">
                      <p className="sub">Belum ada materi untuk pilihan ini.</p>
                    </section>
                  ) : (
                    visibleGroups.map((grp) => {
                      const tone = subjectTone(grp.label);
                      const modItems = grp.items.filter(
                        (m) => (m.activity_type || "module") === "module",
                      );
                      const examItems = grp.items.filter(
                        (m) => m.activity_type === "uts" || m.activity_type === "uas",
                      );
                      return (
                        <section key={grp.key} className="panel">
                          <div className="teacher-subject-head">
                            <div className="teacher-subject-title">
                              <span className="icon-count-wrap">
                                <span
                                  className={"tile-icon " + toneToTileColor[tone]}
                                  aria-hidden="true"
                                >
                                  <BookOpen />
                                </span>
                                <span className="icon-count-badge" aria-hidden="true">
                                  {modItems.length}
                                </span>
                              </span>
                              <div>
                                <p className="eyebrow" style={{ marginBottom: "0.15rem" }}>
                                  {lvl} Kelas {gNum}
                                </p>
                                <h3>{grp.label}</h3>
                              </div>
                            </div>
                            <div className="actions" style={{ margin: 0 }}>
                              <span className="chip">{modItems.length} modul</span>
                              {examItems.length > 0 && (
                                <span className="chip">{examItems.length} ujian</span>
                              )}
                            </div>
                          </div>
                          {modItems.length > 0 && renderCards(modItems)}
                          {examItems.length > 0 && (
                            <div className="subject-group-section">
                              <div className="subject-group-head">
                                <strong style={{ fontSize: "0.95rem" }}>
                                  Ujian Tengah &amp; Akhir Semester ({grp.label})
                                </strong>
                                <span className="chip">{examItems.length} ujian</span>
                              </div>
                              {renderCards(examItems)}
                            </div>
                          )}
                        </section>
                      );
                    })
                  )}
                </section>
              );
            })()
          )}
        </>
      )}
    </>
  );
}

export function CreateMaterial() {
  const { data: d, error } = useLoad("/dashboard"),
    a = useAction(),
    [q, question] = useState(false),
    [levelChoice, setLevelChoice] = useState("SD");
  const createGrades = levelChoice === "SMP" ? [7, 8, 9] : [1, 2, 3, 4, 5, 6];
  async function submit(form: HTMLFormElement) {
    const f = new FormData(form),
      b: Data = Object.fromEntries(f);
    b.class_id = Number(b.class_id);
    if (b.grade) b.grade = Number(b.grade);
    else b.grade = null;
    if (b.module_number) b.module_number = Number(b.module_number);
    else b.module_number = null;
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
              <select
                name="level"
                value={levelChoice}
                onChange={(e) => setLevelChoice(e.target.value)}
                required
              >
                <option value="SD">SD</option>
                <option value="SMP">SMP</option>
              </select>
            </label>
            <label>
              Kelas {levelChoice} (opsional)
              <select key={levelChoice} name="grade" defaultValue={String(createGrades[0])}>
                <option value="">Belum ditetapkan</option>
                {createGrades.map((g) => (
                  <option key={g} value={g}>
                    Kelas {g} {levelChoice}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="two-col">
            <label>
              Mata pelajaran
              <input required name="subject" maxLength={80} />
            </label>
            <label>
              Urutan modul / Jenis
              <select name="module_number" defaultValue="1">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((n) => (
                  <option key={n} value={n}>
                    Modul {n}
                  </option>
                ))}
                <option value="">Tanpa nomor</option>
              </select>
            </label>
          </div>
          <label>
            Topik
            <input required name="topic" maxLength={100} />
          </label>
          <label>
            Kelas siswa (ruang kelas)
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
            Tambahkan satu contoh soal ke draf
          </label>
          {q && (
            <fieldset>
              <legend>Latihan draf</legend>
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
    [meta, setMeta] = useState<Data>({}),
    [additions, setAdditions] = useState<[string, string[], number, string][]>([]),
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
    if (m) {
      setAdditions([]);
      setMeta({
        level: m.level || "SD",
        grade: m.grade ?? "",
        subject_key: m.subject_key || "",
        activity_type: m.activity_type || "module",
        module_number: m.module_number ?? "",
        title: m.title || "",
        topic: m.topic || "",
      });
    }
  }, [m]);
  function change(i: number, v: Data) {
    set(items.map((x, j) => (j === i ? { ...x, ...v } : x)));
  }
  async function store(publish: boolean) {
    await api("/materials/" + id + "/review", "PUT", {
      ...meta,
      grade: meta.grade === "" ? null : Number(meta.grade),
      module_number:
        meta.module_number === "" ? null : Number(meta.module_number),
      adaptations: items,
      ...(meta.activity_type === "module" && additions.length ? { questions: [...m!.questions, ...additions] } : {}),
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
            <div className="actions" style={{ marginBottom: "0.75rem" }}>
              <span className="chip">
                {m.status === "approved"
                  ? "Disetujui guru"
                  : "Draf menunggu tinjauan"}
              </span>
              <span className="chip">
                {m.questions?.length ?? m.question_count ?? 0} soal tersedia
              </span>
              {m.needs_mapping && (
                <span className="chip retry">Perlu pemetaan kelas</span>
              )}
            </div>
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
                <SyncedNativeAudio ariaLabel="Rekaman sumber" src={audio.url} />
              ))}
          </section>

          <section className="panel">
            <h2>Pemetaan Kurikulum &amp; Metadata</h2>
            <div className="two-col">
              <label>
                Jenjang
                <select
                  value={meta.level || "SD"}
                  onChange={(e) => {
                    const lvl = e.target.value;
                    const g = Number(meta.grade);
                    const valid = lvl === "SMP" ? g >= 7 && g <= 9 : g >= 1 && g <= 6;
                    setMeta({ ...meta, level: lvl, grade: valid ? meta.grade : "" });
                  }}
                >
                  <option value="SD">SD</option>
                  <option value="SMP">SMP</option>
                </select>
              </label>
              <label>
                Kelas {meta.level || "SD"}
                <select
                  value={String(meta.grade ?? "")}
                  onChange={(e) => setMeta({ ...meta, grade: e.target.value })}
                >
                  <option value="">Belum ditetapkan</option>
                  {((meta.level || "SD") === "SMP" ? [7, 8, 9] : [1, 2, 3, 4, 5, 6]).map((g) => (
                    <option key={g} value={g}>
                      Kelas {g} {meta.level || "SD"}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Mata pelajaran terstruktur
                <select
                  value={meta.subject_key || ""}
                  onChange={(e) =>
                    setMeta({ ...meta, subject_key: e.target.value })
                  }
                >
                  <option value="">Pilih mapel</option>
                  {SUBJECT_OPTIONS.map(([val, lbl]) => (
                    <option key={val} value={val}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Jenis &amp; Nomor Modul
                <div className="two-col">
                  <select
                    value={meta.activity_type || "module"}
                    onChange={(e) =>
                      setMeta({ ...meta, activity_type: e.target.value })
                    }
                  >
                    <option value="module">Modul</option>
                    <option value="uts">UTS (setelah modul 6)</option>
                    <option value="uas">UAS (setelah modul 12)</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    placeholder="No. 1-12"
                    value={String(meta.module_number ?? "")}
                    onChange={(e) =>
                      setMeta({ ...meta, module_number: e.target.value })
                    }
                  />
                </div>
              </label>
            </div>
          </section>

          {meta.activity_type === "module" && (
            <ModuleQuestionAdditions key={m.id} existing={m.questions || []} additions={additions} change={setAdditions} />
          )}
          <section className="panel">
            <h2>
              <Layers3 /> Adaptasi materi <AI />
            </h2>
            <p className="sub">
              Periksa makna, angka, dan deskripsi. Siapkan 10–15 soal untuk setiap modul atau ujian.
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

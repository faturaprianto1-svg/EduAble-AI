import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Layers3,
  MessageCircle,
  Send,
  Headphones,
  Sparkles,
  Star,
} from "lucide-react";
import { AccessibilityToolbar } from "../components/AccessibilityToolbar";
import { TeacherNarrationPlayer, TtsAudioPlayer } from "../components/TtsAudioPlayer";
import { isDemoRecording } from "../services/speechVoice";
import {
  AI,
  Busy,
  Notice,
  subjectTone,
  useAction,
  useMedia,
} from "../components/ui";
import { usePrefs } from "../context/AccessibilityContext";
import {
  api,
  ApiError,
  credentials,
  type Data,
  type User,
} from "../services/api";
function Assistant({
  mid,
  topic,
  title,
}: {
  mid: number;
  topic: string;
  title: string;
}) {
  const [q, ask] = useState(""),
    [answer, set] = useState<Data | null>(null);
  const a = useAction();
  const suggestions = [
    `Apa inti dari materi ${title}?`,
    `Jelaskan ${topic.toLowerCase()} dengan contoh sederhana`,
  ];
  return (
    <section className="panel">
      <h2>
        <MessageCircle /> Tanya Asisten EduAble
      </h2>
      <p className="sub">
        Tanyakan konsep dari materi yang sedang kamu baca, atau pilih ide
        pertanyaan di bawah ini.
      </p>
      <div className="prompt-chips" role="group" aria-label="Contoh pertanyaan">
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            className="prompt-chip"
            onClick={() => ask(s)}
          >
            <Sparkles size={14} aria-hidden="true" />
            {s}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void a.run(async () =>
            set(
              await api("/materials/" + mid + "/assistant", "POST", {
                question: q,
              }),
            ),
          );
        }}
      >
        <label>
          Pertanyaanmu
          <input
            required
            maxLength={450}
            value={q}
            onChange={(e) => ask(e.target.value)}
            placeholder="Ketik pertanyaanmu tentang materi ini…"
          />
        </label>
        <button className="primary" disabled={a.busy}>
          <Send />
          Kirim pertanyaan
        </button>
      </form>
      {a.feedback}
      {answer && (
        <div className="inset assistant-answer" role="status">
          <strong>
            {answer.grounded
              ? "Dijawab oleh Asisten EduAble (AI)"
              : "Asisten EduAble"}
          </strong>
          <p>{answer.answer}</p>
          <TtsAudioPlayer
            compact
            mid={mid}
            text={answer.answer}
            label="Baca jawaban"
          />
        </div>
      )}
    </section>
  );
}
function formatQuestionSpeech(
  index: number,
  question: string,
  options: string[],
): string {
  const trimmed = question.trim();
  const endPunct = trimmed.endsWith("?") ? "?" : ".";
  const cleanQ = trimmed
    .replace(/…|\.{3,}/g, "titik-titik")
    .replace(/\s+/g, " ")
    .replace(/[.?!]+$/, "");
  const choices = options
    .map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${opt}`)
    .join(". ");
  return `Nomor ${index + 1}, ${cleanQ}${endPunct} ${choices}.`;
}
function Exercise({
  m,
  onCompleted,
}: {
  m: Data;
  onCompleted?: () => void;
}) {
  const { p } = usePrefs();
  const [answers, set] = useState<Record<number, number>>({}),
    [result, show] = useState<Data | null>(null),
    a = useAction();
  const qs = m.questions as [string, string[]][];
  if (!qs.length) return null;
  const answeredCount = qs.filter((_, i) => answers[i] !== undefined).length;
  return (
    <section className="panel">
      <div className="quiz-head-row">
        <div>
          <p className="eyebrow">Uji pemahaman · Pilihan ganda</p>
          <h2>{m.reinforcement ? "Latihan penguatan" : "Latihan mandiri"}</h2>
        </div>
        <span className="chip quiz-count">
          {answeredCount}/{qs.length} soal terjawab
        </span>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void a.run(async () => {
            show(
              await api("/materials/" + m.id + "/quiz", "POST", {
                answers: qs.map((_, i) => answers[i]),
              }),
            );
            onCompleted?.();
          });
        }}
      >
        {qs.map(([q, options], i) => (
          <fieldset key={q}>
            <legend>
              {i + 1}. {q}
            </legend>
            <TtsAudioPlayer
              compact
              mid={m.id}
              text={formatQuestionSpeech(i, q, options)}
              label={"Bacakan soal " + (i + 1)}
            />
            {options.map((o, j) => {
              const letter = String.fromCharCode(65 + j);
              return (
                <label
                  className={
                    "option option-card" +
                    (answers[i] === j ? " is-selected" : "")
                  }
                  key={j}
                >
                  <input
                    type="radio"
                    name={"q" + i}
                    checked={answers[i] === j}
                    required
                    onChange={() => {
                      set({ ...answers, [i]: j });
                      show(null);
                    }}
                  />
                  <span className="option-letter">{letter}</span>
                  <span>{o}</span>
                </label>
              );
            })}
          </fieldset>
        ))}
        <button className="primary" disabled={a.busy}>
          Periksa jawaban
        </button>
      </form>
      {a.feedback}
      {result && (
        <div
          className={
            "score-banner " +
            (result.score >= 70 ? "is-great " : "is-encourage ") +
            (p.hearing_settings.visual_alerts ? "visual-alert" : "")
          }
          role="status"
        >
          <div className="score-banner-head">
            <span className="score-medal" aria-hidden="true">
              {result.score >= 70 ? <Award /> : <Star />}
            </span>
            <div>
              <strong>Skor {result.score} dari 100</strong>
              <p className="score-sub">
                {result.score >= 80
                  ? "Kerja bagus! Kamu memahami materi ini dengan baik."
                  : "Langkah yang baik! Coba tinjau kembali soal yang belum tepat."}
              </p>
            </div>
          </div>
          <div className="score-chips">
            {result.correct.map((v: boolean, i: number) => (
              <span
                key={i}
                className={"chip " + (v ? "ok" : "retry")}
              >
                Soal {i + 1} {v ? "benar" : "perlu diulangi"}
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
function Content({
  m,
  offline,
  onCompleted,
}: {
  m: Data;
  offline: boolean;
  onCompleted?: () => void;
}) {
  const { p } = usePrefs(),
    v = p.visual_settings,
    h = p.hearing_settings,
    a = m.adaptations || {};
  const tone = subjectTone(m.subject);
  const text =
    h.simplified_text && a.simplified ? a.simplified : m.original_content;
  const image = useMedia(m.media_urls.image),
    audio = useMedia(m.media_urls.audio);
  const [time, tick] = useState(0);
  const caps = String(a.caption || "").split("\n");
  const parts = caps.map((s) => s.match(/^\[([\d.]+)-([\d.]+)\]\s*(.*)$/));
  const caption = parts.every(Boolean)
    ? parts
        .filter((x) => x && +x[1] <= time && +x[2] > time)
        .map((x) => x![3])
        .join(" ")
    : a.caption;
  return (
    <>
      <AccessibilityToolbar simple={!!a.simplified} />
      <article className="panel reading">
        <div className="lesson-meta-row">
          <p className={"subject-pill tone-" + tone}>
            <BookOpen size={15} aria-hidden="true" />
            {m.subject} / {m.topic}
          </p>
          {h.simplified_text && a.simplified && (
            <span className="chip">Teks sederhana · AI ditinjau guru</span>
          )}
        </div>
        <h1>{m.title}</h1>
        {text
          .split("\n")
          .filter(Boolean)
          .map((x: string, i: number) => (
            <p key={i}>{x}</p>
          ))}
        {!offline && (
          <TtsAudioPlayer mid={m.id} text={text} compact={!v.screen_reader} />
        )}
        {image.url && (
          <figure className="lesson-figure">
            <img
              className="lesson-image"
              src={image.url}
              alt={a.alt_text || "Ilustrasi materi " + m.title}
            />
            {v.auto_alt_text && a.alt_text && (
              <figcaption>
                <strong>Deskripsi gambar (AI)</strong>
                <p>{a.alt_text}</p>
                {!offline && (
                  <TtsAudioPlayer
                    compact
                    mid={m.id}
                    text={a.alt_text}
                    label="Bacakan deskripsi"
                  />
                )}
              </figcaption>
            )}
          </figure>
        )}
        <Notice error>{image.error || audio.error}</Notice>
        {audio.url && (
          <div>
            <h2>
              <Headphones /> Rekaman guru
            </h2>
            {isDemoRecording(m.media_urls.audio) && a.caption ? (
              <TeacherNarrationPlayer
                caption={a.caption}
                fallbackUrl={audio.url}
                onTimeChange={tick}
              />
            ) : (
              <audio
                controls
                src={audio.url}
                aria-label="Rekaman penjelasan guru"
                onTimeUpdate={(e) => tick(e.currentTarget.currentTime)}
              />
            )}
          </div>
        )}
        {h.auto_caption && a.caption && (
          <div className="inset" style={{ fontSize: h.caption_size + "rem" }}>
            <strong>Teks keterangan (AI)</strong>
            <p>{caption || "Menunggu segmen rekaman…"}</p>
          </div>
        )}
        {h.written_summary && a.summary && (
          <aside className="summary">
            <strong>
              Ringkasan tertulis <AI />
            </strong>
            <p>{a.summary}</p>
          </aside>
        )}
        {m.progress?.recommendation && (
          <p className="notice">
            <CheckCircle2 /> Saran guru · {m.progress.recommendation}
          </p>
        )}
      </article>
      {!offline && (
        <>
          <Exercise m={m} onCompleted={onCompleted} />
          <Assistant mid={m.id} topic={m.topic} title={m.title} />
        </>
      )}
    </>
  );
}
type LevelChoice = "SD" | "SMP";
function byLevel(items: Data[], lv: LevelChoice) {
  return items.filter(
    (x) =>
      String(x.level || "").toUpperCase() === lv ||
      String(x.subject || "")
        .toUpperCase()
        .startsWith(lv + " "),
  );
}
function inferLevel(item?: Data): LevelChoice {
  if (
    item &&
    (String(item.level || "").toUpperCase() === "SMP" ||
      String(item.subject || "")
        .toUpperCase()
        .startsWith("SMP "))
  ) {
    return "SMP";
  }
  return "SD";
}
export function StudentLearningPage({ user, id }: { user: User; id?: number }) {
  const key = "eduable.lesson." + user.id;
  const levelKey = "eduable.level." + user.id;
  const [list, set] = useState<Data[]>([]),
    [level, setLevelState] = useState<LevelChoice | null>(() => {
      const saved = sessionStorage.getItem(levelKey);
      if (saved === "SD" || saved === "SMP") return saved;
      return null;
    }),
    [ver, refresh] = useState(0),
    [err, error] = useState(""),
    [offline, off] = useState(false),
    [loading, busy] = useState(true);
  function chooseLevel(next: LevelChoice | null, targetHash?: string) {
    setLevelState(next);
    if (next) sessionStorage.setItem(levelKey, next);
    else sessionStorage.removeItem(levelKey);
    if (targetHash !== undefined) location.hash = targetHash;
  }
  useEffect(() => {
    let active = true;
    if (!list.length) busy(true);
    error("");
    api("/materials")
      .then((x) => {
        if (active) {
          set(x);
          off(false);
        }
      })
      .catch((e) => {
        let cached: Data[] = [];
        try {
          const exp = JSON.parse(atob(credentials().split(".")[1])).exp;
          if (exp > Date.now() / 1000)
            cached = JSON.parse(sessionStorage.getItem(key) || "[]");
        } catch {}
        if (active) {
          if (!(e instanceof ApiError) && cached.length) {
            set(cached);
            off(true);
          } else error(e.message);
        }
      })
      .finally(() => {
        if (active) busy(false);
      });
    return () => {
      active = false;
    };
  }, [key, ver]);
  const directLesson = id ? list.find((x) => x.id === id) : undefined;
  const effectiveLevel: LevelChoice = level || inferLevel(directLesson);
  const filtered = byLevel(list, effectiveLevel);
  const activeList = filtered.length ? filtered : list;
  const foundIdx = id ? activeList.findIndex((x) => x.id === id) : -1;
  const m = id ? activeList[foundIdx >= 0 ? foundIdx : 0] : undefined;
  const index = m ? activeList.findIndex((x) => x.id === m.id) : 0;
  useEffect(() => {
    if (m && !offline) {
      let old: Data[] = [];
      try {
        old = JSON.parse(sessionStorage.getItem(key) || "[]");
        const { progress, ...approved } = m;
        sessionStorage.setItem(
          key,
          JSON.stringify([
            ...old.filter(
              (x) => x.id !== m.id && list.some((l) => l.id === x.id),
            ),
            approved,
          ]),
        );
      } catch {}
    }
  }, [m, offline, key, list]);
  if (loading) return <Busy />;
  if (err) return <Notice error>{err}</Notice>;
  if (!list.length)
    return (
      <>
        <h1>Materi belajar</h1>
        <p>Belum ada materi yang tersedia.</p>
      </>
    );
  const sdList = byLevel(list, "SD");
  const smpList = byLevel(list, "SMP");
  const sdCount = sdList.length;
  const smpCount = smpList.length;
  const sdDone = sdList.filter((x) => (x.progress?.attempts ?? 0) > 0).length;
  const smpDone = smpList.filter((x) => (x.progress?.attempts ?? 0) > 0).length;
  const totalDone = sdDone + smpDone;
  const scopedList = level || id ? activeList : list;
  const doneCount = level || id
    ? scopedList.filter((x) => (x.progress?.attempts ?? 0) > 0).length
    : totalDone;
  const pctDone = scopedList.length
    ? Math.round((doneCount / scopedList.length) * 100)
    : 0;

  const welcomeBanner = (
    <section className="student-welcome" aria-label="Ringkasan progres belajar">
      <div className="student-welcome-copy">
        <p className="eyebrow">
          <Sparkles size={15} aria-hidden="true" /> Ruang Belajar Inklusif
        </p>
        <strong>Halo, {user.full_name}! Siap belajar hari ini?</strong>
        <p className="sub">
          {level || id
            ? doneCount > 0
              ? `${doneCount} dari ${scopedList.length} materi Jenjang ${effectiveLevel} sudah dikerjakan latihannya.`
              : `Ada ${scopedList.length} materi seru Jenjang ${effectiveLevel} siap kamu jelajahi.`
            : totalDone > 0
              ? `Progres SD ${sdDone}/${sdCount} materi · Progres SMP ${smpDone}/${smpCount} materi.`
              : `Pilih jenjang SD (${sdCount} materi) atau SMP (${smpCount} materi) untuk mulai belajar.`}
        </p>
      </div>
      <div className="student-progress-box">
        <div className="progress-label-row">
          <span className="progress-title">
            <Star size={15} aria-hidden="true" />{" "}
            {level || id
              ? `Progres Jenjang ${effectiveLevel}`
              : "Progres Keseluruhan"}
          </span>
          <strong>
            {doneCount}/{scopedList.length} materi
          </strong>
        </div>
        <div
          className="track warm"
          role="progressbar"
          aria-valuenow={pctDone}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Persentase materi yang telah dikerjakan"
        >
          <i style={{ width: pctDone + "%" }} />
        </div>
      </div>
    </section>
  );

  // Stage 1: Pick educational level BEFORE entering modules
  if (!id && !level) {
    return (
      <div className="page-stack">
        {offline && (
          <Notice>
            Mode luring. Kamu dapat membaca materi yang sudah dibuka di tab ini.
          </Notice>
        )}
        {welcomeBanner}
        <section className="panel" aria-labelledby="pick-level-title">
          <p className="eyebrow">
            <Layers3 size={15} aria-hidden="true" /> Langkah 1 · Pilih Jenjang
          </p>
          <h1 id="pick-level-title" className="stage-title">
            Pilih jenjang belajarmu terlebih dahulu
          </h1>
          <p className="sub">
            Modul SD dan SMP kini terpisah agar kamu bisa fokus belajar sesuai
            jenjangmu. Progres tiap akun tersimpan di database.
          </p>
          <div className="level-gate-grid">
            <button
              type="button"
              className="role-card tone-card-peach"
              onClick={() => chooseLevel("SD")}
            >
              <div className="role-card-top">
                <span className="tile-icon peach" aria-hidden="true">
                  <GraduationCap />
                </span>
                <span className="role-badge peach">
                  {sdDone > 0 ? `${sdDone}/${sdCount} selesai` : `${sdCount} materi`}
                </span>
              </div>
              <strong>Jenjang SD</strong>
              <span className="role-desc">
                Materi dasar Matematika, IPA, dan Bahasa Indonesia untuk siswa
                Sekolah Dasar.
              </span>
              <span className="role-cta">
                Masuk Modul SD <ArrowRight size={16} aria-hidden="true" />
              </span>
            </button>

            <button
              type="button"
              className="role-card tone-card-lilac"
              onClick={() => chooseLevel("SMP")}
            >
              <div className="role-card-top">
                <span className="tile-icon lilac" aria-hidden="true">
                  <BookOpen />
                </span>
                <span className="role-badge lilac">
                  {smpDone > 0
                    ? `${smpDone}/${smpCount} selesai`
                    : `${smpCount} materi`}
                </span>
              </div>
              <strong>Jenjang SMP</strong>
              <span className="role-desc">
                Aljabar, Biologi Sel, Hukum Newton, Teks Berita, dan IPS untuk
                siswa SMP.
              </span>
              <span className="role-cta">
                Masuk Modul SMP <ArrowRight size={16} aria-hidden="true" />
              </span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Stage 2: Level picked, show matching module list BEFORE entering a lesson
  if (!id && level) {
    const levelTitle = `Materi Jenjang ${level}`;
    return (
      <div className="page-stack">
        {offline && (
          <Notice>
            Mode luring. Kamu dapat membaca materi yang sudah dibuka di tab ini.
          </Notice>
        )}
        {welcomeBanner}
        <section className="panel" aria-labelledby="pick-module-title">
          <div className="catalog-head">
            <div>
              <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
                Langkah 2 · Pilih Modul Pelajaran
              </p>
              <h1 id="pick-module-title" className="stage-title">
                {levelTitle}
              </h1>
            </div>
            <div className="actions" style={{ margin: 0 }}>
              <button
                type="button"
                className="secondary"
                onClick={() => chooseLevel(null, "belajar")}
              >
                <ArrowLeft size={16} aria-hidden="true" /> Ganti jenjang
              </button>
              {(["SD", "SMP"] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  className={level === lv ? "primary" : "secondary"}
                  aria-pressed={level === lv}
                  onClick={() => chooseLevel(lv)}
                >
                  Jenjang {lv}
                </button>
              ))}
            </div>
          </div>
          <div className="module-catalog-cards">
            {activeList.map((item) => {
              const tone = subjectTone(item.subject);
              const score =
                (item.progress?.attempts ?? 0) > 0
                  ? item.progress?.completion_pct
                  : null;
              return (
                <a
                  key={item.id}
                  href={"#belajar/" + item.id}
                  className={"module-card tone-card-" + tone}
                >
                  <div className="module-card-top">
                    <span className={"subject-pill tone-" + tone}>
                      {item.subject}
                    </span>
                    {score != null && (
                      <span
                        className="lesson-star"
                        aria-label={"Skor " + score + " persen"}
                      >
                        ★ {score}%
                      </span>
                    )}
                  </div>
                  <h2>{item.title}</h2>
                  <p className="sub" style={{ margin: 0 }}>
                    {item.topic} · {item.questions.length} soal pilihan ganda
                  </p>
                  <span className="role-cta">
                    Buka modul <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </a>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // Stage 3: Inside selected module (keeps chosen level locked cleanly)
  return (
    <div className="page-stack">
      {offline && (
        <Notice>
          Mode luring. Kamu dapat membaca materi yang sudah dibuka di tab ini.
        </Notice>
      )}
      {welcomeBanner}
      <section
        className="panel"
        aria-label={"Daftar materi jenjang " + effectiveLevel}
      >
        <div className="catalog-head">
          <div>
            <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
              Katalog Materi {effectiveLevel}
            </p>
            <strong>
              Pilih materi belajar ({activeList.length} materi)
            </strong>
          </div>
          <div className="actions" style={{ margin: 0 }}>
            <button
              type="button"
              className="secondary"
              onClick={() => chooseLevel(null, "belajar")}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Ganti jenjang
            </button>
            {(["SD", "SMP"] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                className={effectiveLevel === lv ? "primary" : "secondary"}
                aria-pressed={effectiveLevel === lv}
                onClick={() => {
                  const nextItems = byLevel(list, lv);
                  chooseLevel(lv);
                  if (
                    nextItems.length &&
                    m &&
                    !nextItems.some((x) => x.id === m.id)
                  ) {
                    location.hash = "belajar/" + nextItems[0].id;
                  }
                }}
              >
                Jenjang {lv}
              </button>
            ))}
          </div>
        </div>
        <div className="lesson-catalog-grid">
          {activeList.map((item) => {
            const current = m && item.id === m.id;
            const tone = subjectTone(item.subject);
            const score =
              (item.progress?.attempts ?? 0) > 0
                ? item.progress?.completion_pct
                : null;
            return (
              <a
                key={item.id}
                href={"#belajar/" + item.id}
                className={
                  "lesson-pill tone-" + tone + (current ? " is-current" : "")
                }
                aria-current={current ? "page" : undefined}
              >
                <span className={"lesson-dot tone-" + tone} aria-hidden="true" />
                <span className="lesson-pill-text">{item.title}</span>
                {score != null && (
                  <span
                    className="lesson-star"
                    aria-label={"Skor " + score + " persen"}
                  >
                    ★ {score}%
                  </span>
                )}
              </a>
            );
          })}
        </div>
      </section>
      {m && (
        <Content
          key={m.id}
          m={m}
          offline={offline}
          onCompleted={() => refresh((n) => n + 1)}
        />
      )}
      <nav className="panel pager" aria-label="Urutan materi">
        {index > 0 ? (
          <a href={"#belajar/" + activeList[index - 1].id}>Sebelumnya</a>
        ) : (
          <span />
        )}
        <span>
          Materi {index + 1} dari {activeList.length}
        </span>
        {index < activeList.length - 1 ? (
          <a href={"#belajar/" + activeList[index + 1].id}>Berikutnya</a>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}

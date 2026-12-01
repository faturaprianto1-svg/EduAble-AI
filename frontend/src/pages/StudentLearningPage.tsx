import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CheckCircle2,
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
  return (
    <section className="panel">
      <p className="eyebrow">Uji pemahaman</p>
      <h2>{m.reinforcement ? "Latihan penguatan" : "Latihan mandiri"}</h2>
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
              text={q + ". " + options.join(". ")}
              label={"Bacakan soal " + (i + 1)}
            />
            {options.map((o, j) => (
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
                <span>{o}</span>
              </label>
            ))}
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
export function StudentLearningPage({ user, id }: { user: User; id?: number }) {
  const [list, set] = useState<Data[]>([]),
    [level, setLevel] = useState<"ALL" | "SD" | "SMP">("ALL"),
    [ver, refresh] = useState(0),
    [err, error] = useState(""),
    [offline, off] = useState(false),
    [loading, busy] = useState(true);
  const key = "eduable.lesson." + user.id;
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
  }, [key, id, ver]);
  const filtered =
    level === "ALL"
      ? list
      : list.filter((x) =>
          String(x.subject || "")
            .toUpperCase()
            .startsWith(level + " "),
        );
  const activeList = filtered.length ? filtered : list;
  const foundIdx = id ? activeList.findIndex((m) => m.id === id) : 0;
  const index = foundIdx >= 0 ? foundIdx : 0;
  const m = activeList[index];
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
  if (!m)
    return (
      <>
        <h1>Materi belajar</h1>
        <p>Belum ada materi yang tersedia.</p>
      </>
    );
  const doneCount = list.filter(
    (x) => (x.progress?.attempts ?? 0) > 0,
  ).length;
  const pctDone = list.length ? Math.round((doneCount / list.length) * 100) : 0;
  return (
    <div className="page-stack">
      {offline && (
        <Notice>
          Mode luring. Kamu dapat membaca materi yang sudah dibuka di tab ini.
        </Notice>
      )}
      <section className="student-welcome" aria-label="Ringkasan progres belajar">
        <div className="student-welcome-copy">
          <p className="eyebrow">
            <Sparkles size={15} aria-hidden="true" /> Ruang Belajar Inklusif
          </p>
          <strong>Halo, {user.full_name}! Siap belajar hari ini?</strong>
          <p className="sub">
            {doneCount > 0
              ? `${doneCount} dari ${list.length} materi sudah dikerjakan latihannya.`
              : `Ada ${list.length} materi seru SD & SMP siap kamu jelajahi.`}
          </p>
        </div>
        <div className="student-progress-box">
          <div className="progress-label-row">
            <span className="progress-title">
              <Star size={15} aria-hidden="true" /> Progres Latihan
            </span>
            <strong>
              {doneCount}/{list.length} materi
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
      <section className="panel" aria-label="Daftar materi SD dan SMP">
        <div className="catalog-head">
          <div>
            <p className="eyebrow" style={{ marginBottom: "0.2rem" }}>
              Katalog Materi SD &amp; SMP
            </p>
            <strong>Pilih jenjang dan materi belajar ({activeList.length} materi)</strong>
          </div>
          <div className="actions" style={{ margin: 0 }}>
            {(["ALL", "SD", "SMP"] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                className={level === lv ? "primary" : "secondary"}
                aria-pressed={level === lv}
                onClick={() => setLevel(lv)}
              >
                {lv === "ALL" ? "Semua" : "Jenjang " + lv}
              </button>
            ))}
          </div>
        </div>
        <div className="lesson-catalog-grid">
          {activeList.map((item) => {
            const current = item.id === m.id;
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
                  <span className="lesson-star" aria-label={"Skor " + score + " persen"}>
                    ★ {score}%
                  </span>
                )}
              </a>
            );
          })}
        </div>
      </section>
      <Content
        key={m.id}
        m={m}
        offline={offline}
        onCompleted={() => refresh((n) => n + 1)}
      />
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

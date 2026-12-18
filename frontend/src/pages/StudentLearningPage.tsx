import { ModuleAnimation } from "../components/animated/AnimatedLesson";
import { Cover } from "../components/animated/FilmShelf";
import { lessons, type Topic } from "../components/animated/lessons";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Headphones,
  MessageCircle,
  Send,
  Sparkles,
  Star,
} from "lucide-react";
import { AccessibilityToolbar } from "../components/AccessibilityToolbar";
import { SpeechDictationControls } from "../components/SpeechDictationControls";
import {
  SyncedNativeAudio,
  TeacherNarrationPlayer,
  TtsAudioPlayer,
} from "../components/TtsAudioPlayer";
import { pauseAllEduableAudio } from "../services/audioController";
import { isDemoRecording } from "../services/speechVoice";
import {
  AI,
  Busy,
  Notice,
  subjectTone,
  useAction,
  useMedia,
} from "../components/ui";
import {
  grades,
  gradeItems,
  inferItemLevel,
  isModule,
  type LevelChoice,
} from "../services/catalog";
import { usePrefs } from "../context/AccessibilityContext";
import {
  api,
  ApiError,
  credentials,
  type Data,
  type User,
} from "../services/api";

function makeSubmissionId() {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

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
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const a = useAction();
  const suggestions = [
    `Apa inti dari materi ${title}?`,
    `Jelaskan ${topic.toLowerCase()} dengan contoh sederhana`,
  ];

  useEffect(() => {
    ask("");
    set(null);
  }, [mid]);

  return (
    <section className="panel">
      <h2>
        <MessageCircle /> Tanya Asisten EduAble
      </h2>
      <p className="sub">
        Tanyakan konsep dari materi yang sedang kamu baca, pilih contoh
        pertanyaan, atau gunakan dikte suara Bahasa Indonesia.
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
          <textarea
            ref={inputRef}
            rows={3}
            required
            maxLength={450}
            value={q}
            onChange={(e) => ask(e.target.value)}
            placeholder="Ketik pertanyaanmu tentang materi ini…"
          />
          <small className="sub">{q.length}/450 karakter</small>
        </label>
        <SpeechDictationControls
          draft={q}
          maxLength={450}
          lessonId={mid}
          disabled={a.busy}
          onChangeDraft={ask}
          inputRef={inputRef}
        />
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

function Exercise({ m, onCompleted }: { m: Data; onCompleted?: () => void }) {
  const { p } = usePrefs();
  const [answers, set] = useState<Record<number, number>>({}),
    [useMain, setUseMain] = useState(false),
    [result, show] = useState<Data | null>(() => m.last_result || null),
    a = useAction();
  const submissionIdRef = useRef(makeSubmissionId());

  const mainQs = (m.main_questions || m.questions) as [string, string[]][];
  const qs = (
    useMain && Array.isArray(m.main_questions) ? m.main_questions : m.questions
  ) as [string, string[]][];

  if (!qs.length) return null;

  const isExam = m.activity_type === "uts" || m.activity_type === "uas";
  const examLabel = m.activity_type === "uts" ? "UTS" : "UAS";
  const answeredCount = qs.filter((_, i) => answers[i] !== undefined).length;
  const explanations: string[] = Array.isArray(result?.explanations)
    ? result.explanations
    : [];

  function switchExerciseSet(nextMain: boolean) {
    setUseMain(nextMain);
    set({});
    show(null);
    submissionIdRef.current = makeSubmissionId();
  }

  return (
    <section className="panel">
      <div className="quiz-head-row">
        <div>
          <p className="eyebrow">
            {isExam
              ? `Ujian resmi · ${examLabel} (Terpisah dari progres modul)`
              : "Uji pemahaman · Pilihan ganda"}
          </p>
          <h2>
            {isExam
              ? m.activity_type === "uts"
                ? "Ujian Tengah Semester (Modul 1–6)"
                : "Ujian Akhir Semester (Modul 1–12)"
              : m.reinforcement && !useMain
                ? "Latihan penguatan"
                : "Latihan mandiri"}
          </h2>
        </div>
        <span className="chip quiz-count">
          {answeredCount}/{qs.length} soal terjawab
        </span>
      </div>

      {!isExam &&
        m.reinforcement &&
        Array.isArray(m.main_questions) &&
        m.main_questions.length > 0 && (
          <div className="inset" style={{ marginBottom: "1rem" }}>
            <strong>Pilihan set latihan</strong>
            <p className="sub">
              {useMain
                ? `Kamu sedang membuka set latihan utama (${mainQs.length} soal).`
                : `Kamu mendapat latihan penguatan singkat. Kamu tetap bisa membuka set utama (${mainQs.length} soal) kapan saja.`}
            </p>
            <button
              type="button"
              className="secondary"
              onClick={() => switchExerciseSet(!useMain)}
            >
              {useMain
                ? "Kembali ke latihan penguatan"
                : `Buka latihan utama (${mainQs.length} soal)`}
            </button>
          </div>
        )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void a.run(async () => {
            const payload = await api("/materials/" + m.id + "/quiz", "POST", {
              answers: qs.map((_, i) => answers[i]),
              use_main: useMain,
              client_submission_id: submissionIdRef.current,
            });
            show(payload);
            onCompleted?.();
          });
        }}
      >
        {qs.map(([q, options], i) => (
          <fieldset className="practice-question" key={`${useMain}-${i}-${q}`}>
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
                      submissionIdRef.current = makeSubmissionId();
                    }}
                  />
                  <span className="option-letter">{letter}</span>
                  <span>{o}</span>
                </label>
              );
            })}
            {result && explanations[i] && (
              <p className="sub" style={{ marginTop: "0.5rem" }}>
                <strong>Pembahasan:</strong> {explanations[i]}
              </p>
            )}
          </fieldset>
        ))}
        <button className="primary" disabled={a.busy}>
          {isExam ? "Kirim jawaban ujian" : "Periksa jawaban"}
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
              <strong>
                Skor {result.score} dari 100
                {isExam
                  ? ` (${examLabel} percobaan ke-${result.attempts})`
                  : ""}
              </strong>
              <p className="score-sub">
                {result.score >= 80
                  ? "Kerja bagus! Kamu memahami materi ini dengan baik."
                  : "Langkah yang baik! Tinjau kembali pembahasan di bawah setiap soal yang perlu diulangi."}
              </p>
            </div>
          </div>
          {Array.isArray(result.weak_modules) &&
            result.weak_modules.length > 0 && (
              <p className="sub" style={{ marginTop: "0.5rem" }}>
                <strong>Topik yang perlu diulang:</strong> Modul{" "}
                {result.weak_modules.join(", Modul ")}.
              </p>
            )}
          <div className="score-chips">
            {result.correct.map((v: boolean, i: number) => (
              <span key={i} className={"chip " + (v ? "ok" : "retry")}>
                Soal {i + 1} {v ? "benar" : "perlu diulangi"}
              </span>
            ))}
          </div>
        </div>
      )}

      {isExam && Array.isArray(m.exam_history) && m.exam_history.length > 0 && (
        <div className="inset" style={{ marginTop: "1rem" }}>
          <strong>Riwayat percobaan {examLabel}</strong>
          <div className="coverage-table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Percobaan</th>
                  <th scope="col">Skor</th>
                  <th scope="col">Topik diulang</th>
                </tr>
              </thead>
              <tbody>
                {m.exam_history.map((h: Data) => (
                  <tr key={h.id}>
                    <td>Ke-{h.attempt_number}</td>
                    <td>{h.score}%</td>
                    <td>
                      {Array.isArray(h.weak_modules) && h.weak_modules.length
                        ? "Modul " + h.weak_modules.join(", ")
                        : "Semua tercapai"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
  const image = useMedia(m.media_urls?.image),
    audio = useMedia(m.media_urls?.audio);
  const [time, tick] = useState(0);
  const caps = String(a.caption || "").split("\n");
  const parts = caps.map((s) => s.match(/^\[([\d.]+)-([\d.]+)\]\s*(.*)$/));
  const caption = parts.every(Boolean)
    ? parts
        .filter((x) => x && +x[1] <= time && +x[2] > time)
        .map((x) => x![3])
        .join(" ")
    : a.caption;
  const isExam = m.activity_type === "uts" || m.activity_type === "uas";

  useEffect(() => {
    return () => {
      pauseAllEduableAudio();
    };
  }, [m.id]);

  return (
    <>
      <AccessibilityToolbar simple={!!a.simplified} />
      <article className="panel reading">
        <div className="lesson-meta-row">
          <p className={"subject-pill tone-" + tone}>
            <BookOpen size={15} aria-hidden="true" />
            {m.subject} / {m.topic}
          </p>
          {m.grade && (
            <span className="chip">
              {m.level || inferItemLevel(m)} Kelas {m.grade} ·{" "}
              {isExam
                ? m.activity_type.toUpperCase()
                : m.module_number
                  ? `Modul ${m.module_number}`
                  : "Modul"}
            </span>
          )}
          {h.simplified_text && a.simplified && (
            <span className="chip">Teks sederhana · AI ditinjau guru</span>
          )}
        </div>
        <h1>{m.title}</h1>
        {m.learning_objective && (
          <div className="inset" style={{ marginBottom: "1rem" }}>
            <strong>Tujuan belajar</strong>
            <p style={{ margin: "0.25rem 0 0" }}>{m.learning_objective}</p>
            {m.cp_reference && (
              <small className="sub">Rujukan: {m.cp_reference}</small>
            )}
          </div>
        )}
        {String(text || "")
          .split("\n")
          .filter(Boolean)
          .map((x: string, i: number) => (
            <p key={i}>{x}</p>
          ))}
        {m.worked_example && (
          <div className="inset" style={{ margin: "1rem 0" }}>
            <strong>Contoh &amp; langkah penyelesaian</strong>
            <p style={{ margin: "0.25rem 0 0" }}>{m.worked_example}</p>
          </div>
        )}
        {!offline && (
          <TtsAudioPlayer mid={m.id} text={text} compact={!v.screen_reader} />
        )}
        {!isExam && <ModuleAnimation material={m} rate={p.speech_rate} />}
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
              <SyncedNativeAudio
                src={audio.url}
                ariaLabel="Rekaman penjelasan guru"
                onTimeUpdate={tick}
              />
            )}
          </div>
        )}
        {h.auto_caption && a.caption && (
          <div
            className="inset lesson-caption"
            style={{ fontSize: h.caption_size + "rem" }}
          >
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

interface CatalogContext {
  level: LevelChoice | null;
  grade: number | null;
  subjectKey: string | null;
  variantKey: string | null;
}

const EMPTY_CTX: CatalogContext = {
  level: null,
  grade: null,
  subjectKey: null,
  variantKey: null,
};

function inferItemSubjectKey(item: Data): string {
  if (item?.subject_key) return String(item.subject_key);
  const raw = String(item?.subject || "")
    .replace(/^(SD|SMP)\s*·\s*(Kelas\s*\d+\s*·\s*)?/i, "")
    .trim()
    .toLowerCase();
  if (raw.includes("ipas")) return "ipas";
  if (raw.includes("ipa"))
    return inferItemLevel(item) === "SMP" ? "ipa" : "ipas";
  if (raw.includes("ips")) return "ips";
  if (raw.includes("matematika")) return "matematika";
  if (raw.includes("indonesia")) return "bahasa_indonesia";
  return raw.replace(/[^a-z0-9]+/g, "_");
}

function itemOrderWeight(item: Data): number {
  const act = item.activity_type || "module";
  const mod = Number(item.module_number || 99);
  if (act === "uts") return 6.5;
  if (act === "uas") return 12.5;
  return mod;
}

function attempted(item: Data) {
  return (item.progress?.attempts ?? 0) > 0;
}

function lessonScore(item: Data) {
  return attempted(item)
    ? (item.progress.quiz_score ?? item.progress.completion_pct)
    : null;
}

function subjectName(entry: Data) {
  return entry.variant_label
    ? `${entry.subject_name} (${entry.variant_label})`
    : entry.subject_name;
}

function SubjectProgress({ modules }: { modules: Data[] }) {
  if (!modules.length) return null;
  const percent = Math.round(
    (modules.filter(attempted).length / modules.length) * 100,
  );
  return (
    <div className="subject-progress">
      <label>
        Progres pelajaran
        <progress value={percent} max="100" />
        <strong aria-hidden="true">{percent}%</strong>
      </label>
      <span className="sub">Nilai UTS dan UAS dicatat terpisah.</span>
    </div>
  );
}

const previewTopics: Topic[] = [
  "air",
  "pecahan",
  "kupu",
  "neraca",
  "geser",
  "pola",
  "hitung",
  "puluhan",
  "garis",
];
function Suggestions({
  list,
  level,
  recent,
}: {
  list: Data[];
  level?: LevelChoice;
  recent: number;
}) {
  const last = list.find(
    (row) =>
      row.id === recent &&
      isModule(row) &&
      (!level || inferItemLevel(row) === level),
  );
  const items = previewTopics
    .flatMap((topic) => {
      const film = lessons[topic];
      const row = list.find(
        (m) =>
          isModule(m) &&
          (!level || inferItemLevel(m) === level) &&
          Number(m.grade) === film.grade &&
          Number(m.module_number) === film.module &&
          m.subject_key === film.subject.toLowerCase(),
      );
      return row && row !== last ? [{ topic, row }] : [];
    })
    .slice(0, 3);
  if (!last && !items.length) return null;
  return (
    <div className="catalog-extra">
      {last && (
        <a className="last-opened" href={"#belajar/" + last.id}>
          <BookOpen aria-hidden="true" />
          <span>
            Terakhir dibuka · Kelas {last.grade} {inferItemLevel(last)}
            <strong>{last.title}</strong>
          </span>
          <ChevronRight aria-hidden="true" />
        </a>
      )}
      {items.length > 0 && (
        <>
          <h2>Animasi pilihan</h2>
          <div className="quick-films">
            {items.map(({ topic, row }) => (
              <a key={topic} href={"#belajar/" + row.id}>
                <Cover topic={topic} />
                <span>
                  Kelas {row.grade} {inferItemLevel(row)}
                  <strong>{lessons[topic].name}</strong>
                </span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function StudentLearningPage({ user, id }: { user: User; id?: number }) {
  const recentKey = "eduable.recent." + user.id;
  const [recent, setRecent] = useState(() =>
    Number(sessionStorage.getItem(recentKey)),
  );
  const cacheListKey = "eduable.v2.lesson." + user.id;
  const ctxKey = "eduable.v2.ctx." + user.id;

  const [list, setList] = useState<Data[]>([]),
    [matrix, setMatrix] = useState<Data[]>([]),
    [detail, setDetail] = useState<Data | null>(null),
    [detailErr, setDetailErr] = useState(""),
    [ctx, setCtxState] = useState<CatalogContext>(() => {
      try {
        const parsed = JSON.parse(sessionStorage.getItem(ctxKey) || "null");
        if (parsed && (parsed.level === "SD" || parsed.level === "SMP")) {
          const g = parsed.grade ? Number(parsed.grade) : null;
          const validGrade =
            g === null
              ? null
              : parsed.level === "SMP"
                ? g >= 7 && g <= 9
                  ? g
                  : null
                : g >= 1 && g <= 6
                  ? g
                  : null;
          return {
            level: parsed.level,
            grade: validGrade,
            subjectKey: validGrade ? parsed.subjectKey || null : null,
            variantKey: validGrade ? parsed.variantKey || null : null,
          };
        }
      } catch {}
      return EMPTY_CTX;
    }),
    [ver, refresh] = useState(0),
    [err, setErr] = useState(""),
    [offline, setOffline] = useState(false),
    [loading, setLoading] = useState(true),
    [detailLoading, setDetailLoading] = useState(false);

  function updateContext(next: CatalogContext, targetHash?: string) {
    setCtxState(next);
    if (next.level) sessionStorage.setItem(ctxKey, JSON.stringify(next));
    else sessionStorage.removeItem(ctxKey);
    if (targetHash !== undefined) location.hash = targetHash;
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLElement>(".stage-title")
        ?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }

  // Load summary catalog & curriculum matrix
  useEffect(() => {
    let active = true;
    if (!list.length) setLoading(true);
    setErr("");
    Promise.all([api("/materials"), api("/matrix").catch(() => [])])
      .then(([materialsData, matrixData]) => {
        if (!active) return;
        setList(Array.isArray(materialsData) ? materialsData : []);
        setMatrix(Array.isArray(matrixData) ? matrixData : []);
        setOffline(false);
        try {
          sessionStorage.setItem(cacheListKey, JSON.stringify(materialsData));
        } catch {}
      })
      .catch((e) => {
        if (!active) return;
        let cached: Data[] = [];
        try {
          const exp = JSON.parse(atob(credentials().split(".")[1])).exp;
          if (exp > Date.now() / 1000) {
            cached = JSON.parse(sessionStorage.getItem(cacheListKey) || "[]");
          }
        } catch {}
        if (!(e instanceof ApiError) && cached.length) {
          setList(cached);
          setOffline(true);
        } else {
          setErr(e.message || "Gagal memuat katalog.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cacheListKey, ver]);

  // Load full detail on demand when opening #belajar/:id (and sync context!)
  useEffect(() => {
    let active = true;
    setDetail(null);
    setDetailErr("");
    if (!id) {
      setDetailLoading(false);
      return;
    }
    setDetailLoading(true);
    const detailCacheKey = `eduable.detail.${user.id}.${id}`;
    api("/materials/" + id)
      .then((item) => {
        if (!active) return;
        setDetail(item);
        try {
          if (isModule(item)) {
            setRecent(item.id);
            sessionStorage.setItem(recentKey, String(item.id));
          }
          sessionStorage.setItem(detailCacheKey, JSON.stringify(item));
        } catch {}
        const itemLevel = inferItemLevel(item);
        const synced: CatalogContext = {
          level: itemLevel,
          grade: item.grade ?? null,
          subjectKey: inferItemSubjectKey(item),
          variantKey: item.variant_key || "default",
        };
        setCtxState(synced);
        sessionStorage.setItem(ctxKey, JSON.stringify(synced));
      })
      .catch((e) => {
        if (!active) return;
        try {
          const cachedDetail = JSON.parse(
            sessionStorage.getItem(detailCacheKey) || "null",
          );
          if (!(e instanceof ApiError) && cachedDetail?.id === id) {
            setDetail(cachedDetail);
            setOffline(true);
            return;
          }
        } catch {}
        setDetailErr(
          e instanceof ApiError && e.status === 404
            ? "Materi dengan ID tersebut tidak ditemukan atau belum diterbitkan."
            : e.message || "Materi belum dapat dibuka.",
        );
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, user.id, ctxKey, ver]);

  if (loading) return <Busy />;
  if (err) return <Notice error>{err}</Notice>;

  // Never derive a visible module count until a specific grade is selected.
  const classItems =
    ctx.level && ctx.grade ? gradeItems(list, ctx.level, ctx.grade) : [];
  const filteredItems = classItems
    .filter(
      (item) =>
        (!ctx.subjectKey || inferItemSubjectKey(item) === ctx.subjectKey) &&
        (!ctx.variantKey || (item.variant_key || "default") === ctx.variantKey),
    )
    .sort((a, b) => itemOrderWeight(a) - itemOrderWeight(b));
  const scopedModules = filteredItems.filter(isModule);

  const selectedMatrixEntry =
    ctx.level && ctx.grade && ctx.subjectKey
      ? matrix.find(
          (m) =>
            m.level === ctx.level &&
            Number(m.grade) === Number(ctx.grade) &&
            m.subject_key === ctx.subjectKey &&
            (m.variant_key || "default") === (ctx.variantKey || "default"),
        )
      : undefined;

  const contextBreadcrumb = ctx.level
    ? [
        ctx.level,
        ctx.grade ? `Kelas ${ctx.grade}` : null,
        selectedMatrixEntry
          ? subjectName(selectedMatrixEntry)
          : ctx.subjectKey
            ? ctx.subjectKey.replace(/_/g, " ")
            : null,
      ]
        .filter(Boolean)
        .join(" / ")
    : "";

  const offlineMessage = offline && (
    <Notice>
      Mode luring. Kamu bisa membaca materi yang pernah dibuka di perangkat ini.
    </Notice>
  );

  // Unknown / Unpublished ID error state (never falls back to item 0!)
  if (id && !detailLoading && detailErr) {
    return (
      <div className="page-stack">
        {offlineMessage}
        <section className="panel" role="alert">
          <h1>Materi tidak ditemukan</h1>
          <p className="sub">{detailErr}</p>
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() => updateContext(EMPTY_CTX, "belajar")}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Kembali ke katalog
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (id && (detailLoading || !detail)) {
    return <Busy />;
  }

  if (!id && !ctx.level) {
    return (
      <section className="catalog-start" aria-labelledby="pick-level-title">
        {offlineMessage}
        <div className="catalog-intro">
          <p className="catalog-greeting">Halo, {user.full_name}!</p>
          <h1 id="pick-level-title" className="stage-title" tabIndex={-1}>
            Pilih jenjang belajarmu
          </h1>
        </div>
        <div className="level-gate-grid">
          {(["SD", "SMP"] as const).map((level) => (
            <button
              key={level}
              type="button"
              className={"level-choice level-" + level}
              onClick={() => updateContext({ ...EMPTY_CTX, level })}
            >
              <img
                src={`/jenjang-${level.toLowerCase()}.svg`}
                alt=""
                width="240"
                height="160"
              />
              <span className="level-copy">
                <strong>
                  <span className="sr-only">Jenjang </span>
                  {level}
                </strong>
                <span>
                  {level === "SD"
                    ? "Sekolah Dasar"
                    : "Sekolah Menengah Pertama"}
                </span>
                <span className="level-range">
                  {level === "SD" ? "Kelas 1–6" : "Kelas 7–9"}
                </span>
              </span>
              <ArrowRight aria-hidden="true" />
            </button>
          ))}
        </div>
        <Suggestions list={list} recent={recent} />
      </section>
    );
  }

  if (!id && ctx.level && !ctx.grade) {
    const level = ctx.level;
    const otherLevel = level === "SD" ? "SMP" : "SD";
    return (
      <section className="catalog-start" aria-labelledby="pick-grade-title">
        {offlineMessage}
        <button
          type="button"
          className="catalog-back"
          onClick={() => updateContext(EMPTY_CTX)}
        >
          <ArrowLeft aria-hidden="true" /> Ganti jenjang
        </button>
        <div className="catalog-head">
          <h1 id="pick-grade-title" className="stage-title" tabIndex={-1}>
            Pilih kelas {level}
          </h1>
          <button
            type="button"
            className="secondary"
            onClick={() => updateContext({ ...EMPTY_CTX, level: otherLevel })}
          >
            Pindah ke {otherLevel}
          </button>
        </div>
        <div className="grade-grid">
          {grades[level].map((grade) => {
            const modules = gradeItems(list, level, grade).filter(isModule);
            const done = modules.filter(attempted).length;
            return (
              <button
                key={grade}
                type="button"
                className="grade-choice"
                onClick={() => updateContext({ ...EMPTY_CTX, level, grade })}
              >
                <span className="grade-book" aria-hidden="true">
                  {grade}
                </span>
                <span>
                  <strong>
                    Kelas {grade} {level}
                  </strong>
                  <span className="grade-count">
                    {modules.length} modul{done > 0 && ` · ${done} selesai`}
                  </span>
                </span>
                <ChevronRight aria-hidden="true" />
              </button>
            );
          })}
        </div>
        <Suggestions list={list} recent={recent} level={level} />
      </section>
    );
  }

  if (!id && ctx.grade && !ctx.subjectKey) {
    const gradeAnimation = Object.values(lessons).find(
      (lesson) => lesson.grade === ctx.grade,
    );
    const animatedModule =
      gradeAnimation &&
      scopedModules.find(
        (item) =>
          Number(item.module_number) === gradeAnimation.module &&
          item.subject_key === gradeAnimation.subject.toLowerCase(),
      );
    const gradeEntries = matrix.filter(
      (entry) => entry.level === ctx.level && Number(entry.grade) === ctx.grade,
    );
    const groups: Record<string, Data[]> = {
      "Mata pelajaran wajib": [],
      "Agama dan pilihan": [],
      "Seni dan prakarya": [],
      "Pelajaran lainnya": [],
    };
    for (const entry of gradeEntries) {
      if (entry.requirement_status === "wajib") {
        groups["Mata pelajaran wajib"].push(entry);
      } else if (entry.requirement_status === "wajib_cabang") {
        groups["Seni dan prakarya"].push(entry);
      } else if (
        entry.requirement_status === "pilihan" ||
        (entry.subject_key === "pendidikan_agama" &&
          entry.availability_status === "published")
      ) {
        groups["Agama dan pilihan"].push(entry);
      } else {
        groups["Pelajaran lainnya"].push(entry);
      }
    }

    function renderSubject(entry: Data) {
      const variant = entry.variant_key || "default";
      const items = classItems.filter(
        (item) =>
          inferItemSubjectKey(item) === entry.subject_key &&
          (item.variant_key || "default") === variant,
      );
      const modules = items.filter(isModule);
      const started = modules.some(attempted);
      const state = !items.length
        ? entry.availability_status === "integrated"
          ? "Terintegrasi"
          : entry.availability_status === "not_applicable"
            ? "Belum ditawarkan"
            : "Menunggu materi"
        : started
          ? modules.every(attempted)
            ? "Selesai"
            : "Lanjutkan"
          : null;
      return (
        <button
          key={entry.stable_key}
          type="button"
          className="subject-choice"
          onClick={() =>
            updateContext({
              ...ctx,
              subjectKey: entry.subject_key,
              variantKey: variant,
            })
          }
        >
          <span
            className={"lesson-dot tone-" + subjectTone(entry.subject_name)}
            aria-hidden="true"
          />
          <span>
            {subjectName(entry)}
            {state && (
              <span className={started ? "subject-started" : "sub"}>
                {state}
              </span>
            )}
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
      );
    }

    return (
      <section className="catalog" aria-labelledby="pick-subject-title">
        {offlineMessage}
        <div className="actions">
          <button
            type="button"
            className="catalog-back"
            onClick={() => updateContext({ ...EMPTY_CTX, level: ctx.level })}
          >
            <ArrowLeft aria-hidden="true" /> Ganti kelas
          </button>
          <button
            type="button"
            className="catalog-back"
            onClick={() => updateContext(EMPTY_CTX)}
          >
            Ganti jenjang
          </button>
        </div>
        <h1 id="pick-subject-title" className="stage-title" tabIndex={-1}>
          Mata pelajaran kelas {ctx.grade} {ctx.level}
        </h1>
        <p className="sub">
          {scopedModules.filter(attempted).length} dari {scopedModules.length}{" "}
          modul selesai
        </p>
        {gradeAnimation && animatedModule && (
          <a
            className="edu-featured-module"
            href={"#belajar/" + animatedModule.id}
          >
            <span className="featured-preview">
              <Cover
                topic={
                  previewTopics.find((t) => lessons[t] === gradeAnimation)!
                }
              />
              <span>
                <strong>{gradeAnimation.name}</strong>
                <span>
                  {gradeAnimation.subject} · Modul {gradeAnimation.module}
                </span>
              </span>
            </span>
            <span>
              Buka modul animasi <ArrowRight aria-hidden="true" />
            </span>
          </a>
        )}
        {!gradeEntries.length && (
          <Notice>Daftar pelajaran kelas ini belum tersedia.</Notice>
        )}
        {Object.entries(groups).map(([heading, entries]) => {
          return (
            entries.length > 0 && (
              <section key={heading} className="subject-group">
                <h2>{heading}</h2>
                <div className="subject-grid">{entries.map(renderSubject)}</div>
              </section>
            )
          );
        })}
      </section>
    );
  }

  if (!id) {
    const backToSubjects = () =>
      updateContext({ ...ctx, subjectKey: null, variantKey: null });
    return (
      <section className="catalog" aria-labelledby="pick-module-title">
        {offlineMessage}
        <div className="actions">
          <button
            type="button"
            className="catalog-back"
            onClick={backToSubjects}
          >
            <ArrowLeft aria-hidden="true" /> Ganti pelajaran
          </button>
          <button
            type="button"
            className="catalog-back"
            onClick={() => updateContext({ ...EMPTY_CTX, level: ctx.level })}
          >
            Ganti kelas
          </button>
          <button
            type="button"
            className="catalog-back"
            onClick={() => updateContext(EMPTY_CTX)}
          >
            Ganti jenjang
          </button>
        </div>
        <h1 id="pick-module-title" className="stage-title" tabIndex={-1}>
          {contextBreadcrumb}
        </h1>
        <SubjectProgress modules={scopedModules} />
        {!filteredItems.length ? (
          <div className="inset">
            <strong>Belum ada materi untuk pilihan ini</strong>
            <p className="sub">
              {selectedMatrixEntry?.availability_status ===
              "awaiting_school_source"
                ? "Materi akan tersedia setelah guru mengunggah dan memeriksanya."
                : selectedMatrixEntry?.missing_source_note ||
                  selectedMatrixEntry?.transition_note ||
                  "Belum ada materi terbit untuk kelas dan mata pelajaran ini."}
            </p>
            <button type="button" className="primary" onClick={backToSubjects}>
              Kembali ke daftar pelajaran
            </button>
          </div>
        ) : (
          <ol className="module-list" aria-label="Urutan belajar">
            {filteredItems.map((item) => {
              const exam = !isModule(item);
              const score = lessonScore(item);
              return (
                <li key={item.id}>
                  <a
                    href={"#belajar/" + item.id}
                    className={"module-card" + (exam ? " exam-row" : "")}
                  >
                    <span className="module-number">
                      {exam ? (
                        <ClipboardCheck aria-hidden="true" />
                      ) : (
                        <BookOpen aria-hidden="true" />
                      )}
                      {exam
                        ? item.activity_type.toUpperCase()
                        : `Modul ${item.module_number ?? ""}`}
                    </span>
                    <span className="module-title">
                      <strong>{item.title}</strong>
                      {item.question_count > 0 && (
                        <span className="sub">{item.question_count} soal</span>
                      )}
                    </span>
                    {score != null ? (
                      <span className="module-score">Skor {score}%</span>
                    ) : (
                      exam && <span className="sub">Belum dikerjakan</span>
                    )}
                    <ChevronRight aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    );
  }

  // Stage 3: Detail Page (#belajar/:id) using synced context & summary list for Prev/Next
  if (!detail) return <Busy />;
  const currentList: Data[] = filteredItems.length ? filteredItems : [detail];
  const index = currentList.findIndex((x) => x.id === detail.id);

  return (
    <div className="page-stack">
      {offlineMessage}
      <section
        className="lesson-nav"
        aria-label={"Navigasi " + contextBreadcrumb}
      >
        <div className="catalog-head">
          <div className="actions">
            <button
              type="button"
              className="catalog-back"
              onClick={() => (location.hash = "belajar")}
            >
              <ArrowLeft aria-hidden="true" /> Kembali ke daftar
            </button>
            <button
              type="button"
              className="catalog-back"
              onClick={() => updateContext(EMPTY_CTX, "belajar")}
            >
              Ganti jenjang
            </button>
          </div>
          {lessonScore(detail) != null && (
            <span className="module-score">Skor {lessonScore(detail)}%</span>
          )}
        </div>
        <details key={detail.id}>
          <summary>{contextBreadcrumb || "Daftar materi"}</summary>
          <div className="lesson-catalog-grid">
            {currentList.map((item) => {
              const current = item.id === detail.id;
              const tone = subjectTone(item.subject);
              const isExam =
                item.activity_type === "uts" || item.activity_type === "uas";
              const score = lessonScore(item);
              return (
                <a
                  key={item.id}
                  href={"#belajar/" + item.id}
                  className={
                    "lesson-pill tone-" +
                    tone +
                    (current ? " is-current" : "") +
                    (isExam ? " exam-card" : "")
                  }
                  aria-current={current ? "page" : undefined}
                >
                  <span
                    className={"lesson-dot tone-" + tone}
                    aria-hidden="true"
                  />
                  <span className="lesson-pill-text">
                    {item.module_number && !isExam
                      ? `${item.module_number}. `
                      : ""}
                    {item.title}
                  </span>
                  {score != null && (
                    <span
                      className="lesson-star"
                      aria-label={"Skor " + score + " persen"}
                    >
                      Skor {score}%
                    </span>
                  )}
                </a>
              );
            })}
          </div>
        </details>
        <SubjectProgress modules={scopedModules} />
      </section>

      <Content
        key={detail.id}
        m={detail}
        offline={offline}
        onCompleted={() => refresh((n) => n + 1)}
      />

      <nav className="panel pager" aria-label="Urutan materi">
        {index > 0 ? (
          <a href={"#belajar/" + currentList[index - 1].id}>Sebelumnya</a>
        ) : (
          <span />
        )}
        <span>{contextBreadcrumb}</span>
        {index >= 0 && index < currentList.length - 1 ? (
          <a href={"#belajar/" + currentList[index + 1].id}>Berikutnya</a>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}

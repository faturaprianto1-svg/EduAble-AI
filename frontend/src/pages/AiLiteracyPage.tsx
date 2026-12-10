import { useState } from "react";
import { Award, BookOpenCheck, CheckCircle2, Sparkles } from "lucide-react";
import { api, type Data, type User } from "../services/api";
import { Title, Result, useAction, useLoad } from "../components/ui";
import { TtsAudioPlayer } from "../components/TtsAudioPlayer";
export function AiLiteracyPage({ user }: { user: User }) {
  const [version, refresh] = useState(0),
    { data, error } = useLoad<Data[]>("/literacy", version),
    [id, set] = useState(1),
    [choice, choose] = useState<number | null>(null),
    a = useAction();
  const m = data?.find((x) => x.id === id),
    pre = !m?.attempt,
    done = m?.attempt?.posttest_score != null,
    quiz = m?.[pre ? "pre" : "post"];
  const doneCount =
    data?.filter((x) => x.attempt?.posttest_score != null).length ?? 0;
  const pctDone = data?.length
    ? Math.round((doneCount / data.length) * 100)
    : 0;
  return (
    <>
      <Title
        kicker="Perpustakaan belajar"
        title="Literasi AI"
        description="Empat modul singkat untuk mengenal dan menggunakan AI dengan bijak."
      />
      <Result data={data} error={error} />
      {data && m && (
        <>
          <section
            className="panel literacy-progress"
            aria-label="Progres modul literasi AI"
          >
            <div className="progress-label-row">
              <span className="progress-title">
                <Sparkles size={16} aria-hidden="true" /> Progres Literasi AI
              </span>
              <strong>
                {doneCount} dari {data.length} modul selesai
              </strong>
            </div>
            <div
              className="track warm"
              role="progressbar"
              aria-valuenow={pctDone}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progres penyelesaian modul literasi AI"
            >
              <i style={{ width: pctDone + "%" }} />
            </div>
          </section>
          <div className="module-tabs" aria-label="Modul literasi">
            {data.map((x) => {
              const finished = x.attempt?.posttest_score != null;
              return (
                <button
                  aria-pressed={x.id === id}
                  className={finished ? "is-done" : ""}
                  onClick={() => {
                    set(x.id);
                    choose(null);
                  }}
                  key={x.id}
                >
                  {finished ? <CheckCircle2 /> : <BookOpenCheck />}
                  <span>
                    <small className="mod-num">0{x.id}</small> {x.title}
                  </span>
                </button>
              );
            })}
          </div>
          <section className="panel reading">
            <p className="eyebrow">Modul {id} dari 4</p>
            <h2>{m.title}</h2>
            {!pre && (
              <>
                <p>{m.body}</p>
                <TtsAudioPlayer compact text={m.body} label="Dengarkan modul" />
              </>
            )}
            {done ? (
              <div className="score-banner is-great" role="status">
                <div className="score-banner-head">
                  <span className="score-medal" aria-hidden="true">
                    <Award />
                  </span>
                  <div>
                    <strong>Modul selesai</strong>
                    <p className="score-sub">
                      Tes awal {m.attempt.pretest_score}/100 · Tes akhir{" "}
                      {m.attempt.posttest_score}/100
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void a.run(async () => {
                    await api("/literacy/" + id, "POST", {
                      phase: pre ? "pre" : "post",
                      answer: choice,
                    });
                    refresh((v) => v + 1);
                    choose(null);
                  });
                }}
              >
                <fieldset className="practice-question">
                  <legend>
                    {pre ? "Tes awal" : "Tes akhir"} · {quiz[0]}
                  </legend>
                  {quiz.slice(1).map((x: string, i: number) => (
                    <label
                      className={
                        "option option-card" +
                        (choice === i ? " is-selected" : "")
                      }
                      key={x}
                    >
                      <input
                        type="radio"
                        required
                        name="literacy"
                        checked={choice === i}
                        onChange={() => choose(i)}
                      />
                      <span className="option-letter">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span>{x}</span>
                    </label>
                  ))}
                </fieldset>
                <button className="primary" disabled={a.busy}>
                  Simpan jawaban
                </button>
              </form>
            )}
            {a.feedback}
          </section>
          {user.role !== "student" && (
            <section className="panel">
              <h2>
                <Sparkles /> Panduan guru
              </h2>
              <p>
                Cocokkan hasil AI dengan tujuan pelajaran dan sumber tepercaya.
                Periksa angka, bahasa, dan informasi pribadi. Minta siswa
                menjelaskan kembali dengan kata sendiri, lalu bandingkan hasil
                tes awal dan akhir.
              </p>
            </section>
          )}
        </>
      )}
    </>
  );
}

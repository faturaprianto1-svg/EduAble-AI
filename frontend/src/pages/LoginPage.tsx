import { AnimationLibrary } from "../components/animated/AnimatedLesson";
import { pauseAllEduableAudio } from "../services/audioController";
import { useEffect, useRef, useState } from "react";
import {
  Accessibility,
  Clapperboard,
  ArrowRight,
  AudioLines,
  BookOpen,
  Captions,
  CircleHelp,
  GraduationCap,
  Layers3,
  LogIn,
  Sparkles,
  UserPlus,
  Settings2,
  Eye,
  EyeOff,
  Download,
} from "lucide-react";
import { api, downloadable, hosted, type User } from "../services/api";
import { Brand, Dialog, Notice, useAction } from "../components/ui";

const roleCards: Array<{
  role: "student" | "teacher";
  name: string;
  tag: string;
  desc: string;
  cta: string;
  icon: typeof GraduationCap;
  color: string;
}> = [
  {
    role: "student",
    name: "Siswa",
    tag: "Pelajar SD & SMP",
    desc: "Baca dengan teks sederhana, dengarkan pembaca suara, lihat caption otomatis, dan kerjakan latihan adaptif.",
    cta: "Mulai belajar",
    icon: GraduationCap,
    color: "peach",
  },
  {
    role: "teacher",
    name: "Guru",
    tag: "Pengajar & GPK",
    desc: "Siapkan materi sumber, sunting hasil adaptasi AI sebelum terbit, susun PPI, dan pantau progres kelas.",
    cta: "Buka ruang guru",
    icon: BookOpen,
    color: "lilac",
  },
];

const playHighlights = [
  {
    title: "Video Generate & Suara",
    desc: "Ubah materi menjadi video HD lengkap dengan sulih suara Bahasa Indonesia, takarir, dan unduhan.",
    icon: AudioLines,
    color: "lilac",
  },
  {
    title: "Teks Otomatis & Ringkas",
    desc: "Rekaman kelas dilengkapi keterangan sinkron serta opsi teks sederhana ramah dibaca.",
    icon: Captions,
    color: "green",
  },
  {
    title: "Asisten Belajar Terarah",
    desc: "Tanya konsep pelajaran yang sedang dibuka dengan jawaban singkat yang aman.",
    icon: Sparkles,
    color: "gold",
  },
  {
    title: "Tampilan Sesuai Profil",
    desc: "Atur ukuran huruf, kontras tinggi, dan cara penyajian sekali klik kapan saja.",
    icon: Accessibility,
    color: "peach",
  },
] as const;

export function LoginPage({ onLogin }: { onLogin: (u: User) => void }) {
  const [modal, set] = useState(""),
    [authMode, setAuthMode] = useState<"login" | "register">("login"),
    [registerRole, setRegisterRole] = useState<"student" | "teacher">(
      "student",
    ),
    [show, see] = useState(false);
  const [contrast, high] = useState(
    document.documentElement.classList.contains("high"),
  );
  const [username, setUsername] = useState(""),
    [password, setPassword] = useState("");
  const area = useRef<HTMLHeadingElement>(null),
    a = useAction();

  useEffect(() => {
    document.title = "EduAble AI · Ruang belajar inklusif";
  }, []);

  useEffect(() => {
    if (modal) pauseAllEduableAudio();
  }, [modal]);

  function openAuth(
    mode: "login" | "register",
    role: "student" | "teacher" = "student",
  ) {
    setAuthMode(mode);
    setRegisterRole(role);
    set("login");
  }

  async function login(u: string, p: string) {
    await a.run(async () => {
      const result = await api("/auth/login", "POST", {
        username: u,
        password: p,
      });
      sessionStorage.setItem("eduable.token", result.token);
      onLogin(result.user);
    });
  }

  async function register(
    role: "student" | "teacher",
    u: string,
    p: string,
  ) {
    await a.run(async () => {
      const result = await api("/auth/register", "POST", {
        role,
        username: u,
        password: p,
      });
      sessionStorage.setItem("eduable.token", result.token);
      onLogin(result.user);
    });
  }

  return (
    <div className="landing">
      <header className="public-head">
        <a href="#" aria-label="EduAble AI, beranda">
          <Brand />
        </a>
        <nav aria-label="Utama">
          <a className="nav-active" href="#beranda">
            Beranda
          </a>
          <button onClick={() => set("panduan")}>Panduan</button>
        </nav>
        <button className="tool-link" onClick={() => set("akses")}>
          <Accessibility size={18} />
          <span>Aksesibilitas</span>
        </button>
      </header>
      <main id="main" tabIndex={-1} className="public-main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-deco" aria-hidden="true">
            <span className="hero-blob hero-blob-one" />
            <span className="hero-blob hero-blob-two" />
            <span className="hero-blob hero-blob-three" />
          </div>
          <div className="hero-copy">
            <div className="hero-tag">
              <span className="little-star" aria-hidden="true">
                ✦
              </span>{" "}
              Pembelajaran inklusif SD &amp; SMP
            </div>
            <h1 id="hero-title">
              Belajar dengan
              <br />
              <em>caramu sendiri.</em>
            </h1>
            <p>
              Ruang belajar inklusif khusus siswa SD dan SMP untuk membaca,
              mendengar, menonton video konsep, dan memahami materi dengan
              nyaman. Buat akun anonim sebentar untuk langsung mulai.
            </p>
            <div className="actions">
              <button
                className="primary"
                onClick={() => openAuth("register", "student")}
              >
                <UserPlus size={19} /> Buat akun anonim
              </button>
              <button className="secondary" onClick={() => openAuth("login")}>
                <LogIn size={19} /> Masuk ke akun
              </button>
            </div>
            <div className="hero-tools">
              <button
                type="button"
                className="edu-jump"
                onClick={() => {
                  const section = document.getElementById("sesi-animasi-title");
                  section?.focus({ preventScroll: true });
                  section?.scrollIntoView({ block: "start", behavior: "smooth" });
                }}
              >
                <Clapperboard size={16} aria-hidden="true" /> Coba animasi
                belajar
              </button>
              <span className="tool-pill green">
                <AudioLines size={15} aria-hidden="true" /> Sulih suara &amp;
                takarir
              </span>
              <span className="tool-pill gold">
                <Sparkles size={15} aria-hidden="true" /> Kuis &amp; video HD
              </span>
            </div>
          </div>
          <div className="hero-art">
            <img
              src="/kelas.webp"
              width="1368"
              height="912"
              alt="Dua siswa belajar bersama dengan buku Braille dan lingkaran pecahan berwarna."
            />
            <div className="hero-float-card" aria-hidden="true">
              <span className="hero-float-dot" />
              <div>
                <strong>Studio Video &amp; Suara Aktif</strong>
                <small>Kelas 1–6 SD &amp; Kelas 7–9 SMP</small>
              </div>
            </div>
          </div>
        </section>
        <AnimationLibrary />
        <section aria-labelledby="role-title" className="demo-area">
          <div className="section-title">
            <div>
              <p className="eyebrow">
                <Layers3 size={15} /> Akses ruang belajar
              </p>
              <h2 ref={area} id="role-title" tabIndex={-1}>
                Pilih peran untuk mulai belajar
              </h2>
              <p className="sub">
                Cukup gunakan username dan kata sandi pilihanmu (tanpa email),
                lalu jelajahi materi sesuai kebutuhan.
              </p>
            </div>
          </div>
          <div className="role-grid">
            {roleCards.map(({ role, name, tag, desc, cta, icon: I, color }) => (
              <button
                key={role}
                className={"role-card tone-card-" + color}
                onClick={() => openAuth("register", role)}
              >
                <div className="role-card-top">
                  <span className={"tile-icon " + color} aria-hidden="true">
                    <I />
                  </span>
                  <span className={"role-badge " + color}>{tag}</span>
                </div>
                <strong>{name}</strong>
                <span className="role-desc">{desc}</span>
                <span className="role-cta">
                  {cta} <ArrowRight size={16} aria-hidden="true" />
                </span>
              </button>
            ))}
          </div>

          <div
            className="highlights-strip"
            aria-label="Fitur pembelajaran inklusif EduAble AI"
          >
            {playHighlights.map(({ title, desc, icon: Icon, color }) => (
              <article
                className={"highlight-card highlight-" + color}
                key={title}
              >
                <span className={"tile-icon " + color} aria-hidden="true">
                  <Icon />
                </span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="public-foot">
        <span>EduAble AI · Kelompok 46</span>
        <div>
          {downloadable && (
            <a href="/EduAble-AI.zip" download>
              <Download size={16} /> Unduh proyek
            </a>
          )}
          <button onClick={() => set("panduan")}>
            <CircleHelp size={16} /> Panduan penggunaan
          </button>
        </div>
      </footer>
      {modal && (
        <Dialog
          title={
            modal === "login"
              ? authMode === "register"
                ? "Buat akun anonim"
                : "Masuk ke EduAble AI"
              : modal === "panduan"
                ? "Panduan penggunaan"
                : "Aksesibilitas"
          }
          close={() => set("")}
        >
          {modal === "login" ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (authMode === "register") {
                  void register(registerRole, username, password);
                } else {
                  void login(username, password);
                }
              }}
            >
              {authMode === "register" ? (
                <>
                  <p className="sub">
                    Tanpa email atau nama asli, cukup buat username dan kata
                    sandi. Progresmu otomatis tersimpan di database.
                  </p>
                  <fieldset>
                    <legend>Pilih peran</legend>
                    <label className="option">
                      <input
                        type="radio"
                        name="register-role"
                        checked={registerRole === "student"}
                        onChange={() => setRegisterRole("student")}
                      />
                      Siswa
                    </label>
                    <label className="option">
                      <input
                        type="radio"
                        name="register-role"
                        checked={registerRole === "teacher"}
                        onChange={() => setRegisterRole("teacher")}
                      />
                      Guru
                    </label>
                  </fieldset>
                </>
              ) : (
                <p className="sub">
                  Masuk menggunakan username dan kata sandi yang sudah dibuat.
                </p>
              )}
              <label>
                Username
                <input
                  type="text"
                  autoComplete="username"
                  placeholder={
                    authMode === "register"
                      ? "contoh: siswa_hebat01"
                      : "Masukkan username"
                  }
                  minLength={authMode === "register" ? 3 : 1}
                  maxLength={40}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
              </label>
              <label>
                Kata sandi
                <span className="password">
                  <input
                    type={show ? "text" : "password"}
                    autoComplete={
                      authMode === "register"
                        ? "new-password"
                        : "current-password"
                    }
                    placeholder={
                      authMode === "register"
                        ? "Minimal 6 karakter"
                        : "Masukkan kata sandi"
                    }
                    minLength={authMode === "register" ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={
                      show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"
                    }
                    onClick={() => see(!show)}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                </span>
              </label>
              <div className="stack">
                <button className="primary" disabled={a.busy}>
                  {authMode === "register" ? "Buat akun & masuk" : "Masuk"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  disabled={a.busy}
                  onClick={() =>
                    setAuthMode(authMode === "register" ? "login" : "register")
                  }
                >
                  {authMode === "register"
                    ? "Sudah punya akun? Masuk"
                    : "Belum punya akun? Buat akun anonim"}
                </button>
              </div>
            </form>
          ) : modal === "panduan" ? (
            <div className="guide">
              <p>
                <strong>Siswa</strong> membuat akun anonim untuk membuka materi,
                memilih cara membaca, lalu mengerjakan latihan. Buka Profil
                Aksesibilitas untuk menyesuaikan tampilan.
              </p>
              <p>
                <strong>Guru</strong> membuat akun anonim untuk menyiapkan
                materi, menyunting adaptasi AI, lalu menyetujuinya sebelum
                terbit.
              </p>
              {downloadable && (
                <a className="secondary" href="/EduAble-AI.zip" download>
                  <Download />
                  Unduh kode dan panduan instalasi
                </a>
              )}
            </div>
          ) : (
            <div>
              <p>
                Gunakan Tab untuk berpindah, Enter untuk memilih, dan Escape
                untuk menutup dialog.
              </p>
              <button
                className="secondary"
                aria-pressed={contrast}
                onClick={() => {
                  high(!contrast);
                  document.documentElement.classList.toggle("high", !contrast);
                }}
              >
                <Settings2 /> Kontras tinggi
              </button>
            </div>
          )}
          {a.busy && (
            <Notice>
              {hosted
                ? "Menyiapkan ruang belajar di perangkat ini…"
                : "Sedang memproses…"}
            </Notice>
          )}
          {a.feedback}
        </Dialog>
      )}
    </div>
  );
}

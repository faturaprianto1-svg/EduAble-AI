import { AnimationLibrary } from "../components/animated/AnimatedLesson";
import { pauseAllEduableAudio } from "../services/audioController";
import { useEffect, useState } from "react";
import {
  Accessibility,
  ArrowRight,
  CircleHelp,
  CirclePlay,
  Download,
  Eye,
  EyeOff,
  Settings2,
} from "lucide-react";
import { api, downloadable, hosted, type User } from "../services/api";
import { Brand, Dialog, Notice, useAction } from "../components/ui";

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
  const a = useAction();

  useEffect(() => {
    document.title = "EduAble AI · Ruang belajar inklusif";
  }, []);

  useEffect(() => {
    if (modal) pauseAllEduableAudio();
  }, [modal]);

  function openLibrary() {
    const section = document.getElementById("sesi-animasi-title");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: "start" });
  }

  function openAuth(
    mode: "login" | "register",
    role: "student" | "teacher" = "student",
  ) {
    see(false);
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

  async function register(role: "student" | "teacher", u: string, p: string) {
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
          <button className="guide-link" onClick={openLibrary}>
            Animasi
          </button>
          <button className="guide-link" onClick={() => set("panduan")}>
            Panduan
          </button>
          <button
            className="tool-link"
            onClick={() => set("akses")}
            aria-label="Aksesibilitas"
          >
            <Accessibility aria-hidden="true" />
            <span>Aksesibilitas</span>
          </button>
          <button
            className="secondary"
            onClick={() => openAuth("login")}
            aria-label="Masuk ke akun"
          >
            Masuk<span className="login-extra"> ke akun</span>
          </button>
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="public-main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">
              Belajar dengan <em>caramu sendiri.</em>
            </h1>
            <p>
              Baca teks sederhana, dengarkan narasi, atau tonton animasi dengan
              takarir. Pilih materi sesuai kelasmu di SD atau SMP.
            </p>
            <div className="actions">
              <button className="primary" onClick={() => openAuth("register")}>
                Buat akun anonim <ArrowRight aria-hidden="true" />
              </button>
              <button type="button" className="edu-jump" onClick={openLibrary}>
                <CirclePlay aria-hidden="true" /> Coba animasi belajar
              </button>
            </div>
          </div>
          <div className="hero-art">
            <span className="tape" aria-hidden="true" />
            <span className="flight" aria-hidden="true" />
            <img
              src="/kelas.webp"
              fetchPriority="high"
              width="1368"
              height="912"
              alt="Dua siswa belajar bersama dengan buku Braille dan lingkaran pecahan berwarna."
            />
          </div>
        </section>
        <AnimationLibrary />
        <section className="registration" aria-labelledby="role-title">
          <h2 id="role-title">
            Belajar bersama EduAble AI
            <img
              loading="lazy"
              src="/alat-belajar.svg"
              width="240"
              height="132"
              alt=""
            />
          </h2>
          <div>
            <h3>Untuk siswa</h3>
            <p>
              Atur ukuran teks dan kontras, kerjakan latihan, lalu lihat progres
              di kelasmu.
            </p>
            <button
              className="text-btn"
              onClick={() => openAuth("register", "student")}
            >
              Daftar sebagai siswa <ArrowRight aria-hidden="true" />
            </button>
          </div>
          <div>
            <h3>Untuk guru dan GPK</h3>
            <p>
              Sesuaikan materi dengan bantuan AI, susun PPI, dan pantau
              perkembangan siswa.
            </p>
            <button
              className="text-btn"
              onClick={() => openAuth("register", "teacher")}
            >
              Daftar sebagai guru <ArrowRight aria-hidden="true" />
            </button>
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
                    Pilih username dan kata sandi. Kamu tidak perlu memasukkan
                    email atau nama asli.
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
              <label htmlFor="password">Kata sandi</label>
              <div className="password">
                <input
                  id="password"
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
              </div>
              <div className="stack">
                <button className="primary" disabled={a.busy}>
                  {authMode === "register" ? "Buat akun & masuk" : "Masuk"}
                </button>
                <button
                  type="button"
                  className="text-btn"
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

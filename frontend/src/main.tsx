import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  BookOpenCheck,
  ChartColumn,
  ClipboardList,
  House,
  LibraryBig,
  LogOut,
  Menu,
  Settings2,
  UsersRound,
  Download,
  X,
} from "lucide-react";
import "@fontsource-variable/atkinson-hyperlegible-next";
import "@fontsource-variable/atkinson-hyperlegible-next/wght-italic.css";
import "@fontsource/bricolage-grotesque/700.css";
import "./style.css";
import "./catalog.css";
import {
  api,
  credentials,
  downloadable,
  hasSupabase,
  hosted,
  signout,
  type User,
} from "./services/api";
import { AccessibilityContext } from "./context/AccessibilityContext";
import { Brand, roles, Title, Busy } from "./components/ui";
import { LoginPage } from "./pages/LoginPage";
import { StudentLearningPage } from "./pages/StudentLearningPage";
import { ProfilePage } from "./pages/AccessibilityProfilePage";
import { AiLiteracyPage } from "./pages/AiLiteracyPage";
import { TeacherDashboard, Reports } from "./pages/TeacherDashboardPage";
import {
  Materials,
  Review,
  CreateMaterial,
} from "./pages/MaterialEditorReviewPage";
import { PpiPage } from "./pages/PpiAssistantPage";
import { Admin, People } from "./pages/People";
const all = [
  ["beranda", "Beranda", House],
  ["siswa", "Siswa", UsersRound],
  ["materi", "Materi adaptif", LibraryBig],
  ["ppi", "Rencana individual", ClipboardList],
  ["laporan", "Laporan", ChartColumn],
  ["belajar", "Materi belajar", BookOpen],
  ["literasi", "Literasi AI", BookOpenCheck],
  ["profil", "Profil aksesibilitas", Settings2],
  ["keluarga", "Pendampingan anak", UsersRound],
  ["sekolah", "Pengaturan sekolah", Settings2],
  ["pengaturan", "Pengaturan", Settings2],
] as const;
function App() {
  const [user, setUser] = useState<User | null>(null),
    [loading, busy] = useState(hasSupabase || (!hosted && !!credentials())),
    [route, setRoute] = useState(location.hash.slice(1)),
    [menu, show] = useState(false);
  const main = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  function closeMenuOnEscape(event: React.KeyboardEvent) {
    if (!menu || event.key !== "Escape") return;
    show(false);
    menuButton.current?.focus();
  }
  useEffect(() => {
    if (hasSupabase || (!hosted && credentials()))
      api("/auth/me")
        .then((u) => {
          sessionStorage.setItem("eduable.user", JSON.stringify(u));
          setUser(u);
        })
        .catch(() => {
          try {
            const saved = JSON.parse(
              sessionStorage.getItem("eduable.user") || "null",
            );
            if (
              !navigator.onLine &&
              saved?.role === "student" &&
              JSON.parse(atob(credentials().split(".")[1])).exp >
                Date.now() / 1000
            ) {
              setUser(saved);
              return;
            }
          } catch {}
          signout();
        })
        .finally(() => busy(false));
    else if (hosted) signout();
    const h = () => {
      setRoute(location.hash.slice(1));
      show(false);
      requestAnimationFrame(() => {
        main.current?.focus();
        window.scrollTo(0, 0);
      });
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  function logout() {
    signout();
    setUser(null);
    location.hash = "";
    show(false);
  }
  const roleset = user?.role,
    teacher = roleset === "teacher" || roleset === "gpk";
  const allowed = teacher
    ? ["beranda", "siswa", "materi", "ppi", "laporan", "literasi", "pengaturan"]
    : roleset === "student"
      ? ["belajar", "profil", "literasi"]
      : roleset === "parent"
        ? ["keluarga"]
        : ["sekolah"];
  const [raw, param] = route.split("/"),
    id = Number(param) || 0;
  const page =
    allowed.includes(raw) ||
    (teacher && ["buat", "edit", "profil"].includes(raw)) ||
    (roleset === "parent" && raw === "profil")
      ? raw
      : allowed[0];
  const title =
    all.find(([k]) => k === page)?.[1] ||
    ({ buat: "Buat materi", edit: "Tinjauan guru" } as Record<string, string>)[
      page
    ] ||
    "EduAble AI";
  useEffect(() => {
    if (user) document.title = title + " · EduAble AI";
  }, [title, user]);
  if (loading) return <Busy />;
  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
      >
        Langsung ke konten
      </a>
      {!user ? (
        <LoginPage
          onLogin={(u) => {
            sessionStorage.setItem("eduable.user", JSON.stringify(u));
            setUser(u);
            location.hash =
              (
                {
                  student: "belajar",
                  parent: "keluarga",
                  admin: "sekolah",
                } as Record<string, string>
              )[u.role] || "beranda";
          }}
        />
      ) : (
        <AccessibilityContext user={user}>
          <div className="workspace">
            <header className="app-head">
              <a href={"#" + allowed[0]}>
                <Brand />
              </a>
              <span className="head-divider" />
              <span className="workspace-role">
                Ruang {roles[user.role].toLowerCase()}
              </span>
              <div className="head-right">
                <span className="avatar" aria-hidden="true">{user.full_name.slice(0, 1)}</span>
                <strong>{user.full_name}</strong>
                <button
                  ref={menuButton}
                  className="icon-btn mobile"
                  onKeyDown={closeMenuOnEscape}
                  onClick={() => {
                    if (!menu) window.scrollTo(0, 0);
                    show(!menu);
                  }}
                  aria-expanded={menu}
                  aria-controls="nav"
                  aria-label="Menu navigasi"
                >
                  {menu ? <X /> : <Menu />}
                </button>
              </div>
            </header>
            <div className="shell">
              <aside
                className={"sidebar " + (menu ? "open" : "")}
                id="nav"
                onKeyDown={closeMenuOnEscape}
              >
                <nav aria-label="Menu ruang belajar">
                  {all
                    .filter(([k]) => allowed.includes(k))
                    .map(([k, l, I]) => (
                      <a
                        key={k}
                        href={"#" + k}
                        aria-current={page === k ? "page" : undefined}
                        onClick={() => {
                          if (menu && route === k) {
                            show(false);
                            main.current?.focus();
                          }
                        }}
                      >
                        <I />
                        {l}
                      </a>
                    ))}
                </nav>
                <div className="sidebar-foot">
                  {downloadable && (
                    <a href="/EduAble-AI.zip" download>
                      <Download /> Unduh proyek
                    </a>
                  )}
                  <button onClick={logout}>
                    <LogOut /> Keluar
                  </button>
                </div>
              </aside>
              <main
                className="app-main"
                ref={main}
                id="main"
                tabIndex={-1}
                key={page}
              >
                {page === "beranda" ? (
                  <TeacherDashboard user={user} />
                ) : page === "siswa" ? (
                  <People />
                ) : page === "keluarga" ? (
                  <People parent />
                ) : page === "materi" ? (
                  <Materials />
                ) : page === "buat" ? (
                  <CreateMaterial />
                ) : page === "edit" ? (
                  <Review id={id} />
                ) : page === "belajar" ? (
                  <StudentLearningPage user={user} id={id} />
                ) : page === "profil" ? (
                  <ProfilePage user={user} sid={param || user.id} />
                ) : page === "literasi" ? (
                  <AiLiteracyPage user={user} />
                ) : page === "ppi" ? (
                  <PpiPage />
                ) : page === "laporan" ? (
                  <Reports />
                ) : page === "sekolah" ? (
                  <Admin />
                ) : (
                  <>
                    <Title title="Pengaturan" />
                    <section className="panel">
                      <h2>Akun dan kelas</h2>
                      <p>
                        {user.full_name} · {roles[user.role]}
                      </p>
                      <p>@{user.username || user.email}</p>
                      <a className="secondary" href="#siswa">
                        Kelola profil aksesibilitas siswa
                      </a>
                    </section>
                  </>
                )}
              </main>
            </div>
          </div>
        </AccessibilityContext>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

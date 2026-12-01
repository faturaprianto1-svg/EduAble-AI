import { useState } from "react";
import { Settings2, UsersRound } from "lucide-react";
import { api, type Data } from "../services/api";
import { Title, Result, useAction, useLoad, roles } from "../components/ui";
export function People({ parent = false }: { parent?: boolean }) {
  const [v, update] = useState(0),
    { data: s, error } = useLoad<Data[]>("/students", v),
    reports = useLoad<Data[]>(parent ? "/reports" : ""),
    a = useAction();
  return (
    <>
      <Title
        kicker={parent ? "Ruang orang tua" : "Ruang guru"}
        title={parent ? "Pendampingan anak" : "Siswa"}
        description={
          parent
            ? "Kelola persetujuan, profil aksesibilitas, dan ringkasan dari guru."
            : "Lihat persetujuan dan sesuaikan profil belajar setiap siswa."
        }
      />
      <Result data={s} error={error} />
      <div className="two-col">
        {s?.map((x) => (
          <section className="panel" key={x.id}>
            <span className="tile-icon green">
              <UsersRound />
            </span>
            <h2>{x.name}</h2>
            <p>
              {x.active
                ? "Persetujuan wali aktif"
                : "Menunggu persetujuan wali"}
            </p>
            <div className="actions">
              {x.active && (
                <a className="secondary" href={"#profil/" + x.id}>
                  <Settings2 /> Edit profil
                </a>
              )}
              {parent && (
                <button
                  disabled={a.busy}
                  className={x.active ? "text-btn" : "primary"}
                  onClick={() =>
                    a.run(async () => {
                      await api("/consent/" + x.id, "PUT", {
                        active: !x.active,
                      });
                      update((n) => n + 1);
                      a.setMessage("Persetujuan diperbarui.");
                    })
                  }
                >
                  {x.active ? "Tarik persetujuan" : "Berikan persetujuan"}
                </button>
              )}
            </div>
          </section>
        ))}
      </div>
      {parent && (
        <section className="panel">
          <h2>Ringkasan yang dibagikan guru</h2>
          <Result data={reports.data} error={reports.error} />
          {!reports.data?.length && <p>Belum ada ringkasan yang dibagikan.</p>}
          {reports.data
            ?.filter((r) => s?.some((x) => x.id === r.student_id && x.active))
            .map((r) => (
              <div className="subsection" key={r.id}>
                <strong>{s?.find((x) => x.id === r.student_id)?.name}</strong>
                <p>{r.body}</p>
              </div>
            ))}
        </section>
      )}
      {a.feedback}
    </>
  );
}
export function Admin() {
  const [v, change] = useState(0),
    { data: d, error } = useLoad("/admin", v),
    stats = useLoad("/dashboard", v),
    a = useAction(),
    [role, setRole] = useState("student");
  async function submit(path: string, form: HTMLFormElement, method = "POST") {
    const values: Data = Object.fromEntries(new FormData(form));
    for (const k of ["days", "class_id", "parent_id", "user_id"])
      if (values[k]) values[k] = Number(values[k]);
    await api("/admin/" + path, method, values);
    form.reset();
    change((x) => x + 1);
    a.setMessage("Perubahan sekolah tersimpan.");
  }
  function handler(path: string, method = "POST") {
    return (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = e.currentTarget;
      void a.run(() => submit(path, f, method));
    };
  }
  return (
    <>
      <Title kicker="Administrasi" title="Pengaturan sekolah" />
      <Result data={d} error={error} />
      {d && (
        <>
          <section className="panel">
            <h2>{d.school.name}</h2>
            <p>
              {d.classes.length} kelas · {d.users.length} akun ·{" "}
              {stats.data?.active ?? 0} siswa aktif minggu ini
            </p>
            <details>
              <summary>Daftar akun dan kelas</summary>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      {["Nama", "Peran", "Kelas"].map((k) => (
                        <th scope="col" key={k}>
                          {k}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {d.users.map((u: Data) => (
                      <tr key={u.id}>
                        <th scope="row">{u.full_name}</th>
                        <td>{roles[u.role]}</td>
                        <td>
                          {d.classes
                            .filter(
                              (c: Data) =>
                                c.id === u.class_id ||
                                d.assignments.some(
                                  (a: Data) =>
                                    a.teacher_id === u.id &&
                                    a.class_id === c.id,
                                ),
                            )
                            .map((c: Data) => c.name)
                            .join(", ") || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </section>
          <div className="two-col">
            <section className="panel">
              <h2>Buat akun</h2>
              <form onSubmit={handler("users")}>
                <label>
                  Nama tampilan
                  <input name="name" required />
                </label>
                <label>
                  Email
                  <input name="email" type="email" required />
                </label>
                <label>
                  Kata sandi (minimal 10 karakter)
                  <input
                    name="password"
                    type="password"
                    minLength={10}
                    required
                    autoComplete="new-password"
                  />
                </label>
                <label>
                  Peran
                  <select
                    name="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                  >
                    {Object.entries(roles).map(([k, l]) => (
                      <option key={k} value={k}>
                        {l}
                      </option>
                    ))}
                  </select>
                </label>
                {["student", "teacher", "gpk"].includes(role) && (
                  <ClassSelect d={d} />
                )}{" "}
                {role === "student" && (
                  <label>
                    Wali siswa
                    <select required name="parent_id">
                      {d.users
                        .filter((u: Data) => u.role === "parent")
                        .map((u: Data) => (
                          <option key={u.id} value={u.id}>
                            {u.full_name}
                          </option>
                        ))}
                    </select>
                  </label>
                )}
                <button className="primary" disabled={a.busy}>
                  Buat akun
                </button>
              </form>
            </section>
            <div>
              <section className="panel">
                <h2>Tambah kelas</h2>
                <form onSubmit={handler("classes")}>
                  <label>
                    Nama kelas
                    <input name="name" required />
                  </label>
                  <button className="secondary" disabled={a.busy}>
                    Simpan kelas
                  </button>
                </form>
              </section>
              <section className="panel">
                <h2>Penugasan guru</h2>
                <form onSubmit={handler("assign")}>
                  <label>
                    Guru
                    <select name="user_id">
                      {d.users
                        .filter((u: Data) =>
                          ["teacher", "gpk"].includes(u.role),
                        )
                        .map((u: Data) => (
                          <option key={u.id} value={u.id}>
                            {u.full_name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <ClassSelect d={d} />
                  <button className="secondary" disabled={a.busy}>
                    Tugaskan
                  </button>
                </form>
              </section>
            </div>
          </div>
          <section className="panel">
            <h2>Kebijakan retensi</h2>
            <form onSubmit={handler("retention", "PUT")}>
              <label>
                Lama penyimpanan catatan belajar (hari)
                <input
                  name="days"
                  type="number"
                  min={7}
                  max={3650}
                  defaultValue={d.school.retention_days}
                  required
                />
              </label>
              <button className="secondary" disabled={a.busy}>
                Simpan kebijakan
              </button>
            </form>
          </section>
        </>
      )}
      {a.feedback}
    </>
  );
}
function ClassSelect({ d }: { d: Data }) {
  return (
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
  );
}

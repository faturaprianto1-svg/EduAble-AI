import { activeExerciseSet } from "../src/services/exerciseSet";
import { expect, test, type Page } from "@playwright/test";
import { lessons } from "../src/components/animated/lessons";

async function daftarSiswa(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Buat akun anonim" }).click();
  await page.getByLabel("Siswa", { exact: true }).check();
  await page.getByLabel("Username").fill("animasi" + Date.now());
  await page
    .getByRole("textbox", { name: /Kata sandi/ })
    .fill("BelajarDemo!26");
  await page
    .getByRole("button", { name: "Buat akun & masuk", exact: true })
    .click();
  await expect(page.locator(".app-head")).toBeVisible();
}

test("Setiap kelas membuka modul animasi dan dapat mengirim seluruh jawaban", async ({
  page,
}) => {
  await daftarSiswa(page);
  for (const lesson of Object.values(lessons).sort(
    (a, b) => a.grade - b.grade,
  )) {
    await page.goto("/#belajar");
    const token = await page.evaluate(() =>
      sessionStorage.getItem("eduable.token"),
    );
    const level = lesson.grade <= 6 ? "SD" : "SMP";
    const res = await page.request.get(
      `/api/v1/materials?level=${level}&grade=${lesson.grade}`,
      { headers: { Authorization: "Bearer " + token } },
    );
    expect(res.ok()).toBeTruthy();
    const rows = await res.json();
    const mod = rows.find(
      (row: any) =>
        row.activity_type === "module" &&
        row.subject_key === lesson.subject.toLowerCase() &&
        row.module_number === lesson.module,
    );
    expect(mod.question_count).toBe(12);
    await page.goto("/#belajar/" + mod.id);
    const session = page.getByRole("region", {
      name: "Animasi " + lesson.name,
      exact: true,
    });
    await expect(session.locator("h3")).toHaveText(lesson.frames[0].title);
    const questions = page
      .locator("fieldset")
      .filter({ has: page.getByRole("radio") });
    await expect(questions).toHaveCount(mod.question_count);
    for (let i = 0; i < mod.question_count; i++)
      await questions.nth(i).getByRole("radio").first().check();
    await page.getByRole("button", { name: "Periksa jawaban" }).click();
    await expect(page.locator(".score-banner")).toContainText(
      /Skor \d+ dari 100/,
    );
    await expect(page.locator(".score-chips .chip")).toHaveCount(
      mod.question_count,
    );
  }
});

test("Latihan Netlify menilai 10–15 soal dari bank guru dan memakai paket ujian tersendiri", () => {
  const bank = Array.from({ length: 12 }, (_, i) => [
    "Soal " + i,
    ["A", "B"],
    i % 2,
  ]);
  const row = {
    questions: bank,
    activity_type: "module",
    foundation_question: bank[2],
  };
  expect(activeExerciseSet(row).qs).toEqual(bank);
  const foundation = { approved_level: "foundation" };
  expect(activeExerciseSet(row, foundation).qs).toEqual([
    bank[2],
    bank[0],
    bank[1],
    ...bank.slice(3),
  ]);
  for (const size of [10, 12, 15, 18]) {
    const qs = Array.from({ length: size }, (_, i) => [
      "Butir " + i,
      ["A", "B"],
      0,
    ]);
    const own = {
      ...row,
      questions: qs,
      foundation_question: ["Dasar", ["A", "B"], 1],
    };
    expect(activeExerciseSet(own).qs).toEqual(qs.slice(0, 15));
    expect(activeExerciseSet(own, foundation).qs).toEqual([
      own.foundation_question,
      ...qs.slice(0, Math.min(15, size) - 1),
    ]);
  }
  expect(activeExerciseSet(row, foundation, true).qs).toEqual(bank);
  for (const exam of ["uts", "uas"])
    expect(activeExerciseSet({ ...row, activity_type: exam }).qs).toEqual(bank);
});

test("Siswa dapat membaca dan mendengar contoh di modul reguler pada ponsel", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/api/v1/tts/synthesize", (route) =>
    route.fulfill({ json: { provider: "browser" } }),
  );
  await daftarSiswa(page);
  const token = await page.evaluate(() =>
    sessionStorage.getItem("eduable.token"),
  );
  const res = await page.request.get("/api/v1/materials?level=SMP&grade=7", {
    headers: { Authorization: "Bearer " + token },
  });
  expect(res.ok()).toBeTruthy();
  const rows = await res.json();
  const units = rows.filter(
    (m: any) => m.activity_type === "module" && m.module_number === 3,
  );
  const subjects = new Set<string>();
  for (const m of units) {
    if (subjects.has(m.subject_key)) continue;
    subjects.add(m.subject_key);
    await page.goto("/#belajar/" + m.id);
    const session = page.getByRole("region", {
      name: "Animasi " + (m.topic || m.title),
      exact: true,
    });
    await expect(session.locator("canvas")).toBeVisible();
    await expect(session.locator(".edu-transcript li")).toHaveCount(3);
    await expect(
      page.locator("fieldset").filter({ has: page.getByRole("radio") }),
    ).toHaveCount(m.question_count);
    expect(m.question_count).toBe(12);
    if (m.subject_key !== "informatika") continue;
    await expect(session.locator("h3")).toContainText(/input/i);
    await session.getByRole("button", { name: "Langkah berikutnya" }).click();
    await expect(session.locator(".edu-example")).toBeVisible();
    await session.getByLabel("Kecepatan narasi animasi").selectOption("1.25");
    await session.getByRole("button", { name: "Putar sesi" }).click();
    const audio = session.locator("audio");
    await expect
      .poll(() =>
        audio.evaluate(
          (el) => !el.paused && el.currentTime > 0 && el.playbackRate === 1.25,
        ),
      )
      .toBe(true);
    await session.getByRole("button", { name: "Jeda" }).click();
    await expect(
      session.getByRole("button", { name: "Lanjutkan" }),
    ).toBeVisible();
    await session.getByText("Baca transkrip").click();
    await expect(session.locator(".edu-transcript li").nth(1)).toBeVisible();
    expect(
      await session.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBeTruthy();
  }
  expect(subjects.has("informatika")).toBeTruthy();
  expect(subjects.size).toBeGreaterThan(7);
  const exam = rows.find((m: any) => m.activity_type === "uts");
  await page.goto("/#belajar/" + exam.id);
  await expect(
    page.getByRole("heading", { name: exam.title, exact: true }),
  ).toBeVisible();
  await expect(page.locator(".edu-module-animation")).toHaveCount(0);
  expect(exam.question_count).toBeGreaterThan(3);
});

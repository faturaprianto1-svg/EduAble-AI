import { test, expect } from "@playwright/test";

test("Guru melengkapi bank lama, lalu siswa melihat dan dinilai atas sepuluh soal", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Masuk ke akun" }).click();
  await page.getByLabel("Username").fill("guru");
  await page
    .getByRole("textbox", { name: /Kata sandi/ })
    .fill("BelajarDemo!26");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator(".app-head")).toBeVisible();
  const teacherToken = await page.evaluate(() =>
    sessionStorage.getItem("eduable.token"),
  );
  const bank = Array.from({ length: 9 }, (_, i) => [
    `Berapa hasil ${i + 1} + 2?`,
    [String(i + 3), String(i + 4)],
    0,
  ]);
  const draft = await page.request.post("/api/v1/materials", {
    headers: { Authorization: "Bearer " + teacherToken },
    data: {
      class_id: 1,
      level: "SD",
      grade: 2,
      subject_key: "matematika",
      title: "Latihan penjumlahan",
      subject: "Matematika",
      topic: "Menjumlahkan dua bilangan",
      original_content: "Jumlah dua dan tiga adalah lima.",
      questions: bank,
    },
  });
  expect(draft.ok()).toBeTruthy();
  const { id } = await draft.json();
  await page.goto("/#edit/" + id);
  await page.getByText("Bank soal modul · 9 soal").click();
  await page
    .getByLabel("Pertanyaan baru")
    .fill("Berapa hasil empat ditambah tujuh?");
  await page
    .getByLabel("Pilihan jawaban (satu per baris)")
    .fill("Sembilan\nSebelas");
  await page.getByLabel("Kunci jawaban").selectOption("1");
  await page
    .getByLabel("Pembahasan (opsional)")
    .fill("Empat dan tujuh berjumlah sebelas.");
  await page.getByRole("button", { name: "Tambahkan ke bank soal" }).click();
  await expect(page.getByText("Bank soal modul · 10 soal")).toBeVisible();
  await page.getByRole("button", { name: /Setujui & publikasikan/ }).click();
  await expect(page.getByText(/Materi diterbitkan/)).toBeVisible();
  const login = await page.request.post("/api/v1/auth/login", {
    data: { username: "siswa.tunarungu", password: "BelajarDemo!26" },
  });
  expect(login.ok()).toBeTruthy();
  const { token } = await login.json();
  const headers = { Authorization: "Bearer " + token };
  const lesson = await page.request.get("/api/v1/materials/" + id, { headers });
  expect((await lesson.json()).questions).toHaveLength(10);
  const score = await page.request.post("/api/v1/materials/" + id + "/quiz", {
    headers,
    data: { answers: Array(10).fill(0) },
  });
  const result = await score.json();
  expect(result.score).toBe(90);
  expect(result.correct.at(-1)).toBe(false);
  expect(result.explanations.at(-1)).toBe("Empat dan tujuh berjumlah sebelas.");
});

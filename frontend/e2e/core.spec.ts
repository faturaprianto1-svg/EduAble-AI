import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
async function loginAs(p: Page, username: string) {
  await p.goto("/");
  await p.getByRole("button", { name: "Masuk ke akun" }).click();
  await p.getByLabel("Username").fill(username);
  await p.getByLabel("Kata sandi", { exact: true }).fill("BelajarDemo!26");
  await p.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(p.locator(".app-head")).toBeVisible({ timeout: 30000 });
}
async function audit(p: Page) {
  const results = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations
      .filter((x) => x.impact === "serious" || x.impact === "critical")
      .map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target) })),
  ).toEqual([]);
}
test("Halaman masuk dan navigasi seluler", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await audit(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Masuk ke akun" }).click();
  await expect(page.getByLabel("Username")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await loginAs(page, "siswa.tunarungu");
  await expect(
    page.getByRole("heading", { name: "Pilih jenjang belajarmu" }),
  ).toBeVisible();
  const menu = page.getByRole("button", { name: "Menu navigasi" });
  await menu.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Materi belajar" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeFocused();
});
test("Guru, tinjauan draf, terbit, lalu siswa membaca", async ({ page }) => {
  await loginAs(page, "guru");
  await expect(page.getByText("Ringkasan minggu ini")).toBeVisible();
  await expect(page.getByText("Materi diadaptasi")).toHaveCount(0);
  await audit(page);
  await page.getByRole("link", { name: "Materi adaptif", exact: true }).click();
  await page.getByRole("link", { name: /Membandingkan Dua Pecahan/ }).click();
  await page
    .getByRole("textbox", { name: "Teks sederhana", exact: true })
    .fill("Dua dari empat bagian sama dengan setengah.");
  await page.getByRole("button", { name: /Setujui & publikasikan/ }).click();
  await expect(page.getByText(/Materi diterbitkan/)).toBeVisible();
  await page.getByRole("button", { name: "Keluar" }).click();
  await loginAs(page, "siswa.tunarungu");
  await expect(
    page.getByRole("heading", { name: "Pilih jenjang belajarmu" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Jenjang SD/ }).click();
  await page.getByRole("button", { name: /Kelas 4/ }).click();
  await page.getByRole("button", { name: /Matematika/ }).click();
  await page.getByRole("link", { name: /Mengenal Pecahan Sederhana/ }).click();
  await expect(
    page.getByRole("heading", { name: "Mengenal Pecahan Sederhana" }),
  ).toBeVisible();
  await page.goto("/#belajar/11");
  await page
    .getByRole("button", { name: "Teks sederhana", exact: true })
    .click();
  await expect(
    page.getByText("Dua dari empat bagian sama dengan setengah.", {
      exact: true,
    }),
  ).toBeVisible();
});
test("Materi, profil dan literasi dapat digunakan via keyboard", async ({
  page,
}) => {
  await loginAs(page, "siswa.tunarungu");
  await page.goto("/#belajar/1");
  await expect(
    page.getByRole("heading", { name: "Mengenal Pecahan Sederhana" }),
  ).toBeVisible();
  await expect(
    page.getByText("Teks keterangan (AI)", { exact: true }),
  ).toBeVisible();
  await audit(page);
  await page.getByLabel("Pertanyaanmu").fill("Apa itu pecahan?");
  await page.getByRole("button", { name: "Kirim pertanyaan" }).click();
  await expect(
    page.getByRole("button", { name: "Baca jawaban", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Profil aksesibilitas" }).click();
  await expect(page.getByText("Kontras tinggi", { exact: true })).toBeVisible();
  await audit(page);
  await page.getByLabel("Kontras tinggi").check();
  await page.getByRole("button", { name: "Simpan profil" }).click();
  await expect(page.getByText("Profil tersimpan.")).toBeVisible();
  await audit(page);
  await page.getByRole("link", { name: "Literasi AI" }).click();
  await expect(page.getByRole("group", { name: /Tes awal/ })).toBeVisible();
  await audit(page);
  await page.getByRole("radio", { name: /Pembaca suara/ }).check();
  await page.getByRole("button", { name: "Simpan jawaban" }).click();
  await expect(page.getByRole("group", { name: /Tes akhir/ })).toBeVisible();
  await page.getByRole("radio", { name: /Pola/ }).check();
  await page.getByRole("button", { name: "Simpan jawaban" }).click();
  await expect(page.getByText("Modul selesai", { exact: true })).toBeVisible();
});

test("PPI disetujui dan laporan hanya muncul setelah dibagikan", async ({
  page,
}) => {
  await loginAs(page, "guru");
  await page
    .getByRole("link", { name: "Rencana individual", exact: true })
    .click();
  await page.getByRole("button", { name: "Buat draf PPI" }).click();
  await expect(
    page.getByRole("textbox", { name: "Tujuan belajar" }),
  ).toBeVisible();
  await page
    .getByRole("textbox", { name: "Tujuan belajar" })
    .fill("Menjelaskan pecahan menggunakan kue.");
  await page.getByRole("button", { name: "Setujui PPI" }).click();
  await expect(page.getByRole("button", { name: "Cetak / PDF" })).toBeVisible();
  await page.getByRole("link", { name: "Laporan", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Ringkasan untuk wali Nara" })
    .fill("Latihan pecahan sudah dikerjakan.");
  await page
    .getByRole("button", { name: "Bagikan ringkasan", exact: true })
    .first()
    .click();
  await expect(
    page.getByText(/Ringkasan dibagikan kepada wali Nara/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Keluar" }).click();
  await loginAs(page, "ortu");
  await expect(
    page.getByText("Latihan pecahan sudah dikerjakan."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Tarik persetujuan" }).first().click();
  await expect(page.getByText("Menunggu persetujuan wali")).toBeVisible();
  await page.getByRole("button", { name: "Keluar" }).click();
  await loginAs(page, "siswa.tunanetra");
  await expect(
    page.getByText("Persetujuan orang tua diperlukan.").first(),
  ).toBeVisible();
});

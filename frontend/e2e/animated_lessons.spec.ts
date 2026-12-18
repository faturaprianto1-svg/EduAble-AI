import { spokenCaption } from "../src/components/animated/spokenCaption";
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { lessonTopic } from "../src/components/animated/lessons";
import { pickLessonMotif } from "../src/components/animated/videoMotifs";

test("Animasi memilih materi terkait dan melewati ujian", () => {
  expect(
    lessonTopic("Mengenal Pecahan Sederhana", "Matematika", "module"),
  ).toBe("pecahan");
  expect(lessonTopic("Daur air", "IPA", "module")).toBe("air");
  expect(lessonTopic("Pecahan", "Matematika", "uts")).toBe(null);
  expect(lessonTopic("Daur air", "IPA", "uas")).toBe(null);
  expect(lessonTopic("Bangun datar", "Matematika", "module")).toBe(null);
});

test("Animasi dan pembaca materi berbagi penyedia audio dan fokus pemutaran", async ({
  page,
}) => {
  await page.route("**/api/v1/tts/synthesize", (route) =>
    route.fulfill({
      json: {
        provider: "kokoro",
        audio_url: "/audio-demo/af873e6f1ce9eaf980.mp3",
      },
    }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Masuk ke akun" }).click();
  await page.getByLabel("Username").fill("siswa.tunarungu");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("BelajarDemo!26");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator(".app-head")).toBeVisible();
  await page.goto("/#belajar/1");
  await expect(
    page.getByRole("heading", { name: "Mengenal Pecahan Sederhana" }),
  ).toBeVisible();
  const session = page.getByRole("region", {
    name: "Animasi Pecahan",
    exact: true,
  });
  const player = session.locator("audio");
  const narration = page
    .locator("article .tts")
    .first()
    .locator("button.secondary");
  await session.getByRole("button", { name: "Putar sesi" }).click();
  await expect
    .poll(() => player.evaluate((el) => !el.paused && el.currentTime > 0))
    .toBe(true);
  await expect(player).toHaveAttribute(
    "src",
    "/audio-demo/af873e6f1ce9eaf980.mp3",
  );
  await narration.click();
  await expect(narration).toHaveText(/Jeda/);
  await expect(player).toHaveJSProperty("paused", true);
  await session.getByRole("button", { name: "Lanjutkan" }).click();
  await expect(narration).toHaveText(/Lanjutkan/);
  await session.getByRole("button", { name: "Jeda" }).click();
  await expect(page.locator(".quiz-head-row")).toBeVisible();
  await expect(page.getByLabel("Pertanyaanmu")).toBeVisible();
});

test("Bacakan soal dan animasi memakai suara perangkat yang sama", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const gadis = { name: "Microsoft Gadis", lang: "id-ID", voiceURI: "gadis" };
    const voices = [
      { name: "Microsoft Ardi", lang: "id-ID", voiceURI: "ardi" },
      gadis,
    ];
    const spoken: Array<{ text: string; voice: string; rate: number }> = [];
    let current: SpeechSynthesisUtterance | undefined;
    class Utterance {
      constructor(public text: string) {}
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: Utterance,
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => voices,
        speak(u: SpeechSynthesisUtterance) {
          current = u;
          spoken.push({
            text: u.text,
            voice: u.voice?.voiceURI || "",
            rate: u.rate,
          });
          u.onstart?.call(u, new Event("start") as SpeechSynthesisEvent);
        },
        cancel() {
          current = undefined;
        },
      },
    });
    Object.assign(window, {
      quizVoiceLog: spoken,
      finishSentence() {
        const u = current;
        current = undefined;
        if (u) u.onend?.call(u, new Event("end") as SpeechSynthesisEvent);
      },
    });
  });
  await page.route("**/api/v1/tts/synthesize", (route) =>
    route.fulfill({ json: { provider: "browser" } }),
  );
  await page.goto("/");
  await page.getByRole("button", { name: "Masuk ke akun" }).click();
  await page.getByLabel("Username").fill("siswa.tunarungu");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("BelajarDemo!26");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator(".app-head")).toBeVisible();
  await page.goto("/#belajar/1");
  const session = page.getByRole("region", {
    name: "Animasi Pecahan",
    exact: true,
  });
  const question = page.getByRole("button", {
    name: "Bacakan soal 1",
    exact: true,
  });
  await question.click();
  await session.getByRole("button", { name: "Putar sesi" }).click();
  const log = () =>
    page.evaluate(
      () =>
        (
          window as Window & {
            quizVoiceLog: Array<{ text: string; voice: string; rate: number }>;
          }
        ).quizVoiceLog,
    );
  await expect
    .poll(async () => (await log()).map((entry) => entry.voice))
    .toEqual(["gadis", "gadis"]);
  expect((await log())[1].text).toMatch(/^Pecahan menunjukkan/);
  await session.getByLabel("Kecepatan narasi animasi").selectOption("1.5");
  await expect.poll(async () => (await log()).at(-1)?.rate).toBe(1.5);
  await session.getByRole("button", { name: "Jeda" }).click();
  await session.getByRole("button", { name: "Lanjutkan" }).click();
  await page.evaluate(() =>
    (window as Window & { finishSentence(): void }).finishSentence(),
  );
  await expect(session.locator("h3")).toHaveText("Bagi sama besar");
  await expect.poll(async () => (await log()).at(-1)?.voice).toBe("gadis");
});

test("Generate Video menghasilkan berkas <video> HD dengan takarir WebVTT, tautan unduh, dan panel AI Video aksesibel", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Masuk ke akun" }).click();
  await page.getByLabel("Username").fill("siswa.tunarungu");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("BelajarDemo!26");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator(".app-head")).toBeVisible();

  await page.goto("/#belajar/6");
  await expect(
    page.getByRole("heading", {
      name: "Persamaan Linear Satu Variabel (PLSV)",
    }),
  ).toBeVisible();

  const session = page.locator(".edu-module-animation");
  await expect(session.locator("canvas")).toBeVisible();

  await session.getByRole("button", { name: "Generate Video" }).click();

  const video = session.locator("video.edu-cinema-video");
  await expect(video).toBeVisible({ timeout: 30000 });
  await expect(video).toHaveAttribute("src", /^blob:/);

  const track = video.locator('track[kind="captions"][srclang="id"]');
  await expect(track).toHaveAttribute("src", /^blob:/);

  const downloadLink = session.getByRole("link", { name: /Unduh \.(webm|mp4)/i });
  await expect(downloadLink).toBeVisible();
  await expect(downloadLink).toHaveAttribute("download", /^eduable-video-/);

  // Chapter navigation seeks video and switches back/forth with interactive canvas
  await session.getByRole("button", { name: "Langkah berikutnya" }).click();
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(0.4);

  await session.getByRole("button", { name: "Interaktif" }).click();
  await expect(session.locator("canvas")).toBeVisible();
  await session.getByRole("button", { name: "Mode Video" }).click();
  await expect(video).toBeVisible();

  // Open Gemini Omni AI Video Studio panel and audit WCAG 2.2 AA + 360px layout
  await session.getByRole("button", { name: "AI Video" }).click();
  await expect(
    session.getByText("Gemini Omni 1.2 Flash Video Studio"),
  ).toBeVisible();

  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    axe.violations
      .filter((x) => x.impact === "serious" || x.impact === "critical")
      .map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target) })),
  ).toEqual([]);

  await page.setViewportSize({ width: 360, height: 800 });
  const fits = await session.evaluate(
    (el) => el.scrollWidth <= el.clientWidth + 1,
  );
  expect(fits).toBe(true);
});

test("Motif video kreatif mengenali Garuda Pancasila dan seluruh mapel kurikulum secara mandiri", () => {
  expect(
    pickLessonMotif(
      "Lambang Negara Garuda Pancasila",
      "Pendidikan Pancasila",
      "Garuda Pancasila adalah lambang negara Indonesia.",
    ),
  ).toBe("garuda");
  expect(
    pickLessonMotif("Simbol Sila Keempat Kepala Banteng", "Pendidikan Pancasila", ""),
  ).toBe("sila4");
  expect(
    pickLessonMotif("Pola Lantai dan Gerak Tari Daerah", "Seni Budaya (Tari)", "Menari bersama."),
  ).toBe("tari");
  expect(
    pickLessonMotif("Pantomim dan Ekspresi Tokoh Panggung", "Seni Budaya (Teater)", ""),
  ).toBe("teater");
  expect(
    pickLessonMotif("Greeting and Self Introduction", "Bahasa Inggris", "Hello, my name is Rani."),
  ).toBe("english");
  expect(
    pickLessonMotif("Gerak Dasar Lokomotor Lari dan Lompat", "PJOK", "Minum air setelah berlari."),
  ).toBe("olahraga");
  expect(
    pickLessonMotif("Tata Surya dan Planet", "IPA", "Planet mengelilingi matahari."),
  ).toBe("tatasurya");
  expect(
    pickLessonMotif("Algoritma Pemrograman Dasar", "Informatika", "Langkah kode berurutan."),
  ).toBe("komputer");
  expect(
    pickLessonMotif("Pengolahan Pangan Serealia dan Umbi", "Prakarya (Pengolahan)", ""),
  ).toBe("makanan");
  expect(
    pickLessonMotif("Kerajinan Anyaman Bahan Alam", "Prakarya (Kerajinan)", ""),
  ).toBe("prakarya");
  expect(
    pickLessonMotif("Tata Cara Wudu dan Salat", "Pendidikan Agama (Islam)", ""),
  ).toBe("masjid");
});

test("Mode Video memakai suara yang sama persis dengan pembaca soal saat TTS browser aktif (Garuda Pancasila)", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const spoken: Array<{ text: string; voice: string; rate: number }> = [];
    let canceledCount = 0;
    const gadis = {
      name: "Microsoft Gadis Online (Natural) - Indonesian (Indonesia)",
      lang: "id-ID",
      localService: true,
      default: true,
      voiceURI: "gadis",
    } as SpeechSynthesisVoice;

    class FakeUtterance {
      text: string;
      lang = "id-ID";
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(t: string) {
        this.text = t;
      }
    }

    (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance =
      FakeUtterance;
    (window as unknown as Record<string, unknown>).__videoVoiceLog = spoken;
    (window as unknown as Record<string, unknown>).__getCanceledCount = () =>
      canceledCount;

    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => [gadis],
        addEventListener() {},
        removeEventListener() {},
        speak(u: FakeUtterance) {
          spoken.push({
            text: u.text,
            voice: u.voice?.name || "",
            rate: u.rate,
          });
        },
        cancel() {
          canceledCount += 1;
        },
        pause() {},
        resume() {},
      },
    });
  });

  await page.route("**/api/v1/tts/synthesize", (route) =>
    route.fulfill({ json: { provider: "browser", audio_url: null } }),
  );

  await page.goto("/");
  await page.getByRole("button", { name: "Masuk ke akun" }).click();
  await page.getByLabel("Username").fill("siswa.tunarungu");
  await page
    .getByLabel("Kata sandi", { exact: true })
    .fill("BelajarDemo!26");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator(".app-head")).toBeVisible();

  // Navigate to SD Kelas 1 -> Pendidikan Pancasila -> Modul 1 (Garuda Pancasila)
  await page.getByRole("button", { name: /Jenjang SD/ }).click();
  await page.getByRole("button", { name: /Kelas 1/ }).click();
  await page
    .getByRole("button", { name: /Pendidikan Pancasila/ })
    .click();
  await page.locator("a.module-card").first().click();

  const session = page.locator(".edu-module-animation");
  await expect(session.locator("canvas")).toBeVisible({ timeout: 15000 });

  // First read question 1 to record the exact quiz voice
  await page.getByRole("button", { name: "Bacakan soal 1", exact: true }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          ((window as unknown as { __videoVoiceLog: Array<{ voice: string }> })
            .__videoVoiceLog || []).length,
      ),
    )
    .toBeGreaterThan(0);
  const quizVoice = await page.evaluate(
    () =>
      (window as unknown as { __videoVoiceLog: Array<{ voice: string }> })
        .__videoVoiceLog[0].voice,
  );

  // Now generate creative Garuda Pancasila video and play it
  await session.getByRole("button", { name: "Generate Video" }).click();
  const video = session.locator("video.edu-cinema-video");
  await expect(video).toBeVisible({ timeout: 45000 });
  await expect(session.getByText(/Video Kreatif HD · Suara Soal/)).toBeVisible();

  await session.getByRole("button", { name: "Putar video" }).click();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          ((window as unknown as { __videoVoiceLog: Array<{ voice: string }> })
            .__videoVoiceLog || []).length,
      ),
    )
    .toBeGreaterThan(1);

  const videoVoice = await page.evaluate(() => {
    const arr = (
      window as unknown as { __videoVoiceLog: Array<{ voice: string }> }
    ).__videoVoiceLog;
    return arr[arr.length - 1].voice;
  });
  expect(videoVoice).toBe(quizVoice);
  expect(videoVoice).toContain("Gadis");

  // Pausing video must cancel speechSynthesis immediately
  const cancelsBefore = await page.evaluate(() =>
    (window as unknown as { __getCanceledCount: () => number }).__getCanceledCount(),
  );
  await session.getByRole("button", { name: "Jeda" }).click();
  const cancelsAfter = await page.evaluate(() =>
    (window as unknown as { __getCanceledCount: () => number }).__getCanceledCount(),
  );
  expect(cancelsAfter).toBeGreaterThan(cancelsBefore);
});

test("Sampul animasi memilih kelas yang sesuai dan tetap dapat dipakai tanpa MP4", async ({
  page,
}) => {
  await page.route("**/films/times.json", (route) =>
    route.fulfill({ json: {} }),
  );
  await page.goto("/");
  const shelf = page.getByRole("group", { name: "Pilihan animasi" });
  await expect(shelf.getByRole("button")).toHaveCount(9);
  await shelf.getByRole("button", { name: /Kelas 3 SD/ }).click();
  const session = page.getByRole("region", { name: "Daur hidup kupu-kupu" });
  await expect(
    session.getByRole("heading", { name: "Telur di daun" }),
  ).toBeVisible();
  await expect(
    session.getByRole("button", { name: "Putar sesi" }),
  ).toBeVisible();
  await session.getByRole("button", { name: "Langkah berikutnya" }).click();
  await expect(
    session.getByRole("heading", { name: "Larva tumbuh" }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Pilih kelas", exact: true })
    .selectOption("geser");
  await expect(
    shelf.getByRole("button", { name: /Kelas 9 SMP/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("heading", { name: "Tentukan titik awal" }),
  ).toBeVisible();
});

test("Narasi membacakan operasi dan satuan tanpa mengubah teks pada video", () => {
  expect(spokenCaption("Keliling = 2 π r, Luas = π r².")).toBe(
    "Keliling sama dengan 2 kali pi kali er, Luas sama dengan pi kali er kuadrat.",
  );
  expect(spokenCaption("5 x 5 = 25 cm²")).toBe(
    "5 kali 5 sama dengan 25 sentimeter kuadrat",
  );
  expect(spokenCaption("1/3 + 2/3 = 3/3")).toBe(
    "1 per 3 ditambah 2 per 3 sama dengan 3 per 3",
  );
  expect(spokenCaption("12 > 8")).toBe("12 lebih besar dari 8");
  expect(spokenCaption("Tari daerah dan tari kreasi.")).toBe(
    "Tari daerah dan tari kreasi.",
  );
});

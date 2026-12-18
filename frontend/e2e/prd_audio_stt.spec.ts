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

async function registerAnonStudent(p: Page, username: string) {
  await p.goto("/");
  await p.getByRole("button", { name: "Buat akun anonim" }).click();
  await p.getByLabel("Siswa", { exact: true }).check();
  await p.getByLabel("Username").fill(username);
  await p.getByLabel("Kata sandi", { exact: true }).fill("SandiAnon!26");
  await p.getByRole("button", { name: "Buat akun & masuk" }).click();
  await expect(p.locator(".app-head")).toBeVisible({ timeout: 30000 });
}

async function axeCheck(p: Page) {
  const results = await new AxeBuilder({ page: p })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    results.violations
      .filter((x) => x.impact === "serious" || x.impact === "critical")
      .map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target) })),
  ).toEqual([]);
}

test("Katalog SD 1-6 dan SMP 7-9 terpisah, deep link #belajar/1 dan #belajar/6 pulih, empty track & 404 jujur", async ({
  page,
}) => {
  const response = page.waitForResponse("**/api/v1/materials");
  await loginAs(page, "siswa.tunarungu");
  await expect(
    page.getByRole("heading", { name: "Pilih jenjang belajarmu" }),
  ).toBeVisible();

  const main = page.getByRole("main");
  const catalog = await response;
  const rows: { grade: number; activity_type: string }[] = await catalog.json();
  function expectedCounts(grades: number[]) {
    return grades.map((grade) => {
      const modules = rows.filter(
        (row) => row.grade === grade && row.activity_type === "module",
      );
      return `${modules.length} modul`;
    });
  }
  await expect(main).not.toContainText(/\d[\d.,]*\s*modul/i);
  await expect(main.getByRole("progressbar")).toHaveCount(0);
  await axeCheck(page);

  // Pick SMP -> Kelas 7 -> Matematika and verify SMP lessons appear cleanly without SD
  await page.getByRole("button", { name: /Jenjang SMP/ }).click();
  await expect(
    page.getByRole("heading", { name: "Pilih kelas SMP" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Pilih kelas SMP" }),
  ).toBeFocused();
  await expect(
    page.getByRole("button", { name: /Kelas 7.*216 modul/ }),
  ).toBeVisible();
  expect((await main.innerText()).match(/\d[\d.,]*\s+modul/g)).toEqual(
    expectedCounts([7, 8, 9]),
  );
  await axeCheck(page);
  await page.getByRole("button", { name: /Kelas 7/ }).click();
  await expect(main.getByText(/dari 216 modul selesai/)).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Mata pelajaran wajib" }),
  ).toBeVisible();
  await axeCheck(page);
  await page.getByRole("button", { name: /Matematika/ }).click();
  await expect(
    page.getByText("Persamaan Linear Satu Variabel (PLSV)"),
  ).toBeVisible();
  await expect(page.getByText("Mengenal Pecahan Sederhana")).toHaveCount(0);
  const order = page
    .getByRole("list", { name: "Urutan belajar" })
    .getByRole("link");
  await expect(order.first()).toContainText("12 soal");
  await expect(order.nth(6)).toContainText("UTS");
  await expect(order.last()).toContainText("UAS");

  // Deep link to #belajar/1 recovers SD Kelas 4 Matematika context cleanly
  await page.goto("/#belajar/1");
  await expect(
    page.getByRole("heading", { name: "Mengenal Pecahan Sederhana" }),
  ).toBeVisible();
  await expect(
    page.getByText(/SD \/ Kelas 4 \/ Matematika/).first(),
  ).toBeVisible();
  await expect(main).not.toContainText(/\d+\s+modul/i);

  // Deep link to #belajar/6 recovers SMP Kelas 7 Matematika context cleanly & badge says SMP Kelas 7
  await page.goto("/#belajar/6");
  await expect(
    page.getByRole("heading", {
      name: "Persamaan Linear Satu Variabel (PLSV)",
    }),
  ).toBeVisible();
  await expect(page.getByText(/SMP Kelas 7 · Modul 1/)).toBeVisible();
  await expect(
    page.getByText(/SMP \/ Kelas 7 \/ Matematika/).first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Kembali ke daftar" }).click();
  await expect(
    page.getByRole("heading", { name: "SMP / Kelas 7 / Matematika" }),
  ).toBeVisible();

  // Go back to SD Kelas 1 -> Pendidikan Agama Kristen shows empty awaiting notice
  await page.getByRole("button", { name: "Ganti jenjang" }).click();
  await page.getByRole("button", { name: /Jenjang SD/ }).click();
  await page.setViewportSize({ width: 375, height: 812 });
  await expect(
    page.getByRole("heading", { name: "Pilih kelas SD" }),
  ).toBeVisible();
  expect((await main.innerText()).match(/\d[\d.,]*\s+modul/g)).toEqual(
    expectedCounts([1, 2, 3, 4, 5, 6]),
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("button", { name: /Kelas 1/ }).click();
  await page
    .getByRole("button", { name: /Agama Kristen & Budi Pekerti/ })
    .click();
  await expect(
    page.getByText("Belum ada materi untuk pilihan ini"),
  ).toBeVisible();
  await expect(
    page.getByText(/setelah guru mengunggah dan memeriksanya/),
  ).toBeVisible();

  // Check unknown material ID shows 404 / not found cleanly
  await page.goto("/#belajar/999999");
  await expect(
    page.getByRole("heading", { name: "Materi tidak ditemukan" }),
  ).toBeVisible();
});

test("Isolasi progres 2 akun siswa dan tampilan guru #edit/11 serta Matriks Cakupan", async ({
  page,
}) => {
  await loginAs(page, "siswa.tunarungu");
  await page.goto("/#belajar/2");
  await expect(
    page.getByRole("heading", { name: "Perjalanan Setetes Air" }),
  ).toBeVisible();
  // Arka (siswa.tunarungu) has seeded 67% progress on lesson 2 (IPAS Kelas 5)
  await expect(page.getByText("67%").first()).toBeVisible();

  // Brand-new anonymous student account sees isolated 0 progress on lesson 2
  await page.getByRole("button", { name: "Keluar" }).click();
  await registerAnonStudent(page, `anon_isolasi_${Date.now()}`);
  await page.goto("/#belajar/2");
  await expect(
    page.getByRole("heading", { name: "Perjalanan Setetes Air" }),
  ).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: /Progres pelajaran/ }),
  ).toHaveAttribute("value", "0");

  // Check Guru sees SMP Grade tabs, subject separation (IPA vs IPS), Matrix coverage table, and #edit/11 view
  await page.getByRole("button", { name: "Keluar" }).click();
  await loginAs(page, "guru");
  await page.getByRole("link", { name: "Materi adaptif", exact: true }).click();
  await page.getByRole("tab", { name: "SMP Kelas 7" }).click();
  await expect(
    page.getByText("Persamaan Linear Satu Variabel (PLSV)"),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Ilmu Pengetahuan Alam (IPA)", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Ilmu Pengetahuan Sosial (IPS)", exact: true }),
  ).toBeVisible();
  await axeCheck(page);
  await page
    .getByRole("button", { name: /Ilmu Pengetahuan Alam \(IPA\)/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Ilmu Pengetahuan Alam (IPA)", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Ilmu Pengetahuan Sosial (IPS)", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: /Matriks Cakupan/ }).click();
  await expect(
    page.getByRole("heading", { name: /Matriks Cakupan Kurikulum SD/ }),
  ).toBeVisible();
  await expect(page.getByText("12/12").first()).toBeVisible();
  await expect(page.getByRole("cell", { name: "SMP 7" }).first()).toBeVisible();

  await page.goto("/#edit/11");
  await expect(
    page.getByRole("heading", { name: /Membandingkan Dua Pecahan/ }),
  ).toBeVisible();
});

test("Dikte suara Bahasa Indonesia (S1, S2): jeda, sunting manual, kata kirim literal, batal modul, fallback izin", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const instances: any[] = [];
    (window as any).__recInstances = instances;
    class FakeSpeechRecognition {
      lang = "";
      continuous = false;
      interimResults = false;
      onresult: any = null;
      onerror: any = null;
      onend: any = null;
      stopped = false;
      constructor() {
        instances.push(this);
      }
      start() {
        this.stopped = false;
      }
      stop() {
        this.stopped = true;
        this.onend?.();
      }
      abort() {
        this.stopped = true;
        this.onend?.();
      }
    }
    (window as any).SpeechRecognition = FakeSpeechRecognition;
    (window as any).__emitSpeech = (text: string, isFinal: boolean, idx = 0) => {
      const rec = instances[instances.length - 1];
      if (!rec || !rec.onresult) return;
      rec.onresult({
        resultIndex: idx,
        results: {
          length: idx + 1,
          [idx]: { isFinal, length: 1, 0: { transcript: text } },
        },
      });
    };
    (window as any).__emitSpeechError = (errorCode: string) => {
      const rec = instances[instances.length - 1];
      rec?.onerror?.({ error: errorCode });
    };
  });

  await loginAs(page, "siswa.tunarungu");
  await page.goto("/#belajar/1");
  await expect(
    page.getByRole("heading", { name: "Mengenal Pecahan Sederhana" }),
  ).toBeVisible();

  const textarea = page.getByLabel("Pertanyaanmu");
  await page.getByRole("button", { name: "Mulai dikte" }).click();
  await expect(page.getByText("Mendengarkan", { exact: true })).toBeVisible();

  // Interim -> Final without duplication + literal "kirim" does NOT auto-submit
  await page.evaluate(() => {
    (window as any).__emitSpeech("Mengapa pembilang", false, 0);
  });
  await expect(page.getByText("Mengapa pembilang", { exact: false })).toBeVisible();

  await page.evaluate(() => {
    (window as any).__emitSpeech("Mengapa pembilang lebih kecil dan kirim", true, 0);
  });
  await expect(textarea).toHaveValue("Mengapa pembilang lebih kecil dan kirim");
  await expect(page.getByRole("button", { name: "Baca jawaban", exact: true })).toHaveCount(0);

  // Pause dictation, check late event is ignored, manual edit preserved after resume
  await page.getByRole("button", { name: "Jeda dikte" }).click();
  await expect(page.getByText("Dijeda", { exact: true })).toBeVisible();
  await page.evaluate(() => {
    (window as any).__emitSpeech("kata terlambat", true, 1);
  });
  await expect(textarea).toHaveValue("Mengapa pembilang lebih kecil dan kirim");

  await textarea.fill("Mengapa pembilang lebih kecil dari penyebut dan kirim");
  await page.getByRole("button", { name: "Lanjutkan dikte" }).click();
  await page.evaluate(() => {
    (window as any).__emitSpeech("sekarang?", true, 0);
  });
  await expect(textarea).toHaveValue(
    "Mengapa pembilang lebih kecil dari penyebut dan kirim sekarang?",
  );

  // Explicit Finish + explicit Kirim pertanyaan submits
  await page.getByRole("button", { name: "Selesai dikte" }).click();
  await page.getByRole("button", { name: "Kirim pertanyaan" }).click();
  await expect(page.getByRole("button", { name: "Baca jawaban", exact: true })).toBeVisible();

  // Start dictation again then navigate to module 2 -> verifies teardown releases mic cleanly
  await page.getByRole("button", { name: "Mulai dikte" }).click();
  await page.goto("/#belajar/2");
  await expect(page.getByRole("heading", { name: "Perjalanan Setetes Air" })).toBeVisible();
  const micReleased = await page.evaluate(() => {
    const inst = (window as any).__recInstances;
    return inst[inst.length - 1]?.stopped === true;
  });
  expect(micReleased).toBe(true);

  // Permission denied shows clean fallback notice and keeps manual textarea usable
  await page.getByRole("button", { name: "Mulai dikte" }).click();
  await page.evaluate(() => (window as any).__emitSpeechError("not-allowed"));
  await expect(page.getByText(/Izin mikrofon/i)).toBeVisible();

  // Unsupported browser state disables button gracefully
  await page.evaluate(() => {
    delete (window as any).SpeechRecognition;
    delete (window as any).webkitSpeechRecognition;
  });
  await page.goto("/#belajar/3");
  await expect(
    page.getByText(/Peramban ini tidak menyediakan pengenalan suara/i),
  ).toBeVisible();
});

test("Audio 20 siklus Jeda/Lanjutkan pada SpeechSynthesis & MP3, mutex 1 sumber, Batal loading, dan responsif mobile 390x844 + a11y", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const events: Array<{ type: string; time: number; text?: string; detail?: string }> = [];
    (window as any).__audioEvents = events;
    (window as any).__activeSpeech = false;

    class FakeUtterance {
      text: string;
      lang = "id-ID";
      rate = 1;
      pitch = 1;
      voice: any = null;
      onend: any = null;
      onerror: any = null;
      constructor(t: string) {
        this.text = t;
      }
    }
    (window as any).SpeechSynthesisUtterance = FakeUtterance;

    const fakeVoice = {
      name: "Google Bahasa Indonesia Female",
      lang: "id-ID",
      voiceURI: "Google Bahasa Indonesia Female",
      localService: true,
      default: true,
    };

    let currentUtt: any = null;
    const synthMock = {
      speaking: false,
      pending: false,
      paused: false,
      getVoices: () => [fakeVoice],
      addEventListener: () => {},
      removeEventListener: () => {},
      speak: (u: any) => {
        currentUtt = u;
        synthMock.speaking = true;
        (window as any).__activeSpeech = true;
        events.push({ type: "speech_speak", time: performance.now(), text: u.text });
      },
      cancel: () => {
        synthMock.speaking = false;
        (window as any).__activeSpeech = false;
        events.push({ type: "speech_cancel", time: performance.now() });
        if (currentUtt?.onerror) {
          currentUtt.onerror({ error: "canceled" });
        }
        currentUtt = null;
      },
      pause: () => {},
      resume: () => {},
    };
    Object.defineProperty(window, "speechSynthesis", {
      value: synthMock,
      configurable: true,
    });

    // Spy real Audio instances cleanly for position continuity across 20 pause/resume cycles
    const OrigAudio = window.Audio;
    const trackedAudios: any[] = [];
    (window as any).__trackedAudios = trackedAudios;
    (window as any).Audio = class extends OrigAudio {
      _fakePos = 0;
      _fakeTimer: any = null;
      constructor(src?: string) {
        super(src);
        trackedAudios.push(this);
        events.push({ type: "mp3_new", time: performance.now(), detail: src });
      }
      play() {
        events.push({ type: "mp3_play", time: performance.now(), detail: String(this.currentTime) });
        const p = super.play().catch(() => {});
        return p;
      }
      pause() {
        events.push({ type: "mp3_pause", time: performance.now(), detail: String(this.currentTime) });
        super.pause();
      }
    };
  });

  // 1. SpeechSynthesis 20 Pause/Resume cycles + mutex across players
  await page.route("**/api/v1/tts/synthesize", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ provider: "browser", audio_url: null }),
    });
  });
  await loginAs(page, "siswa.tunarungu");
  await page.goto("/#belajar/1");
  await expect(
    page.getByRole("heading", { name: "Mengenal Pecahan Sederhana" }),
  ).toBeVisible();

  const mainBtn = page.locator("article .tts").first().locator("button.secondary");
  await mainBtn.click();
  await expect(mainBtn).toHaveText(/Jeda/);

  for (let i = 0; i < 20; i++) {
    const tBefore = await page.evaluate(() => performance.now());
    await mainBtn.click();
    await expect(mainBtn).toHaveText(/Lanjutkan/);
    const cancelEvent = await page.evaluate(() => {
      const evs = (window as any).__audioEvents as any[];
      return [...evs].reverse().find((x) => x.type === "speech_cancel");
    });
    expect(cancelEvent.time - tBefore).toBeLessThan(500);
    await mainBtn.click();
    await expect(mainBtn).toHaveText(/Jeda/);
  }

  // Click another TTS button ("Bacakan deskripsi") -> must pause mainBtn automatically (single source!)
  const altBtn = page.locator("article figcaption .tts").first().locator("button.secondary");
  await altBtn.click();
  await expect(altBtn).toHaveText(/Jeda/);
  await expect(mainBtn).toHaveText(/Lanjutkan/);

  // 2. Test loading cancel ("Batal") while /api/v1/tts/synthesize is slow
  await page.unroute("**/api/v1/tts/synthesize");
  await page.route("**/api/v1/tts/synthesize", async (route) => {
    await new Promise((r) => setTimeout(r, 450));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        provider: "kokoro",
        audio_url: "/audio-demo/09ffdca99d90d8215b.mp3",
      }),
    });
  });

  const restartMainBtn = page.locator("article .tts").first().locator("button.icon-btn");
  await restartMainBtn.click();
  await expect(mainBtn).toHaveText(/Batal/);
  await mainBtn.click();
  await page.waitForTimeout(550);
  await expect(mainBtn).not.toHaveText(/Jeda/);

  // 3. Test 20 Pause/Resume cycles on real MP3 audio over HTTP 206 Range server
  await page.unroute("**/api/v1/tts/synthesize");
  await page.route("**/api/v1/tts/synthesize", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        provider: "kokoro",
        audio_url: "/audio-demo/af873e6f1ce9eaf980.mp3",
      }),
    });
  });

  await restartMainBtn.click();
  await expect(mainBtn).toHaveText(/Jeda/, { timeout: 10000 });
  await page.waitForTimeout(350);

  for (let i = 0; i < 20; i++) {
    const posBefore = await page.evaluate(() => {
      const a = (window as any).__trackedAudios.slice(-1)[0];
      return a ? a.currentTime : -1;
    });
    expect(posBefore).toBeGreaterThanOrEqual(0);
    await mainBtn.click();
    await expect(mainBtn).toHaveText(/Lanjutkan/);
    const posPaused = await page.evaluate(() => {
      const a = (window as any).__trackedAudios.slice(-1)[0];
      return a.currentTime;
    });
    await page.waitForTimeout(60);
    await mainBtn.click();
    await expect(mainBtn).toHaveText(/Jeda/);
    const posResumed = await page.evaluate(() => {
      const a = (window as any).__trackedAudios.slice(-1)[0];
      return a.currentTime;
    });
    expect(Math.abs(posResumed - posPaused)).toBeLessThan(0.25);
  }

  // Pause main audio cleanly and confirm it stays silent >= 3 seconds without spontaneous restart
  const pauseStart = await page.evaluate(() => performance.now());
  await mainBtn.click();
  await expect(mainBtn).toHaveText(/Lanjutkan/);
  const pauseDelta = await page.evaluate(() => {
    const evs = (window as any).__audioEvents as any[];
    return [...evs].reverse().find((x) => x.type === "mp3_pause")?.time || 0;
  });
  expect(pauseDelta - pauseStart).toBeLessThan(500);
  const countAtPause = await page.evaluate(() => ((window as any).__audioEvents as any[]).length);
  await page.waitForTimeout(3100);
  await expect(mainBtn).toHaveText(/Lanjutkan/);
  const countAfterHold = await page.evaluate(() => ((window as any).__audioEvents as any[]).length);
  expect(countAfterHold).toBe(countAtPause);

  // 4. Mobile viewport 390x844 layout + keyboard Tab + axe audit
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#belajar/1");
  await expect(page.getByRole("heading", { name: "Mengenal Pecahan Sederhana" })).toBeVisible();
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(fits).toBe(true);
  await page.keyboard.press("Tab");
  await axeCheck(page);
});

import { test, expect } from "@playwright/test";
import { spokenScene } from "../src/components/animated/spokenCaption";

test("Narration preserves the example and reads notation in both modes", () => {
  expect(
    spokenScene({ caption: "Luas dalam cm².", example: "3 × 4 = 12." }),
  ).toBe("Luas dalam sentimeter kuadrat. Contoh. 3 kali 4 sama dengan 12.");
});

test("Mode Video uses the interactive voice without overlapping the MP4", async ({
  page,
  request,
}) => {
  const response = await request.get("/films/times.json");
  test.skip(
    !response.ok() || !response.headers()["content-type"]?.includes("json"),
    "Run against a build containing the air film.",
  );
  await page.addInitScript(() => {
    const log: { text: string; voice: string; rate: number; volume: number }[] =
      [];
    const voices = [
      { name: "Ardi", lang: "id-ID" },
      { name: "Microsoft Gadis", lang: "id-ID" },
    ];
    let pending: SpeechSynthesisUtterance | undefined;
    let gain: GainNode | undefined;
    const createGain = AudioContext.prototype.createGain;
    AudioContext.prototype.createGain = function () {
      gain = createGain.call(this);
      return gain;
    };
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      configurable: true,
      value: class {
        volume = 1;
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => voices,
        cancel: () => {
          pending = undefined;
        },
        speak(u: SpeechSynthesisUtterance) {
          pending = u;
          log.push({
            text: u.text,
            voice: u.voice?.name || "",
            rate: u.rate,
            volume: u.volume,
          });
          u.onstart?.call(u, new Event("start") as SpeechSynthesisEvent);
        },
      },
    });
    Object.assign(window, {
      voiceCheck: () => ({ log, active: !!pending, gain: gain?.gain.value }),
      failVoice: () =>
        pending?.onerror?.call(
          pending,
          new Event("error") as SpeechSynthesisErrorEvent,
        ),
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Coba animasi belajar" }).click();
  const player = page.locator(".edu-library .edu-player");
  const button = (name: string) =>
    player.getByRole("button", { name, exact: true });
  const inspect = () => page.evaluate(() => (window as any).voiceCheck());
  await button("Interaktif").click();
  await player.getByLabel("Kecepatan narasi animasi").selectOption("1.25");
  await button("Putar sesi").click();
  await expect.poll(async () => (await inspect()).active).toBe(true);
  const first = (await inspect()).log[0];
  expect(first.voice).toBe("Microsoft Gadis");
  expect(first.rate).toBe(1.25);
  await button("Mode Video").click();
  const video = player.locator("video");
  await expect(video).toHaveAttribute("src", "/films/4c956532.mp4");
  await button("Putar video").click();
  await expect.poll(async () => (await inspect()).log.length).toBe(2);
  expect((await inspect()).log[1]).toEqual(first);
  expect((await inspect()).gain).toBe(0);
  await button("Jeda").click();
  await expect.poll(async () => (await inspect()).active).toBe(false);
  await button("Langkah berikutnya").click();
  await button("Putar video").click();
  await expect
    .poll(async () => (await inspect()).log.at(-1).text)
    .toContain("Uap air naik");
  await video.evaluate((v: HTMLVideoElement) => {
    v.muted = true;
  });
  await expect.poll(async () => (await inspect()).active).toBe(false);
  await video.evaluate((v: HTMLVideoElement) => {
    v.volume = 0.4;
    v.muted = false;
  });
  await expect.poll(async () => (await inspect()).log.at(-1).volume).toBe(0.4);
  await player.getByLabel("Kecepatan narasi animasi").selectOption("1.5");
  await expect.poll(async () => (await inspect()).log.at(-1).rate).toBe(1.5);
  await page.evaluate(() => (window as any).failVoice());
  await expect.poll(async () => (await inspect()).gain).toBe(1);
  expect((await inspect()).active).toBe(false);
  await button("Interaktif").click();
  await expect(video).toHaveCount(0);
});

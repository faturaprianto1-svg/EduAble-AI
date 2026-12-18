import { test, expect } from "@playwright/test";
import { spokenScene } from "../src/components/animated/spokenCaption";

test("Narration preserves the example and reads notation in both modes", () => {
  expect(
    spokenScene({ caption: "Luas dalam cm².", example: "3 × 4 = 12." }),
  ).toBe("Luas dalam sentimeter kuadrat. Contoh. 3 kali 4 sama dengan 12.");
});

test("Interaktif, Mode Video and the downloaded MP4 share one recording", async ({
  page,
  request,
}) => {
  const response = await request.get("/films/times.json");
  test.skip(
    !response.ok() || !response.headers()["content-type"]?.includes("json"),
    "Run against a build containing the air film.",
  );
  const times = (await response.json())["4c956532"];
  const mp4 = "/films/4c956532.mp4";
  await page.addInitScript(() => {
    const spoken: string[] = [];
    Object.defineProperty(window, "speechSynthesis", {
      configurable: true,
      value: {
        getVoices: () => [{ name: "Microsoft Gadis", lang: "id-ID" }],
        cancel() {},
        speak(u: SpeechSynthesisUtterance) {
          spoken.push(u.text);
        },
      },
    });
    Object.assign(window, { spoken });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Coba animasi belajar" }).click();
  const player = page.locator(".edu-library .edu-player");
  const button = (name: string) =>
    player.getByRole("button", { name, exact: true });
  const audio = player.locator("audio");
  await button("Interaktif").click();
  await player.getByLabel("Kecepatan narasi animasi").selectOption("1.25");
  await button("Putar sesi").click();
  await expect(audio).toHaveAttribute("src", mp4);
  await expect(audio).toHaveJSProperty("playbackRate", 1.25);
  const now = () => audio.evaluate((a: HTMLAudioElement) => a.currentTime);
  await expect.poll(now).toBeGreaterThan(0.25);
  await button("Jeda").click();
  const paused = await now();
  await expect(audio).toHaveJSProperty("paused", true);
  await button("Lanjutkan").click();
  await expect.poll(now).toBeGreaterThan(paused);
  await button("Langkah berikutnya").click();
  await expect.poll(now).toBeGreaterThanOrEqual(times[1]);
  await audio.evaluate((a: HTMLAudioElement, t) => {
    a.currentTime = t;
  }, times[2] - 0.1);
  await expect(player.locator('[aria-current="step"]')).toHaveAttribute(
    "aria-label",
    /^Langkah 3/,
  );
  await button("Mode Video").click();
  await expect(audio).toHaveJSProperty("paused", true);
  const video = player.locator("video");
  await expect(video).toHaveAttribute("src", mp4);
  const download = player.locator("a[download]");
  await expect(download).toHaveAttribute("href", mp4);
  await expect(download).toHaveAttribute("download", /[.]mp4$/);
  await button("Putar video").click();
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0.25);
  await expect(video).toHaveJSProperty("muted", false);
  await expect(video).toHaveJSProperty("playbackRate", 1.25);
  await button("Jeda").click();
  await expect(video).toHaveJSProperty("paused", true);
  expect(await page.evaluate(() => (window as any).spoken)).toEqual([]);
});

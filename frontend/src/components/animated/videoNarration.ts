import {
  createFemaleUtterance,
  loadSpeechVoices,
  pickFemaleIndonesianVoice,
} from "../../services/speechVoice";
import { spokenScene } from "./spokenCaption";
import type { VideoChapter } from "./videoGenerator";

// The MP4 retains an offline narration track. Route it through a gain node
// so the video controls still mean "mute all voices" and "set the volume".
export function attachVideoNarration(
  video: HTMLVideoElement,
  chapters: VideoChapter[],
) {
  let mix: { context: AudioContext; gain: GainNode } | undefined;
  let current: SpeechSynthesisUtterance | undefined;
  let chapter = -1;
  let offset = 0;
  let completed = false;
  let holding = false;
  let buffering = false;
  let failed = false;
  let holdTimer: number | undefined;
  let watchdog: number | undefined;
  const controller = new AbortController();
  const { signal } = controller;
  // Some browsers enumerate voices only after the first request.
  void loadSpeechVoices().catch(() => []);

  function prepare() {
    if (failed) return null;
    const voice = pickFemaleIndonesianVoice();
    if (!voice || !window.SpeechSynthesisUtterance) {
      if (mix) mix.gain.gain.value = 1;
      return null;
    }
    if (!mix) {
      let context: AudioContext | undefined;
      try {
        context = new AudioContext();
        const gain = context.createGain();
        gain.connect(context.destination);
        context.createMediaElementSource(video).connect(gain);
        mix = { context, gain };
      } catch {
        // If routing is unsupported, leave the embedded track alone.
        void context?.close().catch(() => {});
        failed = true;
        return null;
      }
    }
    mix.gain.gain.value = 0;
    if (mix.context.state === "suspended")
      void mix.context.resume().catch(fallback);
    return voice;
  }

  function cancel() {
    clearTimeout(holdTimer);
    clearTimeout(watchdog);
    if (current) {
      current.onend =
        current.onstart =
        current.onerror =
        current.onboundary =
          null;
      current = undefined;
      window.speechSynthesis.cancel();
    }
  }

  function releaseHold() {
    if (!holding) return;
    holding = false;
    if (!signal.aborted)
      void video.play().catch(() => video.dispatchEvent(new Event("pause")));
  }

  function fallback() {
    cancel();
    failed = true;
    if (mix) mix.gain.gain.value = 1;
    releaseHold();
  }

  function speak() {
    if (
      signal.aborted ||
      video.paused ||
      video.seeking ||
      buffering ||
      failed ||
      video.muted ||
      !video.volume
    )
      return;
    const part = chapters.find(
      (c) => video.currentTime >= c.startSec && video.currentTime < c.endSec,
    );
    if (!part) return;
    if (chapter === part.index && (current || completed)) return;
    const voice = prepare();
    if (!voice) return;
    const text = spokenScene(part);
    if (chapter !== part.index) {
      cancel();
      chapter = part.index;
      completed = false;
      const fraction =
        (video.currentTime - part.startSec) / (part.endSec - part.startSec);
      offset =
        fraction < 0.08
          ? 0
          : text.lastIndexOf(" ", Math.floor(text.length * fraction)) + 1;
    }
    const start = offset;
    const utterance = createFemaleUtterance(
      text.slice(start),
      video.playbackRate,
      voice,
    );
    current = utterance;
    utterance.volume = video.volume;
    utterance.onboundary = (event) => {
      if (event.name === "word" && current === utterance)
        offset = start + event.charIndex;
    };
    utterance.onend = () => {
      if (current !== utterance) return;
      clearTimeout(holdTimer);
      clearTimeout(watchdog);
      current = undefined;
      completed = true;
      releaseHold();
    };
    utterance.onerror = () => {
      if (current === utterance) fallback();
    };
    // Slow device voices can outlast the scene. Hold its final frame until
    // the utterance ends, without starting a second narration on resume.
    const remaining = (part.endSec - video.currentTime) / video.playbackRate;
    holdTimer = window.setTimeout(
      () => {
        if (
          current === utterance &&
          !video.paused &&
          !video.seeking &&
          video.currentTime < part.endSec
        ) {
          holding = true;
          video.pause();
        }
      },
      Math.max(0, remaining * 1000 - 140),
    );
    const watchEnd = () => {
      if (current !== utterance) return;
      clearTimeout(watchdog);
      watchdog = window.setTimeout(
        fallback,
        Math.max(12000, remaining * 2000 + 5000),
      );
    };
    utterance.onstart = watchEnd;
    watchdog = window.setTimeout(() => {
      if (window.speechSynthesis.speaking) watchEnd();
      else fallback();
    }, 4000);
    try {
      window.speechSynthesis.speak(utterance);
    } catch {
      fallback();
    }
  }

  function stop() {
    holding = false;
    cancel();
  }
  function restart() {
    const wasHolding = holding;
    stop();
    if (wasHolding && video.paused) {
      void video.play().catch(() => video.dispatchEvent(new Event("pause")));
    } else speak();
  }
  video.addEventListener(
    "play",
    () => {
      if (holding) {
        stop();
        completed = true;
      }
      prepare();
    },
    { signal },
  );
  video.addEventListener(
    "playing",
    () => {
      buffering = false;
      speak();
    },
    { signal },
  );
  video.addEventListener("timeupdate", speak, { signal });
  video.addEventListener(
    "waiting",
    () => {
      buffering = true;
      cancel();
    },
    { signal },
  );
  video.addEventListener(
    "pause",
    () => {
      if (!holding && video.paused) cancel();
    },
    { signal },
  );
  video.addEventListener(
    "seeking",
    () => {
      cancel();
      chapter = -1;
      completed = false;
    },
    { signal },
  );
  video.addEventListener(
    "seeked",
    () => {
      buffering = false;
      releaseHold();
      speak();
    },
    { signal },
  );
  video.addEventListener("ratechange", restart, { signal });
  video.addEventListener(
    "volumechange",
    () => {
      if (!video.volume || video.muted) {
        cancel();
        chapter = -1;
        releaseHold();
      } else restart();
    },
    { signal },
  );
  video.addEventListener("ended", stop, { signal });

  return {
    isHolding: () => holding,
    stop,
    dispose() {
      controller.abort();
      stop();
      if (mix) void mix.context.close().catch(() => {});
    },
  };
}

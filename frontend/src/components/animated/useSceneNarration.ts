import { spokenScene } from "./spokenCaption";
import { localVoiceUrl } from "../../services/offlineNarration";
import { useEffect, useId, useRef, useState } from "react";
import {
  claimAudioFocus,
  releaseAudioFocus,
} from "../../services/audioController";
import {
  exampleRecording,
  releaseNarrationSource,
  resolveQuestionNarration,
  type NarrationSource,
} from "../../services/questionNarration";
import { createFemaleUtterance } from "../../services/speechVoice";
import type { GeneratedLessonVideo, VideoChapter } from "./videoGenerator";
import type { Frame } from "./lessons";

type Status = "ready" | "loading" | "playing" | "paused" | "done" | "error";

export function useSceneNarration(
  frames: Frame[],
  initialRate: number,
  materialId?: number,
  film?: GeneratedLessonVideo | null,
) {
  const owner = useId();
  const audio = useRef<HTMLAudioElement>(null);
  const [index, setIndex] = useState(0);
  const [status, setStatus] = useState<Status>("ready");
  const [speed, setSpeed] = useState(initialRate);
  const state = useRef<Status>("ready");
  const rate = useRef(initialRate);
  const generation = useRef(0);
  const current = useRef(0);
  const chapter = useRef<VideoChapter | null>(null);
  const source = useRef<NarrationSource | null>(null);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const startTimer = useRef<number | undefined>(undefined);
  const wordOffset = useRef(0);
  const clock = useRef({ start: 0, base: 0, duration: 1 });
  const position = useRef(1);

  function update(next: Status) {
    state.current = next;
    setStatus(next);
  }
  function progress() {
    if (state.current !== "playing") return position.current;
    const el = audio.current;
    const clip = chapter.current;
    if (el && clip)
      return Math.min(
        1,
        Math.max(
          0,
          (el.currentTime - clip.startSec) / (clip.endSec - clip.startSec),
        ),
      );
    if (source.current?.kind === "audio" && el && el.duration > 0)
      return Math.min(1, el.currentTime / el.duration);
    if (utterance.current) {
      const { start, base, duration } = clock.current;
      return Math.min(0.97, base + (performance.now() - start) / duration);
    }
    return position.current;
  }
  function silence(el: HTMLAudioElement | null) {
    window.clearTimeout(startTimer.current);
    if (el) {
      el.onended = el.onerror = el.ontimeupdate = null;
      el.pause();
    }
    const speech = utterance.current;
    if (speech) {
      speech.onstart = speech.onend = speech.onerror = speech.onboundary = null;
      utterance.current = null;
      window.speechSynthesis?.cancel();
    }
  }
  function pause() {
    position.current = progress();
    generation.current++;
    silence(audio.current);
    releaseAudioFocus(owner);
    update("paused");
  }
  async function play(which: number, resume = false, useFilm = true) {
    const el = audio.current;
    if (!el) return;
    const ticket = ++generation.current;
    const live = () => generation.current === ticket;
    silence(el);
    claimAudioFocus(owner, pause);
    if (!resume) {
      releaseNarrationSource(source.current);
      source.current = null;
      wordOffset.current = 0;
      position.current = 0;
    }
    current.current = which;
    setIndex(which);
    update("loading");
    const frame = frames[which];
    const caption = spokenScene(frame);
    const end = () => {
      if (!live()) return;
      window.clearTimeout(startTimer.current);
      utterance.current = null;
      if (which + 1 < frames.length) void play(which + 1, false, useFilm);
      else {
        position.current = 1;
        releaseAudioFocus(owner);
        update("done");
      }
    };
    const fail = () => {
      if (!live()) return;
      generation.current++;
      silence(el);
      releaseAudioFocus(owner);
      position.current = 1;
      update("error");
    };
    // Play the actual MP4 audio continuously. Changing scenes seeks within
    // the recording, so speech never restarts at an automatic transition.
    if (film && useFilm) {
      const keepPosition =
        resume &&
        chapter.current?.index === which &&
        el.getAttribute("src") === film.videoUrl &&
        !el.ended;
      chapter.current = film.chapters[which];
      if (el.getAttribute("src") !== film.videoUrl || el.error)
        el.src = film.videoUrl;
      if (!keepPosition) el.currentTime = chapter.current.startSec;
      el.playbackRate = rate.current;
      el.ontimeupdate = () => {
        if (!live()) return;
        const next = film.chapters.find((c) => el.currentTime < c.endSec);
        if (next && next.index !== current.current) {
          current.current = next.index;
          chapter.current = next;
          setIndex(next.index);
        }
      };
      el.onended = () => {
        if (!live()) return;
        chapter.current = null;
        position.current = 1;
        releaseAudioFocus(owner);
        update("done");
      };
      const unavailable = () => {
        if (live()) void play(current.current, false, false);
      };
      el.onerror = unavailable;
      void el
        .play()
        .then(() => {
          if (live()) update("playing");
        })
        .catch(unavailable);
      return;
    }
    chapter.current = null;
    const startAudio = (url: string, keepPosition: boolean) => {
      if (!keepPosition || el.getAttribute("src") !== url) el.src = url;
      el.playbackRate = rate.current;
      el.onended = end;
      el.onerror = fail;
      void el
        .play()
        .then(() => {
          if (live()) update("playing");
        })
        .catch(fail);
    };
    const fallback = async () => {
      if (!live()) return;
      silence(el);
      let url: string;
      try {
        url = exampleRecording(caption) || (await localVoiceUrl(caption));
      } catch {
        return fail();
      }
      if (!live()) {
        releaseNarrationSource({ kind: "audio", url });
        return;
      }
      releaseNarrationSource(source.current);
      source.current = { kind: "audio", url };
      position.current = 0;
      startAudio(url, false);
    };
    try {
      if (!source.current) {
        const selected = await resolveQuestionNarration(
          caption,
          rate.current,
          materialId,
          materialId == null || !navigator.onLine,
        );
        if (!live()) {
          releaseNarrationSource(selected);
          return;
        }
        source.current = selected;
      }
      if (source.current.kind === "audio") {
        startAudio(source.current.url, resume);
        return;
      }
      const offset = wordOffset.current;
      const speech = createFemaleUtterance(
        caption.slice(offset),
        rate.current,
        source.current.voice,
      );
      utterance.current = speech;
      const duration = Math.max(
        1000,
        (caption.split(/\s+/).length * 440) / rate.current,
      );
      function startClock(base: number) {
        clock.current = { start: performance.now(), base, duration };
        position.current = base;
      }
      startClock(offset / caption.length);
      speech.onstart = () => {
        if (!live()) return;
        window.clearTimeout(startTimer.current);
        startClock(offset / caption.length);
        update("playing");
      };
      speech.onboundary = (event) => {
        if (!live() || event.name !== "word") return;
        wordOffset.current = Math.min(
          caption.length - 1,
          offset + event.charIndex,
        );
        startClock(Math.max(progress(), wordOffset.current / caption.length));
      };
      speech.onend = end;
      speech.onerror = fallback;
      startTimer.current = window.setTimeout(() => {
        if (
          live() &&
          utterance.current === speech &&
          !window.speechSynthesis.speaking
        )
          fallback();
      }, 4000);
      window.speechSynthesis.speak(speech);
      if (live() && utterance.current === speech) update("playing");
    } catch {
      fallback();
    }
  }
  const playing = status === "loading" || status === "playing";
  function selectStep(which: number) {
    if (playing) {
      void play(which);
      return;
    }
    generation.current++;
    silence(audio.current);
    releaseAudioFocus(owner);
    current.current = which;
    setIndex(which);
    chapter.current = null;
    position.current = 1;
    update("ready");
  }
  function changeSpeed(next: number) {
    rate.current = next;
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
    if (utterance.current) void play(current.current, true);
  }
  useEffect(() => {
    const el = audio.current;
    const visibility = () => {
      if (
        document.hidden &&
        (state.current === "playing" || state.current === "loading")
      )
        pause();
    };
    document.addEventListener("visibilitychange", visibility);
    return () => {
      generation.current++;
      silence(el);
      el?.removeAttribute("src");
      el?.load();
      releaseNarrationSource(source.current);
      source.current = null;
      releaseAudioFocus(owner);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [owner]);

  return {
    audio,
    index,
    status,
    speed,
    playing,
    progress,
    pause,
    play,
    selectStep,
    changeSpeed,
  };
}

type YieldCallback = () => void;

let activeOwner: string | null = null;
let activeYield: YieldCallback | null = null;
const nativePauseListeners = new Set<() => void>();

/**
 * Registers a native <audio> element or custom listener so pauseAllEduableAudio()
 * or competing players can silence every EduAble audio source simultaneously.
 */
export function registerAudioPauseListener(fn: () => void): () => void {
  nativePauseListeners.add(fn);
  return () => {
    nativePauseListeners.delete(fn);
  };
}

/**
 * Claims single-source audio playback focus for the given component instance.
 * Preempts any currently playing or loading EduAble player synchronously.
 */
export function claimAudioFocus(ownerId: string, onYield: YieldCallback) {
  if (activeOwner && activeOwner !== ownerId && activeYield) {
    const previous = activeYield;
    activeOwner = null;
    activeYield = null;
    try {
      previous();
    } catch {
      // Ignore cleanup errors on unmounted owners.
    }
  }
  activeOwner = ownerId;
  activeYield = onYield;
}

export function releaseAudioFocus(ownerId: string) {
  if (activeOwner === ownerId) {
    activeOwner = null;
    activeYield = null;
  }
}

/**
 * Pauses/stops all active EduAble playback immediately (e.g., before starting
 * speech dictation or navigating away from a lesson).
 */
export function pauseAllEduableAudio() {
  if (activeYield) {
    const current = activeYield;
    activeOwner = null;
    activeYield = null;
    try {
      current();
    } catch {
      // Ignore cleanup errors on unmounted owners.
    }
  }
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // Ignore environments without speechSynthesis.
  }
  for (const fn of nativePauseListeners) {
    try {
      fn();
    } catch {
      // Ignore listener errors.
    }
  }
  if (typeof document !== "undefined") {
    document.querySelectorAll("audio").forEach((el) => {
      if (!el.paused) el.pause();
    });
  }
}

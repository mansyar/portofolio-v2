import { useEffect, useRef, useState } from "react";
import "./PixelCompanion.css";

/**
 * Pixel companion robot standing on the hero terminal window.
 *
 * A shared 10s CSS timeline in `PixelCompanion.css` cycles the sprite
 * frames of `/companion-sheet.png` (idle-1 / idle-2 blink at rest,
 * walk-1..walk-4 while shuffling along the terminal's top edge) and the
 * button's horizontal position, with rest pauses between walks. Activation
 * picks a short terminal-robot line contextually — an arrival greeting by
 * local time of day, the generic cycle when activations are spaced out, or
 * an escalation line when they come rapidly — in the speech bubble, which
 * then auto-hides after a few seconds; the CSS walk timeline is unaffected
 * by speech. Sprite and bubble share an inner wrapper so the speaking hop
 * moves them together and the bubble tail gap never changes.
 */
const SPEECH_LINES = [
  "hello, world.",
  "$ whoami",
  "uptime: delighted to meet you",
  "ready when you are.",
  "$ ls feelings",
  "no bugs found. today.",
] as const;

const SPEECH_HIDE_MS = 3200;
const SPEECH_STREAK_WINDOW_MS = 10000;
const SPEECH_ARRIVAL_AFTER_MS = 14400000;

function arrivalGreeting(timestamp: number): string {
  const hour = new Date(timestamp).getHours();
  if (hour < 12) {
    return "morning, human.";
  }
  if (hour < 17) {
    return "afternoon, human.";
  }
  return "evening, human.";
}

export function PixelCompanion() {
  const [speech, setSpeech] = useState<string | null>(null);
  const lineIndexRef = useRef(-1);
  const lastActivationRef = useRef<number | null>(null);
  const streakPositionRef = useRef(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHideTimer = () => {
    if (hideTimerRef.current !== null) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) {
        clearTimeout(hideTimerRef.current);
        hideTimerRef.current = null;
      }
    };
  }, []);

  const handleActivate = () => {
    clearHideTimer();
    const now = Date.now();
    const lastActivation = lastActivationRef.current;
    const elapsed = lastActivation === null ? null : now - lastActivation;

    // Precedence: rapid-streak escalation > arrival greeting > generic cycle.
    // The streak position counts consecutive activations chained <10s apart
    // (the first activation of a streak is position 1); greeting and generic
    // activations start a fresh streak and never advance each other's index.
    let line: string;
    if (elapsed !== null && elapsed < SPEECH_STREAK_WINDOW_MS) {
      streakPositionRef.current += 1;
      line =
        streakPositionRef.current === 2
          ? "boop."
          : streakPositionRef.current === 3
            ? "boop boop."
            : "okay, that's enough boops.";
    } else if (
      lastActivation === null ||
      (elapsed !== null && elapsed >= SPEECH_ARRIVAL_AFTER_MS)
    ) {
      streakPositionRef.current = 1;
      line = arrivalGreeting(now);
    } else {
      streakPositionRef.current = 1;
      lineIndexRef.current = (lineIndexRef.current + 1) % SPEECH_LINES.length;
      line = SPEECH_LINES[lineIndexRef.current];
    }

    lastActivationRef.current = now;
    setSpeech(line);
    hideTimerRef.current = setTimeout(() => {
      setSpeech(null);
      hideTimerRef.current = null;
    }, SPEECH_HIDE_MS);
  };

  return (
    <button
      type="button"
      className="pixel-companion"
      data-state={speech ? "speaking" : "idle"}
      aria-label="Say hello to the terminal robot"
      onClick={handleActivate}
    >
      <span className="pixel-companion__wrapper">
        <span className="pixel-companion__bubble" aria-live="polite">
          {speech ?? ""}
        </span>
        <span className="pixel-companion__sprite" aria-hidden="true" />
      </span>
    </button>
  );
}

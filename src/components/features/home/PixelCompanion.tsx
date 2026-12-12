import { useEffect, useRef, useState } from "react";
import "./PixelCompanion.css";

/**
 * Pixel companion robot standing on the hero terminal window.
 *
 * A shared 10s CSS timeline in `PixelCompanion.css` cycles the sprite
 * frames of `/companion-sheet.png` (idle-1 / idle-2 blink at rest,
 * walk-1..walk-4 while shuffling along the terminal's top edge) and the
 * button's horizontal position, with rest pauses between walks. Activation
 * cycles short terminal-robot lines in the speech bubble and auto-hides
 * after a few seconds; the CSS walk timeline is unaffected by speech.
 * Sprite and bubble share an inner wrapper so the speaking hop moves
 * them together and the bubble tail gap never changes.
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

export function PixelCompanion() {
  const [speech, setSpeech] = useState<string | null>(null);
  const lineIndexRef = useRef(-1);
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
    lineIndexRef.current = (lineIndexRef.current + 1) % SPEECH_LINES.length;
    setSpeech(SPEECH_LINES[lineIndexRef.current]);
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

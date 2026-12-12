import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import "./typing-effect.css";

interface TypingEffectProps {
  text?: string;
  phrases?: string[];
  speed?: number;
  startDelay?: number;
  pauseMs?: number;
  eraseSpeed?: number;
  className?: string;
  cursorChar?: string;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => undefined;
  }
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

// Server snapshot is not-reduced so SSR markup matches the first client
// render; the client snapshot then applies before paint on hydration instead
// of syncing in a post-mount effect.
function getReducedMotionServerSnapshot(): boolean {
  return false;
}

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
}

export function TypingEffect({
  text,
  phrases,
  speed = 50,
  startDelay = 0,
  pauseMs = 2000,
  eraseSpeed = 35,
  className = "",
  cursorChar = "_",
}: TypingEffectProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  const loopPhrases = phrases ?? [];
  // Stabilize the loop by phrases content, not array identity: callers pass
  // inline literals, so a keyed effect would restart the cycle on every
  // parent re-render even when the phrases themselves are unchanged.
  const phrasesKey = JSON.stringify(loopPhrases);
  const loopPhrasesRef = useRef(loopPhrases);
  loopPhrasesRef.current = loopPhrases;
  const isLoop = loopPhrases.length > 1;
  // A single phrase entry falls back to the one-shot reveal with that phrase.
  const singleText = loopPhrases.length === 1 ? loopPhrases[0] : (text ?? "");
  // Ghost (::before via data-text) reserves the longest phrase so the line
  // box never changes size while phrases rotate.
  const ghostText = isLoop
    ? loopPhrases.reduce(
        (longest, phrase) => (phrase.length > longest.length ? phrase : longest),
        ""
      )
    : singleText;

  // Calculate total animation duration for the single-text CSS reveal.
  const totalDuration = singleText.length * speed;

  useEffect(() => {
    if (isLoop || !containerRef.current) return;

    // Set CSS custom properties for animation timing
    containerRef.current.style.setProperty("--typing-chars", String(singleText.length));
    containerRef.current.style.setProperty("--typing-duration", `${totalDuration}ms`);
    containerRef.current.style.setProperty("--typing-delay", `${startDelay}ms`);
  }, [isLoop, singleText.length, totalDuration, startDelay]);

  const [loopText, setLoopText] = useState("");

  // The loop chain schedules each next timeout from the previous callback
  // (not from render), so progression continues even when timers fire faster
  // than React re-renders. Cleanup cancels the pending timeout and the flag
  // stops any already-queued callback after unmount.
  // biome-ignore lint/correctness/useExhaustiveDependencies: phrasesKey is a content trigger -- the effect must restart when phrase contents change, while phrases themselves are read via ref so identical content in a new array does not restart it
  useEffect(() => {
    if (!isLoop || reducedMotion) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let phraseIndex = 0;
    let charCount = 0;
    // Only the very first character waits startDelay extra; later phrases
    // (and the wrap back to phrase 0) type at plain speed.
    let started = false;

    const schedule = (step: () => void, delay: number) => {
      timeoutId = setTimeout(() => {
        if (!cancelled) step();
      }, delay);
    };

    const scheduleErase = () => {
      const currentPhrases = loopPhrasesRef.current;
      const phrase = currentPhrases[phraseIndex];
      schedule(() => {
        if (charCount <= 1) {
          charCount = 0;
          phraseIndex = (phraseIndex + 1) % currentPhrases.length;
          setLoopText("");
          scheduleType();
        } else {
          charCount -= 1;
          setLoopText(phrase.slice(0, charCount));
          scheduleErase();
        }
      }, eraseSpeed);
    };

    const scheduleHold = () => {
      schedule(scheduleErase, pauseMs);
    };

    const scheduleType = () => {
      const phrase = loopPhrasesRef.current[phraseIndex];
      if (charCount >= phrase.length) {
        scheduleHold();
        return;
      }
      const delay = !started ? startDelay + speed : speed;
      schedule(() => {
        started = true;
        charCount += 1;
        setLoopText(phrase.slice(0, charCount));
        if (charCount >= phrase.length) {
          scheduleHold();
        } else {
          scheduleType();
        }
      }, delay);
    };

    setLoopText("");
    scheduleType();

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, [isLoop, reducedMotion, phrasesKey, speed, startDelay, pauseMs, eraseSpeed]);

  const visibleText = reducedMotion
    ? isLoop
      ? loopPhrases[0]
      : singleText
    : isLoop
      ? loopText
      : singleText;

  return (
    <span
      ref={containerRef}
      className={`typing-effect${isLoop ? " typing-effect--loop" : ""} ${className}`}
      data-text={ghostText}
    >
      <span className="typing-text">{visibleText}</span>
      {!reducedMotion && <span className="typing-cursor">{cursorChar}</span>}
    </span>
  );
}

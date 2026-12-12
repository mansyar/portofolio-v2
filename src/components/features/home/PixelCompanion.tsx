import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CompanionChatPanel } from "./CompanionChatPanel";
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
 * moves them together and the bubble tail gap never changes. The `hero`
 * variant replaces that bubble: activation toggles the deterministic Q&A
 * panel (`CompanionChatPanel`), seeded with the arrival greeting; the
 * `lost` variant keeps the speech bubble exactly as before.
 *
 * Cameo variants reuse the same sprite (idle/blink frames only, stationary):
 * `lost` is the interactive 404 robot speaking from the lost-page generic
 * pool, and `footer` is a decorative, non-interactive mini. The default
 * `hero` variant is unchanged.
 *
 * Seasonal palettes swap only the sprite sheet (see `seasonForDate` below):
 * an explicit `palette` prop always wins; otherwise the palette is resolved
 * from the local date at render. Timelines, bubbles, and motion are shared.
 */
const SPEECH_LINES = [
  "hello, world.",
  "$ whoami",
  "uptime: delighted to meet you",
  "ready when you are.",
  "$ ls feelings",
  "no bugs found. today.",
] as const;

const LOST_SPEECH_LINES = [
  "404: robot not found.",
  "$ cd ../",
  "this page never existed.",
  "have you tried turning the page off and on?",
  "$ ls /home",
  "signal lost. try the button below.",
] as const;

const SPEECH_HIDE_MS = 3200;
const SPEECH_STREAK_WINDOW_MS = 10000;
const SPEECH_ARRIVAL_AFTER_MS = 14400000;

export type PixelCompanionPalette = "base" | "winter" | "ramadan" | "eid";

type MonthDay = { month: number; day: number };

// Seasonal windows in local calendar terms (month is 0-based). Winter
// recurs every year across the year boundary (Dec 1-Jan 15 inclusive);
// Ramadan/Eid are fixed to the 2027 dates for this track. Both windows
// are inclusive at both ends.
const WINTER_START: MonthDay = { month: 11, day: 1 }; // Dec 1
const WINTER_END: MonthDay = { month: 0, day: 15 }; // Jan 15
const RAMADAN_2027_START: MonthDay = { month: 1, day: 18 }; // Feb 18, 2027
const RAMADAN_2027_END: MonthDay = { month: 2, day: 19 }; // Mar 19, 2027
const EID_2027_START: MonthDay = { month: 2, day: 20 }; // Mar 20, 2027
const EID_2027_END: MonthDay = { month: 2, day: 24 }; // Mar 24, 2027
const RAMADAN_EID_YEAR = 2027;

function isWithinSpan(month: number, day: number, start: MonthDay, end: MonthDay): boolean {
  const onOrAfterStart = month > start.month || (month === start.month && day >= start.day);
  const onOrBeforeEnd = month < end.month || (month === end.month && day <= end.day);
  return onOrAfterStart && onOrBeforeEnd;
}

/** Resolves the seasonal palette for a date using its local calendar parts. */
export function seasonForDate(date: Date): PixelCompanionPalette {
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();

  if (
    (month === WINTER_START.month && day >= WINTER_START.day) ||
    (month === WINTER_END.month && day <= WINTER_END.day)
  ) {
    return "winter";
  }
  if (year === RAMADAN_EID_YEAR) {
    if (isWithinSpan(month, day, RAMADAN_2027_START, RAMADAN_2027_END)) {
      return "ramadan";
    }
    if (isWithinSpan(month, day, EID_2027_START, EID_2027_END)) {
      return "eid";
    }
  }
  return "base";
}

/** Arrival greeting by local hour; also seeds the hero Q&A panel on open. */
export function arrivalGreeting(timestamp: number): string {
  const hour = new Date(timestamp).getHours();
  if (hour < 12) {
    return "morning, human.";
  }
  if (hour < 17) {
    return "afternoon, human.";
  }
  return "evening, human.";
}

export type PixelCompanionVariant = "hero" | "lost" | "footer";

interface PixelCompanionProps {
  variant?: PixelCompanionVariant;
  palette?: PixelCompanionPalette;
}

function InteractivePixelCompanion({
  variant,
  palette,
}: {
  variant: "hero" | "lost";
  palette: PixelCompanionPalette;
}) {
  const [speech, setSpeech] = useState<string | null>(null);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [panelSeed, setPanelSeed] = useState<string | null>(null);
  const lineIndexRef = useRef(-1);
  const lastActivationRef = useRef<number | null>(null);
  const streakPositionRef = useRef(0);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelId = useId();

  const isLost = variant === "lost";

  const closePanel = useCallback(() => {
    setIsPanelOpen(false);
    triggerRef.current?.focus();
  }, []);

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
    if (!isLost) {
      // Hero: toggle the Q&A panel (seeded fresh with the arrival greeting
      // on every open); closing returns focus to this trigger button.
      if (isPanelOpen) {
        closePanel();
      } else {
        setPanelSeed(arrivalGreeting(Date.now()));
        setIsPanelOpen(true);
      }
      return;
    }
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
      const lines = variant === "lost" ? LOST_SPEECH_LINES : SPEECH_LINES;
      lineIndexRef.current = (lineIndexRef.current + 1) % lines.length;
      line = lines[lineIndexRef.current];
    }

    lastActivationRef.current = now;
    setSpeech(line);
    hideTimerRef.current = setTimeout(() => {
      setSpeech(null);
      hideTimerRef.current = null;
    }, SPEECH_HIDE_MS);
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={
          isLost
            ? "pixel-companion pixel-companion--lost pixel-companion--stationary"
            : "pixel-companion"
        }
        data-state={speech ? "speaking" : "idle"}
        data-palette={palette}
        aria-label={
          isLost ? "Say hello to the lost terminal robot" : "Say hello to the terminal robot"
        }
        aria-expanded={isLost ? undefined : isPanelOpen}
        aria-controls={isLost ? undefined : panelId}
        onClick={handleActivate}
      >
        <span className="pixel-companion__wrapper">
          {isLost ? (
            <span className="pixel-companion__bubble" aria-live="polite">
              {speech ?? ""}
            </span>
          ) : null}
          <span className="pixel-companion__sprite" aria-hidden="true" />
        </span>
      </button>
      {!isLost && isPanelOpen && panelSeed !== null ? (
        <CompanionChatPanel id={panelId} seed={panelSeed} onClose={closePanel} />
      ) : null}
    </>
  );
}

export function PixelCompanion({ variant = "hero", palette }: PixelCompanionProps) {
  // An explicit palette (including "base") always wins; otherwise resolve
  // the seasonal palette from the local date at render time.
  const resolvedPalette = palette ?? seasonForDate(new Date());

  // The footer cameo carries no speech state or timers, so it dispatches
  // before the interactive component's hooks rather than rendering them idle.
  if (variant === "footer") {
    return (
      <span
        className="pixel-companion pixel-companion--footer pixel-companion--stationary"
        data-palette={resolvedPalette}
        aria-hidden="true"
      >
        <span className="pixel-companion__sprite" />
      </span>
    );
  }

  return <InteractivePixelCompanion variant={variant} palette={resolvedPalette} />;
}

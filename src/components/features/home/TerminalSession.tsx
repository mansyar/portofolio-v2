import { useEffect, useState, useSyncExternalStore } from "react";
import { CodeBlock } from "../../ui/terminal-window";
import "./TerminalSession.css";

export const TYPE_MS = 50;
export const COMMIT_PAUSE_MS = 350;
export const HOLD_MS = 1600;
export const FINAL_PAUSE_MS = 3500;

const COMMANDS = ["cat me.ts", "ls projects", "whoami"] as const;

const PROFILE_CODE = `interface Developer {
  name: "Muhammad Ansyar Rafi Putra";
  role: "Full Stack Developer";
  stack: ["React", "Convex", "DevOps"];
  passion: "Building great software";
  status: "Online";
}`;

const WHOAMI_LINES = ["muhammad-ansyar", "full-stack developer · react · convex · devops"] as const;

const MAX_LS_PROJECTS = 5;

type SessionPhase = "typing" | "holding" | "final";

interface TerminalSessionProps {
  projects: { id: string; title: string }[];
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
// render; the client snapshot then applies before paint on hydration, the
// same pattern TypingEffect uses for its reduced-motion handling.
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

function CommandLine({ command }: { command: string }) {
  return (
    <div className="terminal-session__command">
      <span className="terminal-session__prompt-sign">$</span>
      <span className="terminal-session__command-text">{command}</span>
    </div>
  );
}

function PromptLine({ text }: { text: string }) {
  return (
    <div className="terminal-session__prompt-line">
      <span className="terminal-session__prompt-sign">$</span>
      <span className="terminal-session__prompt-text">{text}</span>
      <span className="terminal-session__cursor" aria-hidden="true" />
    </div>
  );
}

function SessionPair({
  commandIndex,
  projects,
}: {
  commandIndex: number;
  projects: { id: string; title: string }[];
}) {
  return (
    <div className="terminal-session__pair">
      <CommandLine command={COMMANDS[commandIndex]} />
      {commandIndex === 0 ? (
        <CodeBlock code={PROFILE_CODE} />
      ) : commandIndex === 1 ? (
        projects.slice(0, MAX_LS_PROJECTS).map((project) => (
          <div key={project.id} className="terminal-session__output-line">
            {project.title}
          </div>
        ))
      ) : (
        WHOAMI_LINES.map((line) => (
          <div key={line} className="terminal-session__output-line">
            {line}
          </div>
        ))
      )}
    </div>
  );
}

const STATIC_PROFILE_TEXT =
  "Muhammad Ansyar Rafi Putra, Full Stack Developer — React, Convex, DevOps";

export function TerminalSession({ projects }: TerminalSessionProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [committedIndex, setCommittedIndex] = useState<number | null>(null);
  const [typedText, setTypedText] = useState("");
  const [phase, setPhase] = useState<SessionPhase>("typing");

  // The chain schedules each next timeout from the previous callback, so
  // progression continues even when timers fire faster than React
  // re-renders; cleanup cancels the pending timeout so unmount mid-type or
  // mid-hold leaks no loop.
  // The chain restarts when reduced-motion flips; commands are a module
  // constant and titles render from props, so neither belongs in deps.
  useEffect(() => {
    if (reducedMotion) return;

    let cancelled = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    let commandIndex = 0;
    let charCount = 0;

    const schedule = (step: () => void, delay: number) => {
      timeoutId = setTimeout(() => {
        if (!cancelled) step();
      }, delay);
    };

    function scheduleType(): void {
      const command = COMMANDS[commandIndex];
      schedule(() => {
        charCount += 1;
        setTypedText(command.slice(0, charCount));
        if (charCount >= command.length) {
          schedule(commit, COMMIT_PAUSE_MS);
        } else {
          scheduleType();
        }
      }, TYPE_MS);
    }

    function commit(): void {
      const committed = commandIndex;
      setCommittedIndex(committed);
      setTypedText("");
      if (committed === COMMANDS.length - 1) {
        setPhase("final");
        schedule(() => {
          commandIndex = 0;
          charCount = 0;
          setCommittedIndex(null);
          setTypedText("");
          setPhase("typing");
          scheduleType();
        }, FINAL_PAUSE_MS);
      } else {
        setPhase("holding");
        schedule(() => {
          commandIndex += 1;
          charCount = 0;
          setPhase("typing");
          scheduleType();
        }, HOLD_MS);
      }
    }

    setCommittedIndex(null);
    setTypedText("");
    setPhase("typing");
    scheduleType();

    return () => {
      cancelled = true;
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, [reducedMotion]);

  if (reducedMotion) {
    return (
      <div className="terminal-session terminal-session--reduced">
        <div aria-hidden="true" className="terminal-session__viewport">
          {COMMANDS.map((command, index) => (
            <SessionPair key={command} commandIndex={index} projects={projects} />
          ))}
        </div>
        <span className="sr-only">{STATIC_PROFILE_TEXT}</span>
      </div>
    );
  }

  const showPrompt = phase !== "holding";
  const promptText = phase === "typing" ? typedText : "";

  return (
    <div className="terminal-session">
      <div aria-hidden="true" className="terminal-session__viewport">
        {committedIndex !== null && (
          <SessionPair commandIndex={committedIndex} projects={projects} />
        )}
        {showPrompt && <PromptLine text={promptText} />}
      </div>
      <span className="sr-only">{STATIC_PROFILE_TEXT}</span>
    </div>
  );
}

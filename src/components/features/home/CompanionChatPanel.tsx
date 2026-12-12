import { useQuery } from "convex/react";
import { Send, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import {
  buildAnswer,
  isEmptyQuestion,
  matchQuestion,
  SUGGESTION_CHIPS,
  type CompanionQaAnswer,
  type CompanionQaIntent,
  type CompanionQaSnapshot,
} from "./companion-qa";
import "./CompanionChatPanel.css";

interface CompanionChatPanelProps {
  /** Arrival greeting line seeded as the first robot bubble on open. */
  seed: string;
  /** Closes the panel; the hero returns focus to its trigger. */
  onClose: () => void;
  /** Panel id, wired to the hero button's `aria-controls`. */
  id?: string | undefined;
}

type ChatMessage =
  | { kind: "seed"; id: string }
  | { kind: "user"; id: string; text: string }
  | { kind: "robot"; id: string; question: string; askedAt: number };

/**
 * Anchored deterministic Q&A panel for the hero terminal robot (FR-1, FR-3,
 * FR-4). Live queries load lazily with the panel (non-suspense `useQuery`:
 * `undefined` means pending, never settled-empty) and feed the Phase 1
 * builders in `companion-qa.ts`. History is session-only component state:
 * closing unmounts the panel and discards it.
 */
export function CompanionChatPanel({ seed, onClose, id }: CompanionChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([{ kind: "seed", id: "seed" }]);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const logRef = useRef<HTMLDivElement | null>(null);
  const messageIdRef = useRef(0);
  const generatedId = useId();
  const panelId = id ?? generatedId;
  const titleId = `${panelId}-title`;
  const inputId = `${panelId}-input`;

  const featuredProjects = useQuery(api.projects.listFeatured);
  const recentPosts = useQuery(api.blog.listRecent, { limit: 3 });
  const visibleSkills = useQuery(api.skills.listVisible);
  const profile = useQuery(api.resume.getProfile);
  const experiences = useQuery(api.resume.getExperiences);
  const publicSettings = useQuery(api.settings.getPublic);

  const snapshot: CompanionQaSnapshot = {
    featuredProjects,
    recentPosts,
    visibleSkills,
    profile,
    experiences,
    publicSettings,
  };

  // Programmatic autofocus: the JSX `autoFocus` attribute is banned by the
  // lint rules, so focus the input on mount instead.
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  // Keep the latest bubble in view as answers (incl. thinking -> settled
  // transitions driven by query resolution) render.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the query results are content triggers -- answers are derived from the snapshot at render time, so the scroll must re-run when any query settles even though the effect body only reads the log ref
  useEffect(() => {
    const log = logRef.current;
    if (log) {
      log.scrollTop = log.scrollHeight;
    }
  }, [
    messages,
    featuredProjects,
    recentPosts,
    visibleSkills,
    profile,
    experiences,
    publicSettings,
  ]);

  const submitQuestion = (rawText: string): boolean => {
    if (isEmptyQuestion(rawText)) {
      return false;
    }
    const question = rawText.trim();
    messageIdRef.current += 1;
    const userId = `user-${messageIdRef.current}`;
    messageIdRef.current += 1;
    const robotId = `robot-${messageIdRef.current}`;
    setMessages((current) => [
      ...current,
      { kind: "user", id: userId, text: question },
      { kind: "robot", id: robotId, question, askedAt: Date.now() },
    ]);
    setDraft("");
    return true;
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitQuestion(draft);
  };

  const isIntentPending = (intent: CompanionQaIntent): boolean => {
    switch (intent) {
      case "projects":
      case "project-detail":
        return featuredProjects === undefined;
      case "blog":
        return recentPosts === undefined;
      case "skills":
        return visibleSkills === undefined;
      case "about":
        return profile === undefined || experiences === undefined;
      case "contact":
        return publicSettings === undefined || profile === undefined;
      case "greeting":
      case "fallback":
        return false;
    }
  };

  const resolveRobotMessage = (
    message: Extract<ChatMessage, { kind: "robot" }>
  ): { pending: true; answer?: undefined } | { pending: false; answer: CompanionQaAnswer } => {
    const match = matchQuestion(message.question, featuredProjects);
    // A fallback while the featured list is still loading could flip into a
    // project drill-down once titles arrive, so hold it as pending too.
    const pending =
      isIntentPending(match.intent) ||
      (match.intent === "fallback" && featuredProjects === undefined);
    if (pending) {
      return { pending: true };
    }
    return {
      pending: false,
      answer: buildAnswer(match, snapshot, { now: message.askedAt }),
    };
  };

  const lastMessage = messages[messages.length - 1];
  let shouldShowSuggestions = lastMessage?.kind === "seed";
  if (lastMessage?.kind === "robot") {
    const resolved = resolveRobotMessage(lastMessage);
    shouldShowSuggestions = !resolved.pending && resolved.answer.showSuggestions;
  }

  return (
    <section id={panelId} role="dialog" aria-labelledby={titleId} className="companion-chat">
      <div className="companion-chat__header">
        <h2 id={titleId} className="companion-chat__title">
          $ ask-the-robot
        </h2>
        <button
          type="button"
          className="companion-chat__close"
          aria-label="Close chat panel"
          onClick={onClose}
        >
          <X aria-hidden="true" size={16} />
        </button>
      </div>

      <div
        ref={logRef}
        className="companion-chat__log"
        role="log"
        aria-live="polite"
        aria-label="Conversation with the terminal robot"
      >
        {messages.map((message) => {
          if (message.kind === "seed") {
            return (
              <div key={message.id} className="companion-chat__row companion-chat__row--robot">
                <p className="companion-chat__bubble companion-chat__bubble--robot">{seed}</p>
              </div>
            );
          }
          if (message.kind === "user") {
            return (
              <div key={message.id} className="companion-chat__row companion-chat__row--user">
                <p className="companion-chat__bubble companion-chat__bubble--user">
                  {message.text}
                </p>
              </div>
            );
          }
          const resolved = resolveRobotMessage(message);
          if (resolved.pending) {
            return (
              <div key={message.id} className="companion-chat__row companion-chat__row--robot">
                <p className="companion-chat__bubble companion-chat__bubble--robot">thinking…</p>
              </div>
            );
          }
          const { answer } = resolved;
          return (
            <div key={message.id} className="companion-chat__row companion-chat__row--robot">
              <p className="companion-chat__bubble companion-chat__bubble--robot">
                {answer.lines.join("\n")}
              </p>
              {answer.links.length > 0 ? (
                <div className="companion-chat__links">
                  {answer.links.map((link) => (
                    <a
                      key={`${link.href}-${link.label}`}
                      className="companion-chat__link-chip"
                      href={link.href}
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}

        {shouldShowSuggestions ? (
          <div className="companion-chat__suggestions">
            {SUGGESTION_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                className="companion-chat__suggestion"
                onClick={() => {
                  submitQuestion(chip);
                }}
              >
                {chip}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <form className="companion-chat__form" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="companion-chat__label">
          Ask a question
        </label>
        <div className="companion-chat__input-row">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            className="companion-chat__input"
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
            placeholder="projects, blog, skills, about, contact…"
            autoComplete="off"
          />
          <button type="submit" className="companion-chat__send" aria-label="Send question">
            <Send aria-hidden="true" size={14} />
            <span>send</span>
          </button>
        </div>
      </form>
    </section>
  );
}

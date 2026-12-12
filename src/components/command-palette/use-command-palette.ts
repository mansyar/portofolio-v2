import { createContext, useContext } from "react";

/**
 * Shared open/close state for the command palette, provided by
 * `CommandPaletteProvider` (mounted once in the root route) and consumed by
 * the header triggers. The fallback value keeps components that render the
 * header outside the provider (isolated tests, stories) inert instead of
 * throwing: their triggers simply do nothing.
 */
export interface CommandPaletteContextValue {
  isOpen: boolean;
  /** Open the palette, remembering `invoker` so focus can be restored to it on close. */
  open: (invoker?: HTMLElement) => void;
  close: () => void;
}

const FALLBACK_VALUE: CommandPaletteContextValue = {
  isOpen: false,
  open: () => undefined,
  close: () => undefined,
};

export const CommandPaletteContext = createContext<CommandPaletteContextValue>(FALLBACK_VALUE);

/** Read the palette controls; outside a provider this returns inert no-ops. */
export function useCommandPalette(): CommandPaletteContextValue {
  return useContext(CommandPaletteContext);
}

/** True for the admin area, where the palette never mounts, triggers, or fetches. */
export function isAdminPathname(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

/**
 * True when the event target is a text-entry surface (input, textarea,
 * select, or any contentEditable element). The global Cmd/Ctrl+K shortcut
 * must not fire while the user is typing elsewhere; the palette's own input
 * is the one exception, handled by the provider checking the open state
 * before consulting this guard.
 */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  ) {
    return true;
  }
  // Fallback for environments where isContentEditable is unimplemented:
  // an explicit contenteditable host (or an ancestor of the target) counts.
  const editingHost = target.closest("[contenteditable]");
  return editingHost !== null && editingHost.getAttribute("contenteditable") !== "false";
}

import { useSyncExternalStore } from "react";

export function useMediaQuery(query: string) {
  const subscribe = (callback: () => void) => {
    // Absent-matchMedia contract (issue #45 F5, guard chosen): environments
    // without window.matchMedia get the SSR fallback (false, no subscription)
    // instead of a throw — same precedent as typing-effect reduced-motion.
    if (typeof window.matchMedia !== "function") {
      return () => undefined;
    }
    const media = window.matchMedia(query);
    media.addEventListener("change", callback);
    return () => media.removeEventListener("change", callback);
  };

  const getSnapshot = () => {
    if (typeof window.matchMedia !== "function") {
      return false;
    }
    return window.matchMedia(query).matches;
  };

  const getServerSnapshot = () => {
    return false; // SSR fallback
  };

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

import { Link } from "@tanstack/react-router";
import { Search, Terminal } from "lucide-react";
import { useLocation } from "@tanstack/react-router";
import { ThemeToggle } from "./ui/theme-toggle";
import { MobileNav, isActiveDestination } from "./layout/MobileNav";
import { NAV_DESTINATIONS } from "../lib/nav-destinations";
import { isAdminPathname, useCommandPalette } from "./command-palette/use-command-palette";

const PALETTE_TRIGGER_CLASS =
  "inline-flex size-11 items-center justify-center rounded-md text-(--color-text-secondary) transition-colors hover:bg-(--color-surface-dark)/50 hover:text-(--color-text-primary) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-ubuntu-orange)";

export default function Header() {
  const location = useLocation();
  const currentPath = location.pathname;
  const { open: openPalette } = useCommandPalette();
  const showPaletteTrigger = !isAdminPathname(currentPath);

  return (
    <header className="sticky top-0 z-50 border-b border-(--color-border) bg-(--color-bg-primary)/80 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
        <Link to="/" className="group flex items-center gap-2">
          <div className="rounded border border-(--color-border) bg-(--color-surface-dark) p-1.5 transition-colors group-hover:border-(--color-ubuntu-orange)">
            <Terminal size={20} className="text-(--color-ubuntu-orange-dark)" />
          </div>
          <span className="text-lg font-bold tracking-tight">
            ansyar<span className="text-(--color-text-secondary)">.dev</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_DESTINATIONS.map((link) => {
            const isActive = isActiveDestination(currentPath, link.path);

            return (
              <Link
                key={link.path}
                to={link.path}
                aria-current={isActive ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "border border-(--color-border) bg-(--color-surface-dark) text-(--color-ubuntu-orange-dark)"
                    : "text-(--color-text-secondary) hover:bg-(--color-surface-dark)/50 hover:text-(--color-text-primary)"
                }`}
              >
                {link.name}
              </Link>
            );
          })}

          <div className="ml-2 flex items-center gap-1 border-l border-(--color-border) pl-2">
            {showPaletteTrigger ? (
              <button
                type="button"
                aria-label="Open command palette"
                onClick={(event) => openPalette(event.currentTarget)}
                className={PALETTE_TRIGGER_CLASS}
              >
                <Search aria-hidden="true" className="size-5" />
              </button>
            ) : null}
            <ThemeToggle />
          </div>
        </nav>

        {/* Mobile Nav */}
        <div className="flex items-center gap-4 md:hidden">
          {showPaletteTrigger ? (
            <button
              type="button"
              aria-label="Open command palette"
              onClick={(event) => openPalette(event.currentTarget)}
              className={PALETTE_TRIGGER_CLASS}
            >
              <Search aria-hidden="true" className="size-5" />
            </button>
          ) : null}
          <ThemeToggle />
          <MobileNav destinations={NAV_DESTINATIONS} />
        </div>
      </div>
    </header>
  );
}

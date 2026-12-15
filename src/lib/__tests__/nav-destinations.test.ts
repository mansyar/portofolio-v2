import { describe, expect, it } from "vitest";
import { NAV_DESTINATIONS } from "../nav-destinations";

describe("NAV_DESTINATIONS", () => {
  it("pins the exact destinations in navigation order", () => {
    expect(NAV_DESTINATIONS).toEqual([
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
      { name: "Resume", path: "/resume" },
      { name: "Skills", path: "/skills" },
      { name: "Projects", path: "/projects" },
      { name: "Blog", path: "/blog" },
      { name: "Uses", path: "/uses" },
      { name: "Contact", path: "/contact" },
    ]);
  });

  it("contains eight destinations", () => {
    expect(NAV_DESTINATIONS).toHaveLength(8);
  });

  it("starts at Home on the root path and ends at Contact", () => {
    expect(NAV_DESTINATIONS[0]).toEqual({ name: "Home", path: "/" });
    expect(NAV_DESTINATIONS.at(-1)).toEqual({ name: "Contact", path: "/contact" });
  });

  it("has unique names and unique paths", () => {
    const names = NAV_DESTINATIONS.map((destination) => destination.name);
    const paths = NAV_DESTINATIONS.map((destination) => destination.path);

    expect(new Set(names).size).toBe(names.length);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("uses only root-relative paths with no trailing slash beyond the root", () => {
    for (const destination of NAV_DESTINATIONS) {
      expect(destination.path.startsWith("/")).toBe(true);
      expect(destination.name.trim()).toBe(destination.name);
      expect(destination.name.length).toBeGreaterThan(0);
      if (destination.path !== "/") {
        expect(destination.path.endsWith("/")).toBe(false);
      }
    }
  });

  it("exposes exactly a name and a path on every destination", () => {
    for (const destination of NAV_DESTINATIONS) {
      expect(Object.keys(destination).sort()).toEqual(["name", "path"]);
    }
  });
});

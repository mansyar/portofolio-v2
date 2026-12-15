export interface NavDestination {
  name: string;
  path: string;
}

// One definition of the public navigation, consumed by the desktop row and,
// below the `md` breakpoint, by the mobile panel — so the two can never
// disagree on order or destination. Also the source of the command
// palette's static page entries.
export const NAV_DESTINATIONS: NavDestination[] = [
  { name: "Home", path: "/" },
  { name: "About", path: "/about" },
  { name: "Resume", path: "/resume" },
  { name: "Skills", path: "/skills" },
  { name: "Projects", path: "/projects" },
  { name: "Blog", path: "/blog" },
  { name: "Uses", path: "/uses" },
  { name: "Contact", path: "/contact" },
];

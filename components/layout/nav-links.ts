/**
 * Navigation links — shared by the Navbar (client) and Footer (server).
 *
 * Kept in its own file with no "use client" directive: values exported from a
 * client module become client references on the server and cannot be read
 * during SSR (they are not real arrays there).
 */

export interface NavLink {
  href: string;
  label: string;
}

export const NAV_LINKS: NavLink[] = [
  { href: "/map", label: "Risk map" },
  { href: "/hospitals", label: "Hospitals" },
  { href: "/emergency", label: "Emergency" },
  { href: "/medicine", label: "Medicine" },
  // /admin is role-gated: the Navbar appends it for admins only.
];

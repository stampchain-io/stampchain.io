/* ===== HEADER / DRAWER NAVIGATION CONSTANTS ===== */
// Shared by islands/header/Header.tsx (desktop dropdown) and
// islands/button/MenuButton.tsx (mobile/tablet drawer subsection).

/** Parent CREATE link. routes/create/index.tsx redirects it (307). */
export const CREATE_NAV_HREF = "/create";

/** Footer Resources links. ECX hides these; see lib/utils/chain/ecxGate.ts. */
export const PRESS_KIT_URL =
  "https://drive.google.com/drive/folders/18QsMTZ_ZII5FVxuAs2CLFoLdZE3NOdlT";
export const DOCS_URL = "https://bitcoinstamps.xyz/en/";

export interface CreateNavLink {
  title: string;
  href: string;
}

export const CREATE_NAV_LINKS: readonly CreateNavLink[] = [
  { title: "CLASSIC", href: "/create/classic" },
  { title: "POSH", href: "/create/posh" },
  { title: "RECURSIVE", href: "/create/recursive" },
];

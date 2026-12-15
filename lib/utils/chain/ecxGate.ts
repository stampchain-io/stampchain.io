/**
 * Which pages and links the eSTAMPS site (CHAIN=ecx) omits.
 *
 * This module never reads the environment. The server passes the chain from
 * `getChainId()`; islands pass `getClientChainId()`. Bitcoin is the identity:
 * `navForChain` returns the same array, and `isEcxGatedPath` is only consulted
 * when the chain is ECX.
 *
 * Add a page here. Do not add a second ECX link list in the header or footer.
 */
import {
  CREATE_NAV_HREF,
  DOCS_URL,
  PRESS_KIT_URL,
} from "$lib/constants/navConstants.ts";
import type { BrandChain } from "$lib/utils/chain/brand.ts";

/** Index pages that 404 on ECX. Detail routes under them stay reachable. */
export const ECX_GATED_EXACT: ReadonlySet<string> = new Set([
  "/marketplace",
  "/collection",
  "/src20",
  "/create/posh",
  "/create/recursive",
  "/media",
  "/faq",
  "/presskit",
]);

/** Prefixes that 404 on ECX, including the path itself (`/howto` and `/howto/buy`). */
export const ECX_GATED_PREFIXES: readonly string[] = ["/howto"];

/**
 * Links removed from nav on ECX whose targets stay up: the donate anchor,
 * and the external press kit and docs.
 */
export const ECX_HIDDEN_HREFS: ReadonlySet<string> = new Set([
  "/about#donate",
  PRESS_KIT_URL,
  DOCS_URL,
]);

/** Tools menu headings removed on ECX. */
export const ECX_HIDDEN_TOOL_GROUPS: ReadonlySet<string> = new Set([
  "BITNAME",
]);

/** Create-page selector labels on ECX. The option value stays the route name. */
export const ECX_CREATE_TYPE_LABELS: Readonly<Record<string, string>> = {
  classic: "STAMP",
};

const CREATE_CLASSIC_HREF = "/create/classic";

/**
 * Nav entries rewritten on ECX before hidden and gated links are dropped.
 * `/create` becomes a plain link to classic, with no dropdown.
 */
const ECX_NAV_REWRITES: ReadonlyArray<{
  from: string;
  href: string;
  dropSubLinks: boolean;
}> = [
  {
    from: CREATE_NAV_HREF,
    href: CREATE_CLASSIC_HREF,
    dropSubLinks: true,
  },
];

/**
 * True when `pathname` is a page ECX does not serve. Trailing slashes, a
 * query and a hash are ignored. `/src20/PEPE` and `/collection/name` are
 * not gated: only the index pages are.
 */
export function isEcxGatedPath(pathname: string): boolean {
  const bare = (pathname.split(/[?#]/)[0] ?? pathname).replace(/\/+$/, "") ||
    "/";
  if (ECX_GATED_EXACT.has(bare)) return true;
  for (const prefix of ECX_GATED_PREFIXES) {
    if (bare === prefix || bare.startsWith(`${prefix}/`)) return true;
  }
  return false;
}

function hiddenNavHref(href: string | undefined): boolean {
  if (!href) return false;
  if (ECX_HIDDEN_HREFS.has(href)) return true;
  return isEcxGatedPath(href);
}

function rewriteNavLink<
  T extends { href?: string; subLinks?: readonly T[] },
>(link: T): T {
  const rule = ECX_NAV_REWRITES.find((entry) => entry.from === link.href);
  if (!rule) return link;
  if (rule.dropSubLinks) {
    const { subLinks: _omit, ...rest } = link;
    return { ...rest, href: rule.href } as T;
  }
  return { ...link, href: rule.href };
}

function settleSubLinks<
  T extends { href?: string; subLinks?: readonly T[] },
>(link: T): T {
  if (!link.subLinks) return link;
  const subLinks = navForChain(link.subLinks, "ecx");
  if (subLinks === link.subLinks) return link;
  if (subLinks.length === 0) {
    const { subLinks: _omit, ...rest } = link;
    return rest as T;
  }
  return { ...link, subLinks };
}

/**
 * Nav entries for `chain`. Bitcoin returns `links` itself, so its markup is
 * unchanged. ECX rewrites, then drops gated and hidden hrefs, including
 * nested `subLinks`.
 */
export function navForChain<
  T extends { href?: string; subLinks?: readonly T[] },
>(
  links: readonly T[],
  chain: BrandChain | undefined = "bitcoin",
): readonly T[] {
  if (chain !== "ecx") return links;
  const next: T[] = [];
  let changed = false;
  for (const link of links) {
    const rewritten = rewriteNavLink(link);
    if (hiddenNavHref(rewritten.href)) {
      changed = true;
      continue;
    }
    const settled = settleSubLinks(rewritten);
    if (settled !== link) changed = true;
    next.push(settled);
  }
  return changed ? next : links;
}

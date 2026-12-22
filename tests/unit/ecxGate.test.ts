/**
 * ECX page gating and nav filtering. Pure: nothing here reads Deno.env.
 * Bitcoin must get the same array back.
 */
import { assert, assertEquals, assertStrictEquals } from "@std/assert";
import {
  CREATE_NAV_HREF,
  CREATE_NAV_LINKS,
  DOCS_URL,
  PRESS_KIT_URL,
} from "$lib/constants/navConstants.ts";
import {
  isEcxGatedPath,
  navForChain,
} from "$lib/utils/chain/ecxGate.ts";

const NAV = [
  {
    title: "Create",
    href: CREATE_NAV_HREF,
    subLinks: CREATE_NAV_LINKS,
  },
  { title: "Marketplace", href: "/marketplace" },
  { title: "Collections", href: "/collection" },
  { title: "Leaderboard", href: "/leaderboard" },
  { title: "Tokens", href: "/src20" },
  { title: "Explorer", href: "/explorer" },
  { title: "Sales", href: "/marketplace?market=sales" },
  { title: "Donate", href: "/about#donate" },
  { title: "Contact", href: "/about#contact" },
  { title: "Press Kit", href: PRESS_KIT_URL },
  { title: "Docs", href: DOCS_URL },
] as const;

Deno.test("isEcxGatedPath: indexes and /howto, not details or the leaderboard", () => {
  for (
    const path of [
      "/marketplace",
      "/marketplace/",
      "/collection",
      "/src20",
      "/create/posh",
      "/create/recursive",
      "/media",
      "/faq",
      "/presskit",
      "/howto",
      "/howto/",
      "/howto/buy",
      "/howto/stamp",
    ]
  ) {
    assert(isEcxGatedPath(path), path);
  }
  for (
    const path of [
      "/leaderboard",
      "/src20/PEPE",
      "/src20foo",
      "/collection/posh",
      "/create/classic",
      "/create",
      "/explorer",
      "/about",
      "/",
    ]
  ) {
    assert(!isEcxGatedPath(path), path);
  }
});

Deno.test("navForChain: Bitcoin returns the same array", () => {
  assertStrictEquals(navForChain(NAV), NAV);
  assertStrictEquals(navForChain(NAV, "bitcoin"), NAV);
  assertStrictEquals(navForChain(NAV, undefined), NAV);
});

Deno.test("navForChain: ECX rewrites Create and drops gated and hidden links", () => {
  const links = navForChain(NAV, "ecx");
  assertEquals(links.map((link) => link.href), [
    "/create/classic",
    "/leaderboard",
    "/explorer",
    "/about#contact",
  ]);
  const create = links[0];
  assertEquals(create?.title, "Create");
  assert(!("subLinks" in (create ?? {})), "Create has no dropdown");
  assertEquals(
    links.find((link) => link.href === "/leaderboard")?.title,
    "Leaderboard",
  );
});

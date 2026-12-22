/**
 * eSTAMPS presentation for ECX, and proof that Bitcoin is unchanged.
 *
 * Bitcoin: the pages, components and SQL this change touches match
 * bitcoinEstampsBaseline.json, captured from the code before it. ECX: the
 * eSTAMPS brand, eSTAMP numbers, the ECX-native default view with its
 * inherited-history switch, and an update announcement that omits the
 * value-ranking line.
 *
 * Nothing here sets Deno.env (parallel test files share it). The chain is a
 * parameter, client chain state or render data; CHAIN-in-env cases live in
 * ../fixtures/chain/chainEnvCases.tsx.
 */
import { assert, assertEquals, assertStrictEquals } from "@std/assert";
import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import {
  LINK_STAMP,
  opts,
  renderLinks,
  TIP,
} from "../fixtures/chain/chainCases.tsx";
import {
  captureSql,
  NON_SRC20_IDENTS,
  normalize,
  renderSurfaces,
  sql,
  stamp,
} from "../fixtures/chain/estampsCases.tsx";

const baseline = JSON.parse(
  await Deno.readTextFile(
    new URL("../fixtures/chain/bitcoinEstampsBaseline.json", import.meta.url),
  ),
);
const clientChain = await import("$lib/utils/chain/clientChain.ts");
const brand = await import("$lib/utils/chain/brand.ts");
const view = await import("$lib/utils/chain/ecxView.ts");
const { ecxViewState } = await import("$components/layout/EcxStampView.tsx");
const { HomeHeader } = await import("$components/header/HomeHeader.tsx");
const { default: Home } = await import("../../routes/index.tsx");
const { ExplorerPage, resolveExplorerIndexedBlock } = await import(
  "../../routes/explorer/index.tsx"
);
const {
  notificationUpdateMessage,
  NOTIFICATION_UPDATE_MESSAGE,
  NOTIFICATION_UPDATE_MESSAGE_ECX,
} = await import(
  "$lib/utils/ui/notifications/updateAnnouncement.ts"
);
const { AMOUNT_STAMPS, renderAmountComponents } = await import(
  "../fixtures/chain/amountCases.tsx"
);
const { StampRepository } = await import("$server/database/stampRepository.ts");
const { SRC20Repository } = await import("$server/database/src20Repository.ts");
const { ExplorerFeedRepository } = await import(
  "$server/database/explorerFeedRepository.ts"
);
const { StampController } = await import(
  "$server/controller/stampController.ts"
);
const { Header } = await import("$islands/header/Header.tsx");
const { Footer } = await import("$islands/layout/Footer.tsx");
const { CreateStampHeader } = await import(
  "$islands/header/CreateStampHeader.tsx"
);
const { default: AboutPage } = await import("../../routes/about/index.tsx");
const { isEcxGatedPath } = await import("$lib/utils/chain/ecxGate.ts");
const { DOCS_URL, PRESS_KIT_URL } = await import(
  "$lib/constants/navConstants.ts"
);

const ECX_CHAIN = {
  CHAIN: "ecx",
  EXPLORER_BASE_URL: "https://explorer.ecash.ninja",
  ECX_FIRST_STAMP: 1_507_458,
} as const;
const FORK = 973_728;
const FLOOR = { from: FORK };
const ESTAMP0 = 1_507_458;

/* ===== BITCOIN: UNCHANGED ===== */
Deno.test({
  ...opts,
  name:
    "bitcoin: home, explorer and gallery renders match the pre-eSTAMPS bytes",
  async fn() {
    clientChain.setClientChain(null);
    assertEquals(await renderSurfaces(), baseline.surfaces);
  },
});

Deno.test({
  ...opts,
  name: "bitcoin: stamp-list SQL matches the pre-eSTAMPS queries and params",
  async fn() {
    assertEquals(await captureSql(), baseline.sql);
  },
});

Deno.test("bitcoin: update announcement, prefixes and brand are unchanged", () => {
  clientChain.setClientChain(null);
  assertEquals(NOTIFICATION_UPDATE_MESSAGE, baseline.notification);
  assertStrictEquals(notificationUpdateMessage(), baseline.notification);
  assertStrictEquals(
    notificationUpdateMessage("bitcoin"),
    baseline.notification,
  );
  // No eSTAMP numbers on Bitcoin, even for stamps past the ECX boundary.
  for (const n of [4242, ESTAMP0, ESTAMP0 + 5]) {
    assertEquals(clientChain.stampPrefix(n), "#");
    assertEquals(clientChain.stampPrefix(n, "Stamp"), "Stamp #");
    assertStrictEquals(clientChain.stampNumberText(n), n);
    assertEquals(clientChain.stampPrefixClass(n), "font-light");
    assertEquals(clientChain.clientEstampNumber(n), null);
    assertEquals(brand.stampNumberPrefix(n), "#");
    assertEquals(brand.formatStampNumber(n), `#${n}`);
    assertEquals(brand.stampTitle(n), `Bitcoin Stamp #${n}`);
    assertEquals(brand.stampTitle(n, "bitcoin"), `Bitcoin Stamp #${n}`);
  }
  assertEquals(brand.getChainBrand("bitcoin").drawerTitle, "STAMPCHAIN");
  // HomeHeader's default and explicit Bitcoin forms are the same markup
  assertEquals(
    renderToString(h(HomeHeader, { chain: "bitcoin" })),
    baseline.surfaces.HomeHeader,
  );
});

/* ===== ECX: STYLES ===== */
Deno.test("ecx: amber primary variables are scoped to data-chain=ecx", async () => {
  const config = await Deno.readTextFile(
    new URL("../../tailwind.config.ts", import.meta.url),
  );
  const rootAt = config.indexOf('":root"');
  const ecxAt = config.indexOf('html[data-chain="ecx"]');
  assert(rootAt > 0 && ecxAt > rootAt, "amber override follows fuchsia :root");
  const root = config.slice(rootAt, ecxAt);
  const amber = config.slice(ecxAt, ecxAt + 800);
  assert(root.includes('"--color-primary-400": "#E879F9"'));
  assert(root.includes('"--color-primary-500": "#D946EF"'));
  const stops: Array<[string, string]> = [
    ["50", "#FFFBEB"],
    ["100", "#FEF3C7"],
    ["200", "#FDE68A"],
    ["300", "#FCD34D"],
    ["400", "#FBBF24"],
    ["500", "#F59E0B"],
    ["600", "#D97706"],
    ["700", "#B45309"],
    ["800", "#92400E"],
    ["900", "#78350F"],
    ["950", "#451A03"],
  ];
  for (const [stop, hex] of stops) {
    assert(
      amber.includes(`"--color-primary-${stop}": "${hex}"`),
      `missing ${stop} ${hex}`,
    );
  }
  let gone = false;
  try {
    await Deno.stat(new URL("../../static/estamps.css", import.meta.url));
  } catch (err) {
    gone = err instanceof Deno.errors.NotFound;
    if (!gone) throw err;
  }
  assert(gone, "static/estamps.css is gone");
  const app = await Deno.readTextFile(
    new URL("../../routes/_app.tsx", import.meta.url),
  );
  assert(!app.includes("estamps.css"));
  assert(!app.includes("chainStylesheet"));
});

/* ===== ECX: BRAND AND STAMP NUMBERS ===== */
Deno.test("estampNumber: counts from ECX_FIRST_STAMP, null before it and on Bitcoin", () => {
  assertEquals(brand.ECX_FIRST_STAMP_DEFAULT, ESTAMP0);
  assertEquals(brand.estampNumber(ESTAMP0 - 1, ESTAMP0), null);
  assertEquals(brand.estampNumber(ESTAMP0, ESTAMP0), 0);
  assertEquals(brand.estampNumber(ESTAMP0 + 1, ESTAMP0), 1);
  assertEquals(brand.estampNumber(String(ESTAMP0 + 7), ESTAMP0), 7);
  // Bitcoin: no first eSTAMP
  assertEquals(brand.estampNumber(ESTAMP0, null), null);
  assertEquals(brand.estampNumber(ESTAMP0 + 1, null), null);
  // cursed, unnumbered and junk
  for (const n of [-1, -1849, 0, null, undefined, "", " ", "x", "1e6", 1.5]) {
    assertEquals(brand.estampNumber(n as any, ESTAMP0), null, String(n));
  }
  // another boundary
  assertEquals(brand.estampNumber(10, 10), 0);
  assertEquals(brand.estampNumber(9, 10), null);
});

Deno.test("ecx: ECX-native stamps read e<n>, inherited keep their number", () => {
  // native: e0 is stamp 1507458
  assertEquals(brand.stampNumberPrefix(ESTAMP0, ESTAMP0), "e");
  assertEquals(brand.formatStampNumber(ESTAMP0, ESTAMP0), "e0");
  assertEquals(brand.formatStampNumber(ESTAMP0 + 1, ESTAMP0), "e1");
  assertEquals(
    clientChain.stampPrefix(ESTAMP0, "Stamp", ECX_CHAIN),
    "e",
  );
  assertEquals(
    clientChain.stampPrefix(String(ESTAMP0), "", ECX_CHAIN),
    "e",
  );
  assertEquals(clientChain.stampNumberText(ESTAMP0 + 3, ECX_CHAIN), 3);
  assertEquals(clientChain.clientEstampNumber(ESTAMP0, ECX_CHAIN), 0);
  assertEquals(
    clientChain.stampPrefixClass(ESTAMP0, ECX_CHAIN),
    "font-light text-color-primary-400 mr-0.5",
  );
  assertEquals(brand.stampTitle(ESTAMP0, "ecx", ESTAMP0), "eStamp #0");
  assertEquals(brand.stampTitle(ESTAMP0 + 12, "ecx", ESTAMP0), "eStamp #12");
  // inherited, cursed and missing numbers: what Bitcoin shows
  for (const n of [ESTAMP0 - 1, 4242, 0, -5, null, undefined]) {
    assertEquals(brand.stampNumberPrefix(n, ESTAMP0), "#");
    assertEquals(clientChain.stampPrefix(n, "", ECX_CHAIN), "#");
    assertEquals(clientChain.stampPrefix(n, "Stamp", ECX_CHAIN), "Stamp #");
    assertStrictEquals(clientChain.stampNumberText(n, ECX_CHAIN), n);
    assertEquals(clientChain.stampPrefixClass(n, ECX_CHAIN), "font-light");
  }
  // An inherited stamp's title keeps its stamp number.
  assertEquals(brand.stampTitle(12, "ecx", ESTAMP0), "Stamp #12");
  assertEquals(brand.stampTitle(12, "ecx"), "Stamp #12");
});

// Cards, tables and the detail view, sale rows included: the eSTAMP
// number comes from the stamp number, not from a block.
const NUMBERED = [
  "StampCard.cardVerticalListing",
  "StampCard.cardHorizontalListing",
  "StampCard.cardVerticalDetail",
  "StampCard.recentSale",
  "WalletStampOverview",
  "WalletStampOverviewCompact",
  "StampListings",
  "StampInfo",
  "StampOverviewRow",
  "MarketplaceSales",
  "SalesActivityFeed",
];

async function renderNumbered() {
  return { ...await renderAmountComponents(), ...await renderLinks() };
}

/** Render with every fixture stamp renumbered to `numbers(i)`. */
async function renderWithStampNumbers(numbers: (i: number) => number) {
  const stamps = [...AMOUNT_STAMPS, LINK_STAMP];
  const saved = stamps.map((s) => s.stamp);
  stamps.forEach((s, i) => s.stamp = numbers(i));
  try {
    clientChain.setClientChain(ECX_CHAIN);
    const ecx = await renderNumbered();
    clientChain.setClientChain(null);
    const btc = await renderNumbered();
    return { ecx, btc };
  } finally {
    stamps.forEach((s, i) => s.stamp = saved[i]);
    clientChain.setClientChain(null);
  }
}

Deno.test({
  ...opts,
  name:
    "ecx: native stamps show e<n> in cards, tables and the detail view",
  async fn() {
    // e40 and up: no other number in the fixtures starts with 4x.
    const { ecx, btc } = await renderWithStampNumbers((i) => ESTAMP0 + 40 + i);
    const showsE = (html: string) =>
      />e<\/span>/.test(html) || />e\s*\d+/.test(html);
    for (const name of NUMBERED) {
      assert(showsE(ecx[name]), `${name} shows no e`);
      assert(!showsE(btc[name]), `${name}: Bitcoin says e`);
      assert(!ecx[name].includes("ECX #"), `${name} still says ECX #`);
    }
    // The number shown is the eSTAMP number, not the stamp number.
    assert(ecx.StampOverviewRow.includes(">e</span>43<"));
    assert(!ecx.StampOverviewRow.includes(`>${ESTAMP0 + 43}<`));
    assert(btc.StampOverviewRow.includes(`>#</span>${ESTAMP0 + 43}<`));
    // Links are untouched: they never use the eSTAMP number.
    assert(ecx.StampOverviewRow.includes('href="/stamp/'));
    assert(!ecx.StampOverviewRow.includes('href="/stamp/43"'));
    // The detail view shows the stamp number as secondary text.
    assert(ecx.StampInfo.includes(`>Stamp #${ESTAMP0 + 40}</h6>`));
    assert(!btc.StampInfo.includes(">Stamp #"));
    // In cards the mark is an amber "e" beside the number; tables keep it inline.
    for (const name of NUMBERED.filter((n) => n.startsWith("StampCard."))) {
      assert(
        ecx[name].includes(
          '<span class="font-light text-color-primary-400 mr-0.5">e</span>',
        ),
        `${name}: e is not the card label`,
      );
    }
    assert(!ecx.StampOverviewRow.includes("text-color-primary-400 mr-0.5"));
  },
});

Deno.test({
  ...opts,
  name: "ecx: inherited stamps keep the plain # and number Bitcoin shows",
  async fn() {
    const { ecx, btc } = await renderWithStampNumbers((i) => ESTAMP0 - 1 - i);
    const marks = (h: string) =>
      [...h.matchAll(
        /<span class="font-light">(#)<\/span>|(Stamp #|STAMP #)/g,
      )]
        .length;
    for (const name of NUMBERED) {
      assert(!ecx[name].includes(">e</span>"), `${name}: e on inherited`);
      assert(!ecx[name].includes("text-color-primary-400 mr-0.5"), name);
      assert(marks(btc[name]) > 0, `${name}: no # on Bitcoin, test is vacuous`);
      assertEquals(marks(ecx[name]), marks(btc[name]), name);
    }
    assert(ecx.StampOverviewRow.includes(`>#</span>${ESTAMP0 - 4}<`));
  },
});

/* ===== ECX: NATIVE / INHERITED VIEW ===== */
Deno.test("ecx: view helpers default to ECX-native and keep other params", () => {
  assertEquals(view.ECX_FORK_BLOCK, FORK);
  assertEquals(view.getEcxStampView("/explorer"), "native");
  assertEquals(view.getEcxStampView("/explorer?history=all"), "native");
  assertEquals(
    view.getEcxStampView(new URL("https://x/explorer?history=inherited")),
    "inherited",
  );
  assertEquals(view.ecxBlockFloor("native"), FORK);
  assertEquals(view.ecxBlockFloor("inherited"), undefined);
  const url = new URL("https://x/explorer?section=stamps&page=3&type=classic");
  assertEquals(
    view.ecxViewHref(url, "inherited"),
    "/explorer?section=stamps&type=classic&history=inherited",
  );
  assertEquals(
    view.ecxViewHref(
      new URL("https://x/explorer?history=inherited&page=2"),
      "native",
    ),
    "/explorer",
  );
  // Filters rebuilt from scratch keep the inherited view; Bitcoin and the
  // native view get their query back untouched.
  assertEquals(
    view.keepEcxHistory("tokenOp=mint&view=cardRow", "?history=inherited"),
    "tokenOp=mint&view=cardRow&history=inherited",
  );
  assertEquals(
    view.keepEcxHistory("", "history=inherited"),
    "history=inherited",
  );
  const q = "fileType=png&sortBy=DESC";
  assertStrictEquals(view.keepEcxHistory(q, "?sortBy=DESC"), q);
  assertStrictEquals(view.keepEcxHistory(q, new URLSearchParams()), q);
  assertStrictEquals(
    view.keepEcxHistory("history=inherited", "history=inherited"),
    "history=inherited",
  );
  assert(view.isBlockFloor(FLOOR));
  assert(!view.isBlockFloor(973728) && !view.isBlockFloor("973728"));
});

Deno.test({
  ...opts,
  name:
    "ecx: the native view adds block_index >= 973728 to every stamp-list query",
  async fn() {
    const stampFragment = StampRepository.buildFeedFragment({
      type: "all",
      ident: NON_SRC20_IDENTS as any,
      blockFloor: FLOOR,
    });
    assert(stampFragment.subquery.includes("st.block_index >= ?"));
    assert(stampFragment.params.includes(FORK));
    const tokenFragment = SRC20Repository.buildFeedFragment({
      blockFloor: FLOOR,
    });
    assert(tokenFragment.subquery.includes("src20.block_index >= ?"));
    assertEquals(tokenFragment.params, [FORK]);

    sql.length = 0;
    await ExplorerFeedRepository.getFeedPage({
      page: 1,
      limit: 60,
      type: "all",
      ident: NON_SRC20_IDENTS as any,
      blockFloor: FLOOR,
    });
    const feed = sql.splice(0);
    assertEquals(feed.length, 2);
    for (const q of feed) {
      assert(q.query.includes("st.block_index >= ?"), q.query);
      // Token rows follow the deploy block, not this stamp floor.
      assert(!q.query.includes("src20.block_index >= ?"), q.query);
    }

    await StampController.getStamps({
      page: 1,
      limit: 60,
      sortBy: "DESC",
      type: "all",
      ident: NON_SRC20_IDENTS as any,
      blockIdentifier: FLOOR,
      btcPrice: 1,
      btcPriceSource: "test",
    });
    const list = sql.splice(0).filter((q) =>
      /FROM\s+StampTableV4/.test(q.query)
    );
    assert(list.length >= 2, "data and count queries");
    for (const q of list) {
      assert(q.query.includes("st.block_index >= ?"), q.query);
      assert(q.params.includes(FORK));
    }

    // Exact-block lookups are untouched by the new form.
    await StampController.getStamps({
      blockIdentifier: 973800,
      btcPrice: 1,
      btcPriceSource: "test",
    });
    const exact = sql.splice(0).filter((q) =>
      /FROM\s+StampTableV4/.test(q.query)
    );
    assert(exact.every((q) => !q.query.includes("st.block_index >= ?")));
    assert(exact.some((q) => q.query.includes("st.block_index = ?")));

    await StampController.getHomePageData(1, "test", FLOOR).catch(() => null);
    const home = sql.splice(0).filter((q) =>
      /FROM\s+StampTableV4/.test(q.query) && !q.query.includes("st.stamp IN")
    );
    assert(home.length >= 3, "the three gallery categories");
    for (const q of home) assert(q.query.includes("st.block_index >= ?"));
  },
});

/** The history option selected in the pill selector. */
const currentOption = (html: string) => {
  const checked = html.match(
    /<input[^>]*value="(native|inherited)"[^>]*\schecked|<input[^>]*\schecked[^>]*value="(native|inherited)"/,
  );
  const value = checked?.[1] ?? checked?.[2];
  if (value === "native") return "ECX NATIVE";
  if (value === "inherited") return "INHERITED";
  return undefined;
};

const explorerData = (stamps: unknown[], ecxView: unknown) => ({
  stamps,
  page: 1,
  totalPages: 1,
  total: stamps.length,
  sortBy: "DESC",
  selectedTab: "all",
  filterBy: [],
  src20DataCard: { data: [], total: 0, page: 1, totalPages: 1 },
  section: "all",
  cardView: "cardVertical",
  ecxView,
});

Deno.test({
  ...opts,
  name: "ecx: an empty native explorer keeps the history switch",
  fn() {
    const url = new URL("https://ecx.stampchain.io/explorer?section=stamps");
    const native = ecxViewState(url, "native");
    clientChain.setClientChain(ECX_CHAIN);
    try {
      const empty = renderToString(
        h(ExplorerPage as any, { data: explorerData([], native), url }),
      );
      assert(empty.includes('aria-label="Stamp history"'));
      assert(empty.includes("ECX NATIVE"));
      assert(empty.includes(">INHERITED<"));
      assertEquals(currentOption(empty), "ECX NATIVE");
      assert(empty.includes("NO STAMPS OR TOKENS TO DISPLAY"));
      assert(!empty.includes("NO ECX-NATIVE"));
      assert(!empty.includes("VIEW INHERITED HISTORY"));

      const tipped = renderToString(
        h(ExplorerPage as any, {
          data: explorerData([], native),
          url,
          state: {
            chainLabel: {
              chain: "ecx",
              label: "ECX",
              height: 973_800,
              blockHash: TIP.block_hash,
            },
          },
        }),
      );
      assert(tipped.includes('aria-label="bitcoinBlock"'));
      assert(!tipped.includes("INDEXED BLOCK"));
      assert(!tipped.includes("UNAVAILABLE"));
      assert(tipped.includes("973,800"));
      assert(tipped.includes(`href="https://explorer.ecash.ninja/block/973800"`));
      assert(!tipped.includes("FORK BLOCK"));
      assert(!tipped.includes("TRANSACTIONS"));
      const missing = renderToString(
        h(ExplorerPage as any, {
          data: explorerData([], native),
          url,
          state: {
            chainLabel: {
              chain: "ecx",
              label: "ECX",
              height: null,
              blockHash: null,
            },
          },
        }),
      );
      assert(missing.includes(">N/A<"));
      assert(!missing.includes("UNAVAILABLE"));

      const inherited = renderToString(
        h(ExplorerPage as any, {
          data: explorerData([stamp], ecxViewState(url, "inherited")),
          url,
        }),
      );
      assertEquals(currentOption(inherited), "INHERITED");
      assert(!inherited.includes("NO ECX-NATIVE STAMPS"));
      assert(inherited.includes("ECX NATIVE"));

      const filtered = renderToString(
        h(ExplorerPage as any, {
          data: explorerData(
            [],
            ecxViewState(new URL(url.href + "&type=classic"), "native"),
          ),
          url,
        }),
      );
      assert(filtered.includes("NO STAMPS OR TOKENS TO DISPLAY"));
      assert(!filtered.includes("NO ECX-NATIVE STAMPS MATCH"));
    } finally {
      clientChain.setClientChain(null);
    }
  },
});

const ecxLabel = (height: number | null) => ({
  chain: "ecx" as const,
  label: "ECX",
  height,
  blockHash: height == null ? null : TIP.block_hash,
});

Deno.test({
  ...opts,
  name: "explorer pill: ECX uses the indexer label, Bitcoin uses stampchain",
  async fn() {
    clientChain.setClientChain(ECX_CHAIN);
    try {
      let reads = 0;
      const readIndexedHeight = () => {
        reads += 1;
        return Promise.resolve(900_000);
      };
      const labelled = {
        chainLabel: ecxLabel(973_800),
      };
      const ecx = await resolveExplorerIndexedBlock(labelled, {
        chain: "ecx",
        readIndexedHeight,
      });
      assertEquals(reads, 0);
      assertEquals(ecx, {
        height: 973_800,
        href: "https://explorer.ecash.ninja/block/973800",
      });
      const missing = await resolveExplorerIndexedBlock(
        { chainLabel: ecxLabel(null) },
        { chain: "ecx", readIndexedHeight },
      );
      assertEquals(reads, 0);
      assertEquals(missing, { height: null, href: null });

      const bitcoin = await resolveExplorerIndexedBlock(labelled, {
        chain: "bitcoin",
        readIndexedHeight,
      });
      assertEquals(reads, 1);
      assertEquals(bitcoin, {
        height: 900_000,
        href: "https://mempool.space/block/900000",
      });

      const failed = await resolveExplorerIndexedBlock(labelled, {
        chain: "bitcoin",
        readIndexedHeight: () => Promise.reject(new Error("down")),
      });
      assertEquals(failed, { height: null, href: null });

      const started = Date.now();
      const late = await resolveExplorerIndexedBlock(undefined, {
        chain: "bitcoin",
        budgetMs: 30,
        readIndexedHeight: () => new Promise<number | null>(() => {}),
      });
      assertEquals(late, { height: null, href: null });
      assert(Date.now() - started < 500);
    } finally {
      clientChain.setClientChain(null);
    }
  },
});

Deno.test({
  ...opts,
  name: "bitcoin: explorer pill shows the passed confirmed block",
  fn() {
    const url = new URL("https://stampchain.io/explorer");
    clientChain.setClientChain(ECX_CHAIN);
    try {
      const html = renderToString(
        h(ExplorerPage as any, {
          data: {
            stamps: [stamp],
            page: 1,
            totalPages: 1,
            total: 1,
            sortBy: "DESC",
            selectedTab: "all",
            filterBy: [],
            src20DataCard: { data: [], total: 0, page: 1, totalPages: 1 },
            section: "all",
            cardView: "cardVertical",
            indexedBlock: {
              height: 900_000,
              href: "https://mempool.space/block/900000",
            },
          },
          url,
          state: { chainLabel: ecxLabel(973_800) },
        }),
      );
      assert(html.includes('aria-label="bitcoinBlock"'));
      assert(html.includes("900,000"));
      assert(html.includes('href="https://mempool.space/block/900000"'));
      assert(!html.includes("explorer.ecash.ninja"));
      assert(!html.includes("973,800"));
    } finally {
      clientChain.setClientChain(null);
    }
  },
});

Deno.test({
  ...opts,
  name: "ecx: home shows eSTAMPS by Stampchain",
  fn() {
    const url = new URL("https://ecx.stampchain.io/");
    clientChain.setClientChain(ECX_CHAIN);
    try {
      const empty = normalize(renderToString(
        h(Home as any, { data: { ecxView: ecxViewState(url, "native") }, url }),
      ));
      assert(empty.includes(">e</span>STAMPS"));
      assert(empty.includes("by Stampchain"));
      assert(empty.includes("from-color-neutral-950/95"));
      assert(!empty.includes("estamps-hero"));
      assert(empty.includes("ECX-native stamps start at block 973,728."));
      assert(!empty.includes("BECAUSE SATS DON'T EXIST"));
      assert(empty.includes("NO STAMP CREATIONS AVAILABLE"));
      assert(empty.includes("LATEST CREATIONS"));
      assert(!empty.includes("NO ECX-NATIVE"));
      assert(empty.includes('aria-label="Stamp history"'));
      assert(empty.includes("INHERITED"));
      assert(!empty.includes("GET STAMPING"));
      assert(!empty.includes("LISTINGS"));
      assert(!empty.includes("RECENT SALES"));
      assert(!empty.includes("SRC-20 TOKENS"));
      assert(!empty.includes('href="/marketplace"'));
      assert(!empty.includes('href="/faq"'));

      const inherited = normalize(renderToString(
        h(Home as any, {
          data: {
            stamps_art: [stamp],
            ecxView: ecxViewState(url, "inherited"),
          },
          url,
        }),
      ));
      assert(!inherited.includes("NO ECX-NATIVE STAMPS"));
      assert(inherited.includes("LATEST CREATIONS"));
      assert(!inherited.includes("GET STAMPING"));
      assert(!inherited.includes("LISTINGS"));
      assert(!inherited.includes('href="/marketplace"'));
      assertEquals(currentOption(inherited), "INHERITED");
      assert(!/ECX Stamps/.test(empty + inherited));
      // "Bitcoin Stamps" only as Stampchain's protocol history.
      assert(
        empty.includes(
          "eSTAMPS is built and run by Stampchain, the team behind the Bitcoin Stamps protocol.",
        ),
      );
      assert(!empty.includes("trade Bitcoin Stamps"));
    } finally {
      clientChain.setClientChain(null);
    }
  },
});

/* ===== ECX: UPDATE ANNOUNCEMENT ===== */
Deno.test("ecx: update announcement omits value ranking and names neither Bitcoin nor a price", () => {
  const ecx = notificationUpdateMessage("ecx");
  assertStrictEquals(ecx, NOTIFICATION_UPDATE_MESSAGE_ECX);
  assert(!ecx.includes("or by value"));
  assert(!/bitcoin|price/i.test(ecx), ecx);
  assert(/https:\/\/ecx\.stampchain\.io\/leaderboard\//.test(ecx));
  clientChain.setClientChain(ECX_CHAIN);
  try {
    assertStrictEquals(notificationUpdateMessage(), ecx);
  } finally {
    clientChain.setClientChain(null);
  }
  assert(NOTIFICATION_UPDATE_MESSAGE.includes("or by value"));
  assertStrictEquals(
    notificationUpdateMessage("bitcoin"),
    NOTIFICATION_UPDATE_MESSAGE,
  );
});

/** hrefs in `html` whose path ECX gates. Query and hash are ignored. */
function gatedHrefs(html: string): string[] {
  const found: string[] = [];
  for (const match of html.matchAll(/href="([^"]*)"/g)) {
    const href = match[1] ?? "";
    const path = href.split(/[?#]/)[0] ?? href;
    if (path.startsWith("/") && isEcxGatedPath(path)) found.push(href);
  }
  return found;
}

Deno.test({
  ...opts,
  name: "ecx: header, footer, about and create drop the omitted pages",
  fn() {
    clientChain.setClientChain(ECX_CHAIN);
    try {
      const header = renderToString(h(Header, { chain: ECX_CHAIN }));
      const footer = renderToString(h(Footer, {}));
      const about = renderToString(h(AboutPage, {} as never));
      const create = renderToString(
        h(CreateStampHeader, { active: "classic" }),
      );
      assertEquals(gatedHrefs(header + footer + about + create), []);
      assert(header.includes('href="/create/classic"'));
      assert(header.includes('href="/leaderboard"'));
      assert(header.includes('href="/explorer"'));
      assert(!header.includes('href="/marketplace"'));
      assert(!header.includes('href="/collection"'));
      assert(!header.includes('href="/src20"'));
      assert(!header.includes("/create/posh"));
      assert(!header.includes("/create/recursive"));
      assert(!header.includes('aria-label="Search"'));
      assert(!header.includes("BITNAME"));
      assert(!header.includes(">POSH<"));
      assert(!header.includes(">RECURSIVE<"));
      assert(!footer.includes("RESOURCES"));
      assert(!footer.includes('href="/media"'));
      assert(!footer.includes('href="/howto"'));
      assert(!footer.includes('href="/faq"'));
      assert(!footer.includes('href="/about#donate"'));
      assert(!footer.includes(PRESS_KIT_URL));
      assert(!footer.includes(DOCS_URL));
      assert(footer.includes('href="/about"'));
      assert(footer.includes('href="/about#contact"'));
      assert(footer.includes('href="/termsofservice"'));
      assert(about.includes(">CONTACT<"));
      assert(!about.includes("bc1qe5sz3mt4a3e57n8e39pprval4qe0xdrkzew203"));
      assert(create.includes(">STAMP<"));
      assert(!create.includes(">CLASSIC<"));
      assert(!create.includes(">POSH<"));
      assert(!create.includes(">RECURSIVE<"));
    } finally {
      clientChain.setClientChain(null);
    }
  },
});

Deno.test("bitcoin: create selector still offers classic, posh and recursive", () => {
  clientChain.setClientChain(null);
  const html = renderToString(h(CreateStampHeader, { active: "classic" }));
  assert(html.includes(">CLASSIC<"));
  assert(html.includes(">POSH<"));
  assert(html.includes(">RECURSIVE<"));
  assert(!html.includes(">STAMP<"));
});

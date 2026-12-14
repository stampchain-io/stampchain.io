/**
 * Env-dependent chain labelling cases: routes/_middleware.ts and
 * routes/_app.tsx read CHAIN from the process environment, so these run in a
 * child `deno test` started by tests/unit/chainLabelling.test.tsx with a
 * clean env. Never run this file inside the parallel unit suite, and never
 * set CHAIN in-process: parallel test files share one environment.
 */
import { assert, assertEquals, assertStrictEquals } from "@std/assert";
import { h } from "preact";
import { renderToString } from "preact-render-to-string";
import {
  baseline,
  db,
  opts,
  renderApp,
  renderLinks,
  TIP,
} from "./chainCases.tsx";

const { default: App } = await import("../../../routes/_app.tsx");
const { handler: rootMiddleware } = await import(
  "../../../routes/_middleware.ts"
);
const { handler: sitemapHandler } = await import(
  "../../../routes/sitemap.xml.ts"
);
const { MetaTags } = await import("$components/layout/MetaTags.tsx");
const { getPageMetadata } = await import("$lib/utils/pageMetadata.ts");
const { brandPageMetadata } = await import("$lib/utils/chain/brand.ts");
const clientChain = await import("$lib/utils/chain/clientChain.ts");
const { ApiResponseUtil } = await import(
  "$lib/utils/api/responses/apiResponseUtil.ts"
);
const label = await import("$server/services/chain/chainLabel.ts");
const { formatAmounts, renderAmountComponents } = await import(
  "./amountCases.tsx"
);
const amountBaseline = JSON.parse(
  await Deno.readTextFile(
    new URL("./bitcoinAmountsBaseline.json", import.meta.url),
  ),
);

const CHAIN = Deno.env.get("CHAIN");
const isEcx = CHAIN === "ecx";
const mode = `CHAIN ${CHAIN ?? "unset"}`;

async function sitemapXml(): Promise<string> {
  const get = sitemapHandler.GET;
  if (!get) throw new Error("sitemap has no GET");
  const res = await get(
    new Request("http://localhost/sitemap.xml"),
    { state: {} } as never,
  );
  return await res.text();
}

async function pageThrough(path: string): Promise<{
  status: number;
  nextCalled: boolean;
  notFound: boolean;
  timing: string | null;
}> {
  let nextCalled = false;
  let notFound = false;
  const ctx = {
    state: {},
    next: () => {
      nextCalled = true;
      return Promise.resolve(new Response("ok", { status: 200 }));
    },
    renderNotFound: () => {
      notFound = true;
      return Promise.resolve(new Response("missing", { status: 404 }));
    },
  };
  const res = await rootMiddleware(
    new Request(`http://localhost${path}`),
    ctx as never,
  );
  return {
    status: res.status,
    nextCalled,
    notFound,
    timing: res.headers.get("Server-Timing"),
  };
}

if (!isEcx) {
  Deno.test({
    ...opts,
    name:
      `${mode}: metadata, MetaTags, _app and explorer links match pre-ECX bytes`,
    async fn() {
      const metadata: Record<string, unknown> = {};
      for (const p of Object.keys(baseline.metadata)) {
        metadata[p] = brandPageMetadata(getPageMetadata(p), p, "bitcoin");
      }
      assertEquals(metadata, baseline.metadata);
      assertEquals({
        default: renderToString(h(MetaTags, {})),
        home: renderToString(
          h(MetaTags, {
            ...getPageMetadata("/"),
            canonicalUrl: "https://stampchain.io/",
            ogUrl: "https://stampchain.io/",
          }),
        ),
        stamp: renderToString(
          h(MetaTags, {
            title: "x",
            skipImage: true,
            skipTitle: true,
            skipDescription: true,
            skipOgMeta: true,
          }),
        ),
      }, baseline.metaTags);
      for (const p of Object.keys(baseline.app)) {
        assertEquals(renderApp(App, p), baseline.app[p], `_app ${p}`);
      }
      assertEquals(await renderLinks(), baseline.links);
      assertEquals(await formatAmounts(), amountBaseline.helpers);
      assertEquals(await renderAmountComponents(), amountBaseline.components);
      assertEquals(clientChain.getClientChain(), null);
    },
  });

  Deno.test({
    ...opts,
    name: `${mode}: /api responses pass through the middleware untouched`,
    async fn() {
      const before = db.queries;
      for (
        const res of [
          ApiResponseUtil.success({ ok: true }),
          ApiResponseUtil.badRequest("nope"),
          ApiResponseUtil.notFound("missing"),
        ]
      ) {
        const headersBefore = [...res.headers.entries()];
        for (const path of ["/api/v2/stamps", "/api/v2/no-such-route"]) {
          const out = await rootMiddleware(
            new Request(`http://localhost${path}`),
            { state: {}, next: () => Promise.resolve(res) } as any,
          );
          assertStrictEquals(out, res);
        }
        assertEquals([...res.headers.entries()], headersBefore);
      }
      assertEquals(db.queries, before, "no tip lookup on Bitcoin");
    },
  });

  Deno.test({
    ...opts,
    name: `${mode}: page middleware sets no chain state`,
    async fn() {
      const ctx: any = {
        state: {},
        next: () => Promise.resolve(new Response("x")),
      };
      await rootMiddleware(new Request("http://localhost/explorer"), ctx);
      assert(!("chainLabel" in ctx.state));
      assertEquals(clientChain.getClientChain(), null);
    },
  });

  Deno.test({
    ...opts,
    name: `${mode}: gated pages stay reachable and stay in the sitemap`,
    async fn() {
      const market = await pageThrough("/marketplace");
      assert(market.nextCalled);
      assert(!market.notFound);
      assertEquals(market.status, 200);
      const xml = await sitemapXml();
      for (
        const path of [
          "/marketplace",
          "/leaderboard",
          "/howto",
          "/howto/stamp",
          "/create/posh",
          "/faq",
          "/media",
          "/explorer",
          "/create/classic",
          "/about",
        ]
      ) {
        assert(xml.includes(`https://stampchain.io${path}</loc>`), path);
      }
    },
  });
} else {
  Deno.test({
    ...opts,
    name: `${mode}: root middleware labels /api responses, matched or not`,
    async fn() {
      for (const path of ["/api/v2/stamps", "/api/v2/no-such-route"]) {
        const res = await rootMiddleware(
          new Request(`http://localhost${path}`),
          {
            state: {},
            next: () => Promise.resolve(ApiResponseUtil.success({ ok: 1 })),
          } as any,
        );
        assertEquals(res.headers.get("X-Chain"), "ecx");
        assertEquals(res.headers.get("X-Chain-Height"), "973800");
        assertEquals(res.headers.get("X-Chain-Block-Hash"), TIP.block_hash);
      }
      // /s/ and /content/ serve stamp content, not API responses
      const raw = new Response("x");
      const content = await rootMiddleware(
        new Request("http://localhost/content/abc"),
        { state: {}, next: () => Promise.resolve(raw) } as any,
      );
      assertStrictEquals(content, raw);
    },
  });

  Deno.test({
    ...opts,
    name:
      `${mode}: page middleware hands _app the label and publishes the client chain`,
    async fn() {
      const ctx: any = {
        state: {},
        next: () => Promise.resolve(new Response("x")),
      };
      await rootMiddleware(new Request("http://localhost/explorer"), ctx);
      assertEquals(ctx.state.chainLabel, {
        chain: "ecx",
        label: "ECX",
        height: 973_800,
        blockHash: TIP.block_hash,
      });
      assertEquals(clientChain.getClientChain(), {
        CHAIN: "ecx",
        EXPLORER_BASE_URL: "https://ecx.example/",
        ECX_FIRST_STAMP: 1_507_458,
      });
      // skipAppLayout routes render no header, so no lookup is needed
      const direct: any = {
        state: {},
        next: () => Promise.resolve(new Response("x")),
      };
      await rootMiddleware(new Request("http://localhost/s/abc"), direct);
      assert(!("chainLabel" in direct.state));
      clientChain.setClientChain(null);
    },
  });

  Deno.test({
    ...opts,
    name: `${mode}: the shell shows the eSTAMPS brand and no chain strip`,
    async fn() {
      const chainLabel = await label.getChainLabel();
      clientChain.setClientChain(null);
      for (const path of ["/", "/explorer", "/create"]) {
        const html = renderApp(App, path, { chainLabel });
        assert(html.includes('data-chain="ecx"'), path);
        assert(!html.includes("data-chain-height"), path);
        assert(!html.includes("data-chain-block-hash"), path);
        assert(!html.includes("INDEXED BLOCK"), path);
        assert(!html.includes("FORK BLOCK"), path);
        assert(!html.includes("TRANSACTIONS NOT OPEN YET"), path);
        assert(!html.includes("TRANSACTIONS OPEN"), path);
        assert(!html.includes("data-chain-status"), path);
        assert(!html.includes("estamps-banner"), path);
        assert(html.includes("e</span>STAMPS"), path);
        assert(
          html.includes('class="estamps-attribution">by Stampchain</span>'),
          path,
        );
        assert(!html.includes("STAMP</span>CHAIN"), path);
        assert(!/ECX STAMPS|ECX Stamps/.test(html), path);
        assert(html.includes("IMMORTALISED ART STORED ON ECX"), path);
        assert(!html.includes("STORED ON BITCOIN"), path);
      }
      // _app passed the chain to the Header island as a prop (Fresh
      // serialises it for the browser); Header published it while rendering.
      assertEquals(clientChain.getClientChain(), {
        CHAIN: "ecx",
        EXPLORER_BASE_URL: "https://ecx.example/",
        ECX_FIRST_STAMP: 1_507_458,
      });
      clientChain.setClientChain(null);
    },
  });

  Deno.test({
    ...opts,
    name: `${mode}: gated pages 404 and leave the sitemap; details stay`,
    async fn() {
      try {
        for (const path of ["/marketplace", "/howto/buy", "/src20", "/faq"]) {
          const gated = await pageThrough(path);
          assert(!gated.nextCalled, path);
          assert(gated.notFound, path);
          assertEquals(gated.status, 404, path);
          assert(gated.timing?.includes("total"), path);
        }
        for (
          const path of ["/leaderboard", "/src20/PEPE", "/collection/posh", "/create/classic"]
        ) {
          const open = await pageThrough(path);
          assert(open.nextCalled, path);
          assert(!open.notFound, path);
          assertEquals(open.status, 200, path);
        }
        const xml = await sitemapXml();
        const origin = "https://ecx.stampchain.io";
        for (
          const path of [
            "/",
            "/explorer",
            "/leaderboard",
            "/create/classic",
            "/about",
          ]
        ) {
          assert(xml.includes(`${origin}${path}</loc>`), path);
        }
        for (
          const path of [
            "/marketplace",
            "/collection",
            "/src20",
            "/create/posh",
            "/create/recursive",
            "/media",
            "/faq",
            "/howto",
            "/howto/stamp",
          ]
        ) {
          assert(!xml.includes(`${origin}${path}</loc>`), path);
        }
      } finally {
        clientChain.setClientChain(null);
      }
    },
  });
}

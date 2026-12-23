/**
 * Missing SRC-20 token stats must read as unknown (null), not zero.
 *
 * Regression seen live on ecx.stampchain.io (2026-12-05): IRONB and BTC
 * reported holders 0 / total_minted "0" / progress "0" because the
 * src20_token_stats and src20_market_data rows were absent and the queries
 * COALESCEd them to 0, while the balance snapshot for IRONB listed 13,219
 * holders. On stampchain.io IRONB rows showed progress 100.65 next to a
 * mint_status of 100.
 */
import { assertEquals, assertRejects } from "@std/assert";
import { BigFloat } from "bigfloat/mod.ts";
import { SRC20Repository } from "$server/database/src20Repository.ts";
import { SRC20QueryService } from "$server/services/src20/queryService.ts";
import { dbManager } from "$server/database/databaseManager.ts";

const MAX = new BigFloat("21000000");

function fakeDb(rows: Record<string, unknown>[], seen: string[] = []) {
  return {
    executeQueryWithCache: (query: string) => {
      seen.push(query);
      return Promise.resolve({ rows });
    },
  } as unknown as typeof dbManager;
}

async function withDb<T>(db: typeof dbManager, fn: () => Promise<T>) {
  SRC20Repository.setDatabase(db);
  try {
    return await fn();
  } finally {
    SRC20Repository.setDatabase(dbManager);
  }
}

/* ===== resolveMintStats ===== */
Deno.test("resolveMintStats: stats missing but mints exist -> unknown", () => {
  assertEquals(
    SRC20Repository.resolveMintStats({
      max_supply: MAX,
      total_minted: null,
      holders: null,
      total_mints: 1,
    }),
    { total_minted: null, progress: null, holders: null },
  );
});

Deno.test("resolveMintStats: stats missing and no mints -> truthful zero", () => {
  assertEquals(
    SRC20Repository.resolveMintStats({
      max_supply: MAX,
      total_minted: undefined,
      holders: undefined,
      total_mints: 0,
    }),
    { total_minted: "0", progress: "0", holders: 0 },
  );
});

Deno.test("resolveMintStats: over-counted total_minted clamps progress at 100", () => {
  const out = SRC20Repository.resolveMintStats({
    max_supply: MAX,
    total_minted: "21136333",
    holders: 13215,
    total_mints: 1,
  });
  assertEquals(out.progress, "100");
  assertEquals(out.holders, 13215);
  assertEquals(out.total_minted, "21136333");
});

Deno.test("resolveMintStats: normal half-minted token", () => {
  const out = SRC20Repository.resolveMintStats({
    max_supply: MAX,
    total_minted: "10500000",
    holders: "100",
    total_mints: 10500,
  });
  assertEquals(parseFloat(out.progress!), 50);
  assertEquals(out.holders, 100);
});

/* ===== fetchSrc20MintProgress ===== */
Deno.test("fetchSrc20MintProgress: ECX-style missing stats row returns nulls", async () => {
  const seen: string[] = [];
  const result = await withDb(
    fakeDb([{
      max: "21000000",
      deci: 18,
      lim: "21000000",
      tx_hash:
        "3ec214967dea72d00e541b37b61cae105adf4a4b2359a9f0966b4c2edae5c15d",
      tick: "ironb",
      total_minted: null,
      holders_count: null,
      stats_updated_at: null,
      total_mints: 1,
      stamp_url: null,
    }], seen),
    () => SRC20Repository.fetchSrc20MintProgress("IRONB"),
  );
  assertEquals(result.total_minted, null);
  assertEquals(result.progress, null);
  assertEquals(result.holders, null);
  assertEquals(result.total_mints, 1);
  assertEquals(seen[0].includes("COALESCE(stats.total_minted, 0)"), false);
});

Deno.test("checkMintedOut: refuses when supply is unknown instead of assuming 0", async () => {
  await withDb(
    fakeDb([{
      max: "21000000",
      deci: 18,
      lim: "21000000",
      tx_hash: "ab".repeat(32),
      tick: "ironb",
      total_minted: null,
      holders_count: null,
      total_mints: 1,
    }]),
    () =>
      assertRejects(
        () => SRC20QueryService.checkMintedOut("IRONB", "1000"),
        Error,
        "not available",
      ),
  );
});

Deno.test("checkMintedOut: still works when stats are present", async () => {
  const out = await withDb(
    fakeDb([{
      max: "21000000",
      deci: 18,
      lim: "21000000",
      tx_hash: "ab".repeat(32),
      tick: "ironb",
      total_minted: "21000000",
      holders_count: 13602,
      total_mints: 1,
    }]),
    () => SRC20QueryService.checkMintedOut("IRONB", "1"),
  );
  assertEquals(out.minted_out, true);
});

/* ===== getValidSrc20TxFromDb SQL ===== */
Deno.test("getValidSrc20TxFromDb: market stats are not coalesced to 0 and progress is clamped", async () => {
  const seen: string[] = [];
  await withDb(
    fakeDb([], seen),
    () =>
      SRC20Repository.getValidSrc20TxFromDb({
        tick: "IRONB",
        limit: 1,
        page: 1,
      }),
  );
  const sql = seen[0];
  assertEquals(sql.includes("COALESCE(smd.holder_count, 0) as holders"), false);
  assertEquals(
    sql.includes("COALESCE(smd.total_minted, 0) as minted_amt"),
    false,
  );
  assertEquals(sql.includes("smd.holder_count as holders"), true);
  assertEquals(
    sql.includes("LEAST(smd.progress_percentage, 100) as progress"),
    true,
  );
});

/* ===== tick page (fetchSrc20TickPageData) ===== */
Deno.test("tick page: unknown total_minted keeps null and holder shares are not NaN", async () => {
  const { Src20Controller } = await import(
    "$server/controller/src20Controller.ts"
  );
  const { SRC20Service } = await import("$server/services/src20/index.ts");
  const Q = SRC20Service.QueryService as any;
  const C = Src20Controller as any;
  const saved = {
    bal: C.handleSrc20BalanceRequest,
    mint: Q.fetchSrc20MintProgress,
    all: Q.fetchAllSrc20DataForTick,
    mkt: Q.getSRC20MarketData,
  };
  C.handleSrc20BalanceRequest = () =>
    Promise.resolve({
      last_block: 986869,
      total: 2,
      data: [
        { address: "a", tick: "ironb", amt: "750.000000000000000000" },
        { address: "b", tick: "ironb", amt: "250.000000000000000000" },
      ],
    });
  Q.fetchSrc20MintProgress = () =>
    Promise.resolve({
      max_supply: "21000000",
      total_minted: null,
      limit: "21000000",
      total_mints: 1,
      progress: null,
      decimals: 18,
      holders: null,
      tx_hash: "ab".repeat(32),
    });
  Q.fetchAllSrc20DataForTick = () =>
    Promise.resolve({
      deployment: { tick: "ironb" },
      total_mints: 1,
      total_transfers: 5,
    });
  Q.getSRC20MarketData = () => Promise.resolve(null);
  try {
    const page = await Src20Controller.fetchSrc20TickPageData("ironb");
    assertEquals(page.mint_status.total_minted, null);
    assertEquals(page.mint_status.progress, null);
    // Shares fall back to the sum of balances (1000): 75% / 25%, never NaN.
    assertEquals(page.holders.map((h: any) => h.percentage), [
      "75.00",
      "25.00",
    ]);
  } finally {
    C.handleSrc20BalanceRequest = saved.bal;
    Q.fetchSrc20MintProgress = saved.mint;
    Q.fetchAllSrc20DataForTick = saved.all;
    Q.getSRC20MarketData = saved.mkt;
  }
});

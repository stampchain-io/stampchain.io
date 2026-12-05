/**
 * SRC-20 image URLs must use the active chain's public origin.
 *
 * Regression: server/utils/src20ImageUrl.ts hardcoded https://stampchain.io,
 * so ECX API responses (ecx.stampchain.io) pointed `stamp_url`/`deploy_img`
 * at the Bitcoin site, which has no image for an ECX-only transaction.
 *
 * Nothing here sets Deno.env (parallel test files share it). The chain env
 * is swapped with setChainEnvForTesting, which is per test worker.
 */
import { assertEquals } from "@std/assert";
import { setChainEnvForTesting } from "$server/services/chain/chainProfile.ts";
import {
  buildSrc20StampUrl,
  getSrc20ImageBaseUrl,
} from "$server/utils/src20ImageUrl.ts";
import { SRC20Repository } from "$server/database/src20Repository.ts";
import { dbManager } from "$server/database/databaseManager.ts";

const env = (vars: Record<string, string>) => ({
  get: (k: string) => vars[k],
});

// A synthetic ECX-only deploy: this hash does not exist on Bitcoin, so a
// stampchain.io URL for it can never resolve to the right image.
const ECX_ONLY_DEPLOY_TX = "ec".repeat(32);
const ECX_ONLY_TICK = "ecxonly";

function withChain(
  vars: Record<string, string>,
  fn: () => void | Promise<void>,
) {
  const restore = setChainEnvForTesting(env(vars));
  return Promise.resolve(fn()).finally(restore);
}

Deno.test("src20 image origin: Bitcoin stays on stampchain.io", () =>
  withChain({}, () => {
    assertEquals(getSrc20ImageBaseUrl(), "https://stampchain.io");
    assertEquals(
      buildSrc20StampUrl(ECX_ONLY_DEPLOY_TX),
      `https://stampchain.io/stamps/${ECX_ONLY_DEPLOY_TX}.svg`,
    );
  }));

Deno.test("src20 image origin: ECX uses APP_DOMAIN", () =>
  withChain({ CHAIN: "ecx", APP_DOMAIN: "ecx.example.test" }, () => {
    assertEquals(getSrc20ImageBaseUrl(), "https://ecx.example.test");
    assertEquals(
      buildSrc20StampUrl(ECX_ONLY_DEPLOY_TX),
      `https://ecx.example.test/stamps/${ECX_ONLY_DEPLOY_TX}.svg`,
    );
  }));

Deno.test("src20 image origin: ECX without APP_DOMAIN falls back to ecx.stampchain.io", () =>
  withChain({ CHAIN: "ecx" }, () => {
    assertEquals(
      buildSrc20StampUrl(ECX_ONLY_DEPLOY_TX),
      `https://ecx.stampchain.io/stamps/${ECX_ONLY_DEPLOY_TX}.svg`,
    );
  }));

Deno.test("src20 image origin: missing hash stays undefined on every chain", () =>
  withChain({ CHAIN: "ecx" }, () => {
    assertEquals(buildSrc20StampUrl(undefined), undefined);
    assertEquals(buildSrc20StampUrl(null), undefined);
    assertEquals(buildSrc20StampUrl(""), undefined);
  }));

Deno.test("src20 balance: ECX-only record gets an ECX deploy_img", () =>
  withChain({ CHAIN: "ecx", APP_DOMAIN: "ecx.stampchain.io" }, async () => {
    const fakeDb = {
      executeQueryWithCache: (query: string) => {
        if (query.includes("SELECT address, p, tick, amt")) {
          return Promise.resolve({
            rows: [{
              address: "bc1qecxonlyholder0000000000000000000000000",
              p: "SRC-20",
              tick: ECX_ONLY_TICK,
              amt: "1239",
              block_time: "2026-12-01T00:00:00.000Z",
              last_update: 986000,
            }],
          });
        }
        // Deploy lookup inside getValidSrc20TxFromDb
        return Promise.resolve({
          rows: [{
            tick: ECX_ONLY_TICK,
            tx_hash: ECX_ONLY_DEPLOY_TX,
            op: "DEPLOY",
          }],
        });
      },
    };
    SRC20Repository.setDatabase(fakeDb as unknown as typeof dbManager);
    try {
      const rows = await SRC20Repository.getSrc20BalanceFromDb({
        address: "bc1qecxonlyholder0000000000000000000000000",
      });
      assertEquals(rows.length, 1);
      assertEquals(rows[0].deploy_tx, ECX_ONLY_DEPLOY_TX);
      assertEquals(
        rows[0].deploy_img,
        `https://ecx.stampchain.io/stamps/${ECX_ONLY_DEPLOY_TX}.svg`,
      );
    } finally {
      SRC20Repository.setDatabase(dbManager);
    }
  }));

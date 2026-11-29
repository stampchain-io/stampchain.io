/**
 * ECX broadcast gate: assertBroadcastAllowed, the browser broadcaster in
 * lib/utils/bitcoin/minting/broadcast.ts (which hands ECX transactions to the
 * server) and the /config chain field.
 *
 * No test writes Deno.env, which the parallel workers share.
 */
import {
  assert,
  assertEquals,
  assertInstanceOf,
  assertRejects,
  assertThrows,
} from "@std/assert";
import { restore, stub } from "@std/testing@1.0.14/mock";
import * as bitcoin from "bitcoinjs-lib";
import {
  assertBroadcastAllowed,
  BroadcastRefusedError,
  ECX_REPLAY_LOCKTIME,
  SEQUENCE_FINAL,
  SEQUENCE_RBF,
  setChainEnvForTesting,
} from "$server/services/chain/chainProfile.ts";
import { getClientConfig } from "$server/config/config.ts";
import {
  broadcastTransaction,
  ECX_BROADCAST_PATH,
  ECX_BROWSER_BROADCAST_REFUSED,
  getPageChain,
} from "$lib/utils/minting/broadcast.ts";

const TXID = "ab".repeat(32);
function txHex(locktime: number, sequence: number): string {
  const tx = new bitcoin.Transaction();
  tx.version = 2;
  tx.addInput(new Uint8Array(32).fill(0x11), 0, sequence);
  const script = new Uint8Array(22);
  script[1] = 20;
  tx.addOutput(script, 5_000n);
  tx.locktime = locktime;
  return tx.toHex();
}

const PROTECTED = txHex(ECX_REPLAY_LOCKTIME, SEQUENCE_RBF);
const UNPROTECTED = txHex(0, SEQUENCE_FINAL);

/**
 * Run fn with the gate reading `vars` instead of the process env. Deno.env is
 * process-wide and shared by the parallel test workers, so setting CHAIN there
 * would leak into other files; the chainProfile seam is per worker. Restored
 * in finally.
 */
async function withEnv(
  vars: Record<string, string | undefined>,
  fn: () => Promise<void> | void,
) {
  const restoreEnv = setChainEnvForTesting({ get: (k: string) => vars[k] });
  try {
    await fn();
  } finally {
    restoreEnv();
  }
}

// ---------------------------------------------------------------- helper

Deno.test("assertBroadcastAllowed: bitcoin never blocks and never parses", () => {
  const env = (vars: Record<string, string>) => ({
    get: (k: string) => vars[k],
  });
  assertBroadcastAllowed("not-hex-at-all", env({}));
  assertBroadcastAllowed(UNPROTECTED, env({ CHAIN: "bitcoin" }));
  assertBroadcastAllowed(
    UNPROTECTED,
    env({ CHAIN: "bitcoin", ECX_BROADCAST_ENABLED: "false" }),
  );
});

Deno.test("assertBroadcastAllowed: ecx flag must be exactly true", () => {
  for (const flag of [undefined, "false", "TRUE", "1", "yes", ""]) {
    const env = {
      get: (
        k: string,
      ) => (k === "CHAIN"
        ? "ecx"
        : k === "ECX_BROADCAST_ENABLED"
        ? flag
        : undefined),
    };
    const err = assertThrows(
      () => assertBroadcastAllowed(PROTECTED, env),
      BroadcastRefusedError,
    );
    assertEquals(err.status, 403);
    assertEquals(err.reason, "broadcast_disabled");
  }
});

Deno.test("assertBroadcastAllowed: ecx enabled checks the replay marker", () => {
  const env = {
    get: (k: string) =>
      ({ CHAIN: "ecx", ECX_BROADCAST_ENABLED: "true" } as Record<
        string,
        string
      >)[k],
  };
  assertBroadcastAllowed(PROTECTED, env);
  const missing = assertThrows(
    () => assertBroadcastAllowed(UNPROTECTED, env),
    BroadcastRefusedError,
  );
  assertEquals([missing.status, missing.reason], [
    400,
    "replay_marker_missing",
  ]);
  const allFinal = assertThrows(
    () =>
      assertBroadcastAllowed(txHex(ECX_REPLAY_LOCKTIME, SEQUENCE_FINAL), env),
    BroadcastRefusedError,
  );
  assertEquals(allFinal.status, 400);
  const garbage = assertThrows(
    () => assertBroadcastAllowed("deadbeef", env),
    BroadcastRefusedError,
  );
  assertEquals([garbage.status, garbage.reason], [400, "invalid_transaction"]);
});

Deno.test("assertBroadcastAllowed reads Deno.env at call time", async () => {
  // In a child process: Deno.env is shared with the parallel test workers, and
  // CHAIN=ecx visible there even briefly makes modules that read it at import
  // (lib/constants/serverConstants.ts) throw in another file.
  const code = `
    const { assertBroadcastAllowed } = await import("./server/services/chain/chainProfile.ts");
    const hex = ${JSON.stringify(PROTECTED)};
    const outcome = () => { try { assertBroadcastAllowed(hex); return "allowed"; } catch (e) { return e.status; } };
    const off = outcome();
    Deno.env.set("ECX_BROADCAST_ENABLED", "true");
    console.log(JSON.stringify({ off, on: outcome() }));`;
  const out = await new Deno.Command(Deno.execPath(), {
    args: ["eval", "--no-check", code],
    cwd: new URL("../..", import.meta.url).pathname,
    env: { HOME: Deno.env.get("HOME") ?? "", NO_COLOR: "1", CHAIN: "ecx" },
    clearEnv: true,
    stdout: "piped",
    stderr: "piped",
  }).output();
  const text = new TextDecoder().decode(out.stdout) +
    new TextDecoder().decode(out.stderr);
  assertEquals(out.code, 0, text);
  const last = text.trim().split("\n").filter((l) => l.startsWith("{")).pop();
  assertEquals(JSON.parse(last ?? "null"), { off: 403, on: "allowed" });
});

// ------------------------------------------------------------ /config field

Deno.test("getClientConfig: no CHAIN key under bitcoin, CHAIN=ecx under ecx", async () => {
  for (const chain of [undefined, "bitcoin"]) {
    await withEnv({ CHAIN: chain }, () => {
      assertEquals(Object.keys(getClientConfig()), [
        "MINTING_SERVICE_FEE",
        "MINTING_SERVICE_FEE_ADDRESS",
        "DEBUG_NAMESPACES",
        "IS_DEBUG_ENABLED",
      ]);
    });
  }
  await withEnv({ CHAIN: "ecx" }, () => {
    assertEquals(getClientConfig().CHAIN, "ecx");
  });
});

// ------------------------------- site: browser broadcastTransaction (phantom)

/** Fake <html data-chain> and fetch; returns the URLs fetch was called with. */
async function withBrowser(
  chain: string | undefined,
  fn: (calls: string[]) => Promise<void>,
) {
  const calls: string[] = [];
  const g = globalThis as Record<string, unknown>;
  const hadDocument = "document" in g;
  const savedDocument = g.document;
  g.document = {
    documentElement: { dataset: chain === undefined ? {} : { chain } },
  };
  stub(globalThis, "fetch", (input: string | URL | Request) => {
    calls.push(String(input));
    // The ECX hand-off route answers JSON; Bitcoin endpoints answer the txid.
    return Promise.resolve(
      String(input) === ECX_BROADCAST_PATH
        ? Response.json({ txid: TXID })
        : new Response(TXID, { status: 200 }),
    );
  });
  try {
    await fn(calls);
  } finally {
    restore();
    if (hadDocument) g.document = savedDocument;
    else delete g.document;
  }
}

Deno.test("broadcastTransaction: bitcoin page broadcasts exactly as before", async () => {
  await withBrowser(undefined, async (calls) => {
    assertEquals(getPageChain(), "bitcoin");
    assertEquals(await broadcastTransaction(UNPROTECTED), TXID);
    assertEquals(calls, ["https://mempool.space/api/tx"]);
  });
});

Deno.test("broadcastTransaction: ecx page hands off to the server route only", async () => {
  // The server's gate decides (an unmarked tx is refused there with 400);
  // the browser never sends either one to a Bitcoin endpoint.
  for (const hex of [PROTECTED, UNPROTECTED]) {
    await withBrowser("ecx", async (calls) => {
      assertEquals(getPageChain(), "ecx");
      assertEquals(await broadcastTransaction(hex), TXID);
      assertEquals(calls, [ECX_BROADCAST_PATH]);
    });
  }
});

Deno.test("broadcastTransaction: ecx page refuses when the server has no ECX route (404)", async () => {
  await withBrowser("ecx", async (calls) => {
    restore();
    stub(globalThis, "fetch", (input: string | URL | Request) => {
      calls.push(String(input));
      return Promise.resolve(
        Response.json({ error: "Resource not found" }, { status: 404 }),
      );
    });
    await assertRejects(
      () => broadcastTransaction(PROTECTED),
      Error,
      ECX_BROWSER_BROADCAST_REFUSED,
    );
    assertEquals(calls, [ECX_BROADCAST_PATH]);
  });
});

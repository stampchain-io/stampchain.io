/**
 * trx/stampattach: an inputs_set UTXO must pay the request's address.
 */
import { assertEquals, assertNotEquals } from "@std/assert";
import { stub } from "@std/testing/mock";
import * as bitcoin from "bitcoinjs-lib";
import { Buffer } from "node:buffer";

(globalThis as any).__mockDbManager ??= {
  getCacheValue: () => Promise.resolve(null),
  setCacheValue: () => Promise.resolve(),
  handleCache: (_k: string, fetch: () => Promise<unknown>) => fetch(),
};
const { handler } = await import("$routes/api/v2/trx/stampattach.ts");
const { CommonUTXOService } = await import(
  "$server/services/utxo/commonUtxoService.ts"
);

const OWNER = "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq";
const OTHER = "bc1qzxszplp8v7w0jc89dlrqyct9staqlhwxzy7lkq";
const TXID = "dd".repeat(32);
const scriptOf = (a: string) =>
  Buffer.from(bitcoin.address.toOutputScript(a, bitcoin.networks.bitcoin))
    .toString("hex");

async function attach(utxoPaysTo: string) {
  const lookup = stub(
    CommonUTXOService.prototype,
    "getSpecificUTXO",
    () =>
      Promise.resolve({ script: scriptOf(utxoPaysTo), value: 10_000 }) as any,
  );
  const blockFetch = stub(
    globalThis,
    "fetch",
    () => Promise.resolve(new Response("{}", { status: 503 })),
  );
  try {
    const res = await (handler as any).POST(
      new Request("http://localhost/api/v2/trx/stampattach", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          address: OWNER,
          identifier: "A1234567890123456789",
          quantity: 1,
          inputs_set: `${TXID}:0`,
          options: { satsPerVB: 2 },
        }),
      }),
      {} as any,
    );
    return { status: res.status, body: await res.json() };
  } finally {
    blockFetch.restore();
    lookup.restore();
  }
}

Deno.test({
  name: "stampattach: an inputs_set UTXO paying another address is a 400",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { status, body } = await attach(OTHER);
    assertEquals(status, 400);
    assertEquals(
      body.error,
      "inputs_set UTXO does not belong to the provided address",
    );
  },
});

Deno.test({
  name: "stampattach: the caller's own inputs_set UTXO passes the check",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { body } = await attach(OWNER);
    assertNotEquals(
      body.error,
      "inputs_set UTXO does not belong to the provided address",
    );
    assertNotEquals(
      body.error,
      "inputs_set UTXO could not be found or is already spent",
    );
  },
});

/**
 * Caller-supplied service fees: only negative, fractional or absurdly large
 * values are refused; what our own forms send keeps working.
 */
import { assertEquals } from "@std/assert";
import { stub } from "@std/testing/mock";
import {
  MAX_SERVICE_FEE_SATS,
  serviceFeeInputError,
} from "$server/services/validation/serviceFeeInput.ts";

(globalThis as any).__mockDbManager ??= {
  getCacheValue: () => Promise.resolve(null),
  setCacheValue: () => Promise.resolve(),
  handleCache: (_k: string, fetch: () => Promise<unknown>) => fetch(),
};

Deno.test("serviceFeeInputError: accepted values", () => {
  for (
    const v of [
      undefined,
      null,
      0,
      2500,
      "2500",
      " 2500 ",
      "0",
      42000,
      MAX_SERVICE_FEE_SATS,
      "",
      "abc",
    ]
  ) assertEquals(serviceFeeInputError(v), null, String(v));
});

Deno.test("serviceFeeInputError: refused values", () => {
  for (
    const v of [
      -1,
      "-1",
      1.5,
      "2500.5",
      MAX_SERVICE_FEE_SATS + 1,
      "1e12",
      Infinity,
    ]
  ) assertEquals(typeof serviceFeeInputError(v), "string", String(v));
});

const { handler } = await import("$routes/api/v2/fairmint/compose.ts");

async function fairmintDryRun(service_fee: unknown) {
  const f = stub(globalThis, "fetch", (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    const result = url.includes("/compose/")
      ? { rawtransaction: "00" }
      : [{ price: 0, status: "open" }];
    return Promise.resolve(
      new Response(JSON.stringify({ result }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
  });
  try {
    const res = await (handler as any).POST(
      new Request("http://localhost/api/v2/fairmint/compose", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          address: "bc1qzxszplp8v7w0jc89dlrqyct9staqlhwxzy7lkq",
          asset: "FREEMINT",
          satsPerVB: 2,
          service_fee,
          dryRun: true,
        }),
      }),
      {} as any,
    );
    return { status: res.status, body: await res.json() };
  } finally {
    f.restore();
  }
}

Deno.test({
  name: "fairmint compose: the form's string service fee still works",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { status, body } = await fairmintDryRun("2500");
    assertEquals(status, 200, JSON.stringify(body));
    assertEquals(body.service_fee, 2500);
  },
});

Deno.test({
  name: "fairmint compose: a fractional service fee is a 400",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { status } = await fairmintDryRun(10.5);
    assertEquals(status, 400);
  },
});

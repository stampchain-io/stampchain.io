/**
 * The buy, donate and fairmint forms send the chosen fee rate as sat/vB
 * (options.satsPerVB). Rates under 1 sat/vB must reach the build unchanged.
 */
import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";

(globalThis as any).__mockDbManager ??= {
  getCacheValue: () => Promise.resolve(null),
  setCacheValue: () => Promise.resolve(),
  handleCache: (_k: string, fetch: () => Promise<unknown>) => fetch(),
};
const { handler } = await import("$routes/api/v2/fairmint/compose.ts");

Deno.test({
  name: "fairmint compose: the form's options.satsPerVB of 0.5 is used as is",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const { restore, stub } = await import("@std/testing/mock");
    stub(globalThis, "fetch", (input: string | URL | Request) => {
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
      const req = new Request("http://localhost/api/v2/fairmint/compose", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          address: "bc1qzxszplp8v7w0jc89dlrqyct9staqlhwxzy7lkq",
          asset: "FREEMINT",
          options: { satsPerVB: 0.5 },
          dryRun: true,
        }),
      });
      const res = await (handler as any).POST(req, {} as any);
      const body = await res.json();
      assertEquals(res.status, 200, JSON.stringify(body));
      assertEquals(body.feeDetails.effectiveFeeRate, 0.5);
    } finally {
      restore();
    }
  },
});

Deno.test("buy, donate and fairmint forms send the fee rate as satsPerVB", async () => {
  const root = fromFileUrl(new URL("../../", import.meta.url));
  for (
    const file of [
      "islands/modal/tool/StampBuyTool.tsx",
      "islands/modal/tool/BTCDonateTool.tsx",
      "client/hooks/useFairmintForm.ts",
    ]
  ) {
    const src = await Deno.readTextFile(root + file);
    assertEquals(src.includes("fee_per_kb"), false, `${file} sends fee_per_kb`);
    assertEquals(src.includes("satsPerVB"), true, `${file} lacks satsPerVB`);
  }
});

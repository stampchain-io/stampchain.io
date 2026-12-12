// POST /api/v2/olga/estimate: a file over the Counterparty stamp size limit
// is a 400 with the reason, not a 500.

import { assertEquals, assertStringIncludes } from "@std/assert";
import { handler } from "$routes/api/v2/olga/estimate.ts";
import { MAX_CP_STAMP_FILE_BYTES } from "$lib/utils/bitcoin/minting/olga/olgaSizeLimits.ts";

function fileOf(bytes: number): string {
  const data = new Uint8Array(bytes).fill(0x61);
  let binary = "";
  for (let i = 0; i < data.length; i += 0x8000) {
    binary += String.fromCharCode(...data.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function estimate(bytes: number): Promise<Response> {
  const req = new Request("http://localhost/api/v2/olga/estimate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      filename: "t.png",
      file: fileOf(bytes),
      satsPerVB: 2,
      qty: "1",
      isPoshStamp: false,
    }),
  });
  // deno-lint-ignore no-explicit-any
  return await (handler as any).POST(req, {} as any);
}

Deno.test("estimate: a file one byte over the limit is a 400 that says why", async () => {
  const res = await estimate(MAX_CP_STAMP_FILE_BYTES + 1);
  assertEquals(res.status, 400);
  assertStringIncludes(await res.text(), `${MAX_CP_STAMP_FILE_BYTES} bytes`);
});

Deno.test("estimate: a file at the limit is estimated", async () => {
  const res = await estimate(MAX_CP_STAMP_FILE_BYTES);
  assertEquals(res.status, 200);
  const body = await res.json();
  assertEquals(body.file_info.cip33_addresses_count, 2_320);
});

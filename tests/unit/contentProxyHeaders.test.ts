/**
 * ordinals.com / arweave.net proxies: bytes and content type pass through
 * unchanged, with a sandbox policy, nosniff and a size limit.
 */
import { assert, assertEquals } from "@std/assert";
import { stub } from "@std/testing/mock";
import { handler as ordinals } from "$routes/api/proxy/ordinals/[...path].ts";
import { handler as arweave } from "$routes/api/proxy/arweave/[...path].ts";
import {
  PROXY_MAX_BYTES,
  readUpstreamBody,
} from "$server/services/proxy/externalContentProxy.ts";

const PNG = new Uint8Array([
  0x89,
  0x50,
  0x4e,
  0x47,
  0x0d,
  0x0a,
  0x1a,
  0x0a,
  1,
  2,
  3,
]);

async function call(
  route: typeof ordinals,
  upstream: () => Response,
): Promise<Response> {
  const f = stub(globalThis, "fetch", () => Promise.resolve(upstream()));
  try {
    return await route(new Request("http://localhost/x"), {
      params: { path: "abc" },
    } as any);
  } finally {
    f.restore();
  }
}

for (
  const [name, route] of [["ordinals", ordinals], ["arweave", arweave]] as const
) {
  Deno.test(`${name} proxy: image passes through unchanged, with headers`, async () => {
    const res = await call(
      route,
      () => new Response(PNG, { headers: { "content-type": "image/png" } }),
    );
    assertEquals(res.status, 200);
    assertEquals(res.headers.get("content-type"), "image/png");
    assertEquals(new Uint8Array(await res.arrayBuffer()), PNG);
    assert(res.headers.get("content-security-policy")!.includes("sandbox"));
    assertEquals(res.headers.get("x-content-type-options"), "nosniff");
  });

  Deno.test(`${name} proxy: declared size over the limit is refused`, async () => {
    const res = await call(route, () =>
      new Response("x", {
        headers: { "content-length": String(PROXY_MAX_BYTES + 1) },
      }));
    assertEquals(res.status, 502);
    await res.body?.cancel();
  });
}

Deno.test("readUpstreamBody: stops a stream that passes the limit", async () => {
  const big = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(new Uint8Array(6));
      c.enqueue(new Uint8Array(6));
      c.close();
    },
  });
  assertEquals(await readUpstreamBody(new Response(big), 10), null);
  const small = await readUpstreamBody(new Response(new Uint8Array(10)), 10);
  assertEquals(small?.byteLength, 10);
});

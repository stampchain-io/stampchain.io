/**
 * Shared limits and headers for the ordinals.com and arweave.net content
 * proxies. Proxied files are used as images inside stamps, so the headers
 * only matter when a file is opened as a document.
 */

/** Largest upstream file the proxies will pass on. */
export const PROXY_MAX_BYTES = 32 * 1024 * 1024;

export const PROXY_CONTENT_HEADERS = {
  "Content-Security-Policy": "default-src 'none'; connect-src 'self'; sandbox",
  "X-Content-Type-Options": "nosniff",
} as const;

/**
 * Reads an upstream body, stopping once it passes maxBytes. Returns null when
 * the file is larger than maxBytes.
 */
export async function readUpstreamBody(
  response: Response,
  maxBytes = PROXY_MAX_BYTES,
): Promise<Uint8Array | null> {
  const declared = Number(response.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await response.body?.cancel();
    return null;
  }
  if (!response.body) return new Uint8Array(0);

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

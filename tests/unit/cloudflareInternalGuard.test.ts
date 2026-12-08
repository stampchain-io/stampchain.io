import { assertEquals } from "@std/assert";
import { afterEach, beforeEach, describe, it } from "jsr:@std/testing@1.0.14/bdd";
import { CloudflareInternalGuard } from "$/server/services/security/cloudflareInternalGuard.ts";

// X-6 / H2: CF-Worker is not trusted; secrets are compared in constant time.

const ENV_KEYS = [
  "DENO_ENV",
  "INTERNAL_API_SECRET",
  "INTERNAL_API_KEY",
  "CF_ACCESS_CLIENT_ID",
  "CF_ACCESS_CLIENT_SECRET",
];

function check(headers: Record<string, string> = {}) {
  return CloudflareInternalGuard.requireInternalAccess(
    new Request("https://stampchain.io/api/internal/fee-security", { headers }),
  );
}

function assertDenied(result: Response | null) {
  assertEquals(result?.status, 403);
}

describe("CloudflareInternalGuard", () => {
  const saved: Record<string, string | undefined> = {};

  beforeEach(() => {
    for (const k of ENV_KEYS) saved[k] = Deno.env.get(k);
    Deno.env.set("DENO_ENV", "production");
    Deno.env.set("INTERNAL_API_SECRET", "internal-secret-abc");
    Deno.env.set("INTERNAL_API_KEY", "api-key-xyz");
    Deno.env.set("CF_ACCESS_CLIENT_ID", "cf-id-1");
    Deno.env.set("CF_ACCESS_CLIENT_SECRET", "cf-secret-1");
  });

  afterEach(() => {
    for (const k of ENV_KEYS) {
      saved[k] === undefined ? Deno.env.delete(k) : Deno.env.set(k, saved[k]!);
    }
  });

  it("allows a valid X-Internal-Secret", () => {
    assertEquals(check({ "X-Internal-Secret": "internal-secret-abc" }), null);
  });

  it("blocks a wrong or truncated X-Internal-Secret", () => {
    assertDenied(check({ "X-Internal-Secret": "internal-secret-abd" }));
    assertDenied(check({ "X-Internal-Secret": "internal-secret-ab" }));
  });

  it("allows a valid CF Access id + secret pair", () => {
    assertEquals(
      check({
        "CF-Access-Client-Id": "cf-id-1",
        "CF-Access-Client-Secret": "cf-secret-1",
      }),
      null,
    );
  });

  it("blocks a CF Access pair with one wrong part", () => {
    assertDenied(
      check({
        "CF-Access-Client-Id": "cf-id-1",
        "CF-Access-Client-Secret": "wrong",
      }),
    );
    assertDenied(check({ "CF-Access-Client-Id": "cf-id-1" }));
  });

  it("allows a valid X-API-Key", () => {
    assertEquals(check({ "X-API-Key": "api-key-xyz" }), null);
  });

  it("blocks a wrong X-API-Key", () => {
    assertDenied(check({ "X-API-Key": "api-key-xy" }));
  });

  it("does not trust CF-Worker: true", () => {
    assertDenied(check({ "CF-Worker": "true" }));
    assertDenied(check({ "CF-Worker": "stampchain.io" }));
  });

  it("does not trust Origin / Referer / X-Forwarded-Host", () => {
    assertDenied(
      check({
        "Origin": "https://stampchain.io",
        "Referer": "https://stampchain.io/",
        "X-Forwarded-Host": "stampchain.io",
        "CF-Ray": "abc",
        "CF-Connecting-IP": "1.2.3.4",
      }),
    );
  });

  it("fails closed when no secrets are configured", () => {
    for (const k of ENV_KEYS.slice(1)) Deno.env.delete(k);
    assertDenied(check());
    assertDenied(check({ "X-Internal-Secret": "" }));
    assertDenied(check({ "X-API-Key": "" }));
    assertDenied(
      check({ "CF-Access-Client-Id": "", "CF-Access-Client-Secret": "" }),
    );
  });
});

import { assertEquals } from "@std/assert";
import { afterEach, beforeEach, describe, it } from "jsr:@std/testing@1.0.14/bdd";
import { InternalApiFrontendGuard } from "$/server/services/security/internalApiFrontendGuard.ts";

// X-6 / U4: only a valid X-API-Key proves an internal caller. Origin,
// Referer, Host + browser User-Agent and X-Forwarded-Host are all
// client-controlled and must not open the guard.

const URL_ = "http://api.stampchain.io/api/internal/test";

function check(headers: Record<string, string> = {}, url = URL_) {
  return InternalApiFrontendGuard.requireInternalAccess(
    new Request(url, { headers }),
  );
}

function assertDenied(result: Response | null) {
  assertEquals(result?.status, 403);
}

describe("InternalApiFrontendGuard", () => {
  let savedEnv: string | undefined;
  let savedKey: string | undefined;

  beforeEach(() => {
    savedEnv = Deno.env.get("DENO_ENV");
    savedKey = Deno.env.get("INTERNAL_API_KEY");
    Deno.env.set("DENO_ENV", "production");
    Deno.env.set("INTERNAL_API_KEY", "test-api-key-123");
  });

  afterEach(() => {
    savedEnv === undefined
      ? Deno.env.delete("DENO_ENV")
      : Deno.env.set("DENO_ENV", savedEnv);
    savedKey === undefined
      ? Deno.env.delete("INTERNAL_API_KEY")
      : Deno.env.set("INTERNAL_API_KEY", savedKey);
  });

  describe("API key", () => {
    it("allows a valid API key", () => {
      assertEquals(check({ "X-API-Key": "test-api-key-123" }), null);
    });

    it("allows a valid API key whatever the Origin", () => {
      assertEquals(
        check({ "X-API-Key": "test-api-key-123", "Origin": "https://evil.com" }),
        null,
      );
    });

    it("blocks a wrong API key", () => {
      assertDenied(check({ "X-API-Key": "wrong-key" }));
    });

    it("blocks a prefix of the API key", () => {
      assertDenied(check({ "X-API-Key": "test-api-key-12" }));
    });

    it("blocks an empty API key", () => {
      assertDenied(check({ "X-API-Key": "" }));
    });

    it("blocks everything when INTERNAL_API_KEY is unset", () => {
      Deno.env.delete("INTERNAL_API_KEY");
      assertDenied(check({ "X-API-Key": "" }));
      assertDenied(check({ "X-API-Key": "anything" }));
    });

    it("blocks a request with no headers", () => {
      assertDenied(check());
    });
  });

  describe("spoofable headers are not proof of an internal caller", () => {
    it("blocks Origin: https://stampchain.io", () => {
      assertDenied(check({ "Origin": "https://stampchain.io" }));
    });

    it("blocks Origin: https://www.stampchain.io", () => {
      assertDenied(check({ "Origin": "https://www.stampchain.io" }));
    });

    it("blocks Origin: https://ecx.stampchain.io", () => {
      assertDenied(check({ "Origin": "https://ecx.stampchain.io" }));
    });

    it("blocks a domain-only Origin", () => {
      assertDenied(check({ "Origin": "stampchain.io" }));
    });

    it("blocks a stampchain.io Referer", () => {
      assertDenied(check({ "Referer": "https://stampchain.io/some/page" }));
    });

    it("blocks Host + browser User-Agent + Accept", () => {
      assertDenied(
        check({
          "Host": "stampchain.io",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/91.0",
          "Accept": "application/json",
        }, "http://stampchain.io/api/internal/test"),
      );
    });

    it("blocks CF-Connecting-IP + CF-Ray + X-Forwarded-Host", () => {
      assertDenied(
        check({
          "CF-Connecting-IP": "1.2.3.4",
          "CF-Ray": "abc123",
          "X-Forwarded-Host": "stampchain.io",
        }),
      );
    });

    it("blocks a wrong API key even with a stampchain.io Origin", () => {
      assertDenied(
        check({ "X-API-Key": "wrong-key", "Origin": "https://stampchain.io" }),
      );
    });
  });
});

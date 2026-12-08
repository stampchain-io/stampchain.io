import { assertEquals } from "@std/assert";
import { afterEach, beforeEach, describe, it } from "jsr:@std/testing@1.0.14/bdd";
import { stub } from "@std/testing@1.0.14/mock";
import { handler } from "$/routes/api/internal/fee-security.ts";
import { FeeSecurityService } from "$server/services/fee/feeSecurityService.ts";
import { SecurityService } from "$server/services/security/securityService.ts";

// X-6 / U4: POST /api/internal/fee-security uses the same internal auth as
// GET (CloudflareInternalGuard). Origin + a CSRF token is no longer enough.

const ENV_KEYS = ["DENO_ENV", "INTERNAL_API_SECRET", "INTERNAL_API_KEY"];
const URL_ = "https://stampchain.io/api/internal/fee-security";

// deno-lint-ignore no-explicit-any
const ctx = {} as any;

function post(body: unknown, headers: Record<string, string> = {}) {
  return handler.POST!(
    new Request(URL_, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
    }),
    ctx,
  );
}

describe("fee-security route auth", () => {
  const saved: Record<string, string | undefined> = {};
  // deno-lint-ignore no-explicit-any
  let updateStub: any;
  // deno-lint-ignore no-explicit-any
  let clearStub: any;
  // deno-lint-ignore no-explicit-any
  let csrfStub: any;

  beforeEach(() => {
    for (const k of ENV_KEYS) saved[k] = Deno.env.get(k);
    Deno.env.set("DENO_ENV", "production");
    Deno.env.set("INTERNAL_API_SECRET", "internal-secret-abc");
    Deno.env.set("INTERNAL_API_KEY", "api-key-xyz");
    updateStub = stub(FeeSecurityService, "updateConfig", () => {});
    clearStub = stub(FeeSecurityService, "clearEvents", () => {});
    // A valid CSRF token must not be enough on its own.
    csrfStub = stub(
      SecurityService,
      "validateCSRFToken",
      () => Promise.resolve(true),
    );
  });

  afterEach(() => {
    updateStub.restore();
    clearStub.restore();
    csrfStub.restore();
    for (const k of ENV_KEYS) {
      saved[k] === undefined ? Deno.env.delete(k) : Deno.env.set(k, saved[k]!);
    }
  });

  it("rejects update-config with Origin + CSRF token but no internal secret", async () => {
    const res = await post(
      { action: "update-config", config: { minFeeRate: 1000 } },
      { "Origin": "https://stampchain.io", "X-CSRF-Token": "any.valid.token" },
    );
    assertEquals(res.status, 403);
    assertEquals(updateStub.calls.length, 0);
  });

  it("rejects clear-events from ecx.stampchain.io without a secret", async () => {
    const res = await post(
      { action: "clear-events" },
      { "Origin": "https://ecx.stampchain.io", "X-CSRF-Token": "t" },
    );
    assertEquals(res.status, 403);
    assertEquals(clearStub.calls.length, 0);
  });

  it("rejects CF-Worker: true", async () => {
    const res = await post({ action: "clear-events" }, { "CF-Worker": "true" });
    assertEquals(res.status, 403);
    assertEquals(clearStub.calls.length, 0);
  });

  it("rejects a wrong internal secret", async () => {
    const res = await post(
      { action: "update-config", config: { minFeeRate: 1 } },
      { "X-Internal-Secret": "internal-secret-abd" },
    );
    assertEquals(res.status, 403);
    assertEquals(updateStub.calls.length, 0);
  });

  it("accepts update-config with the internal secret (no CSRF needed)", async () => {
    const res = await post(
      { action: "update-config", config: { minFeeRate: 1 } },
      { "X-Internal-Secret": "internal-secret-abc" },
    );
    assertEquals(res.status, 200);
    assertEquals(updateStub.calls.length, 1);
  });

  it("accepts clear-events with the internal API key", async () => {
    const res = await post(
      { action: "clear-events" },
      { "X-API-Key": "api-key-xyz" },
    );
    assertEquals(res.status, 200);
    assertEquals(clearStub.calls.length, 1);
  });

  // Box Guard S-4: update-config input is validated; test-* is off in prod.
  for (
    const [label, config] of [
      ["an out-of-range minFeeRate", { minFeeRate: 1000 }],
      ["an unknown key", { minFeeRate: 2, evil: 1 }],
      ["a string value", { maxFeeRate: "1000" }],
      ["min >= max", { minFeeRate: 50, maxFeeRate: 40 }],
      ["an empty object", {}],
      ["an array", [1, 2]],
    ] as const
  ) {
    it(`rejects update-config with ${label} even with the secret`, async () => {
      const res = await post(
        { action: "update-config", config },
        { "X-Internal-Secret": "internal-secret-abc" },
      );
      assertEquals(res.status, 400);
      assertEquals(updateStub.calls.length, 0);
    });
  }

  for (const action of ["test-validation", "test-cache-poisoning"]) {
    it(`refuses ${action} in production even with the secret`, async () => {
      const res = await post(
        { action, feeData: { recommendedFee: 5 }, oldValue: 1, newValue: 2 },
        { "X-Internal-Secret": "internal-secret-abc" },
      );
      assertEquals(res.status, 403);
    });
  }

  it("GET still rejects an unauthenticated caller", async () => {
    const res = await handler.GET!(
      new Request(URL_, { headers: { "Origin": "https://stampchain.io" } }),
      ctx,
    );
    assertEquals(res.status, 403);
  });
});

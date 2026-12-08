import { assertEquals } from "@std/assert";
import { validateFeeSecurityConfigUpdate } from "$server/services/fee/feeSecurityConfigValidation.ts";

// X-6, Box Guard S-4: update-config input validation.

const DEFAULTS = {
  minFeeRate: 1,
  maxFeeRate: 1000,
  maxCacheAge: 86_400_000,
  suspiciousThreshold: 10,
  alertCooldown: 300_000,
};

Deno.test("accepts the defaults as a full update", () => {
  const r = validateFeeSecurityConfigUpdate({ ...DEFAULTS }, DEFAULTS);
  assertEquals(r, { ok: true, update: DEFAULTS });
});

Deno.test("accepts a partial in-range update", () => {
  const r = validateFeeSecurityConfigUpdate({ maxFeeRate: 2000 }, DEFAULTS);
  assertEquals(r, { ok: true, update: { maxFeeRate: 2000 } });
});

Deno.test("rejects the Dec 5 style bound change", () => {
  // min raised above the current max
  const r = validateFeeSecurityConfigUpdate({ minFeeRate: 1000 }, DEFAULTS);
  assertEquals(r.ok, false);
});

Deno.test("rejects bad shapes and values", () => {
  const bad: unknown[] = [
    null,
    undefined,
    "x",
    [],
    {},
    { foo: 1 },
    { __proto__: { minFeeRate: 1 } },
    { minFeeRate: 0 },
    { minFeeRate: Number.NaN },
    { maxFeeRate: Number.POSITIVE_INFINITY },
    { maxFeeRate: 10001 },
    { maxCacheAge: 1.5e6 + 0.5 },
    { maxCacheAge: 59_999 },
    { suspiciousThreshold: 0 },
    { alertCooldown: 3_600_001 },
    { minFeeRate: "1" },
    { minFeeRate: 10, maxFeeRate: 10 },
  ];
  for (const input of bad) {
    const r = validateFeeSecurityConfigUpdate(input, DEFAULTS);
    assertEquals(r.ok, false, `expected rejection for ${JSON.stringify(input)}`);
  }
});

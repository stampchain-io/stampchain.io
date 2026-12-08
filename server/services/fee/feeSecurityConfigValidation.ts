import type { FeeSecurityConfig } from "$server/services/fee/feeSecurityService.ts";

/**
 * Input validation for POST /api/internal/fee-security action=update-config
 * (X-6, Box Guard S-4).
 *
 * Only the five known keys are accepted, each must be a finite number inside
 * a fixed range, and the merged result must keep minFeeRate < maxFeeRate.
 * Anything else is rejected as a whole: nothing is partially applied.
 */
export const FEE_SECURITY_CONFIG_LIMITS: Record<
  keyof FeeSecurityConfig,
  { min: number; max: number; integer: boolean }
> = {
  minFeeRate: { min: 1, max: 100, integer: false },
  maxFeeRate: { min: 10, max: 10000, integer: false },
  maxCacheAge: { min: 60_000, max: 86_400_000, integer: true },
  suspiciousThreshold: { min: 1, max: 1000, integer: true },
  alertCooldown: { min: 1_000, max: 3_600_000, integer: true },
};

export type FeeSecurityConfigValidation =
  | { ok: true; update: Partial<FeeSecurityConfig> }
  | { ok: false; error: string };

export function validateFeeSecurityConfigUpdate(
  input: unknown,
  current: FeeSecurityConfig,
): FeeSecurityConfigValidation {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "config must be an object" };
  }
  const entries = Object.entries(input as Record<string, unknown>);
  if (entries.length === 0) {
    return { ok: false, error: "config is empty" };
  }

  const update: Partial<FeeSecurityConfig> = {};
  for (const [key, value] of entries) {
    if (!Object.hasOwn(FEE_SECURITY_CONFIG_LIMITS, key)) {
      return { ok: false, error: `unknown config key: ${key}` };
    }
    const limits = FEE_SECURITY_CONFIG_LIMITS[key as keyof FeeSecurityConfig];
    if (typeof value !== "number" || !Number.isFinite(value)) {
      return { ok: false, error: `${key} must be a finite number` };
    }
    if (limits.integer && !Number.isInteger(value)) {
      return { ok: false, error: `${key} must be an integer` };
    }
    if (value < limits.min || value > limits.max) {
      return {
        ok: false,
        error: `${key} must be between ${limits.min} and ${limits.max}`,
      };
    }
    update[key as keyof FeeSecurityConfig] = value;
  }

  const merged = { ...current, ...update };
  if (merged.minFeeRate >= merged.maxFeeRate) {
    return { ok: false, error: "minFeeRate must be below maxFeeRate" };
  }

  return { ok: true, update };
}

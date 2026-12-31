/**
 * Checks a caller-supplied service fee (sats). Our own forms send it as a
 * number or a numeric string. Only values that cannot be a real fee are
 * refused: negative, fractional, or more than MAX_SERVICE_FEE_SATS. Anything
 * else, including an absent value, is left to the route's existing handling.
 */
export const MAX_SERVICE_FEE_SATS = 100_000_000; // 1 BTC

export function serviceFeeInputError(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  let n: number;
  if (typeof value === "number") {
    n = value;
  } else if (typeof value === "string" && value.trim() !== "") {
    n = Number(value.trim());
  } else {
    return null;
  }
  if (Number.isNaN(n)) return null;
  if (n < 0) return "service_fee must not be negative";
  if (!Number.isFinite(n) || n > MAX_SERVICE_FEE_SATS) {
    return `service_fee must not exceed ${MAX_SERVICE_FEE_SATS} sats`;
  }
  if (!Number.isInteger(n)) {
    return "service_fee must be a whole number of sats";
  }
  return null;
}

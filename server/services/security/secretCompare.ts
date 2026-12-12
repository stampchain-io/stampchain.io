import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Constant-time comparison for shared secrets, API keys and tokens.
 *
 * Both values are hashed to fixed-length SHA-256 digests first, so the
 * comparison takes the same time whatever the input lengths are and the
 * length of the expected secret is not leaked. Fails closed: a missing or
 * empty value on either side never matches.
 */
export function secretsEqual(
  provided: string | null | undefined,
  expected: string | null | undefined,
): boolean {
  if (!provided || !expected) return false;
  const a = createHash("sha256").update(provided, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

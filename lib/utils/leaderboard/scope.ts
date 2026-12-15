/**
 * Chain scope for the leaderboard snapshot.
 * No environment reads, so tests can call it directly. Bitcoin keeps the
 * keys already in Redis; ECX uses its own so an inherited board is not served.
 */
import { ECX_FORK_BLOCK } from "$lib/utils/chain/ecxView.ts";
import type { ChainId } from "$server/services/chain/chainProfile.ts";

export interface LeaderboardScope {
  blockFrom: number | undefined;
  cacheKey: string;
  retryKey: string;
}

export function leaderboardScope(chain: ChainId): LeaderboardScope {
  if (chain === "ecx") {
    return {
      blockFrom: ECX_FORK_BLOCK,
      cacheKey: "btc:stamps:leaderboard:ecx:v1",
      retryKey: "btc:stamps:leaderboard:ecx:v1:escrow-retry",
    };
  }
  return {
    blockFrom: undefined,
    cacheKey: "btc:stamps:leaderboard:v1",
    retryKey: "btc:stamps:leaderboard:v1:escrow-retry",
  };
}

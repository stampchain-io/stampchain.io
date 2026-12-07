/**
 * SQL for the POSH stamp type, per chain.
 *
 * Bitcoin: a POSH stamp is a named (non-"A") Counterparty asset, and Bitcoin
 * Stamps numbers those negative. That condition is returned unchanged.
 *
 * ECX: the indexer runs with NO_CURSED_FROM_BLOCK set to the fork block, so
 * a named asset stamped on ECX gets a positive number. It is still POSH, so
 * on ECX the type also matches named assets from the fork block on.
 */
import { ECX_FORK_BLOCK } from "$lib/utils/chain/ecxView.ts";
import {
  type ChainId,
  getChainId,
} from "$server/services/chain/chainProfile.ts";

export function poshStampCondition(
  alias: string,
  chain: ChainId = getChainId(),
): string {
  const named = `${alias}.cpid NOT LIKE 'A%' AND ${alias}.ident = 'STAMP'`;
  if (chain !== "ecx") return `${alias}.stamp < 0 AND ${named}`;
  return `(${alias}.stamp < 0 OR ${alias}.block_index >= ${ECX_FORK_BLOCK}) AND ${named}`;
}

/**
 * Size limits for OLGA (CIP33) file data.
 *
 * The file sits in P2WSH outputs, 32 bytes each, after a hex length field.
 * The length field is 4 hex digits for files up to 65,535 bytes and grows
 * to 5 digits above that (the indexer reads both, btc_stamps >= 1.9.10).
 *
 * - SRC-20 data keeps the 4-digit field, so it stays at 65,535 bytes.
 * - Counterparty stamps are limited only by Bitcoin's standard transaction
 *   size: 100,000 vB. The builder checks the real transaction; the file
 *   ceiling below is the most that can fit with one input.
 */

/** Largest transaction Bitcoin Core relays by default (MAX_STANDARD_TX_WEIGHT / 4). */
export const MAX_STANDARD_TX_VSIZE = 100_000;

/** Largest file a 4-hex-digit length field can describe. Used for SRC-20. */
export const MAX_TWO_BYTE_LENGTH_FILE_BYTES = 0xffff;

/** One P2WSH output: 8 value + 1 script length + 34 script. */
const P2WSH_OUTPUT_VBYTES = 43;

/** File bytes carried by one P2WSH output. */
const BYTES_PER_OUTPUT = 32;

/**
 * Everything in a stamp mint except the data outputs, with one input:
 * version/locktime/counts and segwit marker (~11), one P2WPKH input (68),
 * the Counterparty OP_RETURN (up to ~90), change (31) and a service fee
 * output (31).
 */
const MINT_OVERHEAD_VBYTES = 231;

/** Most file bytes a Counterparty stamp can carry in a standard transaction. */
export const MAX_CP_STAMP_FILE_BYTES = (() => {
  const outputs = Math.floor(
    (MAX_STANDARD_TX_VSIZE - MINT_OVERHEAD_VBYTES) / P2WSH_OUTPUT_VBYTES,
  );
  // 5 hex digits of length = 2.5 bytes; round up.
  return outputs * BYTES_PER_OUTPUT - 3;
})();

/** Error for a built transaction that is over the standard size. */
export function nonStandardSizeMessage(vsize: number): string {
  return `This stamp needs a ${
    vsize.toLocaleString("en-US")
  } vB transaction; ` +
    `Bitcoin nodes only relay up to ${
      MAX_STANDARD_TX_VSIZE.toLocaleString("en-US")
    } vB. Use a smaller file, or a wallet with fewer, larger UTXOs.`;
}

/** Throw if a built mint transaction would not be relayed. */
export function assertStandardTxSize(vsize: number): void {
  if (vsize > MAX_STANDARD_TX_VSIZE) {
    throw new RangeError(nonStandardSizeMessage(vsize));
  }
}

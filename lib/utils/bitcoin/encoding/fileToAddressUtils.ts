import { Bech32Utils } from "$lib/utils/bitcoin/address/bech32Utils.ts";
import { MAX_TWO_BYTE_LENGTH_FILE_BYTES } from "$lib/utils/bitcoin/minting/olga/olgaSizeLimits.ts";

/**
 * Utilities for encoding files as Bitcoin addresses and decoding them back
 * Part of the CIP33 specification for Counterparty data embedding
 */
export class FileToAddressUtils {
  /**
   * Convert file hex data to array of P2WSH addresses
   * @param file_hex - Hex string of file data
   * @param network - "bitcoin" or "testnet"
   * @param maxBytes - Largest file to accept. Defaults to 65,535 bytes, the
   *   4-hex-digit length field that SRC-20 data must keep. Counterparty stamp
   *   mints pass FILE_SIZE_LIMITS.MAX_STAMP_SIZE; above 65,535 bytes the
   *   length is written with 5 hex digits, which the indexer reads (>= 1.9.10).
   * @returns Array of P2WSH addresses
   */
  static fileToAddresses(
    file_hex: string,
    network = "bitcoin",
    maxBytes: number = MAX_TWO_BYTE_LENGTH_FILE_BYTES,
  ): string[] {
    const byteLength = file_hex.length / 2;
    if (byteLength > maxBytes) {
      throw new RangeError(
        `File is ${byteLength} bytes; the most this data can hold is ${maxBytes} bytes.`,
      );
    }
    const file_size = byteLength.toString(16).padStart(4, "0");
    const hex = file_size + file_hex;

    // Break hex into 32 byte chunks (64 chars)
    const chunks = hex.match(/.{1,64}/g)!;
    const last = chunks.length - 1;
    chunks[last] = chunks[last].padEnd(64, "0");

    // Generate addresses from chunks
    const addresses: (string | undefined)[] = [];
    for (const element of chunks) {
      addresses.push(Bech32Utils.hexToBech32(element, network));
    }

    return addresses.filter((address): address is string =>
      address !== undefined
    );
  }

  /**
   * Convert array of P2WSH addresses back to original file hex
   * @param addresses - Array of P2WSH addresses
   * @returns Original file hex string
   */
  static addressesToHex(addresses: string[]): string {
    let recreated = "";
    for (const element of addresses) {
      recreated += Bech32Utils.bech32ToHex(element);
    }
    // Same rule as the indexer (btc_stamps index_core/cip33.py): use the
    // 4-digit length when only zero padding follows the file; otherwise try
    // a 5-digit (>= 0x10000) then 6-digit (>= 0x100000) length with the same
    // padding check; if nothing fits, keep the 4-digit reading.
    const legacyLength = parseInt(recreated.substring(0, 4), 16);
    const legacyEnd = 4 + legacyLength * 2;
    const legacy = recreated.substring(4, legacyEnd);
    const onlyZeros = (s: string) => /^0*$/.test(s);
    if (
      legacyEnd <= recreated.length && onlyZeros(recreated.substring(legacyEnd))
    ) {
      return legacy;
    }
    for (const [width, smallest] of [[5, 0x10000], [6, 0x100000]]) {
      if (recreated.length < width) break;
      const length = parseInt(recreated.substring(0, width), 16);
      const end = width + length * 2;
      if (
        length >= smallest && end <= recreated.length &&
        onlyZeros(recreated.substring(end))
      ) {
        return recreated.substring(width, end);
      }
    }
    return legacy;
  }
}

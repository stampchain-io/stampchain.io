import { Bech32Utils } from "$lib/utils/bitcoin/address/bech32Utils.ts";
import { FILE_SIZE_LIMITS } from "$lib/constants/mediaConstants.ts";

/**
 * Utilities for encoding files as Bitcoin addresses and decoding them back
 * Part of the CIP33 specification for Counterparty data embedding
 */
export class FileToAddressUtils {
  /**
   * Convert file hex data to array of P2WSH addresses
   * @param file_hex - Hex string of file data
   * @param network - "bitcoin" or "testnet"
   * @returns Array of P2WSH addresses
   */
  static fileToAddresses(file_hex: string, network = "bitcoin"): string[] {
    const byteLength = file_hex.length / 2;
    // The length is written as 2 bytes; anything larger would write a 5-digit
    // field, shift every following byte by half a byte, and the indexer would
    // store a few KB of scrambled data as the stamp.
    if (byteLength > FILE_SIZE_LIMITS.MAX_STAMP_SIZE) {
      throw new RangeError(
        `File is ${byteLength} bytes; the most a stamp can hold is ${FILE_SIZE_LIMITS.MAX_STAMP_SIZE} bytes.`,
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
    let recr_size: string | number = recreated.substring(0, 4);
    recr_size = parseInt(recr_size, 16);
    const recr_file = recreated.substring(4, 4 + recr_size * 2);
    return recr_file;
  }
}

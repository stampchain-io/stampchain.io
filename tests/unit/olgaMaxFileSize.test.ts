// OLGA (CIP33) writes the file length in 2 bytes, so 65,535 bytes is the
// largest file a stamp can hold. A 65,536-byte file used to pass the 64 * 1024
// check and was encoded with a 5-digit length, which the indexer decoded as a
// few KB of scrambled data.

import { assertEquals, assertThrows } from "@std/assert";
import { FileToAddressUtils } from "$lib/utils/bitcoin/encoding/fileToAddressUtils.ts";
import { Bech32Utils } from "$lib/utils/bitcoin/address/bech32Utils.ts";
import { FILE_SIZE_LIMITS } from "$lib/constants/mediaConstants.ts";
import {
  MAX_STAMP_FILE_BYTES,
  validateStampFile,
} from "$lib/utils/stamps/mintHelpers.ts";

/** Decode the encoded outputs the way the indexer does: 2-byte length, then that many bytes. */
function indexerDecode(addresses: string[]): string {
  const raw = addresses.map((a) => Bech32Utils.bech32ToHex(a)).join("");
  const length = parseInt(raw.slice(0, 4), 16);
  return raw.slice(4, 4 + length * 2);
}

Deno.test("the stamp file limit is the largest 2-byte length", () => {
  assertEquals(FILE_SIZE_LIMITS.MAX_STAMP_SIZE, 65_535);
  assertEquals(MAX_STAMP_FILE_BYTES, 65_535);
});

Deno.test("a 65,535-byte file survives encoding intact", () => {
  const fileHex = "ab".repeat(65_535);
  const addresses = FileToAddressUtils.fileToAddresses(fileHex);

  assertEquals(Bech32Utils.bech32ToHex(addresses[0]).slice(0, 4), "ffff");
  assertEquals(indexerDecode(addresses), fileHex);
});

Deno.test("the encoder refuses a 65,536-byte file", () => {
  assertThrows(
    () => FileToAddressUtils.fileToAddresses("ab".repeat(65_536)),
    RangeError,
    "65535 bytes",
  );
});

Deno.test("the upload check accepts 65,535 bytes and rejects 65,536", () => {
  assertEquals(
    validateStampFile({ name: "a.png", size: 65_535 }).isValid,
    true,
  );
  const tooBig = validateStampFile({ name: "a.png", size: 65_536 });
  assertEquals(tooBig.isValid, false);
  assertEquals(tooBig.error?.includes("65,535 bytes"), true);
});

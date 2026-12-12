// OLGA (CIP33) file size limits.
//
// - SRC-20 data keeps the 4-hex-digit length field: at most 65,535 bytes.
// - Counterparty stamps are limited only by Bitcoin's 100,000 vB standard
//   transaction size. Above 65,535 bytes the length is written with 5 hex
//   digits, which the indexer reads since btc_stamps 1.9.10.

import { assertEquals, assertThrows } from "@std/assert";
import { FileToAddressUtils } from "$lib/utils/bitcoin/encoding/fileToAddressUtils.ts";
import { Bech32Utils } from "$lib/utils/bitcoin/address/bech32Utils.ts";
import { FILE_SIZE_LIMITS } from "$lib/constants/mediaConstants.ts";
import {
  assertStandardTxSize,
  MAX_CP_STAMP_FILE_BYTES,
  MAX_STANDARD_TX_VSIZE,
  MAX_TWO_BYTE_LENGTH_FILE_BYTES,
} from "$lib/utils/bitcoin/minting/olga/olgaSizeLimits.ts";
import {
  MAX_STAMP_FILE_BYTES,
  MAX_STAMP_FILE_LABEL,
  validateStampFile,
} from "$lib/utils/stamps/mintHelpers.ts";

const raw = (addresses: string[]) =>
  addresses.map((a) => Bech32Utils.bech32ToHex(a)).join("");

Deno.test("limits: SRC-20 keeps 65,535; Counterparty stamps get what fits in 100,000 vB", () => {
  assertEquals(MAX_TWO_BYTE_LENGTH_FILE_BYTES, 65_535);
  assertEquals(MAX_STANDARD_TX_VSIZE, 100_000);
  // floor((100,000 - 231) / 43) = 2,320 outputs x 32 bytes - 3 length bytes
  assertEquals(MAX_CP_STAMP_FILE_BYTES, 74_237);
  assertEquals(FILE_SIZE_LIMITS.MAX_STAMP_SIZE, MAX_CP_STAMP_FILE_BYTES);
  assertEquals(MAX_STAMP_FILE_BYTES, MAX_CP_STAMP_FILE_BYTES);
  assertEquals(MAX_STAMP_FILE_LABEL, "72KB");
});

Deno.test("the default (SRC-20) encoder still refuses 65,536 bytes", () => {
  assertThrows(
    () => FileToAddressUtils.fileToAddresses("ab".repeat(65_536)),
    RangeError,
    "65535 bytes",
  );
  const ok = FileToAddressUtils.fileToAddresses("ab".repeat(65_535));
  assertEquals(raw(ok).slice(0, 4), "ffff");
});

Deno.test("a Counterparty stamp over 65,535 bytes gets a 5-digit length and round-trips", () => {
  for (const size of [65_536, 74_000, MAX_CP_STAMP_FILE_BYTES]) {
    const fileHex = "ab".repeat(size - 1) + "cd";
    const addresses = FileToAddressUtils.fileToAddresses(
      fileHex,
      "bitcoin",
      FILE_SIZE_LIMITS.MAX_STAMP_SIZE,
    );
    assertEquals(raw(addresses).slice(0, 5), size.toString(16));
    assertEquals(FileToAddressUtils.addressesToHex(addresses), fileHex);
  }
});

Deno.test("the largest Counterparty stamp fits in 2,320 outputs", () => {
  const addresses = FileToAddressUtils.fileToAddresses(
    "00".repeat(MAX_CP_STAMP_FILE_BYTES),
    "bitcoin",
    FILE_SIZE_LIMITS.MAX_STAMP_SIZE,
  );
  assertEquals(addresses.length, 2_320);
  assertThrows(
    () =>
      FileToAddressUtils.fileToAddresses(
        "00".repeat(MAX_CP_STAMP_FILE_BYTES + 1),
        "bitcoin",
        FILE_SIZE_LIMITS.MAX_STAMP_SIZE,
      ),
    RangeError,
  );
});

Deno.test("the decoder keeps reading files that end in zero bytes with the 4-digit length", () => {
  // A small file whose last bytes are 0x00: the 4-digit reading must win.
  const fileHex = "89504e47" + "00".repeat(40);
  const addresses = FileToAddressUtils.fileToAddresses(fileHex);
  assertEquals(FileToAddressUtils.addressesToHex(addresses), fileHex);
});

Deno.test("the upload check follows the transaction-size limit", () => {
  assertEquals(validateStampFile({ name: "a.png", size: 74_000 }).isValid, true);
  assertEquals(
    validateStampFile({ name: "a.png", size: MAX_CP_STAMP_FILE_BYTES }).isValid,
    true,
  );
  const tooBig = validateStampFile({
    name: "a.png",
    size: MAX_CP_STAMP_FILE_BYTES + 1,
  });
  assertEquals(tooBig.isValid, false);
  assertEquals(tooBig.error?.includes("74,237 bytes"), true);
});

Deno.test("a built transaction over 100,000 vB is refused", () => {
  assertStandardTxSize(99_613); // the ECX 74,000-byte PNG mint
  assertStandardTxSize(100_000);
  assertThrows(() => assertStandardTxSize(100_001), RangeError, "100,000 vB");
});

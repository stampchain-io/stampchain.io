/**
 * Addresses and UTXOs placed in Counterparty request paths.
 */
import { assertEquals, assertThrows } from "@std/assert";
import {
  xcpAddressPath,
  xcpUtxoPath,
} from "$server/services/counterpartyApiService.ts";

const TXID = "e94be2793462692ca8fea3a54dd90ff4b18735196a2bc426382c11959533c8ca";

Deno.test("xcpAddressPath: real addresses pass through unchanged", () => {
  for (
    const a of [
      "bc1qkqqre5xuqk60xtt93j297zgg7t6x0ul7gwjmv4",
      "1F1V1z8CoUvy7wJzDEDho9XEZqXPb9c9QW",
      "bc1qtest",
    ]
  ) assertEquals(xcpAddressPath(a), a);
});

Deno.test("xcpAddressPath: path characters are escaped", () => {
  assertEquals(xcpAddressPath("a/b?c#d"), "a%2Fb%3Fc%23d");
  assertEquals(xcpAddressPath("../x"), "..%2Fx");
});

Deno.test("xcpUtxoPath: txid:vout is kept, colon included", () => {
  assertEquals(xcpUtxoPath(`${TXID}:0`), `${TXID}:0`);
  assertEquals(
    xcpUtxoPath(`${TXID.toUpperCase()}:12`),
    `${TXID.toUpperCase()}:12`,
  );
});

Deno.test("xcpUtxoPath: anything else is refused", () => {
  for (
    const u of [
      "",
      TXID,
      `${TXID}:`,
      `${TXID}:1/x`,
      `${TXID.slice(1)}:0`,
      `${TXID}:-1`,
      `../${TXID}:0`,
    ]
  ) assertThrows(() => xcpUtxoPath(u));
});

// The top file-size bucket follows the Counterparty stamp limit (74,237
// bytes), and old "32kb-64kb" links still select it.

import { assertEquals } from "@std/assert";
import {
  LEGACY_FILESIZE_32_TO_64,
  parseStampFilesize,
  STAMP_FILESIZES,
} from "$constants";

Deno.test("the top bucket is 32KB-72KB", () => {
  assertEquals(STAMP_FILESIZES.KB_32_TO_72, "32kb-72kb");
});

Deno.test("old 32kb-64kb links map to the 32KB-72KB bucket", () => {
  assertEquals(parseStampFilesize(LEGACY_FILESIZE_32_TO_64), "32kb-72kb");
  assertEquals(parseStampFilesize("32kb-64kb"), "32kb-72kb");
});

Deno.test("other fileSize values pass through unchanged", () => {
  assertEquals(parseStampFilesize("32kb-72kb"), "32kb-72kb");
  assertEquals(parseStampFilesize("<1kb"), "<1kb");
  assertEquals(parseStampFilesize("custom"), "custom");
  assertEquals(parseStampFilesize(null), null);
  assertEquals(parseStampFilesize(""), null);
});

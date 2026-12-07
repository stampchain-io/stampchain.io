/**
 * ECX numbers every stamp positively from the fork block (the indexer runs
 * with NO_CURSED_FROM_BLOCK), so a named-asset stamp created on ECX is POSH
 * with a positive number. Bitcoin's type rules must stay exactly as they are.
 */
import { assertEquals } from "@std/assert";
import { ECX_FORK_BLOCK, stampTypeLabel } from "$lib/utils/chain/ecxView.ts";
import { estampNumber } from "$lib/utils/chain/brand.ts";
import { poshStampCondition } from "$server/services/chain/stampTypeSql.ts";

Deno.test("posh SQL: Bitcoin condition is unchanged", () => {
  assertEquals(
    poshStampCondition("st", "bitcoin"),
    "st.stamp < 0 AND st.cpid NOT LIKE 'A%' AND st.ident = 'STAMP'",
  );
  assertEquals(
    poshStampCondition("s", "bitcoin"),
    "s.stamp < 0 AND s.cpid NOT LIKE 'A%' AND s.ident = 'STAMP'",
  );
});

Deno.test("posh SQL: ECX also matches named assets from the fork block", () => {
  assertEquals(
    poshStampCondition("st", "ecx"),
    `(st.stamp < 0 OR st.block_index >= ${ECX_FORK_BLOCK}) AND st.cpid NOT LIKE 'A%' AND st.ident = 'STAMP'`,
  );
});

Deno.test("type label: Bitcoin rules unchanged", () => {
  const named = {
    stamp: 1508000,
    cpid: "LORDFUN",
    ident: "STAMP",
    block_index: ECX_FORK_BLOCK + 5,
  };
  assertEquals(stampTypeLabel(named), "CLASSIC");
  assertEquals(stampTypeLabel(named, "bitcoin"), "CLASSIC");
  assertEquals(
    stampTypeLabel({ stamp: -5, cpid: "LORDFUN", ident: "STAMP" }),
    "POSH",
  );
  assertEquals(
    stampTypeLabel({ stamp: -5, cpid: "A123", ident: "STAMP" }),
    "CURSED",
  );
  assertEquals(
    stampTypeLabel({ stamp: 10, cpid: "A123", ident: "STAMP" }),
    "CLASSIC",
  );
});

Deno.test("type label: ECX-native named asset is POSH with a positive number", () => {
  assertEquals(
    stampTypeLabel(
      {
        stamp: 1508000,
        cpid: "LORDFUN",
        ident: "STAMP",
        block_index: ECX_FORK_BLOCK,
      },
      "ecx",
    ),
    "POSH",
  );
});

Deno.test("type label: ECX keeps inherited and non-STAMP rows as they were", () => {
  // Inherited positive stamp below the fork block.
  assertEquals(
    stampTypeLabel(
      {
        stamp: 900000,
        cpid: "LORDFUN",
        ident: "STAMP",
        block_index: ECX_FORK_BLOCK - 1,
      },
      "ecx",
    ),
    "CLASSIC",
  );
  // SRC-20 rows carry a stamp hash, not an "A" asset; they are not POSH.
  assertEquals(
    stampTypeLabel(
      {
        stamp: 1508001,
        cpid: "ZNGm9fq8HtrMiRcGFvDJ",
        ident: "SRC-20",
        block_index: ECX_FORK_BLOCK + 9,
      },
      "ecx",
    ),
    "CLASSIC",
  );
  // Inherited cursed history stays cursed.
  assertEquals(
    stampTypeLabel({
      stamp: -1849,
      cpid: "A123",
      ident: "STAMP",
      block_index: 959674,
    }, "ecx"),
    "CURSED",
  );
  // A formerly-cursed "A" asset on ECX is an ordinary stamp.
  assertEquals(
    stampTypeLabel(
      {
        stamp: 1508300,
        cpid: "A9544380082280580000",
        ident: "STAMP",
        block_index: 985880,
      },
      "ecx",
    ),
    "CLASSIC",
  );
});

Deno.test("eSTAMP number: a formerly-cursed ECX stamp now has one", () => {
  assertEquals(estampNumber(1508300, 1507458), 842);
  assertEquals(estampNumber(-1854, 1507458), null);
});

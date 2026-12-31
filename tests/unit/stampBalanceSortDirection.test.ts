/**
 * Stamp balances by address: only ASC or DESC reaches the ORDER BY clause,
 * and the balance API route validates the sortBy parameter.
 */
import { assert, assertEquals } from "@std/assert";
import { stub } from "@std/testing/mock";
import { StampRepository } from "$server/database/stampRepository.ts";
import { StampController } from "$server/controller/stampController.ts";
import { dbManager } from "$server/database/databaseManager.ts";
import { handler } from "$routes/api/v2/stamps/balance/[address].tsx";

const ADDRESS = "bc1qzxszplp8v7w0jc89dlrqyct9staqlhwxzy7lkq";
const BALANCES = [{ cpid: "A1234567890123456789", quantity: 1 }] as any;

async function orderClauseFor(order: string): Promise<string> {
  let sql = "";
  const fakeDb = {
    executeQueryWithCache: (query: string) => {
      sql = query;
      return Promise.resolve({ rows: [] });
    },
  };
  StampRepository.setDatabase(fakeDb as unknown as typeof dbManager);
  try {
    await StampRepository.getStampBalancesByAddress(
      ADDRESS,
      10,
      1,
      BALANCES,
      order,
    );
  } finally {
    StampRepository.setDatabase(dbManager);
  }
  const match = sql.match(/ORDER BY st\.stamp ([^\n]*)/);
  assert(match, sql);
  return match[1].trim();
}

Deno.test("stamp balances: sort direction is ASC or DESC only", async () => {
  assertEquals(await orderClauseFor("ASC"), "ASC");
  assertEquals(await orderClauseFor("asc"), "ASC");
  assertEquals(await orderClauseFor("DESC"), "DESC");
  assertEquals(await orderClauseFor("sideways"), "DESC");
});

Deno.test({
  name:
    "stamp balance route: an invalid sortBy is a 400, a valid one is passed on",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn() {
    const seen: unknown[] = [];
    const s = stub(
      StampController,
      "getStampBalancesByAddress",
      (...args: unknown[]) => {
        seen.push(args[3]);
        return Promise.resolve(
          { data: [], page: 1, limit: 10, totalPages: 0, total: 0 } as any,
        );
      },
    );
    try {
      const call = (sortBy: string) =>
        (handler as any).GET(
          new Request(
            `http://localhost/api/v2/stamps/balance/${ADDRESS}?sortBy=${sortBy}`,
          ),
          { params: { address: ADDRESS } },
        );
      assertEquals((await call("sideways")).status, 400);
      assertEquals(seen.length, 0);
      assertEquals((await call("asc")).status, 200);
      assertEquals(seen, ["ASC"]);
    } finally {
      s.restore();
    }
  },
});

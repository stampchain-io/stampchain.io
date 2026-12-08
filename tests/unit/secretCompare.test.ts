import { assertEquals } from "@std/assert";
import { secretsEqual } from "$/server/services/security/secretCompare.ts";

Deno.test("secretsEqual: equal secrets match", () => {
  assertEquals(secretsEqual("s3cret-value", "s3cret-value"), true);
});

Deno.test("secretsEqual: different, prefix and longer values do not match", () => {
  assertEquals(secretsEqual("s3cret-valuf", "s3cret-value"), false);
  assertEquals(secretsEqual("s3cret", "s3cret-value"), false);
  assertEquals(secretsEqual("s3cret-value-extra", "s3cret-value"), false);
});

Deno.test("secretsEqual: missing or empty values never match", () => {
  assertEquals(secretsEqual("", ""), false);
  assertEquals(secretsEqual(null, ""), false);
  assertEquals(secretsEqual(undefined, undefined), false);
  assertEquals(secretsEqual("x", ""), false);
  assertEquals(secretsEqual("", "x"), false);
  assertEquals(secretsEqual(null, "x"), false);
});

Deno.test("secretsEqual: unicode secrets compare by content", () => {
  assertEquals(secretsEqual("kevin-é", "kevin-é"), true);
  assertEquals(secretsEqual("kevin-é", "kevin-e"), false);
});

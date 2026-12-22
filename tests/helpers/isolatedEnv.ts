/**
 * Keeps environment changes made by a test file inside that file.
 *
 * `deno test --parallel` runs test files in workers of one process, and the
 * process environment is shared by all of them. A test that calls
 * `Deno.env.set("DENO_ENV", "production")` or `Deno.env.set("CHAIN", "ecx")`
 * changes what every other file running at the same moment reads, which made
 * unrelated tests fail at random (a 401 from a guard whose key another file
 * had just deleted, CHAIN=ecx leaking into a Bitcoin test, the logger turning
 * on file writes because another file had set DENO_ENV=production).
 *
 * Importing this module first in a test file replaces `Deno.env` methods in
 * this worker with an overlay: `set` and `delete` are recorded here and never
 * reach the process environment; `get`, `has` and `toObject` read the overlay
 * first and fall back to the real environment. Other workers keep seeing the
 * real environment. Subprocesses started with `Deno.Command` still inherit
 * only the real environment.
 */

type EnvLike = {
  get(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
  has(key: string): boolean;
  toObject(): Record<string, string>;
};

const INSTALLED = Symbol.for("stampchain.tests.isolatedEnv");
const env = Deno.env as unknown as EnvLike & { [INSTALLED]?: true };

if (!env[INSTALLED]) {
  const real = {
    get: env.get.bind(env),
    has: env.has.bind(env),
    toObject: env.toObject.bind(env),
  };
  // A key mapped to undefined has been deleted in this worker.
  const overlay = new Map<string, string | undefined>();

  env.get = (key: string) =>
    overlay.has(key) ? overlay.get(key) : real.get(key);
  env.has = (key: string) =>
    overlay.has(key) ? overlay.get(key) !== undefined : real.has(key);
  env.set = (key: string, value: string) => {
    overlay.set(key, String(value));
  };
  env.delete = (key: string) => {
    overlay.set(key, undefined);
  };
  env.toObject = () => {
    const merged = real.toObject();
    for (const [key, value] of overlay) {
      if (value === undefined) delete merged[key];
      else merged[key] = value;
    }
    return merged;
  };
  env[INSTALLED] = true;
}

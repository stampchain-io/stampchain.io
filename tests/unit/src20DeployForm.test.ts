import { assertEquals, assertStringIncludes } from "@std/assert";

Deno.test("SRC20 deploy: real input, upload, submission and API regressions", async () => {
  // Isolate the fee estimator and expose the real form hook in a child process.
  // The production input components, form handlers and API route run unchanged.
  const base = new URL("../deno.json", import.meta.url);
  const config = JSON.parse(await Deno.readTextFile(base));
  for (const [key, value] of Object.entries(config.imports)) {
    if (typeof value === "string" && value.startsWith(".")) {
      config.imports[key] = new URL(value, base).href;
    }
  }
  const hooks = new URL("../fixtures/src20Deploy/hooks.ts", import.meta.url);
  config.imports["$client/hooks/useSRC20Form.ts"] = hooks.href;
  config.imports["$lib/hooks/useTransactionConstructionService.ts"] =
    hooks.href;
  const directory = await Deno.makeTempDir();
  try {
    const path = `${directory}/deno.json`;
    await Deno.writeTextFile(path, JSON.stringify(config));
    const result = await new Deno.Command(Deno.execPath(), {
      args: [
        "test",
        "--allow-all",
        "--no-check",
        "--config",
        path,
        new URL("../fixtures/src20Deploy/cases.tsx", import.meta.url).pathname,
      ],
      env: { DENO_ENV: "test", SKIP_REDIS_CONNECTION: "true", NO_COLOR: "1" },
    }).output();
    const output = new TextDecoder().decode(result.stdout) +
      new TextDecoder().decode(result.stderr);
    assertEquals(result.code, 0, output);
    assertStringIncludes(output, "10 passed | 0 failed");
  } finally {
    await Deno.remove(directory, { recursive: true });
  }
});

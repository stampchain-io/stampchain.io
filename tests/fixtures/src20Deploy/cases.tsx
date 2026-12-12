import { assert, assertEquals, assertStringIncludes } from "@std/assert";
import { stub } from "@std/testing/mock";
import { h, options } from "preact";
import { renderToString } from "preact-render-to-string";
import axiod from "axiod";

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: { getItem: () => null, removeItem: () => {} },
});

const { SRC20DeployTool } = await import(
  "$islands/modal/tool/SRC20DeployTool.tsx"
);
const { SRC20FormController } = await import(
  "../../../client/hooks/useSRC20Form.ts"
);
const { walletSignal, isConnectedSignal, walletContext } = await import(
  "$client/wallet/wallet.ts"
);
const hooks = await import("./hooks.ts");
const { handler } = await import("$routes/api/v2/src20/create.ts");

const address = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";
const calls: string[] = [];
let uploadDone: (() => void) | undefined;
let uploaded: Record<string, unknown> | undefined;
let submitted: Record<string, unknown> | undefined;

// All network and signing boundaries are intercepted; no transaction is signed.
stub(
  globalThis,
  "fetch",
  () => Promise.resolve(Response.json({ token: "test-csrf" })),
);
stub(walletContext, "signPSBT", () => {
  calls.push("sign");
  return Promise.resolve({ signed: false, cancelled: true });
});
stub(axiod, "post", async (url: string, data: Record<string, unknown>) => {
  calls.push(url);
  if (url === "/api/internal/src20Background") {
    uploaded = data;
    await new Promise<void>((resolve) => uploadDone = resolve);
    return { data: { success: true } } as any;
  }
  submitted = data;
  return {
    data: { hex: "unsigned-test-placeholder", inputsToSign: [] },
  } as any;
});

function renderTool(connected = true) {
  calls.length = 0;
  hooks.estimation.calls = 0;
  uploadDone = undefined;
  uploaded = undefined;
  submitted = undefined;
  walletSignal.value = { ...walletSignal.value, address };
  isConnectedSignal.value = connected;
  const inputs = new Map<string, any>();
  let submit: () => Promise<void>;
  let submitForm: (event: { preventDefault: () => void }) => void;
  const previous = options.vnode;
  options.vnode = (node) => {
    const props = node.props as any;
    if (node.type === "input" && props.placeholder) {
      inputs.set(props.placeholder, { ...props });
    }
    if (props.fromPage === "src20_deploy") submit = props.onSubmit;
    if (node.type === "form" && props["aria-label"] === "Deploy SRC20 token") {
      submitForm = props.onSubmit;
    }
    previous?.(node);
  };
  try {
    renderToString(h(SRC20DeployTool, {}));
  } finally {
    options.vnode = previous;
  }
  Object.assign(hooks.form.formState, { max: "42069", lim: "69", fee: 6 });
  return { inputs, submit: submit!, submitForm: submitForm! };
}

Deno.test("typing a ticker reaches the real form hook as uppercase text", () => {
  const tool = renderTool();
  const check = stub(SRC20FormController, "checkTokenExistence", () => {});
  try {
    tool.inputs.get("Ticker name").onInput({
      currentTarget: { value: "test" },
    });
    assertEquals(check.calls.length, 1);
    assertEquals(check.calls[0].args[0], "TEST");
  } finally {
    check.restore();
  }
});

Deno.test("external image input accepts text without treating it as an event", () => {
  const tool = renderTool();
  for (const value of ["", "st:" + "a".repeat(29), "ar:example"]) {
    tool.inputs.get("EXTERNAL IMAGE LINK").onInput({
      currentTarget: { value },
    });
  }
});

Deno.test("Deploy blocks blank and whitespace tickers before estimation or upload", async () => {
  for (const token of ["", "   "]) {
    const tool = renderTool();
    Object.assign(hooks.form.formState, {
      token,
      file: new File(["x"], "cover.png"),
    });
    await tool.submit();
    assertEquals(hooks.estimation.calls, 0);
    assertEquals(calls, []);
  }
});

Deno.test("direct submission rejects invalid deployment even with a cached PSBT", async () => {
  for (
    const fields of [{ token: "" }, { token: "TEST", max: "" }, {
      token: "TEST",
      lim: "42070",
    }]
  ) {
    renderTool();
    Object.assign(hooks.form.formState, fields);
    hooks.form.formState.psbtFees.hex = "cached-test-placeholder";
    await hooks.form.handleSubmit();
    assertEquals(calls, []);
  }
});

Deno.test("valid deployment sends ticker and the reported supply and limit", async () => {
  const tool = renderTool();
  hooks.form.formState.token = "TEST";
  await tool.submit();
  assertEquals(hooks.estimation.calls, 1);
  assertEquals(submitted?.tick, "TEST");
  assertEquals(submitted?.max, "42069");
  assertEquals(submitted?.lim, "69");
  assertEquals(submitted?.dec, 18);
  assertEquals(calls, ["/api/v2/src20/create", "sign"]);
});

Deno.test("Deploy waits for the cover upload and ignores duplicate clicks", async () => {
  const tool = renderTool();
  Object.assign(hooks.form.formState, {
    token: "TEST",
    file: new File(["cover"], "cover.png", { type: "image/png" }),
  });
  const pending = tool.submit();
  for (let i = 0; i < 50 && !uploadDone; i++) {
    await new Promise((resolve) => setTimeout(resolve, 2));
  }
  assert(uploadDone);
  assertEquals(uploaded?.tick, "TEST");
  assertStringIncludes(String(uploaded?.fileData), "data:image/png;base64,");
  await tool.submit();
  assertEquals(calls, ["/api/internal/src20Background"]);
  assertEquals(hooks.estimation.calls, 0);
  uploadDone();
  await pending;
  assertEquals(calls, [
    "/api/internal/src20Background",
    "/api/v2/src20/create",
    "sign",
  ]);
});

Deno.test("Enter follows the same validation path as the Deploy button", () => {
  const tool = renderTool();
  tool.submitForm({ preventDefault() {} });
  assertEquals(hooks.estimation.calls, 0);
  assertEquals(calls, []);
});

Deno.test("disconnected deployment opens the wallet chooser", async () => {
  const tool = renderTool(false);
  const connect = stub(walletContext, "showConnectModal", () => {});
  try {
    await tool.submit();
    assertEquals(connect.calls.length, 1);
    assertEquals(calls, []);
  } finally {
    connect.restore();
  }
});

for (const missingAddress of [false, true]) {
  Deno.test(`missing-ticker API guidance: missing address = ${missingAddress}`, async () => {
    const response = await handler.POST!(
      new Request("https://example.test/api/v2/src20/create", {
        method: "POST",
        body: JSON.stringify({
          op: "deploy",
          tick: "",
          sourceAddress: missingAddress ? "" : address,
        }),
      }),
      {} as any,
    ) as Response;
    assertEquals(response.status, 400);
    const body = await response.json();
    assertStringIncludes(body.error, "Enter a ticker name.");
    assertEquals(body.error.includes("wallet is connected"), missingAddress);
  });
}

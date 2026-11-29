import { assertEquals } from "@std/assert";
import { handler } from "$routes/[...path].ts";

function get(path: string): Response {
  let notFound = false;
  const ctx = {
    renderNotFound: () => {
      notFound = true;
      return new Response(null, { status: 404 });
    },
  };
  const response = handler.GET!(
    new Request(`http://localhost${path}`),
    ctx as never,
  ) as Response;
  assertEquals(notFound, response.status === 404);
  return response;
}

Deno.test("retired tool pages redirect to the page that replaced them", () => {
  const cases: Array<[string, number, string]> = [
    ["/tool/stamp/create", 301, "/create"],
    ["/tool/stamp/stamping", 301, "/create"],
    ["/tool/src20/mint", 301, "/src20"],
    ["/tool/src101/register", 302, "/"],
    ["/tool", 302, "/"],
  ];
  for (const [path, status, location] of cases) {
    const response = get(path);
    assertEquals(response.status, status, path);
    assertEquals(response.headers.get("location"), location, path);
  }
});

Deno.test("other unknown paths still render not found", () => {
  assertEquals(get("/toolbox").status, 404);
  assertEquals(get("/nope").status, 404);
});

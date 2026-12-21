import { expect, test } from "bun:test";

// Cloudflare serves existing assets before the Worker runs, so the Worker's
// CORS middleware never touches registry JSON; only _headers reaches it.
test("registry JSON is readable cross-origin", async () => {
  const rules = await Bun.file(
    new URL("../public/_headers", import.meta.url),
  ).text();
  expect(rules).toMatch(/^\/r\/\*\n\s+Access-Control-Allow-Origin: \*$/m);
});

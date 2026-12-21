import { expect, test } from "bun:test";
import nextConfig from "./next.config.js";

test("only the site itself may frame its pages", async () => {
  const rules = await nextConfig.headers?.();
  const headers = rules?.find((rule) => rule.source === "/:path*")?.headers;
  expect(headers).toContainEqual({
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'",
  });
  expect(headers).toContainEqual({
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  });
});

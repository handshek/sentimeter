import { expect, test } from "bun:test";
import nextConfig from "./next.config.js";

test("only the site itself may frame its pages", async () => {
  const rules = await nextConfig.headers?.();
  expect(rules).toHaveLength(1);
  const headers = rules?.[0]?.headers;
  expect(rules?.[0]?.source).toBe("/:path*");
  expect(headers).toContainEqual({
    key: "Content-Security-Policy",
    value: "frame-ancestors 'self'",
  });
  expect(headers).toContainEqual({
    key: "X-Frame-Options",
    value: "SAMEORIGIN",
  });
});

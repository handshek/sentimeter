import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { Glob } from "bun";
import { afterEach, beforeEach, describe, test } from "bun:test";
import { convexTest } from "convex-test";
import { api } from "./_generated/api";
import schema from "./schema";

// The component's test helper uses Vite's import.meta.glob; use Bun's glob here.
const componentDirectory = new URL(
  "./component/",
  import.meta.resolve("@convex-dev/rate-limiter/test"),
);
const { default: componentSchema } = await import(
  new URL("schema.ts", componentDirectory).href
);
const componentModules = Object.fromEntries(
  Array.from(
    new Glob("**/*.ts").scanSync({ cwd: fileURLToPath(componentDirectory) }),
    (path) => [path, () => import(new URL(path, componentDirectory).href)],
  ),
);

function createBackend() {
  const t = convexTest(schema, {
    "./_generated/server.js": () => import("./_generated/server.js"),
    "./feedback.ts": () => import("./feedback"),
    "./projects.ts": () => import("./projects"),
    "./users.ts": () => import("./users"),
    "./http.ts": () => import("./http"),
    "./httpActions.ts": () => import("./httpActions"),
  });
  t.registerComponent("rateLimiter", componentSchema, componentModules);
  return t;
}

const signedIn = { subject: "user_1", email: "dev@example.com" };

async function rowCounts(t: ReturnType<typeof createBackend>) {
  return t.run(async (ctx) => ({
    users: (await ctx.db.query("users").collect()).length,
    projects: (await ctx.db.query("projects").collect()).length,
    feedback: (await ctx.db.query("feedback").collect()).length,
  }));
}

async function postFeedback(
  t: ReturnType<typeof createBackend>,
  apiKey: string,
) {
  return t.fetch("/feedback", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      apiKey,
      widgetType: "thumbs",
      value: 1,
      location: "/docs",
    }),
  });
}

describe("hosted analytics in Convex", () => {
  let previous: string | undefined;

  beforeEach(() => {
    previous = process.env.HOSTED_ANALYTICS;
  });

  afterEach(() => {
    if (previous === undefined) delete process.env.HOSTED_ANALYTICS;
    else process.env.HOSTED_ANALYTICS = previous;
  });

  test("rejects a signed-in caller and feedback while switched off", async () => {
    process.env.HOSTED_ANALYTICS = "live";
    const t = createBackend();
    const { apiKey } = await t
      .withIdentity(signedIn)
      .mutation(api.projects.createProject, { name: "Site" });

    delete process.env.HOSTED_ANALYTICS;
    await assert.rejects(
      t.withIdentity(signedIn).mutation(api.projects.createProject, {
        name: "Another",
      }),
      /hosted_analytics_off/,
    );
    await assert.rejects(
      t.withIdentity(signedIn).query(api.projects.getProjects, {}),
      /hosted_analytics_off/,
    );
    const response = await postFeedback(t, apiKey.key);
    assert.equal(response.status, 404);
    assert.deepEqual(await rowCounts(t), {
      users: 1,
      projects: 1,
      feedback: 0,
    });
  });

  test("stores feedback for a project key when live", async () => {
    process.env.HOSTED_ANALYTICS = "live";
    const t = createBackend();
    const { apiKey } = await t
      .withIdentity(signedIn)
      .mutation(api.projects.createProject, { name: "Site" });

    const response = await postFeedback(t, apiKey.key);
    assert.equal(response.status, 200);
    assert.equal((await rowCounts(t)).feedback, 1);
  });
});

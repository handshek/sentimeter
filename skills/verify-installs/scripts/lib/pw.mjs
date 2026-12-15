// Loads playwright-core, axe-core and pngjs from the shared harness (`vi.mjs harness` installs it outside the repo).
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const home =
  process.env.SENTIMETER_VERIFY_HOME ??
  path.join(os.homedir(), ".cache", "sentimeter-verify");
const harness = process.env.VI_HARNESS ?? path.join(home, "harness");
const req = createRequire(path.join(harness, "package.json"));

function load(name) {
  try {
    return req(name);
  } catch {
    console.error(
      `${name} not found in ${harness}. Run: skills/verify-installs/scripts/vi.mjs harness`,
    );
    process.exit(2);
  }
}

export const { chromium } = load("playwright-core");
export const { PNG } = load("pngjs");
export const axePath = req.resolve("axe-core/axe.min.js");
export const axeSource = () => fs.readFileSync(axePath, "utf8");

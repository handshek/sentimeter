// Paths, ports and URLs for one verify-installs kind. `vi.mjs env <kind>` prints the VI_* variables this reads.
import os from "node:os";
import path from "node:path";
import fs from "node:fs";

export const HOME =
  process.env.SENTIMETER_VERIFY_HOME ??
  path.join(os.homedir(), ".cache", "sentimeter-verify");

// Each kind owns ten app ports and one Chrome debug port, so kinds can run in parallel.
export const KINDS = {
  "docs-only": { portBase: 4110, chrome: 9511 },
  "missing-shadcn": { portBase: 4120, chrome: 9512 },
  requests: { portBase: 4130, chrome: 9513 },
  themes: { portBase: 4140, chrome: 9514 },
  a11y: { portBase: 4150, chrome: 9515 },
};

export const LIVE_REGISTRY = "https://registry.handshek.workers.dev";

export function loadEnv() {
  const e = process.env;
  if (!e.VI_DIR) {
    console.error(
      'VI_DIR is not set. Run: eval "$(skills/verify-installs/scripts/vi.mjs env <kind>)"',
    );
    process.exit(2);
  }
  const portBase = Number(e.VI_PORT_BASE);
  return {
    kind: e.VI_KIND,
    runId: e.VI_RUN_ID,
    dir: e.VI_DIR, // <home>/<run-id>/<kind>
    apps: e.VI_APPS,
    evidence: e.VI_EVID,
    logs: e.VI_LOGS,
    portBase,
    port: (offset) => portBase + offset,
    cdp: `http://127.0.0.1:${e.VI_CDP}`,
    cdpPort: Number(e.VI_CDP),
    registry: e.VI_REGISTRY ?? `${LIVE_REGISTRY}/r`, // base URL of /r, no trailing slash
    harness: e.VI_HARNESS ?? path.join(HOME, "harness"),
    scripts: e.VI_SCRIPTS,
  };
}

export const ensure = (...dirs) =>
  dirs.forEach((d) => fs.mkdirSync(d, { recursive: true }));

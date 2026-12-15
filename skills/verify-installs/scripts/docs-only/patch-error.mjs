// usage: node patch-error.mjs <path/to/app/error.tsx> [--fetch]
// Default: the Error page docs' way - delete the placeholder sendReport and import a server action in its place
// (`import { saveErrorReport as sendReport } from "@/app/actions"`; gen-routes.mjs writes app/actions.ts).
// --fetch: swap sendReport for a fetch to /api/feedback instead (the older docs' wording).
import fs from "fs";
const [, , f, mode] = process.argv;
let t = fs.readFileSync(f, "utf8");
const re = /async function sendReport\(report: ErrorReport\) \{[\s\S]*?\n\}\n/;
if (!re.test(t)) throw new Error("sendReport not found");
if (mode === "--fetch") {
  t = t.replace(
    re,
    `async function sendReport(report: ErrorReport) {
  const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...report, page: window.location.pathname }) });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
`,
  );
} else {
  t = t.replace(re, "");
  t = t.replace(/(\n)(export default function)/, `\n$2`);
  // after the last top-level import
  const imports = [...t.matchAll(/^import [^\n]*;?\n|^} from [^\n]*\n/gm)];
  const last = imports[imports.length - 1];
  const at = last.index + last[0].length;
  t =
    t.slice(0, at) +
    `import { saveErrorReport as sendReport } from "@/app/actions";\n` +
    t.slice(at);
}
fs.writeFileSync(f, t);

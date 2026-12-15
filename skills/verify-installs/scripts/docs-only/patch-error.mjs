// usage: node patch-error.mjs <path/to/app/error.tsx> — replaces sendReport per the docs ("Replace the file's sendReport with your own save")
import fs from "fs";
const f = process.argv[2];
let t = fs.readFileSync(f, "utf8");
const re = /async function sendReport\(report: ErrorReport\) \{[\s\S]*?\n\}\n/;
if (!re.test(t)) throw new Error("sendReport not found");
t = t.replace(
  re,
  `async function sendReport(report: ErrorReport) {
  const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...report, page: window.location.pathname }) });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
`,
);
fs.writeFileSync(f, t);

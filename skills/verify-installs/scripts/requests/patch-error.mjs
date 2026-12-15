// Usage: node patch-error.mjs <path to installed error.tsx>
// The Error page ships a sendReport stub that only logs; a host replaces it with its own save. Do the same here so the report reaches the logging backend.
import fs from "node:fs";
const file = process.argv[2];
let s = fs.readFileSync(file, "utf8");
const re = /async function sendReport\(report: ErrorReport\) \{[\s\S]*?\n\}\n/;
if (!re.test(s)) {
  console.error("sendReport stub not found in " + file);
  process.exit(1);
}
s = s.replace(
  re,
  `async function sendReport(report: ErrorReport) {
  const response = await fetch("/api/feedback", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-widget": "error" },
    body: JSON.stringify(report),
  })
  if (!response.ok) throw new Error("Your feedback could not be saved.")
}
`,
);
fs.writeFileSync(file, s);

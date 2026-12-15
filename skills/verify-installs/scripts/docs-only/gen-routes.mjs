// usage: node gen-routes.mjs <app-dir> <next|vite>  — extracts each doc's "Your backend" tsx block into demo/<slug>.tsx and builds routes /w/<slug>
import fs from "fs";
import path from "path";
const [, , app, kind] = process.argv;
const docs = path.join(process.env.VI_DIR, "docs");
const base = kind === "vite" ? path.join(app, "src") : app;
const demo = path.join(base, "components/demo");
fs.mkdirSync(demo, { recursive: true });
const slugs = {
  "emoji-feedback": 0,
  "like-dislike": 0,
  "star-rating": 0,
  nps: 0,
  survey: 0,
  "feedback-form": 0,
  "response-feedback": 0,
  "toast-feedback": 0,
  "selection-feedback": 0,
};
const out = [];
for (const s of Object.keys(slugs)) {
  const md = fs.readFileSync(path.join(docs, s + ".md"), "utf8");
  const i = md.indexOf("## Your backend");
  const m = md.slice(i).match(/```tsx\n([\s\S]*?)```/);
  const code = m[1];
  const name = code.match(/export function (\w+)/)[1];
  fs.writeFileSync(path.join(demo, s + ".tsx"), code);
  out.push({ slug: s, name, file: s });
}
// patterns: docs give no snippet; written by hand from the installed source's exported names
const pat = {
  "floating-feedback": `"use client";
import { FloatingFeedback, type FloatingFeedbackReport } from "@/components/sentimeter/blocks/floating-feedback";
async function saveFeedback(feedback: FloatingFeedbackReport) {
  const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(feedback) });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
export function Demo() { return <FloatingFeedback onSubmit={saveFeedback} />; }
`,
  "report-problem": `"use client";
import { ReportProblem, type ProblemReport } from "@/components/sentimeter/blocks/report-problem";
async function saveFeedback(feedback: ProblemReport) {
  const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(feedback) });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
export function Demo() { return <ReportProblem onSubmit={saveFeedback} />; }
`,
  "was-this-helpful": `"use client";
import { WasThisHelpful } from "@/components/sentimeter/blocks/was-this-helpful";
import type { FeedbackSubmission } from "@/components/ui/feedback";
async function saveFeedback(feedback: FeedbackSubmission) {
  const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...feedback, page: window.location.pathname }) });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
export function Demo() { return <WasThisHelpful onSubmit={saveFeedback} />; }
`,
  "after-task-rating": `"use client";
import { AfterTaskRating } from "@/components/sentimeter/blocks/after-task-rating";
import type { FeedbackSubmission } from "@/components/ui/feedback";
async function saveFeedback(feedback: FeedbackSubmission) {
  const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...feedback, page: window.location.pathname }) });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
export function Demo() { return <AfterTaskRating onSubmit={saveFeedback} />; }
`,
  "cancel-flow-survey": `"use client";
import { CancelFlowSurvey } from "@/components/sentimeter/blocks/cancel-flow-survey";
import type { FeedbackSubmission } from "@/components/ui/feedback";
async function saveFeedback(feedback: FeedbackSubmission) {
  const response = await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...feedback, page: window.location.pathname }) });
  if (!response.ok) throw new Error("Your feedback could not be saved.");
}
export function Demo() { return <CancelFlowSurvey onSubmit={saveFeedback} cancelPlan={async () => { await fetch("/api/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cancelled: true }) }); }} />; }
`,
};
for (const [s, code] of Object.entries(pat)) {
  fs.writeFileSync(path.join(demo, s + ".tsx"), code);
  out.push({ slug: s, name: "Demo", file: s });
}
fs.writeFileSync(path.join(demo, "index.json"), JSON.stringify(out, null, 2));
if (kind === "next") {
  for (const o of out) {
    const d = path.join(base, "app/w", o.slug);
    fs.mkdirSync(d, { recursive: true });
    const extra = o.slug === "selection-feedback" ? "" : "";
    fs.writeFileSync(
      path.join(d, "page.tsx"),
      `import { ${o.name} } from "@/components/demo/${o.file}";\nexport default function Page() {\n  return <main className="mx-auto max-w-sm p-8" data-testid="host"><h1 className="mb-4 text-sm text-muted-foreground">${o.slug}</h1><${o.name} /></main>;\n}\n`,
    );
  }
  // error page: route that throws on click
  const d = path.join(base, "app/w/error-feedback");
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(
    path.join(d, "page.tsx"),
    `"use client";\nimport * as React from "react";\nexport default function Page() {\n  const [boom, setBoom] = React.useState(false);\n  if (boom) throw new Error("boom from test");\n  return <main className="p-8"><button type="button" id="boom" onClick={() => setBoom(true)}>Break the page</button></main>;\n}\n`,
  );
  // A server component that throws, for server-error.mjs (the Error page note must carry the digest).
  const es = path.join(base, "app/w/error-server");
  fs.mkdirSync(es, { recursive: true });
  fs.writeFileSync(
    path.join(es, "page.tsx"),
    `import { Suspense } from "react";\nimport { connection } from "next/server";\nasync function Boom(): Promise<never> {\n  await connection(); // request-time, so Cache Components cannot prerender the throw\n  throw new Error("server boom from test");\n}\nexport default function Page() {\n  return <Suspense fallback={null}><Boom /></Suspense>;\n}\n`,
  );
  for (const ep of ["feedback", "survey", "nps"]) {
    const dd = path.join(base, "app/api", ep);
    fs.mkdirSync(dd, { recursive: true });
    fs.writeFileSync(
      path.join(dd, "route.ts"),
      `import { appendFile } from "node:fs/promises";\nexport async function POST(req: Request) {\n  const body = await req.json();\n  await appendFile(process.cwd() + "/received.jsonl", JSON.stringify({ endpoint: "${ep}", at: new Date().toISOString(), body }) + "\\n");\n  return Response.json({ ok: true });\n}\n`,
    );
  }
  // The docs' Error page recipe imports a server action from @/app/actions.
  fs.writeFileSync(
    path.join(base, "app/actions.ts"),
    `"use server";\nimport { appendFile } from "node:fs/promises";\nimport type { ErrorReport } from "@/app/error";\nexport async function saveErrorReport(report: ErrorReport) {\n  await appendFile(process.cwd() + "/received.jsonl", JSON.stringify({ endpoint: "action:error", at: new Date().toISOString(), body: report }) + "\\n");\n}\n`,
  );
  fs.writeFileSync(path.join(base, "app/w/index.json"), "");
}
if (kind === "vite") {
  // Vite: one main.tsx that picks the demo from /w/<slug>, and a dev-server sink that appends POSTs to received.jsonl.
  const vp = Number(process.env.VI_PORT_BASE) + 2;
  const list = out.filter((o) => o.slug !== "error-feedback");
  const imports = list
    .map(
      (o, i) =>
        `import { ${o.name} as C${i} } from "@/components/demo/${o.file}"`,
    )
    .join("\n");
  const routes = list.map((o, i) => `  "${o.slug}": C${i},`).join("\n");
  fs.writeFileSync(
    path.join(base, "main.tsx"),
    `import { StrictMode } from "react"\nimport { createRoot } from "react-dom/client"\nimport "./index.css"\n${imports}\n\nconst routes: Record<string, React.ComponentType> = {\n${routes}\n}\nconst slug = window.location.pathname.replace(/^\\/w\\//, "")\nconst C = routes[slug]\ncreateRoot(document.getElementById("root")!).render(\n  <StrictMode>\n    <main className="mx-auto max-w-sm p-8" data-testid="host">\n      {C ? <C /> : <p>unknown route: {slug}</p>}\n    </main>\n  </StrictMode>\n)\n`,
  );
  fs.writeFileSync(
    path.join(app, "vite.config.ts"),
    `import path from "path"\nimport fs from "fs"\nimport tailwindcss from "@tailwindcss/vite"\nimport react from "@vitejs/plugin-react"\nimport { defineConfig, type Plugin } from "vite"\n\nconst sink = (): Plugin => ({\n  name: "feedback-sink",\n  configureServer(server) {\n    server.middlewares.use((req, res, next) => {\n      const m = req.url?.match(/^\\/api\\/(feedback|survey|nps)/)\n      if (!m || req.method !== "POST") return next()\n      let body = ""\n      req.on("data", (c) => (body += c))\n      req.on("end", () => {\n        fs.appendFileSync("received.jsonl", JSON.stringify({ endpoint: m[1], at: new Date().toISOString(), body: JSON.parse(body) }) + "\\n")\n        res.setHeader("Content-Type", "application/json"); res.end('{"ok":true}')\n      })\n    })\n  },\n})\n\nexport default defineConfig({\n  plugins: [react(), tailwindcss(), sink()],\n  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },\n  server: { port: ${vp}, strictPort: true, host: "127.0.0.1" },\n})\n`,
  );
}

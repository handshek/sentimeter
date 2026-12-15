// usage: node server-error.mjs <baseUrl> <outPrefix> — opens a route whose server component throws and submits the Error page note
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const [, , base, out] = process.argv;
const b = await chromium.connectOverCDP(VI.cdp);
const p = await b.contexts()[0].newPage();
await p.goto(base + "/w/error-server");
await p.waitForTimeout(1000);
await p.screenshot({ path: out + "-error.png" });
await p.getByRole("textbox").fill("server error note");
await p.getByRole("button", { name: "Send" }).click();
await p.waitForTimeout(1000);
await p.screenshot({ path: out + "-sent.png" });
await p.close();
await b.close();

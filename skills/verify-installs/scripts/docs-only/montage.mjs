// usage: node montage.mjs <out.png> <img1> <img2> ... — tiles screenshots side by side in headless Chrome
import { chromium } from "../lib/pw.mjs";
import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
import fs from "fs";
const [, , out, ...imgs] = process.argv;
const b = await chromium.connectOverCDP(VI.cdp);
const p = await b.contexts()[0].newPage();
await p.setViewportSize({ width: 400 * imgs.length, height: 420 });
const html = `<body style="margin:0;display:flex;background:#888">${imgs.map((i) => `<div style="width:400px;height:420px;overflow:hidden"><img src="data:image/png;base64,${fs.readFileSync(i).toString("base64")}" style="width:800px;margin-left:-200px"></div>`).join("")}</body>`;
await p.setContent(html);
await p.screenshot({ path: out });
await p.close();
await b.close();

// Usage: node explore.mjs <widget> — tab through the page, print focus order + AX tree
import { browser, open, tabOrder, axTree } from "./lib.mjs";
const name = process.argv[2];
const br = await browser();
const { ctx, page } = await open(br, name);
console.log(await axTree(page));
const seq = await tabOrder(page, 25);
for (const f of seq) console.log(JSON.stringify(f));
console.log(page.__events);
await ctx.close();
await br.close();

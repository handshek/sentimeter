// Usage: node contact-sheet.mjs <out.png> <cols> <cellW> <cellH> <file...>  -> tiles screenshots (cropped, not scaled) into one image for quick review
import fs from "node:fs";
import { PNG } from "../lib/pw.mjs";
const [out, cols, cw, ch, ...files] = process.argv.slice(2);
const C = +cols,
  W = +cw,
  H = +ch,
  rows = Math.ceil(files.length / C);
const sheet = new PNG({ width: C * W, height: rows * H });
sheet.data.fill(120);
files.forEach((f, i) => {
  if (!fs.existsSync(f)) return;
  const img = PNG.sync.read(fs.readFileSync(f));
  const ox = (i % C) * W,
    oy = Math.floor(i / C) * H;
  PNG.bitblt(
    img,
    sheet,
    0,
    0,
    Math.min(img.width, W - 4),
    Math.min(img.height, H - 4),
    ox + 2,
    oy + 2,
  );
});
fs.writeFileSync(out, PNG.sync.write(sheet));

// Usage: node build-report.mjs  -> makes evidence/thumbs/** (via sips) and evidence/report.html (opens from disk, no server)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { derive, CODES } from "./derive.mjs";

import { loadEnv } from "../lib/env.mjs";
const VI = loadEnv();
const ROOT = VI.dir;
const EV = `${ROOT}/evidence`;
const presets = JSON.parse(fs.readFileSync(`${ROOT}/presets.json`, "utf8"));
// Hand-judged findings the reviewing agent writes after looking at the screenshots; see findings.example.json for the shape.
const FINDINGS = fs.existsSync(`${ROOT}/findings.json`)
  ? JSON.parse(fs.readFileSync(`${ROOT}/findings.json`, "utf8"))
  : [];
const OVERLAYS = [
  {
    id: "o1-large-type",
    label: "Overlay: large type",
    note: "Default preset (b0, Radix) with html font-size 18px",
    of: presets[0],
  },
  {
    id: "o2-tight-type",
    label: "Overlay: tight type",
    note: "Default preset (b0, Radix) with html font-size 13px",
    of: presets[0],
  },
  {
    id: "o3-rtl",
    label: "Overlay: RTL + Arabic",
    note: 'Default preset (b0, Radix) with dir="rtl" lang="ar" and Arabic copy where the widget accepts props',
    of: presets[0],
  },
];
const variants = [
  ...presets.map((p) => ({
    id: p.id,
    label: p.id.replace(/^p\d\d-/, ""),
    code: p.code,
    p,
  })),
  ...OVERLAYS.map((o) => ({
    id: o.id,
    label: o.label.replace("Overlay: ", ""),
    code: o.of.code,
    overlay: o,
  })),
];
const WIDGETS = [
  ["emoji-feedback", "Emoji Feedback"],
  ["emoji-inline", "Emoji (inline, extra)"],
  ["like-dislike", "Like / Dislike"],
  ["star-rating", "Star Rating"],
  ["nps", "NPS"],
  ["survey", "Survey"],
  ["feedback-form", "Feedback Form"],
  ["response-feedback", "Response Feedback"],
  ["toast-feedback", "Toast Feedback"],
  ["selection-feedback", "Selection Feedback"],
  ["floating-feedback", "Floating feedback button"],
  ["report-problem", "Report a problem"],
  ["error-feedback", "Error page"],
  ["was-this-helpful", "Was this helpful?"],
  ["after-task-rating", "After-task rating"],
  ["cancel-flow-survey", "Cancel-flow survey"],
];

const cells = {};
const consoleByVariant = {};
let thumbsMade = 0;
function thumb(rel) {
  const src = `${EV}/${rel}`,
    dst = `${EV}/thumbs/${rel}`;
  if (!fs.existsSync(src)) return null;
  if (!fs.existsSync(dst)) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    try {
      execFileSync("sips", ["-Z", "320", src, "--out", dst], {
        stdio: "ignore",
      });
      thumbsMade++;
    } catch {
      return rel;
    }
  }
  return `thumbs/${rel}`;
}
for (const v of variants) {
  const f = `${EV}/data/${v.id}.json`;
  if (!fs.existsSync(f)) continue;
  const d = JSON.parse(fs.readFileSync(f, "utf8"));
  consoleByVariant[v.id] = d.console;
  for (const r of d.results) {
    const k = `${v.id}|${r.widget}`;
    const cell = (cells[k] ||= { fails: {}, items: [], shots: {} });
    cell.shots[`${r.vp}|${r.mode}|${r.state}`] = r.shot;
    for (const fl of derive(r)) {
      const code = fl.code;
      const e = (cell.fails[code] ||= {
        n: 0,
        where: new Set(),
        sample: fl.detail,
      });
      e.n++;
      e.where.add(`${r.vp}/${r.mode}/${r.state}`);
      cell.items.push({
        vp: r.vp,
        mode: r.mode,
        state: r.state,
        code,
        detail: fl.detail.slice(0, 600),
        shot: fl.shot || r.shot,
      });
    }
  }
}
for (const c of Object.values(cells))
  for (const e of Object.values(c.fails)) e.where = [...e.where];
// thumbnails: c288 'full' (fallback 'open'), light + dark
for (const [k, c] of Object.entries(cells)) {
  const pick = (mode) => {
    for (const s of ["full", "open", "idle"]) {
      const rel = c.shots[`c288|${mode}|${s}`];
      if (rel) return rel;
    }
    return null;
  };
  c.thumbLight = pick("light") && thumb(pick("light"));
  c.thumbDark = pick("dark") && thumb(pick("dark"));
}
const staticScan = fs.existsSync(`${EV}/data/static-scan.json`)
  ? JSON.parse(fs.readFileSync(`${EV}/data/static-scan.json`, "utf8"))
  : {};
const DATA = {
  variants: variants.map((v) => ({
    id: v.id,
    label: v.label,
    code: v.code,
    overlay: v.overlay?.note,
    opts: v.p
      ? {
          library: v.p.base,
          ...v.p.decoded.values,
          requestedRadius: v.p.radius,
        }
      : { library: "radix", ...presets[0].decoded.values },
  })),
  widgets: WIDGETS,
  codes: CODES,
  cells,
  console: consoleByVariant,
  findings: FINDINGS,
  staticScan: Object.fromEntries(
    Object.entries(staticScan).map(([k, v]) => [k, v.length]),
  ),
};

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sentimeter × shadcn presets</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--bg:#0f1115;--fg:#e8eaed;--mut:#9aa0a6;--line:#2a2e36;--card:#171a20;--bad:#ff6b6b;--warn:#f5b942;--ok:#4cc38a}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:13px/1.45 ui-sans-serif,system-ui,-apple-system,sans-serif}
h1{font-size:20px;margin:0}h2{font-size:15px;margin:28px 0 8px}header{padding:18px 20px;border-bottom:1px solid var(--line)}
.sub{color:var(--mut);margin-top:4px}main{padding:0 20px 60px}
.filters{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}
.chip{display:inline-flex;gap:4px;align-items:center;border:1px solid var(--line);border-radius:999px;padding:2px 8px;font-size:11px;background:var(--card);cursor:default;white-space:nowrap}
label.chip{cursor:pointer}.chip b{font-weight:600}
.c-OVF,.c-CLIP,.c-FOC,.c-FNT,.c-ERR,.c-RAD,.c-RADHOST{border-color:#7a3b3b;color:#ffb4b4}.c-T44,.c-TNARROW,.c-CTR,.c-A11Y{border-color:#7a5f2a;color:#ffd98a}.c-COL,.c-FOCWEAK,.c-GRAD,.c-TINY{border-color:#3d4a66;color:#aebfe8}
.wrap{overflow:auto;border:1px solid var(--line);border-radius:10px;max-height:78vh}
table{border-collapse:separate;border-spacing:0;min-width:100%}th,td{border-bottom:1px solid var(--line);border-right:1px solid var(--line);padding:6px;vertical-align:top}
thead th{position:sticky;top:0;background:#12151a;z-index:3;text-align:left;font-weight:600;min-width:190px}
th.row,td.row{position:sticky;left:0;background:#12151a;z-index:2;min-width:150px;max-width:150px;font-weight:600}thead th.row{z-index:4}
.vcode{font-weight:400;color:var(--mut);font-size:11px}
td.cell{min-width:190px;cursor:pointer}td.cell:hover{background:#1b1f27}td.cell.bad{box-shadow:inset 0 0 0 2px #7a3b3b55}
.thumbs{display:flex;gap:4px}.thumbs div{flex:1;min-height:44px;background:#fff1;border-radius:4px;overflow:hidden;display:flex;align-items:flex-start}.thumbs img{width:100%;height:auto;max-height:160px;object-fit:contain;object-position:top left;display:block}
.marks{display:flex;flex-wrap:wrap;gap:3px;margin-top:5px}.marks .chip{font-size:10px;padding:0 6px}
.nodata{color:var(--mut);font-size:11px}
dialog{background:var(--card);color:var(--fg);border:1px solid var(--line);border-radius:12px;padding:0;width:min(1500px,96vw);max-height:94vh}dialog::backdrop{background:#000b}
.dh{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--line);position:sticky;top:0;background:var(--card);z-index:2}
.db{padding:12px 16px;overflow:auto}.sel{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}
button{background:#232731;color:var(--fg);border:1px solid var(--line);border-radius:6px;padding:4px 10px;cursor:pointer;font:inherit}button.on{background:#3b4a7a;border-color:#5a6faf}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pair figure{margin:0}.pair img{max-width:100%;border:1px solid var(--line);border-radius:6px;background:#888}.pair figcaption{color:var(--mut);margin-bottom:4px}
table.list td,table.list th{font-size:12px;border:0;border-bottom:1px solid var(--line);padding:4px 6px;min-width:0}table.list{width:100%}
code{font:11px ui-monospace,monospace;color:#cfd3da}.small{font-size:11px;color:var(--mut)}
.pt td,.pt th{font-size:12px;padding:5px 8px;min-width:0;position:static}.pt thead th{position:static}
</style></head><body>
<header><h1>Sentimeter widgets across real shadcn presets</h1><div class="sub">16 widgets (15 + the inline Emoji variant) × 12 presets + 3 overlays. Thumbnails: 288px container, most-open state, light | dark. FOCWEAK and the success-green are informational; the numbered findings below are the judged defects. Click a cell for every viewport, mode and state, plus each failed check. Generated ${new Date().toISOString().slice(0, 10)}.</div></header>
<main>
<h2>Findings <span class="small">(hand-judged after looking at the screenshots; details and shots in FINDINGS.md)</span></h2>
<table class="list pt" id="findings"></table>
<h2>Failed checks <span class="small">(tick to show only cells with that failure)</span></h2>
<div class="filters" id="filters"></div>
<div class="wrap"><table id="grid"></table></div>
<h2>Presets and options</h2>
<table class="list pt" id="presets"></table>
<h2>Console warnings and errors seen while capturing</h2><div id="cons"></div>
</main>
<dialog id="dlg"><div class="dh"><div id="dt"></div><button onclick="dlg.close()">Close ✕</button></div><div class="db" id="db"></div></dialog>
<script>
const D=${JSON.stringify(DATA).replace(/</g, "\\u003c")};
const $=s=>document.querySelector(s);
const active=new Set();
function mk(){
  const f=$('#filters');f.innerHTML='';
  const used={};for(const c of Object.values(D.cells))for(const k in c.fails)used[k]=(used[k]||0)+1;
  for(const k of Object.keys(D.codes)){const l=document.createElement('label');l.className='chip c-'+k;l.title=D.codes[k];l.innerHTML='<input type=checkbox data-k='+k+'> <b>'+k+'</b> '+D.codes[k]+' <span class=small>('+(used[k]||0)+' cells)</span>';f.appendChild(l)}
  f.onchange=e=>{const k=e.target.dataset.k;e.target.checked?active.add(k):active.delete(k);draw()};
}
function draw(){
  const g=$('#grid');let h='<thead><tr><th class=row>Widget</th>'+D.variants.map(v=>'<th>'+v.label+'<div class=vcode>'+v.id.split('-')[0]+' · '+(v.overlay?'overlay on b0':v.code+' · '+v.opts.library)+'</div></th>').join('')+'</tr></thead><tbody>';
  for(const [wid,wn] of D.widgets){h+='<tr><td class=row>'+wn+'</td>';
    for(const v of D.variants){const c=D.cells[v.id+'|'+wid];
      if(!c){h+='<td class=nodata>no data</td>';continue}
      const ks=Object.keys(c.fails);const hide=active.size&&![...active].some(k=>ks.includes(k));
      const sev=ks.some(k=>['OVF','CLIP','FOC','FNT','ERR','RAD','RADHOST'].includes(k));
      h+='<td class="cell'+(sev?' bad':'')+'" data-v="'+v.id+'" data-w="'+wid+'" style="'+(hide?'opacity:.18':'')+'"><div class=thumbs><div>'+(c.thumbLight?'<img loading=lazy src="'+c.thumbLight+'">':'')+'</div><div>'+(c.thumbDark?'<img loading=lazy src="'+c.thumbDark+'">':'')+'</div></div><div class=marks>'+(ks.length?ks.map(k=>'<span class="chip c-'+k+'" title="'+(D.codes[k]+': '+c.fails[k].sample).replace(/"/g,"&quot;")+'">'+k+' '+c.fails[k].n+'</span>').join(''):'<span class="chip" style="color:#7fd6a8;border-color:#2c6045">clean</span>')+'</div></td>'}
    h+='</tr>'}
  g.innerHTML=h+'</tbody>';
}
$('#grid').onclick=e=>{const td=e.target.closest('td.cell');if(td)openCell(td.dataset.v,td.dataset.w)};
let cur=null;
function openCell(v,w,vp,st){
  cur={v,w,vp:vp||cur?.vp&&cur.v===v&&cur.w===w?cur.vp:'c288',st:st||'full'};if(vp)cur.vp=vp;if(st)cur.st=st;
  const c=D.cells[v+'|'+w];const V=D.variants.find(x=>x.id===v);
  $('#dt').innerHTML='<b>'+D.widgets.find(x=>x[0]===w)[1]+'</b> × '+V.label+' <span class=small>'+(V.overlay||V.code+' · '+V.opts.library+' · style '+V.opts.style+' · base '+V.opts.baseColor+' · theme '+V.opts.theme+' · font '+V.opts.font+' · radius '+V.opts.radius)+'</span>';
  const vps=['1280','390','c288'],sts=['idle','open','full','sent'];
  let h='<div class=sel>Viewport: '+vps.map(x=>'<button class="'+(cur.vp===x?'on':'')+'" onclick="openCell(\\''+v+'\\',\\''+w+'\\',\\''+x+'\\')">'+(x==='c288'?'288px container':x==='390'?'390px phone':'1280px')+'</button>').join('')+' &nbsp; State: '+sts.map(x=>'<button class="'+(cur.st===x?'on':'')+'" onclick="openCell(\\''+v+'\\',\\''+w+'\\',null,\\''+x+'\\')">'+x+'</button>').join('')+'</div><div class=pair>';
  for(const m of ['light','dark']){const s=c.shots[cur.vp+'|'+m+'|'+cur.st];h+='<figure><figcaption>'+m+' · '+cur.vp+' · '+cur.st+'</figcaption>'+(s?'<a href="'+s+'" target=_blank><img src="'+s+'"></a>':'<span class=small>not captured (state not reachable)</span>')+'</figure>'}
  h+='</div><h3>Failed checks</h3>';
  const items=c.items.slice().sort((a,b)=>(a.code<b.code?-1:1));
  if(!items.length)h+='<div class=small>None.</div>';else{h+='<table class=list><tr><th>check<th>viewport<th>mode<th>state<th>detail</tr>'+items.map(i=>'<tr><td><span class="chip c-'+i.code+'">'+i.code+'</span><td>'+i.vp+'<td>'+i.mode+'<td>'+i.state+'<td><code>'+i.detail.replace(/</g,'&lt;')+'</code>'+(i.shot&&i.code==='FOC'?' <a href="'+i.shot+'" target=_blank>shot</a>':'')+'</tr>').join('')+'</table>'}
  h+='<div class=small style="margin-top:8px">Full-gallery screenshots: '+vps.filter(x=>x!=='c288').flatMap(x=>['light','dark'].map(m=>'<a href="shots/'+v+'/gallery__'+x+'__'+m+'.png" target=_blank>'+x+' '+m+'</a>')).join(' · ')+'</div>';
  $('#db').innerHTML=h;if(!dlg.open)dlg.showModal();
}
const dlg=$('#dlg');dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
function pre(){
  let h='<thead><tr><th>Preset<th>Code<th>Library<th>Style<th>Base colour<th>Accent theme<th>Font<th>Heading<th>Radius<th>Create URL</tr></thead><tbody>';
  for(const v of D.variants){const o=v.opts;h+='<tr><td>'+v.id+(v.overlay?'<div class=small>'+v.overlay+'</div>':'')+'<td><code>'+v.code+'</code><td>'+o.library+'<td>'+o.style+'<td>'+o.baseColor+'<td>'+o.theme+'<td>'+o.font+'<td>'+o.fontHeading+'<td>'+o.radius+(o.requestedRadius&&o.requestedRadius.toLowerCase()!==o.radius?' <span class=small>(asked '+o.requestedRadius+'; style locks it)</span>':'')+'<td><a style="color:#8ab4ff" href="https://ui.shadcn.com/create?preset='+v.code+'">create?preset='+v.code+'</a></tr>'}
  $('#presets').innerHTML=h+'</tbody>';
  let c='';for(const [v,list] of Object.entries(D.console)){if(!list.length)continue;c+='<h3 class=small style="margin:8px 0 2px">'+v+'</h3>'+list.map(x=>'<div><code>'+x.message.replace(/</g,'&lt;')+'</code> <span class=small>('+x.widgets.join(', ')+')</span></div>').join('')}
  $('#cons').innerHTML=c||'<span class=small>None.</span>';
}
function fin(){
  const sev={major:'#ffb4b4',minor:'#ffd98a',nit:'#aebfe8',blocker:'#ff6b6b'};
  $('#findings').innerHTML='<thead><tr><th>Id<th>Severity<th>Widget<th>Preset<th>Actual<th>Shots</tr></thead><tbody>'+D.findings.map(f=>'<tr><td><b>'+f.id+'</b><td style="color:'+sev[f.severity]+'">'+f.severity+'<td>'+f.widget+'<td>'+f.preset+'<td>'+f.actual.slice(0,260).replace(/</g,'&lt;')+(f.actual.length>260?'…':'')+'<td>'+f.shots.map((s,i)=>'<a style="color:#8ab4ff" href="'+s+'" target=_blank>'+(i+1)+'</a>').join(' ')+'</tr>').join('')+'</tbody>';
}
mk();draw();pre();fin();
</script></body></html>`;
fs.writeFileSync(`${EV}/report.html`, html);
console.log(
  `report.html written (${(html.length / 1e6).toFixed(1)} MB), cells: ${Object.keys(cells).length}, new thumbnails: ${thumbsMade}`,
);

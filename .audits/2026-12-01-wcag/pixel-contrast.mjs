// Usage: node pixel-contrast.mjs <siteDir> <page> <selector-list>
// For text the scanner cannot judge (text over images or overlay layers), screenshot the page with all
// text made transparent, then compare each text element's color with the real pixels behind it.
// Reports the worst-case (lowest) contrast per element using the 98th-percentile closest background pixel.
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, resolve } from "node:path";

const [siteDir, page, selectors] = process.argv.slice(2);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const server = createServer((req, res) => { let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
  const f = join(siteDir, p); if (!f.startsWith(resolve(siteDir)) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" }); res.end(readFileSync(f)); });
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe"].find(existsSync);
const port = 9900 + Math.floor(Math.random() * 90);
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cd-px-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets; for (let i = 0; i < 80 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } }
const ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
await new Promise(ok => ws.onopen = ok);
let id = 0; const pending = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (pending[m.id]) { pending[m.id](m); delete pending[m.id]; } };
const send = (method, params = {}) => new Promise(r => { pending[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
await send("Page.enable"); await send("Runtime.enable"); await send("Page.setBypassCSP", { enabled: true });
for (const [name, w, h, mobile] of [["desktop", 1280, 900, false], ["mobile", 375, 812, true]]) {
  await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: base + page }); await sleep(1800);
  await ev("document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in'))");
  await ev("window.scrollTo(0,0)"); await sleep(300);
  // Collect every element in the selector list that directly holds visible text
  const items = await ev(`(()=>{const out=[];for(const root of document.querySelectorAll(${JSON.stringify(selectors)})){
    for(const el of [root,...root.querySelectorAll('*')]){ if(![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())) continue;
      const r=el.getBoundingClientRect(); const cs=getComputedStyle(el); if(!r.width||!r.height||cs.visibility==='hidden') continue;
      out.push({text:el.textContent.trim().replace(/\\s+/g,' ').slice(0,40),color:cs.color,size:parseFloat(cs.fontSize),weight:+cs.fontWeight,x:r.left+scrollX,y:r.top+scrollY,w:r.width,h:r.height});}}return out;})()`);
  await ev("(()=>{const s=document.createElement('style');s.textContent='*{color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important;caret-color:transparent!important}';document.head.appendChild(s);document.querySelectorAll('*').forEach(e=>{e.style.setProperty('color','transparent','important');e.style.setProperty('text-shadow','none','important');e.style.setProperty('text-decoration-color','transparent','important')})})()");
  await sleep(300);
  const shot = (await (async()=>{const lm=(await send("Page.getLayoutMetrics")).result.cssContentSize;return send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{x:0,y:0,width:lm.width,height:lm.height,scale:1}});})()).result.data;
  const res = await ev(`(async()=>{const img=new Image();img.src='data:image/png;base64,${shot}';await img.decode();
    const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
    const L=(r,gg,b)=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4};return 0.2126*f(r)+0.7152*f(gg)+0.0722*f(b)};
    const items=${JSON.stringify(items)};
    return items.map(it=>{const m=it.color.match(/[\\d.]+/g).map(Number);const fl=L(m[0],m[1],m[2]);
      const d=g.getImageData(Math.round(it.x),Math.round(it.y),Math.max(1,Math.round(it.w)),Math.max(1,Math.round(it.h)-4)).data;
      const ratios=[];for(let i=0;i<d.length;i+=16){const bl=L(d[i],d[i+1],d[i+2]);const [a,b]=bl>fl?[bl,fl]:[fl,bl];ratios.push((a+0.05)/(b+0.05));}
      ratios.sort((a,b)=>a-b);const worst=ratios[Math.floor(ratios.length*0.02)];
      const large=it.size>=24||(it.size>=18.66&&it.weight>=700);const need=large?3:4.5;
      return {dbg:'y='+Math.round(it.y)+' h='+Math.round(it.h)+' img='+img.width+'x'+img.height,text:it.text,size:it.size,weight:it.weight,color:it.color,worst:+worst.toFixed(2),need,pass:worst>=need};});})()`);
  console.log(`== ${page} ${name}`);
  for (const r of res) console.log(`${r.pass ? "PASS" : "FAIL"} ${String(r.worst).padStart(5)} (need ${r.need}) ${r.size}px/${r.weight} ${r.color} "${r.text}" ${r.dbg}`);
}
ws.close(); proc.kill(); server.close(); process.exit(0);

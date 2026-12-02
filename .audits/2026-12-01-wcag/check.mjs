// Usage: node check.mjs <siteDir> <out.json>
// Serves <siteDir> on localhost, loads every top-level .html page in headless Chrome and records:
// off-site requests, cookies, browser storage, CSP violations, console errors, axe-core WCAG 2.1 A/AA
// results, and a keyboard Tab walk (does each stop show a visible focus indicator?).
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, extname, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [siteDir, outFile] = process.argv.slice(2);
const here = dirname(fileURLToPath(import.meta.url));
const axeSrc = readFileSync(join(here, "node_modules/axe-core/axe.min.js"), "utf8");
const pages = readdirSync(siteDir).filter(f => f.endsWith(".html")).sort();
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml" };
const server = createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = join(siteDir, p);
  if (!f.startsWith(resolve(siteDir)) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end("nf"); return; }
  res.writeHead(200, { "content-type": types[extname(f)] || "application/octet-stream" }); res.end(readFileSync(f));
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const base = `http://127.0.0.1:${server.address().port}/`;

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"].find(existsSync);
const port = 9400 + Math.floor(Math.random() * 500);
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "cd-a11y-"))}`, "about:blank"], { stdio: "ignore" });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets; for (let i = 0; i < 80 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } }
const ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
let id = 0; const pending = {}; let requests = [], errors = [];
ws.onmessage = e => { const m = JSON.parse(e.data);
  if (pending[m.id]) { pending[m.id](m); delete pending[m.id]; return; }
  if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
  if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.text);
  if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(m.params.entry.text); };
const send = (method, params = {}) => new Promise(r => { pending[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
const ev = async expr => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
for (const d of ["Runtime", "Log", "Network", "Page"]) await send(d + ".enable");
await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.__csp=[];document.addEventListener('securitypolicyviolation',e=>__csp.push(e.violatedDirective+' '+e.blockedURI));" });

const report = { base, chrome, axe: "axe-core 4.10.3, tags wcag2a wcag2aa wcag21a wcag21aa", pages: {} };
for (const page of pages) {
  const r = {};
  // Pass 1: privacy and security, real CSP
  requests = []; errors = [];
  await send("Network.clearBrowserCookies");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  await send("Page.navigate", { url: base + page }); await sleep(1800);
  await ev("window.scrollTo(0, document.body.scrollHeight)"); await sleep(600);
  r.offsite = [...new Set(requests.filter(u => !u.startsWith(base) && !u.startsWith("data:")))];
  r.requests = requests.length;
  r.cookies = (await send("Network.getAllCookies")).result.cookies.map(c => c.name + "@" + c.domain);
  r.storage = await ev("({local: localStorage.length, session: sessionStorage.length, cookie: document.cookie})");
  r.csp = await ev("__csp");
  r.errors = [...errors];
  r.fonts = await ev("document.fonts.ready.then(()=>[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family+' '+f.weight))");
  r.lang = await ev("document.documentElement.lang");
  r.title = await ev("document.title");
  r.headings = await ev("[...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h=>h.tagName+': '+h.textContent.trim().replace(/\\s+/g,' ').slice(0,60))");
  // Keyboard walk: Tab through the page, record each stop and whether a focus indicator is drawn
  await ev("window.scrollTo(0,0); document.activeElement && document.activeElement.blur()");
  const stops = []; const seen = new Set();
  for (let i = 0; i < 90; i++) {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await sleep(40);
    const s = await ev(`(()=>{const el=document.activeElement; if(!el||el===document.body) return null;
      const cs=getComputedStyle(el); const r=el.getBoundingClientRect();
      const outline = cs.outlineStyle!=='none' && parseFloat(cs.outlineWidth)>0;
      const shadow = cs.boxShadow && cs.boxShadow!=='none';
      const label=(el.getAttribute('aria-label')||el.textContent||el.getAttribute('alt')||'').trim().replace(/\\s+/g,' ').slice(0,50);
      if(!el.dataset.tabk) el.dataset.tabk=String(Math.random()); return {key: el.dataset.tabk, tag: el.tagName, label, visible: r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.opacity!=='0', indicator: outline||shadow, outline: cs.outlineStyle+' '+cs.outlineWidth+' '+cs.outlineColor};})()`);
    if (!s) continue; if (seen.has(s.key)) break; seen.add(s.key); stops.push(s);
  }
  r.tabStops = stops.length;
  r.focusProblems = stops.filter(s => !s.indicator || !s.visible).map(s => ({ tag: s.tag, label: s.label, visible: s.visible, outline: s.outline }));
  // Pass 2: axe-core at desktop and phone width (CSP bypassed only so the test engine can run)
  r.axe = {};
  for (const [name, w, h, mobile] of [["desktop", 1280, 900, false], ["mobile", 375, 812, true]]) {
    await send("Page.setBypassCSP", { enabled: true });
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
    await send("Page.navigate", { url: base + page }); await sleep(1500);
    await ev("document.querySelectorAll('.reveal').forEach(e=>e.classList.add('in')); window.scrollTo(0,0)"); await sleep(300);
    await ev(axeSrc);
    const res = await ev(`axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']},resultTypes:['violations','incomplete']}).then(r=>({
      violations:r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>({target:n.target.join(' '),html:n.html.slice(0,140),why:(n.any[0]||n.all[0]||n.none[0]||{}).message}))})),
      incomplete:r.incomplete.map(v=>({id:v.id,count:v.nodes.length,nodes:v.nodes.map(n=>({target:n.target.join(' '),text:(n.html||'').replace(/<[^>]+>/g,'').trim().slice(0,40),why:(n.any[0]||n.all[0]||n.none[0]||{}).message,data:(n.any[0]||{}).data}))}))}))`);
    r.axe[name] = res;
    await send("Page.setBypassCSP", { enabled: false });
  }
  report.pages[page] = r;
  const v = Object.entries(r.axe).map(([k, x]) => `${k}:${x.violations.reduce((a, b) => a + b.nodes.length, 0)}`).join(" ");
  console.log(`${page.padEnd(36)} offsite=${r.offsite.length} cookies=${r.cookies.length} storage=${r.storage.local + r.storage.session}${r.storage.cookie ? "+cookie" : ""} csp=${r.csp.length} err=${r.errors.length} fonts=${r.fonts.length} tab=${r.tabStops} focusProblems=${r.focusProblems.length} axe ${v}`);
}
writeFileSync(outFile, JSON.stringify(report, null, 1));
ws.close(); proc.kill(); server.close(); process.exit(0);

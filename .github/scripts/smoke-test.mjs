// Deploy smoke test for the website. Copy of tests/browser-check.mjs in the survivor-readiness
// source repository; keep the two in sync. Usage: node .github/scripts/smoke-test.mjs <page.html> [--smoke]
//   --smoke runs only the deploy smoke test (checks a, d, e, f).
// A page without the calculator (the launch placeholder) gets checks d and e only.
// Chrome: set CHROME_PATH, or the usual install locations are tried.
// The clock is pinned to the sample planning date (SR_CLOCK, default 2026-12-01) so the
// sample figures and the preview end date do not depend on the day the check runs.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const smoke = args.includes("--smoke");
const file = args.find(a => !a.startsWith("--"));
if (!file) { console.error("Usage: node tests/browser-check.mjs <page.html> [--smoke]"); process.exit(2); }
const html = readFileSync(file, "utf8");
const isTool = /<script id="engine">/.test(html) || /id="headlineStatus"/.test(html);
const clock = process.env.SR_CLOCK || "2026-12-01";

const chrome = [process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(p => p && existsSync(p));
if (!chrome) { console.error("No Chrome found. Set CHROME_PATH."); process.exit(2); }

const results = [];
const check = (id, name, pass, detail = "") => results.push([pass ? "PASS" : "FAIL", id, name, pass ? "" : String(detail).slice(0, 300)]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const profile = mkdtempSync(join(tmpdir(), "sr-check-"));
const port = 9300 + Math.floor(Math.random() * 600);
const proc = spawn(chrome, ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
  "--no-sandbox", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
let ws;
try {
  let targets;
  for (let i = 0; i < 80 && !targets; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); } catch { await sleep(250); } }
  if (!targets) throw new Error("Chrome did not start");
  ws = new WebSocket(targets.find(t => t.type === "page").webSocketDebuggerUrl);
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  let id = 0; const pending = {}; const errors = []; const requests = []; const navigations = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (pending[m.id]) { pending[m.id](m); delete pending[m.id]; return; }
    if (m.method === "Runtime.exceptionThrown") errors.push("exception: " + m.params.exceptionDetails.text + " " + (m.params.exceptionDetails.exception?.description || ""));
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push("log: " + m.params.entry.text);
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push("console: " + JSON.stringify(m.params.args).slice(0, 200));
    if (m.method === "Network.requestWillBeSent") requests.push(m.params.request.url);
    if (m.method === "Page.frameRequestedNavigation" || m.method === "Page.navigatedWithinDocument") navigations.push(m.params.url);
  };
  const send = (method, params = {}) => new Promise(r => { pending[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async expr => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
    return r.result.result.value;
  };
  for (const d of ["Runtime", "Log", "Network", "Page"]) await send(d + ".enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  const [y, mo, d] = clock.split("-").map(Number);
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{
    window.__csp=[];document.addEventListener('securitypolicyviolation',e=>__csp.push(e.violatedDirective+' '+e.blockedURI));
    const Real=Date, fixed=new Real(${y},${mo - 1},${d},12,0,0).getTime(), start=Real.now();
    function Pinned(...a){ if(!new.target) return new Pinned().toString(); return a.length ? new Real(...a) : new Real(fixed+(Real.now()-start)); }
    Pinned.prototype=Real.prototype; Pinned.now=()=>fixed+(Real.now()-start); Pinned.UTC=Real.UTC; Pinned.parse=Real.parse;
    window.Date=Pinned;})()` });
  const pageUrl = pathToFileURL(resolve(file)).href;
  await send("Page.navigate", { url: pageUrl });
  await sleep(2500);
  navigations.length = 0;

  const text = () => ev("document.body.innerText");
  const attrs = () => ev(`[...document.querySelectorAll('*')].flatMap(el=>['aria-label','title','alt','placeholder','aria-description'].map(a=>el.getAttribute(a)).filter(Boolean)).join('\\n')`);
  const views = {};

  // e. Content Security Policy
  {
    const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
    const policy = meta ? Object.fromEntries(meta[1].split(";").map(s => s.trim().split(/\s+/)).map(([k, ...v]) => [k, v])) : null;
    check("e", "CSP meta tag present", !!policy);
    if (policy) {
      const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(([, code]) => `'sha256-${createHash("sha256").update(code, "utf8").digest("base64")}'`);
      const src = policy["script-src"];
      check("e", "default-src 'none'", policy["default-src"]?.join(" ") === "'none'", policy["default-src"]);
      check("e", "connect-src 'none' (or no connect-src under default-src 'none')", (policy["connect-src"] || ["'none'"]).join(" ") === "'none'", policy["connect-src"]);
      if (scripts.length) {
        check("e", "scripts pinned by SHA-256 hash, one per script, nothing else", !!src && src.length === scripts.length &&
          src.every(s => /^'sha256-[A-Za-z0-9+/=]+'$/.test(s)) && scripts.every(h => src.includes(h)), src?.join(" "));
      } else {
        check("e", "page without scripts allows no scripts", !src || src.join(" ") === "'none'", src);
      }
      check("e", "no 'self' or 'unsafe-inline' for scripts", !(src || []).some(s => s === "'self'" || s === "'unsafe-inline'" || s === "'unsafe-eval'"), src?.join(" "));
      check("e", "no CSP violations while loading", (await ev("__csp")).length === 0, JSON.stringify(await ev("__csp")));
    }
  }

  if (isTool) {
    await ev("window.confirm=()=>true;window.print=()=>{}");
    // a. Sample family, planning date Dec 1, 2026
    const head = await ev("document.getElementById('headlineStatus').textContent");
    check("a", "sample headline $9,364 if service-connected, $5,923 if not", head.includes("If service-connected: $9,364") && head.includes("If not service-connected: $5,923"), head);
    check("a", "sample planning date Dec 1, 2026", (await ev("document.getElementById('planningDate').textContent")).includes("Dec 1, 2026"));
    views.calc = await text();
    check("a", "June 2038 to April 2044: $3,584 and $1,823", views.calc.includes("From June 2038 to April 2044, Jamie's estimated monthly income is $3,584 if VA pays survivor compensation (DIC), or $1,823 without that benefit."), "lowest-income sentence not found");

    // f. Trust lines, not-affiliated line, error email and rates line, on screen
    const site = html.match(/https:\/\/crossdaggersolutions\.com\/survivor-readiness\//)?.[0] || "https://crossdaggersolutions.com/survivor-readiness/";
    const email = "marcuslolofie@crossdaggersolutions.com";
    const lines = {
      "trust line": `Official site: ${site}. We never ask for your Social Security number or account numbers.`,
      "not-affiliated line": "Survivor Readiness is not affiliated with the Department of Veterans Affairs, the Department of Defense or the Social Security Administration.",
      "error report email": `See a number that looks wrong? Email ${email}.`,
      "rates line": new RegExp(`Rates as of [A-Z][a-z]+ \\d{1,2}, \\d{4}\\. Check for updates at ${site.replace(/[./]/g, "\\$&")}\\. Reopen your saved file once a year to update this guide\\.`)
    };
    const has = (t, want) => typeof want === "string" ? t.replace(/\s+/g, " ").includes(want) : want.test(t.replace(/\s+/g, " "));
    await ev("document.querySelector('[data-view=\"guide\"]').click()");
    await sleep(300);
    views.guide = await text();
    check("f","Burial allowance wording in the guide ($1,032 from October 1, 2026)",has(views.guide,"up to $1,032 plus a plot allowance (deaths on or after October 1, 2026)") && !has(views.calc + views.guide,"1,002"));
    // On screen the page shows "Rates as of {date}."; the full rates line with "Check for updates" and
    // "Reopen your saved file" is print-only by design (v6.0.1), so the screen check takes the date part.
    const onScreen = { ...lines, "rates line": /Rates as of [A-Z][a-z]+ \d{1,2}, \d{4}\./ };
    for (const [name, want] of Object.entries(onScreen)) check("f", name + (name === "rates line" ? " (Rates as of date)" : "") + " on screen", has(views.calc + "\n" + views.guide, want));
    // f. ... and in the printed guide (print-only content plus the page margin boxes)
    await send("Emulation.setEmulatedMedia", { media: "print" });
    await sleep(300);
    views.print = await text();
    const margins = await ev("document.getElementById('printMargins')?.textContent || ''");
    for (const [name, want] of Object.entries(lines)) {
      const inMargins = typeof want === "string" ? margins.includes(JSON.stringify(want).slice(1, -1)) || margins.includes(want) : want.test(margins);
      check("f", name + " in the printed guide", has(views.print, want), inMargins ? "only in margin boxes" : "missing");
    }
    check("f", "printed guide has page margin lines with page numbers", margins.includes("counter(pages)") && has(margins, lines["rates line"]), margins.slice(0, 200));
    await send("Emulation.setEmulatedMedia", { media: "" });
    await ev("document.querySelector('[data-view=\"calculator\"]').click()");
    await sleep(200);

    if (!smoke) {
      // j. v6.0.3 wording: top of the page, survivor link to the first calls, nothing extra in print
      const top = {
        "old headline gone": ["What income could your family count on after your veteran dies?", 0],
        "new headline": ["If something happens, what income could your family count on each month?", 1],
        "new intro paragraph": ["For military retiree families. Estimated monthly income from the Survivor Benefit Plan (SBP), VA survivor benefits (DIC) and Social Security after the retiree's death, as the children grow up. General information only.", 1],
        "tagline": ["Know the numbers now, so your family isn't guessing later.", 1],
        "survivor link": ["Has your spouse already died? Start with the first calls and the first 30 days.", 1]
      };
      const flat = views.calc.replace(/\s+/g, " ");
      for (const [name, [want, n]] of Object.entries(top)) {
        const count = typeof want === "string" ? flat.split(want).length - 1 : (flat.match(new RegExp(want, "g")) || []).length;
        check("j", `${name} appears ${n === 1 ? "once" : "nowhere"} on screen`, count === n, String(count));
      }
      check("j", "headline is the page's first h1", (await ev("document.querySelector('h1').textContent")) === top["new headline"][0]);
      check("j", "tab title", (await ev("document.title")) === "Survivor Readiness: what income could your family count on?", await ev("document.title"));
      check("j", "survivor link is a plain link to #firstCalls placed right above the h1", await ev(`(()=>{const a=document.getElementById('survivorLink');const h=document.querySelector('h1');return !!a&&a.tagName==='A'&&a.getAttribute('href')==='#firstCalls'&&a.closest('p').nextElementSibling===h;})()`));
      await ev("document.getElementById('survivorLink').click()");
      await sleep(900);
      const jump = await ev(`(()=>{const t=document.getElementById('firstCalls');const r=t&&t.getBoundingClientRect();return {guide:!document.getElementById('guide').hidden,focus:document.activeElement===t,text:t&&t.textContent,top:r&&Math.round(r.top),h:innerHeight};})()`);
      check("j", "survivor link opens the Family Guide at \"Start here: the first calls\"", jump.guide && jump.focus && jump.text === "Start here: the first calls" && jump.top >= -5 && jump.top < jump.h / 2, JSON.stringify(jump));
      await send("Emulation.setEmulatedMedia", { media: "print" });
      await sleep(300);
      const printed = (await text()).replace(/\s+/g, " ");
      check("j", "survivor link and tagline do not print", !printed.includes(top["survivor link"][0]) && !printed.includes(top.tagline[0]) && !printed.includes(top["new headline"][0]));
      await send("Emulation.setEmulatedMedia", { media: "" });
      await ev("document.querySelector('[data-view=\"calculator\"]').click()");
      await ev("scrollTo(0,0)");
      await sleep(300);
    }

    if (!smoke) {
      // b. Same family, "in 3 years"
      await ev("document.querySelector('[data-when=\"1\"]').click()");
      await sleep(400);
      const head3 = await ev("document.getElementById('headlineStatus').textContent");
      const t3 = await text();
      check("b", "in 3 years: planning date Dec 1, 2029", (await ev("document.getElementById('planningDate').textContent")).includes("Dec 1, 2029"));
      check("b", "in 3 years: $9,508 in both cases", (head3.match(/\$[\d,]+/g) || []).length >= 1 && (head3.match(/\$[\d,]+/g) || []).every(a => a === "$9,508"), head3);
      check("b", "in 3 years: lowest period $3,584", /From June 2038 to April 2044, Jamie's estimated monthly income is \$3,584\./.test(t3.replace(/\s+/g, " ")), "lowest-income sentence not found");
      views.three = t3;
      await ev("document.querySelector('[data-when=\"0\"]').click()");
      await sleep(400);
    }

    // d. No storage, no form submission (after using the page)
    await ev(`(()=>{const f=document.getElementById('f');const b=f.querySelector('#base');b.focus();b.value='3300';b.dispatchEvent(new Event('input',{bubbles:true}));
      try{f.requestSubmit()}catch(e){f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}))}})()`);
    for (const type of ["keyDown", "keyUp"]) await send("Input.dispatchKeyEvent", { type, key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: type === "keyDown" ? "\r" : undefined });
    await sleep(800);
    check("d", "form does not submit or navigate", navigations.length === 0 && (await ev("location.href")) === pageUrl && !(await ev("document.getElementById('f').hasAttribute('action')")), navigations.join(" "));
    const store = await ev(`(async()=>({ls:localStorage.length,ss:sessionStorage.length,cookie:document.cookie,idb:(await indexedDB.databases()).length,caches:(await caches.keys().catch(()=>[])).length}))()`);
    check("d", "nothing stored in the browser", store.ls + store.ss + store.idb + store.caches === 0 && store.cookie === "", JSON.stringify(store));

    if (!smoke) {
      // g. Projected VA rate note
      const notes = () => ev(`[...document.querySelectorAll('.va-projected')].filter(e=>e.offsetParent!==null||e.getClientRects().length).map(e=>e.textContent)`);
      await ev("document.getElementById('base').value='3200';document.getElementById('base').dispatchEvent(new Event('input',{bubbles:true}))");
      await sleep(300);
      const projected = await notes();
      check("g", "projected VA note shown where the sample uses projected rates", projected.length > 0 &&
        projected.every(t => t === "The VA portion uses a projected rate for December 2026. VA has not yet published the official table."), JSON.stringify(projected));
      await ev("const c=document.getElementById('cause');c.value='n';c.dispatchEvent(new Event('input',{bubbles:true}));c.dispatchEvent(new Event('change',{bubbles:true}))");
      await sleep(400);
      const calcNoDIC = await notes();
      await ev("document.querySelector('[data-view=\"guide\"]').click()"); await sleep(300);
      const guideNoDIC = await notes();
      const bodyNoDIC = await text();
      check("g", "no projected VA note when no VA rate is used", calcNoDIC.length === 0 && guideNoDIC.length === 0 && !/projected rate/i.test(bodyNoDIC), JSON.stringify([calcNoDIC, guideNoDIC]));
      await ev("document.querySelector('[data-view=\"calculator\"]').click()");

      // h, i. Customer-facing text and screen reader text
      const all = Object.values(views).join("\n") + "\n" + bodyNoDIC + "\n" + (await attrs()) + "\n" + (await ev("document.title"));
      check("h", "no em dashes in page text, print text or screen reader text", !all.includes("\u2014") && !/&mdash;/i.test(html), all.match(/.{0,40}\u2014.{0,40}/)?.[0]);
      check("i", "no \"right after\" in page text, print text or screen reader text", !/right after/i.test(all) && !/right after/i.test(html), all.match(/.{0,40}right after.{0,40}/i)?.[0]);
    }
  } else {
    // d. form check for pages without the calculator
    check("d", "page has no forms or scripts", !/<form|<script/i.test(html));
    check("d", "nothing stored in the browser", (await ev("localStorage.length+sessionStorage.length")) === 0 && (await ev("document.cookie")) === "");
  }

  // d. Nothing loaded from outside, no network requests, no errors
  const outside = requests.filter(u => u !== pageUrl && !u.startsWith("data:") && !u.startsWith("blob:"));
  check("d", "no network requests or outside files", outside.length === 0, outside.join(" "));
  check("d", "no console errors or CSP violations", errors.length === 0 && (await ev("__csp")).length === 0, errors.concat(await ev("__csp")).join(" | "));
} catch (error) {
  check("-", "browser check ran", false, error.stack || error);
} finally {
  try { ws?.close(); } catch {}
  proc.kill();
  await sleep(300);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}

console.log(`Browser check: ${file} (${isTool ? "calculator" : "page without calculator"}${smoke ? ", smoke test" : ""}, clock ${clock})`);
for (const r of results) console.log(r.filter(Boolean).join(" | "));
const passed = results.filter(r => r[0] === "PASS").length;
console.log(`${passed}/${results.length} browser checks passed.`);
if (passed !== results.length) process.exitCode = 1;

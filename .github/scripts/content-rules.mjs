// Content-rule check for the main website (AGENTS.md content rules).
// Usage: node .github/scripts/content-rules.mjs <siteDir>
// Checks every top-level .html page plus llms.txt and sitemap.xml. The survivor-readiness
// folders are excluded: they follow their own rules (for example the official term "retired pay").
// Exits 1 and lists every hit if any rule fails. No dependencies.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2] || ".";
const files = readdirSync(dir).filter(f => f.endsWith(".html")).concat(["llms.txt", "sitemap.xml"].filter(f => existsSync(join(dir, f))));
const PHONE = "719-357-6077", TEL = "tel:+17193576077";

const rules = [
  ["no em dashes", /\u2014/g],
  ["course name is \"Cadet Warfighter Instructor Course\"", /Combat Warfighter/gi],
  ["never \"retired\"; use \"veteran\"", /\bretired\b/gi],
  ["no SDVOSB claim", /\bSDVOSB\b/gi],
  ["no service-disabled claim", /service[- ]disabled/gi],
  ["no clearance mention", /\bclearances?\b/gi],
  ["\"credential holder\", not \"-certified\"", /\b(?:CBCP|CRMP|PMP)-certified\b/gi],
  ["no security or protective work", /protective security|executive (?:and event )?security|event security|physical security for|security services|\barmed\b/gi],
  ["legal name is \"Cross Dagger Solutions L.L.C.\"", /Cross Dagger Solutions,? (?:LLC\b|L\.L\.C(?!\.)|Inc\b)/g],
  ["\"veteran-owned\" lowercase except at the start of a sentence or line", /(?<=[A-Za-z0-9,;·][ \t]*)Veteran-owned/g],
  ["no prices: dollar figures (the founder's \"$4M+ in weapons systems and equipment\" Army record is allowed)", /\$\s?\d(?![0-9.,]*[KkMm]?\+?(?:<[^>]+>)*\s*in weapons systems and equipment under direct accountability)[0-9.,]*/g],
  ["no prices: \"starting at\"", /\bstarting (?:at|from)\b/gi],
  ["no hourly rates", /\bhourly\b|\bper hour\b|\/\s?(?:hr|hour)\b/gi],
  ["no \"zero loss\" claim", /\bzero loss\b/gi],
  ["only phone 719-357-6077", /\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b|tel:\+?\d+/g, m => m !== PHONE && m !== TEL],
  ["only email marcuslolofie@crossdaggersolutions.com", /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, m => m !== "marcuslolofie@crossdaggersolutions.com"],
];

let failures = 0;
for (const f of files) {
  const text = readFileSync(join(dir, f), "utf8");
  const lines = text.split(/\r?\n/);
  for (const [name, re, keep = () => true] of rules) {
    lines.forEach((line, i) => {
      for (const m of line.matchAll(re)) {
        if (!keep(m[0])) continue;
        failures++;
        console.log(`FAIL ${f}:${i + 1} ${name}: "${line.slice(Math.max(0, m.index - 40), m.index + m[0].length + 40).trim()}"`);
      }
    });
  }
}
console.log(failures ? `${failures} content-rule failure(s) in ${files.length} files` : `PASS content rules: ${files.length} files, ${rules.length} rules`);
process.exit(failures ? 1 : 0);

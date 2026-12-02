# SECURITY-NOTES: crossdaggersolutions.com

Kept per `.agents/skills/secure-site-build`. Records what was checked; it does not mean the site is secure.

## Host limits

- Static site on **GitHub Pages** with a custom domain (`CNAME`). GitHub Pages cannot send custom security headers, so each page sets its Content Security Policy and referrer policy with **meta tags**. Meta-tag limits: no `frame-ancestors` (clickjacking protection), no `report-uri`.
- The live site is published only by the GitHub Actions workflow `.github/workflows/deploy-pages.yml` (Pages source: GitHub Actions; the `github-pages` environment accepts deploys from `main` only, never tags). The `smoke-test` job must pass on the exact files before `deploy` runs.
- Branch protection on `main` (enforced by GitHub): pull request only, `smoke-test` required, branch up to date, no bypass including admins, no force pushes, no deletions. The local `.githooks/pre-push` guard stays as an extra catch on this computer.

## Third-party list

| Item | What | Why | What it can see |
|---|---|---|---|
| (none) | No outside scripts, fonts, trackers, widgets or embeds | | |

Fonts are self-hosted in `fonts/` (see 2026-11-30 below).

---

## 2026-11-30: self-host fonts; add AGENTS.md, skills and push guard

**What changed (branch `fix/self-host-fonts`):**
- Fonts (Saira Stencil One 400, Barlow Condensed 600/700, IBM Plex Sans 400/500/600, IBM Plex Mono 500; latin and latin-ext only) downloaded once from Google Fonts into `fonts/` as 10 WOFF2 files, with `fonts/fonts.css` and each font's SIL Open Font License (`fonts/OFL-*.txt`). Same font files Google served, unmodified.
- All 9 pages: removed the two Google preconnect tags and the Google stylesheet; added `<link rel="stylesheet" href="/fonts/fonts.css">`.
- Content Security Policy on all 9 pages: `style-src 'self' 'unsafe-inline'` (Google removed) and `font-src 'self'` (was `https://fonts.gstatic.com`).
- Added the owner's `AGENTS.md` and `.agents/skills/`, the push guard `.githooks/pre-push` (with `.gitattributes` keeping it in Unix line endings), and this file.
- Nothing else on the pages, the `CNAME` file or domain settings changed. No visible text changed.

**Effect:** visitors' browsers no longer contact Google when they load the site (previously their IP address, browser and page were shared with Google on every visit).

**Who reviewed:** checks run by Claude (AI). Owner sign-off: Marcus Lolofie (pending at time of writing).

| # | Check | Result | How checked |
|---|---|---|---|
| 1 | No secrets in repo or history | Pass | Pattern scan of full `git log -p`: 0 matches. Not a dedicated scanner. |
| 2 | Nothing sensitive in browser storage | Pass | No localStorage, sessionStorage, IndexedDB or document.cookie in any page. |
| 3 | Third-party list complete | Pass | Served the site on localhost and loaded all 9 pages in headless Chrome: 0 off-site requests on every page. |
| 4 | Outside scripts pinned with integrity | Pass / N/A | No off-site script or stylesheet tags remain. (Was a pre-existing fail because of Google Fonts.) |
| 5 | CSP present and tight | Pass, with noted exception | No outside sources. `script-src`/`style-src` still allow `'unsafe-inline'` because the pages use inline script and style blocks; moving them to files or hashes is a later improvement. No wildcards. 0 policy violations on all 9 pages. |
| 6 | HTTPS, no mixed content | Pass (pages); live setting not viewed | No `http://` URLs. `upgrade-insecure-requests` set. GitHub Pages "Enforce HTTPS" to be confirmed in repo settings. |
| 7 | Forms go only to approved handler | N/A | No forms. |
| 8 | Images carry no metadata | Pass | No EXIF, text chunks or GPS in any image. Fonts are not images. |
| 9 | No private details published | Pass | No street address, personal email or other phone in pages, `llms.txt` or `sitemap.xml`. |
| 10 | AGENTS.md content rules | Pass | No visible text changed. |
| 11 | Rebuild from a clean copy | Pass | No build step: the site is the files in the repository. |
| 12 | Rollback | Pass | `git revert <merge commit>` on a branch, merge, push; GitHub Pages republishes in about a minute. |
| 13 | Links and pages work | Partial | All 9 pages load with all fonts present (5 to 6 font faces each). Internal and external links not crawled this round. |
| 14 | Wrong-user test | N/A | No logins. |

**Known gaps / not checked:** link crawl; GitHub Pages HTTPS setting; `'unsafe-inline'` in script/style; no frame-ancestors via meta tag.

---

## 2026-11-30: add unlisted Survivor Readiness test page

**What changed (branch `feature/survivor-readiness-preview-2`, built on `fix/self-host-fonts`):** new page `survivor-readiness-preview/index.html`, the scrambled public build of Survivor Readiness (build SR-52C24567C2, from the private `survivor-readiness` repo) with `noindex, nofollow, noarchive`, a "test version, please don't share" banner, and an end date: after December 31, 2026 (visitor's clock) the page hides the tool and shows "This test has ended". Not linked from any page, not in `sitemap.xml`, not named in `robots.txt` (that file is public and would advertise the path). No other file changed.

**Unlisted is not private.** Anyone with the link can open it, and this repository is public, so the file is visible on GitHub. The page holds no personal data; visitors' figures never leave their browser.

**Who reviewed:** checks run by Claude (AI). Owner sign-off: Marcus Lolofie (pending at time of writing).

**Triage:** collects nothing; shows benefit estimates computed in the visitor's browser. If wrong: a test family misreads an estimate (testers are told it is a test). Signer: Marcus Lolofie. No logins, database, payments or uploads.

| # | Check | Result | How checked |
|---|---|---|---|
| 1 | Secrets | Pass | History pattern scan: 0. |
| 2 | Browser storage | Pass | None used. |
| 3 | Third parties | Pass | Page loads nothing off-site; policy `default-src 'none'`. |
| 4 | Integrity on outside scripts | N/A | None. |
| 5 | CSP | Pass, noted exception | Scripts allowed only by SHA-256 hash; `style-src 'unsafe-inline'` justified in the Survivor Readiness repo notes. 0 violations. |
| 6 | HTTPS / mixed content | Pass (page) | No `http://` URLs. |
| 7 | Forms | Pass | The page's form never submits (`form-action 'none'`). |
| 8 | Images | Pass | Logo embedded as data, no metadata chunks. |
| 9 | Private details | Pass | No family data, address or personal contact. Agency phone numbers only. |
| 10 | AGENTS.md content rules | Pass, two questions | No em dashes, no SDVOSB/certified-status wording, no prices. Owner to confirm: (a) official terms "retired pay"/"retiree"; (b) federal agency phone numbers in benefit content. |
| 11 | Rebuild | Pass | Clean rebuild of the page passed 72/72 checks (Survivor Readiness repo). |
| 12 | Rollback | Pass | Before merge: delete the branch. After: `git revert <merge commit>`, merge, push. |
| 13 | Links | Pass | 9 outbound source links checked (Survivor Readiness repo). |
| 14 | Wrong-user test | N/A | No logins. |

**Going live:** merging into `main` and pushing publishes `https://crossdaggersolutions.com/survivor-readiness-preview/`. Needs the owner's go-ahead and the push guard confirmation.

---

## 2026-11-30: test page updated to Survivor Readiness v5.4

**What changed (branch `update/survivor-readiness-v5.4`):** replaced `survivor-readiness-preview/index.html` with build SR-87B4884DAB (v5.4: new first screen, income summary on screen and printed page 1, "Page X of Y" print footer, wider Child columns). Same protections as before: `noindex, nofollow, noarchive`, "please don't share" banner, end date December 31, 2026, strict policy (`default-src 'none'`, scripts by SHA-256 hash). No other file changed.

**Checks:** 90/90 engine checks on this exact build; no console errors or policy violations; no off-site requests; printed PDFs checked for the page-1 content and page footers with no file path (recorded in the Survivor Readiness repo). Who reviewed: Claude (AI); owner approved publishing.

**Rollback:** `git revert <merge commit>` on a branch, merge, push.

---

## 2026-11-30: test page adds paid-use terms and attribution

Replaced `survivor-readiness-preview/index.html` with build SR-4EF10CB250: footer now states the tool is free for a family's own planning and that paid services, workshops or client appointments need a license from Cross Dagger Solutions L.L.C.; adds a client-use contact line (approved email and phone) and "Created with Survivor Readiness by Cross Dagger Solutions" on screen and on every printed page. No prices shown. Same protections (noindex, end date December 31, 2026, hashed-script policy). 90/90 checks; no console errors or policy violations; printed footer checked. Who reviewed: Claude (AI); owner approved.

---

## 2026-11-30: test page updated to Survivor Readiness v5.5

Replaced `survivor-readiness-preview/index.html` with build SR-57B6567820 (v5.5 pre-test corrections: lowest-income sentence on page 1, "Monthly estimate once payments begin" heading, gap coverage from money available when the drop begins (new optional field, kept on the visitor's device), conditional burial wording citing 38 CFR 3.1704). End date December 31, 2026 confirmed by the owner (controls access, not just the banner). Same protections. 109/109 checks; no console errors or policy violations; printed pages 1 to 3 checked. Who reviewed: Claude (AI); owner approved.

---

## 2026-12-01: test page updated to Survivor Readiness v5.6

Replaced `survivor-readiness-preview/index.html` with build SR-2D1B3355B6 (v5.6: headline now "after your veteran dies"; sample families start with the tax-free box unticked and show "Military retired pay is usually taxable. SBP paid to a survivor is also taxable. DIC is tax-free."; the box changes wording only, not amounts). End date moved by the owner to January 31, 2027 (controls access, not just the banner). Same protections (noindex, hashed-script policy, no network requests). 113/113 checks on source, 110/110 on the build; rendered page and 16-page printed guide checked. Who reviewed: Claude (AI); owner approved.

---

## 2026-12-01: test page updated to Survivor Readiness v5.7

Replaced `survivor-readiness-preview/index.html` with build SR-2E5E0787A9 (v5.7: comparison tables alternate white and light gray rows, bold column headings, darker row lines in print; the school table is grouped under "Service-connected" and "Not service-connected" headings). Styling and headings only; no amounts, dates or wording changed. End date stays January 31, 2027. Same protections (noindex, hashed-script policy, no network requests). 113/113 checks on source, 110/110 on the build; tables checked at print size in color and grayscale, at phone width, and in a 16-page printed guide. Who reviewed: Claude (AI); owner approved.

---

## 2026-12-01: test page updated to Survivor Readiness v5.8

Replaced `survivor-readiness-preview/index.html` with build SR-4D8C19233C (v5.8: SBP raises counted from the Retiree Account Statement date; timeline rows for each announced yearly raise (December 1 for SBP and VA, January 1 for Social Security); widow(er) Social Security amounts on the same raised basis as the tables; scenario labels "If service-connected" / "If not service-connected"; new gap wording; one typo fixed). Calculation change reviewed against the owner's expected figures (sample: $9,364 / $5,923 headline, $3,584 / $1,823 gap, SBP $1,823). End date stays January 31, 2027. Same protections (noindex, hashed-script policy, no network requests, no browser storage). 134/134 checks on source, 130/130 on the build; rendered page and 16-page printed guide checked. Built by Codex, reviewed by Claude (AI); owner approved.

---

## 2026-12-01: test page updated to Survivor Readiness v5.9

Replaced `survivor-readiness-preview/index.html` with build SR-EACD2B0612 (v5.9: page 1 sentence now says "if VA pays survivor compensation (DIC), or ... without that benefit", or one amount "whatever the cause of death" when DIC is paid for any cause; VA rates are now dated periods marked projected or published, and a note "The VA portion uses a projected rate for December 2026..." appears once beside each section that uses the projected rate; "Rates and sources" lists the projected figures and last check date). No dollar amounts changed (checked against v5.8 for three death dates). End date stays January 31, 2027. Same protections (noindex, hashed-script policy, no network requests, no browser storage). 146/146 checks on source, 142/142 on the build; rendered page and 16-page printed guide checked. Built by Codex, reviewed by Claude (AI); owner approved.

---

## 2026-12-01: test page updated to Survivor Readiness v6.0 (pre-launch hardening)

Replaced `survivor-readiness-preview/index.html` with build SR-099F0AA18F. Adds trust lines ("Official site: https://crossdaggersolutions.com/survivor-readiness/. We never ask for your Social Security number or account numbers." and a not-affiliated line) on screen and on every printed page; a printed footer on every page built from the rate data; an error-report mailto line. Policy (meta tag; GitHub Pages cannot send headers) is now `default-src 'none'; script-src <SHA-256 hashes>; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'`. `'self'` deliberately not added. `frame-ancestors` not set: it is ignored in a meta tag and needs a response header this host can't send. Accessibility: axe-core 4.10.2 (WCAG 2.1 A/AA) found 1 serious issue in v5.9 (keyboard access to sideways-scrolling tables), 0 in v6.0, desktop and phone, light and dark; manual checks for labels, keyboard, focus, contrast, table headers, chart text alternative and live announcements passed (no real screen reader test). Sample totals unchanged. Save, Open, Print, sample and guide tested under the policy: no violations, errors, outside requests or browser storage. Rollback tag `sr-v5.9`. Built by Codex, reviewed and finished by Claude (AI); owner approved.

---

## 2026-12-01: Survivor Readiness placeholder page

**What changed:** new page `survivor-readiness/index.html` at https://crossdaggersolutions.com/survivor-readiness/, the official address printed in every Survivor Readiness guide. Text only: opens to the public in 2027, invited testers use the link in their invitation, the "never ask for your Social Security number" line and the not-affiliated line. No link to the test page. `noindex, nofollow, noarchive`; not added to `sitemap.xml` or `robots.txt`. No other file changed. Owner requested it; reviewed by Claude (AI); owner approved publishing.

**Triage:** collects nothing; displays fixed text only. If wrong: a visitor sees outdated wording; no data at risk. Signs for it: the owner. No logins, database, payments or uploads.

**Policy (meta tag; the host cannot send headers):** `default-src 'none'; style-src 'sha256-SlHqZ1QTT92jN5NatkfHPBeSej+0ZuIXInbW66gYjLU='; img-src 'none'; font-src 'none'; connect-src 'none'; form-action 'none'; base-uri 'none'`. No scripts at all; the one inline style is allowed by its hash; fonts fall back to the visitor's own system fonts. `frame-ancestors` not set (ignored in a meta tag).

| # | Check | Result | How checked |
|---|---|---|---|
| 1 | No secrets | Pass | New file read in full; plain text, no keys or tokens |
| 2 | Nothing stored in the browser | Pass | No scripts on the page |
| 3 | Third-party list complete | Pass | No outside requests; page loads only itself |
| 4 | Outside scripts pinned | N/A | None |
| 5 | CSP present and tight | Pass | `default-src 'none'`, style allowed by hash only, no wildcards, no unsafe-inline |
| 6 | HTTPS, no mixed content | Pass | Checked on the live page after publishing |
| 7 | Forms | N/A | None |
| 8 | Image metadata | N/A | No images |
| 9 | No private details | Pass | Only the legal name; no address, phone or email |
| 10 | AGENTS.md content rules | Pass | Legal name "Cross Dagger Solutions L.L.C.", no em dashes, no status or certification wording, no prices |
| 11 | Rebuild from clean copy | Pass | Static file, no build step |
| 12 | Rollback | Pass | `git revert` the merge commit, or delete `survivor-readiness/` and push; previous site state is tag `sr-v6.0` |
| 13 | Links and pages work | Pass | One link (home page) checked live |
| 14 | Logins | N/A | None |

Also: axe-core 4.10.2 (WCAG 2.1 A/AA) found 0 issues in light and dark mode. Not checked: a real screen reader.

---

## 2026-12-01: test page updated to Survivor Readiness v6.0.1

Replaced `survivor-readiness-preview/index.html` with build SR-512FF788C2. Wording and print only: heading "Estimated monthly income once payments begin" with a separate "Planning date" line (no "right after" wording left, including the chart description and live announcement); the DIC total-rating date sentence now says it is about when the veteran dies; trust lines and the rates/update line also print as normal content at the top of page 1 and the end of the guide, for browsers without page-margin support; "Skip to results" link added as the first keyboard stop. No dollar amounts changed. Policy unchanged. axe-core 4.10.2: 0 issues before and after (desktop and phone, light and dark); keyboard walk passed with visible focus on every stop. 161/161 checks on source, 147/147 on the build; no outside requests, errors or browser storage. Not checked: printing from real Safari or Firefox (owner to test on own devices). Rollback tag `sr-v6.0`. Built by Codex, reviewed and finished by Claude (AI); owner approved.

---

## 2026-12-01: test page updated to Survivor Readiness v6.0.2

Replaced `survivor-readiness-preview/index.html` with build SR-7066232B94. Layout and navigation only: under 900px the form now comes before the results; a "See my results: $X/mo" bar is fixed to the bottom on phones (hidden while results are on screen, while a form field has focus, and in the Family Guide view; safe-area padding; viewport meta adds `viewport-fit=cover`); an "Edit my figures" button returns to the last changed field; "Start my family's plan" lands in the first field. New controls are 44px or taller, have visible focus, and do not print. No calculations, wording or print output changed (printed text identical to v6.0.1 apart from the build ID); desktop layout unchanged. Policy unchanged. axe-core 4.10.2: 0 issues (desktop and phone, light and dark). 165/165 checks on source, 147/147 on the build; no outside requests, errors or browser storage. Not checked: real iPhone Safari and Android devices (owner to test). Built by Claude (AI; Codex was out of usage) and owner approved. Rollback tag `sr-v6.0.1`.

---

## 2026-12-01: deploy gate (smoke test before anything goes live)

**What changed:** GitHub Pages switched from "deploy from a branch" to GitHub Actions. `.github/workflows/deploy-pages.yml` runs `smoke-test` on every pull request and on every push to `main`; on `main` it then packages the same files and runs `deploy` only if the smoke test passed. `.github/scripts/smoke-test.mjs` is a copy of `tests/browser-check.mjs` from the survivor-readiness source repo (keep in sync). Branch protection added to `main` (see Host limits). No token or deploy key was created: builds are copied into this repo by hand through a pull request. Published files are the same set as before (everything except dot folders), which still includes `AGENTS.md` and this file.
**Who reviewed:** checks run by Claude (AI). Owner sign-off: Marcus Lolofie (pending at time of writing).

| Smoke test (on the files about to go live) | Test page | Placeholder |
|---|---|---|
| a. Sample family Dec 1, 2026: $9,364 / $5,923; June 2038 to April 2044: $3,584 / $1,823 | Yes | n/a |
| d. Nothing loaded from outside, no network requests, no storage, form does not submit | Yes | Yes (no forms or scripts) |
| e. CSP meta: hash-pinned scripts, no 'self' or 'unsafe-inline', connect-src 'none' | Yes | Yes (no scripts allowed) |
| f. Trust lines, not-affiliated line, error email, rates line on screen and in print | Yes | n/a |

**Proof:** PR #2 replaced the test page with a build whose 2027 raise was 3.7% (headline $9,366 / $5,925). `smoke-test` failed (20/22), it showed as Required, and the merge button was disabled. Closed without merging; nothing deployed. PR #1 (this gate) passed and deployed build SR-7066232B94 through the gate (run #3). Rollback steps: `ROLLBACK.md` in the source repo.
**Note:** the smoke test pins the clock to 2026-12-01 so the sample figures and the test page end date do not depend on the day it runs.

---

## 2026-12-01: privacy notice, Terms page, wording, accessibility (WCAG 2.1 AA)

**What changed (branch `feature/legal-accessibility`):** "retired" to "veteran" (homepage x3, About title and share title, `llms.txt`); privacy notice: fonts sentence removed (fonts are self-hosted, no outside font request on any page), stray double period fixed, effective date December 1, 2026; "certified subcontract support" to "subcontract support from a CBCP and CRMP credential holder" (homepage and program advisory page); homepage 2026 work list: Aspen offsite line removed (owner to supply new wording); footer "Veteran-owned" lowercased mid-line on all 10 pages; new `terms.html` (owner's draft text, for attorney review) and a Terms link beside Privacy in every footer; sitemap updated; accessibility fixes (darker brass on light backgrounds, focus outline color, hero brass, caption backing, one heading level, two `role="group"`). Results in `.audits/2026-12-01-wcag/` (not published). `/survivor-readiness/` and `/survivor-readiness-preview/` not touched.

**Triage:** data level 0 (public site copy). Collects nothing; no logins, database, payments or uploads. If wrong: a visitor misreads the privacy notice or terms, or cannot read or reach part of a page. Review level: signer review plus attorney review of the Terms. Signer: Marcus Lolofie.

**Who reviewed:** checks run by Claude (AI). Owner sign-off: Marcus Lolofie (pending).

| # | Check | Result | How checked |
|---|---|---|---|
| 1 | No secrets in repo or history | Not re-run | No secrets-relevant files changed. Last full-history scan 2026-11-30. |
| 2 | Nothing sensitive in browser storage | Pass | All 10 pages in headless Chrome: 0 localStorage, 0 sessionStorage, 0 cookies. Code search: no storage or cookie calls. |
| 3 | Third-party list complete | Pass | All 10 pages: 0 requests to any host other than the site. Outbound links only (Google Calendar booking, Credly, LinkedIn, mailto, tel). |
| 4 | Outside scripts pinned with integrity | N/A | No off-site scripts or stylesheets. |
| 5 | CSP present and tight | Pass, noted exception unchanged | `terms.html` copies the existing policy. 0 violations on all 10 pages. `'unsafe-inline'` remains as noted 2026-11-30. |
| 6 | HTTPS, no mixed content | Pass (pages) | No `http://` resource URLs. 0 console errors. |
| 7 | Forms | N/A | No forms. |
| 8 | Images carry no metadata | N/A | No images changed. |
| 9 | No private details published | Pass | No street address; only 719-357-6077 and marcuslolofie@crossdaggersolutions.com. |
| 10 | AGENTS.md content rules | Pass | No em dashes, no SDVOSB, service-disabled or clearance wording, no "retired". "certified" appears only inside official credential names (Certified Business Continuity Professional, Certified Risk Management Professional, badge descriptions); page descriptions now say "credential holder". Legal name "Cross Dagger Solutions L.L.C." used in all 24 places it appears, including Terms, privacy notice, footers and structured data. Privacy notice booking fields confirmed by owner (first name, last name, email, topic, organization). |
| 11 | Rebuild | Pass | No build step. |
| 12 | Rollback | Pass | Before merge: delete the branch. After: `git revert <merge commit>` on a branch, pull request, merge. |
| 13 | Links and pages work | Pass | Internal links crawled on all 10 pages: none broken. Credly CBCP, CRMP and PMP links open badges issued to Marcus Lolofie. Booking link opens the Google Calendar booking page. LinkedIn blocks automated checks (HTTP 999), not verified. |
| 14 | Wrong-user test | N/A | No logins. |

**Known gaps / not checked:** screen reader read-through; 400% zoom by hand; LinkedIn link.

**Mistakes on this job:** first test run passed a relative folder path and served 404s (test tool, not the site); rerun with an absolute path. Rule: always pass absolute paths to the check scripts.

---

## 2026-12-02: remove security and protective work from the site

**What changed (branch `content/remove-security-work`):** owner instruction "No security or protective work on the site". Homepage "Cross Dagger work in 2026" list: removed "Critical-infrastructure physical security for a regional power utility" and "Protective security for K-12 graduation events" (the Aspen line was removed 2026-12-01). Risk assessment page, "Where this experience comes from": removed the same power-utility line. No other text changed.

**Triage:** data level 0; public copy only. Signer: Marcus Lolofie. **Reviewed:** checks by Claude (AI); owner sign-off pending.

| # | Check | Result | How checked |
|---|---|---|---|
| 3 | Third parties | Pass | Both changed pages: 0 off-site requests, 0 cookies, 0 storage. |
| 5 | CSP | Pass | 0 violations. |
| 10 | AGENTS.md content rules | Pass | No em dashes, retired, SDVOSB, clearance, service-disabled. |
| 13 | Links | Pass | No broken internal links; structured data valid. |
| - | Accessibility | Pass | axe-core WCAG 2.1 A/AA: 0 on both pages, desktop and phone. |

**Open for owner:** "Force-protection procedures ... red-cell tested" (homepage stat and risk page) and the partner line "when a client is flagged for a continuity or security gap, introduce us" were left unchanged.

---

## 2026-12-02: course name, VALEX entry, partner line, automated content-rule check

**What changed (branch `fix/course-name-valex`):** "Combat Warfighter Instructor Course" to "Cadet Warfighter Instructor Course" (homepage 2026 list, training page "Recent work"; no other occurrence in the repo). Homepage 2026 list: added "Observer/Controller, Fall Validation Exercise (VALEX), U.S. Air Force Academy: exercise of approximately 4,000 cadets" (prime contractor not named). Partner line: "a continuity or security gap" to "a continuity or risk gap". Force-protection stat unchanged (owner decision). New `.github/scripts/content-rules.mjs` (no dependencies) runs in the `smoke-test` job before deploy and fails on: em dashes, "Combat Warfighter", "retired", SDVOSB, service-disabled, clearance, "-certified", security or protective work wording, legal-name variants, mid-sentence "Veteran-owned", any phone other than 719-357-6077, any email other than marcuslolofie@crossdaggersolutions.com. Scope: top-level pages, `llms.txt`, `sitemap.xml`; survivor-readiness folders excluded.

**Triage:** data level 0; public copy and a build check. Signer: Marcus Lolofie. **Reviewed:** checks by Claude (AI); owner sign-off pending.

| # | Check | Result | How checked |
|---|---|---|---|
| 2, 3 | Storage, third parties | Pass | All 10 pages: 0 off-site requests, 0 cookies, 0 storage. |
| 5 | CSP | Pass | 0 violations. |
| 10 | AGENTS.md content rules | Pass | New script: 12 files, 12 rules, 0 failures. Tested against a deliberately broken copy: every rule fired. |
| 13 | Links | Pass | No broken internal links; booking and Credly links open; structured data valid. |
| - | Accessibility | Pass | axe-core WCAG 2.1 A/AA: 0 on all 10 pages, desktop and phone. |

---

## 2026-12-02: homepage clarity redesign (preview, not merged)

**What changed (branch `redesign/homepage-clarity`, built on `fix/course-name-valex`):** homepage rebuilt in the existing palette, contour motif and logo: outcome-led opening (H1 "Find what would stop you. Fix it first."), smaller logo, booking action with "30 minutes. No cost or obligation.", credentials strip with acronyms spelled out, the three existing starting offers near the top in one format (who it helps, what happens, what you receive, next step) using only wording already on the site, Situation/Mission/Prepare-Adapt-Overcome combined into one section with the services overview, proof of work (2026 company work kept separate from the founder's Army record), engagement process, short founder introduction, final booking section. Military section labels replaced with plain labels. No entrance animations; content never hidden. Type: IBM Plex Sans body, Barlow Condensed headings in sentence case; Saira Stencil One only for the footer motto; IBM Plex Mono no longer used. Other 9 pages: same type refresh and new navigation labels; their content unchanged. No new fonts, scripts or outside services; fonts still self-hosted. Illustrative sample not added: waiting for the owner's Sample Deliverable Pack.

**Triage:** data level 0; public copy and layout. Signer: Marcus Lolofie. **Reviewed:** checks by Claude (AI); owner sign-off pending; owner decides on merge after December 7.

| # | Check | Result | How checked |
|---|---|---|---|
| 2, 3 | Storage, third parties | Pass | All 10 pages: 0 off-site requests, 0 cookies, 0 storage, 0 console errors. |
| 5 | CSP | Pass | Policy unchanged; 0 violations. |
| 10 | AGENTS.md content rules | Pass | `content-rules.mjs`: 12 files, 12 rules, 0 failures. Only phone 719-357-6077. |
| 13 | Links and pages | Pass | Every internal link and `index.html#` anchor resolves; booking, email, phone and Credly links present; structured data valid. |
| - | Accessibility | Pass | axe-core WCAG 2.1 A/AA: 0 on all 10 pages, desktop and phone; one h1 and no skipped levels per page; every Tab stop has a visible focus outline; skip link added on the homepage; no horizontal overflow at 375 px; hero and dark-section text measured against real pixels. |

**Google Calendar booking page:** the owner updated its description to show 719-357-6077 (reported by the owner 2026-12-02; done outside the repository, not checked by the agent). No site change needed.

**2026-12-02 addendum (same branch):** continuity readiness snapshot card: owner-supplied line "Fixed fee, set by the size of your organization. A 30-minute call gets you a written quote." and a "Book a call" button to the existing Google Calendar booking link. `content-rules.mjs` now also fails on dollar figures (the founder's "$4M+ in equipment" Army record is the one allowed figure), "starting at"/"starting from", and hourly rates (15 rules). Checks: content rules pass; homepage axe 0, desktop and phone; 0 off-site requests, cookies, storage.

---

## 2026-12-02: founder wording (homepage line, Army stat)

**What changed (branch `fix/founder-wording`):** homepage line under the headline: "Led by Marcus Lolofie: U.S. Army veteran with more than 21 years ..." to "Built on more than 21 years of planning operations and managing risk in the U.S. Army, including 15 years in Special Forces." (same style, no lead-in). Founder stat on the homepage and program advisory page: "$4M+ in equipment accounted for with zero loss" and the SOCOM line replaced by two separate items: "$4M+ in weapons systems and equipment under direct accountability on a 2021 Afghanistan deployment" and "Two SOCOM audits, zero discrepancies". `content-rules.mjs`: adds no dollar figures (one exception: the new $4M+ Army stat), no "starting at", no hourly rates, no "zero loss" (16 rules). Same wording applied in pull request #8.

**Reviewed:** checks by Claude (AI); owner sign-off pending.

| # | Check | Result | How checked |
|---|---|---|---|
| 2, 3 | Storage, third parties | Pass | Homepage and program advisory: 0 off-site requests, 0 cookies, 0 storage. |
| 10 | Content rules | Pass | 12 files, 16 rules, 0 failures; old wording confirmed to fail on a test copy. |
| - | Accessibility | Pass | axe-core WCAG 2.1 A/AA: 0, desktop and phone. |

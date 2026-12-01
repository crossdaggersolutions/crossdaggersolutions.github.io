# SECURITY-NOTES: crossdaggersolutions.com

Kept per `.agents/skills/secure-site-build`. Records what was checked; it does not mean the site is secure.

## Host limits

- Static site on **GitHub Pages** with a custom domain (`CNAME`). GitHub Pages cannot send custom security headers, so each page sets its Content Security Policy and referrer policy with **meta tags**. Meta-tag limits: no `frame-ancestors` (clickjacking protection), no `report-uri`.
- Pushing `main` publishes the live site. Work on branches; the local `.githooks/pre-push` guard blocks pushes to `main` without the owner's confirmation, and force pushes (`git config core.hooksPath .githooks` in each fresh clone). Server-side branch protection is not enforced on this plan.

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

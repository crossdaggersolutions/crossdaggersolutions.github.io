# Accessibility check, WCAG 2.1 AA: December 1, 2026

Branch `feature/legal-accessibility`. Checks run by Claude (AI). Owner sign-off: Marcus Lolofie (pending).
This folder starts with a dot, so the deploy workflow does not publish it.

## How it was checked

- `check.mjs`: serves the site on localhost and loads every top-level page in headless Chrome 1280x900 and 375x812 with reduced motion.
  Records off-site requests, cookies, browser storage, CSP violations and console errors. Runs axe-core 4.10.3 with the
  wcag2a, wcag2aa, wcag21a and wcag21aa rules. Presses Tab through each page and checks that every stop shows a focus outline.
- `pixel-contrast.mjs`: axe cannot judge text over images or overlay layers (the homepage hero and the founder photo caption).
  This script screenshots the page with all text made transparent and compares each text color with the real pixels behind it.
- Manual: heading order, one h1 per page, `lang="en"`, link and button names, alt text, CSS-generated numbers (axe skips them).
- `before.json` is the `main` branch at 3464d4b; `after.json` is this branch.
- `axe-core` was installed in a scratch folder for testing only. Nothing was added to the site.

## Results

Columns: axe violations (desktop, phone), Tab stops, Tab stops without a visible focus outline, off-site requests, cookies, stored items.

| Run | Page | axe desktop | axe phone | Tab stops | No focus outline | Off-site | Cookies | Storage |
|---|---|---|---|---|---|---|---|---|
| before | 404.html | 0 | 0 | 15 | 0 | 0 | 0 | 0 |
| before | about.html | 0 | 0 | 14 | 0 | 0 | 0 | 0 |
| before | business-continuity-planning.html | 0 | 0 | 17 | 0 | 0 | 0 | 0 |
| before | index.html | 11 | 11 | 43 | 0 | 0 | 0 | 0 |
| before | privacy.html | 0 | 0 | 14 | 0 | 0 | 0 | 0 |
| before | program-advisory.html | 0 | 0 | 16 | 0 | 0 | 0 | 0 |
| before | risk-assessment.html | 0 | 0 | 16 | 0 | 0 | 0 | 0 |
| before | tabletop-exercise.html | 0 | 0 | 16 | 0 | 0 | 0 | 0 |
| before | training-program-design.html | 0 | 0 | 16 | 0 | 0 | 0 | 0 |
| after | 404.html | 0 | 0 | 16 | 0 | 0 | 0 | 0 |
| after | about.html | 0 | 0 | 15 | 0 | 0 | 0 | 0 |
| after | business-continuity-planning.html | 0 | 0 | 18 | 0 | 0 | 0 | 0 |
| after | index.html | 0 | 0 | 44 | 0 | 0 | 0 | 0 |
| after | privacy.html | 0 | 0 | 15 | 0 | 0 | 0 | 0 |
| after | program-advisory.html | 0 | 0 | 17 | 0 | 0 | 0 | 0 |
| after | risk-assessment.html | 0 | 0 | 17 | 0 | 0 | 0 | 0 |
| after | tabletop-exercise.html | 0 | 0 | 17 | 0 | 0 | 0 | 0 |
| after | terms.html | 0 | 0 | 16 | 0 | 0 | 0 | 0 |
| after | training-program-design.html | 0 | 0 | 17 | 0 | 0 | 0 | 0 |

(Each page has one more Tab stop after the change because of the new Terms footer link.)

## Failures found and fixed

| Criterion | Where | Before | Fix |
|---|---|---|---|
| 1.4.3 Contrast | Brass text (#C08A2D) on light backgrounds: homepage "Fix it first.", section numbers, "a prioritized plan with named owners", "Adapt.", service card labels | 2.45 to 3.04 | Darker brass #86601C on light backgrounds only (4.58 to 5.67). Dark sections keep the original brass. |
| 1.4.3 Contrast | Step numbers on service and tabletop pages (CSS-generated, not seen by axe) | 2.45 to 2.76 | Same darker brass |
| 1.4.3 Contrast | Hero motto "Prepare. Adapt. Overcome." and service-card labels over the map texture | 4.42 to 4.48 (needs 4.5) | Slightly lighter brass #C99536 in the hero only |
| 1.4.3 Contrast | Founder photo caption on phones, over the light part of the photo | 1.44 | Dark backing behind the caption (index and about) |
| 1.4.11 Non-text contrast | Focus outline in brass on light backgrounds | 2.45 | Focus outline uses the darker brass on light backgrounds |
| 1.3.1 Info and relationships | Homepage heading jumped from h2 to h4 ("Cross Dagger work in 2026") | h4 | Changed to h3, same look |
| 4.1.2 Name, role, value | `aria-label` on plain `div` (homepage service cards group, credential badges) | no role | Added `role="group"` |

## Not failures, noted

- 2.4.1 Bypass blocks: pages have no skip link. Each page uses `<nav>` and `<main>` landmarks, which meets the criterion (technique ARIA11). A skip link would still help keyboard users.
- Booking links open in a new tab without saying so. That is criterion 3.2.5 (AAA), not AA.
- Pixel test reported the solid brass buttons on desktop at 1.18 to 1.51. That is a sampling error at the button edges: the button is solid brass with dark text, 5.85 by color values, and passes axe.

## Not checked

- Screen reader read-through with NVDA, JAWS or VoiceOver.
- Zoom to 400% and text-spacing overrides by hand.
- `/survivor-readiness/` and `/survivor-readiness-preview/` (excluded by the owner).

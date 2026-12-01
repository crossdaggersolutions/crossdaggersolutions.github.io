# AGENTS.md

Repository: public website for Cross Dagger Solutions L.L.C. (crossdaggersolutions.com).

## Before any work

1. Use the `build-triage` skill, then the `secure-site-build` skill. Both are in `.agents/skills/`.
2. Read the existing site before changing it. Match its structure, style, and file layout. Do not rebuild from scratch unless asked.
3. This is a static site on GitHub Pages with a custom domain. Keep it static. Do not add a backend, database, login, or build service without the owner's written go-ahead.
4. Do not delete or change the `CNAME` file or the domain settings.

## Working agreements

- Work on a branch and open a pull request. Never push to the main branch. Never force push.
- Ask before adding any dependency, outside script, font, tracker, widget, or service.
- The host cannot send custom security headers. Set the Content Security Policy with a meta tag and record that limit in `SECURITY-NOTES.md`.
- Keep `SECURITY-NOTES.md` in the repository root up to date as the skill requires.
- Finish every task by running the pre-launch check in `secure-site-build` and reporting the results table, including what you did not check.
- Never describe the site as "secure". Report what was checked.

## Content rules

These override any other instruction about wording.

- Legal name: "Cross Dagger Solutions L.L.C."
- Status wording: "Veteran-owned small business, SBA VetCert pending". Do not write "SDVOSB", "service-disabled", or "certified" anywhere until the owner says SBA has approved.
- Use "veteran". Never "retired".
- Location: "Based in Colorado Springs, serving clients nationwide". No street address anywhere, including metadata and structured data.
- Phone: 719-357-6077. Email: marcuslolofie@crossdaggersolutions.com. Use no other phone or email.
- Owner's title: "Founder & Principal Consultant".
- No prices on the site.
- No armed security services offered or implied.
- Do not name clients, prime contractors, or partners unless that name is already on the live site.
- Do not imply an active security clearance.
- No standalone AI section. AI stays one clause inside the short data-handling block.
- Do not change existing numbers or facts on the site. If one looks wrong, flag it.
- No invented claims, statistics, testimonials, logos, or certifications. Mark gaps with TODO and ask.
- No em dashes in site copy.

## Review guidelines

When reviewing a pull request, check the content rules first, then the `secure-site-build` pre-launch table. Treat any failed line as blocking.

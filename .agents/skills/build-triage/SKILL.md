---
name: build-triage
description: Use at the start of any new site, tool, automation, or client deliverable for Cross Dagger Solutions or Rebel Kokonut, before any AI tool touches the material. Sets the data level, the review level, and who signs.
---

# Build Triage

Run this before work starts. It takes a few minutes and decides which tools are allowed and how much review the output needs.

## Step 1. Answer four questions in writing

1. What data does it touch?
2. What breaks if the output is wrong, and who is affected?
3. What has a deadline, and what would prove it works within 30 days?
4. Who signs for it? Name a person.

## Step 2. Set the data level

| Level | Data | Allowed setup |
|---|---|---|
| 0 | Public, or our own non-sensitive material | Any approved business tool |
| 1 | Client or customer confidential | Business-tier AI under commercial terms, training off |
| 2 | Client requires data to stay in their environment | The client's own licensed AI, inside their tenant |
| 3 | Nothing may leave the room | Offline local model, or no AI |
| X | Classified, controlled, export-controlled, or barred by NDA or contract | No AI. No exceptions. |

If unsure between two levels, choose the more restrictive one.

## Step 3. Set the review level

| If it is wrong, it affects | Review required |
|---|---|
| Internal drafts only | Self-review |
| A client deliverable or a public page | Full read and fact check by the signer |
| Money, legal position, safety, or decisions about people | Signer review plus a second reviewer or the relevant professional |

## Step 4. Check the paper

1. Read the contract, NDA, and statement of work for limits on AI use or third-party processing.
2. If the client chose "No AI", stop. Do the work without any AI tool, including built-in assistants and transcription.
3. Confirm the AI tool to be used is on the AI register with training off.

## Step 5. Record one line

Date, job, data level, review level, signer, tool. Keep it with the job's files.

## Stop and ask the owner when

- The data level is 2, 3, or X.
- The contract is silent or unclear on AI use.
- The job needs a tool that is not on the AI register.

## Source note

The four questions and the "start with one workflow, prove it in a month" test were adapted, in our own words, from public teaching by Matt Murphy (The Faction) as reviewed in November 2026. The data levels and review levels are our own. Full source log: Cross Dagger AI Operations SOP Book, Appendix C.

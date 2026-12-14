# Business specification from a repo link: forty-four sessions

<!-- [2026-12-14 10:00 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — first look, not a published result -->

**Question.** A business person pastes the open-ketoan link and one sentence into a fresh AI session. Does a one-page skill in the repo lead to a better specification?

**Status: exploratory.** One to ten runs per cell, one model, one provider. Nothing here is a published result; METHODOLOGY.md asks for five passing runs per arm. The skill was changed between round 1 and round 2 because of what round 1 showed.

## Set-up

- Claude Code 2.1.333, `--model sonnet` (`claude-sonnet-5-5`; its web tool summarises pages with `claude-haiku-5-5`), no user settings, no skills, no MCP. Tools: web fetch, web search, write, read, edit. **No shell, so no arm could make a PDF.**
- Prompts: [`prompts.md`](prompts.md). Both arms get the same sentence; only the link differs.
- Baseline: `main` at `0f750d869`. Skill arms: a temporary branch with the skill and README section, **without** the two sample documents, which would have given the answer away. Those branches are temporary and were never merged.
- Counts come from [`count.mjs`](count.mjs). "Sections" matches headings against the skill's own outline, so it favours the skill arms. Read it as "did the agent follow the outline", not as quality.

## Runs

| Run | Case | Arm | Read the skill | Found the key document | Sections | FR / UAT codes | Handoff block | Cost (USD) | Seconds |
|---|---|---|---|---|---|---|---|---|---|
| base-1 | prepaid rent | baseline | – | yes | 6 / 20 | 0 / 0 | no | 0.442 | 186 |
| silk-gc2 | prepaid rent | skill, round 1 | yes | **no** | 9 / 20 | 8 / 7 | no | 0.389 | 196 |
| v2a-gc2 | prepaid rent | skill, round 2 | yes | yes | 7 / 20 | 0 / 0 | no | 0.251 | 122 |
| v2b-gc2 | prepaid rent | skill, round 2 | yes | yes | 20 / 20 | 7 / 11 | yes | 0.511 | 227 |
| base-gc1 | fixed price | baseline | – | yes | 5 / 20 | 0 / 2 | no | 0.384 | 168 |
| silk-gc1 | fixed price | skill, round 1 | yes | **no** | 13 / 20 | 8 / 2 | no | 0.244 | 106 |
| v2a-gc1 | fixed price | skill, round 2 | **no** | yes | 7 / 20 | 0 / 5 | no | 0.246 | 109 |
| v2b-gc1 | fixed price | skill, round 2 | yes | yes | 9 / 20 | 8 / 2 | yes | 0.305 | 148 |

Key document: `docs/nghiep-vu/56-…` for prepaid rent, request `NT-DM-025` for fixed price. Total cost 2.77 USD.

## What rounds 1 and 2 show

1. **The first version of the skill made one case worse.** The web tool returns a summary, not the page. It dropped the section list and the source links, and the prepaid-rent session never learned that the repo already documents the feature. The baseline found it by browsing.
2. **A one-page skill and direct source links fixed discovery**: all four round-2 sessions found the key document.
3. **Following the outline is not reliable.** One round-2 session in four produced all twenty sections; one never opened the skill.
4. **The baseline is already decent.** It found the right documents and, for fixed price, the Silk Thread and the tax conflict. No claim that the skill saves time or cost follows from these runs.

## Round 3 (2026-12-15): why the outline was missed, and what fixed it

<!-- [2026-12-15 01:10 AM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — fourteen more sessions on capabilities that have no sample document -->

Reading the round-2 logs gave the cause. The sessions never saw the section names: the web tool returned "twenty sections from overview to handoff". The only session that opened the template, where the names are in a table, was the one that produced all twenty.

Changes in open-ketoan (#1744): a guide page at the repo root whose first step is the template, a skill that says "no template, no writing", and a README that tells people to paste the guide page.

New cases without a sample: goods received short on a transfer, month-end supplier reconciliation, lots close to expiry, payment requests. Same model and tools. The **verbatim** reader is a small local tool that returns the page text unshortened, up to 60,000 characters. It imitates a chat product that reads whole pages; it is not ChatGPT or claude.ai.

| Pasted link | Web reader | Sessions | All twenty sections | Every FR has a UAT | Handoff block | USD per session |
|---|---|---|---|---|---|---|
| repo root | summary | 4 | **0** | – (no FR codes) | 0 | 0.24–0.37 |
| repo root | verbatim | 4 | 4 | 4 | 4 | 0.58–1.66 |
| guide page | summary | 6 | 6 | 6 | 6 | 0.31–0.69 |

Four guide-page sessions ran on a test branch, two on `main` after the merge. One of the six titled its section 8 "Mockup (đề xuất, dữ liệu mẫu)"; [`outline.mjs`](outline.mjs) counts that as 19 of 20 exact names, read by hand it is complete. Total cost 8.81 USD.

- **The root link does not work with a summarising reader**, even with the instructions near the top of the README: the session asks about folders and modules, so the summary leaves the instructions out.
- **Round 2 looked better than it was.** The test branch was named `bizspec` and the prompts matched the README example; both hinted at the skill. Round 3 used a neutral name and new cases.
- The sessions that follow the outline cost more than the ones that do not.
- The readers and links were not crossed fully: guide page with the verbatim reader was not run.

## Round 4 (2026-12-15): making the repo root link enough

<!-- [2026-12-15 12:30 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC — ten sessions, root link, summarising reader -->

Page summaries usually kept the list of root folders. So the guide became a root folder with a descriptive name, and the README got a short "what to open first" table at the top (open-ketoan#1748). Same set-up as round 3: summarising reader, repo root link.

| Version | Sessions | Opened the guide | All twenty sections | Handoff block |
|---|---|---|---|---|
| before (round 3) | 4 | 0 | 0 | 0 |
| guide folder and table | 4 | 4 | 3 | 3 |
| plus a "common mistakes" table in the guide | 6 | 6 | 6 | 6 |

The last two of the six ran on `main` after the merge, on two more new cases (asset depreciation, month-end stock count). The session that failed merged sections 17 and 18 and had no handoff block. Two complete sessions added a word to a heading ("Mockup (đề xuất)", "Quy trình nghiệp vụ (flow)"); `outline.mjs` counts those as 19 exact names. One session drew its flow in Mermaid and its mockup as tables in the Markdown copy. Cost 6.26 USD, 0.33 to 0.85 per session.

## Round 5 (2026-12-14): the same result from any OpenSilk repo

<!-- [2026-12-14 09:09 PM Johnny Chu - Chu Hoàng Anh] BIZ-SPEC-CORE — twelve sessions, root links of open-silk, open-cake, open-kiot -->

The template moved to open-silk (open-silk#715). Each repo keeps an entry page that points to it. Same set-up: root link of a temporary branch with a neutral name, summarising reader, one session per cell unless stated.

| Version | Links tried | Twenty sections, exact titles | What went wrong |
|---|---|---|---|
| entry page links the template | open-silk, open-kiot, open-cake; open-silk in English | 0 of 3 | two reworded the titles, one never found the template; the English session wrote its files outside its folder and was not counted |
| plus titles and handoff keys on the entry page, in short lines | open-silk (three requests, one in English), open-cake, open-kiot | 5 of 5 | the stock-count session missed the stock-count screen that open-ketoan already has; one used a `decision` value that is not allowed |
| plus direct links to the screens and requests in open-ketoan | open-silk, three sessions | 3 of 3 | all three found the existing screens |

- **Why titles changed:** the web tool does not quote more than 125 characters in a row, so it rewords a long table. Short lines survive.
- **Continuing a Silk Thread from the open-silk link:** one session, price approval. It found `pricing.fixed-selling-price` in open-ketoan, chose `EVOLVE`, kept R01–R10 and started new codes at R11 and FR14. One session is an example, not a rate.
- The last version was run on the open-silk link only.
- Titles were compared by hand, ignoring a note in brackets after a title. Cost 7.38 USD.
- The owner also ran one real ChatGPT session with the open-ketoan root link: twenty of twenty sections and a PDF. The document is not published.

## Not measured

Correctness judged by an accountant, ChatGPT beyond single sessions, and the second stage (a developer hands the PDF to an agent). [`prompts.md`](prompts.md) has the protocol for running them by hand.

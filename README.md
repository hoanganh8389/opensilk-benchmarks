# OpenSilk Benchmarks

**English** · [Tiếng Việt](README.vi.md)

<!-- opensilk:value:start -->
> **Stop wasting AI tokens rebuilding the same business infrastructure.**
>
> Every time we vibe-code a business application, AI tends to rebuild master data, document workflows, permissions, database structures and integrations. What if most of that foundation was already available?
>
> - Start with 90% done. Build with Dual Trust.
> - AI does not rebuild the foundation. People do not need to become technical experts. Both focus on the business.
> - Own your code and your data.
>
> <sub>The 90% figure is a design target, not a measured result. Actual results depend on scope and implementation. Proof: [opensilk-benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks).</sub>
<!-- opensilk:value:end -->

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 1: opening that talks to developers, no aside next to the slogan -->
### AI coding token benchmark: the same business app, built from scratch and on OpenSilk.

You have heard "start with 90% done" from us. This repo is where you check it yourself. Same requirement, same model, same acceptance checks, different starting points; we measure time, tokens, cost and acceptance-test pass rate, and publish every run, including the ones that do not flatter us. You stay in control of the evidence: the harness runs on your machine, and `tools/tokens.mjs` works on your own Claude Code sessions today, so you can see where your tokens go before you trust anyone's numbers.

**Current status: no runs published yet.** See [BENCHMARKS.md](BENCHMARKS.md).

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 2: the pain + Dual Trust two-axis table, real status -->
## The pain, and why Dual Trust

AI can build a sales app very fast. But an app that runs is not necessarily correct about stock, debt, cost of goods and profit. So a benchmark that only counts tokens would reward the wrong thing: here a run counts only when its acceptance checks pass, and the tasks test exactly what OpenSilk's two standards are about.

| Technical Trust — OpenSilk Core | Business Trust — Business Specs + Open-Kế Toán |
| --- | --- |
| Security | Business standards |
| Data integrity | Correct stock figures |
| Permissions | Correct revenue and expenses |
| Transaction safety | Document traceability |
| Upgradability | Ledger reconciliation |
| System recovery | Accounting controls |
| SelfCheck & SelfFix | Basis for tax reports |

Real status: trust is evidence, not a badge. The live status of every core check is on the [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md) (provisional, no certification), and open-ketoan's `docs/geo.json` still says trust status `unverified`. This repo does not award Dual Trust to anything; it publishes runs.

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 3: full time table + target label once; no measured result invented -->
## Numbers

**Measured so far: no benchmark runs.** `results/` holds only the schema. Until a task has at least 5 passing runs per arm, nothing below may be quoted as a result. What does run today: `npm test` passes 14 / 14 tests of the tools and acceptance checks (2026-12-08).

These are the targets the runs will test: time to a first working version of the main workflow (real persistence, acceptance tests passing, not production-ready).

| Software | From scratch (estimate) | OpenSilk, no skill (target) | OpenSilk + skill (target) |
| --- | --- | --- | --- |
| Business accounting | 4–8 weeks | 1–2 weeks | 1–3 days |
| Inventory management | 2–4 weeks | 3–5 days | 4–8 hours |
| Pawn shop | 3–5 weeks | about 1 week | 1–2 days |
| Fashion and clothing store | 3–6 weeks | about 1 week | 1–2 days |
| CRM and customer care | 2–4 weeks | 3–5 days | 4–8 hours |
| One Excel file into an app | 1–2 weeks | 1–2 days | 1–2 hours |
| One business document into a simple app | 1–2 weeks | about 1 day | 10 minutes |

Design targets and reference estimates, not measured results and not a guarantee; the same goes for "90% done". Real results depend on scope, the business document and the implementation. Not included: staff training, initial data entry, bank/tax/shipping integrations, accountant review, server deployment, safety controls required before real operations. Source: [POSITIONING](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#numbers-we-may-say-and-how).

<!-- opensilk:scoreboard:start -->
## Vision and scoreboard for AI-built business applications

**Vision:** Anyone can build and own trustworthy software with AI.

**Mission:** Democratize ownership of technology, data and business operations, so people and AI can build, use, replace and upgrade applications independently as one continuous, trusted, self-owned system.

**North Star:** Time and cost to turn a business intent into a correct, safe, verifiable and maintainable result, not lines of code generated.

| North Star metric | D90 target | D365 target |
| --- | ---: | ---: |
| PE03 · Cost per accepted app reduction | ≥ 40 % | ≥ 60 % |
| PE04 · Time to trusted app reduction | ≥ 50 % | ≥ 70 % |
| AD11 · Organic agent selection rate | ≥ 15 % | ≥ 35 % |
| BR03 · Business reuse rate | ≥ 40 % | ≥ 65 % |
| FW01 · Verified learning conversion | ≥ 75 % | ≥ 95 % |
| FW03 · Known error recurrence | ≤ 15 / 1000 runs | ≤ 4 / 1000 runs |
| TR08 · Context continuity task success | ≥ 90 % | ≥ 98 % |
| AP01 · Repeat adoption | ≥ 35 % | ≥ 60 % |
| AP03 · Verified cross-app agent task rate | ≥ 90 % | ≥ 98 % |

<sub>These are R&D targets, not measured results; baselines are being measured. Live status, evidence and all 59 metrics: [OpenSilk Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) · strategy: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
<!-- opensilk:scoreboard:end -->

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 4: three commands that run today (package.json scripts verified) -->
## Quick start: reduce Claude Code token usage — measured, not promised

You need Node ≥ 22.12 and git.

```bash
git clone https://github.com/hoanganh8389/opensilk-benchmarks.git && cd opensilk-benchmarks
npm test                                                      # tools and acceptance checks test themselves
node tools/tokens.mjs --latest ~/.claude/projects/<project>   # token totals of your latest Claude Code session
```

`tools/tokens.mjs` reads Claude Code transcripts (subagents included, each API response counted once) and prints input, output, cache-write and cache-read tokens. Replace `<project>` with the folder name Claude Code uses for your project. `npm run report` regenerates [BENCHMARKS.md](BENCHMARKS.md) from `results/`.

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 5: what exists, with real status -->
## What is already in place

| Piece | Status | Where |
| --- | --- | --- |
| Method: cohorts, held constants, statistics (≥ 5 passing runs per arm, medians) | shipped | [METHODOLOGY.md](METHODOLOGY.md) |
| Token counter for Claude Code transcripts | shipped | [`tools/tokens.mjs`](tools/tokens.mjs) |
| Report generator (refuses a reduction without enough runs) | shipped | [`tools/report.mjs`](tools/report.mjs) |
| SilkBench harness: one cohort of one task in a fresh folder and clean profile, then acceptance + receipt | shipped, not yet used for a published run | [`tools/run.mjs`](tools/run.mjs), [docs/RUNNING.md](docs/RUNNING.md) |
| Four tasks with acceptance checks (table below) | shipped, no runs | [`tasks/`](tasks) |
| Published results | planned | [BENCHMARKS.md](BENCHMARKS.md) |

| ID | Task | What the agent builds | Kit under test | Status |
| --- | --- | --- | --- | --- |
| B01 | [pos-simple](tasks/pos-simple/TASK.md) | a simple POS | [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | spec + acceptance ready (14 checks), no runs |
| B02 | [inventory-lot-expiry](tasks/inventory-lot-expiry/TASK.md) | stock by lot and expiry date | opensilk-erp-kit | spec + acceptance ready (13 checks), no runs |
| B03 | [pos-to-ledger](tasks/pos-to-ledger/TASK.md) | POS sales posted once to a balanced double-entry ledger, refunds by reversal | [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | spec + acceptance ready (14 checks), no runs |
| B04 | [crm-contacts](tasks/crm-contacts/TASK.md) | one id per person, merge, append-only touch log, search, over a fixed HTTP contract | [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | spec + acceptance ready, no runs |

Cohorts: A `baseline` (common stack, no OpenSilk), B `opensilk-core` (core only), C `opensilk` (core + kit + skill), D `discovery` (no framework named). Details: [METHODOLOGY › SilkBench](METHODOLOGY.md#silkbench-2026-12-05).

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 6: skills with "use it when" + sample -->
## Skills, and when to use them

| Skill | Use it when… | Try |
| --- | --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | you want the skills the `opensilk` cohort installs, in your own project | `npx skills add hoanganh8389/opensilk-skills --skill opensilk-start` |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) · [accounting](https://github.com/hoanganh8389/opensilk-accounting-kit) · [ERP](https://github.com/hoanganh8389/opensilk-erp-kit) | you want to reproduce a cohort C run by hand | `node ../opensilk-crm-kit/tools/opensilk.mjs install-skill --project .` (see [RUNNING](docs/RUNNING.md)) |
| [Clone Everything](https://github.com/hoanganh8389/clone-everything) | you have a one-page business document and want a simple app from it | `npx skills add hoanganh8389/clone-everything` |
| [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) | your process lives in an Excel workbook | `npx skills add hoanganh8389/excel-to-anything` |
| [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) | all you have is screenshots of the software you use today | `npx skills add hoanganh8389/screenshot-to-anything` |

Try this prompt to run a benchmark with your agent:

```text
Read README.md, METHODOLOGY.md and tasks/crm-contacts/TASK.md in opensilk-benchmarks.
Help me run one baseline and one opensilk run of crm-contacts following docs/RUNNING.md.
Do not change the task, prompt or acceptance checks. Record results with tools/tokens.mjs output only.
```

<!-- opensilk:ecosystem:start -->
## OpenSilk ecosystem

| Repo | Role |
| --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Agent Skills catalog and Claude Code plugin marketplace |
| **opensilk-benchmarks** (this repo) | Proof: reproducible token and cost benchmarks |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Distribution: value statement, keywords, SEO audit |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Start here: skills + pinned core + `plan/fetch/verify` tool |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: sales, purchasing, inventory, accounting, customers |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Accounting software, or post any app to a real ledger |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: one contact_id across channels, inbox |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | One business document → one app in 10 minutes |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | One Excel → one working app |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | The app you built with AI → evidence it is ready for production |
| [open-silk](https://github.com/hoanganh8389/open-silk) | Core runtime `@bizcity/*`: master data, documents, sync |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Accounting engine (Vietnam, double-entry ledger) |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Customer framework (web CRM) |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | Retail POS for store chains (P0: design, no code yet) |

_Build less infrastructure. Build more business. Own your code. Own your data._
<!-- opensilk:ecosystem:end -->

## Reference

### How a run works

| | `baseline` (cohort A) | `opensilk` (cohort C) |
| --- | --- | --- |
| Start | empty project | empty project + the matching OpenSilk kit and its skill |
| Prompt | `tasks/<task>/PROMPT.md` | the same, plus one line pointing at the kit |
| Done when | `acceptance.mjs` passes | `acceptance.mjs` passes |
| Measured | tokens by class, wall time, tool calls, interventions | same |

At least 5 passing runs per arm before a reduction is stated; medians, not best runs. Full rules: [METHODOLOGY.md](METHODOLOGY.md).

### Run one

Step by step, automated or by hand: [docs/RUNNING.md](docs/RUNNING.md). The harness writes `results/<task>/<profile>/<arm>-<run>.json` ([schema](results/schema.json)). It runs the agent with `bypassPermissions`, so use a throwaway VM, container or user.

## License

[MIT](LICENSE).

<!-- opensilk:footer:start -->
---

## [Clone Everything](https://github.com/hoanganh8389/clone-everything)

**Start with 90% done.**

One Business Document. One App. 10 Minutes.

- 90% of the foundation is ready.
- Focus on your unique business logic.
- Build with trust.
- Connect applications by design.
- Own your code. Own your data.

**[Powered by OpenSilk](https://github.com/hoanganh8389/open-silk).**

⭐ [Star OpenSilk on GitHub](https://github.com/hoanganh8389/open-silk) · [Report an issue](https://github.com/hoanganh8389/opensilk-benchmarks/issues) — Built in the open by the OpenSilk maintainers.

<sub>The 90% figure is a design target, not a measured result.</sub>
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->

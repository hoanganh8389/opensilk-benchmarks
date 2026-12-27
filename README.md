# Open Backend Benchmarks

**English** · [Tiếng Việt](README.vi.md)

<!-- opensilk:campaign:start -->
<p align="center"><a href="https://github.com/hoanganh8389/awesome-kill-saas"><img src="https://raw.githubusercontent.com/hoanganh8389/opensilk-growth/main/brand/kill-saas-now.svg" alt="KILL SAAS NOW. 10 minutes. 90% done. If you want." width="720"></a></p>

**KILL SAAS NOW. 10 minutes. 90% done. If you want.**

**Kill one SaaS. Own your business.**

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [Open Backend](https://github.com/hoanganh8389/open-backend).

**This repo: Prove It.**

<sub>Kill means ending a subscription by choice, after you migrate, back up and accept the result. Keep your SaaS if it is the right choice.</sub>
<!-- opensilk:campaign:end -->

<!-- opensilk:value:start -->
> **AI has intelligence. Silks give it experience.**
>
> **Agent Less. Build More.** Why pay AI to solve the same problem twice?
>
> - **Less Rebuilding:** reuse the Open Backend foundation.
> - **Less Rewriting:** reuse capabilities from Open BA.
> - **Less Rediscovery:** reuse business knowledge through Silk Threads.
>
> **This repo — Less Rediscovery:** evidence of what reuse saves, so you do not have to measure it from nothing.
>
> [Try AgentLess Skill](https://github.com/hoanganh8389/agentless-skill#quick-start) · [Open Backend](https://github.com/hoanganh8389/open-backend) · [Open BA](https://bizcity.vn/open-library/) · [See the benchmarks](https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/BENCHMARKS.md)
>
> **Open Backend — An open-source, self-hostable, experience-driven backend for developers and AI agents.** Open Neuralese, our open semantic standard for helping AI agents find and reuse business knowledge and capabilities, is a draft today. Correct books. Your own data.
<!-- opensilk:value:end -->

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 1: opening that talks to developers, no aside next to the slogan -->
### AI coding token benchmark: the same business app, built from scratch and on Open Backend.

You have heard "start with 90% done" from us. This repo is where you check it yourself. Same requirement, same model, same acceptance checks, different starting points; we measure time, tokens, cost and acceptance-test pass rate, and publish every run, including the ones that do not flatter us. You stay in control of the evidence: the harness runs on your machine, and `tools/tokens.mjs` works on your own Claude Code sessions today, so you can see where your tokens go before you trust anyone's numbers.

Every run is published in [BENCHMARKS.md](BENCHMARKS.md).

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 2: the pain + Dual Trust two-axis table, real status -->
## The pain, and why Dual Trust

AI can build a sales app very fast. But an app that runs is not necessarily correct about stock, debt, cost of goods and profit. So a benchmark that only counts tokens would reward the wrong thing: here a run counts only when its acceptance checks pass, and the tasks test exactly what Open Backend's two standards are about.

| Technical Trust — Open Backend Core | Business Trust — Business Specs + Open-Kế Toán |
| --- | --- |
| Security | Business standards |
| Data integrity | Correct stock figures |
| Permissions | Correct revenue and expenses |
| Transaction safety | Document traceability |
| Upgradability | Ledger reconciliation |
| System recovery | Accounting controls |
| SelfCheck & SelfFix | Basis for tax reports |

<!-- [2026-12-08 12:19 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — bỏ ghi chú nội bộ khỏi README (chủ 2026-12-08) -->
Every check runs in the open: see each one on the [Trust Scoreboard](https://github.com/hoanganh8389/open-silk/blob/main/docs/trust/TRUST-SCOREBOARD.md). This repo publishes the runs.

<!-- [2026-12-08 12:07 AM Johnny Chu - Chu Hoàng Anh] README-STANDARD — section 3: full time table + target label once; no measured result invented -->
## Numbers

**Results land in [BENCHMARKS.md](BENCHMARKS.md) as runs complete.** A result is published once a task has at least 5 passing runs per arm. `npm test` passes 14 / 14 tests of the tools and acceptance checks (2026-12-08).

These are the targets the runs will test: time to a first working version of the main workflow (real persistence, acceptance tests passing).

| Software | From scratch (estimate) | Open Backend, no skill (target) | Open Backend + skill (target) |
| --- | --- | --- | --- |
| Business accounting | 4–8 weeks | 1–2 weeks | 1–3 days |
| Inventory management | 2–4 weeks | 3–5 days | 4–8 hours |
| Pawn shop | 3–5 weeks | about 1 week | 1–2 days |
| Fashion and clothing store | 3–6 weeks | about 1 week | 1–2 days |
| CRM and customer care | 2–4 weeks | 3–5 days | 4–8 hours |
| One Excel file into an app | 1–2 weeks | 1–2 days | 1–2 hours |
| One business document into a simple app | 1–2 weeks | about 1 day | 10 minutes |

Targets for the first working version of the main workflow, "90% done" included. Not included: staff training, initial data entry, bank/tax/shipping integrations, accountant review, server deployment, safety controls required before real operations. Source: [POSITIONING](https://github.com/hoanganh8389/opensilk-growth/blob/main/docs/POSITIONING.md#numbers-we-may-say-and-how).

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

<sub>D90 and D365 targets. Live status, evidence and all 59 metrics: [Open Backend Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) · strategy: [Bizcity Agent-Centric](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md).</sub>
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
| SilkBench harness: one cohort of one task in a fresh folder and clean profile, then acceptance + receipt | shipped | [`tools/run.mjs`](tools/run.mjs), [docs/RUNNING.md](docs/RUNNING.md) |
| Four tasks with acceptance checks (table below) | shipped, no runs | [`tasks/`](tasks) |
| Published results | planned | [BENCHMARKS.md](BENCHMARKS.md) |

| ID | Task | What the agent builds | Kit under test | Status |
| --- | --- | --- | --- | --- |
| B01 | [pos-simple](tasks/pos-simple/TASK.md) | a simple POS | [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | spec + acceptance ready (14 checks), no runs |
| B02 | [inventory-lot-expiry](tasks/inventory-lot-expiry/TASK.md) | stock by lot and expiry date | opensilk-erp-kit | spec + acceptance ready (13 checks), no runs |
| B03 | [pos-to-ledger](tasks/pos-to-ledger/TASK.md) | POS sales posted once to a balanced double-entry ledger, refunds by reversal | [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | spec + acceptance ready (14 checks), no runs |
| B04 | [crm-contacts](tasks/crm-contacts/TASK.md) | one id per person, merge, append-only touch log, search, over a fixed HTTP contract | [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | spec + acceptance ready, no runs |
| B06 | [stock-transfer-approval](tasks/stock-transfer-approval/TASK.md) | branch transfers with sign-in, roles, approval by a second person, separation between companies and an audit trail | opensilk-erp-kit | spec + acceptance ready (13 visible + 12 holdout checks), no runs |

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
## Open Backend ecosystem

| Repo | Role | Reduces |
| --- | --- | --- |
| [opensilk-skills](https://github.com/hoanganh8389/opensilk-skills) | Agent Skills catalog and Claude Code plugin marketplace | Less Rewriting |
| **opensilk-benchmarks** (this repo) | Proof: reproducible token and cost benchmarks | Less Rediscovery |
| [opensilk-growth](https://github.com/hoanganh8389/opensilk-growth) | Distribution: value statement, keywords, SEO audit | Less Rewriting |
| [open-agent](https://github.com/hoanganh8389/open-agent) | Thin bridge for AI agents: local identity and signed work receipts, no account, no telemetry (experimental) | Less Rewriting |
| [awesome-ke-toan](https://github.com/hoanganh8389/awesome-ke-toan) | AI skills for Vietnamese accounting (retail focus), with tests and evidence | — |
| [awesome-kill-saas](https://github.com/hoanganh8389/awesome-kill-saas) | Executable list: open-source alternatives and recipes to own one SaaS workflow | Less Rediscovery |
| [opensilk-agent-kit](https://github.com/hoanganh8389/opensilk-agent-kit) | Start here: skills + pinned core + `plan/fetch/verify` tool | Less Rebuilding |
| [opensilk-erp-kit](https://github.com/hoanganh8389/opensilk-erp-kit) | ERP: sales, purchasing, inventory, accounting, customers | Less Rebuilding |
| [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | Accounting software, or post any app to a real ledger | Less Rediscovery |
| [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | CRM: one contact_id across channels, inbox | Less Rebuilding |
| [clone-everything](https://github.com/hoanganh8389/clone-everything) | One business document → one app in 10 minutes | Less Rebuilding |
| [excel-to-anything](https://github.com/hoanganh8389/excel-to-anything) | One Excel → one working app | Less Rediscovery |
| [screenshot-to-anything](https://github.com/hoanganh8389/screenshot-to-anything) | Screenshots of rented software → your own app | Less Rebuilding |
| [html-to-anything](https://github.com/hoanganh8389/html-to-anything) | A Claude artifact link → a web page that remembers and shares | Less Rewriting |
| [vibe-to-production](https://github.com/hoanganh8389/vibe-to-production) | The app you built with AI → evidence it is ready for production | Less Rebuilding |
| [agentless-skill](https://github.com/hoanganh8389/agentless-skill) | Decision skill: the simplest safe route first, Open Backend only when needed (experimental) | — |
| [open-backend](https://github.com/hoanganh8389/open-backend) | Open Backend: self-hostable backend for developers and AI agents, with a business framework for accounting-connected business software (`@bizcity/*`) | Less Rebuilding |
| [open-ketoan](https://github.com/hoanganh8389/open-ketoan) | Accounting engine (Vietnam, double-entry ledger) | Less Rediscovery |
| [open-cake](https://github.com/hoanganh8389/open-cake) | Customer framework (web CRM) | Less Rediscovery |
| [open-kiot](https://github.com/hoanganh8389/open-kiot) | Retail POS for store chains (API skeleton and pricing engine; checkout planned) | Less Rediscovery |
| [open-ba](https://github.com/hoanganh8389/open-ba) | Open BA: open-source business analysis library (business map, playbooks, Silk lookup, daily scoreboard) | Less Rediscovery |
| [tracking-open-library](https://github.com/hoanganh8389/tracking-open-library) | Open BA website: WordPress plugin for bizcity.vn (read-only intake, verified sync, agent API) | Less Rewriting |
| [opensilk-pilot](https://github.com/hoanganh8389/opensilk-pilot) | Pilot: stock transfer between two stores, built with the Business App Starter | Less Rebuilding |

_More projects. More Silks. More experience to inherit._
<!-- opensilk:ecosystem:end -->

## Reference

### How a run works

| | `baseline` (cohort A) | `opensilk` (cohort C) |
| --- | --- | --- |
| Start | empty project | empty project + the matching Open Backend kit and its skill |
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

## [KILL SAAS NOW](https://github.com/hoanganh8389/awesome-kill-saas)

**10 minutes. 90% done. If you want.**

Kill one SaaS. Own your business.

- **Own your customers** — [Open Cake](https://github.com/hoanganh8389/open-cake).
- **Own your sales** — [Open-Kiot](https://github.com/hoanganh8389/open-kiot) & [Open POS](https://github.com/hoanganh8389/open-pos).
- **Own your numbers** — [Open-Kế toán](https://github.com/hoanganh8389/open-ketoan).
- **Own your technology** — [Open Backend](https://github.com/hoanganh8389/open-backend).

Start with 90% done. Aim for up to 90% fewer AI tokens.

Tools of the campaign: [Clone Everything](https://github.com/hoanganh8389/clone-everything) · [Excel to Anything](https://github.com/hoanganh8389/excel-to-anything) · [Screenshot to Anything](https://github.com/hoanganh8389/screenshot-to-anything) · [HTML to Anything](https://github.com/hoanganh8389/html-to-anything) · [AgentLess](https://github.com/hoanganh8389/agentless-skill).

**[Powered by Open Backend](https://github.com/hoanganh8389/open-backend).**

⭐ [Star Open Backend on GitHub](https://github.com/hoanganh8389/open-backend) · [Report an issue](https://github.com/hoanganh8389/opensilk-benchmarks/issues) — Built in the open by the Open Backend maintainers.
<!-- opensilk:footer:end -->

<!-- opensilk:contact:start -->
**Contact:** Johnny Chu (Chu Hoàng Anh)

📞 0931576886 · ✉️ [hoanganh.itm@gmail.com](mailto:hoanganh.itm@gmail.com) · [x.com/hlvchu](https://x.com/hlvchu) · [x.com/johnnychubiz](https://x.com/johnnychubiz) · [bizcity.vn](https://bizcity.vn)
<!-- opensilk:contact:end -->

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

### AI coding token benchmark: the same business app, built from scratch and on OpenSilk.

OpenSilk sets a target: start with 90% done, so a coding agent only adds the business document and its rules. This repo exists to test that target in the open, measuring time, tokens, cost and acceptance tests: same requirement, same model, same acceptance checks, two starting points. Every run is published, including the ones that do not flatter us.

**Current status: no runs published yet.** See [BENCHMARKS.md](BENCHMARKS.md).

## How a benchmark works

| | `baseline` arm | `opensilk` arm |
| --- | --- | --- |
| Start | empty project | empty project + the matching OpenSilk kit and its skill |
| Prompt | `tasks/<task>/PROMPT.md` | the same, plus one line pointing at the kit |
| Done when | `acceptance.mjs` passes | `acceptance.mjs` passes |
| Measured | tokens by class, wall time, tool calls, interventions | same |

At least 5 passing runs per arm before a reduction is stated; medians, not best runs. Full rules: [METHODOLOGY.md](METHODOLOGY.md).

## Reduce Claude Code token usage — measured, not promised

```bash
git clone https://github.com/hoanganh8389/opensilk-benchmarks.git && cd opensilk-benchmarks
npm test                                                      # tools and acceptance checks test themselves
node tools/tokens.mjs --latest ~/.claude/projects/<project>   # token totals of your latest Claude Code session
npm run report                                                # regenerate BENCHMARKS.md from results/
```

`tools/tokens.mjs` reads Claude Code transcripts (subagents included, each API response counted once) and prints input, output, cache-write and cache-read tokens. It is useful on its own: run it on your own sessions to see where tokens go.

## Tasks

| Task | What the agent builds | Kit | Status |
| --- | --- | --- | --- |
| [crm-contacts](tasks/crm-contacts/TASK.md) | one id per person, merge, append-only touch log, search, over a fixed HTTP contract | [opensilk-crm-kit](https://github.com/hoanganh8389/opensilk-crm-kit) | ready, 10 acceptance checks |
| [pos-to-ledger](tasks/pos-to-ledger/TASK.md) | POS sales posted once to a balanced double-entry ledger, refunds by reversal | [opensilk-accounting-kit](https://github.com/hoanganh8389/opensilk-accounting-kit) | draft |

## Run one

Step by step: [docs/RUNNING.md](docs/RUNNING.md). Results go in `results/<task>/<arm>-<n>.json` ([schema](results/schema.json)).

## Try this prompt

```text
Read README.md, METHODOLOGY.md and tasks/crm-contacts/TASK.md in opensilk-benchmarks.
Help me run one baseline and one opensilk run of crm-contacts following docs/RUNNING.md.
Do not change the task, prompt or acceptance checks. Record results with tools/tokens.mjs output only.
```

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

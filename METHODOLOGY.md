# Methodology

The question: **for the same business requirement, how many AI tokens does a coding agent spend building it from scratch, versus building it on OpenSilk?** A number is only published when this method was followed.

## Arms

| Arm | Starting point | Allowed |
| --- | --- | --- |
| `baseline` | empty project from `tasks/<task>/starter/` (or an empty folder) | any public library, any approach |
| `opensilk` | the same empty project + the matching OpenSilk kit cloned next to it, its skill installed (`node tools/opensilk.mjs install-skill --project <app>`) | the kit, its pinned sources, any public library |

Both arms get the **same prompt** from `tasks/<task>/PROMPT.md`. The opensilk arm adds exactly one line, given in the same file. No other hints, no hand-written code, no editing of agent output.

## Held constant

- Agent and version (e.g. Claude Code x.y.z), model id, effort / thinking settings, permission mode.
- Machine, OS, Node version.
- Kit commit (recorded in the result).
- Fresh session per run; no memory files, no user-level CLAUDE.md / AGENTS.md (run with a clean profile or a throwaway user).

## Human interaction

The operator may only answer the agent's questions with the answers listed in `tasks/<task>/PROMPT.md` ("Approve", "Yes, proceed", stack choices). Every other intervention is counted in `humanInterventions` and the run is flagged.

## Done = acceptance passes

A run ends when the agent says it is done, or after the task's time limit. Then the operator starts the app and runs `node tasks/<task>/acceptance.mjs --base <url>`. A run counts only if every check passes. Failed runs are recorded (`acceptance.passed: false`) and shown, never deleted.

## Measurement

- Tokens come from the agent's own transcript, counted by `tools/tokens.mjs` (Claude Code JSONL, subagents included, each API response counted once). Never typed by hand.
- Reported per class: input, output, cache write, cache read; `total_tokens` is their sum; `uncached_tokens` excludes cache reads. Both are shown because cache reads are cheap but not free.
- Also recorded: wall time (first to last transcript timestamp), tool calls, human interventions.
- Cost may be derived from the published per-model prices at the run date; the token counts remain the primary data.

## Statistics

- At least **5 passing runs per arm** per task and model before any reduction is stated (`tools/report.mjs` enforces it); **10** per cohort before a SilkBench scoreboard checkpoint.
- Report the **median** per arm and the reduction `1 − median(opensilk) / median(baseline)`; list every run in `results/`.
- A result is specific to its task, model and kit commit. It does not generalize to "every business app".

## SilkBench (2026-12-05)

SilkBench is this method extended to the cohorts, tiers and receipts of the [Bizcity Agent-Centric Strategy](https://github.com/hoanganh8389/bizcity-platform/blob/main/docs/strategy/BIZCITY-AGENT-CENTRIC-STRATEGY.md) §6. Its numbers feed the public [Agent Adoption Scoreboard](https://github.com/hoanganh8389/opensilk-growth/blob/main/reports/scoreboard.md) (PE01 token reduction, PE03 cost, PE04 time, PE05 accepted rate). Older results stay valid: `baseline` is cohort A, `opensilk` is cohort C.

### Cohorts

| Cohort | `arm` | Set-up |
| --- | --- | --- |
| A Baseline | `baseline` | the agent picks a common stack; scaffolds and public libraries allowed; no OpenSilk |
| B Core | `opensilk-core` | OpenSilk core / app runner only; no registry assets beyond the standard sample |
| C Full | `opensilk` | core + skills + verified registry assets (the matching kit), same scope |
| D Discovery | `discovery` | no framework named, no skill installed, neutral search; records whether OpenSilk was selected and whether the run succeeded |
| E Installed routing | separate eval (no build run) | skill installed; matching and non-matching prompts; measures correct and false invocation (AD09, AD10) |

Never mix cohorts, models, providers or cache modes in one number. A different model or provider is a different row, not a comparison.

### Tiers

| Tier | Accepted when |
| --- | --- |
| T0 Sample | generated app answers health + smoke; not a business MVP |
| T1 Simple MVP | small scope, business tests, auth / permissions, no critical finding in the tested scope; not production-ready by default |
| T2 Trusted business app | T1 + critical invariants, integration, conformance, permissions, reconciliation, safe migrations, domain review |
| T3 Production reference | T2 + deployment health, observability, backup / restore, security assessment, runbook, human approvals |
| T4 Evolvable ecosystem | T3 + supported core upgrade rehearsal, extension, agent handover, cross-app continuity and recovery |

Speed at T0 / T1 is never used to claim T3 / T4.

### Baseline protocol (D0–D14)

- Same exact model version, effort, tool permissions, compute profile, network, task spec, budget, time window, dependency versions and acceptance suite for every cohort.
- At least **5 runs per cohort per workload** while exploring; **≥ 10 runs** before a scoreboard checkpoint (`tools/report.mjs` keeps every status `unknown` below that). More runs when the spread is large; publish `n`.
- Randomize the order of runs; a fresh isolated repo and session per run; no leakage between runs.
- **Cold and warm cache are separate rows** (`cache_mode`); report the cache mode of every run.
- Outcomes: `accepted` · `failed` · `timeout` · `invalid` (with `invalid_reason`). Failed and timed-out runs **stay in the denominator** of the accepted rate and in the cost; invalid runs are listed with their reason and counted separately. A missing acceptance gate is a fail.
- Time is reported as time-to-accepted **with** the accepted rate and the time budget.
- Tokens: input, output, cache, reasoning as the provider reports them, one definition for every cohort, no double counting. Cost: real cost and a normalized cost from the **same pricing snapshot** (`cost.pricing_date`), plus human interventions and compute.
- Receipts never carry secrets, personal data or raw prompts; public results are aggregates.

### Baseline set-up (owner decision, 2026-12-05)

| Item | Decision |
| --- | --- |
| Machine profiles | **both**, reported as separate rows: `linux-ref` (Docker `node:24.15.0-bookworm`, x64, PostgreSQL 16 in a container on the same host) and `windows-dev` (Windows 11, Node v24.15.0 x64, same database) |
| Model | **Claude Sonnet** (`claude-sonnet-5-5`); the exact model id is recorded in every receipt. Another model is a separate row, never compared directly |
| Workload specs and acceptance (B01–B03) | lane I (OpenSilk core team) writes the HTTP contracts and acceptance scripts; the owner reviews the specs and the critical invariants before runs |

On `windows-dev`, a run whose harness or app process dies with the Windows native crash `3221226505` (`0xC0000409`, see open-silk LOI-DA-GAP L-160) is recorded as `invalid` with that reason, not as a failure of the cohort; the rate of such runs is reported.

### Workloads

| ID | Task | Tier | Status |
| --- | --- | --- | --- |
| B01 | [pos-simple](tasks/pos-simple/TASK.md) | T1 | spec + acceptance ready (14 checks) |
| B02 | [inventory-lot-expiry](tasks/inventory-lot-expiry/TASK.md) | T1 | spec + acceptance ready (13 checks) |
| B03 | [pos-to-ledger](tasks/pos-to-ledger/TASK.md) (accounting integration — not a full accounting build) | T2 | spec + acceptance ready (14 checks) |
| B04 | [crm-contacts](tasks/crm-contacts/TASK.md) | T1 | spec + acceptance ready |
| B05 | [stock-transfer-in-transit](tasks/stock-transfer-in-transit/TASK.md) | T1 | spec + acceptance ready (12 checks); 3 exploratory runs: the task does not need the core |
| B06 | [stock-transfer-approval](tasks/stock-transfer-approval/TASK.md) | T2 | spec + acceptance ready (13 visible checks, 12 holdout checks), no runs |

Each workload gets an immutable spec version, fixtures without personal data, hidden / holdout checks, critical invariants, a time and token budget and expected side effects; a domain owner reviews the spec and the critical tests. No task is tuned for OpenSilk. Later: retail variants, multi-branch, procurement / AP, CRM, service booking, small manufacturing, cross-app agent workflows, upgrade / restore, and non-business or existing-stack tasks that check for false invocation.

## Library Impact (design, 2026-12-12 — no run yet)

The cohorts ask whether OpenSilk helps. This experiment asks **which layer of knowledge about the core helps**. It keeps cohort B (`opensilk-core`) and changes one thing: the catalogue the agent is given. Design and stop rule: [`experiments/library-impact.json`](experiments/library-impact.json).

| Treatment | The agent also gets | The step measures |
| --- | --- | --- |
| LI-0 | nothing: the built core and its source | control |
| LI-1 | LI-0 + function list with import and signature | finding functions |
| LI-2 | LI-1 + description, role, layer | knowing what a function does |
| LI-3 | LI-2 + when to use it, when not to | knowing when to use it |
| LI-4 | LI-3 + examples that run | seeing it used |
| LI-5 | LI-4 + what is proven and what is not | knowing how far to trust it |

Rules on top of the baseline protocol:

- The order is randomised in blocks (`node tools/experiment.mjs plan --task <task> --seed <n>`); the seed is recorded before the first run.
- Every treatment from LI-1 up gets the same prompt line and the same file name. Only the content of the catalogue differs, and its `sha256` is in the receipt.
- A treatment whose layer has no content is refused, not run. An empty layer would be reported as "this knowledge does not help".
- The catalogue never carries test names, test files or expected values. The acceptance script stays the judge.
- These runs never count for cohort B. They have their own report (`node tools/experiment.mjs report`).
- A change is stated only with ≥ 5 accepted runs on both sides, and is `preliminary` below 10. Cost per accepted run includes failed and timed-out runs; with no accepted run it is undefined, not zero.
- The harness refuses to start an agent until the design is locked.
- Every app is checked again after the run, on a clean machine without the API key: visible checks, holdout checks, restart (`container/verify.sh`). An app that passes only the visible checks is not accepted.
- The receipt lists the functions the app takes from the core (`core_use`). A treatment can only act on runs that use the core, so this number is read first.

B06 lets the app choose its paths and response shapes and describe them in `api.json`. A fixed HTTP contract, as in B01–B05, favours writing everything by hand: what a framework already serves cannot be used.

## Less Rediscovery (design, 2026-12-13 — no run, no result)

<!-- [2026-12-13 07:50 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — preregistration draft for Silk Threads; not locked -->

A third question: **does writing down business knowledge once save work in later sessions?** Design: [`experiments/less-rediscovery.json`](experiments/less-rediscovery.json). It adds two dimensions; cohorts A–E and Library Impact LI-0 … LI-5 do not change.

| Dimension | Levels |
| --- | --- |
| Stack | SL-0 general-purpose · SL-1 core · SL-2 core + technical library · SL-3 + Silk Threads |
| Context | SC-0 git, documents, search · SC-1 + summary · SC-2 + progressive retrieval · SC-3 + Native Silk |

Every level gets the same source knowledge. The measure is net cost per accepted change, including the cost of keeping the threads, with invariant preservation and accepted rate as guardrails. Until the workload, the gold facts and an owner order exist, **efficiency is not measured** and no reduction is claimed.

## What this does not measure

Code quality beyond the acceptance checks, long-term maintenance cost, and tasks outside what the kits cover. A kit that does not cover a requirement should lose on that task; we publish that too.

## Relation to the 90% target

OpenSilk states "Start with 90% done" as a **design target**; tokens, time and cost are how this repo measures it. This repo exists to test it. If medians come in lower, OpenSilk material quotes the measured median per task instead, with a link to the runs.

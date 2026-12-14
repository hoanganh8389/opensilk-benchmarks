# Accounting-connected comparison: OpenSilk and a Supabase-based stack (plan)

<!-- [2026-12-14 04:33 PM Johnny Chu - Chu Hoàng Anh] POS-V2 — comparison track for the accounting-connected position; nothing here has been run -->

**Status: plan. No run is recorded and no paid run is approved.** Nothing in this file is a result, a forecast or a ranking.

Question: for the same business task that ends in the books, what does it cost to reach an **accepted** result on each starting point?

This track is separate from [AGENT-LESS-ABCDE](AGENT-LESS-ABCDE.md). ABCDE isolates the three Less on one stack; this compares stacks. Their runs, receipts and tables are never merged, and no earlier cohort is renamed.

## Arms

| Arm | Starting point | Accounting side | What it isolates |
| --- | --- | --- | --- |
| S0 | from scratch: common stack and public libraries | the same ledger adapter as S1 and O1 | baseline |
| S1 | Supabase (self-hosted or managed, stated per run), with its usual libraries and agent skills | the same ledger adapter | framework difference, ledger held equal |
| O1 | OpenSilk core and the skills a new user would get | the same ledger adapter | framework difference, ledger held equal |
| S2 | Supabase arm free to choose any accounting engine or library | its choice, recorded | what a user of that stack really gets |
| O2 | OpenSilk ecosystem with Open-Kế Toán | Open-Kế Toán | what a user of this ecosystem really gets |
| (S3) | optional: Supabase arm writing the ledger itself | written in the run | only if reuse is not possible; reported apart |

Forcing one side to write a ledger from zero while the other reuses one is not a comparison. When conditions cannot be made equivalent, the report says which and draws no conclusion.

## Held constant

Task text, visible and holdout acceptance, exact model id and effort, tool permissions, dependency versions, machine, network, time and cost budget, pricing snapshot, cache mode. Fresh repo and session per run, random order, at least 5 passing runs per arm per task before any figure is stated; every attempt stays in the denominator. Managed or self-hosted, licence and hosting cost are written down per run.

## Tasks, in order

1. `pos-to-ledger`: sale, return, duplicate submission, posting, reconciliation, permission.
2. `inventory-lot-expiry`, then the stock transfer tasks.
3. Purchase to pay with landed cost: **no task yet**; it needs a reviewed acceptance suite first.
4. `crm-contacts`: identity and order handoff. No ledger posting is forced on it.

Before a task enters this track, an accountant reviews its acceptance and holdout checks.

## Quality gate

An arm passes a run only when visible and holdout tests pass, including negative cases, permissions, balanced entries, reconciliation to source documents and an audit trace. A cheaper run that fails the gate is a failure, not a saving.

## Measures

| Measure | Definition |
| --- | --- |
| Input, output, cached tokens; total AI cost | provider report, one definition and one price list; retries and failed runs included |
| Time to accepted outcome | wall clock from the task to acceptance; timeouts counted apart. Human time reported apart |
| Discovery and rediscovery tokens | input tokens before the first product edit; arm difference only between matched arms |
| Rebuilt components, rewritten functions | infrastructure and new functions in the diff |
| Reused capabilities and Silks | imports and Silk ids actually applied, checked against the diff |
| Accounting and reconciliation correctness | the accounting checks of the gate, reported one by one |
| Technical debt | duplicate functions, new lint or type findings, skipped tests, open TODOs |
| Maintenance and accumulation | the same measures on follow-up changes (longitudinal chain of ABCDE) |

Report median, spread (p90 only with enough runs), pass rate, failed runs, task and harness version, model, date, source commits, sample count. No ranking with small samples or unequal gates.

## Before the first run

1. Owner approves budget, model and run count.
2. The ledger adapter is written, reviewed and given to S0, S1 and O1.
3. Harness support for these arms, with tests (`tools/run.mjs` does not know them today).
4. Acceptance and holdout reviewed by an accountant, then locked.
5. One exploratory run per arm, not publishable.

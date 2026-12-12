# Library Impact, order 1: three runs (2026-12-12)

Approved by the project owner: LI-0, LI-1 and LI-2 once each on `stock-transfer-in-transit`, `claude-sonnet-5-5`, at most 5 USD per run. Purpose: learn the real cost and whether the procedure works.

| Run | Outcome | Checks | Total tokens | Uncached tokens | Cost (USD) | Wall time |
|---|---|---|---|---|---|---|
| LI-2 | accepted | 12 / 12 | 314,157 | 31,013 | 0.172 | 1.2 min |
| LI-1 | accepted | 12 / 12 | 419,517 | 40,661 | 0.210 | 1.6 min |
| LI-0 | accepted | 12 / 12 | 362,498 | 42,829 | 0.212 | 1.2 min |

Total: **0.59 USD**. Data survived a restart in all three apps.

## What it shows

1. **The procedure works.** Container, spending limit, catalogue isolation, acceptance and receipts behaved as designed.
2. **This task cannot measure the library.** No app used a single core function. Each agent read the core, took `pg` or `fastify` and `zod` from its `node_modules`, and wrote one file of about 200 to 270 lines. LI-1 and LI-2 searched the catalogue twice and then did not use what it lists.
3. **The differences between the rows mean nothing.** One run per treatment, and the treatment had no way to act.

## Why

The task leaves out users, permissions, approvals and accounting, and it fixes its own HTTP contract. Those are the parts the core provides. What remains is a small service that a current model writes from scratch in about a minute. The pilot app that inspired the task used the core because its acceptance asked for tenant isolation, roles and evidence.

## Decision

The remaining twelve runs are **not** recommended on this task: they would repeat the same result. The design is unlocked again until there is a workload that needs the core. Proposal: version 2 of the task adds sign-in and roles, isolation between companies, approval before shipping, an audit trail, and an upgrade with existing data, all covered by acceptance checks. Every cohort gets the same task. Each receipt should also record how many core functions the app imports.

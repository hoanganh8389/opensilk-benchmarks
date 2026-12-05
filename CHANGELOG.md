# Changelog

## 0.2.1 — 2026-12-05

- Baseline set-up decided by the owner: machine profiles `linux-ref` and `windows-dev` (separate rows), model `claude-sonnet-5-5`, lane I writes B01–B03 contracts and acceptance, the owner reviews specs and critical invariants. Windows native crashes (`3221226505`) are `invalid` runs with their reason.
- B01 `pos-simple`: HTTP contract (roles via `X-Role`), prompt per cohort (A, B, C, D), `acceptance.mjs` with 14 black-box checks including the critical invariants (server-side totals, all-or-nothing stock, cancel only by a cancelling document, cashier cannot cancel or change prices, no edit / delete of a sale). Tested against an in-memory reference implementation, and against a broken one (cashier allowed to cancel) that must fail.
- `acceptance.mjs` of B01 ends with `process.exitCode`, not `process.exit()`: open keep-alive sockets made Node crash on Windows with `3221226505` after a fully passing run (same rule as crm-contacts).

## 0.2.0 — 2026-12-05 (SilkBench)

- METHODOLOGY › SilkBench: cohorts A baseline · B core (`opensilk-core`) · C full · D discovery (`discovery`) · E installed routing (separate eval); tiers T0–T4; baseline protocol D0–D14 (≥ 5 runs exploring, ≥ 10 per cohort for a scoreboard checkpoint, randomized, fresh session, cold / warm separate); outcomes accepted · failed · timeout · invalid with failures in the denominator; one pricing snapshot for cost; receipts without secrets or personal data. From the Bizcity Agent-Centric Strategy §6 (canonical in bizcity-platform).
- `results/schema.json`: SilkBench receipt fields (all optional; older results stay valid).
- `tools/report.mjs`: cohorts, outcome classes, accepted rate with failures counted, cold / warm groups; `--scoreboard <out> [--catalog <metrics json>]` writes `bizcity_adoption_scoreboard@1` actuals (PE01, PE03, PE04, PE05) — status `unknown` below 10 accepted runs per cohort or without the catalog.
- Workloads: B01 `pos-simple` (T1, draft), B02 `inventory-lot-expiry` (T1, draft); B03 `pos-to-ledger` marked T2 (accounting integration), B04 `crm-contacts` T1.

## 0.1.0 — 2026-11-29

- Methodology: two arms, same prompt, ≥ 5 passing runs per arm, medians, failed runs kept.
- `tools/tokens.mjs`: token totals from Claude Code transcripts (subagents included, de-duplicated per API response).
- `tools/report.mjs`: results → BENCHMARKS.md, refuses to state a reduction without enough runs.
- Task `crm-contacts` with a 10-check black-box acceptance script (tested against a reference implementation); task `pos-to-ledger` drafted.

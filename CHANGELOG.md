# Changelog

## Unreleased

- Observational measurement of real work (not a benchmark run, no reduction stated): `tools/observe.mjs` (`add` / `measure` / `check`) counts tokens and wall time per Claude Code session with `tools/tokens.mjs`, attribution per session; first case `observations/open-kiot-port.json` (OpenPOS → OpenKiot port, sessions from 2026-12-26; earlier work UNKNOWN). Not read by `report.mjs`. Guarded by `test/observe.test.mjs`. <!-- [2026-12-26 11:34 PM Johnny Chu - Chu Hoàng Anh] OBS-1 -->
- Open Neuralese comparison (design only, no run, blocked on budget): `experiments/open-neuralese.json` — treatments ON-0 … ON-3 (key comparison: existing Silk retrieval against Neuralese retrieval), retrieval track ON-R, the nine owner metrics with counting rule and tooling state; guarded by `test/open-neuralese.test.mjs`. <!-- [2026-12-15 05:48 PM Johnny Chu - Chu Hoàng Anh] ON-POS -->
- Business specification from a repo link (exploratory, forty-four sessions, not a published result): `experiments/business-specification/`.
- Agent Less plan (2026-12-14, no run): `docs/AGENT-LESS-ABCDE.md` — arms A–E, measures, net-cost rule, longitudinal chain, forecast model with assumptions.
- Golden Case 2 (design only, no run): `experiments/golden-case-2/` has one build session and eight business sessions for a fresh agent, answers written beforehand, and a grader for Silk Thread upkeep.
- Less Rediscovery (design only, no run): `experiments/less-rediscovery.json` adds the stack dimension SL-0 … SL-3 and the context dimension SC-0 … SC-3 for Silk Threads. Cohorts A–E and LI-0 … LI-5 do not change.

## 0.6.0 — 2026-12-12

- New task B06 `stock-transfer-approval`: sign-in, roles, branch scope, approval by a second person, separation between companies, idempotency, audit trail. The app chooses its own paths and describes them in `api.json`.
- Holdout checks (`holdout.mjs`): the same requirements, other cases, never available to the agent. `tools/verify.mjs` and `container/verify.sh` run them on a clean machine with a restart; an app that passes only the visible checks is not accepted.
- The receipt records which functions an app imports from the core (`core_use`).

## 0.5.0 — 2026-12-12

- First three Library Impact runs recorded (0.59 USD, all accepted). No app used a core API, so this workload cannot measure the library; the design is unlocked again ([order 1](experiments/ORDER-1.md)).
- Library Impact design locked for one order of the project owner: three runs (LI-0, LI-1, LI-2) of `stock-transfer-in-transit`, at most 5 USD each and 15 USD in all. Anything beyond that order is refused.
- Library Impact runs need an approved spend in the design (model, treatments, USD per run, USD in total). `--max-usd` is passed to the agent CLI, which stops at the limit; such a run is `failed`, not dropped.
- The receipt records the cost reported by the agent CLI (`cost.ai`, USD). Not reported means unknown, never 0.
- `experiment.mjs catalogue` writes the catalogue of one treatment to a file with its digest; the run container gets only that file, so it cannot read the layers of another treatment.
- `container/`: the `linux-ref` image (built core, PostgreSQL, pinned agent CLI) and its entry script.

## 0.4.0 — 2026-12-12

- Library Impact (METHODOLOGY › Library Impact): a treatment dimension LI-0 … LI-5 on cohort B, to measure which layer of knowledge about the core helps an agent. The cohorts A–E do not change and experiment runs never count for them. Design file, randomised plan, catalogue per treatment with its digest in the receipt, separate report. Design only: not locked, no run exists.

## Unreleased

- Task B05 `stock-transfer-in-transit` (T1, erp kit): transfers between branches with goods in transit, idempotent ship, partial receipts, return, one accounting document per step. Acceptance (12 checks) opens with the numeric oracle of the PHASE-006 pilot (opensilk-pilot-dieu-chuyen); a reference implementation tests it, and a reference that ignores the idempotency key is caught.

## 0.3.0 — 2026-12-05

- `tools/run.mjs` (`npm run bench`): the SilkBench harness — fresh folder per run, cohort set-up (kit + skill, or built core), `claude -p` with `claude-sonnet-5-5` in a clean profile (`CLAUDE_CONFIG_DIR` per run, `ANTHROPIC_API_KEY`), time limit from TASK.md, app started with `npm start` on `PORT`, acceptance, tokens from the run's own transcript, receipt into `results/<task>/<profile>/` (never overwritten); Windows native crash ⇒ `invalid` with reason; `--dry-run` prints the plan and the exact prompt; `--fake-agent` for self-tests. `claude` is called without a shell so the multi-line prompt reaches it verbatim.
- Every base prompt (all cohorts alike) now says: start with `npm start`, listen on `PORT` — so the harness can start the app. No runs existed yet.
- Tests: prompt per cohort for all four tasks, task metadata, outcome classes, and a full harness run with a fake agent (fresh folder, npm start, 14/14 acceptance, valid receipt, no overwrite).

## 0.2.2 — 2026-12-05

- B02 `inventory-lot-expiry` (T1): HTTP contract (receipts, FEFO issues, transfers keeping lot + expiry, on-hand, expiring report, reversing movements), prompt per cohort, `acceptance.mjs` with 13 black-box checks including the critical invariants (on-hand = sum of movements, no expired lot issued, all-or-nothing issue, transfer keeps lot + expiry, movements never edited). Tested against an in-memory reference implementation.
- B03 `pos-to-ledger` (T2, accounting integration): fixed TT99 chart with English labels, accountant-owned account mapping, moving-average cost, HTTP contract, prompt per cohort, `acceptance.mjs` with 14 black-box checks including the critical invariants (every journal balances, exact posting shape incl. VAT 10 % and 8 % rounding, one sale ⇒ one journal, refund = linked reversing journal at the original cost, journals never edited, mapping change honoured, trial balance balances). Tested against a reference implementation and against a broken one that hard-codes the revenue account, which must fail exactly that check.
- All acceptance scripts end with `process.exitCode` (never `process.exit()`) so open sockets cannot crash Node on Windows.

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

# Agent Less: five-arm comparison (plan)

<!-- [2026-12-14 12:40 AM Johnny Chu - Chu Hoàng Anh] AGENT-LESS — plan for arms A–E, metrics and a forecast model; nothing here has been run. -->

**Status: plan. No run has been recorded for any arm, and no paid run is approved.** Every number in the forecast section is an assumption or an illustration, never a measurement.

Question: does each added layer of reuse lower the total cost of an **accepted** business change, without losing quality?

## Arms

The arms are cumulative: each adds one thing. They reuse the existing definitions in [METHODOLOGY › SilkBench](../METHODOLOGY.md#silkbench-2026-12-05) and [`experiments/less-rediscovery.json`](../experiments/less-rediscovery.json); they do not rename them.

| Arm | What the agent may use | Tests | Nearest existing definition |
| --- | --- | --- | --- |
| A | No OpenSilk. Common stack, public libraries and scaffolds allowed | baseline | cohort A `baseline`, stack level SL-0 |
| B | A + OpenSilk core / app runner | Less Rebuilding | cohort B `opensilk-core`, SL-1 |
| C | B + Open Library (function and contract cards) | Less Rewriting | SL-2 |
| D | C + Business Silks (Silk Threads) | Less Rediscovery | SL-3 |
| E | D + [AgentLess Skill](https://github.com/hoanganh8389/agentless-skill) at a pinned tag | routing and context discipline | new |

Cohort C `opensilk` (core + skills + verified registry assets) is **not** arm C here, and cohort E (installed routing) is **not** arm E. Their results are never merged with these arms.

`tools/run.mjs` and `tools/report.mjs` do not know the arms C, D and E yet. They are added to the harness before the first run, not by relabelling receipts.

## Held constant

Task text, acceptance suite, holdout questions, exact model id, effort, tool permissions, machine profile, dependency versions, budget, time window, cache mode, and the source knowledge. An arm may read the same knowledge in a different shape; it may not receive facts the other arms cannot reach. Fresh repo and session per run, randomized order, at least 5 passing runs per arm per task before any reduction is stated (10 before a scoreboard checkpoint). Failed and timed-out runs stay in the denominator.

## Measures

| Measure | How it is counted |
| --- | --- |
| Input, output, cached tokens | provider report, one definition for all arms |
| Discovery tokens | input tokens spent before the first edit of a product file |
| Tool calls, files read | from the run trace; a file counts once per run and also as total reads |
| New functions written | functions added by the diff, excluding tests and generated code |
| Functions / Silks reused | imports of carded functions and Silk ids actually read and applied, checked against the diff |
| Total cost, time to accepted result | one pricing snapshot; wall time until the acceptance suite passes |
| Acceptance pass rate, invariants lost | existing acceptance and holdout checks |
| Asset cost | tokens and human time to create, verify, update and retrieve cards and Silks |
| Debt | duplicate functions, new lint or type findings, skipped tests, open TODO items in the diff |

A saving with a lower pass rate or a lost invariant is reported as a regression, not as a saving.

**Net cost.** For an asset used `n` times: `net per use = run cost + (create + verify + maintain) / n`. The break-even number of uses is `(create + verify + maintain) / (run cost without the asset − run cost with it)`. Below that number the asset costs more than it saves, and the report says so.

## Longitudinal chain (Compounding Intelligence)

A chain of at least 6 related business changes, run in order per arm, keeping each arm's own accumulated assets. Report the measures per step `n`, not only the average: the claim under test is that the discovery cost of step `n` falls as accepted knowledge accumulates, and then flattens. The multi-session task is not written yet (see `blocked_by` in `experiments/less-rediscovery.json`).

## Forecast model (illustration, to be falsified)

Discovery tokens at step `n`:

```text
D(n) = D_floor + (D_initial − D_floor) × (1 − q)^n
```

Assumed, not measured: `D_initial = 20,000`, `D_floor = 2,000`, `q = 0.2`.

| n | 0 | 5 | 10 | 20 |
| --- | --- | --- | --- | --- |
| D(n), assumed | 20,000 | 7,898 | 3,933 | 2,208 |

The floor is the saturation limit: an agent still reads the task, the change site and the acceptance checks. The model is rejected if the measured chain does not decrease, or if it decreases but asset cost removes the net gain.

Stacking layers: if three layers each left a share `r` of the eligible work (`r = 0.65, 0.70, 0.60`, all assumed and assumed independent), the residual would be `0.65 × 0.70 × 0.60 = 0.273`. If only 60% of the work were eligible, the whole-task residual would be `0.40 + 0.60 × 0.273 = 0.564`, an illustrative 43.62% reduction **before** asset overhead. Independence is unlikely; this is a reason to measure the arms, not a prediction of their result.

Reports keep three columns apart: **forecast** (this model), **target** (the design goal), **measured** (receipts). An empty measured column stays empty.

## Faster verification (separate comparison)

Same repository, same commit, same test files: `node --test` or Vitest against `bizcity-test`. Report wall time, and the counts of passed, failed and skipped tests, which must be identical. A faster run with fewer executed tests is a failure of the runner, not a speed result.

## Before the first run

1. Owner approves budget, model and number of runs (deferred on 2026-12-13).
2. Harness support for arms C, D, E and the new measures, with tests.
3. Register gold facts, invariant oracle and holdout questions; lock the experiment file.
4. One exploratory run per arm, not publishable, to check the measures are collected.

Results, including unfavourable ones, go to [BENCHMARKS.md](../BENCHMARKS.md) through `npm run report`.

Stack comparison for accounting-connected tasks (separate runs, never merged with these arms): [SUPABASE-COMPARISON](SUPABASE-COMPARISON.md). <!-- [2026-12-14 04:33 PM Johnny Chu - Chu Hoàng Anh] POS-V2 -->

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

- At least **5 passing runs per arm** per task and model before any reduction is stated (`tools/report.mjs` enforces it).
- Report the **median** per arm and the reduction `1 − median(opensilk) / median(baseline)`; list every run in `results/`.
- A result is specific to its task, model and kit commit. It does not generalize to "every business app".

## What this does not measure

Code quality beyond the acceptance checks, long-term maintenance cost, and tasks outside what the kits cover. A kit that does not cover a requirement should lose on that task; we publish that too.

## Relation to the 90% target

OpenSilk states "90% of the work already done" as a **design target**; tokens, time and cost are how this repo measures it. This repo exists to test it. If medians come in lower, OpenSilk material quotes the measured median per task instead, with a link to the runs.

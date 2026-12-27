# Agent instructions — opensilk-benchmarks

This repo produces the only numbers Open Backend may quote. Integrity beats speed.

- Never type token counts by hand. They come from `tools/tokens.mjs` over real transcripts.
- Never edit `BENCHMARKS.md` inside the results markers; run `npm run report`.
- Never delete or hide a failed run. Record it with `acceptance.passed: false`.
- Do not change a task's `TASK.md`, `PROMPT.md` or `acceptance.mjs` once it has runs; create a new task version (`crm-contacts-v2`) instead.
- A reduction is stated only with ≥ 5 passing runs per arm (enforced by `tools/report.mjs`), as a median, per task and model.
- Until then, any "90%" is a target. Wording lives in opensilk-growth `brand/messaging.json`.
- Transcripts can hold local paths and secrets: review before attaching anything public.

Before you finish: `npm test && npm run report -- --check`.

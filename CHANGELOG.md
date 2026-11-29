# Changelog

## 0.1.0 — 2026-11-29

- Methodology: two arms, same prompt, ≥ 5 passing runs per arm, medians, failed runs kept.
- `tools/tokens.mjs`: token totals from Claude Code transcripts (subagents included, de-duplicated per API response).
- `tools/report.mjs`: results → BENCHMARKS.md, refuses to state a reduction without enough runs.
- Task `crm-contacts` with a 10-check black-box acceptance script (tested against a reference implementation); task `pos-to-ledger` drafted.

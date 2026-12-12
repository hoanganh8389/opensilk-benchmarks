#!/usr/bin/env node
// Aggregate results/**/*.json into the results table of BENCHMARKS.md, and (SilkBench) into scoreboard actuals.
//   node tools/report.mjs                                        # rewrite the generated section of BENCHMARKS.md
//   node tools/report.mjs --check                                # exit 1 if BENCHMARKS.md is stale
//   node tools/report.mjs --scoreboard <out.json> [--catalog <bizcity-platform metrics json>]
//        write bizcity_adoption_scoreboard@1 actuals (PE01 tokens, PE04 time, PE03 cost, PE05 accepted rate);
//        status stays `unknown` until both cohorts have CHECKPOINT_RUNS accepted runs and a catalog is given to compare against.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Exploratory: a reduction is printed only with this many accepted runs per arm (METHODOLOGY "Statistics"). */
export const MIN_RUNS = 5;
/** SilkBench checkpoint: a scoreboard value can be pass / miss only with this many accepted runs per cohort. */
export const CHECKPOINT_RUNS = 10;
/** Arms = SilkBench cohorts (METHODOLOGY "SilkBench"). E (installed routing) is a separate routing eval, not a build run. */
export const COHORTS = { baseline: 'A', 'opensilk-core': 'B', opensilk: 'C', discovery: 'D' };
const ARMS = Object.keys(COHORTS);
const OUTCOMES = ['accepted', 'failed', 'timeout', 'invalid'];
const TIERS = ['T0', 'T1', 'T2', 'T3', 'T4'];
const TREATMENTS = ['LI-0', 'LI-1', 'LI-2', 'LI-3', 'LI-4', 'LI-5'];

export function validate(r) {
  const errs = [];
  for (const k of ['task', 'arm', 'run', 'date', 'model', 'agent', 'acceptance', 'tokens']) if (r[k] == null) errs.push(`missing ${k}`);
  if (r.arm && !ARMS.includes(r.arm)) errs.push(`arm must be ${ARMS.join(' | ')}`);
  if (r.tokens && typeof r.tokens.total_tokens !== 'number') errs.push('tokens.total_tokens must come from tools/tokens.mjs');
  if (r.acceptance && typeof r.acceptance.passed !== 'boolean') errs.push('acceptance.passed must be boolean');
  // SilkBench receipt fields (all optional; checked when present)
  if (r.outcome != null && !OUTCOMES.includes(r.outcome)) errs.push(`outcome must be ${OUTCOMES.join(' | ')}`);
  if (r.outcome === 'accepted' && r.acceptance && !r.acceptance.passed) errs.push('outcome accepted but acceptance.passed is false (a missing acceptance gate is a fail)');
  if (r.outcome === 'invalid' && !r.invalid_reason) errs.push('outcome invalid needs invalid_reason');
  if (r.tier != null && !TIERS.includes(r.tier)) errs.push(`tier must be ${TIERS.join(' | ')}`);
  if (r.cache_mode != null && !['cold', 'warm'].includes(r.cache_mode)) errs.push('cache_mode must be cold | warm');
  if (r.cost?.ai != null && !r.cost.pricing_date) errs.push('cost needs pricing_date (same pricing snapshot for both cohorts)');
  if (r.experiment) {
    const x = r.experiment;
    if (x.id !== 'library-impact' || !Number.isInteger(x.version)) errs.push('experiment needs id library-impact and its version');
    if (!TREATMENTS.includes(x.treatment)) errs.push(`experiment.treatment must be ${TREATMENTS.join(' | ')}`);
    if (r.arm !== 'opensilk-core') errs.push('an experiment run uses cohort B (opensilk-core)');
    if (x.treatment !== 'LI-0' && !/^sha256:[0-9a-f]{64}$/.test(x.catalogue_digest ?? '')) errs.push('experiment.catalogue_digest must name the catalogue the agent was given');
  }
  return errs;
}

/** outcome of a run: explicit, else from the acceptance result (older results). */
export const outcomeOf = (r) => r.outcome ?? (r.acceptance.passed ? 'accepted' : 'failed');

export const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function summarize(results) {
  const groups = new Map();
  for (const r of results) {
    if (r.experiment) continue; // Library Impact runs are read by tools/experiment.mjs, never mixed into a cohort
    const cache = r.cache_mode ?? 'unspecified';
    const key = `${r.task}|${r.model}|${cache}`;
    if (!groups.has(key)) groups.set(key, { task: r.task, model: r.model, cache, tier: r.tier ?? null, arms: Object.fromEntries(ARMS.map((a) => [a, []])) });
    groups.get(key).arms[r.arm].push(r);
  }
  return [...groups.values()].map((g) => {
    const arm = (runs) => {
      const valid = runs.filter((r) => outcomeOf(r) !== 'invalid'); // invalid runs are listed, not counted (with their reason)
      const passed = valid.filter((r) => outcomeOf(r) === 'accepted');
      const wall = (r) => r.tokens.wallSeconds ?? r.wallSeconds;
      return {
        runs: runs.length,
        invalid: runs.length - valid.length,
        passed: passed.length,
        // failures and timeouts stay in the denominator (METHODOLOGY "SilkBench")
        acceptedRate: valid.length ? passed.length / valid.length : null,
        medianTotal: median(passed.map((r) => r.tokens.total_tokens)),
        medianUncached: median(passed.map((r) => r.tokens.uncached_tokens ?? r.tokens.total_tokens)),
        medianWall: median(passed.map(wall).filter((x) => x != null)),
        medianCost: median(passed.map((r) => r.cost?.ai).filter((x) => typeof x === 'number')),
      };
    };
    const a = Object.fromEntries(ARMS.map((k) => [k, arm(g.arms[k])]));
    const b = a.baseline, o = a.opensilk;
    const valid = b.passed >= MIN_RUNS && o.passed >= MIN_RUNS;
    const reduction = valid && b.medianTotal ? 1 - o.medianTotal / b.medianTotal : null;
    return { task: g.task, model: g.model, cache: g.cache, tier: g.tier, baseline: b, opensilk: o, cohorts: a, valid, reduction };
  });
}

export function loadResults(dir = join(ROOT, 'results')) {
  const out = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.json') && f !== 'schema.json' && f !== 'scoreboard-actuals.json') {
        const r = JSON.parse(readFileSync(p, 'utf8'));
        const errs = validate(r);
        if (errs.length) throw new Error(`${p}: ${errs.join('; ')}`);
        out.push(r);
      }
    }
  };
  if (existsSync(dir)) walk(dir);
  return out;
}

export function renderTable(rows) {
  if (!rows.length) return '_No runs recorded yet. Until there are at least 5 passing runs per arm for a task, every "90%" in OpenSilk material is a target, not a result._';
  const k = (x) => (x == null ? '—' : `${(x / 1000).toFixed(0)}k`);
  return [
    '| Task | Model | Baseline runs (passed) | OpenSilk runs (passed) | Median tokens baseline | Median tokens OpenSilk | Reduction |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map((r) => `| ${r.task} | ${r.model} | ${r.baseline.runs} (${r.baseline.passed}) | ${r.opensilk.runs} (${r.opensilk.passed}) | ${k(r.baseline.medianTotal)} | ${k(r.opensilk.medianTotal)} | ${r.valid ? `${(r.reduction * 100).toFixed(0)}%` : `insufficient (need ${MIN_RUNS} passing runs per arm)`} |`),
  ].join('\n');
}

/**
 * SilkBench → bizcity_adoption_scoreboard@1 actuals. One row per metric per (task, model, cache mode).
 * PE01 token reduction (C vs A) · PE04 time-to-accepted reduction · PE03 cost reduction (when cost recorded) · PE05 accepted rate of cohort C.
 * Status: `unknown` unless both cohorts reach CHECKPOINT_RUNS accepted runs AND a catalog is given; then pass / miss against the D30 target.
 */
export function scoreboardActuals(rows, { catalog = null, measuredAt = new Date().toISOString().slice(0, 10), evidenceRef = 'https://github.com/hoanganh8389/opensilk-benchmarks/blob/main/BENCHMARKS.md' } = {}) {
  const byId = new Map((catalog?.metrics ?? []).map((m) => [m.id, m]));
  const judge = (id, value, n) => {
    const m = byId.get(id);
    if (!m || value == null || n < CHECKPOINT_RUNS) return 'unknown';
    const t = m.targets.D30;
    const ok = m.comparison === '<=' ? value <= t : m.comparison === '>=' ? value >= t : value === t;
    return ok ? 'pass' : 'miss';
  };
  const pct = (x) => Math.round(x * 1000) / 10;
  const out = [];
  for (const r of rows) {
    const A = r.cohorts.baseline, C = r.cohorts.opensilk;
    const n = Math.min(A.passed, C.passed);
    const scope = `SilkBench ${r.task}${r.tier ? ` (${r.tier})` : ''} · ${r.model} · ${r.cache}`;
    const base = { checkpoint: 'D30', scope, measured_at: measuredAt, unit: 'percent', evidence_ref: evidenceRef, owner_role: 'Benchmark' };
    const add = (metric_id, value, sample) => {
      const status = judge(metric_id, value, sample);
      out.push({ metric_id, ...base, sample_count: sample, value, status,
        ...(status === 'unknown' ? { next_action: `reach ${CHECKPOINT_RUNS} accepted runs per cohort (now ${sample})` } : {}),
        note: `cohort C (opensilk) vs A (baseline); accepted runs A=${A.passed}, C=${C.passed}; failures/timeouts stay in the denominator of accepted rate.` });
    };
    if (A.medianTotal && C.medianTotal) add('PE01', pct(1 - C.medianTotal / A.medianTotal), n);
    if (A.medianWall && C.medianWall) add('PE04', pct(1 - C.medianWall / A.medianWall), n);
    if (A.medianCost && C.medianCost) add('PE03', pct(1 - C.medianCost / A.medianCost), n);
    const valid = C.runs - C.invalid;
    if (valid > 0) out.push({ metric_id: 'PE05', ...base, sample_count: valid, value: pct(C.acceptedRate), numerator: C.passed, denominator: valid,
      status: judge('PE05', pct(C.acceptedRate), valid), note: 'cohort C accepted / (accepted + failed + timeout); invalid runs excluded with their reason.' });
  }
  return out;
}

const START = '<!-- results:start -->', END = '<!-- results:end -->';
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2);
  const val = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const rows = summarize(loadResults());
  if (argv.includes('--scoreboard')) {
    const outPath = val('--scoreboard'); if (!outPath) { console.error('--scoreboard <out.json>'); process.exit(2); }
    const catPath = val('--catalog');
    const catalog = catPath ? JSON.parse(readFileSync(catPath, 'utf8')) : null;
    const actuals = scoreboardActuals(rows, { catalog });
    writeFileSync(outPath, `${JSON.stringify({ schema: 'bizcity_adoption_scoreboard@1/actuals', metric_schema_version: catalog?.metric_schema_version ?? '0.1.0', source: 'opensilk-benchmarks (SilkBench)', actuals }, null, 2)}\n`);
    console.log(`wrote ${outPath} (${actuals.length} rows${catalog ? '' : '; no --catalog ⇒ every status unknown'})`);
    process.exit(0);
  }
  const p = join(ROOT, 'BENCHMARKS.md');
  const cur = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const s = cur.indexOf(START), e = cur.indexOf(END);
  if (s < 0 || e < s) { console.error('BENCHMARKS.md has no results markers'); process.exit(2); }
  const next = cur.slice(0, s + START.length) + '\n' + renderTable(rows) + '\n' + cur.slice(e);
  if (next === cur) { console.log('BENCHMARKS.md up to date'); process.exit(0); }
  if (argv.includes('--check')) { console.log('BENCHMARKS.md is stale: run npm run report'); process.exit(1); }
  writeFileSync(p, next);
  console.log('wrote BENCHMARKS.md');
}

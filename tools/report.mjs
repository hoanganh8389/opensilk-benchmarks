#!/usr/bin/env node
// Aggregate results/**/*.json into the results table of BENCHMARKS.md.
//   node tools/report.mjs            # rewrite the generated section
//   node tools/report.mjs --check    # exit 1 if BENCHMARKS.md is stale
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const MIN_RUNS = 5;
const ARMS = ['baseline', 'opensilk'];

export function validate(r) {
  const errs = [];
  for (const k of ['task', 'arm', 'run', 'date', 'model', 'agent', 'acceptance', 'tokens']) if (r[k] == null) errs.push(`missing ${k}`);
  if (r.arm && !ARMS.includes(r.arm)) errs.push(`arm must be ${ARMS.join(' | ')}`);
  if (r.tokens && typeof r.tokens.total_tokens !== 'number') errs.push('tokens.total_tokens must come from tools/tokens.mjs');
  if (r.acceptance && typeof r.acceptance.passed !== 'boolean') errs.push('acceptance.passed must be boolean');
  return errs;
}

export const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function summarize(results) {
  const groups = new Map();
  for (const r of results) {
    const key = `${r.task}|${r.model}`;
    if (!groups.has(key)) groups.set(key, { task: r.task, model: r.model, baseline: [], opensilk: [] });
    groups.get(key)[r.arm].push(r);
  }
  return [...groups.values()].map((g) => {
    const arm = (runs) => {
      const passed = runs.filter((r) => r.acceptance.passed);
      return {
        runs: runs.length,
        passed: passed.length,
        medianTotal: median(passed.map((r) => r.tokens.total_tokens)),
        medianUncached: median(passed.map((r) => r.tokens.uncached_tokens ?? r.tokens.total_tokens)),
        medianWall: median(passed.map((r) => r.tokens.wallSeconds ?? r.wallSeconds).filter((x) => x != null)),
      };
    };
    const b = arm(g.baseline), o = arm(g.opensilk);
    const valid = b.passed >= MIN_RUNS && o.passed >= MIN_RUNS;
    const reduction = valid && b.medianTotal ? 1 - o.medianTotal / b.medianTotal : null;
    return { task: g.task, model: g.model, baseline: b, opensilk: o, valid, reduction };
  });
}

export function loadResults(dir = join(ROOT, 'results')) {
  const out = [];
  const walk = (d) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.endsWith('.json') && f !== 'schema.json') {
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

const START = '<!-- results:start -->', END = '<!-- results:end -->';
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const p = join(ROOT, 'BENCHMARKS.md');
  const cur = readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
  const s = cur.indexOf(START), e = cur.indexOf(END);
  if (s < 0 || e < s) { console.error('BENCHMARKS.md has no results markers'); process.exit(2); }
  const next = cur.slice(0, s + START.length) + '\n' + renderTable(summarize(loadResults())) + '\n' + cur.slice(e);
  if (next === cur) { console.log('BENCHMARKS.md up to date'); process.exit(0); }
  if (process.argv.includes('--check')) { console.log('BENCHMARKS.md is stale: run npm run report'); process.exit(1); }
  writeFileSync(p, next);
  console.log('wrote BENCHMARKS.md');
}

#!/usr/bin/env node
// Library Impact (LI-0 … LI-5): an extra dimension on cohort B (`opensilk-core`). The SilkBench cohorts do not change.
//   node tools/experiment.mjs check                                             # the design file is complete (npm test covers it)
//   node tools/experiment.mjs plan --task <task> --seed <n> [--runs 5] [--treatments LI-0,LI-1,LI-2] [--json]  # randomised order, one slot per treatment and block
//   node tools/experiment.mjs layers --library-dir <bizcity-platform/library> --release <core version>   # which treatments have content today
//   node tools/experiment.mjs catalogue --treatment <LI-n> --library-dir <dir> --release <core version> --out <file>   # the only library file the agent container gets
//   node tools/experiment.mjs report [--json]                                   # what results/ says, per treatment
// Nothing here starts an agent or spends tokens.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CHECKPOINT_RUNS, MIN_RUNS, loadResults, median, outcomeOf } from './report.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const DESIGN = JSON.parse(readFileSync(join(ROOT, 'experiments', 'library-impact.json'), 'utf8'));
const plain = (v) => (v && typeof v === 'object' && 'value' in v ? v.value : v);
const known = (v) => v !== undefined && v !== null && v !== '' && v !== 'UNKNOWN';

export function checkDesign(d = DESIGN) {
  const e = [];
  const ids = d.treatments.map((t) => t.id);
  if (ids.join() !== ['LI-0', 'LI-1', 'LI-2', 'LI-3', 'LI-4', 'LI-5'].join()) e.push('treatments must be LI-0 … LI-5 in order');
  if (d.treatments[0].fields.length) e.push('LI-0 is the control: no catalogue fields');
  const fields = d.treatments.flatMap((t) => t.fields);
  if (new Set(fields).size !== fields.length) e.push('a field belongs to one treatment only (treatments are cumulative)');
  if (d.arm !== 'opensilk-core') e.push('the experiment varies knowledge on cohort B only');
  if (d.runs_per_treatment.exploratory < MIN_RUNS || d.runs_per_treatment.checkpoint < CHECKPOINT_RUNS) e.push(`needs ≥ ${MIN_RUNS} exploratory and ≥ ${CHECKPOINT_RUNS} checkpoint runs`);
  for (const t of d.workloads) if (!existsSync(join(ROOT, 'tasks', t, 'acceptance.mjs'))) e.push(`unknown workload ${t}`);
  if (d.locked && !(d.spend?.per_run_usd > 0 && d.spend.total_usd >= d.spend.per_run_usd && d.spend.treatments?.length && d.spend.model)) e.push('a locked design carries the approved spend: model, treatments, per_run_usd, total_usd');
  if (!d.locked && !d.blocked_by.length) e.push('an unlocked design says what it waits for');
  return e;
}

/** mulberry32: the same seed gives the same plan on every machine. */
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Randomised blocks: every block runs each treatment once, so a drift over time hits all treatments alike. */
export function makePlan({ task, seed, runs = DESIGN.runs_per_treatment.exploratory, treatments = DESIGN.treatments.map((t) => t.id) }) {
  const rand = rng(seed); const slots = [];
  for (let block = 1; block <= runs; block++) {
    const order = [...treatments];
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (const treatment of order) slots.push({ slot: slots.length + 1, block, treatment, run: block });
  }
  return { experiment: DESIGN.id, version: DESIGN.version, task, seed, runs, slots };
}

/** Claims an agent may see: what is claimed and whether it is proven. Never the test names, files or expected values. */
const publicClaims = (cap) => cap.claims.map((c) => ({ capability: cap.id, claim: c.en, state: c.state, ...(c.reason ? { reason: c.reason } : {}) }));

/**
 * The catalogue of a treatment, from the signed library of bizcity-platform (agent view + capability matrix).
 * Throws when a layer of the treatment has no content: an empty layer would be measured as "this knowledge does not help".
 */
export function buildCatalogue(treatment, { agentView, matrix }) {
  const upto = DESIGN.treatments.findIndex((t) => t.id === treatment);
  if (upto < 0) throw new Error(`unknown treatment ${treatment}`);
  if (upto === 0) return null;
  const layers = DESIGN.treatments.slice(1, upto + 1);
  const byAsset = new Map();
  for (const cap of matrix?.capabilities ?? []) for (const id of cap.assets) byAsset.set(id, [...(byAsset.get(id) ?? []), ...publicClaims(cap)]);
  const rows = agentView.assets.map((a) => {
    const row = {};
    for (const f of layers.flatMap((l) => l.fields)) { const v = f === 'claims' ? byAsset.get(a.id) : plain(a[f]); if (known(v)) row[f] = v; }
    return row;
  });
  const empty = layers.filter((l) => !rows.some((r) => l.fields.some((f) => f in r))).map((l) => l.adds);
  if (empty.length) throw new Error(`${treatment} has no content for: ${empty.join(', ')} (library ${agentView.library} ${agentView.release})`);
  const text = rows.map((r) => JSON.stringify(r)).join('\n') + '\n';
  return { treatment, release: agentView.release, rows: rows.length, text, digest: `sha256:${createHash('sha256').update(text).digest('hex')}` };
}

/** A catalogue file: one header line, then exactly the text the agent gets. Built outside the container, so a run never sees the layers of another treatment. */
export const catalogueFile = (c) => `${JSON.stringify({ schema: 'silkbench_catalogue@1', treatment: c.treatment, release: c.release, rows: c.rows, digest: c.digest })}\n${c.text}`;
export function readCatalogue(treatment, file) {
  const cut = file.indexOf('\n'); const head = JSON.parse(file.slice(0, cut)); const text = file.slice(cut + 1);
  const digest = `sha256:${createHash('sha256').update(text).digest('hex')}`;
  if (head.schema !== 'silkbench_catalogue@1' || head.treatment !== treatment) throw new Error(`this catalogue is for ${head.treatment}, not ${treatment}`);
  if (head.digest !== digest) throw new Error('catalogue digest differs from its header');
  return { treatment, release: head.release, rows: head.rows, text, digest };
}

export function loadLibrary(dir, release) {
  const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
  const m = join(dir, '_impact', 'open-silk', `${release}.json`);
  return { agentView: read(join(dir, '_agent', 'open-silk', `${release}.json`)), matrix: existsSync(m) ? read(m) : null };
}

/** Why a treatment may not run, or null. An agent starts only on a locked design; a dry run and the fake agent spend nothing. */
export function refusal({ arm, task, treatment, spends, maxUsd = null, model = null, run = 1 }, d = DESIGN) {
  if (arm !== d.arm || !d.workloads.includes(task)) return `--treatment needs --arm ${d.arm} and one of: ${d.workloads.join(', ')}`;
  if (!d.treatments.some((t) => t.id === treatment)) return `--treatment ${d.treatments.map((t) => t.id).join(' | ')}`;
  if (spends && !d.locked) return `experiment ${d.id} is not locked: ${d.blocked_by.join('; ')}`;
  if (spends && !(maxUsd > 0 && maxUsd <= (d.spend?.per_run_usd ?? 0))) return `--max-usd is required and may not exceed the approved ${d.spend?.per_run_usd ?? 0} USD per run`;
  if (spends && !d.spend.treatments.includes(treatment)) return `${treatment} is not in the approved order (${d.spend.treatments.join(', ')})`;
  if (spends && (task !== d.spend.task || !(run * d.spend.treatments.length <= d.spend.runs))) return `approved order: ${d.spend.runs} runs of ${d.spend.task} in all; run ${run} of ${task} needs a new order`;
  if (spends && model !== d.spend.model) return `approved model is ${d.spend.model}`;
  return null;
}

/** Same wording for every treatment that has a catalogue; the control gets none. */
export const CATALOGUE_LINE = 'A catalogue of the public functions of the core is in ../library/catalogue.jsonl, one JSON object per line.';

/** Per task, model and cache mode: each treatment, and its change against the control and against the previous treatment. */
export function summarizeExperiment(results, d = DESIGN) {
  const groups = new Map();
  for (const r of results.filter((x) => x.experiment?.id === d.id)) {
    const key = [r.task, r.model, r.cache_mode ?? 'unspecified', r.environment_profile ?? 'unspecified', r.core_version ?? 'unspecified'].join('|');
    groups.set(key, [...(groups.get(key) ?? []), r]);
  }
  return [...groups.entries()].map(([key, runs]) => {
    const [task, model, cache, profile, core] = key.split('|');
    const rows = d.treatments.map((t) => {
      const all = runs.filter((r) => r.experiment.treatment === t.id);
      const valid = all.filter((r) => outcomeOf(r) !== 'invalid');
      const ok = valid.filter((r) => outcomeOf(r) === 'accepted');
      const spent = valid.map((r) => r.cost?.ai).filter((x) => typeof x === 'number');
      return {
        treatment: t.id, runs: all.length, invalid: all.length - valid.length, accepted: ok.length, acceptedRate: valid.length ? ok.length / valid.length : null,
        medianTokens: median(ok.map((r) => r.tokens.total_tokens)),
        // failed and timed-out runs cost money too; no accepted run ⇒ undefined, not zero
        costPerAccepted: ok.length && spent.length === valid.length ? spent.reduce((a, b) => a + b, 0) / ok.length : null,
      };
    });
    const change = (a, b) => (a && b && a.accepted >= MIN_RUNS && b.accepted >= MIN_RUNS && a.medianTokens > 0 ? 1 - b.medianTokens / a.medianTokens : null);
    rows.forEach((r, i) => {
      r.vsControl = i ? change(rows[0], r) : null; r.vsPrevious = i ? change(rows[i - 1], r) : null;
      r.status = r.accepted >= CHECKPOINT_RUNS ? 'checkpoint' : r.accepted >= MIN_RUNS ? 'preliminary' : 'unknown';
    });
    return { task, model, cache, profile, core, rows };
  });
}

function main(argv) {
  const val = (k, dflt) => { const i = argv.indexOf(`--${k}`); return i < 0 ? dflt : argv[i + 1]; };
  const json = argv.includes('--json');
  if (argv[0] === 'check') {
    const e = checkDesign();
    for (const x of e) console.error(`✗ ${x}`);
    console.log(`${DESIGN.id} v${DESIGN.version}: ${e.length ? 'NOT VALID' : 'valid'}, ${DESIGN.locked ? 'locked' : `design only — waits for: ${DESIGN.blocked_by.join('; ')}`}`);
    return e.length ? 1 : 0;
  }
  if (argv[0] === 'plan') {
    const task = val('task'); const seed = Number(val('seed', NaN));
    if (!DESIGN.workloads.includes(task) || !Number.isInteger(seed)) { console.error(`usage: plan --task ${DESIGN.workloads.join('|')} --seed <integer> [--runs n] [--treatments …]`); return 2; }
    const p = makePlan({ task, seed, runs: Number(val('runs', DESIGN.runs_per_treatment.exploratory)), ...(val('treatments') ? { treatments: val('treatments').split(',') } : {}) });
    console.log(json ? JSON.stringify(p, null, 2) : p.slots.map((s) => `${String(s.slot).padStart(3)}  block ${s.block}  ${s.treatment} #${s.run}`).join('\n'));
    return 0;
  }
  if (argv[0] === 'layers') {
    const dir = val('library-dir'); const release = val('release');
    if (!dir || !release) { console.error('usage: layers --library-dir <dir> --release <core version>'); return 2; }
    const lib = loadLibrary(dir, release);
    for (const t of DESIGN.treatments) {
      try { const c = buildCatalogue(t.id, lib); console.log(`${t.id}  ready    ${c ? `${c.rows} functions, ${c.digest}` : 'no catalogue (control)'}`); } catch (x) { console.log(`${t.id}  BLOCKED  ${x.message}`); }
    }
    return 0;
  }
  if (argv[0] === 'catalogue') {
    const t = val('treatment'); const out = val('out');
    if (!t || !out || !val('library-dir') || !val('release')) { console.error('usage: catalogue --treatment <LI-n> --library-dir <dir> --release <core version> --out <file>'); return 2; }
    const c = buildCatalogue(t, loadLibrary(val('library-dir'), val('release')));
    if (!c) { console.error(`${t} has no catalogue (control)`); return 2; }
    writeFileSync(out, catalogueFile(c)); console.log(`${t} ${c.release}: ${c.rows} functions, ${c.digest}`); return 0;
  }
  if (argv[0] === 'report') {
    const g = summarizeExperiment(loadResults());
    if (json) console.log(JSON.stringify(g, null, 2));
    else if (!g.length) console.log(`No ${DESIGN.id} run recorded. Every effect of the library is unknown.`);
    else for (const x of g) { console.log(`${x.task} · ${x.model} · ${x.cache} · ${x.profile} · core ${x.core}`); console.table(x.rows); }
    return 0;
  }
  console.error('commands: check | plan | layers | catalogue | report'); return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = main(process.argv.slice(2));

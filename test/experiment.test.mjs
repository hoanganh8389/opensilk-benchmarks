// Library Impact experiment: design, randomised plan, catalogue per treatment, receipts kept out of the cohorts, report. No agent, no tokens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { CATALOGUE_LINE, DESIGN, buildCatalogue, catalogueFile, readCatalogue, checkDesign, makePlan, refusal, summarizeExperiment } from '../tools/experiment.mjs';
import { scoreboardActuals, summarize, validate } from '../tools/report.mjs';
import { agentSummary, classify } from '../tools/run.mjs';

const lib = {
  agentView: {
    library: 'open-silk', release: '1.0.0',
    assets: [
      { id: 'p#a', kind: 'function', import: 'import { a }', signature: { value: 'a(): void' }, summary: { value: 'Does a.' }, role: { value: 'SVC' }, layer: { value: 'P' } },
      { id: 'p#b', kind: 'function', import: 'import { b }', signature: { value: 'b(): void' }, summary: { value: 'UNKNOWN', source: 'unknown' }, role: { value: 'UNKNOWN' }, layer: { value: 'P' } },
    ],
  },
  matrix: { capabilities: [{ id: 'cap', assets: ['p#a'], claims: [{ en: 'Refuses other tenants.', state: 'PASS', tests: [{ file: 'secret.test.mjs', name: 'expects 42' }] }, { en: 'Survives a restore.', state: 'UNKNOWN', reason: 'no_test', tests: [] }] }] },
};
const run = (treatment, i, tokens, over = {}) => ({
  task: 'pos-to-ledger', arm: 'opensilk-core', run: i, date: '2026-12-12', model: 'm', agent: { name: 'x' }, cache_mode: 'cold',
  experiment: { id: 'library-impact', version: 1, treatment, ...(treatment === 'LI-0' ? {} : { catalogue_digest: `sha256:${'0'.repeat(64)}` }) },
  acceptance: { passed: true }, tokens: { total_tokens: tokens }, cost: { ai: 1, pricing_date: '2026-12-12' }, ...over,
});

test('the design is complete; locked means an approved spend, unlocked means a stated blocker', () => {
  assert.deepEqual(checkDesign(), []);
  assert.equal(DESIGN.locked, false, 'order 1 is used up: the next run needs a new order');
  assert.match(checkDesign({ ...DESIGN, locked: true, spend: undefined }).join(), /approved spend/);
  assert.ok(checkDesign({ ...DESIGN, arm: 'baseline' }).length, 'another cohort is refused');
  assert.ok(checkDesign({ ...DESIGN, runs_per_treatment: { exploratory: 3, checkpoint: 10 } }).length, 'too few runs is refused');
  assert.match(checkDesign({ ...DESIGN, locked: false, blocked_by: [] }).join(), /what it waits for/);
});

test('plan: every block has each treatment once, the same seed gives the same order, another seed does not', () => {
  const p = makePlan({ task: 'pos-to-ledger', seed: 7 });
  assert.equal(p.slots.length, 30);
  for (let b = 1; b <= 5; b++) assert.deepEqual(p.slots.filter((s) => s.block === b).map((s) => s.treatment).sort(), DESIGN.treatments.map((t) => t.id));
  assert.deepEqual(makePlan({ task: 'pos-to-ledger', seed: 7 }), p);
  assert.notDeepEqual(makePlan({ task: 'pos-to-ledger', seed: 8 }).slots, p.slots);
});

test('catalogue: each treatment adds its own layer only; unknown values are left out; the control has none', () => {
  assert.equal(buildCatalogue('LI-0', lib), null);
  const one = buildCatalogue('LI-1', lib).text.trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(Object.keys(one[0]), ['id', 'kind', 'import', 'signature']);
  const two = buildCatalogue('LI-2', lib).text.trim().split('\n').map((l) => JSON.parse(l));
  assert.equal(two[0].summary, 'Does a.');
  assert.equal('summary' in two[1], false);
  assert.notEqual(buildCatalogue('LI-1', lib).digest, buildCatalogue('LI-2', lib).digest);
});

test('catalogue: a layer without content blocks the treatment instead of measuring nothing', () => {
  assert.throws(() => buildCatalogue('LI-3', lib), /no content for: usage/);
  assert.throws(() => buildCatalogue('LI-5', lib), /usage, examples/);
});

test('catalogue: verification knowledge never carries test names or expected values', () => {
  const full = structuredClone(lib);
  Object.assign(full.agentView.assets[0], { use_when: 'x', examples: ['a()'] });
  const c = buildCatalogue('LI-5', full);
  assert.match(c.text, /Refuses other tenants/);
  assert.match(c.text, /no_test/);
  assert.doesNotMatch(c.text, /secret\.test|expects 42/);
});

test('receipts: an experiment run needs cohort B, a known treatment and the digest of its catalogue', () => {
  assert.deepEqual(validate(run('LI-0', 1, 10)), []);
  assert.deepEqual(validate(run('LI-1', 1, 10)), []);
  assert.ok(validate(run('LI-9', 1, 10)).length);
  assert.ok(validate(run('LI-1', 1, 10, { arm: 'opensilk' })).length);
  assert.ok(validate(run('LI-1', 1, 10, { experiment: { id: 'library-impact', version: 1, treatment: 'LI-1' } })).length, 'digest missing');
});

test('experiment runs never enter the cohorts or the scoreboard', () => {
  const rows = summarize([run('LI-1', 1, 10)]);
  assert.deepEqual(rows, []);
  assert.deepEqual(scoreboardActuals(rows), []);
});

test('report: no change is stated below five accepted runs; failures stay in the rate and in the cost', () => {
  const five = (t, tokens) => [1, 2, 3, 4, 5].map((i) => run(t, i, tokens));
  const failed = run('LI-1', 6, 1, { acceptance: { passed: false }, outcome: 'timeout' });
  const by = (rs) => Object.fromEntries(summarizeExperiment(rs)[0].rows.map((r) => [r.treatment, r]));
  const few = by([...five('LI-0', 1000).slice(1), ...five('LI-1', 600)]);
  assert.equal(few['LI-1'].vsControl, null);
  assert.equal(few['LI-0'].status, 'unknown');
  const g = by([...five('LI-0', 1000), ...five('LI-1', 600), failed]);
  assert.ok(Math.abs(g['LI-1'].vsControl - 0.4) < 1e-9);
  assert.equal(g['LI-1'].status, 'preliminary');
  assert.equal(g['LI-1'].acceptedRate, 5 / 6);
  assert.equal(g['LI-1'].costPerAccepted, 6 / 5);
  assert.equal(g['LI-5'].status, 'unknown');
  assert.equal(g['LI-5'].costPerAccepted, null);
});

test('an agent may start only on a locked design; dry runs are always allowed', () => {
  const ask = { arm: 'opensilk-core', task: 'pos-to-ledger', treatment: 'LI-2' };
  assert.match(refusal({ ...ask, spends: true }, { ...DESIGN, locked: false, blocked_by: ['x'] }), /not locked/);
  assert.equal(refusal({ ...ask, spends: false }), null);
  const open = { ...DESIGN, locked: true, spend: { model: 'm', treatments: ['LI-0', ask.treatment], per_run_usd: 5, total_usd: 15, task: ask.task, runs: 2 } };
  const go = { ...ask, spends: true, maxUsd: 5, model: 'm' };
  assert.equal(refusal(go, open), null);
  assert.match(refusal({ ...go, maxUsd: null }, open), /max-usd is required/);
  assert.match(refusal({ ...go, maxUsd: 5.01 }, open), /may not exceed/);
  assert.match(refusal({ ...go, model: 'other' }, open), /approved model/);
  assert.match(refusal({ ...go, run: 2 }, open), /needs a new order/);
  assert.match(refusal({ ...go, task: 'inventory-lot-expiry' }, open), /needs a new order/);
  assert.match(refusal({ ...go, treatment: 'LI-5' }, open), /not in the approved order/);
  assert.match(refusal(go, { ...DESIGN, locked: true, spend: undefined }), /approved 0 USD/);
  assert.match(refusal({ ...ask, arm: 'opensilk', spends: false }), /opensilk-core/);
  assert.match(refusal({ ...ask, treatment: 'LI-9', spends: false }), /LI-0/);
});

test('the catalogue line names no function and no answer', () => assert.doesNotMatch(CATALOGUE_LINE, /@bizcity|import /));

test('a catalogue file carries its own treatment and digest; a changed or wrong file is refused', () => {
  const c = { treatment: 'LI-1', release: '1.0.0', rows: 1, text: '{"id":"a"}\n', digest: `sha256:${createHash('sha256').update('{"id":"a"}\n').digest('hex')}` };
  const f = catalogueFile(c);
  assert.deepEqual(readCatalogue('LI-1', f), c);
  assert.throws(() => readCatalogue('LI-2', f), /for LI-1/);
  assert.throws(() => readCatalogue('LI-1', f.replace('"a"}', '"b"}')), /digest/);
});

test('agent summary: cost and spending limit are read from the CLI result; nothing readable is unknown, not 0', () => {
  assert.deepEqual(agentSummary('{"type":"result","subtype":"success","total_cost_usd":1.25}'), { costUsd: 1.25, overBudget: false });
  assert.deepEqual(agentSummary('[{"type":"system"},{"type":"result","subtype":"error_max_budget_usd","total_cost_usd":5.1}]'), { costUsd: 5.1, overBudget: true });
  assert.deepEqual(agentSummary(''), { costUsd: null, overBudget: false });
});

test('a run stopped at the spending limit is a failed run, even when the app passes', () => {
  assert.deepEqual(classify({ agentTimedOut: false, agentExit: 1, overBudget: true, appStarted: true, acceptance: { failed: [] }, acceptanceExit: 0 }), { outcome: 'failed', note: 'stopped at the spending limit' });
});

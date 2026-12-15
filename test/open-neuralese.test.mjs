// [2026-12-15 05:48 PM Johnny Chu - Chu Hoàng Anh] ON-POS — the Open Neuralese experiment design is complete and honest: cumulative
// treatments ON-0 … ON-3, the key comparison is existing Silk retrieval (ON-2) against Neuralese retrieval (ON-3), all nine owner metrics
// say how they are counted and whether the harness can count them, and an unlocked design says what it waits for. No agent, no tokens.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { MIN_RUNS, CHECKPOINT_RUNS } from '../tools/report.mjs';

const d = JSON.parse(readFileSync(new URL('../experiments/open-neuralese.json', import.meta.url), 'utf8'));
const METRICS = ['Discovery accuracy', 'Relevant asset retrieval', 'Context token consumption', 'Total agent token consumption', 'Time to verified completion', 'Business rule preservation', 'Acceptance test pass rate', 'Reuse rate', 'Cost per verified task'];

test('treatments ON-0 … ON-3 in order; the key comparison is ON-2 (Silk retrieval) against ON-3 (Neuralese)', () => {
  assert.equal(d.schema, 'silkbench_experiment@1');
  assert.deepEqual(d.treatments.map((t) => t.id), ['ON-0', 'ON-1', 'ON-2', 'ON-3']);
  assert.deepEqual(d.treatments[0].access, [], 'ON-0 is the control');
  assert.deepEqual(d.key_comparison, ['ON-2', 'ON-3']);
  assert.equal(d.arm, 'opensilk-core');
  for (const w of d.workloads) assert.ok(existsSync(new URL(`../tasks/${w}/acceptance.mjs`, import.meta.url)), w);
});

test('all nine owner metrics, each with how it is counted and an honest tooling state', () => {
  assert.deepEqual(d.measures.map((m) => m.owner_metric), METRICS);
  for (const m of d.measures) {
    assert.ok(m.counted_by.length > 20, m.id);
    assert.ok(['exists', 'partial', 'missing'].includes(m.tooling), m.id);
  }
  assert.ok(d.measures.some((m) => m.tooling === 'missing'), 'the harness cannot count everything yet');
});

test('runs and status: enough runs per treatment; unlocked means a stated blocker and an UNKNOWN claim', () => {
  assert.ok(d.runs_per_treatment.exploratory >= MIN_RUNS && d.runs_per_treatment.checkpoint >= CHECKPOINT_RUNS);
  assert.equal(d.locked, false);
  assert.ok(d.blocked_by.length >= 1);
  assert.match(d.claims, /UNKNOWN/);
  assert.match(d.decision_rule, /published either way/);
});

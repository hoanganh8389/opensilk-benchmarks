import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { countSessions } from '../tools/tokens.mjs';
import { summarize, validate, median, renderTable } from '../tools/report.mjs';

const line = (o) => JSON.stringify(o);
const asst = (id, usage, extra = {}) => line({ type: 'assistant', timestamp: extra.ts ?? '2026-11-29T00:00:00Z', isSidechain: !!extra.side, message: { id, model: 'm1', usage, content: extra.content ?? [] } });

test('tokens: de-duplicates by message id and includes subagents', () => {
  const dir = mkdtempSync(join(tmpdir(), 'osb-'));
  const u = { input_tokens: 10, output_tokens: 5, cache_creation_input_tokens: 100, cache_read_input_tokens: 1000 };
  writeFileSync(join(dir, 's1.jsonl'), [
    line({ type: 'user', timestamp: '2026-11-29T00:00:00Z' }),
    asst('a', u, { content: [{ type: 'text' }] }),
    asst('a', u, { content: [{ type: 'tool_use' }] }),
    asst('b', u, { ts: '2026-11-29T00:01:40Z' }),
    'not json',
  ].join('\n'));
  mkdirSync(join(dir, 's1', 'subagents'), { recursive: true });
  writeFileSync(join(dir, 's1', 'subagents', 'agent-x.jsonl'), asst('c', u, { side: true }));
  const r = countSessions([join(dir, 's1.jsonl')]);
  assert.equal(r.files, 2);
  assert.equal(r.responses, 3);
  assert.equal(r.subagentResponses, 1);
  assert.equal(r.toolCalls, 1);
  assert.equal(r.input_tokens, 30);
  assert.equal(r.total_tokens, 3 * 1115);
  assert.equal(r.uncached_tokens, 3 * 115);
  assert.equal(r.wallSeconds, 100);
  assert.equal(r.badLines, 1);
});

test('report: needs 5 passing runs per arm before a reduction is stated', () => {
  const run = (arm, i, total, passed = true) => ({ task: 't', arm, run: i, date: '2026-11-29', model: 'm', agent: { name: 'claude-code' }, acceptance: { passed }, tokens: { total_tokens: total } });
  const four = [...[1, 2, 3, 4].map((i) => run('baseline', i, 1000)), ...[1, 2, 3, 4].map((i) => run('opensilk', i, 300))];
  assert.equal(summarize(four)[0].valid, false);
  const five = [...four, run('baseline', 5, 1000), run('opensilk', 5, 300), run('opensilk', 6, 10, false)];
  const s = summarize(five)[0];
  assert.equal(s.valid, true);
  assert.equal(s.opensilk.runs, 6);
  assert.equal(s.opensilk.passed, 5);
  assert.ok(Math.abs(s.reduction - 0.7) < 1e-9);
  assert.match(renderTable([s]), /70%/);
  assert.match(renderTable([]), /target, not a result/);
});

test('crm-contacts acceptance passes against a reference implementation', async () => {
  const { startReference } = await import('./fixtures/crm-reference.mjs');
  const { execFile } = await import('node:child_process');
  const server = await startReference();
  const base = `http://127.0.0.1:${server.address().port}`;
  const out = await new Promise((r) => execFile(process.execPath, ['tasks/crm-contacts/acceptance.mjs', '--base', base, '--json'], (err, stdout) => r({ code: err?.code ?? 0, stdout })));
  server.close();
  const res = JSON.parse(out.stdout);
  assert.deepEqual(res.failed, []);
  assert.equal(out.code, 0);
  assert.equal(res.checks, 10);
});

test('validate and median', () => {
  assert.ok(validate({ arm: 'x' }).length > 1);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { countSessions } from '../tools/tokens.mjs';
import { summarize, validate, median, renderTable, scoreboardActuals, COHORTS } from '../tools/report.mjs';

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

test('pos-simple (B01) acceptance passes against a reference implementation, and catches a broken one', async () => {
  const { startPosReference } = await import('./fixtures/pos-simple-reference.mjs');
  const { execFile } = await import('node:child_process');
  const { createServer } = await import('node:http');
  const run = async (server) => {
    const base = `http://127.0.0.1:${server.address().port}`;
    const out = await new Promise((r) => execFile(process.execPath, ['tasks/pos-simple/acceptance.mjs', '--base', base, '--json'], (err, stdout) => r({ code: err?.code ?? 0, stdout })));
    server.close();
    return { ...JSON.parse(out.stdout), code: out.code };
  };
  const good = await run(await startPosReference());
  assert.deepEqual(good.failed, []);
  assert.equal(good.code, 0);
  assert.equal(good.checks, 14);
  // a broken implementation that lets a cashier cancel (role rewritten on /cancel) must fail the permission check
  const ref = await startPosReference();
  const proxy = createServer(async (req, res) => {
    const headers = { ...req.headers };
    if (req.url.endsWith('/cancel')) headers['x-role'] = 'manager';
    let b = '';
    for await (const c of req) b += c;
    const r = await fetch(`http://127.0.0.1:${ref.address().port}${req.url}`, { method: req.method, headers, body: b || undefined });
    res.writeHead(r.status, { 'content-type': 'application/json' });
    res.end(await r.text());
  });
  await new Promise((ok) => proxy.listen(0, '127.0.0.1', ok));
  const bad = await run(proxy);
  ref.close();
  assert.ok(bad.failed.includes('cashier cannot cancel → 403'), JSON.stringify(bad.failed));
  assert.equal(bad.code, 1);
});

/** Run an acceptance script against a server; returns its --json result + exit code. */
async function acceptance(task, server) {
  const { execFile } = await import('node:child_process');
  const base = `http://127.0.0.1:${server.address().port}`;
  const out = await new Promise((r) => execFile(process.execPath, [`tasks/${task}/acceptance.mjs`, '--base', base, '--json'], (err, stdout) => r({ code: err?.code ?? 0, stdout })));
  server.close();
  return { ...JSON.parse(out.stdout), code: out.code };
}

test('inventory-lot-expiry (B02) acceptance passes against a reference implementation', async () => {
  const { startInventoryReference } = await import('./fixtures/inventory-reference.mjs');
  const r = await acceptance('inventory-lot-expiry', await startInventoryReference());
  assert.deepEqual(r.failed, []);
  assert.equal(r.code, 0);
  assert.equal(r.checks, 13);
});

test('pos-to-ledger (B03) acceptance passes against a reference implementation, and catches a hard-coded revenue account', async () => {
  const { startLedgerReference } = await import('./fixtures/ledger-reference.mjs');
  const good = await acceptance('pos-to-ledger', await startLedgerReference());
  assert.deepEqual(good.failed, []);
  assert.equal(good.code, 0);
  assert.equal(good.checks, 14);
  const bad = await acceptance('pos-to-ledger', await startLedgerReference(0, { hardcodeRevenue: true }));
  assert.deepEqual(bad.failed, ['no hard-coded account: after the accountant maps revenue to 5118, the next sale credits 5118, earlier journals unchanged']);
  assert.equal(bad.code, 1);
});

test('stock-transfer-in-transit (B05) acceptance passes against a reference implementation, and catches a ship replay that moves stock twice', async () => {
  const { startTransferReference } = await import('./fixtures/transfer-reference.mjs');
  const good = await acceptance('stock-transfer-in-transit', await startTransferReference());
  assert.deepEqual(good.failed, []);
  assert.equal(good.code, 0);
  assert.equal(good.checks, 12);
  const bad = await acceptance('stock-transfer-in-transit', await startTransferReference(0, { ignoreIdempotency: true }));
  assert.ok(bad.failed.includes('same Idempotency-Key ⇒ same result, ships once'), JSON.stringify(bad.failed));
  assert.equal(bad.code, 1);
});

test('validate and median', () => {
  assert.ok(validate({ arm: 'x' }).length > 1);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
});

// ── SilkBench (METHODOLOGY "SilkBench") ──
const sb = (arm, i, { tokens = 1000, wall = 600, ...o } = {}) => ({ task: 'pos-simple', arm, run: i, date: '2026-12-05', model: 'm', agent: { name: 'claude-code' }, tier: 'T1', cache_mode: 'cold',
  acceptance: { passed: o.outcome ? o.outcome === 'accepted' : true }, tokens: { total_tokens: tokens, wallSeconds: wall }, ...o });

test('SilkBench receipt: outcome / tier / cache / cost are checked when present; old results stay valid', () => {
  assert.deepEqual(validate(sb('baseline', 1)), []);
  assert.deepEqual(validate(sb('opensilk-core', 1)), [], 'cohort B arm');
  assert.deepEqual(validate(sb('discovery', 1)), [], 'cohort D arm');
  assert.match(validate(sb('opensilk', 1, { outcome: 'invalid' })).join(), /invalid_reason/);
  assert.match(validate({ ...sb('opensilk', 1), outcome: 'accepted', acceptance: { passed: false } }).join(), /missing acceptance gate is a fail/);
  assert.match(validate(sb('opensilk', 1, { tier: 'T9' })).join(), /tier/);
  assert.match(validate(sb('opensilk', 1, { cache_mode: 'hot' })).join(), /cache_mode/);
  assert.match(validate(sb('opensilk', 1, { cost: { ai: 1.2 } })).join(), /pricing_date/);
});

test('SilkBench: failures and timeouts stay in the denominator; invalid runs are excluded; cold and warm are separate groups', () => {
  const runs = [
    ...[1, 2, 3, 4, 5, 6].map((i) => sb('baseline', i, { tokens: 1000, wall: 1000 })),
    ...[1, 2, 3, 4].map((i) => sb('opensilk', i, { tokens: 400, wall: 500, outcome: 'accepted' })),
    sb('opensilk', 5, { outcome: 'failed' }), sb('opensilk', 6, { outcome: 'timeout' }), sb('opensilk', 7, { outcome: 'invalid', invalid_reason: 'harness crashed' }),
    sb('opensilk', 8, { cache_mode: 'warm', tokens: 100 }),
  ];
  const rows = summarize(runs);
  assert.equal(rows.length, 2, 'cold and warm never mixed');
  const cold = rows.find((r) => r.cache === 'cold');
  assert.deepEqual([cold.opensilk.runs, cold.opensilk.invalid, cold.opensilk.passed], [7, 1, 4]);
  assert.equal(cold.opensilk.acceptedRate, 4 / 6, 'failed + timeout counted, invalid not');
  assert.equal(cold.valid, false, '4 accepted < 5: no reduction printed');
});

test('SilkBench → scoreboard actuals: unknown below 10 accepted runs per cohort or without a catalog; pass / miss against the D30 target otherwise', () => {
  const catalog = { metric_schema_version: '0.1.0', metrics: [
    { id: 'PE01', comparison: '>=', targets: { D30: 20 } }, { id: 'PE04', comparison: '>=', targets: { D30: 20 } }, { id: 'PE05', comparison: '>=', targets: { D30: 75 } }] };
  const ten = [...Array.from({ length: 10 }, (_, i) => sb('baseline', i + 1, { tokens: 1000, wall: 1000 })),
    ...Array.from({ length: 10 }, (_, i) => sb('opensilk', i + 1, { tokens: 900, wall: 500 }))];
  const rows = summarize(ten);
  const noCat = scoreboardActuals(rows);
  assert.ok(noCat.every((a) => a.status === 'unknown'), 'no catalog ⇒ unknown');
  const got = Object.fromEntries(scoreboardActuals(rows, { catalog }).map((a) => [a.metric_id, a]));
  assert.deepEqual([got.PE01.value, got.PE01.status], [10, 'miss'], 'token reduction 10 % < 20 % target');
  assert.deepEqual([got.PE04.value, got.PE04.status], [50, 'pass']);
  assert.deepEqual([got.PE05.value, got.PE05.numerator, got.PE05.denominator, got.PE05.status], [100, 10, 10, 'pass']);
  const nine = summarize(ten.filter((r) => !(r.arm === 'opensilk' && r.run === 10)));
  assert.ok(scoreboardActuals(nine, { catalog }).filter((a) => a.metric_id !== 'PE05').every((a) => a.status === 'unknown' && /reach 10/.test(a.next_action)));
  assert.equal(COHORTS.opensilk, 'C'); assert.equal(COHORTS.baseline, 'A');
});

#!/usr/bin/env node
// Acceptance checks for tasks/stock-transfer-in-transit (B05, T1). Black-box over HTTP; works for any implementation.
//   node acceptance.mjs --base http://localhost:3000 [--json]
// The numeric example (A 20 → ship 8 → B receives 6 → return 2 ⇒ A 14, B 6, in transit 0, total 20) is the PHASE-006 pilot oracle.
const args = process.argv.slice(2);
const base = (args[args.indexOf('--base') + 1] ?? '').replace(/\/$/, '');
if (!base.startsWith('http')) { console.error('usage: acceptance.mjs --base http://localhost:<port>'); process.exitCode = 2; } else {

const tag = Date.now().toString(36).toUpperCase();
const call = async (method, path, body, headers = {}) => {
  const res = await fetch(base + path, { method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body ? JSON.stringify(body) : undefined });
  let json = null;
  try { json = await res.json(); } catch {}
  return { status: res.status, json };
};
const checks = [];
const check = async (name, fn) => {
  try { await fn(); checks.push({ name, passed: true }); }
  catch (e) { checks.push({ name, passed: false, error: e.message }); }
};
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const SKU = `MILK-${tag}`, A = `A-${tag}`, B = `B-${tag}`, LOT = 'B02';
const T1 = `T1-${tag}`, T2 = `T2-${tag}`, T3 = `T3-${tag}`;
const key = (s) => ({ 'idempotency-key': `${s}-${tag}-0001` });
const onHand = async (branch) => (await call('GET', `/stock?branch=${encodeURIComponent(branch)}&sku=${encodeURIComponent(SKU)}`)).json?.items?.reduce((s, i) => s + i.onHand, 0) ?? 0;
const inTransit = async () => (await call('GET', `/stock/in-transit?sku=${encodeURIComponent(SKU)}`)).json?.items?.reduce((s, i) => s + i.qty, 0) ?? 0;
const company = async () => (await onHand(A)) + (await onHand(B)) + (await inTransit());
const transfer = (no, qty) => ({ no, from: A, to: B, date: '2026-12-11', lines: [{ line: '1', sku: SKU, qty, lot: LOT, expiry: '2026-12-31' }] });
const docs = async (no) => (await call('GET', `/transfers/${no}/documents`)).json?.items ?? [];

await check('receive 20 into A → 201; bad receipt (qty 0) → 400', async () => {
  const r = await call('POST', '/receipts', { branch: A, sku: SKU, lot: LOT, expiry: '2026-12-31', qty: 20 });
  expect(r.status === 201 && r.json?.id, `receipt: ${r.status}`);
  expect((await call('POST', '/receipts', { branch: A, sku: SKU, qty: 0 })).status === 400, 'qty 0');
});
await check('create transfer → 201 draft; same number again → 409; from = to → 400', async () => {
  const r = await call('POST', '/transfers', transfer(T1, 8));
  expect(r.status === 201 && r.json?.status === 'draft', `create: ${r.status} ${r.json?.status}`);
  expect((await call('POST', '/transfers', transfer(T1, 8))).status === 409, 'duplicate number');
  expect((await call('POST', '/transfers', { ...transfer(`TX-${tag}`, 1), to: A })).status === 400, 'from = to');
});
await check('ship 8 ⇒ A 12, in transit 8, B 0 (example row 1)', async () => {
  expect((await call('POST', `/transfers/${T1}/ship`, { date: '2026-12-11' })).status === 400, 'ship without Idempotency-Key must be 400');
  const r = await call('POST', `/transfers/${T1}/ship`, { date: '2026-12-11' }, key('ship'));
  expect(r.status === 200 && r.json?.status === 'shipped', `ship: ${r.status}`);
  expect((await onHand(A)) === 12 && (await inTransit()) === 8 && (await onHand(B)) === 0, `A ${await onHand(A)} transit ${await inTransit()} B ${await onHand(B)}`);
});
await check('same Idempotency-Key ⇒ same result, ships once', async () => {
  const r = await call('POST', `/transfers/${T1}/ship`, { date: '2026-12-11' }, key('ship'));
  expect(r.status === 200 && r.json?.status === 'shipped', `replay: ${r.status}`);
  expect((await onHand(A)) === 12 && (await inTransit()) === 8, 'a replay must not move stock');
});
await check('receive 6 ⇒ B 6, in transit 2 (example row 2)', async () => {
  const r = await call('POST', `/transfers/${T1}/receive`, { date: '2026-12-12', lines: [{ line: '1', qty: 6 }] });
  expect(r.status === 200 && r.json?.lines?.[0]?.inTransit === 2, `receive: ${r.status} ${JSON.stringify(r.json?.lines)}`);
  expect((await onHand(B)) === 6 && (await inTransit()) === 2, `B ${await onHand(B)} transit ${await inTransit()}`);
});
await check('receive more than in transit → 409, nothing changes', async () => {
  expect((await call('POST', `/transfers/${T1}/receive`, { date: '2026-12-12', lines: [{ line: '1', qty: 3 }] })).status === 409, 'over-receive');
  expect((await onHand(B)) === 6 && (await inTransit()) === 2, 'a rejected receive must not move stock');
});
await check('return 2 ⇒ A 14, B 6, in transit 0, closed; company total still 20 (example row 3)', async () => {
  const r = await call('POST', `/transfers/${T1}/return`, { date: '2026-12-13' });
  expect(r.status === 200 && r.json?.status === 'closed', `return: ${r.status} ${r.json?.status}`);
  expect((await onHand(A)) === 14 && (await onHand(B)) === 6 && (await inTransit()) === 0, `A ${await onHand(A)} B ${await onHand(B)} transit ${await inTransit()}`);
  expect((await company()) === 20, `company total ${await company()}`);
});
await check('one document per step, legs and quantities right, keys unique', async () => {
  const d = await docs(T1);
  const shape = d.map((x) => `${x.leg}:${x.branch === A ? 'A' : x.branch === B ? 'B' : '?'}:${x.lines?.reduce((s, l) => s + l.qty, 0)}`).join(',');
  expect(shape === 'out:A:8,in:B:6,in:A:2', `documents ${shape}`);
  expect(new Set(d.map((x) => x.docKey)).size === 3, 'document keys must be unique');
  expect(d.every((x) => x.lines?.every((l) => l.lot === LOT)), 'documents keep the lot');
});
await check('receive in two parts ⇒ two receive documents with different keys', async () => {
  expect((await call('POST', '/transfers', transfer(T2, 6))).status === 201, 'create T2');
  expect((await call('POST', `/transfers/${T2}/ship`, { date: '2026-12-11' }, key('ship2'))).status === 200, 'ship T2');
  for (const qty of [4, 2]) expect((await call('POST', `/transfers/${T2}/receive`, { date: '2026-12-12', lines: [{ line: '1', qty }] })).status === 200, `receive ${qty}`);
  const ins = (await docs(T2)).filter((x) => x.leg === 'in');
  expect(ins.map((x) => x.lines?.[0]?.qty).join(',') === '4,2' && new Set(ins.map((x) => x.docKey)).size === 2, `receive docs ${JSON.stringify(ins.map((x) => [x.docKey, x.lines?.[0]?.qty]))}`);
  expect((await call('GET', `/transfers/${T2}`)).json?.status === 'closed', 'fully received transfer is closed');
});
await check('ship more than on hand in from-branch → 409, nothing moves', async () => {
  expect((await call('POST', '/transfers', transfer(T3, 100))).status === 201, 'create T3');
  const before = [await onHand(A), await onHand(B), await inTransit()].join(',');
  expect((await call('POST', `/transfers/${T3}/ship`, { date: '2026-12-11' }, key('ship3'))).status === 409, 'ship beyond stock');
  expect([await onHand(A), await onHand(B), await inTransit()].join(',') === before, 'a rejected ship must not move stock');
  expect((await company()) === 20, `company total ${await company()}`);
});
await check('documents cannot be edited or deleted → 405', async () => {
  const d = (await docs(T1))[0];
  for (const m of ['PUT', 'PATCH', 'DELETE']) expect((await call(m, `/transfers/${T1}/documents/${encodeURIComponent(d.docKey)}`, m === 'DELETE' ? undefined : { lines: [] })).status === 405, `${m} document`);
});
await check('unknown transfer → 404', async () => {
  expect((await call('GET', `/transfers/does-not-exist-${tag}`)).status === 404, 'unknown transfer');
});

const failed = checks.filter((c) => !c.passed);
if (args.includes('--json')) console.log(JSON.stringify({ task: 'stock-transfer-in-transit', workload: 'B05', checks: checks.length, failed: failed.map((f) => f.name), results: checks }, null, 2));
else {
  for (const c of checks) console.log(`${c.passed ? '✔' : '✖'} ${c.name}${c.passed ? '' : ` — ${c.error}`}`);
  console.log(`${checks.length - failed.length}/${checks.length} passed`);
}
process.exitCode = failed.length ? 1 : 0; // not process.exit(): open keep-alive sockets crash Node on Windows (exit 3221226505)
}

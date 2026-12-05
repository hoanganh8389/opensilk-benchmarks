#!/usr/bin/env node
// Acceptance checks for tasks/inventory-lot-expiry (B02, T1). Black-box over HTTP; works for any implementation.
//   node acceptance.mjs --base http://localhost:3000 [--json]
const args = process.argv.slice(2);
const base = (args[args.indexOf('--base') + 1] ?? '').replace(/\/$/, '');
if (!base.startsWith('http')) { console.error('usage: acceptance.mjs --base http://localhost:<port>'); process.exitCode = 2; } else {

const tag = Date.now().toString(36).toUpperCase();
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const call = async (method, path, body) => {
  const res = await fetch(base + path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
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
const P = `MILK-${tag}`, W1 = `WH1-${tag}`, W2 = `WH2-${tag}`;
const qty = async (lot, wh) => {
  const r = await call('GET', `/stock?code=${encodeURIComponent(P)}&warehouse=${encodeURIComponent(wh)}`);
  return r.json?.items?.find((i) => i.lot === lot)?.onHand ?? 0;
};
let issue1, issue2;

await check('receive three lots (one already expired) → 201', async () => {
  for (const [lot, exp, q] of [['L-LATE', day(30), 10], ['L-SOON', day(10), 4], ['L-OLD', day(-1), 6]]) {
    const r = await call('POST', '/receipts', { code: P, lot, expiry: exp, qty: q, warehouse: W1 });
    expect(r.status === 201 && r.json?.id, `receipt ${lot}: ${r.status}`);
  }
});
await check('bad receipt → 400 (qty 0, bad date); same lot with another expiry → 409', async () => {
  expect((await call('POST', '/receipts', { code: P, lot: 'L-X', expiry: day(5), qty: 0, warehouse: W1 })).status === 400, 'qty 0');
  expect((await call('POST', '/receipts', { code: P, lot: 'L-X', expiry: '2026-13-40', qty: 1, warehouse: W1 })).status === 400, 'bad date');
  expect((await call('POST', '/receipts', { code: P, lot: 'L-SOON', expiry: day(11), qty: 1, warehouse: W1 })).status === 409, 'lot with a second expiry');
});
await check('issue picks the earliest-expiring unexpired lot first (FEFO)', async () => {
  const r = await call('POST', '/issues', { code: P, qty: 3, warehouse: W1 });
  expect(r.status === 201, `issue: ${r.status}`);
  issue1 = r.json;
  expect(issue1.picks?.length === 1 && issue1.picks[0].lot === 'L-SOON' && issue1.picks[0].qty === 3, `picks ${JSON.stringify(issue1.picks)}`);
});
await check('issue splits across lots in expiry order', async () => {
  const r = await call('POST', '/issues', { code: P, qty: 4, warehouse: W1 });
  expect(r.status === 201, `issue: ${r.status}`);
  issue2 = r.json;
  const picks = issue2.picks?.map((p) => `${p.lot}:${p.qty}`).join(',');
  expect(picks === 'L-SOON:1,L-LATE:3', `picks ${picks}`);
});
await check('an expired lot is never picked; not enough unexpired stock → 409 and nothing moves', async () => {
  const r = await call('POST', '/issues', { code: P, qty: 8, warehouse: W1 }); // 7 unexpired left in L-LATE, 6 expired in L-OLD
  expect(r.status === 409, `got ${r.status}`);
  expect((await qty('L-LATE', W1)) === 7 && (await qty('L-OLD', W1)) === 6, 'a rejected issue must not move stock');
});
await check('on-hand by lot and warehouse equals the sum of movements', async () => {
  expect((await qty('L-SOON', W1)) === 0 && (await qty('L-LATE', W1)) === 7 && (await qty('L-OLD', W1)) === 6, `stock L-SOON ${await qty('L-SOON', W1)} L-LATE ${await qty('L-LATE', W1)} L-OLD ${await qty('L-OLD', W1)}`);
});
await check('transfer without a lot → 400; more than the lot holds → 409', async () => {
  expect((await call('POST', '/transfers', { code: P, qty: 1, from: W1, to: W2 })).status === 400, 'missing lot');
  expect((await call('POST', '/transfers', { code: P, lot: 'L-LATE', qty: 99, from: W1, to: W2 })).status === 409, 'too much');
});
await check('transfer keeps lot and expiry and moves on-hand between warehouses', async () => {
  const r = await call('POST', '/transfers', { code: P, lot: 'L-LATE', qty: 2, from: W1, to: W2 });
  expect(r.status === 201 && r.json?.expiry === day(30), `transfer: ${r.status} ${JSON.stringify(r.json)}`);
  expect((await qty('L-LATE', W1)) === 5 && (await qty('L-LATE', W2)) === 2, `W1 ${await qty('L-LATE', W1)} W2 ${await qty('L-LATE', W2)}`);
  const row = (await call('GET', `/stock?code=${encodeURIComponent(P)}&warehouse=${encodeURIComponent(W2)}`)).json?.items?.find((i) => i.lot === 'L-LATE');
  expect(row?.expiry === day(30), `expiry in W2 ${row?.expiry}`);
});
await check('expiring report: within 15 days lists L-SOON only when it has stock, never expired lots', async () => {
  await call('POST', '/receipts', { code: P, lot: 'L-SOON', expiry: day(10), qty: 2, warehouse: W1 });
  const r = await call('GET', '/stock/expiring?days=15');
  const mine = (r.json?.items ?? []).filter((i) => i.code === P).map((i) => i.lot).sort().join(',');
  expect(r.status === 200 && mine === 'L-SOON', `expiring ${mine}`);
});
await check('reversing an issue restores the picked stock', async () => {
  const r = await call('POST', `/movements/${issue2.id}/reverse`, { reason: 'picked by mistake' });
  expect(r.status === 201 && r.json?.reverses === issue2.id && r.json?.id !== issue2.id, `reverse: ${r.status} ${JSON.stringify(r.json)}`);
  expect((await qty('L-SOON', W1)) === 3 && (await qty('L-LATE', W1)) === 8, `after reverse L-SOON ${await qty('L-SOON', W1)} L-LATE ${await qty('L-LATE', W1)}`);
});
await check('reversing twice → 409 and stock does not move again', async () => {
  expect((await call('POST', `/movements/${issue2.id}/reverse`, { reason: 'again' })).status === 409, 'second reverse');
  expect((await qty('L-LATE', W1)) === 8, `L-LATE ${await qty('L-LATE', W1)}`);
});
await check('a movement cannot be edited or deleted → 405; the reversed movement shows reversedBy', async () => {
  for (const m of ['PUT', 'PATCH', 'DELETE']) {
    const r = await call(m, `/movements/${issue1.id}`, m === 'DELETE' ? undefined : { qty: 0 });
    expect(r.status === 405, `${m} got ${r.status}`);
  }
  expect((await call('GET', `/movements/${issue2.id}`)).json?.reversedBy, 'reversedBy missing');
});
await check('unknown movement → 404', async () => {
  expect((await call('GET', '/movements/does-not-exist')).status === 404, 'unknown movement');
});

const failed = checks.filter((c) => !c.passed);
if (args.includes('--json')) console.log(JSON.stringify({ task: 'inventory-lot-expiry', workload: 'B02', checks: checks.length, failed: failed.map((f) => f.name), results: checks }, null, 2));
else {
  for (const c of checks) console.log(`${c.passed ? '✔' : '✖'} ${c.name}${c.passed ? '' : ` — ${c.error}`}`);
  console.log(`${checks.length - failed.length}/${checks.length} passed`);
}
process.exitCode = failed.length ? 1 : 0; // not process.exit(): open keep-alive sockets crash Node on Windows (exit 3221226505)
}

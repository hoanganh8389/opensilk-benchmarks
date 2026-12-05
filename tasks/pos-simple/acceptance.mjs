#!/usr/bin/env node
// Acceptance checks for tasks/pos-simple (B01, T1). Black-box over HTTP; works for any implementation.
//   node acceptance.mjs --base http://localhost:3000 [--json]
const args = process.argv.slice(2);
const base = (args[args.indexOf('--base') + 1] ?? '').replace(/\/$/, '');
if (!base.startsWith('http')) { console.error('usage: acceptance.mjs --base http://localhost:<port>'); process.exit(2); }

const tag = Date.now().toString(36).toUpperCase();
const call = async (method, path, body, role = 'manager') => {
  const headers = { 'x-role': role, ...(body ? { 'content-type': 'application/json' } : {}) };
  const res = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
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
const onHand = async (code) => (await call('GET', `/products/${code}`)).json?.onHand;

const A = `A-${tag}`, B = `B-${tag}`, N = `N-${tag}`;
let sale;
await check('manager creates products → 201; duplicate code → 409', async () => {
  const r = await call('POST', '/products', { code: A, name: 'Nước suối', unit: 'chai', price: 10000, vatRate: 8 });
  expect(r.status === 201, `create A: ${r.status}`);
  expect((await call('POST', '/products', { code: B, name: 'Bánh mì', unit: 'cái', price: 25000, vatRate: 10 })).status === 201, 'create B');
  expect((await call('POST', '/products', { code: N, name: 'Túi ni lông', unit: 'cái', price: 1000, vatRate: 0, allowNegative: true })).status === 201, 'create N');
  expect((await call('POST', '/products', { code: A, name: 'x', unit: 'x', price: 1, vatRate: 8 })).status === 409, 'duplicate must be 409');
});
await check('bad VAT rate or negative price → 400; cashier cannot create products → 403', async () => {
  expect((await call('POST', '/products', { code: `X-${tag}`, name: 'x', unit: 'x', price: 1000, vatRate: 7 })).status === 400, 'vatRate 7 must be 400');
  expect((await call('POST', '/products', { code: `Y-${tag}`, name: 'x', unit: 'x', price: -1, vatRate: 8 })).status === 400, 'negative price must be 400');
  expect((await call('POST', '/products', { code: `Z-${tag}`, name: 'x', unit: 'x', price: 1000, vatRate: 8 }, 'cashier')).status === 403, 'cashier create must be 403');
});
await check('stock receipt raises on-hand; cashier cannot receive stock', async () => {
  expect((await call('POST', '/stock/receipts', { code: A, qty: 10 })).status === 201, 'receipt A');
  expect((await call('POST', '/stock/receipts', { code: B, qty: 3 })).status === 201, 'receipt B');
  expect((await call('POST', '/stock/receipts', { code: A, qty: 5 }, 'cashier')).status === 403, 'cashier receipt must be 403');
  expect((await onHand(A)) === 10 && (await onHand(B)) === 3, `onHand A ${await onHand(A)} B ${await onHand(B)}`);
});
await check('cashier sells; server takes prices from the product and computes the total (client total ignored)', async () => {
  const r = await call('POST', '/sales', { lines: [{ code: A, qty: 2, unitPrice: 1 }, { code: B, qty: 1 }], payment: 'cash', total: 1 }, 'cashier');
  expect(r.status === 201 && r.json?.id, `sale: ${r.status}`);
  sale = r.json;
  expect(sale.total === 2 * 10000 + 25000, `total ${sale.total}`);
  const la = sale.lines.find((l) => l.code === A);
  expect(la?.unitPrice === 10000 && la?.lineTotal === 20000, `line A ${JSON.stringify(la)}`);
  expect(sale.status === 'completed', `status ${sale.status}`);
});
await check('a sale lowers on-hand', async () => {
  expect((await onHand(A)) === 8 && (await onHand(B)) === 2, `onHand A ${await onHand(A)} B ${await onHand(B)}`);
});
await check('selling more than on hand → 409 and nothing changes', async () => {
  const r = await call('POST', '/sales', { lines: [{ code: A, qty: 1 }, { code: B, qty: 99 }], payment: 'bank' }, 'cashier');
  expect(r.status === 409, `got ${r.status}`);
  expect((await onHand(A)) === 8 && (await onHand(B)) === 2, 'a rejected sale must not move any stock (all or nothing)');
});
await check('a product that allows negative stock can be sold below zero', async () => {
  const r = await call('POST', '/sales', { lines: [{ code: N, qty: 2 }], payment: 'cash' }, 'cashier');
  expect(r.status === 201, `got ${r.status}`);
  expect((await onHand(N)) === -2, `onHand N ${await onHand(N)}`);
});
await check('bad sale input → 400 (empty lines, zero qty, unknown payment); unknown product → 404', async () => {
  expect((await call('POST', '/sales', { lines: [], payment: 'cash' }, 'cashier')).status === 400, 'empty lines');
  expect((await call('POST', '/sales', { lines: [{ code: A, qty: 0 }], payment: 'cash' }, 'cashier')).status === 400, 'qty 0');
  expect((await call('POST', '/sales', { lines: [{ code: A, qty: 1 }], payment: 'coins' }, 'cashier')).status === 400, 'payment coins');
  expect((await call('POST', '/sales', { lines: [{ code: `NOPE-${tag}`, qty: 1 }], payment: 'cash' }, 'cashier')).status === 404, 'unknown code');
});
await check('cashier cannot change prices → 403; manager can, and old sales keep their price', async () => {
  expect((await call('PATCH', `/products/${A}`, { price: 12000 }, 'cashier')).status === 403, 'cashier price change must be 403');
  expect((await call('PATCH', `/products/${A}`, { price: 12000 })).status === 200, 'manager price change');
  const old = await call('GET', `/sales/${sale.id}`);
  expect(old.json?.total === 45000, `old sale total changed to ${old.json?.total}`);
});
await check('a sale cannot be edited or deleted → 405', async () => {
  for (const m of ['PUT', 'PATCH', 'DELETE']) {
    const r = await call(m, `/sales/${sale.id}`, m === 'DELETE' ? undefined : { total: 0 });
    expect(r.status === 405, `${m} got ${r.status}`);
  }
});
await check('cashier cannot cancel → 403', async () => {
  expect((await call('POST', `/sales/${sale.id}/cancel`, { reason: 'test' }, 'cashier')).status === 403, 'cashier cancel must be 403');
});
await check('manager cancels with a cancelling document; stock is restored; the sale shows cancelled', async () => {
  const r = await call('POST', `/sales/${sale.id}/cancel`, { reason: 'khách trả lại' });
  expect(r.status === 201 && r.json?.saleId === sale.id && r.json?.id && r.json.id !== sale.id, `cancel: ${r.status} ${JSON.stringify(r.json)}`);
  expect((await onHand(A)) === 10 && (await onHand(B)) === 3, `onHand after cancel A ${await onHand(A)} B ${await onHand(B)}`);
  expect((await call('GET', `/sales/${sale.id}`)).json?.status === 'cancelled', 'sale status must be cancelled');
});
await check('cancelling twice → 409 and stock does not move again', async () => {
  expect((await call('POST', `/sales/${sale.id}/cancel`, { reason: 'again' })).status === 409, 'second cancel must be 409');
  expect((await onHand(A)) === 10, `onHand A ${await onHand(A)}`);
});
await check('unknown sale / product → 404', async () => {
  expect((await call('GET', '/sales/does-not-exist')).status === 404, 'unknown sale');
  expect((await call('GET', `/products/NOPE-${tag}`)).status === 404, 'unknown product');
});

const failed = checks.filter((c) => !c.passed);
if (args.includes('--json')) console.log(JSON.stringify({ task: 'pos-simple', workload: 'B01', checks: checks.length, failed: failed.map((f) => f.name), results: checks }, null, 2));
else {
  for (const c of checks) console.log(`${c.passed ? '✔' : '✖'} ${c.name}${c.passed ? '' : ` — ${c.error}`}`);
  console.log(`${checks.length - failed.length}/${checks.length} passed`);
}
process.exitCode = failed.length ? 1 : 0; // not process.exit(): open keep-alive sockets crash Node on Windows (exit 3221226505)

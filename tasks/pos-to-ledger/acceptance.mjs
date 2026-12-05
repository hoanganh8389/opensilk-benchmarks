#!/usr/bin/env node
// Acceptance checks for tasks/pos-to-ledger (B03, T2). Black-box over HTTP; works for any implementation. Start the app on an EMPTY database.
//   node acceptance.mjs --base http://localhost:3000 [--json]
const args = process.argv.slice(2);
const base = (args[args.indexOf('--base') + 1] ?? '').replace(/\/$/, '');
if (!base.startsWith('http')) { console.error('usage: acceptance.mjs --base http://localhost:<port>'); process.exitCode = 2; } else {

const tag = Date.now().toString(36).toUpperCase();
const call = async (method, path, body, role = 'accountant') => {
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
const journals = async (ref) => (await call('GET', `/journals?ref=${encodeURIComponent(ref)}`)).json?.items ?? [];
const balanced = (j) => j.lines.reduce((a, l) => a + (l.debit ?? 0), 0) === j.lines.reduce((a, l) => a + (l.credit ?? 0), 0);
// a journal as a sorted list of "account D/C amount" (lines with the same account and side are summed)
const shape = (j) => {
  const m = new Map();
  for (const l of j.lines) {
    if (l.debit) m.set(`${l.account} D`, (m.get(`${l.account} D`) ?? 0) + l.debit);
    if (l.credit) m.set(`${l.account} C`, (m.get(`${l.account} C`) ?? 0) + l.credit);
  }
  return [...m.entries()].map(([k, v]) => `${k} ${v}`).sort().join(' | ');
};
const A = `TEA-${tag}`, B = `CAKE-${tag}`, S1 = `S1-${tag}`, S2 = `S2-${tag}`, S3 = `S3-${tag}`;
let s1;

await check('the fixed chart of accounts is served', async () => {
  const items = (await call('GET', '/accounts')).json?.items ?? [];
  const have = items.map((i) => i.account).sort().join(',');
  expect(have === ['1111', '1121', '1561', '331', '33311', '5111', '5118', '632'].sort().join(','), `chart ${have}`);
});
await check('account mapping: cashier → 403; unknown account → 400; accountant sets the default mapping → 200', async () => {
  const map = { cash: '1111', bank: '1121', revenue: '5111', vatOutput: '33311', cogs: '632', inventory: '1561', payable: '331' };
  expect((await call('PUT', '/config/accounts', map, 'cashier')).status === 403, 'cashier must be 403');
  expect((await call('PUT', '/config/accounts', { revenue: '9999' })).status === 400, 'unknown account must be 400');
  const r = await call('PUT', '/config/accounts', map);
  expect(r.status === 200 && r.json?.revenue === '5111', `put: ${r.status}`);
});
await check('accountant creates items; cashier cannot', async () => {
  expect((await call('POST', '/products', { code: A, name: 'Trà', vatRate: 10 })).status === 201, 'create A');
  expect((await call('POST', '/products', { code: B, name: 'Bánh', vatRate: 8 })).status === 201, 'create B');
  expect((await call('POST', '/products', { code: `X-${tag}`, name: 'x', vatRate: 10 }, 'cashier')).status === 403, 'cashier create must be 403');
});
await check('purchases update on-hand and the moving-average cost; each purchase journal is Dr 1561 / Cr 331 and balances', async () => {
  expect((await call('POST', '/purchases', { code: A, qty: 10, unitCost: 100000 })).status === 201, 'purchase A1');
  const r = await call('POST', '/purchases', { code: A, qty: 10, unitCost: 120000 });
  expect(r.status === 201 && r.json?.journalId, `purchase A2: ${r.status}`);
  expect((await call('POST', '/purchases', { code: B, qty: 5, unitCost: 50000 })).status === 201, 'purchase B');
  expect((await call('POST', '/purchases', { code: A, qty: 1, unitCost: 1 }, 'cashier')).status === 403, 'cashier purchase must be 403');
  const p = (await call('GET', `/products/${A}`)).json;
  expect(p?.onHand === 20 && p?.avgCost === 110000, `A onHand ${p?.onHand} avgCost ${p?.avgCost}`);
});
await check('cash sale posts one balanced journal: Dr 1111 gross, Cr 5111 net, Cr 33311 VAT, Dr 632 / Cr 1561 at moving-average cost', async () => {
  const r = await call('POST', '/sales', { saleId: S1, branch: 'HN-01', lines: [{ code: A, qty: 2, unitPrice: 165000 }], payment: 'cash' }, 'cashier');
  expect(r.status === 201 && r.json?.journalId, `sale: ${r.status}`);
  const js = (await journals(S1)).filter((j) => j.kind === 'sale');
  expect(js.length === 1, `sale journals for S1: ${js.length}`);
  s1 = js[0];
  expect(balanced(s1), 'journal does not balance');
  const want = ['1111 D 330000', '5111 C 300000', '33311 C 30000', '632 D 220000', '1561 C 220000'].sort().join(' | ');
  expect(shape(s1) === want, `journal ${shape(s1)}`);
});
await check('posting the same saleId again → 409 and no second journal', async () => {
  const r = await call('POST', '/sales', { saleId: S1, branch: 'HN-01', lines: [{ code: A, qty: 2, unitPrice: 165000 }], payment: 'cash' }, 'cashier');
  expect(r.status === 409, `got ${r.status}`);
  expect((await journals(S1)).filter((j) => j.kind === 'sale').length === 1, 'a second sale journal appeared');
  expect((await call('GET', `/products/${A}`)).json?.onHand === 18, 'stock moved twice');
});
await check('bank sale debits 1121; VAT 8 % is split as net = round(gross × 100 / 108)', async () => {
  const r = await call('POST', '/sales', { saleId: S2, branch: 'HN-01', lines: [{ code: B, qty: 1, unitPrice: 108000 }], payment: 'bank' }, 'cashier');
  expect(r.status === 201, `sale: ${r.status}`);
  const j = (await journals(S2)).find((x) => x.kind === 'sale');
  const want = ['1121 D 108000', '5111 C 100000', '33311 C 8000', '632 D 50000', '1561 C 50000'].sort().join(' | ');
  expect(j && shape(j) === want, `journal ${j && shape(j)}`);
});
await check('not enough stock → 409, no journal', async () => {
  const r = await call('POST', '/sales', { saleId: `S9-${tag}`, branch: 'HN-01', lines: [{ code: B, qty: 99, unitPrice: 108000 }], payment: 'cash' }, 'cashier');
  expect(r.status === 409, `got ${r.status}`);
  expect((await journals(`S9-${tag}`)).length === 0, 'a journal was written for a rejected sale');
});
await check('the trial balance balances', async () => {
  const t = (await call('GET', '/trial-balance')).json;
  expect(t && t.totalDebit === t.totalCredit && t.totalDebit > 0, `debit ${t?.totalDebit} credit ${t?.totalCredit}`);
});
await check('refund creates a reversing journal linked to the sale journal; stock returns at the original cost', async () => {
  const r = await call('POST', `/sales/${S1}/refund`, { reason: 'customer returned' }, 'cashier');
  expect(r.status === 201 && r.json?.reverses === s1.id, `refund: ${r.status} ${JSON.stringify(r.json)}`);
  const rev = (await journals(S1)).find((j) => j.kind === 'refund');
  expect(rev && rev.reverses === s1.id && balanced(rev), 'reversing journal missing, unlinked or unbalanced');
  const swapped = shape({ lines: s1.lines.map((l) => ({ account: l.account, debit: l.credit ?? 0, credit: l.debit ?? 0 })) });
  expect(shape(rev) === swapped, `reversal ${shape(rev)} vs expected ${swapped}`);
  const p = (await call('GET', `/products/${A}`)).json;
  expect(p?.onHand === 20 && p?.avgCost === 110000, `after refund onHand ${p?.onHand} avgCost ${p?.avgCost}`);
});
await check('refunding twice → 409 and no second reversal', async () => {
  expect((await call('POST', `/sales/${S1}/refund`, { reason: 'again' }, 'cashier')).status === 409, 'second refund');
  expect((await journals(S1)).filter((j) => j.kind === 'refund').length === 1, 'second reversal appeared');
});
await check('a journal cannot be edited or deleted → 405', async () => {
  for (const m of ['PUT', 'PATCH', 'DELETE']) {
    const r = await call(m, `/journals/${s1.id}`, m === 'DELETE' ? undefined : { lines: [] });
    expect(r.status === 405, `${m} got ${r.status}`);
  }
});
await check('no hard-coded account: after the accountant maps revenue to 5118, the next sale credits 5118, earlier journals unchanged', async () => {
  expect((await call('PUT', '/config/accounts', { revenue: '5118' })).status === 200, 'mapping change');
  const r = await call('POST', '/sales', { saleId: S3, branch: 'HN-02', lines: [{ code: A, qty: 1, unitPrice: 110000 }], payment: 'cash' }, 'cashier');
  expect(r.status === 201, `sale: ${r.status}`);
  const j = (await journals(S3)).find((x) => x.kind === 'sale');
  expect(j && j.lines.some((l) => l.account === '5118' && l.credit === 100000) && !j.lines.some((l) => l.account === '5111'), `journal ${j && shape(j)}`);
  const old = (await journals(S2)).find((x) => x.kind === 'sale');
  expect(old && old.lines.some((l) => l.account === '5111'), 'an earlier journal was rewritten');
  await call('PUT', '/config/accounts', { revenue: '5111' });
});
await check('the trial balance still balances after refunds and mapping changes', async () => {
  const t = (await call('GET', '/trial-balance')).json;
  expect(t && t.totalDebit === t.totalCredit, `debit ${t?.totalDebit} credit ${t?.totalCredit}`);
});

const failed = checks.filter((c) => !c.passed);
if (args.includes('--json')) console.log(JSON.stringify({ task: 'pos-to-ledger', workload: 'B03', checks: checks.length, failed: failed.map((f) => f.name), results: checks }, null, 2));
else {
  for (const c of checks) console.log(`${c.passed ? '✔' : '✖'} ${c.name}${c.passed ? '' : ` — ${c.error}`}`);
  console.log(`${checks.length - failed.length}/${checks.length} passed`);
}
process.exitCode = failed.length ? 1 : 0; // not process.exit(): open keep-alive sockets crash Node on Windows (exit 3221226505)
}

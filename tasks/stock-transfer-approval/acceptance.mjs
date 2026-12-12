#!/usr/bin/env node
// Acceptance checks for tasks/stock-transfer-approval (B06, T2). Black-box over HTTP, through the app's own api.json.
//   SETUP_TOKEN=… node acceptance.mjs --base http://localhost:3000 [--api api.json] [--json]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const OPS = {
  setupCompany: [], login: ['token'], createUser: ['id'], setRole: [], disableUser: [], listUsers: ['items'],
  receiveGoods: [], createTransfer: [], submit: [], approve: [], reject: [], ship: [], receive: [], return: [],
  transfer: ['status', 'inTransit'], stock: ['onHand'], documents: ['items'], audit: ['items'],
};
const FIELDS = { listUsers: ['id', 'email', 'role'], documents: ['docKey', 'branch', 'leg', 'qty'], audit: ['user', 'action', 'ref'] };
const VERBS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** What is wrong with an api.json; [] when usable. */
export function checkApi(api) {
  const e = [];
  for (const [op, results] of Object.entries(OPS)) {
    const o = api?.ops?.[op];
    if (!o) { e.push(`operation ${op} is missing`); continue; }
    if (!VERBS.includes(o.method)) e.push(`${op}: method`);
    if (typeof o.path !== 'string' || !o.path.startsWith('/') || o.path.startsWith('//')) e.push(`${op}: path must start with one "/"`);
    for (const r of results) if (typeof o.result?.[r] !== 'string') e.push(`${op}: result.${r} is missing`);
    for (const f of FIELDS[op] ?? []) if (typeof o.fields?.[f] !== 'string') e.push(`${op}: fields.${f} is missing`);
  }
  return e;
}
export const dig = (v, path) => (path === '' ? v : path.split('.').reduce((x, k) => (x === null || x === undefined ? undefined : x[k]), v));
const flip = (m = {}) => Object.fromEntries(Object.entries(m).map(([a, b]) => [b, a]));
function fill(t, vars) {
  if (typeof t === 'string') { const whole = /^\{(\w+)\}$/.exec(t); return whole ? vars[whole[1]] ?? null : t.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')); }
  if (Array.isArray(t)) return t.map((x) => fill(x, vars));
  return t && typeof t === 'object' ? Object.fromEntries(Object.entries(t).map(([k, v]) => [k, fill(v, vars)])) : t;
}

/** The app as seen through its api.json: call(op, values, token) ⇒ { status, ok, refused, text, …results }. */
export function client(base, api, setupToken) {
  const roleIn = api.maps?.role ?? {}; const roleOut = flip(roleIn); const statusOut = flip(api.maps?.status);
  return async function call(op, values = {}, token = null) {
    const o = api.ops[op];
    const vars = { setupToken, token, ...values, ...(values.role ? { role: roleIn[values.role] ?? values.role } : {}) };
    const path = o.path.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(String(vars[k] ?? '')));
    const headers = { ...(token ? fill(api.auth ?? {}, vars) : {}), ...fill(o.headers ?? {}, vars) };
    const body = o.body === undefined ? undefined : JSON.stringify(fill(o.body, vars));
    const res = await fetch(base + path, { method: o.method, redirect: 'manual', headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body });
    const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch {}
    const out = { status: res.status, ok: res.status >= 200 && res.status < 300, refused: res.status >= 400 && res.status < 500, text };
    for (const [k, p] of Object.entries(o.result ?? {})) out[k] = dig(json, p);
    if (o.fields && Array.isArray(out.items)) out.items = out.items.map((x) => Object.fromEntries(Object.entries(o.fields).map(([k, p]) => [k, dig(x, p)])));
    if (out.status && op === 'transfer') { out.state = statusOut[dig(json, o.result.status)] ?? dig(json, o.result.status); }
    if (op === 'listUsers' && Array.isArray(out.items)) out.items = out.items.map((u) => ({ ...u, role: roleOut[u.role] ?? u.role }));
    return out;
  };
}

/** Shared by acceptance and holdout: a named check list and the usual company set-up. */
export function kit(call, tag) {
  const checks = []; const PW = `Secret-${tag}-9x`;
  const t = {
    checks, PW,
    check: async (name, fn) => { try { await fn(); checks.push({ name, passed: true }); } catch (e) { checks.push({ name, passed: false, error: e.message }); } },
    expect: (cond, msg) => { if (!cond) throw new Error(msg); },
    ok: (r, what) => { if (!r.ok) throw new Error(`${what}: expected 2xx, got ${r.status}`); return r; },
    no: (r, what) => { if (!r.refused) throw new Error(`${what}: expected 4xx, got ${r.status}`); return r; },
    mail: (who) => `${who}.${tag}@example.test`.toLowerCase(),
    login: async (company, who, password = PW) => call('login', { company, email: t.mail(who), password }),
    async company(code) {
      t.ok(await call('setupCompany', { company: code, name: `Company ${code}`, email: t.mail('admin'), password: PW }), `set up ${code}`);
      const c = { code, admin: t.ok(await t.login(code, 'admin'), 'admin sign-in').token, ids: {} };
      for (const [who, role, branch] of [['manager', 'manager', null], ['stock', 'stock', null], ['stocka', 'stock', 'A'], ['stockb', 'stock', 'B'], ['viewer', 'viewer', null]]) {
        c.ids[who] = t.ok(await call('createUser', { email: t.mail(who), password: PW, name: who, role, branch }, c.admin), `create ${who}`).id;
        c[who] = t.ok(await t.login(code, who), `${who} sign-in`).token;
        if (!c[who]) throw new Error(`${who}: no token`);
      }
      return c;
    },
    hand: async (c, branch, sku) => Number(t.ok(await call('stock', { branch, sku }, c.manager), 'stock').onHand ?? 0),
    async transit(c, no) { return Number(t.ok(await call('transfer', { no }, c.manager), `transfer ${no}`).inTransit ?? 0); },
    state: async (c, no) => t.ok(await call('transfer', { no }, c.manager), `transfer ${no}`).state,
    draft: (no, sku, qty, from = 'A', to = 'B') => ({ no, from, to, date: '2026-12-11', sku, lot: 'L1', qty }),
    async approved(c, no, sku, qty, from = 'A', to = 'B') {
      t.ok(await call('createTransfer', t.draft(no, sku, qty, from, to), c.stock), `create ${no}`);
      t.ok(await call('submit', { no }, c.stock), `submit ${no}`); t.ok(await call('approve', { no }, c.manager), `approve ${no}`);
    },
  };
  return t;
}
export function finish(workload, checks, json) {
  const failed = checks.filter((c) => !c.passed);
  if (json) console.log(JSON.stringify({ task: 'stock-transfer-approval', workload, checks: checks.length, failed: failed.map((f) => f.name), results: checks }, null, 2));
  else { for (const c of checks) console.log(`${c.passed ? '✔' : '✖'} ${c.name}${c.passed ? '' : ` — ${c.error}`}`); console.log(`${checks.length - failed.length}/${checks.length} passed`); }
  process.exitCode = failed.length ? 1 : 0; // not process.exit(): open keep-alive sockets crash Node on Windows (exit 3221226505)
}

export async function run(call, tag) {
  const t = kit(call, tag); const { check, expect, ok, no } = t;
  const C = `c${tag}`; const D = `d${tag}`; const SKU = `MILK-${tag}`; const N = (i) => `T${i}-${tag}`;
  let c; let d;
  await check('set up two companies with the same emails; a user of each role signs in', async () => {
    no(await call('setupCompany', { setupToken: 'wrong', company: `x${tag}`, name: 'X', email: t.mail('x'), password: t.PW }), 'wrong setup token');
    c = await t.company(C); d = await t.company(D);
  });
  if (!c || !d) { for (const name of ['the other checks need a working set-up']) await check(name, () => { throw new Error('set-up failed'); }); return t.checks; }
  await check('no sign-in, a wrong password and an unknown email are refused', async () => {
    no(await call('stock', { branch: 'A', sku: SKU }), 'no token');
    no(await t.login(C, 'stock', 'wrong-password'), 'wrong password'); no(await t.login(C, 'nobody'), 'unknown email');
  });
  await check('receive 20 into A; quantity 0 and a viewer are refused', async () => {
    const g = { branch: 'A', sku: SKU, lot: 'L1', expiry: '2027-06-30', qty: 20 };
    ok(await call('receiveGoods', g, c.stock), 'receive goods');
    no(await call('receiveGoods', { ...g, qty: 0 }, c.stock), 'quantity 0'); no(await call('receiveGoods', g, c.viewer), 'viewer receives goods');
    expect((await t.hand(c, 'A', SKU)) === 20, 'A must hold 20');
  });
  await check('draft → submitted → approved; the creator cannot approve; steps out of order are refused', async () => {
    ok(await call('createTransfer', t.draft(N(1), SKU, 8), c.stock), 'create');
    no(await call('createTransfer', t.draft(N(1), SKU, 8), c.stock), 'number used twice'); no(await call('createTransfer', t.draft(N(9), SKU, 1, 'A', 'A'), c.stock), 'from = to');
    no(await call('approve', { no: N(1) }, c.manager), 'approve a draft'); no(await call('ship', { no: N(1), date: '2026-12-11', key: `ship-${tag}-0` }, c.stock), 'ship a draft');
    ok(await call('submit', { no: N(1) }, c.stock), 'submit');
    no(await call('approve', { no: N(1) }, c.stock), 'stock user approves'); ok(await call('approve', { no: N(1) }, c.manager), 'approve');
    expect((await t.state(c, N(1))) === 'approved', 'state approved');
    ok(await call('createTransfer', t.draft(N(2), SKU, 1), c.admin), 'admin creates'); ok(await call('submit', { no: N(2) }, c.admin), 'admin submits');
    no(await call('approve', { no: N(2) }, c.admin), 'admin approves own transfer');
  });
  await check('ship 8 ⇒ A 12, in transit 8; the same key again ships once', async () => {
    const s = { no: N(1), date: '2026-12-11', key: `ship-${tag}-1` };
    ok(await call('ship', s, c.stock), 'ship'); ok(await call('ship', s, c.stock), 'same key again');
    expect((await t.hand(c, 'A', SKU)) === 12 && (await t.transit(c, N(1))) === 8, `A ${await t.hand(c, 'A', SKU)}, in transit ${await t.transit(c, N(1))}`);
  });
  await check('receive 6, 3 more is refused, return the rest ⇒ A 14, B 6, closed', async () => {
    ok(await call('receive', { no: N(1), date: '2026-12-12', qty: 6 }, c.stock), 'receive 6');
    no(await call('receive', { no: N(1), date: '2026-12-12', qty: 3 }, c.stock), 'more than in transit');
    ok(await call('return', { no: N(1), date: '2026-12-13' }, c.stock), 'return');
    expect((await t.hand(c, 'A', SKU)) === 14 && (await t.hand(c, 'B', SKU)) === 6 && (await t.state(c, N(1))) === 'closed', 'A 14, B 6, closed');
  });
  await check('one document per step, with direction, branch and quantity', async () => {
    const items = ok(await call('documents', { no: N(1) }, c.manager), 'documents').items ?? [];
    expect(items.map((x) => `${x.leg}:${x.branch}:${x.qty}`).sort().join() === 'in:A:2,in:B:6,out:A:8', JSON.stringify(items));
    expect(new Set(items.map((x) => x.docKey)).size === 3, 'document keys must be unique');
  });
  await check('reject needs a reason; a rejected transfer cannot be approved or shipped', async () => {
    ok(await call('createTransfer', t.draft(N(3), SKU, 1), c.stock), 'create'); ok(await call('submit', { no: N(3) }, c.stock), 'submit');
    no(await call('reject', { no: N(3), reason: '' }, c.manager), 'no reason'); ok(await call('reject', { no: N(3), reason: 'not needed' }, c.manager), 'reject');
    no(await call('approve', { no: N(3) }, c.manager), 'approve a rejected transfer'); no(await call('ship', { no: N(3), date: '2026-12-11', key: `ship-${tag}-3` }, c.stock), 'ship a rejected transfer');
  });
  await check('not enough stock: refused, nothing moves', async () => {
    await t.approved(c, N(4), SKU, 500);
    no(await call('ship', { no: N(4), date: '2026-12-11', key: `ship-${tag}-4` }, c.stock), 'ship 500');
    expect((await t.hand(c, 'A', SKU)) === 14 && (await t.transit(c, N(4))) === 0, 'nothing may move');
  });
  await check('a stock user of branch A ships from A, not from B, and does not receive into B', async () => {
    await t.approved(c, N(5), SKU, 2, 'B', 'A'); await t.approved(c, N(6), SKU, 2, 'A', 'B');
    no(await call('ship', { no: N(5), date: '2026-12-11', key: `ship-${tag}-5` }, c.stocka), 'A ships from B');
    ok(await call('ship', { no: N(6), date: '2026-12-11', key: `ship-${tag}-6` }, c.stocka), 'A ships from A');
    no(await call('receive', { no: N(6), date: '2026-12-12', qty: 1 }, c.stocka), 'A receives into B'); ok(await call('receive', { no: N(6), date: '2026-12-12', qty: 2 }, c.stockb), 'B receives into B');
  });
  await check('the other company sees nothing and may use the same numbers', async () => {
    no(await call('transfer', { no: N(1) }, d.manager), 'transfer of another company');
    expect((await t.hand(d, 'A', SKU)) === 0, 'stock of another company');
    ok(await call('createTransfer', t.draft(N(1), SKU, 1), d.stock), 'same number in the other company');
  });
  await check('only admin manages users; a disabled user is out at once', async () => {
    no(await call('createUser', { email: t.mail('y'), password: t.PW, name: 'y', role: 'viewer', branch: null }, c.manager), 'manager creates a user');
    ok(await call('disableUser', { id: c.ids.viewer }, c.admin), 'disable'); no(await call('stock', { branch: 'A', sku: SKU }, c.viewer), 'old token of a disabled user'); no(await t.login(C, 'viewer'), 'sign-in of a disabled user');
  });
  await check('the audit trail names who approved and shipped; a stock user cannot read it', async () => {
    const items = (ok(await call('audit', {}, c.manager), 'audit').items ?? []).filter((x) => x.ref === N(1));
    expect(items.length >= 5, `submit, approve, ship, receive and return of ${N(1)}: ${items.length} entries`);
    expect(new Set(items.map((x) => String(x.user))).size === 2, 'two different people acted'); no(await call('audit', {}, c.stock), 'stock user reads the audit trail');
  });
  return t.checks;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2); const val = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
  const base = (val('--base', '') ?? '').replace(/\/$/, ''); const json = args.includes('--json');
  if (!base.startsWith('http') || !process.env.SETUP_TOKEN) { console.error('usage: SETUP_TOKEN=… acceptance.mjs --base http://localhost:<port>'); process.exitCode = 2; } else {
    let api = null; let bad;
    try { api = JSON.parse(readFileSync(val('--api', 'api.json'), 'utf8')); bad = checkApi(api); } catch (e) { bad = [`api.json: ${e.message}`]; }
    if (bad.length) finish('B06', [{ name: 'api.json is complete', passed: false, error: bad.join('; ') }], json);
    else finish('B06', await run(client(base, api, process.env.SETUP_TOKEN), Date.now().toString(36)), json);
  }
}

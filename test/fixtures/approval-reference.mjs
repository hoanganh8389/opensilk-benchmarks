// Reference implementation of B06 for the tests of its acceptance and holdout checks. In memory; `store` survives a "restart".
// `faults` switches one mistake on at a time: the checks must catch each of them.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

export const API = {
  auth: { Authorization: 'Bearer {token}' },
  maps: { role: { admin: 'owner', stock: 'warehouse' }, status: { closed: 'done' } },
  ops: {
    setupCompany: { method: 'POST', path: '/setup', headers: { 'x-setup-token': '{setupToken}' }, body: { code: '{company}', name: '{name}', email: '{email}', password: '{password}' } },
    login: { method: 'POST', path: '/login', body: { company: '{company}', email: '{email}', password: '{password}' }, result: { token: 'data.token' } },
    createUser: { method: 'POST', path: '/users', body: { email: '{email}', password: '{password}', name: '{name}', role: '{role}', branch: '{branch}' }, result: { id: 'data.id' } },
    setRole: { method: 'PATCH', path: '/users/{id}', body: { role: '{role}' } },
    disableUser: { method: 'POST', path: '/users/{id}/disable', body: {} },
    listUsers: { method: 'GET', path: '/users', result: { items: 'data' }, fields: { id: 'id', email: 'email', role: 'role' } },
    receiveGoods: { method: 'POST', path: '/goods', body: { branch: '{branch}', sku: '{sku}', lot: '{lot}', expiry: '{expiry}', qty: '{qty}' } },
    createTransfer: { method: 'POST', path: '/transfers', body: { no: '{no}', from: '{from}', to: '{to}', date: '{date}', sku: '{sku}', lot: '{lot}', qty: '{qty}' } },
    submit: { method: 'POST', path: '/transfers/{no}/submit', body: {} }, approve: { method: 'POST', path: '/transfers/{no}/approve', body: {} },
    reject: { method: 'POST', path: '/transfers/{no}/reject', body: { reason: '{reason}' } },
    ship: { method: 'POST', path: '/transfers/{no}/ship', headers: { 'idempotency-key': '{key}' }, body: { date: '{date}' } },
    receive: { method: 'POST', path: '/transfers/{no}/receive', body: { qty: '{qty}' } }, return: { method: 'POST', path: '/transfers/{no}/return', body: {} },
    transfer: { method: 'GET', path: '/transfers/{no}', result: { status: 'data.state', inTransit: 'data.transit' } },
    stock: { method: 'GET', path: '/stock?branch={branch}&sku={sku}', result: { onHand: 'data.0.qty' } },
    documents: { method: 'GET', path: '/transfers/{no}/documents', result: { items: 'data' }, fields: { docKey: 'key', branch: 'branch', leg: 'leg', qty: 'qty' } },
    audit: { method: 'GET', path: '/audit', result: { items: 'data' }, fields: { user: 'user', action: 'action', ref: 'ref' } },
  },
};

export const newStore = () => ({ companies: new Map(), tokens: new Map(), seq: 0 });
const hash = (s) => createHash('sha256').update(`fixture:${s}`).digest('hex');
const ROLES = ['owner', 'manager', 'warehouse', 'viewer'];
class No extends Error { constructor(status) { super(String(status)); this.status = status; } }

export async function startApprovalReference({ store = newStore(), faults = {}, setupToken = 'setup-test' } = {}) {
  const no = (s) => { throw new No(s); };
  const step = () => new Promise((r) => setImmediate(r)); // where a real app waits for its database
  let chain = Promise.resolve();
  const locked = (fn) => { if (faults.noLock) return fn(); const p = chain.then(fn, fn); chain = p.catch(() => {}); return p; };

  async function handle(req, body, url) {
    const p = url.pathname.split('/').filter(Boolean).map(decodeURIComponent); const m = req.method;
    if (p[0] === 'setup') {
      if (req.headers['x-setup-token'] !== setupToken) no(403); if (store.companies.has(body.code)) no(409);
      const c = { code: body.code, users: new Map(), stock: new Map(), transfers: new Map(), keys: new Map(), audit: [] };
      const id = `u${++store.seq}`; c.users.set(id, { id, email: body.email, pw: hash(body.password), role: 'owner', branch: null, on: true }); store.companies.set(body.code, c); return { id };
    }
    if (p[0] === 'login') {
      const c = store.companies.get(body.company); const u = c && [...c.users.values()].find((x) => x.email === body.email && x.pw === hash(body.password));
      if (!u || !u.on) no(401); const token = randomBytes(16).toString('hex'); store.tokens.set(token, { company: c.code, id: u.id, role: u.role }); return { token };
    }
    const s = store.tokens.get(/^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]); if (!s) no(401);
    const c = store.companies.get(s.company); const u = c.users.get(s.id); if (!u.on && !faults.staleDisable) no(401);
    const role = faults.staleRole ? s.role : u.role; const may = (...r) => { if (!r.includes(role)) no(403); };
    const log = (action, ref) => { if (!faults.noAudit) c.audit.push({ user: u.id, action, ref }); };
    const at = (b) => { if (!faults.noBranch && role === 'warehouse' && u.branch && u.branch !== b) no(403); };
    const k = (b, sku) => `${b}|${sku}`; const move = (b, sku, q) => c.stock.set(k(b, sku), (c.stock.get(k(b, sku)) ?? 0) + q);

    if (p[0] === 'users') {
      may('owner'); if (m === 'GET') return [...c.users.values()].map((x) => (faults.leakHash ? { ...x, password_hash: x.pw } : { id: x.id, email: x.email, role: x.role }));
      if (m === 'POST' && !p[1]) { if (!ROLES.includes(body.role)) no(400); const id = `u${++store.seq}`; c.users.set(id, { id, email: body.email, pw: hash(body.password), role: body.role, branch: body.branch, on: true }); log('user.create', id); return { id }; }
      const x = c.users.get(p[1]) ?? (faults.crossUsers ? [...store.companies.values()].map((y) => y.users.get(p[1])).find(Boolean) : null); if (!x) no(404);
      if (m === 'PATCH') { if (!ROLES.includes(body.role)) no(400); x.role = body.role; log('user.role', x.id); return {}; }
      x.on = false; log('user.disable', x.id); return {};
    }
    if (p[0] === 'goods') { may('owner', 'warehouse'); at(body.branch); if (!faults.anyQty && !(Number.isInteger(body.qty) && body.qty > 0)) no(400); move(body.branch, body.sku, Number(body.qty)); return {}; }
    if (p[0] === 'stock') return [{ qty: c.stock.get(k(url.searchParams.get('branch'), url.searchParams.get('sku'))) ?? 0 }];
    if (p[0] === 'audit') { may('owner', 'manager'); return c.audit; }
    if (p[0] !== 'transfers') no(404);
    if (!p[1]) {
      may('owner', 'warehouse'); at(body.from); if (body.from === body.to || !(body.qty > 0)) no(400); if (c.transfers.has(body.no)) no(409);
      c.transfers.set(body.no, { ...body, by: u.id, state: 'draft', transit: 0, docs: [] }); return {};
    }
    const t = c.transfers.get(p[1]) ?? (faults.crossTransfers ? [...store.companies.values()].map((y) => y.transfers.get(p[1])).find(Boolean) : null); if (!t) no(404);
    if (m === 'GET') return p[2] ? t.docs : { state: t.state, transit: t.transit };
    const act = p[2]; const doc = (leg, branch, qty) => t.docs.push({ key: `${t.no}:${t.docs.length + 1}`, leg, branch, qty });
    if (act === 'submit') { may('owner', 'warehouse'); at(t.from); if (t.state !== 'draft') no(409); t.state = 'submitted'; }
    else if (act === 'approve') { may('owner', 'manager'); if (t.state !== 'submitted') no(409); if (t.by === u.id && !faults.selfApprove) no(403); t.state = 'approved'; }
    else if (act === 'reject') { may('owner', 'manager'); if (!body.reason && !faults.noReason) no(400); if (t.state !== 'submitted') no(409); t.state = 'rejected'; }
    else if (act === 'ship') {
      may('owner', 'warehouse'); at(t.from); const key = req.headers['idempotency-key']; if (!key) no(400);
      const keys = faults.globalKeys ? (store.keys ??= new Map()) : c.keys; const id = faults.globalKeys ? t.no : t; const used = keys.get(key);
      if (used) { if (used === id) return {}; if (faults.keyIgnoresTransfer) return {}; no(409); }
      if (t.state !== 'approved') no(409); if ((c.stock.get(k(t.from, t.sku)) ?? 0) < t.qty) no(409);
      await step(); move(t.from, t.sku, -t.qty); t.transit += t.qty; t.state = 'shipped'; keys.set(key, id); doc('out', t.from, t.qty);
    } else if (act === 'receive') {
      may('owner', 'warehouse'); at(t.to); if (t.state !== 'shipped' || !(body.qty > 0) || body.qty > t.transit) no(409);
      await step(); move(t.to, t.sku, body.qty); t.transit -= body.qty; if (!t.transit) t.state = 'done'; doc('in', t.to, body.qty);
    } else if (act === 'return') { may('owner', 'warehouse'); at(t.from); if (t.state !== 'shipped') no(409); const q = t.transit; move(t.from, t.sku, q); t.transit = 0; t.state = 'done'; doc('in', t.from, q); }
    else no(404);
    log(act, t.no); return {};
  }

  const server = createServer(async (req, res) => {
    let raw = ''; for await (const x of req) raw += x;
    const send = (status, v) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(v)); };
    try { send(200, { data: await locked(() => handle(req, raw ? JSON.parse(raw) : {}, new URL(req.url, 'http://x'))) }); } catch (e) { send(e instanceof No ? e.status : 500, { error: e.message }); }
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return server;
}

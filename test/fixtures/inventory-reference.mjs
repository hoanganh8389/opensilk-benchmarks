// Minimal in-memory implementation of tasks/inventory-lot-expiry (B02), used only to test acceptance.mjs itself.
import { createServer } from 'node:http';

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); const t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };
const validDate = (s) => { if (!/^\d{4}-\d{2}-\d{2}$/.test(s ?? '')) return false; const [y, m, d] = s.split('-').map(Number); const t = new Date(y, m - 1, d); return t.getMonth() === m - 1 && t.getDate() === d; };

export function startInventoryReference(port = 0) {
  const expiryOf = new Map(); // code|lot -> expiry
  const bal = new Map();      // code|lot|wh -> qty
  const moves = new Map();
  let seq = 0;
  const k = (...a) => a.join('|');
  const add = (code, lot, wh, q) => bal.set(k(code, lot, wh), (bal.get(k(code, lot, wh)) ?? 0) + q);
  const rows = () => [...bal.entries()].filter(([, q]) => q !== 0).map(([key, onHand]) => { const [code, lot, warehouse] = key.split('|'); return { code, lot, expiry: expiryOf.get(k(code, lot)), warehouse, onHand }; });
  const server = createServer(async (req, res) => {
    let body = ''; for await (const ch of req) body += ch;
    let d = {}; try { d = body ? JSON.parse(body) : {}; } catch { d = {}; }
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.split('/').filter(Boolean);
    const send = (s, j) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(j ?? {})); };
    const posInt = (q) => Number.isInteger(q) && q > 0;
    if (req.method === 'POST' && p[0] === 'receipts') {
      if (!posInt(d.qty) || !validDate(d.expiry)) return send(400);
      const e = expiryOf.get(k(d.code, d.lot)); if (e && e !== d.expiry) return send(409);
      expiryOf.set(k(d.code, d.lot), d.expiry); add(d.code, d.lot, d.warehouse, d.qty);
      const m = { id: `m${++seq}`, type: 'receipt', code: d.code, lot: d.lot, expiry: d.expiry, qty: d.qty, warehouse: d.warehouse, effects: [[d.code, d.lot, d.warehouse, d.qty]] };
      moves.set(m.id, m); const { effects, ...v } = m; return send(201, v);
    }
    if (req.method === 'POST' && p[0] === 'issues') {
      if (!posInt(d.qty)) return send(400);
      const t = today();
      const lots = rows().filter((r) => r.code === d.code && r.warehouse === d.warehouse && r.onHand > 0 && r.expiry >= t).sort((a, b) => a.expiry.localeCompare(b.expiry));
      if (lots.reduce((a, r) => a + r.onHand, 0) < d.qty) return send(409);
      let left = d.qty; const picks = [];
      for (const r of lots) { if (!left) break; const q = Math.min(left, r.onHand); picks.push({ lot: r.lot, expiry: r.expiry, qty: q }); left -= q; }
      for (const x of picks) add(d.code, x.lot, d.warehouse, -x.qty);
      const m = { id: `m${++seq}`, type: 'issue', code: d.code, warehouse: d.warehouse, picks, effects: picks.map((x) => [d.code, x.lot, d.warehouse, -x.qty]) };
      moves.set(m.id, m); const { effects, ...v } = m; return send(201, v);
    }
    if (req.method === 'POST' && p[0] === 'transfers') {
      if (!d.lot || !posInt(d.qty)) return send(400);
      if ((bal.get(k(d.code, d.lot, d.from)) ?? 0) < d.qty) return send(409);
      add(d.code, d.lot, d.from, -d.qty); add(d.code, d.lot, d.to, d.qty);
      const m = { id: `m${++seq}`, type: 'transfer', code: d.code, lot: d.lot, expiry: expiryOf.get(k(d.code, d.lot)), qty: d.qty, from: d.from, to: d.to, effects: [[d.code, d.lot, d.from, -d.qty], [d.code, d.lot, d.to, d.qty]] };
      moves.set(m.id, m); const { effects, ...v } = m; return send(201, v);
    }
    if (req.method === 'GET' && p[0] === 'stock' && p.length === 1) {
      const code = url.searchParams.get('code'), wh = url.searchParams.get('warehouse');
      return send(200, { items: rows().filter((r) => (!code || r.code === code) && (!wh || r.warehouse === wh)) });
    }
    if (req.method === 'GET' && p[0] === 'stock' && p[1] === 'expiring') {
      const t = today(), until = addDays(t, Number(url.searchParams.get('days') ?? 0));
      return send(200, { items: rows().filter((r) => r.onHand > 0 && r.expiry >= t && r.expiry <= until) });
    }
    if (p[0] === 'movements') {
      const m = moves.get(p[1]);
      if (p.length === 2) {
        if (['PUT', 'PATCH', 'DELETE'].includes(req.method)) return send(405);
        if (!m) return send(404);
        const { effects, ...v } = m; return send(200, v);
      }
      if (p[2] === 'reverse' && req.method === 'POST') {
        if (!m) return send(404);
        if (m.reversedBy) return send(409);
        for (const [c, l, w, q] of m.effects) add(c, l, w, -q);
        const r = { id: `m${++seq}`, type: 'reversal', reverses: m.id, effects: m.effects.map(([c, l, w, q]) => [c, l, w, -q]) };
        moves.set(r.id, r); m.reversedBy = r.id; return send(201, { id: r.id, type: r.type, reverses: r.reverses });
      }
    }
    return send(404);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

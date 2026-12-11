// Minimal in-memory implementation of tasks/stock-transfer-in-transit (B05), used only to test acceptance.mjs itself.
// opts.ignoreIdempotency: ship replays move stock again (the bug acceptance must catch).
import { createServer } from 'node:http';

export function startTransferReference(port = 0, opts = {}) {
  const bal = new Map();       // branch|sku|lot -> qty
  const transfers = new Map(); // no -> transfer
  const docs = new Map();      // no -> [document]
  const shipped = new Map();   // idempotency key -> response body
  let seq = 0;
  const k = (...a) => a.join('|');
  const add = (b, sku, lot, q) => bal.set(k(b, sku, lot ?? ''), (bal.get(k(b, sku, lot ?? '')) ?? 0) + q);
  const has = (b, sku, lot) => bal.get(k(b, sku, lot ?? '')) ?? 0;
  const posInt = (q) => Number.isInteger(q) && q > 0;
  const issue = (t, step, branch, leg, lines) => {
    const list = docs.get(t.no);
    const n = list.filter((d) => d.step === step).length + 1;
    list.push({ docKey: `${t.no}:${step}:${n}`, step, branch, leg, lines });
  };
  const close = (t) => { if (t.lines.every((l) => l.inTransit === 0)) t.status = 'closed'; };
  const server = createServer(async (req, res) => {
    let body = ''; for await (const ch of req) body += ch;
    let d = {}; try { d = body ? JSON.parse(body) : {}; } catch { d = {}; }
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
    const send = (s, j) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(j ?? {})); };
    const t = p[0] === 'transfers' && p[1] ? transfers.get(p[1]) : undefined;
    if (req.method === 'POST' && p[0] === 'receipts') {
      if (!posInt(d.qty)) return send(400);
      add(d.branch, d.sku, d.lot, d.qty);
      return send(201, { id: `r${++seq}`, branch: d.branch, sku: d.sku, lot: d.lot ?? null, qty: d.qty });
    }
    if (req.method === 'POST' && p[0] === 'transfers' && p.length === 1) {
      if (d.from === d.to || !Array.isArray(d.lines) || !d.lines.length || !d.lines.every((l) => posInt(l.qty))) return send(400);
      if (transfers.has(d.no)) return send(409);
      const nt = { no: d.no, from: d.from, to: d.to, date: d.date, status: 'draft',
        lines: d.lines.map((l) => ({ line: l.line, sku: l.sku, lot: l.lot ?? null, qty: l.qty, shipped: 0, received: 0, returned: 0, inTransit: 0 })) };
      transfers.set(d.no, nt); docs.set(d.no, []);
      return send(201, nt);
    }
    if (p[0] === 'transfers' && p[2] === 'documents' && p[3]) return send(405);
    if (p[0] === 'transfers' && p[1] && !t) return send(404);
    if (req.method === 'POST' && p[2] === 'ship') {
      const ik = req.headers['idempotency-key'];
      if (!ik) return send(400);
      if (shipped.has(ik) && !opts.ignoreIdempotency) return send(200, shipped.get(ik));
      if (t.status !== 'draft' && !opts.ignoreIdempotency) return send(409);
      if (!t.lines.every((l) => has(t.from, l.sku, l.lot) >= l.qty)) return send(409);
      for (const l of t.lines) { add(t.from, l.sku, l.lot, -l.qty); l.shipped += l.qty; l.inTransit += l.qty; }
      t.status = 'shipped';
      issue(t, 'ship', t.from, 'out', t.lines.map((l) => ({ sku: l.sku, lot: l.lot, qty: l.qty })));
      const out = structuredClone(t); shipped.set(ik, out);
      return send(200, out);
    }
    if (req.method === 'POST' && p[2] === 'receive') {
      if (t.status !== 'shipped') return send(409);
      const want = new Map((d.lines ?? []).map((x) => [x.line, x.qty]));
      if (![...want].every(([line, q]) => posInt(q) && (t.lines.find((l) => l.line === line)?.inTransit ?? -1) >= q)) return send(409);
      const lines = [];
      for (const l of t.lines) { const q = want.get(l.line); if (!q) continue; add(t.to, l.sku, l.lot, q); l.received += q; l.inTransit -= q; lines.push({ sku: l.sku, lot: l.lot, qty: q }); }
      issue(t, 'receive', t.to, 'in', lines); close(t);
      return send(200, t);
    }
    if (req.method === 'POST' && p[2] === 'return') {
      if (t.status !== 'shipped') return send(409);
      const lines = [];
      for (const l of t.lines) if (l.inTransit > 0) { add(t.from, l.sku, l.lot, l.inTransit); lines.push({ sku: l.sku, lot: l.lot, qty: l.inTransit }); l.returned += l.inTransit; l.inTransit = 0; }
      if (lines.length) issue(t, 'return', t.from, 'in', lines);
      close(t);
      return send(200, t);
    }
    if (req.method === 'GET' && p[0] === 'transfers' && p[2] === 'documents') return send(200, { items: docs.get(t.no) });
    if (req.method === 'GET' && p[0] === 'transfers' && t) return send(200, t);
    if (req.method === 'GET' && p[0] === 'stock' && p[1] === 'in-transit') {
      const sku = url.searchParams.get('sku');
      const items = [...transfers.values()].flatMap((x) => x.lines.filter((l) => l.inTransit > 0 && (!sku || l.sku === sku)).map((l) => ({ no: x.no, sku: l.sku, lot: l.lot, qty: l.inTransit })));
      return send(200, { items });
    }
    if (req.method === 'GET' && p[0] === 'stock') {
      const br = url.searchParams.get('branch'), sku = url.searchParams.get('sku');
      const items = [...bal.entries()].filter(([, q]) => q !== 0).map(([key, onHand]) => { const [branch, s, lot] = key.split('|'); return { branch, sku: s, lot: lot || null, onHand }; })
        .filter((i) => (!br || i.branch === br) && (!sku || i.sku === sku));
      return send(200, { items });
    }
    return send(404);
  });
  return new Promise((r) => server.listen(port, '127.0.0.1', () => r(server)));
}

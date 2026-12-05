// Minimal in-memory implementation of tasks/pos-simple (B01), used only to test acceptance.mjs itself.
import { createServer } from 'node:http';

export function startPosReference(port = 0) {
  const products = new Map(), sales = new Map();
  let seq = 0;
  const VAT = [0, 5, 8, 10];
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const ch of req) body += ch;
    let data = {};
    try { data = body ? JSON.parse(body) : {}; } catch { data = {}; }
    const role = req.headers['x-role'];
    const manager = role === 'manager';
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.split('/').filter(Boolean);
    const send = (s, j) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(j ?? {})); };
    const view = (x) => ({ ...x });
    if (p[0] === 'products') {
      if (p.length === 1 && req.method === 'POST') {
        if (!manager) return send(403);
        if (!VAT.includes(data.vatRate) || !(Number.isInteger(data.price) && data.price >= 0)) return send(400);
        if (products.has(data.code)) return send(409);
        const x = { code: data.code, name: data.name, unit: data.unit, price: data.price, vatRate: data.vatRate, allowNegative: !!data.allowNegative, onHand: 0 };
        products.set(x.code, x); return send(201, view(x));
      }
      const x = products.get(p[1]);
      if (!x) return send(404);
      if (req.method === 'GET') return send(200, view(x));
      if (req.method === 'PATCH') { if (!manager) return send(403); x.price = data.price; return send(200, view(x)); }
      return send(405);
    }
    if (p[0] === 'stock' && p[1] === 'receipts' && req.method === 'POST') {
      if (!manager) return send(403);
      const x = products.get(data.code); if (!x) return send(404);
      x.onHand += data.qty; return send(201, { id: `r${++seq}`, code: x.code, qty: data.qty });
    }
    if (p[0] === 'sales') {
      if (p.length === 1 && req.method === 'POST') {
        if (!['cash', 'bank'].includes(data.payment) || !Array.isArray(data.lines) || !data.lines.length || data.lines.some((l) => !(l.qty > 0))) return send(400);
        for (const l of data.lines) if (!products.has(l.code)) return send(404);
        const need = new Map(); for (const l of data.lines) need.set(l.code, (need.get(l.code) ?? 0) + l.qty);
        for (const [code, q] of need) { const x = products.get(code); if (!x.allowNegative && x.onHand < q) return send(409); }
        const lines = data.lines.map((l) => { const x = products.get(l.code); return { code: l.code, qty: l.qty, unitPrice: x.price, lineTotal: x.price * l.qty }; });
        for (const l of lines) products.get(l.code).onHand -= l.qty;
        const s = { id: `s${++seq}`, status: 'completed', payment: data.payment, lines, total: lines.reduce((a, l) => a + l.lineTotal, 0) };
        sales.set(s.id, s); return send(201, s);
      }
      const s = sales.get(p[1]);
      if (p.length === 2) {
        if (['PUT', 'PATCH', 'DELETE'].includes(req.method)) return send(405);
        if (!s) return send(404);
        return send(200, s);
      }
      if (p[2] === 'cancel' && req.method === 'POST') {
        if (!s) return send(404);
        if (!manager) return send(403);
        if (s.status === 'cancelled') return send(409);
        for (const l of s.lines) products.get(l.code).onHand += l.qty;
        s.status = 'cancelled';
        return send(201, { id: `c${++seq}`, saleId: s.id });
      }
    }
    return send(404);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

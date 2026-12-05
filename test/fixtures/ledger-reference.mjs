// Minimal in-memory implementation of tasks/pos-to-ledger (B03), used only to test acceptance.mjs itself.
// opts.hardcodeRevenue: a deliberately broken variant that ignores the revenue mapping (posts to 5111 always).
import { createServer } from 'node:http';

const CHART = [['1111', 'Cash on hand (VND)'], ['1121', 'Bank deposits (VND)'], ['1561', 'Goods — purchase price'], ['331', 'Payables to suppliers'],
  ['33311', 'Output VAT'], ['5111', 'Revenue from sale of goods'], ['5118', 'Other revenue'], ['632', 'Cost of goods sold']];

export function startLedgerReference(port = 0, opts = {}) {
  const chart = new Set(CHART.map(([a]) => a));
  const map = { cash: '1111', bank: '1121', revenue: '5111', vatOutput: '33311', cogs: '632', inventory: '1561', payable: '331' };
  const products = new Map(), sales = new Map(), journals = [];
  let seq = 0;
  const post = (ref, kind, lines, extra = {}) => { const j = { id: `j${++seq}`, ref, kind, ...extra, lines }; journals.push(j); return j; };
  const server = createServer(async (req, res) => {
    let body = ''; for await (const ch of req) body += ch;
    let d = {}; try { d = body ? JSON.parse(body) : {}; } catch { d = {}; }
    const role = req.headers['x-role'];
    const url = new URL(req.url, 'http://x');
    const p = url.pathname.split('/').filter(Boolean);
    const send = (s, j) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(j ?? {})); };
    if (p[0] === 'accounts' && req.method === 'GET') return send(200, { items: CHART.map(([account, label]) => ({ account, label })) });
    if (p[0] === 'config' && p[1] === 'accounts') {
      if (req.method === 'GET') return send(200, map);
      if (req.method === 'PUT') {
        if (role !== 'accountant') return send(403);
        for (const [k, v] of Object.entries(d)) if (!(k in map) || !chart.has(v)) return send(400);
        Object.assign(map, d); return send(200, map);
      }
    }
    if (p[0] === 'products') {
      if (p.length === 1 && req.method === 'POST') {
        if (role !== 'accountant') return send(403);
        if (![0, 5, 8, 10].includes(d.vatRate)) return send(400);
        if (products.has(d.code)) return send(409);
        const x = { code: d.code, name: d.name, vatRate: d.vatRate, onHand: 0, value: 0 }; products.set(x.code, x); return send(201, { ...x });
      }
      const x = products.get(p[1]); if (!x) return send(404);
      return send(200, { code: x.code, name: x.name, vatRate: x.vatRate, onHand: x.onHand, avgCost: x.onHand ? Math.round(x.value / x.onHand) : 0 });
    }
    if (p[0] === 'purchases' && req.method === 'POST') {
      if (role !== 'accountant') return send(403);
      const x = products.get(d.code); if (!x) return send(404);
      const amt = d.qty * d.unitCost; x.onHand += d.qty; x.value += amt;
      const j = post(`P${seq + 1}`, 'purchase', [{ account: map.inventory, debit: amt, credit: 0 }, { account: map.payable, debit: 0, credit: amt }]);
      return send(201, { id: `p${seq}`, journalId: j.id });
    }
    if (p[0] === 'sales' && p.length === 1 && req.method === 'POST') {
      if (!d.saleId || !['cash', 'bank'].includes(d.payment) || !Array.isArray(d.lines) || !d.lines.length) return send(400);
      if (sales.has(d.saleId)) return send(409);
      for (const l of d.lines) { const x = products.get(l.code); if (!x) return send(404); if (x.onHand < l.qty) return send(409); }
      let gross = 0, net = 0, vat = 0, cogs = 0; const costs = [];
      for (const l of d.lines) {
        const x = products.get(l.code); const g = l.qty * l.unitPrice; const n = Math.round(g * 100 / (100 + x.vatRate));
        gross += g; net += n; vat += g - n;
        const avg = x.value / x.onHand; const c = Math.round(l.qty * avg); cogs += c; costs.push([x, l.qty, c]);
      }
      for (const [x, q, c] of costs) { x.onHand -= q; x.value -= c; }
      const revenue = opts.hardcodeRevenue ? '5111' : map.revenue;
      const j = post(d.saleId, 'sale', [
        { account: d.payment === 'cash' ? map.cash : map.bank, debit: gross, credit: 0 }, { account: revenue, debit: 0, credit: net },
        { account: map.vatOutput, debit: 0, credit: vat }, { account: map.cogs, debit: cogs, credit: 0 }, { account: map.inventory, debit: 0, credit: cogs }]);
      sales.set(d.saleId, { journal: j, costs: costs.map(([x, q, c]) => [x.code, q, c]), refunded: false });
      return send(201, { saleId: d.saleId, journalId: j.id });
    }
    if (p[0] === 'sales' && p[2] === 'refund' && req.method === 'POST') {
      const s = sales.get(p[1]); if (!s) return send(404);
      if (s.refunded) return send(409);
      for (const [code, q, c] of s.costs) { const x = products.get(code); x.onHand += q; x.value += c; }
      const j = post(p[1], 'refund', s.journal.lines.map((l) => ({ account: l.account, debit: l.credit, credit: l.debit })), { reverses: s.journal.id });
      s.refunded = true; return send(201, { refundId: `r${seq}`, journalId: j.id, reverses: s.journal.id });
    }
    if (p[0] === 'journals') {
      if (p.length === 2 && ['PUT', 'PATCH', 'DELETE'].includes(req.method)) return send(405);
      if (p.length === 1 && req.method === 'GET') { const ref = url.searchParams.get('ref'); return send(200, { items: journals.filter((j) => !ref || j.ref === ref) }); }
    }
    if (p[0] === 'trial-balance' && req.method === 'GET') {
      const t = new Map();
      for (const j of journals) for (const l of j.lines) { const r = t.get(l.account) ?? { account: l.account, debit: 0, credit: 0 }; r.debit += l.debit; r.credit += l.credit; t.set(l.account, r); }
      const rows = [...t.values()];
      return send(200, { rows, totalDebit: rows.reduce((a, r) => a + r.debit, 0), totalCredit: rows.reduce((a, r) => a + r.credit, 0) });
    }
    return send(404);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

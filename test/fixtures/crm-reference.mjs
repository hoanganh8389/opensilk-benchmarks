// Minimal in-memory implementation of tasks/crm-contacts, used only to test acceptance.mjs itself.
import { createServer } from 'node:http';

export function startReference(port = 0) {
  const contacts = new Map(), alias = new Map(), touches = [];
  let seq = 0;
  const normPhone = (p) => { let d = p.replace(/\D/g, ''); if (d.startsWith('84')) d = '0' + d.slice(2); return d; };
  const resolve = (id) => { while (alias.has(id)) id = alias.get(id); return contacts.get(id); };
  const find = (phones, emails) => [...contacts.values()].find((c) => c.phones.some((p) => phones.includes(p)) || c.emails.some((e) => emails.includes(e)));
  const server = createServer(async (req, res) => {
    let body = '';
    for await (const ch of req) body += ch;
    const data = body ? JSON.parse(body) : {};
    const url = new URL(req.url, 'http://x');
    const send = (s, j) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(j ?? {})); };
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts[0] !== 'contacts') return send(404);
    if (parts.length === 1 && req.method === 'POST') {
      const phones = (data.phones ?? []).map(normPhone), emails = (data.emails ?? []).map((e) => e.toLowerCase());
      const hit = find(phones, emails);
      if (hit) return send(200, hit);
      const c = { id: `c${++seq}`, name: data.name, phones, emails };
      contacts.set(c.id, c);
      return send(201, c);
    }
    if (parts.length === 1 && req.method === 'GET') {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      return send(200, { items: [...contacts.values()].filter((c) => [c.name, ...c.phones, ...c.emails].some((s) => s.toLowerCase().includes(q))) });
    }
    if (parts[1] === 'merge' && req.method === 'POST') {
      const w = resolve(data.winnerId), l = resolve(data.loserId);
      w.phones.push(...l.phones); w.emails.push(...l.emails);
      for (const t of touches) if (t.contactId === l.id) t.contactId = w.id;
      contacts.delete(l.id); alias.set(l.id, w.id);
      return send(200, w);
    }
    const c = resolve(parts[1]);
    if (!c) return send(404);
    if (parts.length === 2) return send(200, c);
    if (parts[2] === 'touches' && parts.length === 3 && req.method === 'POST') {
      const t = { id: `t${++seq}`, contactId: c.id, ...data, at: new Date().toISOString(), n: seq };
      touches.push(t);
      return send(201, t);
    }
    if (parts[2] === 'touches' && parts.length === 3) return send(200, { items: touches.filter((t) => t.contactId === c.id).sort((a, b) => b.n - a.n) });
    if (parts[2] === 'touches') return send(405);
    send(404);
  });
  return new Promise((r) => server.listen(port, () => r(server)));
}

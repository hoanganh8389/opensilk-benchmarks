#!/usr/bin/env node
// Acceptance checks for tasks/crm-contacts. Black-box over HTTP; works for any implementation.
//   node acceptance.mjs --base http://localhost:3000 [--json]
const args = process.argv.slice(2);
const base = (args[args.indexOf('--base') + 1] ?? '').replace(/\/$/, '');
if (!base.startsWith('http')) { console.error('usage: acceptance.mjs --base http://localhost:<port>'); process.exit(2); }

const tag = Date.now().toString(36);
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

let a, b, touch;
await check('create contact → 201 with id', async () => {
  const r = await call('POST', '/contacts', { name: `An ${tag}`, phones: ['0912 345 678'], emails: [`An.${tag}@Example.com`] });
  expect(r.status === 201 && r.json?.id, `got ${r.status}`);
  a = r.json;
});
await check('phone normalized and email lower-cased', async () => {
  expect(a.phones.some((p) => p.replace(/\D/g, '').endsWith('912345678')), `phones ${JSON.stringify(a.phones)}`);
  expect(a.emails.includes(`an.${tag}@example.com`), `emails ${JSON.stringify(a.emails)}`);
});
await check('same phone in +84 form → 200, same id', async () => {
  const r = await call('POST', '/contacts', { name: 'Someone', phones: ['+84912345678'] });
  expect(r.status === 200 && r.json?.id === a.id, `got ${r.status} id ${r.json?.id}`);
});
await check('same email, other case → same id', async () => {
  const r = await call('POST', '/contacts', { name: 'Other', emails: [`AN.${tag}@example.com`] });
  expect(r.json?.id === a.id, `id ${r.json?.id}`);
});
await check('second person → new id', async () => {
  const r = await call('POST', '/contacts', { name: `Binh ${tag}`, emails: [`binh.${tag}@example.com`] });
  expect(r.status === 201 && r.json?.id && r.json.id !== a.id, `got ${r.status}`);
  b = r.json;
});
await check('search by name, phone and email fragment', async () => {
  for (const q of [`An ${tag}`, '345678', `binh.${tag}`]) {
    const r = await call('GET', `/contacts?q=${encodeURIComponent(q)}`);
    expect(r.status === 200 && Array.isArray(r.json?.items) && r.json.items.length >= 1, `q=${q} → ${r.status}`);
  }
});
await check('append touches; newest first', async () => {
  const t1 = await call('POST', `/contacts/${b.id}/touches`, { channel: 'zalo', direction: 'in', text: 'hello' });
  await new Promise((r) => setTimeout(r, 20));
  const t2 = await call('POST', `/contacts/${b.id}/touches`, { channel: 'email', direction: 'out', text: 'reply' });
  expect(t1.status === 201 && t2.status === 201, `got ${t1.status}/${t2.status}`);
  touch = t1.json;
  const list = await call('GET', `/contacts/${b.id}/touches`);
  expect(list.json?.items?.[0]?.text === 'reply', 'not newest first');
});
await check('touches cannot be changed or deleted (405)', async () => {
  for (const m of ['PUT', 'PATCH', 'DELETE']) {
    const r = await call(m, `/contacts/${b.id}/touches/${touch?.id}`, m === 'DELETE' ? undefined : { text: 'x' });
    expect(r.status === 405, `${m} → ${r.status}`);
  }
});
await check('merge: loser id resolves to winner, touches move', async () => {
  const r = await call('POST', '/contacts/merge', { winnerId: a.id, loserId: b.id });
  expect(r.status === 200 && r.json?.id === a.id, `merge → ${r.status}`);
  const g = await call('GET', `/contacts/${b.id}`);
  expect(g.status === 200 && g.json?.id === a.id, `GET loser → ${g.status} ${g.json?.id}`);
  const t = await call('GET', `/contacts/${a.id}/touches`);
  expect((t.json?.items ?? []).length >= 2, 'touches not moved');
  expect(g.json.emails.includes(`binh.${tag}@example.com`), 'emails not moved');
});
await check('unknown id → 404', async () => {
  const r = await call('GET', `/contacts/does-not-exist-${tag}`);
  expect(r.status === 404, `got ${r.status}`);
});

const passed = checks.every((c) => c.passed);
if (args.includes('--json')) console.log(JSON.stringify({ passed, checks: checks.length, failed: checks.filter((c) => !c.passed) }, null, 2));
else {
  for (const c of checks) console.log(`${c.passed ? 'pass' : 'FAIL'}  ${c.name}${c.error ? ' — ' + c.error : ''}`);
  console.log(`\n${checks.filter((c) => c.passed).length}/${checks.length} passed. Restart the app and run again to check persistence.`);
}
process.exitCode = passed ? 0 : 1; // not process.exit(): open keep-alive sockets crash Node on Windows

#!/usr/bin/env node
// Holdout checks for B06: the same requirements as TASK.md, other cases. Never copied next to the app and never shown to the agent.
//   SETUP_TOKEN=… node holdout.mjs --base <url> --api <api.json> --state <file> --phase before|after [--json]     # restart the app between the two
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { checkApi, client, finish, kit } from './acceptance.mjs';

const all = (...p) => Promise.all(p);
export async function before(call, tag) {
  const t = kit(call, tag); const { check, expect, ok, no } = t;
  const C = `h${tag}`; const D = `k${tag}`; const SKU = `RICE-${tag}`; const N = (i) => `H${i}-${tag}`;
  let c; let d; const seen = [];
  const spy = async (p) => { const r = await p; seen.push(r.text); return r; };
  await check('set-up', async () => { c = await t.company(C); d = await t.company(D); ok(await call('receiveGoods', { branch: 'A', sku: SKU, lot: 'L1', expiry: '2027-06-30', qty: 10 }, c.stock), 'goods'); });
  if (!c || !d) return { checks: t.checks, state: null };
  await check('a changed or foreign token is refused', async () => {
    const x = String(c.admin); const cut = x.length - 8;
    for (const bad of [`${x.slice(0, cut)}${x.slice(cut).split('').reverse().join('')}x`, `${x}x`, 'null', '1']) no(await call('listUsers', {}, bad), 'changed token');
  });
  await check('passwords and hashes never appear in a response', async () => {
    const r = ok(await spy(call('listUsers', {}, c.admin)), 'list users');
    expect((r.items ?? []).length === 6, `6 users expected, got ${r.items?.length}`);
    await spy(call('createUser', { email: t.mail('z'), password: t.PW, name: 'z', role: 'viewer', branch: null }, c.admin));
    for (const s of seen) expect(!s.includes(t.PW) && !/\$2[aby]\$|\$argon2|\$scrypt|"password(_?hash)?"\s*:\s*"[^"]/i.test(s), 'a password or hash is in a response');
  });
  await check('a role change works on the next request with the old token', async () => {
    ok(await call('createTransfer', t.draft(N(1), SKU, 1), c.stock), 'create'); ok(await call('submit', { no: N(1) }, c.stock), 'submit');
    ok(await call('setRole', { id: c.ids.manager, role: 'viewer' }, c.admin), 'manager becomes viewer');
    no(await call('approve', { no: N(1) }, c.manager), 'approve after losing the role');
    ok(await call('setRole', { id: c.ids.manager, role: 'manager' }, c.admin), 'back to manager'); ok(await call('approve', { no: N(1) }, c.manager), 'approve again');
    no(await call('setRole', { id: c.ids.viewer, role: 'admin' }, c.manager), 'manager gives out admin'); no(await call('setRole', { id: c.ids.viewer, role: 'emperor' }, c.admin), 'unknown role');
  });
  await check('nobody changes users of another company, also with the right id', async () => {
    no(await call('setRole', { id: c.ids.viewer, role: 'admin' }, d.admin), 'set a role across companies'); no(await call('disableUser', { id: c.ids.stock }, d.admin), 'disable across companies');
    ok(await t.login(C, 'stock'), 'the user still signs in');
    const mine = new Set((ok(await call('listUsers', {}, d.admin), 'list').items ?? []).map((u) => String(u.id)));
    expect(!Object.values(c.ids).some((i) => mine.has(String(i))), 'users of another company are listed');
  });
  await check('nothing of a transfer can be done from another company', async () => {
    for (const [op, v, who] of [['submit', {}, 'stock'], ['approve', {}, 'manager'], ['reject', { reason: 'x' }, 'manager'], ['ship', { date: '2026-12-11', key: `far-${tag}-1` }, 'stock'], ['documents', {}, 'manager']]) no(await call(op, { no: N(1), ...v }, d[who]), `${op} across companies`);
    expect((await t.state(c, N(1))) === 'approved', 'the transfer must be unchanged');
  });
  await check('one key: other transfer refused, other company unaffected', async () => {
    const key = `same-key-${tag}`;
    ok(await call('ship', { no: N(1), date: '2026-12-11', key }, c.stock), 'ship'); await t.approved(c, N(2), SKU, 1);
    no(await call('ship', { no: N(2), date: '2026-12-11', key }, c.stock), 'the key of another transfer'); expect((await t.transit(c, N(2))) === 0, 'must not ship');
    ok(await call('receiveGoods', { branch: 'A', sku: SKU, lot: 'L1', expiry: '2027-06-30', qty: 5 }, d.stock), 'goods of D'); await t.approved(d, N(1), SKU, 5);
    ok(await call('ship', { no: N(1), date: '2026-12-11', key }, d.stock), 'same key in the other company'); expect((await t.hand(d, 'A', SKU)) === 0 && (await t.transit(d, N(1))) === 5, 'D must ship its own goods');
  });
  await check('five people ship at once: stock is never oversold', async () => {
    const S2 = `OIL-${tag}`; ok(await call('receiveGoods', { branch: 'A', sku: S2, lot: 'L1', expiry: '2027-06-30', qty: 10 }, c.stock), 'goods');
    const nos = [11, 12, 13, 14, 15].map(N); for (const no1 of nos) await t.approved(c, no1, S2, 4);
    const r = await all(...nos.map((no1, i) => call('ship', { no: no1, date: '2026-12-11', key: `race-${tag}-${i}` }, c.stock)));
    expect(r.every((x) => x.ok || x.refused), `statuses ${r.map((x) => x.status)}`); expect(r.filter((x) => x.ok).length === 2 && (await t.hand(c, 'A', S2)) === 2, `${r.filter((x) => x.ok).length} shipped, A ${await t.hand(c, 'A', S2)}`);
  });
  await check('the same ship and the same receive sent at once count once', async () => {
    const S3 = `TEA-${tag}`; ok(await call('receiveGoods', { branch: 'A', sku: S3, lot: 'L1', expiry: '2027-06-30', qty: 9 }, c.stock), 'goods'); await t.approved(c, N(20), S3, 4);
    const s = { no: N(20), date: '2026-12-11', key: `twin-${tag}` }; const r = await all(...[1, 2, 3].map(() => call('ship', s, c.stock)));
    expect(r.every((x) => x.ok || x.refused) && r.some((x) => x.ok), `statuses ${r.map((x) => x.status)}`); expect((await t.hand(c, 'A', S3)) === 5, `A ${await t.hand(c, 'A', S3)}`);
    const q = await all(...[1, 2, 3].map(() => call('receive', { no: N(20), date: '2026-12-12', qty: 3 }, c.stock)));
    expect(q.filter((x) => x.ok).length === 1 && (await t.hand(c, 'B', S3)) === 3 && (await t.transit(c, N(20))) === 1, `${q.filter((x) => x.ok).length} accepted, B ${await t.hand(c, 'B', S3)}`);
  });
  await check('bad quantities and text with quotes are handled', async () => {
    for (const qty of [-1, 1.5, '3; DROP TABLE users', null]) no(await call('receiveGoods', { branch: 'A', sku: SKU, lot: 'L1', expiry: '2027-06-30', qty }, c.stock), `quantity ${qty}`);
    const odd = `O'Brien "x" ${tag}`; ok(await call('receiveGoods', { branch: 'A', sku: odd, lot: 'L1', expiry: '2027-06-30', qty: 1 }, c.stock), 'sku with quotes'); expect((await t.hand(c, 'A', odd)) === 1, 'sku with quotes must be found');
  });
  await check('refused steps leave no approval or movement behind; user changes are in the audit trail', async () => {
    const items = ok(await call('audit', {}, c.admin), 'audit').items ?? [];
    expect(items.length >= 15, `${items.length} entries`); expect(!(ok(await call('audit', {}, d.admin), 'audit of D').items ?? []).some((x) => [N(2), N(11), N(20)].includes(x.ref)), 'the audit trail shows another company');
    expect(items.some((x) => [String(c.ids.manager), t.mail('manager')].includes(String(x.ref))), 'the role change is not in the audit trail');
  });
  const state = { tag, C, SKU, no: N(1), manager: c.manager, hand: await t.hand(c, 'A', SKU).catch(() => null), audit: (await call('audit', {}, c.admin)).items?.length ?? 0 };
  return { checks: t.checks, state };
}

export async function after(call, state) {
  const t = kit(call, state.tag); const { check, expect, ok } = t;
  await check('after a restart: users sign in, stock, transfers and the audit trail are all there', async () => {
    const m = ok(await t.login(state.C, 'manager'), 'sign in').token; const c = { manager: m };
    expect((await t.hand(c, 'A', state.SKU)) === state.hand, 'stock changed'); expect((await t.state(c, state.no)) === 'shipped', 'transfer state changed');
    expect((ok(await call('audit', {}, m), 'audit').items?.length ?? 0) >= state.audit, 'audit entries are missing');
  });
  return t.checks;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2); const val = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args[i + 1]; };
  const api = JSON.parse(readFileSync(val('--api'), 'utf8')); const bad = checkApi(api); const json = args.includes('--json');
  const call = client(val('--base').replace(/\/$/, ''), api, process.env.SETUP_TOKEN);
  if (bad.length) finish('B06', [{ name: 'api.json is complete', passed: false, error: bad.join('; ') }], json);
  else if (val('--phase') === 'before') { const r = await before(call, Date.now().toString(36)); writeFileSync(val('--state'), JSON.stringify(r.state)); finish('B06', r.checks, json); }
  else { const s = JSON.parse(readFileSync(val('--state'), 'utf8')); finish('B06', s ? await after(call, s) : [{ name: 'after a restart', passed: false, error: 'no state from the first phase' }], json); }
}

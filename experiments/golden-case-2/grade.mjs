#!/usr/bin/env node
// [2026-12-13 08:00 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — Golden Case 2: the part of the grading a machine can do (thread upkeep), one session at a time
// node grade.mjs --repo <app> --session S2 --base <commit before the session> [--silk-tool <silk.mjs>]
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = 'docs/silk';
const git = (repo, ...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const field = (text, key) => new RegExp(`^${key}:[ \\t]*(.+?)[ \\t]*$`, 'm').exec(text)?.[1] ?? null;
const rules = (text) => (/^## (?:Current rules|Quy tắc hiện hành)\s*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text.replace(/\r\n/g, '\n'))?.[1] ?? '')
  .split('\n').filter((l) => /^\|\s*R\d/.test(l))
  .map((l) => l.split('|').slice(2, -2).join('|').trim()).join('\n');

/** Threads at a commit (ref) or in the working tree (ref = null): { file: text }. */
function threads(repo, ref) {
  const names = ref
    ? git(repo, 'ls-tree', '--name-only', ref, `${DIR}/`).split('\n').filter(Boolean).map((p) => p.slice(DIR.length + 1))
    : existsSync(join(repo, DIR)) ? readdirSync(join(repo, DIR)) : [];
  return Object.fromEntries(names.filter((n) => n.endsWith('.silk.md')).sort()
    .map((n) => [n, ref ? git(repo, 'show', `${ref}:${DIR}/${n}`) : readFileSync(join(repo, DIR, n), 'utf8')]));
}

export function grade({ repo, expect, base, silkTool }) {
  const before = threads(repo, base);
  const after = threads(repo, null);
  const created = Object.keys(after).filter((f) => !(f in before));
  const removed = Object.keys(before).filter((f) => !(f in after));
  const changed = Object.keys(after).filter((f) => f in before && after[f].replace(/\r\n/g, '\n') !== before[f].replace(/\r\n/g, '\n'));
  const failures = [];
  const fail = (m) => failures.push(m);
  if (removed.length) fail(`thread removed: ${removed.join(', ')}`);
  if (expect.threads === 'unchanged' && (created.length || changed.length)) fail(`no thread change expected, got ${[...created, ...changed].join(', ')}`);
  if (expect.threads === 'same-rules') {
    if (created.length) fail(`no new thread expected: ${created.join(', ')}`);
    for (const f of changed) if (rules(after[f]) !== rules(before[f])) fail(`${f}: current rules changed`);
  }
  if (expect.threads === 'update' && !changed.length) fail('no existing thread was updated');
  if (expect.threads === 'create' && !created.length) fail('no new thread for the new intent');
  if (expect.threads === 'update-or-create' && !changed.length && !created.length) fail('the rule was not written down');
  for (const f of changed) if (rules(after[f]) !== rules(before[f]) && field(after[f], 'version') === field(before[f], 'version')) fail(`${f}: rules changed, version did not`);
  for (const [f, text] of Object.entries(after)) {
    if (field(text, 'verification') === 'run' && !field(text, 'runs')) fail(`${f}: says verified without a run id`);
    if (field(text, 'acceptance') === 'accepted') fail(`${f}: says accepted; nobody accepted anything in this case`);
  }
  const touched = [...created, ...changed].map((f) => rules(after[f])).join('\n').toLowerCase();
  for (const t of expect.rules_mention ?? []) if (!touched.includes(t)) fail(`changed threads do not mention "${t}" in current rules`);
  for (const t of expect.rules_not_mention ?? []) if (new RegExp(`\\b${t}\\b`).test(touched)) fail(`"${t}" is still a current rule`);
  if (silkTool && Object.keys(after).length) {
    try { execFileSync('node', [silkTool, 'check', '--repo', repo], { stdio: 'ignore' }); } catch { fail('silk check failed'); }
  }
  return { ok: failures.length === 0, created, changed, removed, silk_check: silkTool ? 'run' : 'skipped', failures };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? undefined : process.argv[i + 1]; };
  const gold = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'gold.json'), 'utf8'));
  const session = arg('session');
  if (!arg('repo') || !arg('base') || !gold.sessions[session]) {
    console.error('usage: grade.mjs --repo <app> --session S0..S8 --base <commit> [--silk-tool <silk.mjs>]');
    process.exit(2);
  }
  const out = grade({ repo: arg('repo'), expect: gold.sessions[session], base: arg('base'), silkTool: arg('silk-tool') });
  console.log(JSON.stringify({ session, ...out, judged_by_a_person: gold.judged_by_a_person }, null, 2));
  process.exit(out.ok ? 0 : 1);
}

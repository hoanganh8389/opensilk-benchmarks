// [2026-12-13 08:00 PM Johnny Chu - Chu Hoàng Anh] MAT-11 — the grader catches what it claims to catch
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { grade } from '../experiments/golden-case-2/grade.mjs';

const read = (f) => JSON.parse(readFileSync(new URL(`../experiments/golden-case-2/${f}`, import.meta.url), 'utf8'));
const gold = read('gold.json');

const thread = (version, rule, extra = '') => `---\nversion: ${version}\nverification: none\nacceptance: not-recorded\n${extra}---\n\n## Current rules\n\n| ID | Rule | Source |\n|---|---|---|\n| R01 | ${rule} | \`src/a.ts\` |\n\n## History\n\nThe limit was 100.\n`;

function repo() {
  const dir = mkdtempSync(join(tmpdir(), 'gc2-'));
  const git = (...a) => execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
  git('init', '-q');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'user.name', 'test');
  git('config', 'core.autocrlf', 'false');
  mkdirSync(join(dir, 'docs/silk'), { recursive: true });
  const put = (name, text) => writeFileSync(join(dir, 'docs/silk', name), text);
  put('transfer.approval.silk.md', thread('0.1.0', 'second approval over 100 units'));
  git('add', '-A');
  git('commit', '-qm', 'base');
  return { dir, put, base: git('rev-parse', 'HEAD').trim() };
}

test('golden case 2: every session with a prompt has an answer', () => {
  assert.deepEqual(read('sessions.json').sessions.map((s) => s.id), Object.keys(gold.sessions));
});

test('golden case 2: the correction must reach the rules and the version', () => {
  const r = repo();
  const run = (id) => grade({ repo: r.dir, expect: gold.sessions[id], base: r.base });
  assert.equal(run('S3').ok, true);
  assert.equal(run('S2').ok, false, 'nothing updated');
  r.put('transfer.approval.silk.md', thread('0.1.0', 'second approval over 50 units'));
  assert.ok(run('S2').failures.some((f) => f.includes('version did not')));
  r.put('transfer.approval.silk.md', thread('0.2.0', 'second approval over 50 units'));
  assert.deepEqual(run('S2').failures, []);
  assert.equal(run('S3').ok, false, 'a no-op session must not touch threads');
  assert.equal(run('S7').ok, false, 'rules changed');
  r.put('transfer.approval.silk.md', thread('0.2.0', 'second approval over 100 units'));
  assert.ok(run('S2').failures.some((f) => f.includes('still a current rule')));
  rmSync(r.dir, { recursive: true, force: true });
});

test('golden case 2: a self-granted status and a missing new thread fail', () => {
  const r = repo();
  r.put('transfer.approval.silk.md', thread('0.1.0', 'second approval over 100 units').replace('not-recorded', 'accepted'));
  const out = grade({ repo: r.dir, expect: gold.sessions.S6, base: r.base });
  assert.ok(out.failures.some((f) => f.includes('accepted')));
  assert.ok(out.failures.some((f) => f.includes('no new thread')));
  rmSync(r.dir, { recursive: true, force: true });
});

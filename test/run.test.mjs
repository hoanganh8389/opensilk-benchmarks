// SilkBench harness (tools/run.mjs): prompt per cohort, task metadata, outcome classes, and a full run with a fake agent (no tokens spent).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promptFor, timeLimitMinutes, kitOf, classify, buildReceipt, WIN_NATIVE_CRASH } from '../tools/run.mjs';
import { validate } from '../tools/report.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const TASKS = ['crm-contacts', 'pos-simple', 'inventory-lot-expiry', 'pos-to-ledger', 'stock-transfer-in-transit', 'stock-transfer-approval'];

test('prompt per cohort: base for A / D, base + kit line for C, base + core line for B; every base prompt has the start convention', () => {
  for (const t of TASKS) {
    const md = read(`tasks/${t}/PROMPT.md`);
    const base = promptFor(md, 'baseline');
    assert.match(base, /npm start.*PORT environment variable/s, `${t}: start convention`);
    assert.equal(promptFor(md, 'discovery'), base, `${t}: discovery gets the base prompt only`);
    assert.match(promptFor(md, 'opensilk'), /kit is cloned at \.\.\/opensilk-/, `${t}: kit line`);
    assert.ok(promptFor(md, 'opensilk').startsWith(base));
  }
  for (const t of ['pos-simple', 'inventory-lot-expiry', 'pos-to-ledger', 'stock-transfer-in-transit', 'stock-transfer-approval']) assert.match(promptFor(read(`tasks/${t}/PROMPT.md`), 'opensilk-core'), /OpenSilk core is cloned at \.\.\/open-silk/);
  assert.throws(() => promptFor(read('tasks/crm-contacts/PROMPT.md'), 'opensilk-core'), /no line for arm opensilk-core/, 'no silent fallback when a cohort line is missing');
});

test('task metadata: time limit and kit come from TASK.md', () => {
  assert.equal(timeLimitMinutes(read('tasks/pos-to-ledger/TASK.md')), 120);
  assert.equal(timeLimitMinutes(read('tasks/pos-simple/TASK.md')), 90);
  assert.deepEqual(kitOf(read('tasks/pos-to-ledger/TASK.md')), { name: 'opensilk-accounting-kit', url: 'https://github.com/hoanganh8389/opensilk-accounting-kit' });
});

test('outcome classes: Windows native crash ⇒ invalid with reason; timeout; app not started ⇒ failed; acceptance decides otherwise', () => {
  const ok = { checks: 14, failed: [] }, bad = { checks: 14, failed: ['x'] };
  assert.equal(classify({ agentExit: WIN_NATIVE_CRASH }).outcome, 'invalid');
  assert.match(classify({ agentExit: 0, appStarted: true, acceptance: ok, acceptanceExit: WIN_NATIVE_CRASH }).invalid_reason, /acceptance process/);
  assert.equal(classify({ agentTimedOut: true, agentExit: null }).outcome, 'timeout');
  assert.equal(classify({ agentExit: 0, appStarted: false }).outcome, 'failed');
  assert.equal(classify({ agentExit: 0, appStarted: true, acceptance: ok, acceptanceExit: 0 }).outcome, 'accepted');
  assert.equal(classify({ agentExit: 0, appStarted: true, acceptance: bad, acceptanceExit: 1 }).outcome, 'failed');
  const r = buildReceipt({ task: 't', arm: 'opensilk', run: 1, profile: 'windows-dev', model: 'm', cache: 'cold', startedAt: '2026-12-05T00:00:00Z', endedAt: '2026-12-05T00:10:00Z',
    tokens: { total_tokens: 5 }, acceptance: ok, cls: classify({ agentExit: 0, appStarted: true, acceptance: ok, acceptanceExit: 0 }), tier: 'T1' });
  assert.deepEqual(validate(r), []);
  assert.equal(JSON.stringify(r).includes('Build the application'), false, 'the receipt never carries the prompt');
});

test('full run with a fake agent: fresh folder, npm start on PORT, acceptance, receipt (no tokens spent)', { timeout: 120_000 }, async () => {
  const fake = mkdtempSync(join(tmpdir(), 'osb-fake-'));
  cpSync(join(ROOT, 'test/fixtures/pos-simple-reference.mjs'), join(fake, 'ref.mjs'));
  writeFileSync(join(fake, 'package.json'), JSON.stringify({ name: 'fake', type: 'module', scripts: { start: 'node server.mjs' } }));
  writeFileSync(join(fake, 'server.mjs'), "import { startPosReference } from './ref.mjs';\nawait startPosReference(Number(process.env.PORT));\n");
  const work = mkdtempSync(join(tmpdir(), 'osb-work-')), results = mkdtempSync(join(tmpdir(), 'osb-results-'));
  const out = await new Promise((r) => execFile(process.execPath, [join(ROOT, 'tools/run.mjs'), '--task', 'pos-simple', '--arm', 'baseline', '--run', '1', '--profile', 'windows-dev',
    '--workdir', work, '--results', results, '--fake-agent', fake], { timeout: 110_000 }, (err, stdout, stderr) => r({ code: err?.code ?? 0, stdout, stderr })));
  assert.equal(out.code, 0, out.stderr);
  const receiptPath = join(results, 'pos-simple', 'windows-dev', 'baseline-1.json');
  assert.ok(existsSync(receiptPath), out.stdout);
  const receipt = JSON.parse(readFileSync(receiptPath, 'utf8'));
  assert.deepEqual(validate(receipt), []);
  assert.deepEqual([receipt.outcome, receipt.acceptance.checks, receipt.acceptance.failed, receipt.tier, receipt.workload_version, receipt.environment_profile], ['accepted', 14, [], 'T1', '1', 'windows-dev']);
  assert.match(receipt.notes, /FAKE AGENT/);
  assert.ok(existsSync(join(work, 'pos-simple', 'windows-dev', 'baseline-1', 'app', 'TASK.md')), 'fresh folder has the task');
  const again = await new Promise((r) => execFile(process.execPath, [join(ROOT, 'tools/run.mjs'), '--task', 'pos-simple', '--arm', 'baseline', '--run', '1', '--profile', 'windows-dev',
    '--workdir', work, '--results', results, '--fake-agent', fake], (err, stdout, stderr) => r({ code: err?.code ?? 0, stderr })));
  assert.equal(again.code, 2); assert.match(again.stderr, /already exists/, 'never overwrites a receipt');
});

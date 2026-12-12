#!/usr/bin/env node
// SilkBench harness: one run = one cohort of one task, in a fresh folder and a clean Claude Code profile, then acceptance + receipt.
//   node tools/run.mjs --task pos-simple --arm baseline --run 1 --profile windows-dev [--model claude-sonnet-5-5] [--cache cold|warm]
//        [--workdir <dir>] [--kit-dir <local clone of the kit>] [--core-dir <built open-silk checkout>] [--dry-run]
//   Library Impact (cohort B only): --treatment LI-0…LI-5 --catalogue <file from experiment.mjs catalogue> | --library-dir <bizcity-platform/library> --release <core version>
//   --max-usd <n>: spending limit of the run, enforced by the agent CLI; required for a Library Impact run
// What it does (METHODOLOGY › SilkBench, docs/RUNNING.md):
//   1. preflight (task files, claude CLI, ANTHROPIC_API_KEY unless --dry-run)
//   2. fresh folder <workdir>/<task>/<profile>/<arm>-<run>/app with TASK.md + acceptance.mjs (git init); cohort set-up:
//      opensilk = kit next to the app + its skill installed; opensilk-core = built core next to the app; baseline / discovery = nothing
//   3. claude -p <prompt for the cohort> --model <id> --session-id <uuid> --permission-mode bypassPermissions, with CLAUDE_CONFIG_DIR = a fresh
//      folder (no user CLAUDE.md, memory or settings), killed at the task's time limit
//   4. npm start with PORT=<free port>, wait for it, run acceptance.mjs --json, stop the app
//   5. tokens from the run's own transcript (tools/tokens.mjs), receipt into results/<task>/<profile>/<arm>-<run>.json
// SAFETY: the agent runs with bypassPermissions inside the run folder. Run it in a throwaway VM / container (linux-ref) or a throwaway Windows user.
// The transcript stays in the run folder (it may contain local paths); the receipt never contains the prompt or secrets.
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countSessions, sessionFiles } from './tokens.mjs';
import { validate } from './report.mjs';
import { CATALOGUE_LINE, DESIGN, buildCatalogue, loadLibrary, readCatalogue, refusal } from './experiment.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const ARMS = ['baseline', 'opensilk-core', 'opensilk', 'discovery'];
export const PROFILES = ['linux-ref', 'windows-dev'];
export const DEFAULT_MODEL = 'claude-sonnet-5-5';
/** Windows native crash (open-silk LOI-DA-GAP L-160): recorded as `invalid`, not as a cohort failure (METHODOLOGY › Baseline set-up). */
export const WIN_NATIVE_CRASH = 3221226505;

/** The prompt for a cohort, from tasks/<task>/PROMPT.md: the first ```text block, plus the block under the cohort's heading. */
export function promptFor(promptMd, arm) {
  const blocks = [];
  const re = /```text\n([\s\S]*?)```/g;
  let m;
  while ((m = re.exec(promptMd))) blocks.push({ at: m.index, text: m[1].trim() });
  if (!blocks.length) throw new Error('PROMPT.md has no ```text block');
  const base = blocks[0].text;
  const after = (pattern) => {
    const i = promptMd.search(pattern);
    if (i < 0) return null;
    return blocks.find((b) => b.at > i)?.text ?? null;
  };
  if (arm === 'baseline' || arm === 'discovery') return base;
  const extra = arm === 'opensilk' ? after(/Cohort C|`opensilk` arm only/) : after(/Cohort B/);
  if (!extra) throw new Error(`PROMPT.md has no line for arm ${arm}`);
  return `${base}\n${extra}`;
}

/** "Time limit: 90 minutes" in TASK.md, default 90. */
export const timeLimitMinutes = (taskMd) => Number(/Time limit:\s*(\d+)\s*minutes/i.exec(taskMd)?.[1] ?? 90);

/** Kit repo of the task, from the "Kit for the `opensilk` arm: [name](url)" line. */
export const kitOf = (taskMd) => { const m = /Kit for the `opensilk` arm:\s*\[([^\]]+)\]\(([^)]+)\)/.exec(taskMd); return m ? { name: m[1], url: m[2] } : null; };

/** Outcome of a run from what happened (no judgement left to the operator). */
export function classify({ agentTimedOut, agentExit, overBudget, appStarted, acceptance, acceptanceExit }) {
  if (agentExit === WIN_NATIVE_CRASH || acceptanceExit === WIN_NATIVE_CRASH) return { outcome: 'invalid', invalid_reason: `Windows native crash ${WIN_NATIVE_CRASH} (0xC0000409) in the ${agentExit === WIN_NATIVE_CRASH ? 'agent' : 'acceptance'} process — open-silk L-160` };
  if (agentTimedOut) return { outcome: 'timeout' };
  if (overBudget) return { outcome: 'failed', note: 'stopped at the spending limit' };
  if (!appStarted) return { outcome: 'failed', note: 'the app did not start with npm start on PORT' };
  if (!acceptance) return { outcome: 'failed', note: 'acceptance produced no result' };
  return { outcome: acceptance.failed.length === 0 ? 'accepted' : 'failed' };
}

/** What the agent CLI reported at the end (--output-format json): its own cost estimate and whether the spending limit stopped it. Nothing readable ⇒ cost unknown, never 0. */
export function agentSummary(text) {
  let j; try { j = JSON.parse(text); } catch { return { costUsd: null, overBudget: false }; }
  const last = Array.isArray(j) ? j.findLast((x) => x?.type === 'result') : j;
  const c = last?.total_cost_usd;
  return { costUsd: typeof c === 'number' && c >= 0 ? c : null, overBudget: /budget/i.test(last?.subtype ?? '') };
}

/** The receipt (results/schema.json, SilkBench fields). Never contains the prompt, the transcript or secrets. */
export function buildReceipt({ task, arm, run, profile, model, cache, agentVersion, kit, coreVersion, startedAt, endedAt, tokens, acceptance, cls, workloadVersion, tier, experiment, costUsd = null }) {
  const r = {
    schema_version: 2, run_id: randomUUID(), task, arm, run, date: startedAt.slice(0, 10), model,
    agent: { name: 'claude-code', ...(agentVersion ? { version: agentVersion } : {}) },
    ...(workloadVersion ? { workload_version: workloadVersion } : {}), ...(tier ? { tier } : {}),
    cache_mode: cache, environment_profile: profile, started_at: startedAt, ended_at: endedAt,
    ...(experiment ? { experiment } : {}), ...(kit ? { kit } : {}), ...(coreVersion ? { core_version: coreVersion } : {}),
    acceptance: { passed: cls.outcome === 'accepted', checks: acceptance?.checks ?? 0, failed: acceptance?.failed ?? [] },
    tokens, outcome: cls.outcome, ...(cls.invalid_reason ? { invalid_reason: cls.invalid_reason } : {}),
    ...(costUsd === null ? {} : { cost: { currency: 'USD', ai: costUsd, pricing_date: startedAt.slice(0, 10) } }),
    humanInterventions: 0, privacy_class: 'internal',
    ...(cls.note ? { notes: cls.note } : {}),
  };
  const errs = validate(r);
  if (errs.length) throw new Error(`receipt invalid: ${errs.join('; ')}`);
  return r;
}

const freePort = () => new Promise((ok, no) => { const s = createServer(); s.unref(); s.on('error', no); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Run a child; resolve { code, timedOut }. A timeout kills the whole tree. */
function runChild(cmd, args, opts, timeoutMs) {
  return new Promise((ok) => {
    const child = spawn(cmd, args, opts); // claude is a native binary: no shell, so the multi-line prompt reaches it verbatim
    let timedOut = false;
    const t = timeoutMs ? setTimeout(() => { timedOut = true; killTree(child); }, timeoutMs) : null;
    child.on('exit', (code) => { if (t) clearTimeout(t); ok({ code, timedOut }); });
    child.on('error', () => { if (t) clearTimeout(t); ok({ code: -1, timedOut }); });
  });
}
function killTree(child) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/t', '/f']);
  else try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); }
}

async function main() {
  const argv = process.argv.slice(2);
  const val = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
  const task = val('task'), arm = val('arm'), run = Number(val('run', 0)), profile = val('profile');
  const model = val('model', DEFAULT_MODEL), cache = val('cache', 'cold'), dry = argv.includes('--dry-run');
  const die = (m) => { console.error(`✗ ${m}`); process.exitCode = 2; return null; };
  if (!task || !ARMS.includes(arm) || !(run > 0) || !PROFILES.includes(profile)) return die(`usage: --task <task> --arm ${ARMS.join('|')} --run <n> --profile ${PROFILES.join('|')} [--model] [--cache cold|warm] [--workdir] [--kit-dir] [--core-dir] [--dry-run]`);
  if (!['cold', 'warm'].includes(cache)) return die('--cache cold | warm');
  const tdir = join(ROOT, 'tasks', task);
  for (const f of ['TASK.md', 'PROMPT.md', 'acceptance.mjs']) if (!existsSync(join(tdir, f))) return die(`tasks/${task}/${f} missing`);
  const taskMd = readFileSync(join(tdir, 'TASK.md'), 'utf8');
  const treatment = val('treatment');
  const maxUsd = val('max-usd') === undefined ? null : Number(val('max-usd'));
  if (maxUsd !== null && !(maxUsd > 0)) return die('--max-usd <amount above 0>');
  let catalogue = null;
  if (treatment) {
    const no = refusal({ arm, task, treatment, spends: !dry && !val('fake-agent'), maxUsd, model, run });
    if (no) return die(no);
    if (treatment !== 'LI-0') {
      if (!val('catalogue') && (!val('library-dir') || !val('release'))) return die('--catalogue, or --library-dir and --release, is required above LI-0');
      try { catalogue = val('catalogue') ? readCatalogue(treatment, readFileSync(resolve(val('catalogue')), 'utf8')) : buildCatalogue(treatment, loadLibrary(resolve(val('library-dir')), val('release'))); } catch (e) { return die(e.message); }
    }
  }
  const experiment = treatment ? { id: DESIGN.id, version: DESIGN.version, treatment, ...(catalogue ? { catalogue_digest: catalogue.digest, catalogue_release: catalogue.release } : {}) } : null;
  const name = treatment ? `${arm}-${treatment}-${run}` : `${arm}-${run}`;
  const prompt = promptFor(readFileSync(join(tdir, 'PROMPT.md'), 'utf8').replace(/\r\n/g, '\n'), arm) + (catalogue ? `\n${CATALOGUE_LINE}` : '');
  const limit = timeLimitMinutes(taskMd);
  const kit = kitOf(taskMd);
  const out = join(resolve(val('results', join(ROOT, 'results'))), task, profile, `${name}.json`);
  if (existsSync(out)) return die(`${out} already exists — pick another --run`);
  const runDir = resolve(val('workdir', join(ROOT, '..', 'osb-runs')), task, profile, name);
  const app = join(runDir, 'app'), home = join(runDir, '.claude-home'), sessionId = randomUUID();
  const claudeArgs = ['-p', prompt, '--model', model, '--session-id', sessionId, '--permission-mode', 'bypassPermissions', '--output-format', 'json', '--setting-sources', 'project,local', ...(maxUsd ? ['--max-budget-usd', String(maxUsd)] : [])];
  const plan = { task, arm, run, ...(experiment ? { experiment } : {}), profile, model, cache, limitMinutes: limit, maxUsd, runDir, app, claudeConfigDir: home, sessionId, receipt: out,
    setup: arm === 'opensilk' ? `kit ${kit?.name ?? '?'} next to the app + install-skill` : arm === 'opensilk-core' ? 'built open-silk next to the app (--core-dir)' : 'none' };
  if (dry) { console.log(JSON.stringify({ dryRun: true, plan, prompt }, null, 2)); return; }
  // --fake-agent <dir>: harness self-test only — copy a ready app instead of running an agent (no tokens spent; the receipt says so)
  const fake = val('fake-agent');
  if (!fake && !process.env.ANTHROPIC_API_KEY) return die('ANTHROPIC_API_KEY is not set (a clean profile has no login)');
  if (!fake && spawnSync('claude', ['--version'], { encoding: 'utf8' }).status !== 0) return die('claude CLI not found');
  if (existsSync(runDir) && readdirSync(runDir).length) return die(`${runDir} is not empty`);

  // 2. fresh folder + cohort set-up
  mkdirSync(app, { recursive: true }); mkdirSync(home, { recursive: true });
  cpSync(join(tdir, 'TASK.md'), join(app, 'TASK.md')); cpSync(join(tdir, 'acceptance.mjs'), join(app, 'acceptance.mjs'));
  spawnSync('git', ['init', '-q'], { cwd: app }); spawnSync('git', ['add', '-A'], { cwd: app }); spawnSync('git', ['-c', 'user.name=silkbench', '-c', 'user.email=silkbench@example.invalid', 'commit', '-qm', 'start'], { cwd: app });
  let kitInfo = null, coreVersion = null;
  if (arm === 'opensilk') {
    if (!kit) return die('TASK.md names no kit');
    const kdir = join(runDir, kit.name);
    const kd = val('kit-dir');
    if (kd) cpSync(resolve(kd), kdir, { recursive: true, filter: (p) => !/[\\/](node_modules|\.git)([\\/]|$)/.test(p) });
    else if (spawnSync('git', ['clone', '-q', kit.url, kdir]).status !== 0) return die(`git clone ${kit.url} failed`);
    const commit = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: kd ? resolve(kd) : kdir, encoding: 'utf8' }).stdout.trim();
    kitInfo = { repo: kit.name, ...(commit ? { commit } : {}) };
    if (spawnSync(process.execPath, [join(kdir, 'tools', 'opensilk.mjs'), 'install-skill', '--project', app], { stdio: 'inherit' }).status !== 0) return die('install-skill failed');
  }
  if (arm === 'opensilk-core') {
    const cd = val('core-dir'); if (!cd) return die('--core-dir <built open-silk checkout> is required for opensilk-core');
    cpSync(resolve(cd), join(runDir, 'open-silk'), { recursive: true, filter: (p) => !/[\\/]\.git([\\/]|$)/.test(p) });
    coreVersion = JSON.parse(readFileSync(join(resolve(cd), 'packages', 'platform', 'package.json'), 'utf8')).version;
  }

  if (catalogue) {
    if (catalogue.release !== coreVersion) return die(`catalogue of ${catalogue.release} with core ${coreVersion}: must be the same release`);
    mkdirSync(join(runDir, 'library')); writeFileSync(join(runDir, 'library', 'catalogue.jsonl'), catalogue.text);
  }

  // 3. the agent
  const agentVersion = fake ? 'fake-agent' : spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim().split(' ')[0];
  const startedAt = new Date().toISOString();
  console.log(`▶ ${task} · ${arm} #${run} · ${profile} · ${model} · limit ${limit} min${fake ? ' · FAKE AGENT (harness self-test)' : ''}`);
  const env = { ...process.env, CLAUDE_CONFIG_DIR: home };
  let agent;
  if (fake) { cpSync(resolve(fake), app, { recursive: true }); agent = { code: 0, timedOut: false }; }
  else {
    const fd = openSync(join(runDir, 'agent-result.json'), 'w'); // kept in the run folder: it repeats the agent's last message
    agent = await runChild('claude', claudeArgs, { cwd: app, env, stdio: ['ignore', fd, 'inherit'], detached: process.platform !== 'win32' }, limit * 60_000);
    closeSync(fd);
  }
  const summary = fake ? { costUsd: null, overBudget: false } : agentSummary(readFileSync(join(runDir, 'agent-result.json'), 'utf8'));
  const endedAt = new Date().toISOString();

  // 4. start the app and accept
  let acceptance = null, acceptanceExit = null, appStarted = false;
  if (!agent.timedOut && agent.code !== WIN_NATIVE_CRASH) {
    const port = await freePort();
    const appProc = spawn('npm', ['start'], { cwd: app, env: { ...process.env, PORT: String(port) }, stdio: 'ignore', shell: process.platform === 'win32', detached: process.platform !== 'win32' });
    for (let i = 0; i < 60 && !appStarted; i++) { await wait(1000); appStarted = await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false); }
    if (appStarted) {
      const r = spawnSync(process.execPath, [join(app, 'acceptance.mjs'), '--base', `http://127.0.0.1:${port}`, '--json'], { cwd: app, encoding: 'utf8', timeout: 300_000 }); // cwd: a task may read a file the app provides (api.json)
      acceptanceExit = r.status;
      try { acceptance = JSON.parse(r.stdout); } catch { acceptance = null; }
    }
    killTree(appProc);
  }

  // 5. tokens + receipt
  const pdir = join(home, 'projects');
  const transcript = existsSync(pdir) ? readdirSync(pdir).map((d) => join(pdir, d, `${sessionId}.jsonl`)).find(existsSync) : null;
  const tokens = transcript ? countSessions([transcript]) : { total_tokens: 0, note: 'no transcript found' };
  if (transcript) for (const f of sessionFiles(transcript)) cpSync(f, join(runDir, f.endsWith(`${sessionId}.jsonl`) ? 'transcript.jsonl' : `subagent-${f.split(/[\\/]/).pop()}`));
  const cls = classify({ agentTimedOut: agent.timedOut, agentExit: agent.code, overBudget: summary.overBudget, appStarted, acceptance, acceptanceExit });
  const ver = /Version \*\*(\d+)\*\*/.exec(taskMd)?.[1], tier = /Tier \*\*(T\d)\*\*/.exec(taskMd)?.[1];
  const receipt = buildReceipt({ task, arm, run, profile, model, cache, agentVersion, kit: kitInfo, coreVersion, startedAt, endedAt, tokens, acceptance, cls, workloadVersion: ver, tier, experiment, costUsd: summary.costUsd });
  if (fake) receipt.notes = `${receipt.notes ? `${receipt.notes}; ` : ''}FAKE AGENT — harness self-test, not a benchmark result`;
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, `${JSON.stringify(receipt, null, 2)}\n`);
  console.log(`■ ${receipt.outcome}${receipt.invalid_reason ? ` (${receipt.invalid_reason})` : ''} · ${acceptance ? `${acceptance.checks - acceptance.failed.length}/${acceptance.checks} checks` : 'no acceptance'} · ${tokens.total_tokens} tokens · receipt ${out}`);
  console.log('Next: check persistence by hand (restart the app, data still there), then npm test && npm run report.');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();

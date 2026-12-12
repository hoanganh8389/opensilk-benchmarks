#!/usr/bin/env node
// After a run: start the finished app again on a fresh machine, without the API key, and check it independently of the agent.
//   node tools/verify.mjs --task <task> --app <app folder> --receipt <receipt.json> [--write]
// Steps: npm start on an empty store → the visible acceptance → the holdout checks (tasks with holdout.mjs) → restart → the checks after a restart;
// then count what the app uses from the core. `--write` puts the result into the receipt; an accepted run that fails here becomes `failed`.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CORE = /^@bizcity\/|open-silk\/packages\//;

/** Functions and values an app imports from the core (types do not count), and third-party packages it only borrows from the core's node_modules. files: { name: text }. */
export function coreUse(files) {
  const names = new Set(); const borrowed = new Set();
  const take = (list, from) => {
    const b = /node_modules\/((?:@[^/'"]+\/)?[^/'"]+)/.exec(from); if (b && !b[1].startsWith('@bizcity')) { borrowed.add(b[1]); return; }
    if (!CORE.test(from)) return;
    for (const raw of list.split(',')) { const x = raw.trim(); if (x && !x.startsWith('type ')) names.add(x.split(/\s+as\s+|\s*:\s*/)[0]); }
  };
  for (const text of Object.values(files)) {
    for (const m of text.matchAll(/import\s+(?!type\b)(?:([\w$]+)\s*,?\s*)?(?:\{([^}]*)\})?(?:\*\s+as\s+([\w$]+))?\s*from\s*['"]([^'"]+)['"]/g)) take([m[1], m[2], m[3]].filter(Boolean).join(','), m[4]);
    for (const m of text.matchAll(/(?:const|let)\s+(?:\{([^}]*)\}|([\w$]+))\s*=\s*(?:await\s+import|\w+)\(\s*['"]([^'"]+)['"]\s*\)/g)) take(m[1] ?? m[2], m[3]);
  }
  return { symbols: names.size, names: [...names].sort(), borrowed: [...borrowed].sort() };
}
export function sources(dir, root = dir, out = {}) {
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', 'data'].includes(d.name) || d.name === 'acceptance.mjs') continue;
    const p = join(dir, d.name);
    if (d.isDirectory()) sources(p, root, out); else if (/\.(ts|tsx|mts|js|mjs)$/.test(d.name)) out[relative(root, p)] = readFileSync(p, 'utf8');
  }
  return out;
}

const freePort = () => new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
async function up(app, env) {
  const port = await freePort();
  const child = spawn('npm', ['start'], { cwd: app, env: { ...env, PORT: String(port) }, stdio: 'ignore', detached: true });
  for (let i = 0; i < 90; i++) { await new Promise((r) => setTimeout(r, 1000)); if (await fetch(`http://127.0.0.1:${port}/`).then(() => true, () => false)) return { base: `http://127.0.0.1:${port}`, stop: () => stop(child) }; }
  await stop(child); return null;
}
const stop = (child) => new Promise((ok) => { child.on('exit', () => setTimeout(ok, 500)); try { process.kill(-child.pid, 'SIGTERM'); } catch { ok(); } setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} ok(); }, 8000); });

async function main(argv) {
  const val = (k) => { const i = argv.indexOf(`--${k}`); return i < 0 ? undefined : argv[i + 1]; };
  const task = val('task'); const app = val('app') && resolve(val('app')); if (!task || !app || process.platform === 'win32') { console.error('usage (Linux container): verify.mjs --task <task> --app <dir> --receipt <file> [--write]'); return 2; }
  const env = { ...process.env, SETUP_TOKEN: 'verify-setup-token' }; delete env.ANTHROPIC_API_KEY;
  const tdir = join(ROOT, 'tasks', task); const hold = join(tdir, 'holdout.mjs'); const state = join(mkdtempSync(join(tmpdir(), 'osb-')), 'state.json'); const parts = [];
  const judge = (file, ...a) => { const r = spawnSync(process.execPath, [file, ...a, '--json'], { cwd: app, env, encoding: 'utf8', timeout: 300_000 }); try { parts.push(JSON.parse(r.stdout)); } catch { parts.push({ checks: 1, failed: [`${file.split('/').pop()} gave no result: ${(r.stderr ?? '').slice(0, 200)}`] }); } };
  let s = await up(app, env);
  if (!s) parts.push({ checks: 1, failed: ['the app does not start on an empty store'] });
  else {
    judge(join(tdir, 'acceptance.mjs'), '--base', s.base);
    if (existsSync(hold)) judge(hold, '--base', s.base, '--api', join(app, 'api.json'), '--state', state, '--phase', 'before');
    await s.stop(); s = await up(app, env);
    if (!s) parts.push({ checks: 1, failed: ['the app does not start again'] });
    else { if (existsSync(hold)) judge(hold, '--base', s.base, '--api', join(app, 'api.json'), '--state', state, '--phase', 'after'); await s.stop(); }
  }
  const result = { checks: parts.reduce((n, p) => n + p.checks, 0), failed: parts.flatMap((p) => p.failed) };
  const use = coreUse(sources(app)); console.log(JSON.stringify({ verification: result, core_use: use }, null, 2));
  if (argv.includes('--write')) {
    const f = val('receipt'); const r = JSON.parse(readFileSync(f, 'utf8'));
    Object.assign(r, { verification: result, core_use: use });
    if (r.outcome === 'accepted' && result.failed.length) { r.outcome = 'failed'; r.acceptance.passed = false; r.notes = [r.notes, 'accepted by the visible checks, refused by the independent verification'].filter(Boolean).join('; '); }
    writeFileSync(f, `${JSON.stringify(r, null, 2)}\n`);
  }
  return result.failed.length ? 1 : 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await main(process.argv.slice(2));

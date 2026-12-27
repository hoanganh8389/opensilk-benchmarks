#!/usr/bin/env node
// [2026-12-26 11:34 PM Johnny Chu - Chu Hoàng Anh] OBS-1 — số đo QUAN SÁT cho việc thật (port OpenPOS → OpenKiot): token và thời gian AI theo phiên,
//   đếm bằng tools/tokens.mjs trên transcript thật (không gõ tay). Không phải lượt benchmark: không cohort, không đối chứng, không nêu mức giảm;
//   report.mjs và BENCHMARKS.md không đọc thư mục observations/. Gán theo PHIÊN: một phiên làm nhiều việc thì số là của cả phiên (attribution: session).
//
//   node tools/observe.mjs add <case> --session <uuid> --task <mã> [--task …] [--pr owner/repo#n …] [--note "<chữ>"] [--root <~/.claude/projects>]
//   node tools/observe.mjs lane <case> --session <uuid> --lane <tên> --agent <id | main> [--task …] [--pr …]   # số riêng của một agent trong phiên; KHÔNG cộng vào totals
//   node tools/observe.mjs measure <case> [--root <~/.claude/projects>]   # đo lại mọi phiên tìm thấy transcript trên máy này
//   node tools/observe.mjs check <case>                                    # khuôn + tổng, không cần transcript (CI)
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { countText, emptyTotals, finish, sessionFiles } from './tokens.mjs';

export const SCHEMA = 'silk_port_observation@1';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TASK = /^[A-Za-z0-9][\w.-]{0,79}$/;
const PR = /^[\w.-]+\/[\w.-]+#\d+$/;
const SUM = ['responses', 'subagent_responses', 'tool_calls', 'input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens', 'total_tokens', 'uncached_tokens', 'wall_seconds', 'active_seconds'];

export const casePath = (name, root = ROOT) => join(root, 'observations', `${name}.json`);

/** Tìm transcript chính của phiên trong mọi thư mục dự án (không tính subagents/). */
export function findTranscript(session, root) {
  if (!existsSync(root)) return null;
  for (const d of readdirSync(root)) {
    const f = join(root, d, `${session}.jsonl`);
    if (existsSync(f)) return f;
  }
  return null;
}

// [2026-12-27 10:43 AM Johnny Chu - Chu Hoàng Anh] OBS-1 — thời gian hoạt động: cộng khoảng giữa các bản ghi liên tiếp của transcript chính, bỏ quãng nghỉ > IDLE_GAP_S
//   (wall_seconds = đầu tới cuối, gồm cả lúc người dùng vắng / qua đêm; không dùng làm "thời gian AI")
export const IDLE_GAP_S = 900;
export function activeSeconds(text, idle = IDLE_GAP_S) {
  const ts = [];
  for (const line of String(text).split('\n')) { const m = /"timestamp":"([^"]+)"/.exec(line); if (m) { const t = Date.parse(m[1]); if (!Number.isNaN(t)) ts.push(t); } }
  ts.sort((a, b) => a - b);
  let sum = 0; for (let i = 1; i < ts.length; i++) { const gap = (ts[i] - ts[i - 1]) / 1000; if (gap <= idle) sum += gap; }
  return ts.length ? Math.round(sum) : null;
}

/** Đo một phiên: tổng của transcript chính + subagent; digest để biết lần đo sau có cùng dữ liệu không. */
export function measureSession(file) {
  const files = sessionFiles(file);
  const acc = emptyTotals(); const h = createHash('sha256');
  let active = null;
  for (const f of files) { const t = readFileSync(f, 'utf8'); h.update(t); countText(t, acc); if (f === file) active = activeSeconds(t); }
  const first = acc.first, last = acc.last, r = finish(acc);
  return {
    files: files.length, first: first != null ? new Date(first).toISOString() : null, last: last != null ? new Date(last).toISOString() : null,
    responses: r.responses, subagent_responses: r.subagentResponses, tool_calls: r.toolCalls,
    input_tokens: r.input_tokens, output_tokens: r.output_tokens, cache_creation_input_tokens: r.cache_creation_input_tokens, cache_read_input_tokens: r.cache_read_input_tokens,
    total_tokens: r.total_tokens, uncached_tokens: r.uncached_tokens, wall_seconds: r.wallSeconds, active_seconds: active, idle_gap_seconds: IDLE_GAP_S, models: r.models, transcript_digest: `sha256:${h.digest('hex')}`,
  };
}

// [2026-12-27 11:23 AM Johnny Chu - Chu Hoàng Anh] OBS-2 — nhiều lane trong một phiên: đo riêng transcript của từng agent. Đây là phần CHIA NHỎ của phiên (totals vẫn chỉ cộng phiên);
//   'main' = transcript chính, không gồm agent. Phân theo mục đích (nghiên cứu / viết mã / kiểm thử) không có trong transcript ⇒ không ghi.
export const AGENT = /^(main|[A-Za-z0-9_-]{1,64})$/;
export function measureAgent(sessionFile, agent) {
  const f = agent === 'main' ? sessionFile : join(sessionFile.replace(/\.jsonl$/, ''), 'subagents', `agent-${agent}.jsonl`);
  if (!existsSync(f)) return null;
  const text = readFileSync(f, 'utf8'); const r = finish(countText(text, emptyTotals()));
  return {
    responses: r.responses, tool_calls: r.toolCalls, input_tokens: r.input_tokens, output_tokens: r.output_tokens, cache_creation_input_tokens: r.cache_creation_input_tokens,
    cache_read_input_tokens: r.cache_read_input_tokens, total_tokens: r.total_tokens, uncached_tokens: r.uncached_tokens, wall_seconds: r.wallSeconds, active_seconds: activeSeconds(text), models: r.models,
    transcript_digest: `sha256:${createHash('sha256').update(text).digest('hex')}`,
  };
}

/** Lỗi của phần lane trong một phiên: khuôn, trùng agent, tổng các lane không được vượt tổng phiên. */
export function checkLanes(s) {
  if (s.lanes === undefined) return [];
  if (!Array.isArray(s.lanes)) return [`${s.session}: lanes phải là mảng`];
  const e = []; const seen = new Set(); let sum = 0;
  for (const l of s.lanes) {
    const at = `${s.session} lane ${l.lane}`;
    if (!TASK.test(String(l.lane))) e.push(`${at}: tên lane sai dạng`);
    if (!AGENT.test(String(l.agent))) e.push(`${at}: agent sai dạng`);
    if (seen.has(l.agent)) e.push(`${at}: agent trùng`); seen.add(l.agent);
    if (!Array.isArray(l.tasks) || !l.tasks.every((t) => TASK.test(t))) e.push(`${at}: mã việc sai dạng`);
    if (!Array.isArray(l.prs) || !l.prs.every((p) => PR.test(p))) e.push(`${at}: pr phải dạng owner/repo#n`);
    if (l.measured) { if (!Number.isInteger(l.measured.total_tokens)) e.push(`${at}: thiếu total_tokens`); else sum += l.measured.total_tokens; }
  }
  if (s.measured && sum > s.measured.total_tokens) e.push(`${s.session}: tổng các lane ${sum} vượt tổng phiên ${s.measured.total_tokens}`);
  return e;
}

/** Tổng của các phiên đã đo; phiên chưa đo ⇒ tổng null (không cộng thiếu). */
export function totals(sessions) {
  if (!sessions.length || sessions.some((s) => !s.measured)) return null;
  return Object.fromEntries(SUM.map((k) => [k, sessions.reduce((a, s) => (a === null || s.measured[k] == null ? null : a + s.measured[k]), 0)]));
}

export function checkCase(c) {
  const e = [];
  if (c?.schema !== SCHEMA) e.push(`schema phải là ${SCHEMA}`);
  if (c?.kind !== 'observational') e.push('kind phải là "observational"');
  if (!Array.isArray(c?.sessions)) return [...e, 'sessions phải là mảng'];
  const seen = new Set();
  for (const s of c.sessions) {
    if (!UUID.test(String(s.session))) e.push(`phiên sai dạng: ${s.session}`);
    if (seen.has(s.session)) e.push(`phiên trùng: ${s.session}`); seen.add(s.session);
    if (s.attribution !== 'session') e.push(`${s.session}: attribution phải là "session"`);
    if (!Array.isArray(s.tasks) || !s.tasks.length || !s.tasks.every((t) => TASK.test(t))) e.push(`${s.session}: cần ít nhất một mã việc hợp lệ`);
    if (!Array.isArray(s.prs) || !s.prs.every((p) => PR.test(p))) e.push(`${s.session}: pr phải dạng owner/repo#n`);
    if (s.measured && !SUM.every((k) => s.measured[k] === null || Number.isInteger(s.measured[k]))) e.push(`${s.session}: số đo phải là số nguyên hoặc null`);
    e.push(...checkLanes(s));
    if (s.measured && !/^sha256:[0-9a-f]{64}$/.test(String(s.measured.transcript_digest))) e.push(`${s.session}: thiếu transcript_digest`);
  }
  const want = totals(c.sessions);
  if (JSON.stringify(want) !== JSON.stringify(c.totals ?? null)) e.push('totals không khớp tổng các phiên (chạy measure)');
  return e;
}

function load(name) { const f = casePath(name); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; }
function save(name, c) { c.totals = totals(c.sessions); writeFileSync(casePath(name), `${JSON.stringify(c, null, 2)}\n`); }

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, name, ...argv] = process.argv.slice(2);
  const many = (k) => argv.flatMap((a, i) => (a === k ? [argv[i + 1]] : []));
  const one = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const root = one('--root', join(homedir(), '.claude', 'projects'));
  if (!['add', 'lane', 'measure', 'check'].includes(cmd) || !name || !TASK.test(name)) { console.error('dùng: observe.mjs add|lane|measure|check <case> …'); process.exit(2); }
  const c = load(name);
  if (!c) { console.error(`không có ${casePath(name)}`); process.exit(1); }
  if (cmd === 'check') {
    const e = checkCase(c);
    for (const x of e) console.log(`✘ ${x}`);
    console.log(e.length ? `observe ${name}: KHÔNG ĐẠT` : `observe ${name}: ĐẠT (${c.sessions.length} phiên)`);
    process.exit(e.length ? 1 : 0);
  }
  if (cmd === 'add') {
    const session = one('--session'); const tasks = many('--task'); const prs = many('--pr');
    if (!UUID.test(String(session)) || !tasks.length) { console.error('cần --session <uuid> và ít nhất một --task'); process.exit(2); }
    const s = c.sessions.find((x) => x.session === session) ?? (c.sessions.push({ session, attribution: 'session', tasks: [], prs: [], note: '', measured: null }), c.sessions.at(-1));
    s.tasks = [...new Set([...s.tasks, ...tasks])]; s.prs = [...new Set([...s.prs, ...prs])]; if (one('--note')) s.note = one('--note');
  }
  if (cmd === 'lane') {
    const s = c.sessions.find((x) => x.session === one('--session')); const lane = one('--lane'), agent = one('--agent');
    if (!s || !TASK.test(String(lane)) || !AGENT.test(String(agent))) { console.error('cần --session đã add, --lane <tên>, --agent <id | main>'); process.exit(2); }
    s.lanes ??= [];
    const l = s.lanes.find((x) => x.agent === agent) ?? (s.lanes.push({ lane, agent, tasks: [], prs: [], measured: null }), s.lanes.at(-1));
    l.lane = lane; l.tasks = [...new Set([...l.tasks, ...many('--task')])]; l.prs = [...new Set([...l.prs, ...many('--pr')])];
  }
  // add và measure đều đo lại phiên có transcript trên máy này; không có ⇒ giữ số cũ (hoặc null)
  let found = 0;
  for (const s of c.sessions) { const f = findTranscript(s.session, root); if (!f) continue; s.measured = { at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'), ...measureSession(f) }; for (const l of s.lanes ?? []) l.measured = measureAgent(f, l.agent) ?? l.measured; found++; }
  save(name, c);
  console.log(`observe ${name}: đo ${found}/${c.sessions.length} phiên · tổng ${c.totals ? `${c.totals.total_tokens} token, hoạt động ${c.totals.active_seconds} s (đầu-cuối ${c.totals.wall_seconds} s)` : 'UNKNOWN (có phiên chưa đo)'}`);
}

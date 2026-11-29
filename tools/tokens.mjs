#!/usr/bin/env node
// Count tokens in Claude Code session transcripts (~/.claude/projects/<project>/<session>.jsonl).
// Subagent transcripts in <session>/subagents/*.jsonl are included automatically.
// Each API response is counted once (lines are de-duplicated by message.id / requestId).
//
//   node tools/tokens.mjs <session.jsonl> [more.jsonl ...] [--json]
//   node tools/tokens.mjs --latest <project-dir>        # newest session in a project folder
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const FIELDS = ['input_tokens', 'output_tokens', 'cache_creation_input_tokens', 'cache_read_input_tokens'];

export function sessionFiles(path) {
  const files = [path];
  const sub = join(dirname(path), basename(path, '.jsonl'), 'subagents');
  if (existsSync(sub)) for (const f of readdirSync(sub)) if (f.endsWith('.jsonl')) files.push(join(sub, f));
  return files;
}

export function countText(text, acc = emptyTotals()) {
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let o;
    try { o = JSON.parse(line); } catch { acc.badLines++; continue; }
    const t = Date.parse(o.timestamp);
    if (!Number.isNaN(t)) { acc.first = Math.min(acc.first ?? t, t); acc.last = Math.max(acc.last ?? t, t); }
    const m = o.message;
    if (o.type !== 'assistant' || !m?.usage) continue;
    if (Array.isArray(m.content)) acc.toolCalls += m.content.filter((c) => c.type === 'tool_use').length;
    const key = m.id ?? o.requestId ?? o.uuid;
    if (acc.seen.has(key)) continue;
    acc.seen.add(key);
    acc.responses++;
    if (o.isSidechain) acc.subagentResponses++;
    for (const f of FIELDS) acc[f] += m.usage[f] ?? 0;
    if (m.model) acc.models[m.model] = (acc.models[m.model] ?? 0) + 1;
  }
  return acc;
}

export function emptyTotals() {
  return { responses: 0, subagentResponses: 0, toolCalls: 0, badLines: 0, models: {}, seen: new Set(), first: null, last: null, ...Object.fromEntries(FIELDS.map((f) => [f, 0])) };
}

export function finish(acc) {
  const { seen, first, last, ...rest } = acc;
  return {
    ...rest,
    total_tokens: FIELDS.reduce((s, f) => s + acc[f], 0),
    uncached_tokens: acc.input_tokens + acc.output_tokens + acc.cache_creation_input_tokens,
    wallSeconds: first != null ? Math.round((last - first) / 1000) : null,
  };
}

export function countSessions(paths) {
  const acc = emptyTotals();
  const files = paths.flatMap(sessionFiles);
  for (const f of files) countText(readFileSync(f, 'utf8'), acc);
  return { files: files.length, ...finish(acc) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const argv = process.argv.slice(2);
  const json = argv.includes('--json');
  let paths = argv.filter((a) => !a.startsWith('--'));
  const li = argv.indexOf('--latest');
  if (li >= 0) {
    const dir = argv[li + 1];
    paths = readdirSync(dir).filter((f) => f.endsWith('.jsonl')).map((f) => join(dir, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs).slice(0, 1);
  }
  if (!paths.length) { console.error('usage: tokens.mjs <session.jsonl> [...] [--json] | --latest <project-dir>'); process.exit(2); }
  const r = countSessions(paths);
  if (json) console.log(JSON.stringify(r, null, 2));
  else {
    const n = (x) => x.toLocaleString('en-US');
    console.log(`files ${r.files}, responses ${r.responses} (${r.subagentResponses} subagent), tool calls ${r.toolCalls}, wall ${r.wallSeconds}s`);
    for (const f of FIELDS) console.log(`${f.padEnd(28)} ${n(r[f]).padStart(14)}`);
    console.log(`${'total_tokens'.padEnd(28)} ${n(r.total_tokens).padStart(14)}`);
    console.log(`models: ${Object.keys(r.models).join(', ')}`);
  }
}

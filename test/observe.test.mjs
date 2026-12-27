// [2026-12-26 11:34 PM Johnny Chu - Chu Hoàng Anh] OBS-1 — test số đo quan sát: đếm từ transcript, tổng chỉ khi mọi phiên đã đo, check bắt số sửa tay
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { activeSeconds, checkCase, checkLanes, findTranscript, measureAgent, measureSession, totals, IDLE_GAP_S, SCHEMA } from '../tools/observe.mjs';

const S1 = '11111111-1111-4111-8111-111111111111', S2 = '22222222-2222-4222-8222-222222222222';
const line = (id, at, usage, extra = {}) => JSON.stringify({ type: 'assistant', timestamp: at, message: { id, model: 'm', usage, content: [{ type: 'tool_use' }] }, ...extra });
function root() {
  const r = mkdtempSync(join(tmpdir(), 'obs-')); mkdirSync(join(r, 'proj', S1, 'subagents'), { recursive: true });
  writeFileSync(join(r, 'proj', `${S1}.jsonl`), [line('a', '2026-12-26T10:00:00Z', { input_tokens: 1, output_tokens: 10 }), line('a', '2026-12-26T10:00:00Z', { input_tokens: 1, output_tokens: 10 }), line('b', '2026-12-26T10:10:00Z', { input_tokens: 2, output_tokens: 20, cache_read_input_tokens: 100 })].join('\n'));
  writeFileSync(join(r, 'proj', S1, 'subagents', 'agent-x.jsonl'), line('c', '2026-12-26T10:05:00Z', { input_tokens: 3, output_tokens: 30 }, { isSidechain: true }));
  return r;
}
const base = (sessions) => ({ schema: SCHEMA, kind: 'observational', case: 'x', sessions, totals: totals(sessions) });

test('đo phiên từ transcript: gộp subagent, bỏ dòng trùng id, thời gian từ dấu giờ', () => {
  const r = root();
  try {
    const f = findTranscript(S1, r);
    assert.ok(f);
    const m = measureSession(f);
    assert.equal(m.files, 2); assert.equal(m.responses, 3); assert.equal(m.subagent_responses, 1);
    assert.equal(m.output_tokens, 60); assert.equal(m.total_tokens, 166); assert.equal(m.uncached_tokens, 66);
    assert.equal(m.wall_seconds, 600); assert.equal(m.active_seconds, 600); assert.equal(m.idle_gap_seconds, IDLE_GAP_S); assert.match(m.transcript_digest, /^sha256:[0-9a-f]{64}$/);
    assert.equal(findTranscript(S2, r), null);
  } finally { rmSync(r, { recursive: true, force: true }); }
});

test('thời gian hoạt động bỏ quãng nghỉ dài (qua đêm), không tính bản ghi không có dấu giờ', () => {
  const t = [line('a', '2026-12-26T10:00:00Z', {}), line('b', '2026-12-26T10:14:00Z', {}), '{"type":"user"}', line('c', '2026-12-27T08:00:00Z', {}), line('d', '2026-12-27T08:01:30Z', {})].join('\n');
  assert.equal(activeSeconds(t), 14 * 60 + 90);
  assert.equal(activeSeconds(t, 60), 0);
  assert.equal(activeSeconds('{"type":"user"}'), null);
});

test('tổng chỉ khi mọi phiên đã đo; phiên chưa đo ⇒ null, không cộng thiếu', () => {
  const m = { responses: 1, subagent_responses: 0, tool_calls: 1, input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, total_tokens: 2, uncached_tokens: 2, wall_seconds: 5, transcript_digest: `sha256:${'a'.repeat(64)}` };
  const one = { session: S1, attribution: 'session', tasks: ['R0'], prs: ['o/r#1'], measured: m };
  assert.equal(totals([one]).total_tokens, 2);
  assert.equal(totals([one, { ...one, session: S2, measured: null }]), null);
  assert.equal(totals([]), null);
});

test('check: khuôn đúng ĐẠT; totals sửa tay, gán khác "session", phiên trùng, kind khác ⇒ lỗi', () => {
  const m = { responses: 1, subagent_responses: 0, tool_calls: 1, input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, total_tokens: 2, uncached_tokens: 2, wall_seconds: 5, active_seconds: 5, transcript_digest: `sha256:${'a'.repeat(64)}` };
  const s = { session: S1, attribution: 'session', tasks: ['R0'], prs: ['o/r#1'], measured: m };
  assert.deepEqual(checkCase(base([s])), []);
  assert.ok(checkCase({ ...base([s]), totals: { ...totals([s]), total_tokens: 999 } }).some((e) => /totals/.test(e)));
  assert.ok(checkCase(base([{ ...s, attribution: 'task' }])).some((e) => /attribution/.test(e)));
  assert.ok(checkCase(base([s, s])).some((e) => /trùng/.test(e)));
  assert.ok(checkCase({ ...base([s]), kind: 'benchmark' }).some((e) => /observational/.test(e)));
  assert.ok(checkCase(base([{ ...s, prs: ['open-kiot 52'] }])).some((e) => /owner\/repo#n/.test(e)));
});

test('tệp quan sát thật trong repo qua check', () => {
  const c = JSON.parse(readFileSync(new URL('../observations/open-kiot-port.json', import.meta.url), 'utf8'));
  assert.deepEqual(checkCase(c), []);
});

// [2026-12-27 11:23 AM Johnny Chu - Chu Hoàng Anh] OBS-2 — lane là phần chia nhỏ của phiên: main + agent = tổng phiên, không cộng trùng vào totals
test('đo từng lane: main và agent tách nhau, cộng lại đúng bằng phiên; agent không có ⇒ null', () => {
  const r = root();
  try {
    const f = findTranscript(S1, r); const whole = measureSession(f), main = measureAgent(f, 'main'), x = measureAgent(f, 'x');
    assert.equal(x.output_tokens, 30); assert.equal(main.total_tokens + x.total_tokens, whole.total_tokens); assert.equal(main.responses + x.responses, whole.responses);
    assert.equal(measureAgent(f, 'khong-co'), null);
  } finally { rmSync(r, { recursive: true, force: true }); }
});

test('check lane: đúng ⇒ sạch; vượt tổng phiên, agent trùng, pr sai dạng ⇒ lỗi', () => {
  const l = { lane: 'lane1', agent: 'x', tasks: ['P3-2'], prs: ['o/r#1'], measured: { total_tokens: 5 } }; const s = { session: S1, measured: { total_tokens: 9 } };
  assert.deepEqual(checkLanes(s), []); assert.deepEqual(checkLanes({ ...s, lanes: [l] }), []);
  assert.ok(checkLanes({ ...s, lanes: [l, { ...l, agent: 'y' }] }).some((e) => /vượt tổng phiên/.test(e)));
  assert.ok(checkLanes({ ...s, lanes: [l, l] }).some((e) => /trùng/.test(e)));
  assert.ok(checkLanes({ ...s, lanes: [{ ...l, prs: ['71'] }] }).some((e) => /owner\/repo#n/.test(e)));
});

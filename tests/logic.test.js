import test from 'node:test';
import assert from 'node:assert/strict';
import { blankJob, moveJob, normalizeJob, safeUrl, followUpState, summary, weeklyApplications, sampleJobs } from '../src/lib/jobs.js';
import { buildRequest, parseAnalysis, callLLM } from '../src/lib/llm.js';

test('moving cards tracks applied date and furthest stage', () => {
  let j = moveJob(blankJob(), 'Applied', '2026-12-01');
  j = moveJob(j, 'Interview', '2026-12-05');
  j = moveJob(j, 'Rejected', '2026-12-09');
  assert.equal(j.appliedAt, '2026-12-01');
  assert.equal(j.reached, 2);
  assert.equal(moveJob(j, 'Wishlist').reached, 0);
});

test('reminders', () => {
  const j = { status: 'Applied', followUp: '2026-11-30' };
  assert.equal(followUpState(j, '2026-12-01'), 'overdue');
  assert.equal(followUpState(j, '2026-11-30'), 'today');
  assert.equal(followUpState(j, '2026-11-29'), '');
  assert.equal(followUpState({ ...j, status: 'Rejected' }, '2026-12-01'), '');
});

test('stats and weekly buckets', () => {
  const now = new Date(2026, 11, 1);
  const jobs = sampleJobs(now);
  const s = summary(jobs);
  assert.deepEqual(s.funnel.map((f) => f.value), [4, 2, 1]);
  assert.equal(s.interviewRate, 50);
  assert.equal(summary([]).interviewRate, 0);
  const weeks = weeklyApplications(jobs, 8, now);
  assert.equal(weeks.length, 8);
  assert.equal(weeks.reduce((n, w) => n + w.count, 0), 4);
  assert.equal(weeks.at(-1).key, '2026-11-30');
});

test('imported data and links are sanitised', () => {
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('https://example.com/a'), 'https://example.com/a');
  const j = normalizeJob({ company: 5, status: 'Bad', followUp: 'soon', reached: 99 });
  assert.deepEqual([j.company, j.status, j.followUp, j.reached], ['', 'Wishlist', '', 0]);
  assert.equal(normalizeJob(null).status, 'Wishlist');
});

test('AI replies are parsed safely', () => {
  const r = parseAnalysis('```json\n{"company":"X","score":140,"matched":["SQL",3]}\n```');
  assert.deepEqual([r.company, r.score, r.matched], ['X', 100, ['SQL']]);
  assert.equal(parseAnalysis('{"score":null}').score, null);
  assert.throws(() => parseAnalysis('sorry'));
});

test('provider requests and responses', async () => {
  const g = buildRequest({ provider: 'gemini', apiKey: 'k' }, 's', 'u', true);
  assert.ok(g.url.endsWith('gemini-flash-latest:generateContent'));
  assert.ok(!g.url.includes('key='));
  const q = buildRequest({ provider: 'groq', apiKey: 'k' }, 's', 'u', false);
  assert.equal(q.headers.Authorization, 'Bearer k');

  const real = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json({ candidates: [{ content: { parts: [{ text: 'hi' }] } }] });
    assert.equal(await callLLM({ provider: 'gemini', apiKey: 'k' }, 's', 'u'), 'hi');
    globalThis.fetch = async () => Response.json({ choices: [{ message: { content: 'yo' } }] });
    assert.equal(await callLLM({ provider: 'groq', apiKey: 'k' }, 's', 'u'), 'yo');
    globalThis.fetch = async () => Response.json({ error: { message: 'bad key' } }, { status: 401 });
    await assert.rejects(callLLM({ provider: 'groq', apiKey: 'k' }, 's', 'u'), /401.*bad key/);
  } finally {
    globalThis.fetch = real;
  }
  await assert.rejects(callLLM({ provider: 'groq', apiKey: '' }, 's', 'u'), /API key/);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseInput, checkAnswer, answerText } from '../shared/answer.js';
import { Q } from '../shared/math.js';
import * as P from '../shared/progress.js';
import * as B from '../shared/backup.js';
import { buildSeason, seasonBadges } from '../25-0/engine.js';
import { TOPICS } from '../25-0/topics/index.js';
import { mulberry32 } from '../shared/rng.js';
import { CONFIG } from '../shared/config.js';

test('answer parsing accepts equivalent forms', () => {
  assert.deepEqual(parseInput('6/8'), Q(3, 4));
  assert.deepEqual(parseInput(' -12 '), Q(-12));
  assert.deepEqual(parseInput('−12'), Q(-12));
  assert.deepEqual(parseInput('+8.0'), Q(8));
  assert.deepEqual(parseInput('0.75'), Q(3, 4));
  assert.deepEqual(parseInput('1,225'), Q(1225));
  assert.equal(parseInput(''), null);
  assert.equal(parseInput('3/0'), null);
  assert.equal(parseInput('abc'), null);
  assert.equal(parseInput('.'), null);
  assert.ok(checkAnswer({ type: 'int', value: 8 }, '8/1'));
  assert.ok(checkAnswer({ type: 'int', value: 8 }, '16/2'));
  assert.ok(checkAnswer({ type: 'frac', n: 3, d: 4 }, '0.75'));
  assert.ok(checkAnswer({ type: 'pi', n: 9, d: 2 }, '4.5'));
  assert.ok(!checkAnswer({ type: 'int', value: 8 }, '9'));
  assert.equal(answerText({ type: 'pi', n: 9, d: 2 }), '9/2π');
  assert.equal(answerText({ type: 'dec', n: 103, d: 2 }), '51.5');
});

test('season: 25 games, every topic at least once and at most 4, harder at the end', () => {
  const rand = mulberry32(42);
  for (let k = 0; k < 50; k++) {
    const slots = buildSeason({ topics: TOPICS, levelOf: () => 3, accOf: () => null, rand });
    assert.equal(slots.length, 25);
    const counts = {};
    for (const s of slots) counts[s.tp] = (counts[s.tp] || 0) + 1;
    for (const t of TOPICS) assert.ok(counts[t.id] >= 1 && counts[t.id] <= 4, `${t.id}: ${counts[t.id]}`);
    assert.ok(slots.slice(0, 10).every(s => s.lv === 2));
    assert.ok(slots.slice(10, 20).every(s => s.lv === 3));
    assert.ok(slots.slice(20).every(s => s.lv === 4));
  }
});

test('season: weak topics come up more often', () => {
  const rand = mulberry32(7);
  let weak = 0, strong = 0;
  for (let k = 0; k < 300; k++) {
    const slots = buildSeason({ topics: TOPICS, levelOf: () => 2, accOf: id => (id === 'units' ? 0.2 : id === 'stats' ? 1 : 0.7), rand });
    weak += slots.filter(s => s.tp === 'units').length;
    strong += slots.filter(s => s.tp === 'stats').length;
  }
  assert.ok(weak > strong * 1.3, `weak ${weak} vs strong ${strong}`);
});

test('season: hard mode and level clamping', () => {
  const slots = buildSeason({ topics: TOPICS.slice(0, 3), levelOf: () => 5, accOf: () => null, hard: true, rand: mulberry32(1), games: 25 });
  assert.ok(slots.every(s => s.lv === 5));
});

test('badges', () => {
  assert.deepEqual(seasonBadges({ w: 25, l: 0, secs: 100, parSecs: 500 }), ['PERFECT_SEASON', 'CONTENDER', 'ON_THE_CLOCK']);
  assert.deepEqual(seasonBadges({ w: 19, l: 6, secs: 600, parSecs: 500 }), []);
});

function att(tp, lv, ok, par, t, counted = true) {
  return { g: '25-0', m: 'season', tp, lv, sd: 1, ok, in: '1', ms: 1000, par, run: 'r', counted, t };
}

test('levels: up after 4 of 5 right and under par; down after 2 misses in 4', () => {
  P.useStorage(null);
  let t = 1_700_000_000_000;
  for (let i = 0; i < 4; i++) P.logAttempt(att('units', 2, true, true, t++));
  assert.equal(P.topicState('units').level, 3);
  P.logAttempt(att('units', 3, false, false, t++));
  P.logAttempt(att('units', 3, true, true, t++));
  P.logAttempt(att('units', 3, false, false, t++));
  assert.equal(P.topicState('units').level, 2);
  // drill answers never move levels
  for (let i = 0; i < 6; i++) P.logAttempt(att('area', 2, true, true, t++, false));
  assert.equal(P.topicState('area').level, CONFIG.START_LEVEL);
  // right but slow doesn't level up
  for (let i = 0; i < 6; i++) P.logAttempt(att('counting', 2, true, false, t++));
  assert.equal(P.topicState('counting').level, 2);
  // parent override
  P.setLevel('counting', 5);
  assert.equal(P.topicState('counting').level, 5);
});

test('backup code round trip restores the same levels and bests', async () => {
  P.useStorage(null);
  let t = 1_700_000_000_000;
  for (let i = 0; i < 8; i++) P.logAttempt(att('factors', 2 + Math.floor(i / 4), true, true, t++));
  P.recordRun({ mode: 'season', hard: false, w: 21, l: 4, par: 13, secs: 372, parSecs: 500, t, badges: ['CONTENDER'] });
  const before = P.topicStates();
  const report = await B.buildReport(TOPICS);
  assert.match(report.text, /MT1\./);
  assert.match(report.text, /Season \(Normal\) 21-4/);
  const snap = await B.decode(report.text);
  P.useStorage(null);
  assert.equal(P.hasProgress(), false);
  P.restore(snap);
  assert.deepEqual(P.topicStates().factors, before.factors);
  assert.deepEqual(P.meta().bests.seasonNormal, [21, 4, 13]);
  assert.ok(P.meta().badges.includes('CONTENDER'));
});

test('restore merge keeps the newer topic and the higher best', () => {
  const local = { topics: { area: [3, 10, 8, 100, '', '', ''] }, bests: { seasonNormal: [18, 7, 5], sprint: { mixed: 10 } }, runs: [], days: [1], badges: [] };
  const incoming = { topics: { area: [2, 30, 20, 90, '', '', ''], units: [4, 5, 5, 95, '', '', ''] }, bests: { seasonNormal: [20, 5, 3], sprint: { mixed: 7, units: 4 } }, runs: [], days: [2], badges: ['CONTENDER'] };
  const m = P.mergeSnapshots(local, incoming);
  assert.equal(m.topics.area[0], 3);
  assert.equal(m.topics.units[0], 4);
  assert.deepEqual(m.bests.seasonNormal, [20, 5, 3]);
  assert.equal(m.bests.sprint.mixed, 10);
  assert.equal(m.bests.sprint.units, 4);
  assert.deepEqual(m.days, [1, 2]);
});

test('a corrupted code is rejected', async () => {
  P.useStorage(null);
  const code = await B.encode(P.snapshot());
  const bad = code.slice(0, 10) + (code[10] === 'A' ? 'B' : 'A') + code.slice(11);
  await assert.rejects(B.decode(bad), /incomplete or was changed/);
});

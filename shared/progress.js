// Progress store shared by every M Train game (design §7.2).
//
// On the device, progress = a baseline snapshot + the answer log since then.
// Topic levels, accuracy, bests and streaks are recalculated from those two,
// so a rule change in config.js re-scores everything from history.

import { CONFIG } from './config.js';

export const KEYS = {
  attempts: 'mtrain.v1.attempts',
  baseline: 'mtrain.v1.baseline',
  settings: 'mtrain.v1.settings',
  meta: 'mtrain.v1.meta',
  outbox: 'mtrain.v1.outbox',
  backupLog: 'mtrain.v1.backupLog',
};

function memoryStorage() {
  const m = new Map();
  return {
    getItem: k => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => { m.set(k, String(v)); },
    removeItem: k => { m.delete(k); },
  };
}

function detectStorage() {
  try {
    const s = globalThis.localStorage;
    s.setItem('__mtrain_test', '1');
    s.removeItem('__mtrain_test');
    return s;
  } catch {
    return memoryStorage(); // private mode etc.: works for the session, nothing persists
  }
}

let store = detectStorage();
let cache = null;

export function useStorage(s) { store = s || memoryStorage(); cache = null; }
export function storageIsPersistent() { return store === globalThis.localStorage; }

export function read(key, fallback) {
  try {
    const v = store.getItem(key);
    return v == null ? fallback : JSON.parse(v);
  } catch { return fallback; }
}
export function write(key, value) {
  try { store.setItem(key, JSON.stringify(value)); return true; }
  catch (e) { console.warn('M Train: could not save', key, e); return false; }
}
export function remove(key) { try { store.removeItem(key); } catch { /* ignore */ } }

// Local calendar day number (days since 1970 in the device's time zone).
export function dayNumber(t = Date.now()) {
  const offset = new Date(t).getTimezoneOffset() * 60000;
  return Math.floor((t - offset) / 86400000);
}

const randomId = () => Math.random().toString(36).slice(2, 8);

// --- settings & meta ---

export function settings() {
  const s = read(KEYS.settings, null) || {};
  const merged = { deviceId: null, deviceName: '', pinHash: null, topicsOff: [], levelOverrides: [], ...s };
  if (!merged.deviceId) { merged.deviceId = randomId(); write(KEYS.settings, merged); }
  return merged;
}
export function saveSettings(patch) {
  const next = { ...settings(), ...patch };
  write(KEYS.settings, next);
  cache = null;
  return next;
}
export function deviceLabel(s = settings()) { return s.deviceName ? `${s.deviceName} (${s.deviceId})` : s.deviceId; }

export function meta() {
  return { bests: {}, badges: [], days: [], runs: [], lastRun: null, restoredAt: null, ...(read(KEYS.meta, null) || {}) };
}
export function saveMeta(m) { write(KEYS.meta, m); }

export function attempts() { return read(KEYS.attempts, []); }
function baseline() { return read(KEYS.baseline, null) || { v: 1, t: 0, topics: {} }; }

// --- topic state ---

export function emptyTopic() {
  return { level: CONFIG.START_LEVEL, seen: 0, right: 0, lastDay: null, recent: '', up: '', down: '' };
}
export const topicToArr = s => [s.level, s.seen, s.right, s.lastDay, s.recent, s.up, s.down];
export const arrToTopic = a => ({ level: a[0], seen: a[1], right: a[2], lastDay: a[3], recent: a[4] || '', up: a[5] || '', down: a[6] || '' });

// One answer → updated topic state. Level rules (design §3.5):
//  up:   4 of the last 5 answers at or above his level were right and under par
//  down: 2 misses in the last 4 answers at or below his level
// Drill and Playoff answers (counted = false) don't move levels or recent accuracy.
export function applyAttempt(st, a) {
  const s = { ...st };
  s.seen += 1;
  if (a.ok) s.right += 1;
  s.lastDay = dayNumber(a.t);
  if (!a.counted) return s;
  s.recent = (s.recent + (a.ok ? '1' : '0')).slice(-CONFIG.RECENT);
  const { LEVEL_UP: U, LEVEL_DOWN: D } = CONFIG;
  if (a.lv >= s.level) s.up = (s.up + (a.ok && a.par ? '1' : '0')).slice(-U.window);
  if (a.lv <= s.level) s.down = (s.down + (a.ok ? '1' : '0')).slice(-D.window);
  const ones = str => [...str].filter(c => c === '1').length;
  if (s.level < 5 && ones(s.up) >= U.need) { s.level += 1; s.up = ''; s.down = ''; }
  else if (s.level > 1 && s.down.length - ones(s.down) >= D.misses) { s.level -= 1; s.up = ''; s.down = ''; }
  return s;
}

export function topicStates() {
  if (cache) return cache;
  const base = baseline();
  const states = {};
  for (const [id, arr] of Object.entries(base.topics)) states[id] = arrToTopic(arr);
  const events = [
    ...attempts().filter(a => a.t > (base.t || 0)).map(a => ({ kind: 'a', t: a.t, a })),
    ...(settings().levelOverrides || []).filter(o => o.t > (base.t || 0)).map(o => ({ kind: 'o', t: o.t, o })),
  ].sort((x, y) => x.t - y.t);
  for (const e of events) {
    if (e.kind === 'a') states[e.a.tp] = applyAttempt(states[e.a.tp] || emptyTopic(), e.a);
    else states[e.o.tp] = { ...(states[e.o.tp] || emptyTopic()), level: e.o.level, up: '', down: '' };
  }
  cache = states;
  return states;
}
export function topicState(id) { return topicStates()[id] || emptyTopic(); }
export function invalidate() { cache = null; }

export function recentAccuracy(id) {
  const r = topicState(id).recent;
  return r.length ? [...r].filter(c => c === '1').length / r.length : null;
}

export function setLevel(tp, level) {
  const s = settings();
  saveSettings({ levelOverrides: [...(s.levelOverrides || []), { tp, level, t: Date.now() }] });
}

export function logAttempt(a) {
  const list = attempts();
  list.push(a);
  write(KEYS.attempts, list);
  cache = null;
  const m = meta();
  const d = dayNumber(a.t);
  if (!m.days.includes(d)) { m.days.push(d); m.days = m.days.slice(-400); saveMeta(m); }
}

export function newRunId() { return `r_${Date.now().toString(36)}_${randomId()}`; }

export function streakDays(today = dayNumber()) {
  const days = new Set(meta().days);
  let d = days.has(today) ? today : today - 1;
  let n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
}

// --- runs & bests ---

// Records a finished run and returns { newBest, badges } for the results screen.
export function recordRun(run) {
  const m = meta();
  const day = dayNumber(run.t);
  let newBest = false;
  const newBadges = [];
  if (run.mode === 'season') {
    const key = run.hard ? 'seasonHard' : 'seasonNormal';
    const cur = m.bests[key];
    const better = !cur || run.w > cur[0] || (run.w === cur[0] && run.par > cur[2]);
    if (better) { m.bests[key] = [run.w, run.l, run.par]; newBest = true; }
    m.runs.push([day, run.hard ? 'S' : 's', run.w, run.l, run.par, run.secs]);
    for (const b of run.badges || []) if (!m.badges.includes(b)) { m.badges.push(b); newBadges.push(b); }
  } else if (run.mode === 'sprint') {
    m.bests.sprint = m.bests.sprint || {};
    const cur = m.bests.sprint[run.topic];
    if (cur == null || run.score > cur) { m.bests.sprint[run.topic] = run.score; newBest = true; }
    m.runs.push([day, 'p', run.score, run.right, run.wrong, run.secs]);
  } else if (run.mode === 'drill') {
    m.runs.push([day, 'd', run.right, run.total - run.right, 0, run.secs]);
  }
  if (!m.days.includes(day)) m.days.push(day);
  m.runs = m.runs.slice(-100);
  m.lastRun = run;
  saveMeta(m);
  return { newBest, newBadges };
}

export function recordPlayoffs(result) {
  const m = meta();
  if (m.lastRun && m.lastRun.mode === 'season') {
    m.lastRun.playoffs = result;
    if (result.l === 0 && result.w > 0 && !m.badges.includes('CLEAN_SWEEP')) m.badges.push('CLEAN_SWEEP');
    saveMeta(m);
  }
}

// --- snapshot, restore, compaction (design §8.3–8.4) ---

export function snapshot() {
  const s = settings();
  const m = meta();
  const topics = {};
  for (const [id, st] of Object.entries(topicStates())) topics[id] = topicToArr(st);
  return {
    v: 1,
    t: Date.now(),
    device: s.deviceId,
    settings: { deviceName: s.deviceName || '', pinHash: s.pinHash, topicsOff: s.topicsOff || [] },
    bests: m.bests,
    badges: m.badges,
    days: m.days,
    runs: m.runs,
    topics,
    games: {},
  };
}

export function mergeSnapshots(local, incoming) {
  const topics = { ...local.topics };
  for (const [id, arr] of Object.entries(incoming.topics || {})) {
    const mine = topics[id];
    if (!mine || (arr[3] ?? -1) > (mine[3] ?? -1) || ((arr[3] ?? -1) === (mine[3] ?? -1) && arr[1] > mine[1])) topics[id] = arr;
  }
  const bests = { ...(incoming.bests || {}), ...(local.bests || {}) };
  for (const k of ['seasonNormal', 'seasonHard']) {
    const a = local.bests?.[k], b = incoming.bests?.[k];
    if (a && b) bests[k] = a[0] > b[0] || (a[0] === b[0] && a[2] >= b[2]) ? a : b;
  }
  const sp = { ...(incoming.bests?.sprint || {}) };
  for (const [k, v] of Object.entries(local.bests?.sprint || {})) sp[k] = Math.max(v, sp[k] ?? -Infinity);
  bests.sprint = sp;
  const runKey = r => r.join('|');
  const runs = [...new Map([...(incoming.runs || []), ...(local.runs || [])].map(r => [runKey(r), r])).values()].sort((a, b) => a[0] - b[0]).slice(-100);
  return {
    ...local,
    topics,
    bests,
    badges: [...new Set([...(local.badges || []), ...(incoming.badges || [])])],
    days: [...new Set([...(local.days || []), ...(incoming.days || [])])].sort((a, b) => a - b),
    runs,
    settings: {
      deviceName: local.settings?.deviceName || incoming.settings?.deviceName || '',
      pinHash: local.settings?.pinHash || incoming.settings?.pinHash || null,
      topicsOff: local.settings?.topicsOff?.length ? local.settings.topicsOff : incoming.settings?.topicsOff || [],
    },
  };
}

function applySnapshot(snap) {
  write(KEYS.baseline, { v: 1, t: Date.now(), topics: snap.topics });
  write(KEYS.attempts, []);
  const m = meta();
  saveMeta({ ...m, bests: snap.bests || {}, badges: snap.badges || [], days: snap.days || [], runs: snap.runs || [] });
  saveSettings({ deviceName: snap.settings?.deviceName || '', pinHash: snap.settings?.pinHash || null, topicsOff: snap.settings?.topicsOff || [], levelOverrides: [] });
  cache = null;
}

export function hasProgress() { return attempts().length > 0 || Object.keys(baseline().topics).length > 0; }

export function restore(incoming) {
  const merged = hasProgress() ? mergeSnapshots(snapshot(), incoming) : incoming;
  applySnapshot(merged);
  const m = meta();
  m.restoredAt = Date.now();
  saveMeta(m);
}

// Folds the answer log into the baseline so storage never grows without limit.
export function compact() { applySnapshot(snapshot()); }
export function maybeCompact() { if (attempts().length > CONFIG.COMPACT_AT) compact(); }

export function resetTopic(id) {
  const base = baseline();
  delete base.topics[id];
  write(KEYS.baseline, base);
  write(KEYS.attempts, attempts().filter(a => a.tp !== id));
  saveSettings({ levelOverrides: (settings().levelOverrides || []).filter(o => o.tp !== id) });
  cache = null;
}

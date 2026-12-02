// Progress reports and backup codes (design §8).
//
// A backup code is the full progress snapshot, compressed:
//   MT1.<base64url(deflate-raw(JSON))>.<crc32 of the data part>
// Any single report is enough to rebuild progress on a fresh device.

import { BACKUP, CONFIG } from './config.js';
import * as P from './progress.js';

// --- encoding ---

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(str) {
  let c = 0xffffffff;
  for (const b of new TextEncoder().encode(str)) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0');
}

function toB64url(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s) {
  let b = s.replace(/-/g, '+').replace(/_/g, '/');
  while (b.length % 4) b += '=';
  return Uint8Array.from(atob(b), c => c.charCodeAt(0));
}
async function pipe(bytes, stream) {
  const out = new Blob([bytes]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

export async function encode(snap) {
  const bytes = new TextEncoder().encode(JSON.stringify(snap));
  const data = toB64url(await pipe(bytes, new CompressionStream('deflate-raw')));
  return `MT1.${data}.${crc32(data)}`;
}

// Finds a code anywhere in pasted text (tolerates line wraps and "> " quote marks).
export function extractCode(text) {
  const s = String(text || '');
  const start = s.indexOf('MT1.');
  if (start < 0) return null;
  const m = /^([A-Za-z0-9_\-\s>]+?)\.[\s>]*([0-9a-f]{8})(?![0-9a-f])/.exec(s.slice(start + 4));
  if (!m) return null;
  return { data: m[1].replace(/[\s>]/g, ''), crc: m[2] };
}

export async function decode(text) {
  const code = extractCode(text);
  if (!code) throw new Error('No backup code found. Paste the whole message, including the line starting with MT1.');
  if (crc32(code.data) !== code.crc) throw new Error('This backup code is incomplete or was changed. Try copying it again.');
  let snap;
  try {
    const bytes = await pipe(fromB64url(code.data), new DecompressionStream('deflate-raw'));
    snap = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new Error('This backup code could not be read.');
  }
  if (snap.v !== 1) throw new Error('This backup is from a newer version of M Train.');
  return snap;
}

// --- reports ---

function fmtTime(t) {
  const d = new Date(t);
  const date = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  return `${date}, ${time}`;
}
export const fmtSecs = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

export function restoreLink(code) {
  const root = new URL('../', import.meta.url);
  return `${root.href}#restore=${code}`;
}

// topics: the TOPICS list from the game, so the report can name them.
export async function buildReport(topics) {
  const s = P.settings();
  const m = P.meta();
  const code = await encode(P.snapshot());
  const run = m.lastRun;
  const today = P.dayNumber();
  const weekRuns = m.runs.filter(r => today - r[0] < 7);
  const weekMin = Math.round(weekRuns.reduce((a, r) => a + (r[5] || 0), 0) / 60);
  const title = id => topics.find(t => t.id === id)?.short || id;

  const lines = [`M Train · 25-0 · ${s.deviceName || 'unnamed device'} · ${fmtTime(Date.now())}`];
  if (run) {
    const when = P.dayNumber(run.t) === today ? '' : ` (${new Date(run.t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})`;
    if (run.mode === 'season') {
      lines.push(`Last run${when}: Season (${run.hard ? 'Hard' : 'Normal'}) ${run.w}-${run.l} · ${run.par} par wins · ${fmtSecs(run.secs)} (par ${fmtSecs(run.parSecs)})${run.playoffs ? ` · Playoffs ${run.playoffs.w}-${run.playoffs.l}` : ''}`);
    } else if (run.mode === 'sprint') {
      lines.push(`Last run${when}: Sprint (${run.topic === 'mixed' ? 'mixed' : title(run.topic)}) ${run.score >= 0 ? '+' : ''}${run.score} · ${run.right} right · ${run.wrong} wrong · ${run.skipped} skipped`);
    } else {
      lines.push(`Last run${when}: Drill (${title(run.topic)}) ${run.right}/${run.total}`);
    }
  }
  const bN = m.bests.seasonNormal, bH = m.bests.seasonHard, bS = m.bests.sprint?.mixed;
  const bestParts = [bN && `Season ${bN[0]}-${bN[1]}`, bH && `Hard ${bH[0]}-${bH[1]}`, bS != null && `Sprint (mixed) ${bS >= 0 ? '+' : ''}${bS}`].filter(Boolean);
  if (bestParts.length) lines.push(`Bests: ${bestParts.join(' · ')}`);
  const lv = topics.map(t => `${t.short} ${P.topicState(t.id).level}${(run?.levelChanges || {})[t.id] > 0 ? '↑' : (run?.levelChanges || {})[t.id] < 0 ? '↓' : ''}`);
  lines.push(`Levels: ${lv.slice(0, 7).join(' · ')}`, `        ${lv.slice(7).join(' · ')}`);
  const acc = topics.map(t => ({ t, a: P.recentAccuracy(t.id), n: P.topicState(t.id).recent.length })).filter(x => x.a != null && x.n >= 5).sort((x, y) => x.a - y.a);
  if (acc.length) lines.push(`Weakest (recent): ${acc.slice(0, 3).map(x => `${x.t.short} ${Math.round(x.a * 100)}%`).join(' · ')}`);
  if (run?.misses?.length) lines.push(`Misses: ${run.misses.slice(0, 8).map(x => `${x.text} said ${x.said} → ${x.ans}`).join(' · ')}${run.misses.length > 8 ? ' …' : ''}`);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  lines.push(`This week: ${plural(weekRuns.length, 'run')} · ${weekMin} min · streak ${plural(P.streakDays(), 'day')}`);
  const summary = lines.join('\n');
  if (code.length <= CONFIG.RESTORE_LINK_MAX) lines.push('', `Restore link: ${restoreLink(code)}`);
  lines.push('', "— backup code (don't edit) —", code);

  const fields = {
    token: BACKUP.TOKEN,
    suite: 'm-train',
    sent_at: new Date().toISOString(),
    device: P.deviceLabel(s),
    game: '25-0',
    mode: run ? (run.mode === 'season' ? `season-${run.hard ? 'hard' : 'normal'}` : run.mode) : '',
    record: run?.mode === 'season' ? `${run.w}-${run.l}` : '',
    wins: run?.mode === 'season' ? run.w : run?.mode === 'drill' ? run.right : '',
    losses: run?.mode === 'season' ? run.l : run?.mode === 'drill' ? run.total - run.right : '',
    par_wins: run?.mode === 'season' ? run.par : '',
    seconds: run?.secs ?? '',
    sprint_score: run?.mode === 'sprint' ? run.score : '',
    playoffs: run?.playoffs ? `${run.playoffs.w}-${run.playoffs.l}` : '',
    levels: topics.map(t => `${t.short} ${P.topicState(t.id).level}`).join(' · '),
    weakest: acc.slice(0, 3).map(x => `${x.t.short} ${Math.round(x.a * 100)}%`).join(' · '),
    misses: (run?.misses || []).map(x => `${x.text} said ${x.said} → ${x.ans}`).join(' · '),
    streak: P.streakDays(),
    report: summary,
    backup_code: code,
  };
  return { text: lines.join('\n'), code, fields };
}

// --- channel A: share sheet / clipboard ---

export async function share(text) {
  if (navigator.share) {
    try { await navigator.share({ text }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; }
  catch { return 'manual'; }
}

// --- channel B: auto-backup to Google Sheet via Apps Script ---

export function autoBackupEnabled() { return !!BACKUP.URL; }

function logBackup(entry) {
  const log = P.read(P.KEYS.backupLog, []);
  log.unshift(entry);
  P.write(P.KEYS.backupLog, log.slice(0, 5));
}

export function backupStatus() {
  const log = P.read(P.KEYS.backupLog, []);
  const lastOk = log.find(e => e.ok);
  return { enabled: autoBackupEnabled(), pending: !!P.read(P.KEYS.outbox, null), lastOkAt: lastOk ? lastOk.t : null, log };
}

export async function autoSend(fields) {
  if (!autoBackupEnabled()) return 'off';
  P.write(P.KEYS.outbox, fields); // only the newest matters: each report is complete
  return flushOutbox();
}

export async function flushOutbox() {
  const fields = P.read(P.KEYS.outbox, null);
  if (!fields || !autoBackupEnabled()) return 'empty';
  try {
    // text/plain + no-cors avoids the CORS preflight Apps Script can't answer.
    await fetch(BACKUP.URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(fields) });
    P.remove(P.KEYS.outbox);
    logBackup({ t: Date.now(), ok: true });
    return 'sent';
  } catch (e) {
    logBackup({ t: Date.now(), ok: false, error: String((e && e.message) || e) });
    return 'failed';
  }
}

export async function backupNow(topics) {
  const report = await buildReport(topics);
  return autoSend(report.fields);
}

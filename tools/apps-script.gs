// M Train auto-backup receiver (design §8.2).
// Setup: open your Google Sheet → Extensions → Apps Script, paste this file,
// set TOKEN below to a random string, then Deploy → New deployment → Web app
// (Execute as: Me, Who has access: Anyone). Put the /exec URL and the same
// TOKEN into shared/config.js → BACKUP.

const TOKEN = 'e1vtLG7xxcnSuOE4WTNE';
const SHEET = 'M Train';
const COLUMNS = ['sent_at', 'device', 'game', 'mode', 'record', 'wins', 'losses', 'par_wins', 'seconds',
  'sprint_score', 'playoffs', 'levels', 'weakest', 'misses', 'streak', 'report', 'backup_code'];

function doPost(e) {
  let data;
  try { data = JSON.parse(e.postData.contents); } catch (err) { return out({ ok: false, error: 'bad json' }); }
  if (data.token !== TOKEN || data.suite !== 'm-train') return out({ ok: false, error: 'bad token' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET);
    if (!sh) {
      sh = ss.insertSheet(SHEET);
      sh.appendRow(COLUMNS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, COLUMNS.length).setFontWeight('bold');
    }
    // Cells starting with = + - @ are written as text so Sheets never runs them as formulas.
    const row = COLUMNS.map(c => {
      const v = data[c] == null ? '' : data[c];
      return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
    });
    sh.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return out({ ok: true });
}

// Optional daily email. In Apps Script: Triggers → Add trigger → dailyDigest,
// Time-driven, Day timer. Sends nothing on days with no runs.
function dailyDigest() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET);
  if (!sh || sh.getLastRow() < 2) return;
  const rows = sh.getDataRange().getValues();
  const head = rows.shift();
  const get = (r, name) => String(r[head.indexOf(name)] == null ? '' : r[head.indexOf(name)]);
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const recent = rows.filter(r => new Date(get(r, 'sent_at')).getTime() >= since);
  if (!recent.length) return;

  // Each row's report starts with a "Last run…" line describing the run it was sent for.
  const runLine = r => (get(r, 'report').split('\n').find(l => l.indexOf('Last run') === 0) || '').replace(/^Last run[^:]*:\s*/, '');
  // A season is sent once when it ends and again after its playoffs (same line plus
  // "· Playoffs w-l"); "Back up now" re-sends the last run. Keep one line per run.
  const runs = [];
  recent.forEach(r => {
    const line = runLine(r);
    if (!line) return;
    const prev = runs[runs.length - 1];
    if (prev && prev.device === get(r, 'device') && line.indexOf(prev.line) === 0) runs.pop();
    runs.push({ line: line, device: get(r, 'device'), misses: get(r, 'misses') });
  });
  if (!runs.length) return;

  const last = recent[recent.length - 1];
  const misses = [];
  runs.forEach(x => x.misses.split(' · ').forEach(m => { if (m && misses.length < 15) misses.push('  ' + m); }));
  const body = [
    runs.length + (runs.length === 1 ? ' run' : ' runs') + ' in the last 24 hours:',
    ...runs.map(x => '  ' + x.line),
    '',
    'Levels: ' + get(last, 'levels'),
    get(last, 'weakest') ? 'Weakest (recent): ' + get(last, 'weakest') : '',
    'Streak: ' + get(last, 'streak') + ' day(s)',
    ...(misses.length ? ['', 'Misses to look at together:', ...misses] : []),
    '',
    "— backup code (don't edit) —",
    get(last, 'backup_code'),
  ].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n');
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'M Train daily progress', body);
}

function doGet() { return out({ ok: true, app: 'm-train' }); }

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// 25-0: Season, Sprint, Drill and Playoffs (design §2, §6).
import { initShell, modal, esc, attachLongPress, confirmRestore, restoreFromText } from '../shared/shell.js';
import * as P from '../shared/progress.js';
import * as B from '../shared/backup.js';
import { CONFIG } from '../shared/config.js';
import { newSeed } from '../shared/rng.js';
import { checkAnswer, answerText, formatHint } from '../shared/answer.js';
import { createKeypad } from '../shared/keypad.js';
import { TOPICS, TOPIC_BY_ID, generate } from './topics/index.js';
import { buildSeason, parSeconds, pickSprintTopic, seasonBadges, BADGE_LABELS, clampLevel } from './engine.js';

const app = document.getElementById('app');
const DEBUG = new URLSearchParams(location.search).has('debug');
let keypad = null;
let timers = [];
let run = null;

const clearTimers = () => { timers.forEach(t => (typeof t === 'number' ? clearTimeout(t) : t())); timers = []; };
const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const every = (fn, ms) => { const id = setInterval(fn, ms); timers.push(() => clearInterval(id)); };
const vibrate = () => { try { navigator.vibrate && navigator.vibrate(60); } catch { /* not supported */ } };
const stripHtml = s => String(s).replace(/<span class="fr"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, '$1/$2').replace(/<sup>(.*?)<\/sup>/g, '^$1').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const enabledTopics = () => TOPICS.filter(t => !(P.settings().topicsOff || []).includes(t.id));
const fmtSecs = B.fmtSecs;

function teardown() {
  clearTimers();
  if (keypad) { keypad.destroy(); keypad = null; }
  document.onkeydown = null;
}

function scrollTop() { window.scrollTo({ top: 0 }); }

// ---------- home ----------

function levelBoxes(level) {
  return `<span class="lvl" aria-label="level ${level} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</span>`;
}

function renderHome() {
  teardown();
  run = null;
  const m = P.meta();
  const bN = m.bests.seasonNormal, bH = m.bests.seasonHard;
  const sprintBest = t => { const v = m.bests.sprint?.[t]; return v == null ? 'No best yet' : `Best: <b>${v >= 0 ? '+' : ''}${v}</b>`; };
  const today = P.dayNumber();
  const weekRuns = m.runs.filter(r => today - r[0] < 7).length;
  const topics = enabledTopics();
  app.className = 'page wide';
  app.innerHTML = `
    <section class="hero">
      <h1 id="heroTitle">CAN YOU GO <span class="hot">25-0</span>?</h1>
      <p>25 mental-math games. Win them all for a perfect season.</p>
    </section>
    <div class="modes">
      <div class="card mode-card">
        <div class="head"><h2>Season</h2><span class="badge blue">25 games</span></div>
        <p>25 questions, getting harder like the real test. Then win back your losses in the playoffs.</p>
        <span class="spacer"></span>
        <hr class="dashed">
        <div class="bests"><span>${bN ? `Best: <b>${bN[0]}-${bN[1]}</b>` : 'No best yet'}</span><span>${bH ? `Best: <b>${bH[0]}-${bH[1]}</b>` : 'No best yet'}</span></div>
        <div class="btn-row">
          <button class="btn blue" data-go="season">Play Normal</button>
          <button class="btn" data-go="season-hard">Play Hard<small>+1 level</small></button>
        </div>
      </div>
      <div class="card mode-card">
        <div class="head"><h2>Sprint</h2><span class="badge orange">90 sec</span></div>
        <p>As many as you can. Right +1, wrong −1, skip 0.</p>
        <span class="spacer"></span>
        <hr class="dashed">
        <div class="bests"><span id="sprintBest">${sprintBest('mixed')}</span></div>
        <div class="sprint-pick">
          <select id="sprintTopic" aria-label="Sprint topic">
            <option value="mixed">Mixed</option>
            ${topics.map(t => `<option value="${t.id}">${esc(t.short)}</option>`).join('')}
          </select>
          <button class="btn orange" data-go="sprint">Play Sprint</button>
        </div>
      </div>
      <div class="card mode-card">
        <div class="head"><h2>Drill</h2><span class="badge green">Pick a topic</span></div>
        <p>10 questions, no clock. See the method after each one.</p>
        <span class="spacer"></span>
        <hr class="dashed">
        <div class="bests"><span>${m.lastRun?.mode === 'drill' ? `Last: <b>${esc(TOPIC_BY_ID[m.lastRun.topic]?.short || '')} ${m.lastRun.right}/${m.lastRun.total}</b>` : 'Learn a topic before racing it'}</span></div>
        <button class="btn green" data-go="drill">Choose Topic</button>
      </div>
    </div>
    <details class="card accordion" id="myTopics">
      <summary>My Topics</summary>
      <div class="inner">${renderTopicRows()}</div>
    </details>
    <details class="card accordion">
      <summary>How to Play</summary>
      <div class="inner">
        <p><b>Season:</b> 25 questions. Each right answer is a win (W), each wrong answer a loss (L). Games 1–10 are a warm-up, 21–25 are a step harder. Answer under the par time for a ⚡ par win. After the season, the Playoffs give you a fresh question for every loss.</p>
        <p><b>Sprint:</b> 90 seconds. Right +1, wrong −1, skip 0. Every miss is explained at the end.</p>
        <p><b>Drill:</b> 10 questions from one topic with no clock. The method shows after each answer.</p>
        <p><b>Answers:</b> type whole numbers, fractions like 3/4, or decimals. For "___ π" questions, type just the number in front of π. Each topic levels up (1–5) as you get them right and fast, and down if you miss a few.</p>
      </div>
    </details>
    <div class="home-foot"><span>Streak <b>${P.streakDays()} ${P.streakDays() === 1 ? 'day' : 'days'}</b></span><span>This week <b>${weekRuns} ${weekRuns === 1 ? 'run' : 'runs'}</b></span></div>`;

  app.querySelector('[data-go="season"]').onclick = () => startSeason(false);
  app.querySelector('[data-go="season-hard"]').onclick = () => startSeason(true);
  app.querySelector('[data-go="sprint"]').onclick = () => startSprint(app.querySelector('#sprintTopic').value);
  app.querySelector('[data-go="drill"]').onclick = pickDrill;
  app.querySelector('#sprintTopic').onchange = e => { app.querySelector('#sprintBest').innerHTML = sprintBest(e.target.value); };
  app.querySelectorAll('[data-drill]').forEach(b => (b.onclick = () => startDrill(b.dataset.drill)));
  attachLongPress(app.querySelector('#heroTitle'), openParentGate, CONFIG.LONG_PRESS_MS);
  if (location.hash === '#topics') app.querySelector('#myTopics').open = true;
  scrollTop();
}

function renderTopicRows() {
  const off = P.settings().topicsOff || [];
  return TOPICS.map(t => {
    const st = P.topicState(t.id);
    const acc = P.recentAccuracy(t.id);
    return `<div class="topic-row ${off.includes(t.id) ? 'off' : ''}">
      <span class="name">${esc(t.title)}</span>
      <span>${levelBoxes(st.level)} <span class="acc">${acc == null ? '—' : Math.round(acc * 100) + '%'}</span></span>
      <button class="btn green" data-drill="${t.id}" ${off.includes(t.id) ? 'disabled' : ''}>Drill</button>
    </div>`;
  }).join('');
}

function pickDrill() {
  const topics = enabledTopics();
  modal({
    title: 'Pick a topic',
    body: `<div class="pick-list">${topics.map(t => `<button class="btn ghost" data-t="${t.id}"><span>${esc(t.title)}</span>${levelBoxes(P.topicState(t.id).level)}</button>`).join('')}</div>`,
    actions: [{ label: 'Cancel' }],
    onOpen: (el, close) => el.querySelectorAll('[data-t]').forEach(b => (b.onclick = () => { close(); startDrill(b.dataset.t); })),
  });
}

// ---------- question generation ----------

function makeQuestion(tp, lv, usedKeys) {
  for (let i = 0; i < 20; i++) {
    const q = generate(tp, lv, newSeed());
    if (!usedKeys || !usedKeys.has(q.key)) { usedKeys && usedKeys.add(q.key); return q; }
  }
  return generate(tp, lv, newSeed());
}

// ---------- runs ----------

function levelsNow() { return Object.fromEntries(TOPICS.map(t => [t.id, P.topicState(t.id).level])); }

function startSeason(hard) {
  const topics = enabledTopics();
  if (!topics.length) return modal({ title: 'No topics', body: '<p>All topics are turned off in the parent panel.</p>', actions: [{ label: 'OK' }] });
  const slots = buildSeason({ topics, hard, levelOf: id => P.topicState(id).level, accOf: id => P.recentAccuracy(id) });
  const used = new Set();
  run = {
    mode: 'season', hard, id: P.newRunId(), t0: Date.now(), levelsBefore: levelsNow(),
    questions: slots.map(s => makeQuestion(s.tp, s.lv, used)), results: [], idx: 0,
  };
  run.parSecs = run.questions.reduce((a, q) => a + parSeconds(TOPIC_BY_ID[q.topic], q.level), 0);
  showQuestion();
}

function startDrill(tp) {
  const lv = P.topicState(tp).level;
  const used = new Set();
  run = {
    mode: 'drill', topic: tp, id: P.newRunId(), t0: Date.now(), levelsBefore: levelsNow(),
    questions: Array.from({ length: CONFIG.DRILL_QUESTIONS }, () => makeQuestion(tp, lv, used)), results: [], idx: 0,
  };
  showQuestion();
}

function startSprint(topicChoice) {
  const topics = topicChoice === 'mixed' ? enabledTopics() : [TOPIC_BY_ID[topicChoice]];
  run = {
    mode: 'sprint', topic: topicChoice, id: P.newRunId(), t0: Date.now(), levelsBefore: levelsNow(),
    pool: topics, used: new Set(), questions: [], results: [], idx: 0, score: 0, ends: Date.now() + CONFIG.SPRINT_SECONDS * 1000,
  };
  nextSprintQuestion();
  showQuestion();
}

function nextSprintQuestion() {
  const t = run.pool.length === 1 ? run.pool[0] : pickSprintTopic(run.pool, id => P.recentAccuracy(id));
  run.questions.push(makeQuestion(t.id, P.topicState(t.id).level, run.used));
}

function startPlayoffs() {
  const season = run;
  const losses = season.results.filter(r => !r.ok);
  if (!losses.length) return;
  const used = new Set(season.questions.map(q => q.key));
  run = {
    mode: 'playoffs', id: season.id, season, t0: Date.now(),
    questions: losses.map(r => makeQuestion(r.q.topic, r.q.level, used)), results: [], idx: 0,
  };
  showQuestion();
}

// ---------- question screen ----------

function headerHtml() {
  const n = run.questions.length;
  if (run.mode === 'season') {
    const w = run.results.filter(r => r.ok).length, l = run.results.length - w;
    return `<div class="play-head"><span>Game ${run.idx + 1} / ${n}</span><span>Record <span class="big">${w}-${l}</span></span></div>
      <div class="strip">${run.questions.map((_, i) => `<i class="${i < run.results.length ? (run.results[i].ok ? 'w' : 'l') : i === run.idx ? 'cur' : ''}"></i>`).join('')}</div>`;
  }
  if (run.mode === 'playoffs') {
    const w = run.results.filter(r => r.ok).length, l = run.results.length - w;
    return `<div class="play-head"><span>Playoffs ${run.idx + 1} / ${n}</span><span>Record <span class="big">${w}-${l}</span></span></div>`;
  }
  if (run.mode === 'drill') {
    return `<div class="play-head"><span>Drill · ${esc(TOPIC_BY_ID[run.topic].short)}</span><span class="big">${run.idx + 1} / ${n}</span></div>
      <div class="strip n10">${run.questions.map((_, i) => `<i class="${i < run.results.length ? (run.results[i].ok ? 'w' : 'l') : i === run.idx ? 'cur' : ''}"></i>`).join('')}</div>`;
  }
  return `<div class="play-head"><span id="sprintClock">${Math.max(0, Math.ceil((run.ends - Date.now()) / 1000))} s</span><span>Score <span class="big" id="sprintScore">${run.score >= 0 ? '+' : ''}${run.score}</span></span></div>
    <div class="timebar"><div id="timefill" style="transform:scaleX(${Math.max(0, (run.ends - Date.now()) / (CONFIG.SPRINT_SECONDS * 1000))})"></div></div>`;
}

function showQuestion() {
  teardown();
  const q = run.questions[run.idx];
  const topic = TOPIC_BY_ID[q.topic];
  const par = parSeconds(topic, q.level);
  app.className = 'page';
  app.innerHTML = `
    <div class="play">
      ${headerHtml()}
      <div class="card qcard" id="qcard">
        <span class="badge ghost tag">${esc(topic.title)} · Lvl ${q.level}</span>
        ${q.figure ? q.figure.replace('<svg class="fig"', '<svg class="fig"') : ''}
        <div class="prompt">${q.prompt}</div>
        <div class="answer-line">
          <span class="eq">=</span>
          <span class="answer-box" id="abox"><span id="aval"></span><span class="caret"></span></span>
          ${q.answer.type === 'pi' ? '<span class="unit">π</span>' : q.unit ? `<span class="unit">${esc(q.unit)}</span>` : ''}
          ${formatHint(q.answer) && q.answer.type !== 'pi' ? `<span class="hint">${formatHint(q.answer)}</span>` : ''}
        </div>
        ${run.mode === 'season' ? `<span class="parclock" id="parclock">0:00 / ${fmtSecs(par)}</span>` : ''}
      </div>
      <div id="below"></div>
      ${run.mode === 'sprint' ? '<div class="skip-row"><button class="btn ghost small" id="skipBtn">Skip →</button></div>' : ''}
      <div id="pad"></div>
      <div class="play-head"><span></span><button class="quit" id="quitBtn">Quit</button></div>
    </div>`;

  const aval = app.querySelector('#aval');
  keypad = createKeypad(app.querySelector('#pad'), {
    onChange: v => { aval.textContent = v.replace('-', '−'); },
    onEnter: v => submit(v),
  });
  const shownAt = performance.now();
  let valid = true;
  const onVis = () => { if (document.hidden) valid = false; };
  document.addEventListener('visibilitychange', onVis);
  timers.push(() => document.removeEventListener('visibilitychange', onVis));
  run.current = { q, shownAt, isValid: () => valid, par };

  app.querySelector('#quitBtn').onclick = confirmQuit;
  if (run.mode === 'season') {
    const pc = app.querySelector('#parclock');
    every(() => {
      const s = (performance.now() - shownAt) / 1000;
      pc.textContent = `${fmtSecs(s)} / ${fmtSecs(par)}`;
      pc.classList.toggle('over', s > par);
    }, 250);
  }
  if (run.mode === 'sprint') {
    app.querySelector('#skipBtn').onclick = () => submit(null);
    const fill = app.querySelector('#timefill'), clock = app.querySelector('#sprintClock');
    every(() => {
      const left = run.ends - Date.now();
      fill.style.transform = `scaleX(${Math.max(0, left / (CONFIG.SPRINT_SECONDS * 1000))})`;
      clock.textContent = `${Math.max(0, Math.ceil(left / 1000))} s`;
      if (left <= 0) finishSprint();
    }, 100);
  }
  if (DEBUG) window.__m = { q, answer: answerText(q.answer), run };
  scrollTop();
}

function confirmQuit() {
  modal({
    title: 'Quit this run?',
    body: `<p>${run.mode === 'season' ? 'An unfinished season isn\'t scored, but your answers still count toward your levels.' : 'Your answers so far are saved.'}</p>`,
    actions: [{ label: 'Keep playing' }, { label: 'Quit', kind: 'blue', onClick: () => { if (run.mode === 'sprint' && run.results.length) finishSprint(); else renderHome(); } }],
  });
}

function submit(input) {
  const { q, shownAt, isValid, par } = run.current;
  const ms = Math.round(performance.now() - shownAt);
  const valid = isValid();
  const skipped = input == null;
  const ok = !skipped && checkAnswer(q.answer, input);
  const underPar = ok && valid && ms <= par * 1000;
  const counted = run.mode === 'season' || run.mode === 'sprint';
  if (!skipped) {
    P.logAttempt({ g: '25-0', m: run.mode, tp: q.topic, lv: q.level, sd: q.seed, ok, in: String(input), ms: valid ? ms : null, par: underPar, run: run.id, counted, t: Date.now() });
  }
  run.results.push({ q, input, ok, ms, par: underPar, skipped });
  keypad.setEnabled(false);
  if (run.mode !== 'sprint') { // update the record and strip right away
    const head = document.createElement('div');
    head.innerHTML = headerHtml();
    app.querySelectorAll('.play > .play-head:first-child, .play > .strip').forEach(n => n.remove());
    app.querySelector('.play').prepend(...head.children);
  }

  if (run.mode === 'sprint') return sprintFeedback(ok, skipped);

  const card = app.querySelector('#qcard');
  const stamp = document.createElement('div');
  stamp.className = `stamp ${ok ? 'w' : 'l'}`;
  stamp.textContent = ok ? (underPar && run.mode === 'season' ? 'W ⚡' : 'W') : 'L ✕';
  card.appendChild(stamp);
  card.classList.add(ok ? 'flash-w' : 'flash-l');
  clearTimers();

  if (ok && run.mode !== 'drill') {
    later(advance, CONFIG.CORRECT_ADVANCE_MS);
    return;
  }
  if (!ok) { card.classList.add('shake'); vibrate(); }
  const below = app.querySelector('#below');
  below.innerHTML = `<div class="card reveal">
    <div class="top ${ok ? 'w' : 'l'}">${ok ? `✓ Right · ${answerText(q.answer)}` : `✕ You said ${esc(String(input).replace('-', '−'))} · Answer ${answerText(q.answer)}`}</div>
    <div class="method">${q.method}</div>
    <button class="btn blue" id="nextBtn">Next →</button>
  </div>`;
  const next = () => { document.onkeydown = null; advance(); };
  below.querySelector('#nextBtn').onclick = next;
  document.onkeydown = e => { if (e.key === 'Enter' && !document.querySelector('.modal-wrap')) { e.preventDefault(); next(); } };
  below.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function sprintFeedback(ok, skipped) {
  const card = app.querySelector('#qcard');
  if (!skipped) {
    run.score += ok ? 1 : -1;
    const f = document.createElement('div');
    f.className = `float ${ok ? 'plus' : 'minus'}`;
    f.textContent = ok ? '+1' : '−1';
    card.appendChild(f);
    card.classList.add(ok ? 'flash-w' : 'flash-l');
    if (!ok) vibrate();
  }
  setTimeout(() => {
    if (!run || run.mode !== 'sprint' || run.done) return;
    if (Date.now() >= run.ends) return finishSprint();
    run.idx++;
    nextSprintQuestion();
    showQuestion();
  }, skipped ? 60 : 260);
}

function advance() {
  run.idx++;
  if (run.idx < run.questions.length) return showQuestion();
  if (run.mode === 'season') return finishSeason();
  if (run.mode === 'drill') return finishDrill();
  if (run.mode === 'playoffs') return finishPlayoffs();
}

// ---------- finishing runs ----------

function levelChanges(before) {
  const after = levelsNow();
  const out = {};
  for (const id of Object.keys(after)) if (after[id] !== before[id]) out[id] = after[id] - before[id];
  return out;
}

function missesFor(results) {
  return results.filter(r => !r.ok && !r.skipped).map(r => ({
    tp: r.q.topic, lv: r.q.level, sd: r.q.seed,
    text: `${TOPIC_BY_ID[r.q.topic].short}: ${stripHtml(r.q.prompt).slice(0, 48)}${stripHtml(r.q.prompt).length > 48 ? '…' : ''}`,
    said: String(r.input), ans: answerText(r.q.answer),
  }));
}

async function autoBackup() {
  try { P.maybeCompact(); await B.backupNow(TOPICS); } catch (e) { console.warn('backup failed', e); }
}

function finishSeason() {
  teardown();
  const w = run.results.filter(r => r.ok).length, l = run.results.length - w;
  const par = run.results.filter(r => r.par).length;
  const secs = Math.round(run.results.reduce((a, r) => a + r.ms, 0) / 1000);
  const changes = levelChanges(run.levelsBefore);
  const badges = seasonBadges({ w, l, secs, parSecs: run.parSecs });
  const rec = { mode: 'season', hard: run.hard, w, l, par, secs, parSecs: run.parSecs, t: Date.now(), badges, levelChanges: changes, misses: missesFor(run.results) };
  const { newBest } = P.recordRun(rec);
  run.summary = { ...rec, newBest };
  autoBackup();
  renderSeasonResults();
}

function renderSeasonResults() {
  teardown();
  const season = run.mode === 'season' ? run : run.season;
  run = season;
  const s = season.summary;
  const best = P.meta().bests[s.hard ? 'seasonHard' : 'seasonNormal'];
  const byTopic = {};
  season.results.forEach((r, i) => { (byTopic[r.q.topic] = byTopic[r.q.topic] || []).push({ ...r, n: i + 1 }); });
  const losses = season.results.filter(r => !r.ok).length;
  const po = season.playoffs;
  app.className = 'page';
  app.innerHTML = `
    <div class="results">
      <div class="kicker">Season · ${s.hard ? 'Hard' : 'Normal'}</div>
      <div class="record">${s.w}-${s.l}</div>
      <div class="sub">${s.par} par wins · ${fmtSecs(s.secs)} (par ${fmtSecs(s.parSecs)}) · Best ${best ? `${best[0]}-${best[1]}` : '—'}${s.newBest ? ' <span class="new">★ New</span>' : ''}</div>
      ${s.badges.length || po?.l === 0 ? `<div class="badges">${[...s.badges, ...(po && po.l === 0 && po.w > 0 ? ['CLEAN_SWEEP'] : [])].map(b => `<span class="badge orange">${BADGE_LABELS[b]}</span>`).join('')}</div>` : ''}
      <div class="card">
        ${TOPICS.filter(t => byTopic[t.id]).map(t => {
          const rs = byTopic[t.id];
          const w = rs.filter(r => r.ok).length;
          const ch = s.levelChanges[t.id] || 0;
          return `<div class="rrow" data-t="${t.id}"><span class="name">${esc(t.title)}</span><span class="rec">${w}-${rs.length - w}</span>
            <span class="lv">Lvl ${P.topicState(t.id).level} ${ch > 0 ? '<span class="up">↑</span>' : ch < 0 ? '<span class="down">↓</span>' : ''}</span></div>
            <div class="rdetail" id="d-${t.id}" hidden>${rs.map(r => qItem(r, `Game ${r.n}`)).join('')}</div>`;
        }).join('')}
      </div>
      ${losses ? `<div class="card">
        <div class="play-head"><span>Playoffs</span><span>${po ? `<span class="big">${po.w}-${po.l}</span>` : `${losses} ${losses === 1 ? 'loss' : 'losses'} to win back`}</span></div>
        ${po ? '' : '<p style="margin:8px 0 12px;color:var(--muted)">Each loss comes back as a fresh question of the same kind.</p><button class="btn blue" id="playoffsBtn">Play Playoffs →</button>'}
      </div>` : ''}
      <div class="btn-row"><button class="btn ghost" id="shareBtn2">Share</button><button class="btn" id="homeBtn">Home</button></div>
    </div>`;
  app.querySelectorAll('.rrow').forEach(row => (row.onclick = () => { const d = app.querySelector(`#d-${row.dataset.t}`); d.hidden = !d.hidden; }));
  app.querySelector('#homeBtn').onclick = renderHome;
  app.querySelector('#shareBtn2').onclick = () => document.querySelector('#shareBtn').click();
  const pb = app.querySelector('#playoffsBtn');
  if (pb) pb.onclick = startPlayoffs;
  scrollTop();
}

function qItem(r, label) {
  const q = r.q;
  return `<div class="qitem">
    <div class="meta ${r.ok ? 'w' : 'l'}">${label} · ${r.skipped ? 'skipped' : r.ok ? `W${r.par && run.mode === 'season' ? ' ⚡' : ''}` : 'L'} · ${(r.ms / 1000).toFixed(1)} s</div>
    ${q.figure || ''}
    <div>${q.prompt}</div>
    <div class="m">${r.skipped ? '' : `You said <b>${esc(String(r.input).replace('-', '−'))}</b> · `}Answer <b>${answerText(q.answer)}</b><br>${q.method}</div>
  </div>`;
}

function finishPlayoffs() {
  const w = run.results.filter(r => r.ok).length, l = run.results.length - w;
  run.season.playoffs = { w, l };
  P.recordPlayoffs({ w, l });
  autoBackup();
  renderSeasonResults();
}

function finishDrill() {
  teardown();
  const right = run.results.filter(r => r.ok).length;
  const secs = Math.round((Date.now() - run.t0) / 1000);
  P.recordRun({ mode: 'drill', topic: run.topic, right, total: run.results.length, secs, t: Date.now(), levelChanges: {}, misses: missesFor(run.results) });
  autoBackup();
  const topic = TOPIC_BY_ID[run.topic];
  app.className = 'page';
  app.innerHTML = `
    <div class="results">
      <div class="kicker">Drill · ${esc(topic.title)}</div>
      <div class="record">${right}/${run.results.length}</div>
      <div class="sub">Level ${P.topicState(run.topic).level} · ${fmtSecs(secs)}</div>
      <div class="card">${run.results.map((r, i) => qItem(r, `Q${i + 1}`)).join('')}</div>
      <div class="btn-row"><button class="btn orange" id="sprintThis">Sprint this topic</button><button class="btn" id="homeBtn">Home</button></div>
    </div>`;
  const tp = run.topic;
  app.querySelector('#sprintThis').onclick = () => startSprint(tp);
  app.querySelector('#homeBtn').onclick = renderHome;
  scrollTop();
}

function finishSprint() {
  if (!run || run.done) return;
  run.done = true;
  teardown();
  const answered = run.results.filter(r => !r.skipped);
  const right = answered.filter(r => r.ok).length, wrong = answered.length - right;
  const skipped = run.results.filter(r => r.skipped).length;
  const rec = { mode: 'sprint', topic: run.topic, score: right - wrong, right, wrong, skipped, secs: CONFIG.SPRINT_SECONDS, t: Date.now(), levelChanges: levelChanges(run.levelsBefore), misses: missesFor(run.results) };
  const { newBest } = P.recordRun(rec);
  autoBackup();
  const best = P.meta().bests.sprint?.[run.topic];
  const reviewList = run.results.filter(r => !r.ok);
  const name = run.topic === 'mixed' ? 'Mixed' : TOPIC_BY_ID[run.topic].title;
  app.className = 'page';
  app.innerHTML = `
    <div class="results">
      <div class="kicker">Sprint · ${esc(name)}</div>
      <div class="record">${rec.score >= 0 ? '+' : ''}${rec.score}</div>
      <div class="sub">${right} right · ${wrong} wrong · ${skipped} skipped · Best ${best >= 0 ? '+' : ''}${best}${newBest ? ' <span class="new">★ New</span>' : ''}</div>
      ${reviewList.length ? `<div class="card"><div class="play-head" style="margin-bottom:8px"><span>Misses & skips</span><span>${reviewList.length}</span></div><div class="rdetail">${reviewList.map((r, i) => qItem(r, `#${i + 1}`)).join('')}</div></div>` : '<div class="card"><b>Clean sprint — no misses!</b></div>'}
      <div class="btn-row"><button class="btn orange" id="againBtn">Again</button><button class="btn" id="homeBtn">Home</button></div>
    </div>`;
  const tp = run.topic;
  app.querySelector('#againBtn').onclick = () => startSprint(tp);
  app.querySelector('#homeBtn').onclick = renderHome;
  scrollTop();
}

// ---------- parent panel (design §6.9) ----------

async function hashPin(pin) {
  const data = new TextEncoder().encode(`mtrain:${pin}`);
  if (crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 0; for (const b of data) h = (h * 31 + b) >>> 0; return String(h);
}

function openParentGate() {
  const s = P.settings();
  const setting = !s.pinHash;
  modal({
    title: setting ? 'Set a parent code' : 'Parent code',
    body: `<p>${setting ? 'Choose a 4-digit code for the parent panel. It only prevents accidental changes.' : 'Enter the 4-digit code.'}</p>
      <input type="password" inputmode="numeric" maxlength="4" class="pin-input" id="pin" autocomplete="off">
      <div class="note error" id="pinNote"></div>`,
    actions: [
      { label: 'Cancel' },
      {
        label: setting ? 'Save' : 'Open', kind: 'blue',
        onClick: (el, close) => {
          const pin = el.querySelector('#pin').value;
          if (!/^\d{4}$/.test(pin)) { el.querySelector('#pinNote').textContent = 'Enter 4 digits.'; return false; }
          hashPin(pin).then(h => {
            if (setting) { P.saveSettings({ pinHash: h }); close(); openParentPanel(); }
            else if (h === s.pinHash) { close(); openParentPanel(); }
            else el.querySelector('#pinNote').textContent = 'That code is not right.';
          });
          return false;
        },
      },
    ],
    onOpen: el => setTimeout(() => el.querySelector('#pin').focus(), 50),
  });
}

function openParentPanel() {
  const s = P.settings();
  const st = B.backupStatus();
  const off = new Set(s.topicsOff || []);
  modal({
    title: 'Parent panel',
    body: `
      <div class="panel-section">Device name</div>
      <input type="text" id="devName" maxlength="30" value="${esc(s.deviceName || '')}" placeholder="e.g. iPad">
      <div class="panel-section">Topics & levels</div>
      ${TOPICS.map(t => `<div class="panel-row"><label><input type="checkbox" data-on="${t.id}" ${off.has(t.id) ? '' : 'checked'}> ${esc(t.title)}</label>
        <select data-lv="${t.id}">${[1, 2, 3, 4, 5].map(l => `<option ${P.topicState(t.id).level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`).join('')}
      <div class="panel-section">Backup</div>
      <p>${st.enabled ? `Auto-backup on · last: ${st.lastOkAt ? new Date(st.lastOkAt).toLocaleString() : 'never'}${st.pending ? ' · pending' : ''}` : 'Auto-backup is not set up (see README). Send Progress still works.'}</p>
      ${st.log.length ? `<p style="font-family:var(--mono);font-size:12px">${st.log.map(e => `${new Date(e.t).toLocaleString()} ${e.ok ? 'ok' : 'failed: ' + esc(e.error)}`).join('<br>')}</p>` : ''}
      <div class="panel-actions">
        <button class="btn ghost small" id="pRestore">Restore</button>
        <button class="btn ghost small" id="pBackup" ${st.enabled ? '' : 'disabled'}>Back up now</button>
        <button class="btn ghost small" id="pExport">Export file</button>
        <button class="btn ghost small" id="pImport">Import file</button>
      </div>
      <input type="file" id="pFile" accept="application/json,.json" hidden>
      <div class="note" id="pNote"></div>`,
    actions: [{ label: 'Close' }, {
      label: 'Save', kind: 'blue',
      onClick: el => {
        const topicsOff = [...el.querySelectorAll('[data-on]')].filter(c => !c.checked).map(c => c.dataset.on);
        if (topicsOff.length === TOPICS.length) { el.querySelector('#pNote').textContent = 'Keep at least one topic on.'; return false; }
        P.saveSettings({ deviceName: el.querySelector('#devName').value.trim().slice(0, 30), topicsOff });
        el.querySelectorAll('[data-lv]').forEach(sel => { const l = Number(sel.value); if (P.topicState(sel.dataset.lv).level !== l) P.setLevel(sel.dataset.lv, clampLevel(l)); });
        renderHome();
      },
    }],
    onOpen: (el, close) => {
      const note = el.querySelector('#pNote');
      el.querySelector('#pRestore').onclick = () => {
        close();
        modal({
          title: 'Restore progress',
          body: '<p>Paste a whole progress message (or just the code starting with MT1.).</p><textarea id="paste"></textarea>',
          actions: [{ label: 'Cancel' }, { label: 'Next', kind: 'blue', onClick: el2 => { restoreFromText(el2.querySelector('#paste').value, { onDone: renderHome }); } }],
        });
      };
      el.querySelector('#pBackup').onclick = async () => { note.textContent = 'Sending…'; const r = await B.backupNow(TOPICS); note.textContent = r === 'sent' ? 'Backup sent.' : `Backup ${r}.`; };
      el.querySelector('#pExport').onclick = async () => {
        const snap = P.snapshot();
        const blob = new Blob([JSON.stringify(snap)], { type: 'application/json' });
        const file = new File([blob], `m-train-backup-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch { /* fall through */ } }
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
      const fileIn = el.querySelector('#pFile');
      el.querySelector('#pImport').onclick = () => fileIn.click();
      fileIn.onchange = async () => {
        const f = fileIn.files[0]; if (!f) return;
        try { const snap = JSON.parse(await f.text()); close(); confirmRestore(snap, { onDone: renderHome }); }
        catch { note.textContent = 'That file could not be read.'; }
      };
    },
  });
}

// ---------- boot ----------

await initShell({
  current: '25-0',
  topics: TOPICS,
  extraMenu: [{ icon: '▦', label: 'My Topics', onClick: () => { renderHome(); app.querySelector('#myTopics').open = true; app.querySelector('#myTopics').scrollIntoView({ behavior: 'smooth' }); } }],
});
renderHome();

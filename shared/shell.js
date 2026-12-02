// M Train app shell: title bar, menu drawer, Send Progress, About,
// restore-link handling, and a small modal helper used by every game.

import * as P from './progress.js';
import * as B from './backup.js';

export const ROOT = new URL('../', import.meta.url);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ICONS = {
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="square"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="square" stroke-linejoin="miter"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 13v7h14v-7"/></svg>',
};

export function modal({ title, body, actions = [], onOpen, dismissible = true }) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    ${title ? `<h2>${esc(title)}</h2>` : ''}
    <div class="body">${body}</div>
    ${actions.length ? `<div class="btn-row">${actions.map((a, i) => `<button class="btn ${a.kind || 'ghost'}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}
  </div>`;
  const close = () => wrap.remove();
  wrap.addEventListener('click', e => {
    if (e.target === wrap && dismissible) close();
    const b = e.target.closest('[data-i]');
    if (b) {
      const a = actions[Number(b.dataset.i)];
      const keepOpen = a.onClick && a.onClick(wrap, close) === false;
      if (!keepOpen) close();
    }
  });
  document.body.appendChild(wrap);
  if (onOpen) onOpen(wrap, close);
  return { el: wrap, close };
}

function fmtAgo(t) {
  if (!t) return 'never';
  const d = new Date(t);
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).toLowerCase();
  if (P.dayNumber(t) === P.dayNumber()) return `today ${time}`;
  if (P.dayNumber(t) === P.dayNumber() - 1) return `yesterday ${time}`;
  return `${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} ${time}`;
}

let gamesPromise = null;
export function games() {
  if (!gamesPromise) gamesPromise = fetch(new URL('data/games.json', ROOT), { cache: 'no-cache' }).then(r => r.json());
  return gamesPromise;
}

let reportTopics = [];

// current: id of the game on this page; topics: list used for reports.
export async function initShell({ current = null, topics = [], extraMenu = [] } = {}) {
  reportTopics = topics;
  if ('serviceWorker' in navigator) {
    // updateViaCache 'none': the browser always checks sw.js itself for changes.
    navigator.serviceWorker.register(new URL('sw.js', ROOT), { updateViaCache: 'none' }).catch(() => {});
  }
  const list = await games();

  const bar = document.createElement('header');
  bar.className = 'topbar';
  bar.innerHTML = `
    <button class="icon-btn" id="menuBtn" aria-label="Open menu">${ICONS.menu}</button>
    <a class="brand" href="${ROOT.href}">M Train</a>
    <span class="spacer"></span>
    <button class="icon-btn plain" id="shareBtn" aria-label="Send progress">${ICONS.share}</button>`;
  document.body.prepend(bar);

  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  const drawer = document.createElement('nav');
  drawer.className = 'drawer';
  drawer.setAttribute('aria-label', 'Menu');
  document.body.append(scrim, drawer);

  const renderDrawer = () => {
    const st = B.backupStatus();
    let foot = '', warn = false;
    if (!st.enabled) foot = 'auto-backup: not set up';
    else if (st.pending) { foot = 'backup pending (will retry)'; warn = true; }
    else foot = `last backup: ${fmtAgo(st.lastOkAt)}`;
    drawer.innerHTML = `
      <a class="brand" href="${ROOT.href}">M Train</a>
      <div class="label">Games</div>
      ${list.map(g => g.status === 'live'
        ? `<a class="drawer-item ${g.id === current ? 'current' : ''}" href="${new URL(g.path, ROOT).href}"><span class="ico">▶</span>${esc(g.title)}<span class="tail">${g.id === current ? '●' : ''}</span></a>`
        : `<div class="drawer-item soon"><span class="ico">·</span>${esc(g.title)}<span class="tail">soon</span></div>`).join('')}
      <hr>
      ${extraMenu.map((m, i) => `<button class="drawer-item" data-extra="${i}"><span class="ico">${m.icon}</span>${esc(m.label)}</button>`).join('')}
      <button class="drawer-item" data-act="share"><span class="ico">⤴</span>Send Progress</button>
      <button class="drawer-item" data-act="about"><span class="ico">ⓘ</span>About</button>
      <div class="drawer-foot ${warn ? 'warn' : ''}">${esc(foot)}</div>`;
  };

  const openMenu = () => { renderDrawer(); document.body.classList.add('menu-open'); };
  const closeMenu = () => document.body.classList.remove('menu-open');
  bar.querySelector('#menuBtn').addEventListener('click', openMenu);
  scrim.addEventListener('click', closeMenu);
  drawer.addEventListener('click', e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    const extra = e.target.closest('[data-extra]')?.dataset.extra;
    if (act === 'share') { closeMenu(); openShare(); }
    if (act === 'about') { closeMenu(); openAbout(); }
    if (extra != null) { closeMenu(); extraMenu[Number(extra)].onClick(); }
    if (e.target.closest('a')) closeMenu();
  });
  let sx = null;
  drawer.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  drawer.addEventListener('touchend', e => {
    if (sx != null && sx - e.changedTouches[0].clientX > 50) closeMenu();
    sx = null;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  bar.querySelector('#shareBtn').addEventListener('click', openShare);

  B.flushOutbox();

  if (location.hash.startsWith('#restore=')) {
    const text = decodeURIComponent(location.hash.slice('#restore='.length));
    history.replaceState(null, '', location.pathname + location.search);
    restoreFromText(text);
  }
  return { games: list, share: openShare };
}

export function attachLongPress(el, fn, ms = 700) {
  let timer = null;
  const start = () => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const cancel = () => clearTimeout(timer);
  el.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, cancel));
  el.addEventListener('contextmenu', e => e.preventDefault());
}

export async function openShare() {
  const report = await B.buildReport(reportTopics);
  modal({
    title: 'Send progress',
    body: `<p>This sends your records and topic levels, plus a backup code so your progress can never get lost.</p>
           <div class="report-preview">${esc(report.text)}</div>
           <div class="note" id="shareNote"></div>`,
    actions: [
      { label: 'Close' },
      {
        label: 'Send', kind: 'blue',
        onClick: (el) => {
          B.share(report.text).then(r => {
            const note = el.querySelector('#shareNote');
            if (!note) return;
            note.textContent = r === 'shared' ? 'Sent. Thanks!' : r === 'copied' ? 'Copied. Paste it into a message.' : r === 'cancelled' ? '' : 'Select the text above and copy it.';
          });
          return false;
        },
      },
    ],
  });
}

function openAbout() {
  modal({
    title: 'About M Train',
    body: `<p>Quick math games, a few minutes at a time.</p>
           <p>Your progress is saved on this device. ${B.autoBackupEnabled()
             ? 'After every game it is also backed up to a parent\'s Google Sheet automatically, so it can\'t get lost if browser data is cleared.'
             : 'Use Send Progress now and then. Each message includes a backup code, so your progress can be restored if browser data is cleared.'}</p>
           <p>No names or personal details are stored.</p>`,
    actions: [{ label: 'OK', kind: 'blue' }],
  });
}

export async function restoreFromText(text, { onDone } = {}) {
  let snap;
  try { snap = await B.decode(text); }
  catch (e) { modal({ title: 'Restore progress', body: `<p class="error">${esc(e.message)}</p>`, actions: [{ label: 'OK' }] }); return; }
  confirmRestore(snap, { onDone });
}

export function confirmRestore(snap, { onDone } = {}) {
  if (!snap || snap.v !== 1 || typeof snap.topics !== 'object') {
    modal({ title: 'Restore progress', body: '<p class="error">That is not an M Train backup.</p>', actions: [{ label: 'OK' }] });
    return;
  }
  const nTopics = Object.keys(snap.topics).length;
  const when = new Date(snap.t).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const has = P.hasProgress();
  modal({
    title: 'Restore progress',
    body: `<p>Backup from <b>${esc(snap.settings?.deviceName || 'an unnamed device')}</b>, ${esc(when)}</p>
           <p>${nTopics} topics played · ${(snap.runs || []).length} runs</p>
           <p>This device has: ${has ? 'progress saved. Each topic keeps whichever is newer, and bests keep the higher score.' : 'nothing saved'}</p>`,
    actions: [
      { label: 'Cancel' },
      {
        label: 'Restore', kind: 'blue',
        onClick: () => {
          P.restore(snap);
          if (onDone) onDone();
          modal({ title: 'Restored', body: '<p>Progress restored.</p>', actions: [{ label: 'OK', kind: 'blue', onClick: () => location.reload() }] });
        },
      },
    ],
  });
}

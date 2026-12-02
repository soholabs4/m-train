// Answer parsing and checking (design §4.2). Pure functions, no DOM.
//
// Answers from generators:
//   { type: 'int',  value: 30 }
//   { type: 'frac', n: 3, d: 4 }        reduced fraction (may be a whole number)
//   { type: 'pi',   n: 9, d: 2 }        coefficient of π, typed without the π
//   { type: 'dec',  n: 23, d: 10 }      exact value; typed as a decimal or fraction

import { Q, qeq } from './math.js';

// Parses what he typed into an exact rational, or null if it isn't a number.
export function parseInput(raw) {
  let s = String(raw ?? '').replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/,/g, '');
  if (s.startsWith('+')) s = s.slice(1);
  if (!s) return null;
  let m = /^(-?)(\d+)\/(\d+)$/.exec(s);
  if (m) {
    const d = Number(m[3]);
    if (d === 0) return null;
    return Q((m[1] ? -1 : 1) * Number(m[2]), d);
  }
  m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (!m[2] && !m[3])) return null;
  const whole = m[2] || '0';
  const fracPart = (m[3] || '').replace(/0+$/, '');
  const d = 10 ** fracPart.length;
  const n = Number(whole) * d + (fracPart ? Number(fracPart) : 0);
  return Q((m[1] ? -1 : 1) * n, d);
}

export function answerValue(ans) {
  if (ans.type === 'int') return Q(ans.value, 1);
  return Q(ans.n, ans.d);
}

export function checkAnswer(ans, raw) {
  const v = parseInput(raw);
  if (!v) return false;
  return qeq(v, answerValue(ans));
}

// How the correct answer is shown on the reveal ("30", "3/4", "9/2 π", "2.3").
export function answerText(ans) {
  if (ans.type === 'int') return String(ans.value).replace('-', '−');
  const { n, d } = Q(ans.n, ans.d);
  if (ans.type === 'dec') {
    const v = n / d;
    return String(Math.round(v * 100) / 100).replace('-', '−');
  }
  const core = d === 1 ? `${n}` : `${n}/${d}`;
  return (ans.type === 'pi' ? `${core}π` : core).replace('-', '−');
}

// Small hint under the input box.
export function formatHint(ans) {
  if (ans.type === 'pi') return '___ π';
  if (ans.type === 'frac') return ans.d === 1 ? '' : 'fraction';
  if (ans.type === 'dec') return 'decimal';
  return '';
}

export const int = value => ({ type: 'int', value });
export const fracAns = q => (q.d === 1 ? { type: 'int', value: q.n } : { type: 'frac', n: q.n, d: q.d });
export const piAns = q => ({ type: 'pi', n: q.n, d: q.d });
export const decAns = q => ({ type: 'dec', n: q.n, d: q.d });

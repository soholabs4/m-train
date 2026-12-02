// Percents & Ratios
import { Q, gcd, qhtml } from '../../shared/math.js';
import { int } from '../../shared/answer.js';

export default {
  id: 'percents',
  title: 'Percents & Ratios',
  short: 'Percents',
  parOffset: 0,
  forms: [
    {
      id: 'pct-of', levels: [1, 2, 3],
      make(L, r) {
        const p = r.pick([[10, 20, 25, 50, 75], [5, 15, 30, 40, 60, 80], [35, 45, 65, 120, 150, 175]][L - 1]);
        const unit = 100 / gcd(p, 100);
        const N = unit * r.int(L === 1 ? 1 : 2, L === 1 ? Math.max(2, Math.floor(200 / unit)) : Math.max(3, Math.floor(400 / unit)));
        const ans = (p * N) / 100;
        return {
          prompt: `What is <b>${p}%</b> of <b>${N}</b>?`,
          answer: int(ans),
          method: `${p}% = ${p}/100, so ${p}/100 × ${N} = ${ans}`,
          verify: () => Math.round(N * p) / 100,
        };
      },
    },
    {
      id: 'what-pct', levels: [1, 2, 3, 4],
      make(L, r) {
        const b = r.pick([[10, 20, 50, 100], [20, 25, 40, 50, 200], [25, 40, 80, 125, 250], [16, 40, 80, 125, 160, 400]][L - 1]);
        const step = 100 / gcd(b, 100);
        const k = r.int(1, Math.max(1, Math.floor((L >= 3 ? 1.6 : 1) * b / step)));
        const a = k * step * b / 100;
        const pct = (a * 100) / b;
        return {
          prompt: `<b>${a}</b> is what percent of <b>${b}</b>?`,
          answer: int(pct), unit: '%',
          method: `${a} ÷ ${b} = ${a / b}, which is ${pct}%`,
          verify: () => Math.round((a / b) * 10000) / 100,
        };
      },
    },
    {
      id: 'ratio-split', levels: [1, 2, 3, 4, 5],
      make(L, r) {
        const parts = L <= 2 ? [r.int(1, 4), r.int(1, 5)] : [r.int(1, 4), r.int(2, 6), r.int(3, 9)];
        const sum = parts.reduce((x, y) => x + y, 0);
        const unit = r.int(L <= 2 ? 2 : 3, L <= 2 ? 12 : 20);
        const N = sum * unit;
        const largest = r.chance(0.5);
        const target = largest ? Math.max(...parts) : Math.min(...parts);
        return {
          prompt: `Split <b>${N}</b> in the ratio <b>${parts.join(' : ')}</b>. What is the ${largest ? 'largest' : 'smallest'} share?`,
          answer: int(target * unit),
          method: `${parts.join(' + ')} = ${sum} parts, so one part is ${N} ÷ ${sum} = ${unit}; ${target} parts = ${target * unit}`,
          verify: () => (N * target) / sum,
        };
      },
    },
    {
      id: 'ratio-scale', levels: [1, 2, 3],
      make(L, r) {
        let a = r.int(2, 5 + L), b = r.int(2, 6 + L);
        if (a === b) b++;
        const g = gcd(a, b); a /= g; b /= g;
        const k = r.int(2, 4 + 3 * L);
        const [x, y] = r.pick([['boys', 'girls'], ['red', 'blue marbles'], ['cats', 'dogs'], ['apples', 'oranges']]);
        return {
          prompt: `The ratio of ${x} to ${y} is <b>${a} : ${b}</b>. There are <b>${a * k}</b> ${x}. How many ${y}?`,
          answer: int(b * k),
          method: `${a * k} ÷ ${a} = ${k} per part, so ${y}: ${b} × ${k} = ${b * k}`,
          verify: () => (a * k * b) / a,
        };
      },
    },
    {
      id: 'successive', levels: [2, 3, 4, 5],
      make(L, r) {
        let x, y, res;
        do {
          x = r.pick([10, 20, 25, 40, 50]);
          y = r.pick([10, 20, 25, 40, 50, 60, 100]);
          res = (100 - x) * (100 + y) / 100;
        } while (!Number.isInteger(res));
        const downFirst = r.chance(0.6);
        const net = L >= 4;
        const desc = downFirst ? `goes <b>down ${x}%</b>, then <b>up ${y}%</b>` : `goes <b>up ${y}%</b>, then <b>down ${x}%</b>`;
        const ans = net ? res - 100 : res;
        return {
          prompt: net
            ? `A price ${desc}. What is the net percent change? (negative if it went down)`
            : `A price ${desc}. The new price is what percent of the original?`,
          answer: int(ans), unit: '%',
          method: `${(100 - x) / 100} × ${(100 + y) / 100} = ${res / 100}, so ${res}% of the original${net ? ` → change ${ans}%` : ''}`,
          verify: () => Math.round(100 * (1 - x / 100) * (1 + y / 100)) - (net ? 100 : 0),
        };
      },
    },
    {
      id: 'fewest', levels: [3, 4, 5],
      make(L, r) {
        let p;
        do { p = r.int(L === 3 ? 10 : 51, 99); } while (100 / gcd(p, 100) < (L === 3 ? 4 : 10) || p % 10 === 0);
        const n = 100 / gcd(p, 100);
        const q = Q(p, 100);
        return {
          prompt: `Exactly <b>${p}%</b> of the people asked said yes. What is the fewest number of people who could have been asked?`,
          answer: int(n),
          method: `${p}% = ${qhtml(q)} in lowest terms, so the total must be a multiple of ${n}`,
          verify: () => { for (let t = 1; t <= 100; t++) if ((p * t) % 100 === 0) return t; return -1; },
        };
      },
    },
    {
      id: 'pct-change', levels: [2, 3, 4],
      make(L, r) {
        const from = r.pick([20, 25, 40, 50, 60, 80, 120, 150, 200]);
        const step = 100 / gcd(from, 100);
        let k;
        // percent change = k × step; keep it above −100% so the new price is positive
        do { k = r.int(-Math.floor(99 / step), Math.floor(100 / step) * (L >= 3 ? 2 : 1)); } while (k === 0);
        const to = from + (k * step * from) / 100;
        const pct = k * step;
        return {
          prompt: `A price changes from <b>$${from}</b> to <b>$${to}</b>. What is the percent change? (negative if it went down)`,
          answer: int(pct), unit: '%',
          method: `change ${to - from} ÷ original ${from} = ${(to - from) / from} → ${pct}%`,
          verify: () => Math.round(((to - from) / from) * 10000) / 100,
        };
      },
    },
    {
      id: 'reverse-pct', levels: [3, 4, 5],
      make(L, r) {
        const off = r.pick(L === 3 ? [10, 20, 25, 50] : [15, 20, 25, 30, 40, 60]);
        const keep = 100 - off;
        const unit = 100 / gcd(keep, 100);
        const orig = unit * r.int(2, Math.max(3, Math.floor(300 / unit)));
        const sale = (orig * keep) / 100;
        const up = L === 5 && r.chance(0.5);
        if (up) {
          const inc = r.pick([20, 25, 50]);
          const k = 100 / gcd(100 + inc, 100);
          const o2 = k * r.int(2, 20);
          const after = (o2 * (100 + inc)) / 100;
          return {
            prompt: `After a <b>${inc}%</b> increase, the price is <b>$${after}</b>. What was the original price?`,
            answer: int(o2), unit: '$',
            method: `$${after} is ${100 + inc}% of the original, so ${after} ÷ ${(100 + inc) / 100} = ${o2}`,
            verify: () => Math.round((after * 100) / (100 + inc)),
          };
        }
        return {
          prompt: `After a <b>${off}%</b> discount, an item costs <b>$${sale}</b>. What was the original price?`,
          answer: int(orig), unit: '$',
          method: `$${sale} is ${keep}% of the original, so ${sale} ÷ ${keep / 100} = ${orig}`,
          verify: () => Math.round((sale * 100) / keep),
        };
      },
    },
  ],
};

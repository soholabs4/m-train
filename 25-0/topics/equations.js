// Quick Equations
import { int } from '../../shared/answer.js';

export default {
  id: 'equations',
  title: 'Quick Equations',
  short: 'Equations',
  parOffset: 5,
  forms: [
    {
      id: 'linear', levels: [1, 2, 3],
      make(L, r) {
        const x = r.int(-3 * (L - 1), 12 + 4 * L) || 5;
        if (L === 1) {
          const a = r.int(2, 5), b = r.int(1, 30);
          return { prompt: `<b>${a}x + ${b} = ${a * x + b}</b>. What is x?`, answer: int(x), method: `${a}x = ${a * x}, so x = ${x}`, verify: () => (a * x + b - b) / a };
        }
        const a = r.int(2, 9), b = r.int(1, 20), c = r.int(1, a - 1), d = (a - c) * x + b;
        return {
          prompt: `<b>${a}x + ${b} = ${c}x + ${d}</b>. What is x?`, answer: int(x),
          method: `${a - c}x = ${d - b}, so x = ${x}`, verify: () => (d - b) / (a - c),
        };
      },
    },
    {
      id: 'ages', levels: [1, 2, 3, 4],
      make(L, r) {
        const kid = r.int(4, 14), k = r.int(2, 4);
        const parent = kid * k;
        if (L <= 2) {
          const sumAges = kid + parent;
          return {
            prompt: `A parent is <b>${k} times</b> as old as their child. Their ages add up to <b>${sumAges}</b>. How old is the child?`,
            answer: int(kid), method: `child + ${k}·child = ${k + 1}·child = ${sumAges}, so child = ${kid}`,
            verify: () => sumAges / (k + 1),
          };
        }
        // in `yrs` years the parent will be k2 times as old: k·c + y = k2(c + y) → y = c(k − k2)/(k2 − 1)
        const k3 = r.int(3, 5), k2 = r.int(2, k3 - 1);
        const c3 = r.int(3, 14);
        const yrs = (c3 * (k3 - k2)) / (k2 - 1);
        if (!Number.isInteger(yrs) || yrs < 1 || yrs > 30) return this.make(L, r);
        return this.agesAnswer(c3, k3, k2, yrs);
      },
      agesAnswer(kid, k, k2, yrs) {
        return {
          prompt: `A parent is <b>${k} times</b> as old as their child now. In <b>${yrs} years</b>, the parent will be <b>${k2} times</b> as old. How old is the child now?`,
          answer: int(kid), method: `${k}c + ${yrs} = ${k2}(c + ${yrs}) → c = ${kid}`,
          verify: () => { for (let c = 1; c < 100; c++) if (k * c + yrs === k2 * (c + yrs)) return c; return -1; },
        };
      },
    },
    {
      id: 'sum-diff', levels: [1, 2, 3],
      make(L, r) {
        const big = r.int(10, 40 * L), small = r.int(1, big - 1);
        return {
          prompt: `Two numbers add up to <b>${big + small}</b>. Their difference is <b>${big - small}</b>. What is the larger number?`,
          answer: int(big), method: `Larger = (sum + difference) ÷ 2 = (${big + small} + ${big - small}) ÷ 2 = ${big}`,
          verify: () => ((big + small) + (big - small)) / 2,
        };
      },
    },
    {
      id: 'consec', levels: [2, 3, 4],
      make(L, r) {
        const n = r.int(3, 3 + L), a = r.int(5, 30 * L), step = r.pick(L >= 3 ? [1, 2] : [1]);
        let s = 0; for (let i = 0; i < n; i++) s += a + i * step;
        const kind = step === 2 ? (a % 2 ? 'odd' : 'even') + ' ' : '';
        const askLargest = r.chance(0.5);
        return {
          prompt: `The sum of <b>${n}</b> consecutive ${kind}integers is <b>${s}</b>. What is the ${askLargest ? 'largest' : 'smallest'}?`,
          answer: int(askLargest ? a + (n - 1) * step : a),
          method: `The middle (average) is ${s} ÷ ${n} = ${s / n}; the numbers are ${Array.from({ length: n }, (_, i) => a + i * step).join(', ')}`,
          verify: () => { for (let x = -500; x < 5000; x++) { let t = 0; for (let i = 0; i < n; i++) t += x + i * step; if (t === s) return askLargest ? x + (n - 1) * step : x; } return null; },
        };
      },
    },
    {
      id: 'more-than-twice', levels: [2, 3, 4],
      make(L, r) {
        const y = r.int(3, 10 * L), k = r.int(2, 3), m = r.int(1, 10), x = k * y + m;
        return {
          prompt: `One number is <b>${m} more than ${k === 2 ? 'twice' : 'three times'}</b> another. Together they add up to <b>${x + y}</b>. What is the larger number?`,
          answer: int(x), method: `y + (${k}y + ${m}) = ${x + y} → ${k + 1}y = ${x + y - m} → y = ${y}, larger = ${x}`,
          verify: () => { for (let t = 0; t < 1000; t++) if (t + k * t + m === x + y) return k * t + m; return -1; },
        };
      },
    },
    {
      id: 'equal-spaced', levels: [3, 4, 5],
      make(L, r) {
        const small = r.int(2, 10 + 5 * L), k = r.int(2, 5);
        const large = k * small;
        if ((small + large) % 2) return this.make(L, r);
        const mid = (small + large) / 2;
        return {
          prompt: `Three numbers are equally spaced on a number line. The middle one is <b>${mid}</b>, and the largest is <b>${k} times</b> the smallest. What is the smallest?`,
          answer: int(small), method: `Middle = average of the ends: s + ${k}s = 2 × ${mid} → ${k + 1}s = ${2 * mid} → s = ${small}`,
          verify: () => (2 * mid) / (k + 1),
        };
      },
    },
    {
      id: 'ratio-change', levels: [4, 5],
      make(L, r) {
        // boys:girls = a:1 ... after changes = c:d
        for (;;) {
          const g = r.int(5, 20), a = r.int(2, 4), boys = a * g, out = r.int(2, 8), inn = r.int(2, 8);
          const nb = boys - out, ng = g + inn;
          const c = nb, d = ng;
          const gg = (x, y) => (y ? gg(y, x % y) : x);
          const G = gg(c, d), rc = c / G, rd = d / G;
          if (rc > 6 || rd > 6 || nb <= 0) continue;
          const askTotal = L === 4 || r.chance(0.5);
          return {
            prompt: `A club has <b>${a} times</b> as many boys as girls. Then <b>${out}</b> boys leave and <b>${inn}</b> girls join, and now the ratio of boys to girls is <b>${rc} : ${rd}</b>. ${askTotal ? 'How many members are there now?' : 'How many more boys than girls are there now?'}`,
            answer: int(askTotal ? nb + ng : nb - ng),
            method: `(${a}g − ${out}) : (g + ${inn}) = ${rc} : ${rd} → g = ${g}; now ${nb} boys and ${ng} girls`,
            verify: () => { for (let t = 1; t < 500; t++) if ((a * t - out) * rd === (t + inn) * rc && a * t - out > 0) return askTotal ? a * t - out + t + inn : a * t - out - t - inn; return null; },
          };
        }
      },
    },
    {
      id: 'coins-eq', levels: [3, 4, 5],
      make(L, r) {
        const q = r.int(2, 6 + 2 * L), d = r.int(2, 6 + 2 * L);
        const n = q + d, cents = 25 * q + 10 * d;
        return {
          prompt: `Jo has <b>${n}</b> coins, all quarters and dimes, worth <b>$${(cents / 100).toFixed(2)}</b>. How many quarters?`,
          answer: int(q), method: `If all were dimes: ${10 * n}¢. Each quarter adds 15¢: (${cents} − ${10 * n}) ÷ 15 = ${q}`,
          verify: () => { for (let x = 0; x <= n; x++) if (25 * x + 10 * (n - x) === cents) return x; return -1; },
        };
      },
    },
  ],
};

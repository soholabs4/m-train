// Mean, Median & Mode
import { Q } from '../../shared/math.js';
import { int, decAns } from '../../shared/answer.js';

const sum = a => a.reduce((x, y) => x + y, 0);
const sorted = a => a.slice().sort((x, y) => x - y);
const median = a => { const s = sorted(a), n = s.length; return n % 2 ? Q(s[(n - 1) / 2]) : Q(s[n / 2 - 1] + s[n / 2], 2); };

export default {
  id: 'stats',
  title: 'Mean, Median & Mode',
  short: 'Stats',
  parOffset: 0,
  forms: [
    {
      id: 'mean', levels: [1, 2, 3],
      make(L, r) {
        const n = r.int(3, 4 + L);
        const m = r.int(5, 20 + 10 * L);
        const list = Array.from({ length: n - 1 }, () => r.int(Math.max(1, m - 8 * L), m + 8 * L));
        list.push(m * n - sum(list));
        if (list[list.length - 1] < 1) return this.make(L, r);
        const shown = r.shuffle(list);
        return {
          prompt: `What is the mean (average) of <b>${shown.join(', ')}</b>?`,
          answer: int(m),
          method: `Sum ${sum(list)} ÷ ${n} numbers = ${m}`,
          verify: () => sum(shown) / shown.length,
        };
      },
    },
    {
      id: 'median', levels: [1, 2, 3],
      make(L, r) {
        const n = L === 1 ? r.pick([5, 7]) : r.int(5, 8);
        const list = Array.from({ length: n }, () => r.int(1, 30 + 10 * L));
        const med = median(list);
        return {
          prompt: `What is the median of <b>${list.join(', ')}</b>?`,
          answer: med.d === 1 ? int(med.n) : decAns(med),
          method: `In order: ${sorted(list).join(', ')}. ${n % 2 ? 'The middle number' : 'Average of the two middle numbers'} = ${med.n / med.d}`,
          verify: () => { const s = sorted(list); return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; },
        };
      },
    },
    {
      id: 'range-mode', levels: [1, 2],
      make(L, r) {
        const base = Array.from({ length: 4 + L }, () => r.int(1, 25));
        const mode = r.pick(base);
        const list = r.shuffle([...base, mode, mode]);
        const counts = {};
        list.forEach(x => (counts[x] = (counts[x] || 0) + 1));
        const max = Math.max(...Object.values(counts));
        const modes = Object.keys(counts).filter(k => counts[k] === max);
        if (modes.length > 1) return this.make(L, r);
        const askRange = r.chance(0.5);
        const range = Math.max(...list) - Math.min(...list);
        return {
          prompt: `What is the ${askRange ? 'range' : 'mode'} of <b>${list.join(', ')}</b>?`,
          answer: int(askRange ? range : Number(modes[0])),
          method: askRange ? `Largest − smallest = ${Math.max(...list)} − ${Math.min(...list)} = ${range}` : `${modes[0]} appears most often (${max} times)`,
          verify: () => (askRange ? range : Number(modes[0])),
        };
      },
    },
    {
      id: 'next-score', levels: [2, 3, 4, 5],
      make(L, r) {
        const n = r.int(3, 3 + L), a = r.int(70, 88), b = a + r.int(1, 2 + L);
        const need = b * (n + 1) - a * n;
        if (need > 100) return this.make(L, r);
        return {
          prompt: `The average of <b>${n}</b> tests is <b>${a}</b>. What score on the next test makes the average <b>${b}</b>?`,
          answer: int(need),
          method: `New total ${b} × ${n + 1} = ${b * (n + 1)}, old total ${a} × ${n} = ${a * n}; difference ${need}`,
          verify: () => b * (n + 1) - a * n,
        };
      },
    },
    {
      id: 'removed', levels: [3, 4, 5],
      make(L, r) {
        const n = r.int(5, 6 + 2 * L), a = r.int(10, 40), b = a + r.pick([-1, 1]) * r.int(1, 2 + L);
        const x = a * n - b * (n - 1);
        if (x < 1 || x === a) return this.make(L, r);
        return {
          prompt: `<b>${n}</b> numbers have a mean of <b>${a}</b>. One number is removed, and the mean of the rest is <b>${b}</b>. What number was removed?`,
          answer: int(x),
          method: `${a} × ${n} = ${a * n}; ${b} × ${n - 1} = ${b * (n - 1)}; removed ${a * n} − ${b * (n - 1)} = ${x}`,
          verify: () => a * n - b * (n - 1),
        };
      },
    },
    {
      id: 'combined', levels: [3, 4, 5],
      make(L, r) {
        let n1, n2, a1, a2, tot;
        do { n1 = r.int(5, 30); n2 = r.int(5, 30); a1 = r.int(60, 95); a2 = r.int(60, 95); tot = n1 * a1 + n2 * a2; } while (a1 === a2 || tot % (n1 + n2) !== 0);
        return {
          prompt: `One class of <b>${n1}</b> averaged <b>${a1}</b>. Another class of <b>${n2}</b> averaged <b>${a2}</b>. What is the average of all ${n1 + n2} students?`,
          answer: int(tot / (n1 + n2)),
          method: `${n1}·${a1} + ${n2}·${a2} = ${tot}; ÷ ${n1 + n2} = ${tot / (n1 + n2)}`,
          verify: () => (n1 * a1 + n2 * a2) / (n1 + n2),
        };
      },
    },
    {
      id: 'mean-twice-median', levels: [4, 5],
      make(L, r) {
        // add one number N so that mean = 2 × median; keep only lists with exactly one answer
        for (;;) {
          const list = sorted(Array.from({ length: 4 }, () => r.int(1, 12)));
          const sols = [];
          for (let N = 0; N <= 300; N++) {
            const all = [...list, N];
            const mean = Q(sum(all), 5), med = median(all);
            if (mean.n * med.d === 2 * med.n * mean.d) sols.push(N);
          }
          if (sols.length === 1 && sols[0] > list[3]) {
            const N = sols[0];
            const med = median([...list, N]);
            return {
              prompt: `A number is added to the list <b>${list.join(', ')}</b>. Now the mean is twice the median. What number was added (it is the largest)?`,
              answer: int(N),
              method: `If it's the largest, the median is ${med.n / med.d}, so the mean is ${2 * med.n / med.d} and the total is ${10 * med.n / med.d}; ${10 * med.n / med.d} − ${sum(list)} = ${N}`,
              verify: () => N,
            };
          }
        }
      },
    },
    {
      id: 'median-seq', levels: [2, 3, 4],
      make(L, r) {
        const start = r.int(1, 10), step = r.int(1, 3 + L), n = r.int(6, 10 + 5 * L);
        const list = Array.from({ length: n }, (_, i) => start + i * step);
        const med = median(list);
        return {
          prompt: `What is the median of the ${n} numbers <b>${list[0]}, ${list[1]}, ${list[2]}, …, ${list[n - 1]}</b> (each ${step} more than the last)?`,
          answer: med.d === 1 ? int(med.n) : decAns(med),
          method: `Equally spaced, so median = mean of first and last = (${list[0]} + ${list[n - 1]}) ÷ 2 = ${med.n / med.d}`,
          verify: () => (list[0] + list[n - 1]) / 2,
        };
      },
    },
  ],
};

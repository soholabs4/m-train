// Patterns & Sequences
import { int } from '../../shared/answer.js';
import { ord } from '../../shared/math.js';

export default {
  id: 'sequences',
  title: 'Patterns & Sequences',
  short: 'Sequences',
  parOffset: 0,
  forms: [
    {
      id: 'nth-term', levels: [1, 2, 3],
      make(L, r) {
        const a = r.int(1, 30 * L), d = r.pick([2, 3, 4, 5, 6, 7, -3, -4, -7].filter(x => L > 1 || Math.abs(x) <= 5));
        const n = r.int(L === 1 ? 6 : 10, L === 1 ? 12 : 20 * L);
        const val = a + (n - 1) * d;
        const seq = [a, a + d, a + 2 * d].join(', ');
        return {
          prompt: `What is the <b>${ord(n)}</b> term of <b>${seq}, …</b>?`,
          answer: int(val),
          method: `${n} − 1 = ${n - 1} steps of ${d}: ${a} + ${n - 1}·(${d}) = ${val}`,
          verify: () => { let v = a; for (let i = 1; i < n; i++) v += d; return v; },
        };
      },
    },
    {
      id: 'sum-1-n', levels: [1, 2, 3],
      make(L, r) {
        const n = r.int(L === 1 ? 8 : 15, L === 1 ? 20 : 30 * L);
        return {
          prompt: `1 + 2 + 3 + ⋯ + <b>${n}</b> = ?`,
          answer: int((n * (n + 1)) / 2),
          method: `n(n+1)/2 = ${n}·${n + 1}/2 = ${(n * (n + 1)) / 2}`,
          verify: () => { let s = 0; for (let i = 1; i <= n; i++) s += i; return s; },
        };
      },
    },
    {
      id: 'odd-sum', levels: [2, 3, 4],
      make(L, r) {
        const n = r.int(5, 10 * L);
        return {
          prompt: `What is the sum of the first <b>${n}</b> odd numbers (1 + 3 + 5 + ⋯)?`,
          answer: int(n * n),
          method: `The first n odd numbers add up to n², so ${n}² = ${n * n}`,
          verify: () => { let s = 0; for (let i = 0; i < n; i++) s += 2 * i + 1; return s; },
        };
      },
    },
    {
      id: 'arith-sum', levels: [3, 4, 5],
      make(L, r) {
        const a = r.int(1, 20), d = r.int(2, 4 + L), n = r.int(8, 10 * L);
        const last = a + (n - 1) * d;
        return {
          prompt: `<b>${a} + ${a + d} + ${a + 2 * d} + ⋯ + ${last}</b> = ?`,
          answer: int((n * (a + last)) / 2),
          method: `${n} terms ((${last} − ${a}) ÷ ${d} + 1), average (${a} + ${last})/2, sum ${n}·${(a + last) / 2} = ${(n * (a + last)) / 2}`,
          verify: () => { let s = 0; for (let v = a; v <= last; v += d) s += v; return s; },
        };
      },
    },
    {
      id: 'count-terms', levels: [2, 3, 4, 5],
      make(L, r) {
        const a = r.int(1, 20), d = r.int(2, 4 + 2 * L), n = r.int(10, 25 * L);
        const last = a + (n - 1) * d;
        return {
          prompt: `How many numbers are in the list <b>${a}, ${a + d}, ${a + 2 * d}, …, ${last}</b>?`,
          answer: int(n),
          method: `(${last} − ${a}) ÷ ${d} + 1 = ${n}   (don't forget the +1)`,
          verify: () => { let c = 0; for (let v = a; v <= last; v += d) c++; return c; },
        };
      },
    },
    {
      id: 'fence', levels: [1, 2],
      make(L, r) {
        const gap = r.pick([2, 3, 4, 5, 6, 8, 10]), k = r.int(4, 10 + 5 * L);
        const len = gap * k;
        const both = L === 1 || r.chance(0.6);
        return {
          prompt: both
            ? `Posts go every <b>${gap} feet</b> along a straight <b>${len}-foot</b> fence, with a post at each end. How many posts?`
            : `Trees are planted every <b>${gap} feet</b> all the way around a circular path <b>${len} feet</b> long. How many trees?`,
          answer: int(both ? k + 1 : k),
          method: both ? `${len} ÷ ${gap} = ${k} gaps, so ${k} + 1 = ${k + 1} posts` : `On a loop, gaps = trees: ${len} ÷ ${gap} = ${k}`,
          verify: () => { let c = 0; for (let x = 0; x <= len; x += gap) c++; return both ? c : c - 1; },
        };
      },
    },
    {
      id: 'halving', levels: [2, 3, 4],
      make(L, r) {
        const room = r.int(60, 75), every = r.pick([5, 10, 15]), k = r.int(2, 1 + L);
        const diff = 2 ** k * r.int(1, k >= 5 ? 5 : 8);
        const after = room + diff / 2 ** k;
        return {
          prompt: `Hot water starts <b>${diff}°</b> warmer than the room (room = <b>${room}°</b>). The difference is cut in half every <b>${every} minutes</b>. What is the water's temperature after <b>${every * k} minutes</b>?`,
          answer: int(after), unit: '°',
          method: `${k} halvings: ${diff} → ${diff / 2 ** k}; ${room} + ${diff / 2 ** k} = ${after}`,
          verify: () => { let d = diff; for (let i = 0; i < k; i++) d /= 2; return room + d; },
        };
      },
    },
    {
      id: 'left-out', levels: [2, 3],
      make(L, r) {
        const n = r.int(8, 10 + 10 * L), x = r.int(1, n);
        const S = (n * (n + 1)) / 2 - x;
        return {
          prompt: `Someone added 1 + 2 + ⋯ + <b>${n}</b> but left out one number. They got <b>${S}</b>. Which number was left out?`,
          answer: int(x),
          method: `The full sum is ${n}·${n + 1}/2 = ${(n * (n + 1)) / 2}; ${(n * (n + 1)) / 2} − ${S} = ${x}`,
          verify: () => { let s = 0; for (let i = 1; i <= n; i++) s += i; return s - S; },
        };
      },
    },
    {
      id: 'repeat-sum', levels: [3, 4, 5],
      make(L, r) {
        const block = Array.from({ length: r.int(3, 5) }, () => r.int(1, 9));
        const n = r.int(20, 40 * L);
        let s = 0; for (let i = 0; i < n; i++) s += block[i % block.length];
        const full = Math.floor(n / block.length), rest = n % block.length;
        return {
          prompt: `The pattern <b>${block.join(', ')}</b> repeats forever: ${[...block, ...block].join(', ')}, … What is the sum of the first <b>${n}</b> numbers?`,
          answer: int(s),
          method: `${full} full blocks of sum ${block.reduce((a, b) => a + b, 0)}${rest ? ` plus the first ${rest}` : ''} = ${s}`,
          verify: () => { let t = 0; for (let i = 0; i < n; i++) t += block[i % block.length]; return t; },
        };
      },
    },
    {
      id: 'consec-ways', levels: [4, 5],
      make(L, r) {
        const odd = L === 5 && r.chance(0.6);
        const N = odd ? 2 * r.int(12, 60) : r.int(20, 120);
        const ways = [];
        for (let k = 2; k <= N; k++) {
          for (let a = odd ? 1 : 1; ; a += odd ? 2 : 1) {
            const s = odd ? k * (a + k - 1) : k * a + (k * (k - 1)) / 2;
            if (s === N) ways.push([a, k]);
            if (s >= N) break;
          }
        }
        return {
          prompt: odd
            ? `In how many ways can <b>${N}</b> be written as a sum of two or more consecutive <b>odd</b> positive integers?`
            : `In how many ways can <b>${N}</b> be written as a sum of two or more consecutive positive integers?`,
          answer: int(ways.length),
          method: ways.length
            ? `${ways.map(([a, k]) => `${a}${odd ? '+' + (a + 2) : '+' + (a + 1)}+⋯ (${k} terms)`).join('; ')}`
            : `None work: try each number of terms k and see if the start is a positive ${odd ? 'odd ' : ''}integer`,
          verify: () => {
            let c = 0;
            for (let a = 1; a <= N; a += odd ? 2 : 1) {
              let s = 0, k = 0;
              for (let v = a; s < N; v += odd ? 2 : 1) { s += v; k++; }
              if (s === N && k >= 2) c++;
            }
            return c;
          },
        };
      },
    },
  ],
};

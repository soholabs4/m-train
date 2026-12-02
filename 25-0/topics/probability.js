// Probability (answers are fractions)
import { Q, choose, qhtml, isPrime } from '../../shared/math.js';
import { fracAns } from '../../shared/answer.js';

const DIE = [1, 2, 3, 4, 5, 6];
const pair = (fn) => { let c = 0; for (const a of DIE) for (const b of DIE) if (fn(a, b)) c++; return c; };
const sq = n => Number.isInteger(Math.sqrt(n));

export default {
  id: 'probability',
  title: 'Probability',
  short: 'Probability',
  parOffset: 5,
  forms: [
    {
      id: 'one-die', levels: [1, 2],
      make(L, r) {
        const evs = [
          ['a prime number', n => isPrime(n)], ['an even number', n => n % 2 === 0], ['greater than 4', n => n > 4],
          ['a multiple of 3', n => n % 3 === 0], ['a perfect square', n => sq(n)], ['less than 3', n => n < 3],
        ];
        const [desc, f] = r.pick(evs);
        const sides = L === 1 ? 6 : r.pick([8, 10, 12]);
        let c = 0; for (let n = 1; n <= sides; n++) if (f(n)) c++;
        const p = Q(c, sides);
        return {
          prompt: `A fair ${sides}-sided die (1 to ${sides}) is rolled. What is the probability the result is ${desc}?`,
          answer: fracAns(p), method: `${c} good outcomes out of ${sides} → ${qhtml(p)}`,
          verify: () => c / sides,
        };
      },
    },
    {
      id: 'two-dice-sum', levels: [2, 3],
      make(L, r) {
        const s = r.int(2, 12);
        const atLeast = L === 3 && r.chance(0.5);
        const c = pair((a, b) => (atLeast ? a + b >= s : a + b === s));
        if (c === 0 || c === 36) return this.make(L, r);
        const p = Q(c, 36);
        return {
          prompt: `Two fair dice are rolled. What is the probability the sum is ${atLeast ? `<b>at least ${s}</b>` : `<b>${s}</b>`}?`,
          answer: fracAns(p), method: `${c} of the 36 equally likely pairs → ${qhtml(p)}`,
          verify: () => { let k = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (atLeast ? a + b >= s : a + b === s) k++; return k / 36; },
        };
      },
    },
    {
      id: 'two-dice-prod', levels: [3, 4],
      make(L, r) {
        const evs = [
          ['a multiple of 6', (a, b) => (a * b) % 6 === 0], ['odd', (a, b) => (a * b) % 2 === 1],
          ['a perfect square', (a, b) => sq(a * b)], ['a multiple of 4', (a, b) => (a * b) % 4 === 0],
          ['greater than 12', (a, b) => a * b > 12],
        ];
        const [desc, f] = r.pick(evs);
        const c = pair(f), p = Q(c, 36);
        return {
          prompt: `Two fair dice are rolled. What is the probability the <b>product</b> is ${desc}?`,
          answer: fracAns(p), method: `Count in a 6 × 6 grid: ${c} of 36 → ${qhtml(p)}`,
          verify: () => c / 36,
        };
      },
    },
    {
      id: 'coins', levels: [3, 4, 5],
      make(L, r) {
        const n = r.int(3, 2 + L);
        const kind = L === 5 ? r.pick(['atleast', 'more']) : r.pick(['exact', 'atleast']);
        const k = kind === 'more' ? 0 : r.int(1, n - 1);
        let good = 0;
        for (let h = 0; h <= n; h++) {
          const ok = kind === 'exact' ? h === k : kind === 'atleast' ? h >= k : h > n - h;
          if (ok) good += choose(n, h);
        }
        const p = Q(good, 2 ** n);
        const desc = kind === 'exact' ? `exactly <b>${k}</b> heads` : kind === 'atleast' ? `at least <b>${k}</b> heads` : `more heads than tails`;
        return {
          prompt: `<b>${n}</b> fair coins are flipped. What is the probability of ${desc}?`,
          answer: fracAns(p),
          method: kind === 'atleast' && k <= 2 ? `Complement: 1 − P(fewer than ${k}) = ${good}/${2 ** n} = ${qhtml(p)}` : `${good} of the ${2 ** n} outcomes → ${qhtml(p)}`,
          verify: () => { let g = 0; for (let m = 0; m < 2 ** n; m++) { let h = 0; for (let t = m; t; t &= t - 1) h++; if (kind === 'exact' ? h === k : kind === 'atleast' ? h >= k : h > n - h) g++; } return g / 2 ** n; },
        };
      },
    },
    {
      id: 'marbles', levels: [3, 4, 5],
      make(L, r) {
        const red = r.int(2, 4 + L), blue = r.int(2, 4 + L);
        const t = red + blue;
        const kind = L === 3 ? 'both' : r.pick(['both', 'diff']);
        const good = kind === 'both' ? choose(red, 2) : red * blue;
        const p = Q(good, choose(t, 2));
        return {
          prompt: `A bag has <b>${red}</b> red and <b>${blue}</b> blue marbles. Two are drawn without putting back. What is the probability they are ${kind === 'both' ? '<b>both red</b>' : '<b>different colors</b>'}?`,
          answer: fracAns(p),
          method: kind === 'both' ? `${red}/${t} × ${red - 1}/${t - 1} = ${qhtml(p)}` : `${red}·${blue} mixed pairs out of C(${t},2) = ${choose(t, 2)} → ${qhtml(p)}`,
          verify: () => { const bag = [...Array(red).fill('r'), ...Array(blue).fill('b')]; let g = 0, a = 0; for (let i = 0; i < t; i++) for (let j = 0; j < t; j++) { if (i === j) continue; a++; if (kind === 'both' ? bag[i] === 'r' && bag[j] === 'r' : bag[i] !== bag[j]) g++; } return g / a; },
        };
      },
    },
    {
      id: 'single-draw', levels: [1, 2, 3],
      make(L, r) {
        const red = r.int(1, 5 + L), blue = r.int(1, 5 + L), green = r.int(1, 5 + L);
        const t = red + blue + green;
        const [desc, good] = r.pick([['red', red], ['<b>not</b> blue', red + green], ['green', green], ['red or green', red + green]]);
        const p = Q(good, t);
        return {
          prompt: `A bag has <b>${red}</b> red, <b>${blue}</b> blue and <b>${green}</b> green marbles. One is picked at random. What is the probability it is ${desc}?`,
          answer: fracAns(p), method: `${good} good out of ${t} → ${qhtml(p)}`,
          verify: () => good / t,
        };
      },
    },
    {
      id: 'pick-int', levels: [1, 2, 3],
      make(L, r) {
        const N = r.int(10, 20 * L + 10), a = r.pick([2, 3, 4, 5]), b = r.pick([3, 5, 7]);
        const or = L >= 2 && a !== b;
        let c = 0; for (let k = 1; k <= N; k++) if (k % a === 0 || (or && k % b === 0)) c++;
        const p = Q(c, N);
        return {
          prompt: or ? `A whole number from 1 to <b>${N}</b> is picked at random. What is the probability it is divisible by <b>${a}</b> or <b>${b}</b>?` : `A whole number from 1 to <b>${N}</b> is picked at random. What is the probability it is a multiple of <b>${a}</b>?`,
          answer: fracAns(p), method: `${c} good numbers out of ${N} → ${qhtml(p)}`,
          verify: () => c / N,
        };
      },
    },
    {
      id: 'spinners', levels: [3, 4, 5],
      make(L, r) {
        const A = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], r.int(3, 4)).sort((x, y) => x - y);
        const B = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], r.int(3, 4)).sort((x, y) => x - y);
        const [desc, f] = r.pick([['a perfect square', s => sq(s)], ['a prime', s => isPrime(s)], ['even', s => s % 2 === 0], ['a multiple of 3', s => s % 3 === 0]]);
        let c = 0; for (const a of A) for (const b of B) if (f(a + b)) c++;
        if (c === 0) return this.make(L, r);
        const p = Q(c, A.length * B.length);
        return {
          prompt: `Spinner A has <b>${A.join(', ')}</b>. Spinner B has <b>${B.join(', ')}</b>. Each section is equally likely. Both are spun and the numbers added. What is the probability the sum is ${desc}?`,
          answer: fracAns(p), method: `${c} of the ${A.length} × ${B.length} = ${A.length * B.length} pairs work → ${qhtml(p)}`,
          verify: () => c / (A.length * B.length),
        };
      },
    },
  ],
};

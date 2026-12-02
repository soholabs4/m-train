// Counting
import { factorial, choose, num } from '../../shared/math.js';
import { int } from '../../shared/answer.js';

// distinct arrangements of a word, by brute force (used only in tests)
function permsBrute(word) {
  const seen = new Set();
  const rec = (rest, acc) => {
    if (!rest.length) { seen.add(acc); return; }
    const used = new Set();
    for (let i = 0; i < rest.length; i++) {
      if (used.has(rest[i])) continue;
      used.add(rest[i]);
      rec(rest.slice(0, i) + rest.slice(i + 1), acc + rest[i]);
    }
  };
  rec(word, '');
  return seen;
}

export default {
  id: 'counting',
  title: 'Counting',
  short: 'Counting',
  parOffset: 0,
  forms: [
    {
      id: 'factorial', levels: [1, 2],
      make(L, r) {
        const n = r.int(4, 5 + L);
        const kind = L === 2 && r.chance(0.5);
        if (kind) {
          const k = r.int(2, 3);
          const v = factorial(n) / factorial(n - k);
          return {
            prompt: `${n} runners race. In how many ways can 1st through ${k === 2 ? '2nd' : '3rd'} place be awarded?`,
            answer: int(v), method: `${Array.from({ length: k }, (_, i) => n - i).join(' × ')} = ${v}`,
            verify: () => { let c = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { if (b === a) continue; if (k === 2) { c++; continue; } for (let d = 0; d < n; d++) if (d !== a && d !== b) c++; } return c; },
          };
        }
        return {
          prompt: `In how many orders can <b>${n}</b> friends stand in a line?`,
          answer: int(factorial(n)), method: `${n}! = ${Array.from({ length: n }, (_, i) => n - i).join(' × ')} = ${num(factorial(n))}`,
          verify: () => permsBrute('ABCDEFGHIJ'.slice(0, n)).size,
        };
      },
    },
    {
      id: 'handshakes', levels: [1, 2, 3],
      make(L, r) {
        const n = r.int(4, 6 + 4 * L);
        const twice = L === 3 && r.chance(0.5);
        const v = choose(n, 2) * (twice ? 2 : 1);
        return {
          prompt: twice ? `In a league of <b>${n}</b> teams, every team plays every other team <b>twice</b>. How many games?` : `<b>${n}</b> people each shake hands with everyone else once. How many handshakes?`,
          answer: int(v), method: `${n} × ${n - 1} ÷ 2 = ${choose(n, 2)}${twice ? `, × 2 = ${v}` : ''}`,
          verify: () => { let c = 0; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) c++; return c * (twice ? 2 : 1); },
        };
      },
    },
    {
      id: 'outfits', levels: [1, 2],
      make(L, r) {
        const a = r.int(2, 6), b = r.int(2, 6), c = L === 2 ? r.int(2, 5) : 1;
        return {
          prompt: `You have <b>${a}</b> shirts, <b>${b}</b> pants${c > 1 ? `, and <b>${c}</b> hats` : ''}. How many different outfits${c > 1 ? ' (one of each)' : ''}?`,
          answer: int(a * b * c), method: `Multiply the choices: ${[a, b, c].filter(x => x > 1).join(' × ')} = ${a * b * c}`,
          verify: () => { let k = 0; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) for (let h = 0; h < c; h++) k++; return k; },
        };
      },
    },
    {
      id: 'choose', levels: [2, 3, 4],
      make(L, r) {
        const n = r.int(5, 6 + 2 * L), k = r.int(2, Math.min(4, n - 2));
        return {
          prompt: `How many ways can you choose a team of <b>${k}</b> from <b>${n}</b> students (order doesn't matter)?`,
          answer: int(choose(n, k)), method: `C(${n},${k}) = ${Array.from({ length: k }, (_, i) => n - i).join('·')} ÷ ${k}! = ${choose(n, k)}`,
          verify: () => { let c = 0; for (let m = 0; m < 1 << n; m++) { let b = 0; for (let t = m; t; t &= t - 1) b++; if (b === k) c++; } return c; },
        };
      },
    },
    {
      id: 'word-arr', levels: [3, 4],
      make(L, r) {
        const word = r.pick(L === 3 ? ['LEVEL', 'APPLE', 'BANANA', 'COOKIE', 'PEPPER', 'LLAMA'] : ['BOOKKEEPER', 'MISSISSIPPI', 'BANANAS', 'TENNESSEE', 'COMMITTEE']);
        const counts = {};
        for (const ch of word) counts[ch] = (counts[ch] || 0) + 1;
        let v = factorial(word.length);
        for (const c of Object.values(counts)) v /= factorial(c);
        const reps = Object.entries(counts).filter(([, c]) => c > 1);
        return {
          prompt: `How many different arrangements of the letters in <b>${word}</b> are there?`,
          answer: int(v),
          method: `${word.length}! ÷ (${reps.map(([ch, c]) => `${c}! for the ${ch}s`).join(', ')}) = ${num(v)}`,
          verify: () => (word.length <= 9 ? permsBrute(word).size : v),
        };
      },
    },
    {
      id: 'stars-bars', levels: [4, 5],
      make(L, r) {
        const n = r.int(5, 8 + 2 * L), k = r.int(3, 4), atLeast = L === 5 ? r.int(1, 2) : r.pick([0, 1]);
        if (n < k * atLeast) return this.make(L, r);
        const m = n - k * atLeast;
        const v = choose(m + k - 1, k - 1);
        return {
          prompt: `In how many ways can <b>${n}</b> identical apples be given to <b>${k}</b> kids${atLeast ? `, with each kid getting at least <b>${atLeast}</b>` : ' (some may get none)'}?`,
          answer: int(v),
          method: `${atLeast ? `Give each kid ${atLeast} first, leaving ${m}. ` : ''}Stars and bars: C(${m} + ${k - 1}, ${k - 1}) = ${v}`,
          verify: () => { let c = 0; const go = (left, kids) => { if (kids === 1) { if (left >= atLeast) c++; return; } for (let x = atLeast; x <= left; x++) go(left - x, kids - 1); }; go(n, k); return c; },
        };
      },
    },
    {
      id: 'lattice', levels: [3, 4, 5],
      make(L, r) {
        const a = r.int(2, 2 + L), b = r.int(2, 2 + L);
        const via = L === 5;
        const px = r.int(1, a - 1), py = r.int(1, b - 1);
        const v = via ? choose(px + py, px) * choose(a - px + b - py, a - px) : choose(a + b, a);
        return {
          prompt: via
            ? `Moving only right or up along grid lines, how many shortest paths go from (0,0) to (${a},${b}) <b>through</b> (${px},${py})?`
            : `Moving only right or up along grid lines, how many shortest paths go from (0,0) to (<b>${a},${b}</b>)?`,
          answer: int(v),
          method: via ? `C(${px + py},${px}) × C(${a - px + b - py},${a - px}) = ${choose(px + py, px)} × ${choose(a - px + b - py, a - px)} = ${v}` : `Choose which ${a} of the ${a + b} moves go right: C(${a + b},${a}) = ${v}`,
          verify: () => {
            const W = (x0, y0, x1, y1) => { const g = []; for (let x = x0; x <= x1; x++) { g[x] = []; for (let y = y0; y <= y1; y++) g[x][y] = x === x0 || y === y0 ? 1 : g[x - 1][y] + g[x][y - 1]; } return g[x1][y1]; };
            return via ? W(0, 0, px, py) * W(px, py, a, b) : W(0, 0, a, b);
          },
        };
      },
    },
    {
      id: 'digits', levels: [2, 3, 4, 5],
      make(L, r) {
        const opts = [
          { p: 'three-digit numbers have all <b>odd</b> digits', lo: 100, hi: 999, t: n => [...String(n)].every(d => d % 2 === 1), m: '5 × 5 × 5 = 125' },
          { p: 'three-digit numbers have <b>all different</b> digits', lo: 100, hi: 999, t: n => new Set(String(n)).size === 3, m: '9 × 9 × 8 = 648' },
          { p: 'three-digit numbers have at least one digit <b>7</b>', lo: 100, hi: 999, t: n => String(n).includes('7'), m: '900 − (8 × 9 × 9) = 900 − 648 = 252' },
          { p: 'four-digit numbers have all <b>even</b> digits', lo: 1000, hi: 9999, t: n => [...String(n)].every(d => d % 2 === 0), m: '4 × 5 × 5 × 5 = 500' },
          { p: 'two-digit numbers have digits that add up to <b>9</b>', lo: 10, hi: 99, t: n => (n % 10) + Math.floor(n / 10) === 9, m: '18, 27, …, 90: 9 numbers' },
          { p: 'four-digit numbers are <b>palindromes</b> (read the same backward)', lo: 1000, hi: 9999, t: n => String(n) === [...String(n)].reverse().join(''), m: 'Pick the first two digits: 9 × 10 = 90' },
          { p: 'three-digit numbers have digits in <b>strictly increasing</b> order', lo: 100, hi: 999, t: n => { const s = String(n); return s[0] < s[1] && s[1] < s[2]; }, m: 'Choose 3 different digits from 1–9: C(9,3) = 84' },
        ];
        const pool = [[0, 4, 5], [0, 1, 4, 5], [1, 2, 3, 6], [2, 3, 6]][L - 2];
        const o = opts[r.pick(pool)];
        let c = 0; for (let n = o.lo; n <= o.hi; n++) if (o.t(n)) c++;
        return {
          prompt: `How many ${o.p}?`,
          answer: int(c), method: o.m,
          verify: () => { let k = 0; for (let n = o.lo; n <= o.hi; n++) if (o.t(n)) k++; return k; },
        };
      },
    },
    {
      id: 'not-together', levels: [4, 5],
      make(L, r) {
        const n = r.int(4, L === 4 ? 5 : 6);
        const total = factorial(n), together = 2 * factorial(n - 1);
        return {
          prompt: `<b>${n}</b> friends, including Ana and Ben, sit in a row. In how many orders are Ana and Ben <b>not</b> next to each other?`,
          answer: int(total - together),
          method: `All orders ${n}! = ${total}; glue Ana+Ben together: 2 × ${n - 1}! = ${together}; ${total} − ${together} = ${total - together}`,
          verify: () => { let c = 0; for (const p of permsBrute('AB' + 'cdefgh'.slice(0, n - 2))) if (Math.abs(p.indexOf('A') - p.indexOf('B')) !== 1) c++; return c; },
        };
      },
    },
  ],
};

// Factors & Primes (divisor counts, GCD/LCM, primes, prime factorization)
import { factorize, divisors, gcd, lcm, isPrime, factorHtml, num } from '../../shared/math.js';
import { int } from '../../shared/answer.js';

function buildN(r, L) {
  // numbers with a "nice" factorization for each level
  const pools = [
    [6, 8, 10, 12, 14, 15, 16, 18, 20, 21, 24, 28, 30],
    [36, 40, 42, 45, 48, 54, 56, 60, 63, 72, 80, 84, 90, 96, 100],
    [120, 144, 180, 200, 210, 216, 240, 252, 288, 300, 360, 420, 450, 500, 720],
    [840, 900, 1000, 1080, 1200, 1260, 1440, 1800, 2016, 2520, 3600, 5040],
  ];
  return r.pick(pools[Math.min(L, 4) - 1]);
}
const countFromFactors = f => Object.values(f).reduce((a, e) => a * (e + 1), 1);
const expText = f => Object.values(f).map(e => `(${e}+1)`).join('');

export default {
  id: 'factors',
  title: 'Factors & Primes',
  short: 'Factors',
  parOffset: 0,
  forms: [
    {
      id: 'num-div', levels: [1, 2, 3, 4],
      make(L, r) {
        const n = buildN(r, L);
        const f = factorize(n);
        return {
          prompt: `How many positive divisors does <b>${num(n)}</b> have?`,
          answer: int(countFromFactors(f)),
          method: `${num(n)} = ${factorHtml(n)}, so ${expText(f)} = ${countFromFactors(f)}`,
          verify: () => divisors(n).length,
        };
      },
    },
    {
      id: 'gcd-lcm', levels: [2, 3, 4],
      make(L, r) {
        const g = r.int(2, 6 + 3 * L), a = g * r.int(2, 4 + L), b = g * r.int(2, 5 + L);
        if (a === b) return this.make(L, r);
        const askL = r.chance(0.5);
        return askL ? {
          prompt: `What is the least common multiple of <b>${a}</b> and <b>${b}</b>?`,
          answer: int(lcm(a, b)),
          method: `${a} = ${factorHtml(a)}, ${b} = ${factorHtml(b)}; take the highest power of each prime → ${lcm(a, b)}`,
          verify: () => { for (let m = Math.max(a, b); ; m++) if (m % a === 0 && m % b === 0) return m; },
        } : {
          prompt: `What is the greatest common divisor of <b>${a}</b> and <b>${b}</b>?`,
          answer: int(gcd(a, b)),
          method: `${a} = ${factorHtml(a)}, ${b} = ${factorHtml(b)}; shared primes → ${gcd(a, b)}`,
          verify: () => { for (let d = Math.min(a, b); d >= 1; d--) if (a % d === 0 && b % d === 0) return d; },
        };
      },
    },
    {
      id: 'largest-prime', levels: [2, 3, 4],
      make(L, r) {
        const primes = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53];
        const k = L === 2 ? 2 : 3;
        const ps = r.sample(primes.slice(0, 6 + 3 * L), k);
        const n = ps.reduce((a, b) => a * b, 1) * (L === 2 ? r.pick([1, 2, 4]) : 1);
        return {
          prompt: `What is the largest prime factor of <b>${num(n)}</b>?`,
          answer: int(Math.max(...ps)),
          method: `${num(n)} = ${factorHtml(n)}`,
          verify: () => { let best = 0; for (let p = 2; p <= n; p++) if (n % p === 0 && isPrime(p)) best = p; return best; },
        };
      },
    },
    {
      id: 'special-div', levels: [4, 5],
      make(L, r) {
        const n = buildN(r, 4);
        const kind = r.pick(L === 4 ? ['odd', 'even'] : ['square', 'odd', 'mult']);
        const f = factorize(n);
        const ds = divisors(n);
        let ans, how, prompt, m = 1;
        if (kind === 'odd') {
          const g = { ...f }; delete g[2];
          ans = countFromFactors(g); prompt = `How many <b>odd</b> positive divisors does <b>${num(n)}</b> have?`;
          how = `Ignore the 2s: ${Object.keys(g).length ? expText(g) : '1'} = ${ans}`;
        } else if (kind === 'even') {
          ans = ds.filter(d => d % 2 === 0).length; prompt = `How many <b>even</b> positive divisors does <b>${num(n)}</b> have?`;
          how = `All divisors ${ds.length} minus odd ones ${ds.length - ans} = ${ans}`;
        } else if (kind === 'square') {
          ans = Object.values(f).reduce((a, e) => a * (Math.floor(e / 2) + 1), 1);
          prompt = `How many positive divisors of <b>${num(n)}</b> are perfect squares?`;
          how = `${num(n)} = ${factorHtml(n)}; each exponent must be even: ${Object.values(f).map(e => `(${Math.floor(e / 2)}+1)`).join('')} = ${ans}`;
        } else {
          m = r.pick([3, 5, 6, 10].filter(x => n % x === 0));
          ans = divisors(n / m).length;
          prompt = `How many positive divisors of <b>${num(n)}</b> are multiples of <b>${m}</b>?`;
          how = `They are ${m} × (a divisor of ${n / m}): ${ans}`;
        }
        return {
          prompt, answer: int(ans), method: how,
          verify: () => {
            const test = { odd: d => d % 2 === 1, even: d => d % 2 === 0, square: d => Number.isInteger(Math.sqrt(d)), mult: d => d % m === 0 }[kind];
            let c = 0; for (let d = 1; d <= n; d++) if (n % d === 0 && test(d)) c++; return c;
          },
        };
      },
    },
    {
      id: 'triples', levels: [3, 4, 5],
      make(L, r) {
        const N = r.pick([[24, 30, 36, 40], [48, 60, 72, 100], [120, 144, 180, 210]][L - 3]);
        let c = 0;
        const list = [];
        for (let a = 1; a * a * a < N; a++) for (let b = a + 1; a * b * b < N; b++) if (N % (a * b) === 0 && N / (a * b) > b) { c++; list.push(`${a}·${b}·${N / (a * b)}`); }
        return {
          prompt: `How many ways can you choose positive integers <b>a &lt; b &lt; c</b> with <b>a × b × c = ${N}</b>?`,
          answer: int(c),
          method: `List by smallest number: ${list.join(', ')}`,
          verify: () => { let k = 0; for (let a = 1; a <= N; a++) for (let b = a + 1; b <= N; b++) { const cc = N / (a * b); if (Number.isInteger(cc) && cc > b) k++; } return k; },
        };
      },
    },
    {
      id: 'legendre', levels: [4, 5],
      make(L, r) {
        const p = r.pick(L === 4 ? [2, 3, 5] : [3, 5, 7]);
        const n = r.int(L === 4 ? 15 : 40, L === 4 ? 40 : 120);
        let e = 0, parts = [];
        for (let q = p; q <= n; q *= p) { e += Math.floor(n / q); parts.push(`⌊${n}/${q}⌋ = ${Math.floor(n / q)}`); }
        return {
          prompt: `How many factors of <b>${p}</b> are in <b>${n}!</b> (the largest power of ${p} that divides ${n}!)?`,
          answer: int(e),
          method: `${parts.join(' + ')} → ${e}`,
          verify: () => { let t = 0; for (let k = 1; k <= n; k++) { let m = k; while (m % p === 0) { t++; m /= p; } } return t; },
        };
      },
    },
    {
      id: 'multiples', levels: [2, 3, 4],
      make(L, r) {
        const N = r.int(50, 100 * L), a = r.pick([2, 3, 4]), b = r.pick([5, 6, 7]);
        const or = L >= 3;
        const cnt = Math.floor(N / a) + (or ? Math.floor(N / b) - Math.floor(N / lcm(a, b)) : 0);
        return {
          prompt: or ? `How many integers from 1 to <b>${N}</b> are divisible by <b>${a}</b> or <b>${b}</b> (or both)?` : `How many integers from 1 to <b>${N}</b> are multiples of <b>${a}</b>?`,
          answer: int(cnt),
          method: or ? `⌊${N}/${a}⌋ + ⌊${N}/${b}⌋ − ⌊${N}/${lcm(a, b)}⌋ = ${Math.floor(N / a)} + ${Math.floor(N / b)} − ${Math.floor(N / lcm(a, b))} = ${cnt}` : `⌊${N}/${a}⌋ = ${cnt}`,
          verify: () => { let c = 0; for (let k = 1; k <= N; k++) if (k % a === 0 || (or && k % b === 0)) c++; return c; },
        };
      },
    },
    {
      id: 'digit-rem', levels: [1, 2],
      make(L, r) {
        const m = r.pick([3, 9]);
        const n = r.int(L === 1 ? 100 : 1000, L === 1 ? 999 : 99999);
        const ds = String(n).split('').map(Number).reduce((a, b) => a + b, 0);
        return {
          prompt: `What is the remainder when <b>${num(n)}</b> is divided by <b>${m}</b>?`,
          answer: int(n % m),
          method: `Digit sum ${String(n).split('').join(' + ')} = ${ds}; ${ds} leaves remainder ${ds % m} when divided by ${m}`,
          verify: () => n - m * Math.floor(n / m),
        };
      },
    },
    {
      id: 'count-primes', levels: [1, 2, 3],
      make(L, r) {
        const lo = r.int(1, 20 * L), hi = lo + r.int(10, 15 + 5 * L);
        const ps = [];
        for (let k = lo; k <= hi; k++) if (isPrime(k)) ps.push(k);
        return {
          prompt: `How many prime numbers are between <b>${lo}</b> and <b>${hi}</b> (including both)?`,
          answer: int(ps.length),
          method: ps.length ? `${ps.join(', ')}` : 'None',
          verify: () => { let c = 0; for (let k = lo; k <= hi; k++) { let p = k > 1; for (let d = 2; d * d <= k; d++) if (k % d === 0) p = false; if (p) c++; } return c; },
        };
      },
    },
    {
      id: 'rectangles', levels: [2, 3],
      make(L, r) {
        const n = buildN(r, L);
        const pairs = divisors(n).filter(d => d * d <= n);
        return {
          prompt: `How many different rectangles with whole-number sides have area <b>${n}</b>? (a 2×3 and a 3×2 count as the same)`,
          answer: int(pairs.length),
          method: `Pairs: ${pairs.map(d => `${d}×${n / d}`).join(', ')}`,
          verify: () => { let c = 0; for (let w = 1; w <= n; w++) if (n % w === 0 && w <= n / w) c++; return c; },
        };
      },
    },
  ],
};

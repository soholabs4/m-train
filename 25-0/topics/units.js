// Units Digits & Remainders
import { modpow, sup, num, factorial } from '../../shared/math.js';
import { int } from '../../shared/answer.js';

export default {
  id: 'units',
  title: 'Units Digits & Remainders',
  short: 'Units',
  parOffset: 0,
  forms: [
    {
      id: 'units-pow', levels: [1, 2, 3, 4, 5],
      make(L, r) {
        const b = L === 5 ? r.int(1001, 2099) : r.pick(L === 1 ? [2, 3, 5, 6] : [2, 3, 7, 8, 13, 17, 19, 22, 27, 33]);
        const e = L === 1 ? r.int(2, 5) : L === 2 ? r.int(6, 30) : L === 5 ? r.int(1000, 9999) : r.int(100, 2100);
        const cycle = [];
        for (let k = 1; k <= 4; k++) cycle.push(modpow(b, k, 10));
        return {
          prompt: `What is the units digit of <b>${sup(b, e)}</b>?`,
          answer: int(modpow(b, e, 10)),
          method: `Only the last digit ${b % 10} matters. Powers of it end in ${cycle.join(', ')}, repeating every 4. ${e} ÷ 4 leaves ${e % 4}${e % 4 === 0 ? ' (so use the 4th)' : ''} → ${modpow(b, e, 10)}`,
          verify: () => { let u = 1; for (let k = 0; k < e; k++) u = (u * (b % 10)) % 10; return u; },
        };
      },
    },
    {
      id: 'units-arith', levels: [1, 2],
      make(L, r) {
        const big = n => r.int(10 ** (n - 1), 10 ** n - 1);
        const a = big(4 + L), b = big(3 + L), c = big(3);
        const kind = r.pick(['sub', 'mul']);
        const val = kind === 'sub' ? a - b - c : (a % 1000) * (b % 1000);
        const shownA = kind === 'mul' ? a % 1000 : a, shownB = kind === 'mul' ? b % 1000 : b;
        const ans = kind === 'sub' ? ((val % 10) + 10) % 10 : val % 10;
        if (ans === 0 && r.chance(0.85)) return this.make(L, r); // keep 0 rare
        return {
          prompt: kind === 'sub' ? `What is the units digit of <b>${num(a)} − ${num(b)} − ${num(c)}</b>?` : `What is the units digit of <b>${shownA} × ${shownB}</b>?`,
          answer: int(ans),
          method: kind === 'sub' ? `Only the last digits matter, but borrow! ${num(a)} − ${num(b)} − ${num(c)} = ${num(val)}` : `${shownA % 10} × ${shownB % 10} = ${(shownA % 10) * (shownB % 10)} → ${ans}`,
          verify: () => Number(String(Math.abs(kind === 'sub' ? a - b - c : shownA * shownB)).slice(-1)),
        };
      },
    },
    {
      id: 'rem-pow', levels: [3, 4, 5],
      make(L, r) {
        const m = r.pick([3, 4, 5, 7, 9, 11].filter(x => L > 3 || x <= 7));
        const b = r.int(2, 9);
        if (b % m === 0) return this.make(L, r);
        const e = r.int(20, 10 ** (L - 1));
        return {
          prompt: `What is the remainder when <b>${sup(b, e)}</b> is divided by <b>${m}</b>?`,
          answer: int(modpow(b, e, m)),
          method: `Remainders of ${b}, ${sup(b, 2)}, ${sup(b, 3)}, … repeat; find the cycle and use ${e} → ${modpow(b, e, m)}`,
          verify: () => { let x = 1; for (let k = 0; k < e; k++) x = (x * b) % m; return x; },
        };
      },
    },
    {
      id: 'rem-sum', levels: [2, 3, 4, 5],
      make(L, r) {
        const n = r.int(10, 50 * L), m = r.pick(L === 5 ? [7, 11, 12, 13] : [4, 6, 7, 8, 9]);
        const s = (n * (n + 1)) / 2;
        return {
          prompt: `What is the remainder when <b>1 + 2 + ⋯ + ${n}</b> is divided by <b>${m}</b>?`,
          answer: int(s % m),
          method: `Sum = ${n}·${n + 1}/2 = ${num(s)}; ${num(s)} ÷ ${m} leaves ${s % m}`,
          verify: () => { let t = 0; for (let k = 1; k <= n; k++) t = (t + k) % m; return t; },
        };
      },
    },
    {
      id: 'fact-units', levels: [3, 4],
      make(L, r) {
        const n = r.int(5, L === 3 ? 12 : 2026);
        let u = 0; for (let k = 1; k <= Math.min(n, 4); k++) u += factorial(k);
        return {
          prompt: `What is the units digit of <b>1! + 2! + 3! + ⋯ + ${n}!</b>?`,
          answer: int(u % 10),
          method: `From 5! on, every factorial ends in 0. 1 + 2 + 6 + 24 = 33 → ${u % 10}`,
          verify: () => { let t = 0, f = 1; for (let k = 1; k <= n; k++) { f = (f * k) % 10; t = (t + f) % 10; } return t; },
        };
      },
    },
    {
      id: 'crt', levels: [4, 5],
      make(L, r) {
        const [m1, m2] = r.pick(L === 4 ? [[3, 4], [3, 5], [4, 5]] : [[5, 7], [4, 9], [7, 8], [3, 11]]);
        const r1 = r.int(1, m1 - 1), r2 = r.int(1, m2 - 1);
        let x = 1; while (x % m1 !== r1 || x % m2 !== r2) x++;
        return {
          prompt: `What is the smallest positive integer that leaves remainder <b>${r1}</b> when divided by <b>${m1}</b> and remainder <b>${r2}</b> when divided by <b>${m2}</b>?`,
          answer: int(x),
          method: `List numbers with remainder ${r2} mod ${m2}: ${r2}, ${r2 + m2}, ${r2 + 2 * m2}, … and find the first with remainder ${r1} mod ${m1}: ${x}`,
          verify: () => { for (let k = r2; ; k += m2) if (k > 0 && k % m1 === r1) return k; },
        };
      },
    },
    {
      id: 'rem-product', levels: [1, 2, 3],
      make(L, r) {
        const m = r.pick([5, 7, 9, 11]);
        const a = r.int(30, 99 * L), b = r.int(30, 99 * L);
        if (a % m === 0 || b % m === 0) return this.make(L, r); // a 0 remainder is a giveaway
        return {
          prompt: `What is the remainder when <b>${a} × ${b}</b> is divided by <b>${m}</b>?`,
          answer: int((a * b) % m),
          method: `${a} leaves ${a % m}, ${b} leaves ${b % m}; ${a % m} × ${b % m} = ${(a % m) * (b % m)} leaves ${(a * b) % m}`,
          verify: () => a * b - m * Math.floor((a * b) / m),
        };
      },
    },
  ],
};

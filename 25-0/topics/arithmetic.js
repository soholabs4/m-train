// Arithmetic & Exponents
import { sup, factorize, num } from '../../shared/math.js';
import { int } from '../../shared/answer.js';

export default {
  id: 'arithmetic',
  title: 'Arithmetic & Exponents',
  short: 'Arithmetic',
  parOffset: 0,
  forms: [
    {
      id: 'order-ops', levels: [1, 2],
      make(L, r) {
        const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9), d = r.int(2, 9);
        const v = L === 1 ? (a * b + c) - (d + b * c) : (a + b) * c - d * d + a * b;
        const prompt = L === 1 ? `(${a} × ${b} + ${c}) − (${d} + ${b} × ${c}) = ?` : `(${a} + ${b}) × ${c} − ${sup(d, 2)} + ${a} × ${b} = ?`;
        return {
          prompt, answer: int(v),
          method: L === 1 ? `Multiply first: (${a * b} + ${c}) − (${d} + ${b * c}) = ${a * b + c} − ${d + b * c} = ${v}` : `${(a + b) * c} − ${d * d} + ${a * b} = ${v}`,
          verify: () => (L === 1 ? a * b - b * c + c - d : a * c + b * c - d ** 2 + a * b),
        };
      },
    },
    {
      id: 'trick-mult', levels: [1, 2, 3, 4],
      make(L, r) {
        const opts = [
          () => { const k = r.int(2, 20) * 4; return [25, k, `25 × ${k} = 100 × ${k / 4}`]; },
          () => { const k = r.int(11, 49) * 2; return [50, k, `50 × ${k} = 100 × ${k / 2}`]; },
          () => { const k = r.int(12, 89); return [99, k, `99 × ${k} = 100 × ${k} − ${k}`]; },
          () => { const k = r.int(12, 99); return [101, k, `101 × ${k} = 100 × ${k} + ${k}`]; },
          () => { const m = r.int(3, 9) * 10, d = r.int(1, 4); return [m + d, m - d, `(${m} + ${d})(${m} − ${d}) = ${m}² − ${d}²`]; },
          () => { const k = r.int(12, 99); return [999, k, `999 × ${k} = 1000 × ${k} − ${k}`]; },
          () => { const k = r.int(3, 9) * 10 + 5; return [k, k, `Squares ending in 5: ${(k - 5) / 10} × ${(k + 5) / 10} = ${((k - 5) / 10) * ((k + 5) / 10)}, then write 25 after it`]; },
        ];
        const pool = [[0, 1], [0, 1, 2, 3, 6], [2, 3, 4, 5, 6], [4, 5]][L - 1];
        const [x, y, how] = opts[r.pick(pool)]();
        return {
          prompt: `<b>${x} × ${y}</b> = ?`,
          answer: int(x * y),
          method: `${how} = ${num(x * y)}`,
          verify: () => x * y,
        };
      },
    },
    {
      id: 'exp-same-base', levels: [2, 3, 4],
      make(L, r) {
        const b = r.pick([2, 3, 5]);
        const a = r.int(2, 6), c = r.int(2, 6), d = r.int(1, a + c - 1);
        const e = a + c - d;
        if (b ** e > 100000) return this.make(L, r);
        return {
          prompt: `${sup(b, a)} × ${sup(b, c)} ÷ ${sup(b, d)} = ?`,
          answer: int(b ** e),
          method: `Add and subtract exponents: ${b}^(${a}+${c}−${d}) = ${sup(b, e)} = ${num(b ** e)}`,
          verify: () => (b ** a * b ** c) / b ** d,
        };
      },
    },
    {
      id: 'exp-solve', levels: [2, 3, 4, 5],
      make(L, r) {
        const [base, big, k] = r.pick([[2, 4, 2], [2, 8, 3], [3, 9, 2], [2, 16, 4], [3, 27, 3], [5, 25, 2]]);
        const m = r.int(2, 3 + L);
        const extra = L >= 4 ? r.int(1, 5) : 0;
        const x = k * m + extra;
        return {
          prompt: extra ? `${sup(big, m)} × ${sup(base, extra)} = ${sup(base, 'x')}. What is x?` : `${sup(big, m)} = ${sup(base, 'x')}. What is x?`,
          answer: int(x),
          method: `${big} = ${sup(base, k)}, so ${sup(big, m)} = ${sup(base, k * m)}${extra ? `, times ${sup(base, extra)} gives ${sup(base, x)}` : ''}`,
          verify: () => Math.round(Math.log(big ** m * base ** extra) / Math.log(base)),
        };
      },
    },
    {
      id: 'roots', levels: [1, 2, 3, 4, 5],
      make(L, r) {
        const a = r.int(2, L === 1 ? 5 : 9), b = r.int(2, L === 1 ? 5 : 9 + L);
        if (L >= 4) {
          const c = r.int(2, L === 5 ? 9 : 5);
          return {
            prompt: `√( √(${a * a * a * a}) × ${c * c} ) = ?`,
            answer: int(a * c),
            method: `√${a ** 4} = ${a * a}; √(${a * a} × ${c * c}) = ${a} × ${c} = ${a * c}`,
            verify: () => Math.sqrt(Math.sqrt(a ** 4) * c * c),
          };
        }
        return {
          prompt: `√(${a * a} × ${b * b}) = ?`,
          answer: int(a * b),
          method: `√${a * a} × √${b * b} = ${a} × ${b} = ${a * b}`,
          verify: () => Math.sqrt(a * a * b * b),
        };
      },
    },
    {
      id: 'diff-squares', levels: [3, 4, 5],
      make(L, r) {
        if (L === 5) {
          // smallest prime factor of n² − 1 where both n−1 and n+1 have big factors
          const n = r.pick([30, 42, 60, 72, 102, 108, 138, 150, 180, 192, 198]);
          const v = n * n - 1;
          const spf = Math.min(...Object.keys(factorize(v)).map(Number));
          return {
            prompt: `What is the smallest prime factor of <b>${num(v)}</b>?`,
            answer: int(spf),
            method: `${num(v)} = ${n}² − 1 = ${n - 1} × ${n + 1}; smallest prime factor ${spf}`,
            verify: () => { for (let p = 2; p <= v; p++) if (v % p === 0) return p; return v; },
          };
        }
        const a = L === 3 ? r.int(20, 99) : r.int(1000, 2100), d = r.int(1, L === 3 ? 5 : 3);
        return {
          prompt: `<b>${sup(a + d, 2)} − ${sup(a, 2)}</b> = ?`,
          answer: int((a + d) ** 2 - a ** 2),
          method: `(${a + d} − ${a})(${a + d} + ${a}) = ${d} × ${2 * a + d} = ${num((a + d) ** 2 - a ** 2)}`,
          verify: () => (a + d) ** 2 - a ** 2,
        };
      },
    },
    {
      id: 'grouping', levels: [3, 4, 5],
      make(L, r) {
        const g = r.int(5, 4 + 4 * L);
        // (1 + 2 − 3) + (4 + 5 − 6) + … over g groups
        let s = 0;
        const terms = [];
        for (let i = 0; i < g; i++) { const a = 3 * i + 1; s += a + (a + 1) - (a + 2); terms.push(a); }
        const last = 3 * g;
        return {
          prompt: `1 + 2 − 3 + 4 + 5 − 6 + 7 + 8 − 9 + ⋯ + ${last - 2} + ${last - 1} − ${last} = ?`,
          answer: int(s),
          method: `Groups of three give 0, 3, 6, …, ${3 * (g - 1)}: ${g} groups, sum ${s}`,
          verify: () => { let t = 0; for (let k = 1; k <= last; k++) t += k % 3 === 0 ? -k : k; return t; },
        };
      },
    },
    {
      id: 'custom-op', levels: [1, 2, 3, 4],
      make(L, r) {
        const ops = [
          { sym: '◆', def: `a ◆ b = a² − b²`, f: (a, b) => a * a - b * b },
          { sym: '★', def: `a ★ b = (a − b)²`, f: (a, b) => (a - b) ** 2 },
          { sym: '⊕', def: `a ⊕ b = ab + a + b`, f: (a, b) => a * b + a + b },
        ];
        const op = r.pick(ops);
        const a = r.int(2, 7), b = r.int(1, 6);
        if (L <= 2) return {
          prompt: `If ${op.def}, what is <b>${a} ${op.sym} ${b}</b>?`,
          answer: int(op.f(a, b)), method: `Plug in: ${op.f(a, b)}`, verify: () => op.f(a, b),
        };
        const c = r.int(1, 4);
        const inner = op.f(a, b);
        if (Math.abs(inner) > 60) return this.make(L, r);
        return {
          prompt: `If ${op.def}, what is <b>(${a} ${op.sym} ${b}) ${op.sym} ${c}</b>?`,
          answer: int(op.f(inner, c)),
          method: `Inside first: ${a} ${op.sym} ${b} = ${inner}; then ${inner} ${op.sym} ${c} = ${op.f(inner, c)}`,
          verify: () => op.f(op.f(a, b), c),
        };
      },
    },
  ],
};

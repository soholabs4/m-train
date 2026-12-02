// Fractions
import { Q, qadd, qsub, qmul, qdiv, qhtml, frac, lcm } from '../../shared/math.js';
import { fracAns, decAns } from '../../shared/answer.js';

const F = (n, d) => frac(n, d);

export default {
  id: 'fractions',
  title: 'Fractions',
  short: 'Fractions',
  parOffset: 5,
  forms: [
    {
      id: 'add-sub', levels: [1, 2, 3],
      make(L, r) {
        const dens = [[2, 3, 4, 6, 8], [3, 4, 5, 6, 8, 10, 12], [6, 8, 9, 10, 12, 15]][L - 1];
        const b = r.pick(dens), d = r.pick(dens);
        const a = r.int(1, b - 1), c = r.int(1, d - 1);
        let x = Q(a, b), y = Q(c, d);
        const sub = L >= 2 && r.chance(0.5);
        if (sub && x.n * y.d < y.n * x.d) [x, y] = [y, x];
        const res = sub ? qsub(x, y) : qadd(x, y);
        return {
          prompt: `${qhtml(x)} ${sub ? '−' : '+'} ${qhtml(y)} = ?`,
          answer: fracAns(res),
          method: `Common denominator ${lcm(x.d, y.d)}: ${qhtml(x)} ${sub ? '−' : '+'} ${qhtml(y)} = ${qhtml(res)}`,
          verify: () => (sub ? x.n / x.d - y.n / y.d : x.n / x.d + y.n / y.d),
        };
      },
    },
    {
      id: 'mul-div', levels: [2, 3, 4],
      make(L, r) {
        const x = Q(r.int(1, 8), r.int(2, 9)), y = Q(r.int(1, 8), r.int(2, 9 + L));
        const div = r.chance(0.5);
        const res = div ? qdiv(x, y) : qmul(x, y);
        return {
          prompt: `${qhtml(x)} ${div ? '÷' : '×'} ${qhtml(y)} = ?`,
          answer: fracAns(res),
          method: div ? `Flip and multiply: ${qhtml(x)} × ${qhtml(Q(y.d, y.n))} = ${qhtml(res)}` : `Multiply tops and bottoms, then simplify: ${qhtml(res)}`,
          verify: () => (div ? (x.n / x.d) / (y.n / y.d) : (x.n / x.d) * (y.n / y.d)),
        };
      },
    },
    {
      id: 'frac-of', levels: [1, 2, 3],
      make(L, r) {
        const proper = (maxD) => { const d = r.int(2, maxD); return Q(r.int(1, d - 1), d); };
        const a = proper(5);
        const b = proper(6);
        const two = L >= 2;
        const need = two ? a.d * b.d : a.d;
        const N = need * r.int(1, L === 1 ? 6 : 4);
        const res = two ? qmul(qmul(a, b), Q(N)) : qmul(a, Q(N));
        return {
          prompt: two ? `What is ${qhtml(a)} of ${qhtml(b)} of <b>${N}</b>?` : `What is ${qhtml(a)} of <b>${N}</b>?`,
          answer: fracAns(res),
          method: two ? `${qhtml(b)} × ${N} = ${qhtml(qmul(b, Q(N)))}, then × ${qhtml(a)} = ${qhtml(res)}` : `${N} ÷ ${a.d} × ${a.n} = ${qhtml(res)}`,
          verify: () => (two ? (a.n / a.d) * (b.n / b.d) * N : (a.n / a.d) * N),
        };
      },
    },
    {
      id: 'remaining', levels: [2, 3, 4],
      make(L, r) {
        const steps = L === 2 ? 2 : 3;
        const fr = Array.from({ length: steps }, () => Q(1, r.int(2, 5)));
        let left = Q(1);
        for (const f of fr) left = qmul(left, qsub(Q(1), f));
        const who = ['Ana', 'Ben', 'Cy'];
        const parts = fr.map((f, i) => `${who[i]} ate ${qhtml(f)} of ${i === 0 ? 'the pie' : 'what was left'}`);
        return {
          prompt: `${parts.join('. ')}. What fraction of the pie is left?`,
          answer: fracAns(left),
          method: `Multiply what's left each time: ${fr.map(f => qhtml(qsub(Q(1), f))).join(' × ')} = ${qhtml(left)}`,
          verify: () => fr.reduce((acc, f) => acc * (1 - f.n / f.d), 1),
        };
      },
    },
    {
      id: 'tele-prod', levels: [3, 4, 5],
      make(L, r) {
        const gap = L === 5 ? r.pick([2, 3]) : 2;
        const a = r.int(1, 4), b = gap === 2 ? r.int(a + 8, a + 18) : r.int(a + 5, a + 8);
        let p = Q(1);
        for (let k = a; k <= b; k++) p = qmul(p, Q(k, k + gap));
        const show = k => frac(k, k + gap);
        return {
          prompt: `${show(a)} × ${show(a + 1)} × ${show(a + 2)} × ⋯ × ${show(b)} = ?`,
          answer: fracAns(p),
          method: `Almost everything cancels: only the first ${gap} tops and last ${gap} bottoms are left → ${qhtml(p)}`,
          verify: () => { let v = 1; for (let k = a; k <= b; k++) v *= k / (k + gap); return v; },
        };
      },
    },
    {
      id: 'tele-sum', levels: [4, 5],
      make(L, r) {
        const a = L === 4 ? 1 : r.int(2, 5), n = r.int(a + 5, a + 15);
        let s = Q(0);
        for (let k = a; k <= n; k++) s = qadd(s, Q(1, k * (k + 1)));
        return {
          prompt: `${F(1, `${a}·${a + 1}`)} + ${F(1, `${a + 1}·${a + 2}`)} + ⋯ + ${F(1, `${n}·${n + 1}`)} = ?`,
          answer: fracAns(s),
          method: `Each term is ${F(1, 'k')} − ${F(1, 'k+1')}, so the sum is ${F(1, a)} − ${F(1, n + 1)} = ${qhtml(s)}`,
          verify: () => { let v = 0; for (let k = a; k <= n; k++) v += 1 / (k * (k + 1)); return v; },
        };
      },
    },
    {
      id: 'geo-series', levels: [5],
      make(L, r) {
        const m = r.pick([2, 3, 4, 5]);
        const j = r.pick([1, 2, 3].filter(x => m ** x <= 64));
        const first = Q(1, m), ratio = Q(1, m ** j);
        const sum = qdiv(first, qsub(Q(1), ratio));
        const t = k => frac(1, m ** (1 + j * k));
        return {
          prompt: `${t(0)} + ${t(1)} + ${t(2)} + ⋯ (forever) = ?`,
          answer: fracAns(sum),
          method: `First term ${qhtml(first)}, each term × ${qhtml(ratio)}: sum = ${qhtml(first)} ÷ (1 − ${qhtml(ratio)}) = ${qhtml(sum)}`,
          verify: () => { let v = 0; for (let k = 0; k < 60; k++) v += 1 / m ** (1 + j * k); return v; },
        };
      },
    },
    {
      id: 'to-decimal', levels: [1, 2],
      make(L, r) {
        const d = r.pick(L === 1 ? [2, 4, 5, 10] : [4, 5, 20, 25, 50]);
        let n = r.int(1, d * (L === 1 ? 1 : 2) - 1);
        if (n % d === 0) n++;
        const q = Q(n, d);
        return {
          prompt: `Write ${frac(n, d)} as a decimal.`,
          answer: decAns(q),
          method: `${n} ÷ ${d} = ${n / d}`,
          verify: () => n / d,
        };
      },
    },
    {
      id: 'harmonic', levels: [3, 4, 5],
      make(L, r) {
        const a = r.int(2, 6 + L), b = r.int(2, 8 + L);
        const s = qadd(Q(1, a), Q(1, b));
        const res = Q(s.d, s.n);
        return {
          prompt: `${frac(1, `${frac(1, a)} + ${frac(1, b)}`)} = ?`,
          answer: fracAns(res),
          method: `${frac(1, a)} + ${frac(1, b)} = ${qhtml(s)}, and 1 ÷ ${qhtml(s)} = ${qhtml(res)}`,
          verify: () => 1 / (1 / a + 1 / b),
        };
      },
    },
  ],
};


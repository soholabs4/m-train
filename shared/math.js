// Exact math helpers shared by the generators, the answer checker and tests.

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => (a / gcd(a, b)) * b;

// --- rationals {n, d}, always reduced with d > 0 ---

export function Q(n, d = 1) {
  if (d === 0) throw new Error('zero denominator');
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}
export const qadd = (a, b) => Q(a.n * b.d + b.n * a.d, a.d * b.d);
export const qsub = (a, b) => Q(a.n * b.d - b.n * a.d, a.d * b.d);
export const qmul = (a, b) => Q(a.n * b.n, a.d * b.d);
export const qdiv = (a, b) => Q(a.n * b.d, a.d * b.n);
export const qeq = (a, b) => a.n === b.n && a.d === b.d;
export const isInt = q => q.d === 1;

// --- number theory ---

export function factorize(n) {
  const f = {};
  let m = Math.abs(n);
  for (let p = 2; p * p <= m; p++) while (m % p === 0) { f[p] = (f[p] || 0) + 1; m /= p; }
  if (m > 1) f[m] = (f[m] || 0) + 1;
  return f;
}
export const isPrime = n => n >= 2 && Object.keys(factorize(n)).length === 1 && factorize(n)[n] === 1;
export function divisors(n) {
  const out = [];
  for (let i = 1; i * i <= n; i++) if (n % i === 0) { out.push(i); if (i * i !== n) out.push(n / i); }
  return out.sort((a, b) => a - b);
}
export function modpow(b, e, m) {
  let r = 1 % m, x = ((b % m) + m) % m;
  while (e > 0) { if (e & 1) r = (r * x) % m; x = (x * x) % m; e >>= 1; }
  return r;
}
export function factorial(n) { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }
export function choose(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

// Superscript-free HTML helpers for prompts and methods.
export const sup = (b, e) => `${b}<sup>${e}</sup>`;
export const frac = (n, d) => (d === 1 ? `${n}` : `<span class="fr"><span>${n}</span><span>${d}</span></span>`);
export const qhtml = q => (q.d === 1 ? `${q.n}` : (q.n < 0 ? '−' + frac(-q.n, q.d) : frac(q.n, q.d)));
export const qtext = q => (q.d === 1 ? `${q.n}` : `${q.n}/${q.d}`);
export const num = n => (Math.abs(n) >= 1000 ? n.toLocaleString('en-US') : String(n)).replace('-', '−');
export function factorHtml(n) {
  const f = factorize(n);
  return Object.keys(f).map(Number).sort((a, b) => a - b).map(p => (f[p] > 1 ? sup(p, f[p]) : `${p}`)).join(' · ');
}

export function ord(n) {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
}

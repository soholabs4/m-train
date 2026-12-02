// Seeded random numbers. The same seed always gives the same question,
// so a question can be stored as {topic, level, seed} and re-created later.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Wraps a raw [0,1) source with the helpers generators use.
export function makeRng(seed) {
  const r = mulberry32(seed);
  const rng = {
    seed,
    next: r,
    int(lo, hi) { return lo + Math.floor(r() * (hi - lo + 1)); },
    pick(arr) { return arr[Math.floor(r() * arr.length)]; },
    chance(p) { return r() < p; },
    shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    sample(arr, k) { return rng.shuffle(arr).slice(0, k); },
  };
  return rng;
}

export function newSeed() {
  return Math.floor(Math.random() * 2147483647);
}

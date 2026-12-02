// Rates & Units
import { Q, qhtml } from '../../shared/math.js';
import { int, fracAns } from '../../shared/answer.js';

export default {
  id: 'rates',
  title: 'Rates & Units',
  short: 'Rates',
  parOffset: 5,
  forms: [
    {
      id: 'dst', levels: [1, 2, 3],
      make(L, r) {
        const v = r.pick([[20, 30, 40, 50, 60], [24, 36, 45, 48, 72], [15, 42, 54, 64, 75]][L - 1]);
        const mins = L === 1 ? r.pick([30, 60, 90, 120, 180]) : r.pick([20, 40, 45, 50, 75, 80, 100, 150].filter(m => (v * m) % 60 === 0));
        const d = (v * mins) / 60;
        const ask = r.pick(L === 1 ? ['d', 't'] : ['d', 't', 'v']);
        if (ask === 'd') return {
          prompt: `A car goes <b>${v} mph</b> for <b>${mins} minutes</b>. How many miles does it go?`,
          answer: int(d), unit: 'mi',
          method: `${mins} min = ${mins}/60 h, so ${v} × ${mins}/60 = ${d} miles`, verify: () => v * mins / 60,
        };
        if (ask === 't') return {
          prompt: `How many <b>minutes</b> does it take to go <b>${d} miles</b> at <b>${v} mph</b>?`,
          answer: int(mins), unit: 'min',
          method: `${d} ÷ ${v} = ${d / v} hours = ${mins} minutes`, verify: () => d / v * 60,
        };
        return {
          prompt: `A cyclist goes <b>${d} miles</b> in <b>${mins} minutes</b>. What is the speed in mph?`,
          answer: int(v), unit: 'mph',
          method: `${d} miles ÷ ${mins}/60 hours = ${v} mph`, verify: () => d / (mins / 60),
        };
      },
    },
    {
      id: 'break', levels: [2, 3],
      make(L, r) {
        const v = r.pick([30, 40, 45, 50, 60]);
        let driveMin, total;
        do { driveMin = r.pick([90, 120, 150, 180, 210, 240]); total = driveMin + r.pick([15, 20, 30, 45, 60]); } while ((v * driveMin) % 60 !== 0 || total % 30 !== 0);
        const d = (v * driveMin) / 60;
        return {
          prompt: `A <b>${d}-mile</b> trip took <b>${total / 60} hours</b> in all, including one lunch break. Driving speed was <b>${v} mph</b>. How many minutes was the break?`,
          answer: int(total - driveMin), unit: 'min',
          method: `Driving: ${d} ÷ ${v} = ${driveMin / 60} h = ${driveMin} min; ${total} − ${driveMin} = ${total - driveMin}`,
          verify: () => total - (d / v) * 60,
        };
      },
    },
    {
      id: 'convert', levels: [1, 2, 3, 4],
      make(L, r) {
        const opts = [
          () => { const h = r.int(2, 9); return [`How many minutes are in <b>${h} hours</b>?`, h * 60, 'min', `${h} × 60 = ${h * 60}`]; },
          () => { const y = r.int(3, 30); return [`How many inches are in <b>${y} yards</b>?`, y * 36, 'in', `1 yard = 36 inches, so ${y} × 36 = ${y * 36}`]; },
          () => { const d = r.int(2, 7); return [`How many hours are in <b>${d} days</b>?`, d * 24, 'h', `${d} × 24 = ${d * 24}`]; },
          () => { const k = r.int(1, 8) * 15; return [`<b>${k} mph</b> is how many feet per second? (1 mile = 5280 ft)`, (k * 5280) / 3600, 'ft/s', `${k} × 5280 ÷ 3600 = ${(k * 5280) / 3600} (60 mph = 88 ft/s)`]; },
          () => { const k = r.int(2, 12) * 6; return [`<b>${k} km/h</b> is how many meters per minute?`, (k * 1000) / 60, 'm/min', `${k} × 1000 ÷ 60 = ${(k * 1000) / 60}`]; },
          () => { const mb = r.pick([1.5, 2, 2.5, 3, 4.5]); const rate = r.pick([20, 40, 50, 100]); const secs = (mb * 8000) / rate; return [`A <b>${mb} MB</b> file downloads at <b>${rate} kilobits per second</b>. 1 MB = 8000 kilobits. How many seconds?`, secs, 's', `${mb} × 8000 = ${mb * 8000} kilobits; ÷ ${rate} = ${secs}`]; },
        ];
        const pool = L === 1 ? opts.slice(0, 3) : L === 2 ? opts.slice(1, 5) : opts.slice(3);
        const [prompt, ans, unit, method] = r.pick(pool)();
        return { prompt, answer: int(ans), unit, method, verify: () => ans };
      },
    },
    {
      id: 'work', levels: [3, 4, 5],
      make(L, r) {
        let a, b, t;
        do { a = r.int(2, 30); b = r.int(a + 1, 60); t = Q(a * b, a + b); } while (L < 5 ? t.d !== 1 : t.d === 1 || t.d > 9);
        const [job, A, B] = r.pick([['fill a tank', 'Pipe A', 'Pipe B'], ['paint a fence', 'Ana', 'Ben'], ['mow a lawn', 'Kai', 'Lee']]);
        return {
          prompt: `${A} can ${job} in <b>${a} hours</b>. ${B} can do it in <b>${b} hours</b>. Working together, how many hours?`,
          answer: fracAns(t), unit: 'h',
          method: `Rates add: 1/${a} + 1/${b} = ${qhtml(Q(a + b, a * b))} per hour, so time = ${qhtml(t)} hours`,
          verify: () => 1 / (1 / a + 1 / b),
        };
      },
    },
    {
      id: 'round-trip', levels: [3, 4, 5],
      make(L, r) {
        let a, b, avg;
        do { a = r.int(2, 12) * (L === 5 ? 1 : 5); b = r.int(2, 12) * (L === 5 ? 1 : 5); avg = Q(2 * a * b, a + b); } while (a === b || avg.d !== 1);
        return {
          prompt: `Going to the lake, a boat goes <b>${a} mph</b>. Coming back the same way, <b>${b} mph</b>. What is the average speed for the round trip?`,
          answer: int(avg.n), unit: 'mph',
          method: `Not (${a}+${b})/2! Average = total distance ÷ total time = 2·${a}·${b} ÷ (${a}+${b}) = ${avg.n}`,
          verify: () => { const D = 1000; return (2 * D) / (D / a + D / b); },
        };
      },
    },
    {
      id: 'meet', levels: [1, 2, 3, 4],
      make(L, r) {
        const big = L <= 2;
        const a = r.int(2, 6) * (big ? 10 : 1), b = r.int(2, 6) * (big ? 10 : 1) + (big ? 0 : r.int(1, 4));
        const t = r.int(2, 6);
        const D = (a + b) * t;
        const unit = big ? ['miles', 'mph', 'hours'] : ['meters', 'm/s', 'seconds'];
        return {
          prompt: `Two people start <b>${D} ${unit[0]}</b> apart and move toward each other at <b>${a}</b> and <b>${b} ${unit[1]}</b>. How many ${unit[2]} until they meet?`,
          answer: int(t), unit: unit[2] === 'hours' ? 'h' : 's',
          method: `They close the gap at ${a} + ${b} = ${a + b} ${unit[1]}; ${D} ÷ ${a + b} = ${t}`,
          verify: () => D / (a + b),
        };
      },
    },
    {
      id: 'catch-up', levels: [4, 5],
      make(L, r) {
        const slow = r.int(3, 8), fast = slow + r.int(1, 4), head = r.int(1, 4);
        const gap = slow * head;
        const tNum = gap, tDen = fast - slow; // hours after fast starts
        const t = Q(tNum, tDen);
        if (t.d !== 1) return this.make(L, r);
        return {
          prompt: `Sam walks at <b>${slow} mph</b>. <b>${head} hour${head > 1 ? 's' : ''}</b> later, Pat leaves from the same spot at <b>${fast} mph</b> on the same path. How many hours after Pat leaves does Pat catch up?`,
          answer: int(t.n), unit: 'h',
          method: `Head start ${slow} × ${head} = ${gap} mi, closing at ${fast} − ${slow} = ${fast - slow} mph → ${gap} ÷ ${fast - slow} = ${t.n}`,
          verify: () => { for (let h = 0; h < 200; h += 0.5) if (fast * h >= slow * (h + head) - 1e-9) return h; return -1; },
        };
      },
    },
    {
      id: 'workers', levels: [2, 3, 4],
      make(L, r) {
        const w1 = r.int(2, 6 + L), d1 = r.int(2, 8 + L);
        const total = w1 * d1;
        const opts = [];
        for (let w2 = 2; w2 <= 30; w2++) if (w2 !== w1 && total % w2 === 0) opts.push(w2);
        if (!opts.length) return this.make(L, r);
        const w2 = r.pick(opts);
        return {
          prompt: `<b>${w1} workers</b> finish a job in <b>${d1} days</b>. At the same rate, how many days for <b>${w2} workers</b>?`,
          answer: int(total / w2), unit: 'days',
          method: `The job is ${w1} × ${d1} = ${total} worker-days; ${total} ÷ ${w2} = ${total / w2}`,
          verify: () => (w1 * d1) / w2,
        };
      },
    },
  ],
};

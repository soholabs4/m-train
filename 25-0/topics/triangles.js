// Triangles & Circles (Pythagoras, special right triangles, angles, circles, arcs, π answers)
import { Q, qhtml, qmul } from '../../shared/math.js';
import { int, piAns } from '../../shared/answer.js';
import * as fig from '../figures.js';

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]];

export default {
  id: 'triangles',
  title: 'Triangles & Circles',
  short: 'Triangles',
  parOffset: 5,
  forms: [
    {
      id: 'pyth', levels: [1, 2, 3, 4],
      make(L, r) {
        const [a, b, c] = r.pick(TRIPLES.slice(0, L <= 2 ? 2 : L === 3 ? 4 : 6));
        const k = r.int(1, L === 1 ? 3 : 5);
        const A = a * k, B = b * k, C = c * k;
        const askLeg = L >= 2 && r.chance(0.5);
        const per = L <= 2 && !askLeg && r.chance(0.4);
        if (askLeg) return {
          prompt: `A right triangle has hypotenuse <b>${C}</b> and one leg <b>${A}</b>. How long is the other leg?`,
          figure: fig.rightTri(A, B, { la: A, lb: '?', lc: C }), answer: int(B),
          method: `${C}² − ${A}² = ${C * C - A * A} = ${B}²${k > 1 ? ` (a ${a}-${b}-${c} triangle × ${k})` : ''}`,
          verify: () => Math.sqrt(C * C - A * A),
        };
        return {
          prompt: per ? `A right triangle has legs <b>${A}</b> and <b>${B}</b>. What is its perimeter?` : `A right triangle has legs <b>${A}</b> and <b>${B}</b>. How long is the hypotenuse?`,
          figure: fig.rightTri(A, B, { lc: '?' }), answer: int(per ? A + B + C : C),
          method: `${A}² + ${B}² = ${A * A + B * B} = ${C}²${per ? `, perimeter ${A} + ${B} + ${C} = ${A + B + C}` : ''}`,
          verify: () => (per ? A + B + Math.sqrt(A * A + B * B) : Math.sqrt(A * A + B * B)),
        };
      },
    },
    {
      id: 'angle-sum', levels: [1, 2],
      make(L, r) {
        if (L === 1) {
          const a = r.int(20, 90), b = r.int(20, 150 - a);
          return {
            prompt: `Two angles of a triangle are <b>${a}°</b> and <b>${b}°</b>. What is the third angle?`,
            answer: int(180 - a - b), unit: '°', method: `180 − ${a} − ${b} = ${180 - a - b}`, verify: () => 180 - (a + b),
          };
        }
        const apex = 2 * r.int(10, 70);
        const askBase = r.chance(0.5);
        return askBase ? {
          prompt: `An isosceles triangle has a top (vertex) angle of <b>${apex}°</b>. What is each base angle?`,
          answer: int((180 - apex) / 2), unit: '°', method: `(180 − ${apex}) ÷ 2 = ${(180 - apex) / 2}`, verify: () => (180 - apex) / 2,
        } : {
          prompt: `Each base angle of an isosceles triangle is <b>${(180 - apex) / 2}°</b>. What is the top angle?`,
          answer: int(apex), unit: '°', method: `180 − 2 × ${(180 - apex) / 2} = ${apex}`, verify: () => 180 - 2 * ((180 - apex) / 2),
        };
      },
    },
    {
      id: 'polygon-angles', levels: [1, 2, 3],
      make(L, r) {
        const n = r.pick(L === 1 ? [5, 6, 8] : [5, 6, 8, 9, 10, 12, 15, 18, 20]);
        const kind = L === 1 ? 'sum' : r.pick(['interior', 'exterior', L === 3 ? 'sides' : 'sum']);
        const sum = 180 * (n - 2), each = sum / n;
        if (kind === 'sides') return {
          prompt: `Each interior angle of a regular polygon is <b>${each}°</b>. How many sides does it have?`,
          figure: fig.polygon(n).replace(`${n} sides`, '? sides'), answer: int(n),
          method: `Each exterior angle is 180 − ${each} = ${180 - each}°, and they add to 360°: 360 ÷ ${180 - each} = ${n}`,
          verify: () => 360 / (180 - each),
        };
        return {
          prompt: kind === 'sum' ? `What is the sum of the interior angles of a <b>${n}-sided</b> polygon?` : `What is each ${kind} angle of a regular <b>${n}-sided</b> polygon?`,
          figure: fig.polygon(n), answer: int(kind === 'sum' ? sum : kind === 'interior' ? each : 360 / n), unit: '°',
          method: kind === 'sum' ? `180 × (${n} − 2) = ${sum}` : kind === 'interior' ? `180 × ${n - 2} ÷ ${n} = ${each}` : `360 ÷ ${n} = ${360 / n}`,
          verify: () => (kind === 'sum' ? (n - 2) * 180 : kind === 'interior' ? 180 - 360 / n : 360 / n),
        };
      },
    },
    {
      id: 'circle', levels: [1, 2, 3],
      make(L, r) {
        const rad = r.int(2, 5 + 3 * L);
        const useD = L >= 2 && r.chance(0.5);
        const area = r.chance(0.5);
        const label = useD ? `d = ${2 * rad}` : `r = ${rad}`;
        const fromCirc = L === 3 && r.chance(0.5);
        if (fromCirc) return {
          prompt: `A circle has circumference <b>${2 * rad}π</b>. Its area is ___ π. Fill in the blank.`,
          figure: fig.circle('r = ?'), answer: piAns(Q(rad * rad)),
          method: `2πr = ${2 * rad}π → r = ${rad}; area πr² = ${rad * rad}π`, verify: () => ((2 * rad) / 2) ** 2,
        };
        return {
          prompt: `A circle has ${useD ? 'diameter' : 'radius'} <b>${useD ? 2 * rad : rad}</b>. Its ${area ? 'area' : 'circumference'} is ___ π. Fill in the blank.`,
          figure: fig.circle(label), answer: piAns(Q(area ? rad * rad : 2 * rad)),
          method: area ? `πr² with r = ${rad}: ${rad * rad}π` : `2πr = πd = ${2 * rad}π`,
          verify: () => (area ? rad * rad : 2 * rad),
        };
      },
    },
    {
      id: 'sector', levels: [3, 4, 5],
      make(L, r) {
        const ang = r.pick(L === 3 ? [90, 180, 60, 120] : [30, 45, 60, 72, 120, 135, 150, 240, 270]);
        const rad = r.int(2, 8 + L);
        const area = r.chance(0.5);
        const frac = Q(ang, 360);
        const coef = area ? qmul(frac, Q(rad * rad)) : qmul(frac, Q(2 * rad));
        return {
          prompt: area
            ? `A sector has radius <b>${rad}</b> and angle <b>${ang}°</b>. Its area is ___ π.`
            : `An arc has radius <b>${rad}</b> and angle <b>${ang}°</b>. Its length is ___ π.`,
          figure: fig.sector(`r = ${rad}`, ang), answer: piAns(coef),
          method: `${ang}/360 = ${qhtml(frac)} of the ${area ? `full area ${rad * rad}π` : `full circle ${2 * rad}π`} → ${qhtml(coef)}π`,
          verify: () => (ang / 360) * (area ? rad * rad : 2 * rad),
        };
      },
    },
    {
      id: 'arcs', levels: [3, 4],
      make(L, r) {
        const radii = Array.from({ length: r.int(3, 3 + L) }, () => r.int(1, 6));
        const total = radii.reduce((a, b) => a + b, 0);
        const coef = Q(total, 2);
        return {
          prompt: `A curve is made of quarter circles with radii <b>${radii.join(', ')}</b>. Its total length is ___ π.`,
          answer: piAns(coef),
          method: `Each quarter circle is ¼ · 2πr = πr/2, so (${radii.join(' + ')})π/2 = ${qhtml(coef)}π`,
          verify: () => radii.reduce((s, x) => s + (2 * x) / 4, 0),
        };
      },
    },
    {
      id: 'annulus', levels: [3, 4],
      make(L, r) {
        const R = r.int(4, 8 + L), rr = r.int(2, R - 1);
        return {
          prompt: `A ring is between circles of radius <b>${R}</b> and <b>${rr}</b>. Its area is ___ π.`,
          figure: fig.annulus(R, rr), answer: piAns(Q(R * R - rr * rr)),
          method: `π(${R}² − ${rr}²) = ${R * R - rr * rr}π`,
          verify: () => R * R - rr * rr,
        };
      },
    },
    {
      id: 'special-right', levels: [3, 4, 5],
      make(L, r) {
        const s = r.int(2, 6 + 2 * L);
        const kind = r.pick(L === 3 ? ['30hyp', '30short', '45leg'] : ['30hyp', '30short', '45leg', '30long', '45area']);
        const map = {
          '30hyp': [`A 30-60-90 triangle has short leg <b>${s}</b>. How long is the hypotenuse?`, 2 * s, `Hypotenuse = 2 × short leg = ${2 * s}`],
          '30short': [`A 30-60-90 triangle has hypotenuse <b>${2 * s}</b>. How long is the short leg?`, s, `Short leg = half the hypotenuse = ${s}`],
          '45leg': [`A 45-45-90 triangle has hypotenuse <b>${s}√2</b>. How long is each leg?`, s, `Hypotenuse = leg × √2, so leg = ${s}`],
          '30long': [`A 30-60-90 triangle has long leg <b>${s}√3</b>. How long is the hypotenuse?`, 2 * s, `Long leg = short × √3 → short = ${s}, hypotenuse = ${2 * s}`],
          '45area': [`A 45-45-90 triangle has hypotenuse <b>${2 * s}</b>. What is its area?`, s * s, `Legs = ${2 * s}/√2 = ${s}√2; area = ½(${s}√2)² = ${s * s}`],
        };
        const [prompt, v, method] = map[kind];
        return { prompt, answer: int(v), method, verify: () => v };
      },
    },
    {
      id: 'distance', levels: [3, 4],
      make(L, r) {
        const [a, b, c] = r.pick(TRIPLES.slice(0, L === 3 ? 2 : 4));
        const k = r.int(1, 3);
        const x1 = r.int(-5, 5), y1 = r.int(-5, 5);
        const sx = r.pick([1, -1]), sy = r.pick([1, -1]);
        const x2 = x1 + sx * a * k, y2 = y1 + sy * b * k;
        return {
          prompt: `How far apart are the points <b>(${x1}, ${y1})</b> and <b>(${x2}, ${y2})</b>?`,
          answer: int(c * k),
          method: `Across ${a * k}, up/down ${b * k}: √(${(a * k) ** 2} + ${(b * k) ** 2}) = ${c * k}`,
          verify: () => Math.hypot(x2 - x1, y2 - y1),
        };
      },
    },
    {
      id: 'inradius', levels: [5],
      make(L, r) {
        const [a, b, c] = r.pick(TRIPLES.slice(0, 4));
        const k = r.int(1, 3);
        const ask = r.pick(['r', 'area']);
        const rad = ((a + b - c) * k) / 2;
        return ask === 'r' ? {
          prompt: `A circle fits snugly inside a right triangle with sides <b>${a * k}, ${b * k}, ${c * k}</b>, touching all three sides. What is its radius?`,
          figure: fig.rightTri(a * k, b * k, { lc: c * k }), answer: int(rad),
          method: `For a right triangle, r = (leg + leg − hypotenuse) ÷ 2 = (${a * k} + ${b * k} − ${c * k}) ÷ 2 = ${rad}`,
          verify: () => (a * k * b * k) / (a * k + b * k + c * k),
        } : {
          prompt: `A circle fits snugly inside a right triangle with sides <b>${a * k}, ${b * k}, ${c * k}</b>. The circle's area is ___ π.`,
          figure: fig.rightTri(a * k, b * k, { lc: c * k }), answer: piAns(Q(rad * rad)),
          method: `r = (${a * k} + ${b * k} − ${c * k}) ÷ 2 = ${rad}, area ${rad * rad}π`,
          verify: () => ((a * k * b * k) / (a * k + b * k + c * k)) ** 2,
        };
      },
    },
    {
      id: 'circle-in-square', levels: [4, 5],
      make(L, r) {
        const s = 2 * r.int(2, 6 + L);
        const kind = r.pick(['left', 'inscribed-sq']);
        if (kind === 'left') {
          const rad = s / 2;
          return {
            prompt: `A circle is drawn inside a square of side <b>${s}</b>, touching all four sides. The circle's area is ___ π.`,
            answer: piAns(Q(rad * rad)), method: `Diameter = side = ${s}, radius ${rad}: ${rad * rad}π`,
            verify: () => (s / 2) ** 2,
          };
        }
        const rad = s / 2;
        return {
          prompt: `A square is drawn inside a circle of radius <b>${rad}</b> with all four corners on the circle. What is the square's area?`,
          answer: int(2 * rad * rad), method: `The square's diagonal is the diameter ${s}; area = diagonal² ÷ 2 = ${2 * rad * rad}`,
          verify: () => (Math.SQRT2 * rad) ** 2,
        };
      },
    },
  ],
};


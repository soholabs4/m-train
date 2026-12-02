// Area & Perimeter (incl. volume, surface area, area ratios)
import { Q, qhtml, sup } from '../../shared/math.js';
import { int, fracAns } from '../../shared/answer.js';
import * as fig from '../figures.js';

export default {
  id: 'area',
  title: 'Area & Perimeter',
  short: 'Area',
  parOffset: 5,
  forms: [
    {
      id: 'rect', levels: [1, 2],
      make(L, r) {
        const w = r.int(3, 6 + 4 * L), h = r.int(2, 4 + 3 * L);
        if (L === 1 || r.chance(0.5)) {
          const per = r.chance(0.5);
          return {
            prompt: `What is the ${per ? 'perimeter' : 'area'} of a <b>${w} × ${h}</b> rectangle?`,
            figure: fig.rect(w, h), answer: int(per ? 2 * (w + h) : w * h),
            method: per ? `2 × (${w} + ${h}) = ${2 * (w + h)}` : `${w} × ${h} = ${w * h}`,
            verify: () => (per ? w + h + w + h : w * h),
          };
        }
        return {
          prompt: `A rectangle has area <b>${w * h}</b> and width <b>${w}</b>. What is its perimeter?`,
          figure: fig.rect(w, h, { lh: '?' }), answer: int(2 * (w + h)),
          method: `Height = ${w * h} ÷ ${w} = ${h}; perimeter 2 × (${w} + ${h}) = ${2 * (w + h)}`,
          verify: () => 2 * (w + (w * h) / w),
        };
      },
    },
    {
      id: 'cut-corner', levels: [1, 2, 3],
      make(L, r) {
        const w = r.int(6, 10 + 2 * L), h = r.int(5, 8 + 2 * L), s = r.int(2, Math.min(w, h) - 2);
        const per = L >= 2 && r.chance(0.5);
        return {
          prompt: `A <b>${s} × ${s}</b> square is cut from the corner of a <b>${w} × ${h}</b> rectangle. What is the ${per ? '<b>perimeter</b>' : '<b>area</b>'} of what's left?`,
          figure: fig.cutRect(w, h, s), answer: int(per ? 2 * (w + h) : w * h - s * s),
          method: per ? `Cutting a corner doesn't change the perimeter: the two new edges replace two equal pieces. 2 × (${w} + ${h}) = ${2 * (w + h)}` : `${w * h} − ${s * s} = ${w * h - s * s}`,
          verify: () => (per ? w + h + (w - s) + s + (h - s) + s : w * h - s * s),
        };
      },
    },
    {
      id: 'overlap', levels: [2, 3],
      make(L, r) {
        const w = r.int(5, 8 + L), h = r.int(3, w - 1), o = r.int(1, h - 1);
        return {
          prompt: `Two <b>${w} × ${h}</b> rectangles overlap in a <b>${o} × ${o}</b> square, as shown. What is the total area covered?`,
          figure: fig.overlap(w, h, o), answer: int(2 * w * h - o * o),
          method: `Add both, subtract the overlap once: ${w * h} + ${w * h} − ${o * o} = ${2 * w * h - o * o}`,
          verify: () => { let c = 0; for (let x = 0; x < 60; x++) for (let y = 0; y < 60; y++) { const in1 = x < w && y < h; const in2 = x >= w - o && x < w - o + h && y >= h - o && y < h - o + w; if (in1 || in2) c++; } return c; },
        };
      },
    },
    {
      id: 'triangle', levels: [1, 2, 3],
      make(L, r) {
        let b = r.int(4, 8 + 4 * L), h = r.int(3, 6 + 3 * L);
        if ((b * h) % 2) b++;
        return {
          prompt: `A triangle has base <b>${b}</b> and height <b>${h}</b>. What is its area?`,
          figure: fig.triangle(b, h), answer: int((b * h) / 2),
          method: `½ × ${b} × ${h} = ${(b * h) / 2}`,
          verify: () => 0.5 * b * h,
        };
      },
    },
    {
      id: 'trapezoid', levels: [2, 3, 4, 5],
      make(L, r) {
        const top = r.int(2, 6 + L), bottom = top + 2 * r.int(1, 3 + L), h = r.int(2, 4 + 2 * L);
        if (((top + bottom) * h) % 2) return this.make(L, r);
        return {
          prompt: `A trapezoid has parallel sides <b>${top}</b> and <b>${bottom}</b> and height <b>${h}</b>. What is its area?`,
          figure: fig.trapezoid(top, bottom, h), answer: int(((top + bottom) * h) / 2),
          method: `Average of the parallel sides × height: (${top} + ${bottom}) ÷ 2 × ${h} = ${((top + bottom) * h) / 2}`,
          verify: () => (bottom - top) * h / 2 + top * h,
        };
      },
    },
    {
      id: 'frame', levels: [2, 3, 4],
      make(L, r) {
        const inner = r.int(3, 6 + 2 * L), g = r.int(1, 3), outer = inner + 2 * g;
        return {
          prompt: `A <b>${inner} × ${inner}</b> square sits in the middle of a <b>${outer} × ${outer}</b> square. What is the area of the shaded border?`,
          figure: fig.frame(outer, inner), answer: int(outer * outer - inner * inner),
          method: `${outer}² − ${inner}² = ${outer * outer} − ${inner * inner} = ${outer * outer - inner * inner}`,
          verify: () => (outer - inner) * (outer + inner),
        };
      },
    },
    {
      id: 'coord-area', levels: [3, 4, 5],
      make(L, r) {
        // horizontal base so the area is ½ · base · height
        const y0 = r.int(0, 4), x1 = r.int(0, 3), base = r.int(3, 6 + L), x2 = x1 + base;
        const apexX = r.int(0, 10), ht = r.int(2, 4 + L), y3 = y0 + ht;
        if ((base * ht) % 2) return this.make(L, r);
        const pts = [[x1, y0], [x2, y0], [apexX, y3]];
        const area = (base * ht) / 2;
        if (L >= 4 && r.chance(0.6)) {
          return {
            prompt: `Triangle ABC has A(${x1},${y0}), B(${x2},${y0}) and C(${apexX}, y) with y &gt; ${y0}. Its area is <b>${area}</b>. What is y?`,
            figure: fig.coordTri([[x1, y0], [x2, y0], [apexX, y3]]).replace(`(${apexX},${y3})`, `(${apexX},y)`), answer: int(y3),
            method: `Base AB = ${base}, so height = 2 × ${area} ÷ ${base} = ${ht}; y = ${y0} + ${ht} = ${y3}`,
            verify: () => y0 + (2 * area) / base,
          };
        }
        return {
          prompt: `What is the area of the triangle with corners <b>(${x1},${y0})</b>, <b>(${x2},${y0})</b> and <b>(${apexX},${y3})</b>?`,
          figure: fig.coordTri(pts), answer: int(area),
          method: `Base ${base} (along y = ${y0}), height ${ht}: ½ × ${base} × ${ht} = ${area}`,
          verify: () => Math.abs((x1 * (y0 - y3) + x2 * (y3 - y0) + apexX * (y0 - y0)) / 2),
        };
      },
    },
    {
      id: 'box', levels: [2, 3, 4, 5],
      make(L, r) {
        const l = r.int(2, 5 + L), w = r.int(2, 4 + L), h = r.int(2, 4 + L);
        const sa = L >= 3 && r.chance(0.6);
        return {
          prompt: `A box is <b>${l} × ${w} × ${h}</b>. What is its ${sa ? '<b>surface area</b>' : '<b>volume</b>'}?`,
          figure: fig.box(l, w, h), answer: int(sa ? 2 * (l * w + w * h + l * h) : l * w * h),
          method: sa ? `2(${l}·${w} + ${w}·${h} + ${l}·${h}) = 2(${l * w} + ${w * h} + ${l * h}) = ${2 * (l * w + w * h + l * h)}` : `${l} × ${w} × ${h} = ${l * w * h}`,
          verify: () => { if (!sa) { let c = 0; for (let i = 0; i < l; i++) for (let j = 0; j < w; j++) for (let k = 0; k < h; k++) c++; return c; } return l * w * 2 + w * h * 2 + l * h * 2; },
        };
      },
    },
    {
      id: 'cube', levels: [3, 4],
      make(L, r) {
        const s = r.int(2, 4 + 2 * L);
        const fromVol = r.chance(0.5);
        return fromVol ? {
          prompt: `A cube has volume <b>${s ** 3}</b>. What is its surface area?`,
          figure: fig.box(s, s, s).replace(/>\d+</g, '>?<'), answer: int(6 * s * s),
          method: `Side = ∛${s ** 3} = ${s}; 6 faces × ${s * s} = ${6 * s * s}`, verify: () => 6 * Math.round(Math.cbrt(s ** 3)) ** 2,
        } : {
          prompt: `A cube has surface area <b>${6 * s * s}</b>. What is its volume?`,
          figure: fig.box(s, s, s).replace(/>\d+</g, '>?<'), answer: int(s ** 3),
          method: `One face = ${6 * s * s} ÷ 6 = ${s * s}, so side ${s}; volume ${sup(s, 3)} = ${s ** 3}`, verify: () => Math.sqrt((6 * s * s) / 6) ** 3,
        };
      },
    },
    {
      id: 'similar', levels: [4, 5],
      make(L, r) {
        let a = r.int(1, 5), b = r.int(a + 1, 7);
        const vol = L === 5 && r.chance(0.4);
        const k = vol ? 3 : 2;
        const ratio = Q(a ** k, b ** k);
        const reverseAsk = L === 5 && !vol && r.chance(0.5);
        if (reverseAsk) {
          const small = r.int(2, 9) * a * a;
          const big = (small / (a * a)) * b * b;
          return {
            prompt: `Two similar triangles have sides in the ratio <b>${a} : ${b}</b>. The smaller has area <b>${small}</b>. What is the area of the larger?`,
            figure: fig.similarTris(a, b), answer: int(big),
            method: `Areas scale by the square of the side ratio: ${small} × (${b}/${a})² = ${big}`,
            verify: () => small * (b / a) ** 2,
          };
        }
        return {
          prompt: vol
            ? `Two similar boxes have edges in the ratio <b>${a} : ${b}</b>. What fraction of the larger box's volume is the smaller box's volume?`
            : `Two similar triangles have sides in the ratio <b>${a} : ${b}</b>. What fraction of the larger one's area is the smaller one's area?`,
          figure: vol ? '' : fig.similarTris(a, b), answer: fracAns(ratio),
          method: `${vol ? 'Volumes' : 'Areas'} scale by the ${vol ? 'cube' : 'square'} of the side ratio: (${a}/${b})${vol ? '³' : '²'} = ${qhtml(ratio)}`,
          verify: () => (a / b) ** k,
        };
      },
    },
  ],
};

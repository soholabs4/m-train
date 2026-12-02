// Simple labeled diagrams for the geometry topics (design §3.4).
// Each function returns an inline SVG string. Shapes are drawn to scale from
// the question's numbers (scaled to fit), in the 82-0 ink-on-paper style.

const W = 260, H = 180, PAD = 28;
const INK = 'var(--ink, #141414)';
const SHADE = 'var(--shade, rgba(217, 98, 43, 0.28))';

function fit(w, h) {
  const s = Math.min((W - 2 * PAD) / w, (H - 2 * PAD) / h);
  const ox = (W - w * s) / 2, oy = (H - h * s) / 2;
  // math coords (y up) → svg coords
  return { s, X: x => ox + x * s, Y: y => H - oy - y * s };
}

const wrap = body => `<svg class="fig" viewBox="0 0 ${W} ${H}" role="img" aria-hidden="true">${body}</svg>`;
const poly = (pts, fill = 'none', dash = false) =>
  `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="${fill}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;
const line = (a, b, dash = false) =>
  `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${INK}" stroke-width="2"${dash ? ' stroke-dasharray="5 4"' : ''}/>`;
const text = (x, y, s, anchor = 'middle') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" dominant-baseline="middle" class="fig-label">${s}</text>`;
const rightMark = (p, dx, dy, size = 9) =>
  `<polyline points="${p[0] + dx * size},${p[1]} ${p[0] + dx * size},${p[1] + dy * size} ${p[0]},${p[1] + dy * size}" fill="none" stroke="${INK}" stroke-width="1.5"/>`;

export function rect(w, h, { lw = w, lh = h, shade = false } = {}) {
  const { X, Y } = fit(w, h);
  const pts = [[X(0), Y(0)], [X(w), Y(0)], [X(w), Y(h)], [X(0), Y(h)]];
  return wrap(poly(pts, shade ? SHADE : 'none') + text((X(0) + X(w)) / 2, Y(0) + 14, lw) + text(X(w) + 14, (Y(0) + Y(h)) / 2, lh, 'start'));
}

// rectangle with an s×s square cut from the top-right corner
export function cutRect(w, h, s) {
  const { X, Y } = fit(w, h);
  const pts = [[0, 0], [w, 0], [w, h - s], [w - s, h - s], [w - s, h], [0, h]].map(([x, y]) => [X(x), Y(y)]);
  return wrap(poly(pts, SHADE) +
    text((X(0) + X(w)) / 2, Y(0) + 14, w) + text(X(0) - 12, (Y(0) + Y(h)) / 2, h, 'end') +
    text((X(w - s) + X(w)) / 2, Y(h - s) - 10, s) + poly([[X(w - s), Y(h - s)], [X(w), Y(h - s)], [X(w), Y(h)], [X(w - s), Y(h)]], 'none', true));
}

// a w×h rectangle and an h×w rectangle overlapping in an o×o square at the first one's top-right corner
export function overlap(w, h, o) {
  const x0 = w - o, y0 = h - o;
  const { X, Y } = fit(x0 + h, y0 + w);
  const m = p => [X(p[0]), Y(p[1])];
  const r1 = [[0, 0], [w, 0], [w, h], [0, h]];
  const r2 = [[x0, y0], [x0 + h, y0], [x0 + h, y0 + w], [x0, y0 + w]];
  return wrap(poly(r1.map(m), SHADE) + poly(r2.map(m), SHADE) +
    poly([[x0, y0], [w, y0], [w, h], [x0, h]].map(m), 'rgba(217,98,43,0.5)') +
    text((X(0) + X(w)) / 2, Y(0) + 14, w) + text(X(0) - 12, (Y(0) + Y(h)) / 2, h, 'end') +
    text((X(x0) + X(x0 + h)) / 2, Y(y0 + w) - 10, h) + text(X(x0 + h) + 12, (Y(y0) + Y(y0 + w)) / 2, w, 'start'));
}

export function rightTri(a, b, { la = a, lb = b, lc = '' } = {}) {
  const { X, Y } = fit(a, b);
  const A = [X(0), Y(0)], B = [X(a), Y(0)], C = [X(0), Y(b)];
  return wrap(poly([A, B, C], SHADE) + rightMark(A, 1, -1) +
    text((A[0] + B[0]) / 2, A[1] + 14, la) + text(A[0] - 12, (A[1] + C[1]) / 2, lb, 'end') +
    (lc !== '' ? text((B[0] + C[0]) / 2 + 12, (B[1] + C[1]) / 2 - 8, lc, 'start') : ''));
}

export function triangle(base, height, { apex = 0.35 } = {}) {
  const { X, Y } = fit(base, height);
  const A = [X(0), Y(0)], B = [X(base), Y(0)], C = [X(base * apex), Y(height)], F = [X(base * apex), Y(0)];
  return wrap(poly([A, B, C], SHADE) + line(C, F, true) + rightMark(F, 1, -1, 7) +
    text((A[0] + B[0]) / 2, A[1] + 14, base) + text(C[0] + 8, (C[1] + F[1]) / 2, height, 'start'));
}

export function trapezoid(top, bottom, h) {
  const { X, Y } = fit(bottom, h);
  const off = (bottom - top) / 2;
  const pts = [[0, 0], [bottom, 0], [bottom - off, h], [off, h]].map(([x, y]) => [X(x), Y(y)]);
  return wrap(poly(pts, SHADE) + line([X(off), Y(h)], [X(off), Y(0)], true) +
    text((X(0) + X(bottom)) / 2, Y(0) + 14, bottom) + text((X(off) + X(bottom - off)) / 2, Y(h) - 10, top) +
    text(X(off) + 8, (Y(0) + Y(h)) / 2, h, 'start'));
}

export function frame(outer, inner) {
  const { X, Y } = fit(outer, outer);
  const g = (outer - inner) / 2;
  const sq = (a, s) => [[a, a], [a + s, a], [a + s, a + s], [a, a + s]].map(([x, y]) => [X(x), Y(y)]);
  return wrap(poly(sq(0, outer), SHADE) + poly(sq(g, inner), 'var(--paper, #FDF7EA)') +
    text((X(0) + X(outer)) / 2, Y(0) + 14, outer) + text((X(g) + X(g + inner)) / 2, (Y(g) + Y(g + inner)) / 2, inner));
}

export function circle(label) {
  const cx = W / 2, cy = H / 2, r = 62;
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${SHADE}" stroke="${INK}" stroke-width="2.5"/>` +
    `<circle cx="${cx}" cy="${cy}" r="2.5" fill="${INK}"/>` +
    (String(label).startsWith('d') ? line([cx - r, cy], [cx + r, cy]) : line([cx, cy], [cx + r, cy])) +
    text(cx + (String(label).startsWith('d') ? 0 : r / 2), cy - 12, label));
}

export function sector(label, angle) {
  const big = angle > 180;
  const small = angle <= 90;
  const r = small ? 105 : 70;
  const cx = small ? W / 2 - r / 2 : W / 2, cy = small ? H / 2 + r / 2 - 6 : big ? H / 2 : H / 2 + 30;
  const a = (angle * Math.PI) / 180;
  const ex = cx + r * Math.cos(-a), ey = cy + r * Math.sin(-a);
  return wrap(`<path d="M${cx},${cy} L${cx + r},${cy} A${r},${r} 0 ${big ? 1 : 0} 0 ${ex},${ey} Z" fill="${SHADE}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>` +
    text(cx + r / 2, cy + 12, label) + text(cx + 14, cy - 12, `${angle}°`, 'start'));
}

export function annulus(Rl, rl) {
  const cx = W / 2, cy = H / 2, R = 70, r = 38;
  return wrap(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="${SHADE}" stroke="${INK}" stroke-width="2.5"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--paper, #FDF7EA)" stroke="${INK}" stroke-width="2.5"/>` +
    line([cx, cy], [cx + R, cy]) + line([cx, cy], [cx, cy - r]) +
    text(cx + R - 16, cy + 12, Rl) + text(cx + 12, cy - r / 2, rl, 'start'));
}

export function box(l, w, h) {
  const s = Math.min(150 / (l + w * 0.5), 110 / (h + w * 0.5));
  const dx = w * s * 0.5, dy = w * s * 0.5;
  const x0 = (W - (l * s + dx)) / 2, y0 = (H + (h * s + dy)) / 2;
  const P = (x, y) => [x0 + x, y0 - y];
  const front = [P(0, 0), P(l * s, 0), P(l * s, h * s), P(0, h * s)];
  const top = [P(0, h * s), P(l * s, h * s), P(l * s + dx, h * s + dy), P(dx, h * s + dy)];
  const side = [P(l * s, 0), P(l * s + dx, dy), P(l * s + dx, h * s + dy), P(l * s, h * s)];
  return wrap(poly(front, SHADE) + poly(top, 'rgba(217,98,43,0.12)') + poly(side, 'rgba(217,98,43,0.4)') +
    text((front[0][0] + front[1][0]) / 2, front[0][1] + 14, l) + text(front[0][0] - 10, (front[0][1] + front[3][1]) / 2, h, 'end') +
    text(side[0][0] + dx / 2 + 10, side[0][1] - dy / 2 + 4, w, 'start'));
}

export function similarTris(k1, k2) {
  const base = 1, ht = 0.8;
  const tot = (k1 + k2) * base + 0.6;
  const s = Math.min((W - 2 * PAD) / tot, (H - 2 * PAD) / (ht * Math.max(k1, k2)));
  const y0 = H - PAD;
  const tri = (x, k) => [[x, y0], [x + k * base * s, y0], [x + k * base * 0.3 * s, y0 - k * ht * s]];
  const t1 = tri(PAD, k1), t2 = tri(PAD + (k1 * base + 0.6) * s, k2);
  return wrap(poly(t1, SHADE) + poly(t2, SHADE) +
    text((t1[0][0] + t1[1][0]) / 2, y0 + 14, k1) + text((t2[0][0] + t2[1][0]) / 2, y0 + 14, k2));
}

export function polygon(n) {
  const cx = W / 2, cy = H / 2 + 4, r = 70;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
  return wrap(poly(pts, SHADE) + text(cx, cy, `${n} sides`));
}

export function coordTri(pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const minx = Math.min(0, ...xs), maxx = Math.max(...xs), miny = Math.min(0, ...ys), maxy = Math.max(...ys);
  const { X, Y } = fit(maxx - minx || 1, maxy - miny || 1);
  const m = ([x, y]) => [X(x - minx), Y(y - miny)];
  let grid = '';
  for (let x = minx; x <= maxx; x++) grid += `<line x1="${X(x - minx)}" y1="${Y(0)}" x2="${X(x - minx)}" y2="${Y(maxy - miny)}" stroke="rgba(20,20,20,0.12)"/>`;
  for (let y = miny; y <= maxy; y++) grid += `<line x1="${X(0)}" y1="${Y(y - miny)}" x2="${X(maxx - minx)}" y2="${Y(y - miny)}" stroke="rgba(20,20,20,0.12)"/>`;
  const P = pts.map(m);
  return wrap(grid + poly(P, SHADE) + P.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="${INK}"/>` + text(p[0] + (i === 1 ? 8 : -8), p[1] - 10, `(${pts[i][0]},${pts[i][1]})`, i === 1 ? 'start' : 'end')).join(''));
}

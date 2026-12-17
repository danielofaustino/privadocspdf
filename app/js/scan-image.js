// The image work of the scanner: finds the sheet in a photo, straightens it and cleans
// it up. Plain arithmetic on a canvas, all on the device.
import { el } from './core.js';

// Corners go clockwise from the top left, from 0 to 1 of the photo.
export const WHOLE_PHOTO = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }];
const DETECT_SIDE = 320; // the sheet is searched in a small copy: faster, and text blurs away
const A4_RATIO = 210 / 297;

const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const areaOf = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.y - b.x * a.y; }, 0)) / 2;
/** True while the four corners form a usable shape: no crossing and no sharp dent. */
export const isConvex = (c) => c.every((p, i) => cross(p, c[(i + 1) % 4], c[(i + 2) % 4]) > 0.002);

/** `source` (image, bitmap or canvas) in a canvas of at most `maxSide` pixels. */
export function fitCanvas(source, maxSide) {
  const s = Math.min(1, maxSide / Math.max(source.width, source.height));
  const c = el('canvas', { width: Math.max(1, Math.round(source.width * s)), height: Math.max(1, Math.round(source.height * s)) });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  g.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

// ---------- 1. find the sheet ----------
/** Corners of the sheet in the photo, or null when there is no clear sheet. */
export function detectSheet(photo) {
  const c = fitCanvas(photo, DETECT_SIDE), w = c.width, h = c.height;
  const d = c.getContext('2d').getImageData(0, 0, w, h).data;
  // Paper is bright in every channel, so the darkest channel separates it from wood, skin
  // and coloured tables. The inverted light finds dark cards on a light table.
  const darkest = new Uint8Array(w * h), inverted = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < darkest.length; i++, j += 4) {
    darkest[i] = Math.min(d[j], d[j + 1], d[j + 2]);
    inverted[i] = 255 - (d[j] * 0.3 + d[j + 1] * 0.59 + d[j + 2] * 0.11);
  }
  let best = null;
  for (const plane of [darkest, inverted]) {
    const closed = closeGaps(plane, w, h, 3);
    const first = otsu(closed, 0);
    for (const limit of new Set([first, otsu(closed, first + 1)])) {
      const quad = largestQuad(closed, w, h, limit);
      if (quad && (!best || quad.score > best.score)) best = quad;
    }
  }
  if (!best) return null;
  // A hair inwards, so that no line of the table is left along the edge.
  const mid = best.corners.reduce((m, p) => ({ x: m.x + p.x / 4, y: m.y + p.y / 4 }), { x: 0, y: 0 });
  const inwards = (v, m) => v + Math.sign(m - v) * 1.2;
  return best.corners.map((p) => ({ x: clamp01(inwards(p.x, mid.x) / w), y: clamp01(inwards(p.y, mid.y) / h) }));
}
const clamp01 = (v) => Math.min(1, Math.max(0, v));

// Brightest, then darkest, of the neighbours: printed text disappears into the paper.
function closeGaps(src, w, h, r) {
  const pass = (a, pick, dx, dy) => {
    const out = new Uint8Array(a.length);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = a[y * w + x];
      for (let k = -r; k <= r; k++) { const X = x + k * dx, Y = y + k * dy; if (X >= 0 && Y >= 0 && X < w && Y < h) v = pick(v, a[Y * w + X]); }
      out[y * w + x] = v;
    }
    return out;
  };
  const max = (a, b) => (a > b ? a : b), min = (a, b) => (a < b ? a : b);
  return pass(pass(pass(pass(src, max, 1, 0), max, 0, 1), min, 1, 0), min, 0, 1);
}

// The brightness that best separates two groups, looking only at values from `from` up.
function otsu(a, from) {
  const hist = new Float64Array(256);
  for (const v of a) if (v >= from) hist[v]++;
  let total = 0, sum = 0;
  for (let i = 0; i < 256; i++) { total += hist[i]; sum += i * hist[i]; }
  let below = 0, sumBelow = 0, best = -1, limit = from;
  for (let i = from; i < 256; i++) {
    below += hist[i]; sumBelow += i * hist[i];
    const above = total - below;
    if (!below || !above) continue;
    const gap = sumBelow / below - (sum - sumBelow) / above, v = below * above * gap * gap;
    if (v > best) { best = v; limit = i; }
  }
  return limit;
}

// The largest connected area above `limit`, as four corners, with how much it looks like a sheet.
function largestQuad(a, w, h, limit) {
  const seen = new Uint8Array(a.length), stack = new Int32Array(a.length);
  let size = 0, rows = null;
  for (let s = 0; s < a.length; s++) {
    if (seen[s] || a[s] <= limit) continue;
    let top = 0, n = 0;
    const ends = new Map(); // row → [first x, last x]
    stack[top++] = s; seen[s] = 1;
    while (top) {
      const i = stack[--top], x = i % w, y = (i - x) / w, e = ends.get(y);
      n++;
      if (!e) ends.set(y, [x, x]); else { if (x < e[0]) e[0] = x; if (x > e[1]) e[1] = x; }
      const visit = (j) => { if (!seen[j] && a[j] > limit) { seen[j] = 1; stack[top++] = j; } };
      if (x) visit(i - 1); if (x < w - 1) visit(i + 1); if (y) visit(i - w); if (y < h - 1) visit(i + w);
    }
    if (n > size) { size = n; rows = ends; }
  }
  if (size < 0.08 * a.length) return null;
  const hull = convexHull([...rows].flatMap(([y, [x0, x1]]) => [{ x: x0, y }, { x: x1 + 1, y }, { x: x0, y: y + 1 }, { x: x1 + 1, y: y + 1 }]));
  const quad = enclosingQuad(hull);
  if (!quad) return null;
  const area = areaOf(quad), share = area / (w * h), hullArea = areaOf(hull);
  const solid = size / hullArea, fit = hullArea / area;
  const onEdge = ['x', 'y'].reduce((n, k) => n + [0, k === 'x' ? w : h].filter((side) => quad.filter((p) => Math.abs(p[k] - side) < 3).length > 1).length, 0);
  if (share > 0.97 || share < 0.1 || solid < 0.75 || fit < 0.85 || onEdge > 2) return null;
  if (!hasSharpSides(a, w, h, quad)) return null;
  return { corners: fromTopLeft(quad), score: share * solid * solid * fit * fit };
}

// The sheet ends abruptly; a shadow across the paper fades. Compares both sides of each edge.
function hasSharpSides(a, w, h, quad) {
  const mid = quad.reduce((m, p) => ({ x: m.x + p.x / 4, y: m.y + p.y / 4 }), { x: 0, y: 0 });
  return quad.every((p, i) => {
    const q = quad[(i + 1) % 4], len = distance(p, q);
    let n = { x: (q.y - p.y) / len, y: (p.x - q.x) / len };
    if ((mid.x - p.x) * n.x + (mid.y - p.y) * n.y < 0) n = { x: -n.x, y: -n.y };
    let steps = 0, count = 0;
    for (let k = 0.1; k < 0.91; k += 0.05) {
      const x = p.x + (q.x - p.x) * k, y = p.y + (q.y - p.y) * k;
      const at = (d) => { const X = Math.round(x + n.x * d), Y = Math.round(y + n.y * d); return X < 0 || Y < 0 || X >= w || Y >= h ? null : a[Y * w + X]; };
      const inside = at(4), outside = at(-4);
      if (inside === null || outside === null) continue; // the sheet goes past the photo here
      count++; if (inside - outside > 14) steps++;
    }
    return count < 5 || steps > 0.6 * count;
  });
}

function convexHull(points) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (list) => {
    const out = [];
    for (const p of list) { while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop(); out.push(p); }
    out.pop();
    return out;
  };
  return [...half(points), ...half(points.reverse())];
}

// Drops sides one by one, each time the one that adds the least area when its neighbours
// are extended to meet. Rounded or folded corners become the corner the sheet would have.
function enclosingQuad(hull) {
  const p = [...hull];
  while (p.length > 4) {
    let best = null;
    for (let i = 0, n = p.length; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n];
      const m = meet(a, b, d, c);
      if (!m) continue;
      const added = areaOf([b, m, c]);
      if (!best || added < best.added) best = { i, m, added };
    }
    if (!best) return null;
    const j = (best.i + 1) % p.length;
    p[best.i] = best.m; p.splice(j, 1);
  }
  return p.length === 4 ? p : null;
}
// Where the line a→b, going on past b, meets the line d→c, going on past c.
function meet(a, b, d, c) {
  const r = { x: b.x - a.x, y: b.y - a.y }, s = { x: c.x - d.x, y: c.y - d.y }, k = r.x * s.y - r.y * s.x;
  if (Math.abs(k) < 1e-9) return null;
  const t = ((d.x - a.x) * s.y - (d.y - a.y) * s.x) / k, u = ((d.x - a.x) * r.y - (d.y - a.y) * r.x) / k;
  return t >= 1 && u >= 1 ? { x: a.x + r.x * t, y: a.y + r.y * t } : null;
}
function fromTopLeft(quad) {
  const q = cross(quad[0], quad[1], quad[2]) > 0 ? quad : [...quad].reverse();
  const i = q.reduce((b, p, k) => (p.x + p.y < q[b].x + q[b].y ? k : b), 0);
  return [0, 1, 2, 3].map((k) => q[(i + k) % 4]);
}

// ---------- 2. straighten ----------
// Width ÷ height of the real sheet, undoing the perspective (Zhang & He, "Whiteboard
// scanning and image enhancement"). `c` in pixels from the centre of the photo.
function sheetRatio(c, longSide) {
  const plain = (distance(c[0], c[1]) + distance(c[3], c[2])) / (distance(c[0], c[3]) + distance(c[1], c[2]));
  const v = ({ x, y }) => [x, y, 1], x3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const [m1, m2, m4, m3] = c.map(v);
  const k2 = dot(x3(m1, m4), m3) / dot(x3(m2, m4), m3), k3 = dot(x3(m1, m4), m2) / dot(x3(m3, m4), m2);
  const n2 = m2.map((a, i) => k2 * a - m1[i]), n3 = m3.map((a, i) => k3 * a - m1[i]);
  let f2 = -(n2[0] * n3[0] + n2[1] * n3[1]) / (n2[2] * n3[2]);
  // Shot almost from above, the lens cannot be worked out: assume a common phone.
  if (!(f2 > (0.5 * longSide) ** 2 && f2 < (4 * longSide) ** 2)) f2 = (0.8 * longSide) ** 2;
  const len = (n) => (n[0] ** 2 + n[1] ** 2) / f2 + n[2] ** 2;
  let ratio = Math.sqrt(len(n2) / len(n3));
  if (!(ratio > plain / 1.6 && ratio < plain * 1.6)) ratio = plain;
  for (const r of [A4_RATIO, 1 / A4_RATIO]) if (Math.abs(ratio / r - 1) < 0.04) ratio = r;
  return ratio;
}

// The area inside `corners`, seen from the front, with the longest side at `maxSide` at most.
function straighten(photo, corners, quarterTurns, maxSide) {
  const W = photo.width, H = photo.height;
  const px = corners.map((p) => ({ x: p.x * W, y: p.y * H }));
  const ratio = sheetRatio(px.map((p) => ({ x: p.x - W / 2, y: p.y - H / 2 })), Math.max(W, H));
  let h = Math.max(distance(px[0], px[3]), distance(px[1], px[2])), w = h * ratio;
  const wide = Math.max(distance(px[0], px[1]), distance(px[3], px[2]));
  if (w < wide) { w = wide; h = w / ratio; }
  const s = Math.min(1, maxSide / Math.max(w, h));
  w = Math.max(1, Math.round(w * s)); h = Math.max(1, Math.round(h * s));
  if (quarterTurns % 2) [w, h] = [h, w];
  // Turning the sheet is reading it from another corner.
  const [a, b, c, d] = [0, 1, 2, 3].map((i) => px[(i + 4 - quarterTurns) % 4]);
  // Unit square → the four corners.
  const dx1 = b.x - c.x, dx2 = d.x - c.x, dx3 = a.x - b.x + c.x - d.x, dy1 = b.y - c.y, dy2 = d.y - c.y, dy3 = a.y - b.y + c.y - d.y;
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, k = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [b.x - a.x + g * b.x, d.x - a.x + k * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + k * d.y, a.y];
  const src = photo.getContext('2d').getImageData(0, 0, W, H).data, out = new ImageData(w, h), o = out.data;
  for (let y = 0, j = 0; y < h; y++) {
    const v = (y + 0.5) / h;
    for (let x = 0; x < w; x++, j += 4) {
      const u = (x + 0.5) / w, z = g * u + k * v + 1;
      const sx = Math.min(W - 1.001, Math.max(0, (m[0] * u + m[1] * v + m[2]) / z - 0.5)), sy = Math.min(H - 1.001, Math.max(0, (m[3] * u + m[4] * v + m[5]) / z - 0.5));
      const x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, i = (y0 * W + x0) * 4, r = i + W * 4;
      const w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
      o[j] = src[i] * w00 + src[i + 4] * w10 + src[r] * w01 + src[r + 4] * w11;
      o[j + 1] = src[i + 1] * w00 + src[i + 5] * w10 + src[r + 1] * w01 + src[r + 5] * w11;
      o[j + 2] = src[i + 2] * w00 + src[i + 6] * w10 + src[r + 2] * w01 + src[r + 6] * w11;
      o[j + 3] = 255;
    }
  }
  return out;
}

// ---------- 3. clean up ----------
// How bright the bare paper is at each point: a coarse grid with the bright end of each
// cell, smoothed. Dividing by it removes shadows and the yellow of indoor light.
function paperLight({ data, width: w, height: h }) {
  const cell = Math.max(6, Math.round(Math.max(w, h) / 48)), gw = Math.ceil(w / cell) + 1, gh = Math.ceil(h / cell) + 1;
  const step = Math.max(1, cell >> 3), grid = [0, 1, 2].map(() => new Float32Array(gw * gh));
  for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) {
    const hist = [0, 1, 2].map(() => new Uint32Array(256));
    let n = 0;
    for (let y = Math.max(0, (gy - 1) * cell); y < Math.min(h, (gy + 1) * cell); y += step) for (let x = Math.max(0, (gx - 1) * cell); x < Math.min(w, (gx + 1) * cell); x += step) {
      const i = (y * w + x) * 4; n++;
      hist[0][data[i]]++; hist[1][data[i + 1]]++; hist[2][data[i + 2]]++;
    }
    for (let c = 0; c < 3; c++) { let v = 255, left = n * 0.12; while (v > 0 && (left -= hist[c][v]) > 0) v--; grid[c][gy * gw + gx] = v; }
  }
  // A document that is dark by itself (a card, a cover) has no bare paper to compare with.
  const sorted = Float32Array.from(grid[1]).sort(), isDark = sorted[sorted.length >> 1] < 0.5 * sorted[sorted.length - 1];
  if (isDark) return grid.map((g) => { const most = Math.max(...g); return { at: () => most }; });
  return grid.map((g) => {
    // A dark photo or heading is not a shadow: the paper is never much darker than around it.
    const around = windowed(g, gw, gh, 3, Math.max), floor = Math.max(40, 0.45 * Math.max(...g));
    const filled = g.map((v, i) => Math.max(v, 0.7 * around[i], floor));
    const smooth = windowed(filled, gw, gh, 1, (a, b) => a + b, 9);
    return { at: (x, y) => { const X = Math.min(gw - 1.001, x / cell), Y = Math.min(gh - 1.001, y / cell), x0 = X | 0, y0 = Y | 0, fx = X - x0, fy = Y - y0, i = y0 * gw + x0; return (smooth[i] * (1 - fx) + smooth[i + 1] * fx) * (1 - fy) + (smooth[i + gw] * (1 - fx) + smooth[i + gw + 1] * fx) * fy; } };
  });
}
function windowed(a, w, h, r, join, divide = 1) {
  return a.map((_, i) => {
    const x = i % w, y = (i - x) / w;
    let v = null;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const n = a[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))];
      v = v === null ? n : join(v, n);
    }
    return v / divide;
  });
}

// `darkness` from -1 to 1: how dark the writing comes out.
function applyEffect(img, effect, darkness) {
  if (effect === 'original') return;
  const { data: d, width: w, height: h } = img, light = paperLight(img);
  const limit = 0.74 + 0.16 * darkness, curve = new Uint8ClampedArray(512), power = 2 ** (0.35 + darkness);
  for (let i = 0; i < 512; i++) curve[i] = 255 * Math.min(1, Math.max(0, (i / 255 - 0.08) / 0.86)) ** power;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const r = d[i] / light[0].at(x, y), g = d[i + 1] / light[1].at(x, y), b = d[i + 2] / light[2].at(x, y);
    if (effect === 'color') { d[i] = curve[Math.min(511, r * 255 | 0)]; d[i + 1] = curve[Math.min(511, g * 255 | 0)]; d[i + 2] = curve[Math.min(511, b * 255 | 0)]; continue; }
    const v = r * 0.3 + g * 0.59 + b * 0.11;
    d[i] = d[i + 1] = d[i + 2] = effect === 'bw' ? (v < limit ? 0 : 255) : curve[Math.min(511, v * 255 | 0)];
  }
}

/** The finished page. `look`: { corners, turns, effect, darkness }. */
export function renderPage(photo, { corners, turns, effect, darkness }, maxSide) {
  const img = straighten(photo, corners, turns, maxSide);
  applyEffect(img, effect, darkness);
  const c = el('canvas', { width: img.width, height: img.height });
  c.getContext('2d', { willReadFrequently: true }).putImageData(img, 0, 0);
  return c;
}

/** One bit per pixel (1 = white), the way a PDF stores a black and white page. */
export function toBits(canvas) {
  const { width: w, height: h } = canvas, d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
  const row = (w + 7) >> 3, out = new Uint8Array(row * h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i] > 127) out[y * row + (x >> 3)] |= 128 >> (x & 7);
  return out;
}

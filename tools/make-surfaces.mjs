// Makes the close-up ground pictures in assets/surfaces: wet cobbles, trodden mud, rough stone, grass and floorboards. All of it is worked out here, from noise.
//   npm install --no-save sharp && node tools/make-surfaces.mjs
// Each surface is two pictures that tile: its colour, and its shape (red and green lean the light, blue is height).
import { mkdir, stat } from 'node:fs/promises';
import sharp from 'sharp';

const mix = (a, b, t) => a + (b - a) * t, clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (x, y, seed) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const wrap = (v, n) => ((v % n) + n) % n;

/** Smooth noise from -1 to 1 that repeats every `cells`. `x` and `y` run from 0 to 1. */
function noise(x, y, cells, seed) {
  const px = x * cells, py = y * cells, x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
  const lean = (i, j) => { const a = hash(wrap(x0 + i, cells), wrap(y0 + j, cells), seed) * 6.2832; return Math.cos(a) * (fx - i) + Math.sin(a) * (fy - j); };
  const u = fx ** 3 * (fx * (fx * 6 - 15) + 10), v = fy ** 3 * (fy * (fy * 6 - 15) + 10);
  return 1.5 * mix(mix(lean(0, 0), lean(1, 0), u), mix(lean(0, 1), lean(1, 1), u), v);
}
function cloud(x, y, cells, seed, octaves = 5) {
  let sum = 0, weight = 0.5;
  for (let i = 0; i < octaves; i++, weight *= 0.5) sum += noise(x, y, cells * 2 ** i, seed + i) * weight;
  return sum;
}
/** Which stone a point is in, and how far it is from that stone's edge. */
function stones(x, y, n, jitter, seed) {
  const px = x * n, py = y * n, cx = Math.floor(px), cy = Math.floor(py), near = [];
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const gx = cx + i, gy = cy + j, a = wrap(gx, n), b = wrap(gy, n);
    const sx = gx + 0.5 + (b % 2 ? 0.25 : -0.25) + (hash(a, b, seed) - 0.5) * jitter, sy = gy + 0.5 + (hash(a, b, seed + 9) - 0.5) * jitter;
    near.push({ d: Math.hypot(px - sx, py - sy), sx, sy, id: b * n + a });
  }
  const best = near.reduce((p, q) => (q.d < p.d ? q : p));
  let crowd = 0; // Adding up the pull of every side, rather than taking the nearest, rounds the corners off.
  for (const other of near) {
    if (other === best) continue;
    const dx = other.sx - best.sx, dy = other.sy - best.sy, far = Math.hypot(dx, dy);
    crowd += Math.exp(-13 * (((best.sx + other.sx) / 2 - px) * (dx / far) + ((best.sy + other.sy) / 2 - py) * (dy / far)));
  }
  return { id: best.id, edge: -Math.log(crowd) / 13, dx: px - best.sx, dy: py - best.sy };
}
const blend = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/** Blades lying every way over a tile, drawn from the lowest to the highest: [height, shade, own number] for each point. */
function blades(size, count, seed) {
  const map = Array.from({ length: size * size }, () => [0, 0.5, 0]);
  for (let i = 0; i < count; i++) {
    const own = (k) => hash(i, k, seed), x = own(1) * size, y = own(2) * size, long = size * (0.035 + own(3) * 0.055), turn = own(4) * 6.2832, bend = (own(5) - 0.5) * 1.6, rise = i / count;
    for (let s = 0, a = turn, px = x, py = y; s < long; s++, a += bend / long, px += Math.cos(a), py += Math.sin(a)) {
      const along = s / long, wide = (size / 512) * 2.1 * (1 - along) + 0.5;
      for (let w = -Math.ceil(wide); w <= wide; w++) {
        const qx = wrap(Math.round(px - Math.sin(a) * w), size), qy = wrap(Math.round(py + Math.cos(a) * w), size);
        map[qy * size + qx] = [rise * 0.8 + along * 0.2 - Math.abs(w) * 0.03, 0.45 + rise * 0.4 + along * 0.25 - Math.abs(w) * 0.06, own(6)];
      }
    }
  }
  return map;
}
let lawn = null;

const SURFACES = {
  cobbles: { size: 1024, lean: 9, at(x, y) {
    const wx = x + cloud(x, y, 6, 40, 3) * 0.012, wy = y + cloud(x, y, 6, 50, 3) * 0.012;
    const { id, edge, dx, dy } = stones(wx, wy, 10, 0.5, 3), own = (k) => hash(id, k, 77);
    const grain = cloud(x, y, 24, 11, 5), pits = cloud(x, y, 60, 21, 3);
    const dome = Math.sqrt(1 - (1 - clamp((edge + 0.02) / 0.4)) ** 2.6);
    const height = dome * (0.72 + own(1) * 0.2 + dx * (own(2) - 0.5) * 0.28 + dy * (own(3) - 0.5) * 0.28) + grain * 0.09 * dome + pits * 0.035;
    const tone = blend(blend([126, 124, 122], [150, 128, 100], own(4)), [92, 100, 112], own(5) * 0.6).map((v) => v * (0.72 + own(6) * 0.45));
    const rock = tone.map((v) => v * (1 + grain * 0.75 + pits * 0.35) * (0.74 + 0.26 * smooth(0.05, 0.3, edge)));
    const moss = smooth(0, 0.25, cloud(x, y, 4, 61, 4) + 0.02), gap = blend([38, 31, 24], [58, 70, 30], moss).map((v) => v * (1 + pits));
    return { height, color: blend(gap, rock, smooth(0.015, 0.1, edge + grain * 0.05)) };
  } },
  mud: { size: 512, lean: 5, at(x, y) {
    const big = cloud(x, y, 4, 5, 6), fine = cloud(x, y, 28, 15, 4), { id, edge } = stones(x, y, 22, 0.9, 8);
    const pebble = hash(id, 1, 5) > 0.82 ? smooth(0.12, 0.3, edge - 0.1 * hash(id, 2, 5)) : 0;
    const straw = smooth(0.4, 0.62, noise(x + big * 0.03, y * 1, 9, 71) * 0.5 + Math.abs(noise(x, y, 64, 72)) * 0.6);
    const ground = blend([70, 53, 37], [112, 88, 60], clamp(0.5 + big * 0.9 + fine * 0.5));
    return { height: 0.45 + big * 0.55 + fine * 0.18 + pebble * 0.25, color: blend(blend(ground, [128, 118, 104], pebble * 0.8), [150, 122, 70], straw * 0.4) };
  } },
  rock: { size: 512, lean: 5, at(x, y) {
    const big = cloud(x, y, 5, 31, 6), fine = cloud(x, y, 36, 33, 4), crack = (1 - smooth(0, 0.03, Math.abs(cloud(x, y, 3, 35, 5)))) * smooth(0.05, 0.3, cloud(x, y, 4, 39, 3));
    const stain = smooth(-0.1, 0.35, cloud(x, y, 3, 37, 4));
    return { height: 0.55 + big * 0.5 + fine * 0.22 - crack * 0.3, color: blend([188, 184, 176], [142, 146, 122], stain * 0.7).map((v) => v * (0.92 + big * 0.55 + fine * 0.4) * (1 - crack * 0.45)) };
  } },
  grass: { size: 512, lean: 3.4, at(x, y) {
    lawn ??= blades(512, 9000, 91);
    const [height, shade, own] = lawn[Math.round(y * 512) * 512 + Math.round(x * 512)], big = cloud(x, y, 4, 93, 4);
    return { height: height * 0.75 + big * 0.2 + 0.1, color: blend([150, 150, 120], [176, 164, 112], own).map((v) => v * (shade + big * 0.35)) };
  } },
  // Boards that run from left to right, six to a tile, with their joints in different places.
  planks: { size: 512, lean: 4, at(x, y) {
    const row = Math.floor(y * 6), across = y * 6 - row, start = hash(row, 1, 6), along = wrap(x + start, 1), own = hash(row, along < 0.55 ? 2 : 3, 6);
    const end = Math.min(Math.abs(along - 0.55), along, 1 - along), side = Math.min(across, 1 - across) / 6;
    const ring = noise(x, y, 6, 101) * 0.5, grain = Math.sin((across * 7 + ring * 5 + own * 9 + noise(x, y, 14, 105) * 0.7) * 6.28), fine = cloud(x, y * 1, 40, 111, 3);
    const gap = Math.min(smooth(0.001, 0.007, side), smooth(0.001, 0.006, end)), nail = 1 - smooth(0.003, 0.006, Math.hypot(end - 0.016, Math.min(Math.abs(across - 0.22), Math.abs(across - 0.78)) / 6));
    const wear = 0.82 + own * 0.3 + grain * 0.07 + fine * 0.3 + cloud(x, y, 3, 121, 4) * 0.3;
    return { height: (0.55 + own * 0.12 + grain * 0.045 + fine * 0.16 + (0.5 - Math.abs(across - 0.5)) * 0.12) * gap - nail * 0.2, color: blend([22, 16, 12], [150, 124, 92].map((v) => v * wear * (1 - nail * 0.7)), gap) };
  } },
};

await mkdir('assets/surfaces', { recursive: true });
const wanted = process.argv.slice(2); // Name some to make only those.
for (const [name, { size, lean, at }] of Object.entries(SURFACES).filter(([one]) => !wanted.length || wanted.includes(one))) {
  const heights = new Float32Array(size * size), color = Buffer.alloc(size * size * 3), shape = Buffer.alloc(size * size * 3);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const p = at(x / size, y / size);
    heights[i] = p.height;
    p.color.forEach((v, k) => { color[i * 3 + k] = clamp(v, 0, 255); });
  }
  const step = 1024 / size, h = (x, y) => heights[wrap(y, size) * size + wrap(x, size)];
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const dx = ((h(x - 1, y) - h(x + 1, y)) * lean) / step, dy = ((h(x, y - 1) - h(x, y + 1)) * lean) / step, long = Math.hypot(dx, dy, 1);
    shape.set([127.5 + (dx / long) * 127, 127.5 + (dy / long) * 127, clamp(h(x, y)) * 255], i * 3);
  }
  const mean = [0, 1, 2].map((k) => { let sum = 0; for (let i = k; i < color.length; i += 3) sum += (color[i] / 255) ** 2.2; return +(sum / (size * size)).toFixed(3); });
  console.log(name, 'average colour, for floors.js:', mean);
  const raw = { raw: { width: size, height: size, channels: 3 } };
  await sharp(color, raw).webp({ quality: 74 }).toFile(`assets/surfaces/${name}-color.webp`);
  await sharp(shape, raw).webp({ quality: 80, smartSubsample: true }).toFile(`assets/surfaces/${name}-shape.webp`);
  for (const kind of ['color', 'shape']) console.log(name, kind, Math.round((await stat(`assets/surfaces/${name}-${kind}.webp`)).size / 1024), 'KB');
}

// Builds Coldharrow Farm in miniature and draws it twice: held by the Squire, and won back by the animals.
// With `land=windmill` or `land=masters` it builds the land of campaign 2 or 3 instead: see windmill.js and masters.js.
// draw.mjs opens this page and saves both pictures.
import {
  BoxGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight, DodecahedronGeometry, ExtrudeGeometry, FogExp2, Group,
  HemisphereLight, IcosahedronGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Scene, Shape,
  TorusGeometry, Vector3, WebGLRenderer,
} from '../../vendor/three.js';
import { Bloom, FILMIC, Pass, SRGB, makeTarget } from '../../src/render/passes.js';
import { seeded } from '../../src/battle/random.js';
import { loadModels } from '../../src/scene/models.js';
import { makeTextures } from '../../src/scene/textures.js';
import { Pile, place } from '../../src/scene/yard.js';
import * as MASTERS from './masters.js';
import * as WINDMILL from './windmill.js';

const WIDTH = 1080, HEIGHT = 2460;
const ask = new URLSearchParams(location.search), won = ask.has('won'), scale = Number(ask.get('scale') ?? 1), other = { windmill: WINDMILL, masters: MASTERS }[ask.get('land')];

/** Where each mission is, in the order they are played. `lamp` is the height of its warm light. */
const PLACES = other ? other.PLACES : {
  'long-barn': [-6, 30], 'falling-iron': [9, 18], 'tool-yard': [-8.5, 6], 'market-wagon': [9.5, -6],
  gatehouse: [-6, -18], 'threshing-floor': [8.5, -29], 'the-bell': [-7, -43], 'the-deed': [3, -61],
};
const PONDS = other ? other.PONDS : [[14, 30, 3.2], [-15, -9, 2.4], [15.5, -53, 2.6]];
const random = seeded(77), between = (a, b) => a + random() * (b - a), pick = (list) => list[Math.floor(random() * list.length)];

const textures = makeTextures();
const SURFACES = {
  stone: { texture: 'stone', roughness: 0.9, bump: 2 }, mud: { texture: 'mud', roughness: 0.85, bump: 3 }, wood: { texture: 'wood', roughness: 0.85, bump: 1.6 },
  hay: { texture: 'hay', roughness: 0.95, bump: 3 }, iron: { texture: 'iron', roughness: 0.6, metalness: 0.3, bump: 0.8 }, water: { roughness: 0.15, metalness: 0.2 }, leaf: { texture: 'mud', roughness: 1, bump: 4 },
};
const cache = {};
const stuff = (kind) => cache[kind] ??= (() => {
  if (kind === 'window') return new MeshStandardMaterial({ color: '#05060a', emissive: won ? '#ffa23c' : '#26304e', emissiveIntensity: won ? 4.6 : 0.5 });
  if (kind === 'glow') return new MeshStandardMaterial({ color: '#05060a', emissive: won ? '#ffb04a' : '#b9c8ff', emissiveIntensity: won ? 5 : 2.2 });
  if (kind === 'ember') return new MeshStandardMaterial({ color: '#05060a', emissive: other?.SNOW && !won ? '#cfdcff' : '#ffb04a', emissiveIntensity: won ? 6 : 1.2 });
  if (kind === 'amber') return new MeshStandardMaterial({ color: '#05060a', emissive: '#ffb04a', emissiveIntensity: won ? 6 : 3.4 }); // Never went cold.
  if (kind === 'far') return new MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false });
  const look = SURFACES[kind], map = textures[look.texture] ?? null;
  return new MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: look.bump ?? 0, roughness: look.roughness, metalness: look.metalness ?? 0, flatShading: kind === 'stone' || kind === 'leaf' });
})();
const kit = {
  surface(kind, geometry) {
    const mesh = new Mesh(geometry, stuff(kind)), lit = ['window', 'glow', 'ember', 'amber', 'far'].includes(kind);
    mesh.castShadow = !lit; mesh.receiveShadow = !lit;
    return mesh;
  },
};

/* ---------- The lie of the land ---------- */

const bump = (x, z, cx, cz, r) => Math.max(0, 1 - Math.hypot(x - cx, z - cz) / r) ** 2 * (3 - 2 * Math.max(0, 1 - Math.hypot(x - cx, z - cz) / r));
/** The road from the long barn to the farmhouse, as points about half a unit apart. */
const ROAD = (() => {
  const stops = Object.values(PLACES).map(([x, z]) => [x, z + 3.4]), out = [];
  const at = (i) => stops[Math.max(0, Math.min(stops.length - 1, i))];
  for (let i = 0; i < stops.length - 1; i++) for (let t = 0; t < 1; t += 1 / 36) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  return [...out, stops.at(-1)];
})();
const toRoad = (x, z) => Math.min(...ROAD.map(([a, b]) => Math.hypot(a - x, b - z)));
const [LANE_X, LANE_Z] = PLACES['market-wagon'] ?? [0, 0];
function heightAt(x, z) {
  let y = Math.sin(x * 0.23 + 1) * 0.35 + Math.sin(z * 0.19) * 0.4 + Math.sin(x * 0.61 + z * 0.4) * 0.16;
  if (z < -68) y -= (z + 68) ** 2 * 0.09;                              // The land drops out of sight at the far end.
  if (other) return y + other.height(x, z, bump);
  y += bump(x, z, 3, -66, 17) * 5.5;                                   // The farmhouse looks down on everyone.
  y += bump(x, z, 10, 13, 9) * 1.4;
  const lane = Math.abs(x - LANE_X), along = Math.max(0, 1 - Math.abs(z - LANE_Z) / 8);
  y += Math.min(1, along * 2) * (lane < 1.7 ? -0.9 : Math.max(0, 1 - (lane - 1.7) / 4) * 2.1); // Banks on both sides of the sunken lane.
  return y;
}

/* ---------- Pieces ---------- */

const pile = new Pile();
/** Adds pieces round a spot on the ground, turned by `spin`. */
function near(cx, cz, spin = 0) {
  const y0 = heightAt(cx, cz), c = Math.cos(spin), s = Math.sin(spin);
  return (surface, geometry, color, [x, y, z], [tx, ty, tz] = [0, 0, 0], size = 1) => {
    // Tilted pieces are only ever tilted before the spin, so spin the shape itself.
    const g = geometry.clone().rotateX(tx).rotateZ(tz).rotateY(ty + spin);
    pile.add(surface, g, color, { at: [cx + x * c + z * s, y0 + y, cz - x * s + z * c], scale: size });
  };
}
const box = (...size) => new BoxGeometry(...size);
function lancet(w, h) {
  const shape = new Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(-w / 2, h * 0.62); shape.quadraticCurveTo(-w / 2, h * 0.86, 0, h); shape.quadraticCurveTo(w / 2, h * 0.86, w / 2, h * 0.62); shape.lineTo(w / 2, 0);
  return new ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false });
}
function gable(w, h, depth) {
  const shape = new Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(0, h); shape.lineTo(w / 2, 0);
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
}

const SLATE = ['#3b3f4d', '#444857', '#343846', '#4b4a55'], STONE = ['#8d8678', '#7c776d', '#9a9180'], PLANK = ['#5d4631', '#6b5138', '#4e3b2a'];

/** A long building with a steep roof, its ridge running front to back. The front faces +z. */
function hall(put, { w, h, d, rise, walls = 'wood', bays = 4, spire = 0, door = true, round = false, tones = PLANK }) {
  if (walls === 'wood') {
    for (const side of [-1, 1]) for (let i = 0, n = Math.round(d / 0.55); i < n; i++) put('wood', box(0.2, h, d / n - 0.04), pick(tones), [side * w / 2, h / 2, -d / 2 + (i + 0.5) * (d / n)]);
    for (const end of [-1, 1]) for (let i = 0, n = Math.round(w / 0.5); i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n), tall = h + rise * (1 - Math.abs(x) / (w / 2)) * 0.96;
      put('wood', box(w / n - 0.04, tall, 0.2), pick(tones), [x, tall / 2, end * d / 2]);
    }
  } else {
    put('stone', box(w, h, d), tones[0], [0, h / 2, 0]);
    put('stone', gable(w, rise, d), tones[1], [0, h, 0]);
    for (let y = 0.4; y < h; y += 0.55) for (let x = -w / 2 + 0.4; x < w / 2; x += between(0.6, 1)) put('stone', box(between(0.4, 0.8), 0.42, 0.12), pick(tones), [x, y, d / 2 + 0.03]);
  }
  put('stone', box(w + 0.5, 0.5, d + 0.5), '#6c675e', [0, 0.2, 0]);
  // Slates, in overlapping rows down each side.
  const slope = Math.hypot(w / 2 + 0.45, rise * (1 + 0.9 / w)), tilt = Math.atan2(rise, w / 2), rows = Math.round(slope / 0.55);
  for (const side of [-1, 1]) for (let r = 0; r < rows; r++) for (let i = 0, n = Math.round(d / 0.9); i < n; i++) {
    const t = (r + 0.5) / rows;
    put('stone', box(slope / rows + 0.14, 0.09, (d + 0.7) / n - 0.03), pick(SLATE), [side * t * slope * Math.cos(tilt), h + rise + 0.12 - t * slope * Math.sin(tilt) + between(0, 0.05), -d / 2 - 0.35 + (i + 0.5) * ((d + 0.7) / n)], [0, 0, -side * (tilt - 0.06)]);
  }
  put('iron', box(0.16, 0.2, d + 0.9), '#2b2d33', [0, h + rise + 0.18, 0]);
  for (let i = 0; i <= Math.round(d); i++) put('iron', new ConeGeometry(0.06, 0.55, 4), '#2b2d33', [0, h + rise + 0.5, -d / 2 + i * (d / Math.round(d))]);
  // Buttresses and tall windows down the sides.
  for (const side of [-1, 1]) for (let i = 0; i <= bays; i++) {
    const z = -d / 2 + i * (d / bays);
    put('stone', box(0.75, h * 0.92, 0.5), pick(STONE), [side * (w / 2 + 0.3), h * 0.46, z]);
    put('stone', new ConeGeometry(0.42, 0.9, 4), '#5d5a55', [side * (w / 2 + 0.35), h * 0.92 + 0.42, z], [0, Math.PI / 4, 0]);
    if (i < bays) put('window', lancet(0.6, h * 0.62), '#fff', [side * (w / 2 + (side > 0 ? 0.12 : 0.2)), h * 0.2, z + d / bays / 2], [0, Math.PI / 2, 0]);
  }
  const front = d / 2 + 0.13;
  if (door) {
    put('iron', lancet(w * 0.36, h * 0.86), '#1b1c22', [0, 0.35, front]);
    put('window', lancet(w * 0.2, h * 0.6), '#fff', [0, 0.35, front + 0.05]);
  }
  for (const side of [-1, 1]) put('window', lancet(w * 0.1, h * 0.55), '#fff', [side * w * 0.34, h * 0.3, front]);
  if (round) {
    put('window', new CylinderGeometry(w * 0.12, w * 0.12, 0.1, 16).rotateX(Math.PI / 2), '#fff', [0, h + rise * 0.36, front]);
    put('iron', new TorusGeometry(w * 0.13, 0.09, 6, 18), '#2b2d33', [0, h + rise * 0.36, front + 0.06]);
    for (let k = 0; k < 4; k++) put('iron', box(w * 0.25, 0.05, 0.05), '#2b2d33', [0, h + rise * 0.36, front + 0.08], [0, 0, (k * Math.PI) / 4]);
  }
  if (spire) {
    put('stone', box(1.3, 1.9, 1.3), '#7c776d', [0, h + rise + 0.7, d / 2 - 1.3]);
    for (const a of [0, Math.PI / 2]) put('window', lancet(0.45, 1.1), '#fff', [a ? 0.64 : 0, h + rise + 0.55, d / 2 - 1.3 + (a ? 0 : 0.64)], [0, a, 0]);
    put('stone', new ConeGeometry(1.1, spire, 4), SLATE[0], [0, h + rise + 1.6 + spire / 2, d / 2 - 1.3], [0, Math.PI / 4, 0]);
    put('iron', new CylinderGeometry(0.04, 0.04, 1.3, 5), '#2b2d33', [0, h + rise + 2 + spire, d / 2 - 1.3]);
    put('iron', box(0.6, 0.07, 0.07), '#2b2d33', [0, h + rise + 2.2 + spire, d / 2 - 1.3]);
  }
}

function lamp(x, z, tall = 2) {
  const put = near(x, z);
  put('iron', new CylinderGeometry(0.06, 0.1, tall, 5), '#2b2d33', [0, tall / 2, 0]);
  put('glow', new CylinderGeometry(0.16, 0.12, 0.36, 6), '#fff', [0, tall + 0.16, 0]);
  put('iron', new ConeGeometry(0.28, 0.32, 6), '#2b2d33', [0, tall + 0.5, 0]);
}
function wall(points, tall = 1) {
  for (let i = 0; i < points.length - 1; i++) {
    const [[x0, z0], [x1, z1]] = [points[i], points[i + 1]], length = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0);
    for (let t = 0.3; t < length; t += 0.62) {
      const x = x0 + ((x1 - x0) * t) / length, z = z0 + ((z1 - z0) * t) / length;
      if (toRoad(x, z) < 1.2) continue;
      const put = near(x, z, turn), h = tall * between(0.85, 1.1);
      put('stone', box(0.6, h, 0.42), pick(STONE), [0, h / 2 - 0.05, 0]);
      if (random() < 0.35) put('stone', box(0.5, 0.2, 0.5), '#6c675e', [0, h, 0]);
    }
  }
}
function tree(x, z, size) {
  const put = near(x, z);
  put('wood', new CylinderGeometry(0.09 * size, 0.2 * size, 1.6 * size, 5), '#2e2620', [0, 0.8 * size, 0], [between(-0.1, 0.1), 0, between(-0.1, 0.1)]);
  for (let i = 0; i < 9; i++) {
    const a = between(0, 6.3), lean = between(0.35, 1), long = between(0.8, 1.6) * size, y = between(1, 1.7) * size;
    put('wood', new CylinderGeometry(0.015 * size, 0.065 * size, long, 4).translate(0, long / 2, 0).rotateZ(lean), '#332a22', [0, y, 0], [0, a, 0]);
  }
}
function fir(x, z, size) {
  const put = near(x, z);
  for (let i = 0; i < 4; i++) put('leaf', new ConeGeometry((0.95 - i * 0.2) * size, 1.3 * size, 7), pick(['#28342f', '#222d2b', '#2e3a32']), [0, (0.9 + i * 0.72) * size, 0], [0, between(0, 3), 0]);
}
function hedge(x0, z0, x1, z1, tall = 0.9) {
  const length = Math.hypot(x1 - x0, z1 - z0);
  for (let t = 0; t < length; t += 0.5) {
    const x = x0 + ((x1 - x0) * t) / length + between(-0.12, 0.12), z = z0 + ((z1 - z0) * t) / length + between(-0.12, 0.12);
    if (toRoad(x, z) < 1.1) continue;
    near(x, z)('leaf', new DodecahedronGeometry(0.5, 0), pick(['#34402f', '#2b372c', '#3f4630']), [0, tall * 0.4, 0], [random() * 3, random() * 3, 0], [1, tall, 1]);
  }
}
function banner(put, x, y, z) {
  put('wood', new CylinderGeometry(0.05, 0.05, 3, 5), '#4e3b2a', [x, y + 1.5, z]);
  put('hay', box(0.9, 1.5, 0.05), won ? '#8d2a1c' : '#4b5468', [x + 0.5, y + 2.2, z], [0, 0, -0.04]);
  put(won ? 'glow' : 'iron', new ConeGeometry(0.16, 0.7, 4), '#aab', [x + 0.5, y + 2.2, z + 0.06]);
}

/* ---------- The farm ---------- */

const lights = [];
const warm = (x, y, z, power, reach) => lights.push([x, heightAt(x, z) + y, z, power, reach]);

function buildFarm() {
  // 1. The long barn, home.
  let [x, z] = PLACES['long-barn'];
  let put = near(x, z - 2.5, 0.42);
  hall(put, { w: 6, h: 3.4, d: 11, rise: 4.2, bays: 5, spire: 3.4, round: true });
  banner(put, 3.6, 0, 6.6); banner(put, -4.6, 0, 6.6);
  warm(x + 2, 2.6, z + 4, 60, 15); warm(x + 5, 2.4, z - 3, 40, 12);
  for (const [a, b] of [[-14, 27], [-15, 33], [-13, 36]]) fir(a, b, between(1.2, 1.7));

  // 2. The top field: furrows, and iron that fell out of the sky.
  [x, z] = PLACES['falling-iron'];
  for (let i = -6; i <= 6; i++) for (let t = -6; t <= 6; t += 0.8) {
    const fx = x + 1.5 + i * 0.95 + t * 0.12, fz = z - 3 + t;
    if (toRoad(fx, fz) > 1.2) near(fx, fz, -0.12)('mud', new CylinderGeometry(0.34, 0.34, 0.86, 5).rotateX(Math.PI / 2), pick(['#6d5236', '#5f4730', '#775a3b']), [0, 0, 0]);
  }
  for (const [a, b, size] of [[-3, -5, 1.2], [3.4, -2.6, 1.7], [0.3, -0.2, 0.9]]) {
    put = near(x + a, z + b);
    for (let i = 0; i < 12; i++) { const k = (i / 12) * 6.283; put('mud', new IcosahedronGeometry(0.38 * size, 0), '#2d241d', [Math.cos(k) * size, 0.1, Math.sin(k) * size]); }
    put('iron', new CylinderGeometry(0.3 * size, 0.55 * size, 1.5 * size, 6), '#4a4d56', [0, 0.6 * size, 0], [0.5, 0, 0.35]);
    put('iron', new TorusGeometry(0.62 * size, 0.13 * size, 6, 12), '#7d6334', [0.1, 0.7 * size, 0.1], [1.1, 0.3, 0]);
    put('ember', new IcosahedronGeometry(0.3 * size, 0), '#fff', [0.22 * size, 1.25 * size, 0.42 * size]);
    warm(x + a, 1.6, z + b + 0.6, 26 * size, 7);
  }
  hedge(x - 6, z - 9, x + 11, z - 10); hedge(x + 9.5, z - 9, x + 9, z + 8);

  // 3. The walled tool yard. The shed itself is the battle's own model, added later.
  [x, z] = PLACES['tool-yard'];
  wall([[x - 5, z + 2.5], [x - 5.4, z - 7], [x + 5, z - 7], [x + 5.6, z + 2.2], [x + 1.8, z + 2.6]], 1.8); wall([[x - 1.6, z + 2.6], [x - 5, z + 2.5]], 1.8);
  for (const [a, b] of [[-5, 2.5], [-5.4, -7], [5, -7], [5.6, 2.2], [1.8, 2.6], [-1.6, 2.6]]) {
    put = near(x + a, z + b);
    put('stone', box(0.9, 2.7, 0.9), STONE[1], [0, 1.3, 0]); put('stone', new ConeGeometry(0.75, 1.1, 4), SLATE[1], [0, 3.1, 0], [0, Math.PI / 4, 0]);
  }
  for (const [a, b, h] of [[3.4, -1, 0], [3.5, 0.2, 0], [3.4, -0.4, 0.8], [-3.6, 0.4, 0]]) near(x + a, z + b, between(-0.2, 0.2))('hay', box(1.4, 0.75, 0.9), '#c39a4c', [0, h + 0.4, 0]);
  warm(x, 3, z - 0.5, 60, 12);

  // 4. The sunken lane, with a wagon in it.
  put = near(LANE_X - 0.1, LANE_Z - 1.6, 0.1);
  put('wood', box(1.7, 1.1, 3), '#6b5138', [0, 1.25, 0]);
  put('hay', new CylinderGeometry(0.95, 0.95, 2.9, 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), '#a89c84', [0, 1.8, 0]);
  for (const side of [-1, 1]) for (const end of [-1, 1]) put('wood', new TorusGeometry(0.6, 0.1, 5, 14).rotateY(Math.PI / 2), '#3d2d1d', [side * 1, 0.62, end * 1]);
  put('glow', box(0.24, 0.34, 0.24), '#fff', [0.7, 1.9, 1.7]);
  warm(LANE_X, 2.6, LANE_Z + 0.8, 45, 10);
  hedge(LANE_X - 3, LANE_Z - 7, LANE_X - 3.2, LANE_Z + 4.5, 1.2); hedge(LANE_X + 3.2, LANE_Z - 7, LANE_X + 3, LANE_Z + 6, 1.2);
  for (const [a, b] of [[-4.6, -5], [4.8, -3], [-4.8, 1.5], [5.6, 3]]) tree(LANE_X + a, LANE_Z + b, between(1.4, 2));

  // 5. The gatehouse, in the wall that runs right across the farm.
  [x, z] = PLACES.gatehouse;
  wall([[-22, z - 2.4], [x - 3.4, z - 1.8]], 2.4); wall([[x + 3.4, z - 1.8], [5, z - 2.6], [14, z - 3.4], [23, z - 3]], 2.4);
  put = near(x, z - 1.8, 0.05);
  for (const side of [-1, 1]) {
    put('stone', box(2.5, 6, 2.8), STONE[0], [side * 2.3, 3, 0]);
    for (let i = 0; i < 34; i++) put('stone', box(between(0.5, 0.9), 0.4, 0.14), pick(STONE), [side * 2.3 + between(-0.85, 0.85), between(0.3, 5.7), 1.42]);
    for (const a of [-0.9, 0, 0.9]) for (const b of [-1.1, 1.1]) put('stone', box(0.5, 0.7, 0.5), STONE[1], [side * 2.3 + a, 6.3, b]);
    put('stone', new ConeGeometry(1.5, 3.6, 4), SLATE[0], [side * 2.3, 7.9, 0], [0, Math.PI / 4, 0]);
    put('window', lancet(0.55, 1.6), '#fff', [side * 2.3, 3.3, 1.46]);
    put('iron', new CylinderGeometry(0.04, 0.04, 1.2, 5), '#2b2d33', [side * 2.3, 10, 0]);
  }
  put('stone', box(2.4, 1.6, 2.2), STONE[1], [0, 4.7, 0]); put('window', lancet(0.6, 1), '#fff', [0, 4.2, 1.12]);
  for (let i = -3; i <= 3; i++) put('iron', box(0.1, 1.7, 0.1), '#2b2d33', [i * 0.32, 3.3, 0.7]);
  banner(put, 3.8, 0, 2); warm(x, 3, z + 1.6, 60, 13);

  // 6. The threshing barn, tall as a church.
  [x, z] = PLACES['threshing-floor'];
  put = near(x + 0.4, z - 3.2, -0.42);
  hall(put, { w: 6.6, h: 4.6, d: 8.6, rise: 5.2, walls: 'stone', bays: 4, tones: STONE, round: true });
  for (const side of [-1, 1]) { put('stone', box(1.4, 8, 1.4), STONE[1], [side * 3.5, 4, 4.3]); put('stone', new ConeGeometry(1.15, 4, 4), SLATE[0], [side * 3.5, 9.9, 4.3], [0, Math.PI / 4, 0]); put('window', lancet(0.4, 1.6), '#fff', [side * 3.5, 5.4, 5.02]); }
  warm(x - 1, 3, z + 3, 70, 14);

  // 7. The long pasture: frost, broken walls, and hay under the moon.
  [x, z] = PLACES['the-bell'];
  wall([[x - 7, z - 4], [x - 4.5, z - 4.6]], 1.3); wall([[x + 3, z - 6], [x + 6, z - 5]], 1.3); wall([[x - 5, z + 1.6], [x - 2.6, z + 1.2]], 1); wall([[x + 5.6, z - 1], [x + 7, z - 3]], 1.2);
  for (const [a, b] of [[-3, -7], [2.6, -2.4], [-5.5, -1], [5.5, -8]]) {
    put = near(x + a, z + b);
    put('hay', new CylinderGeometry(0.55, 0.95, 1.4, 9), '#a88a4c', [0, 0.7, 0]); put('hay', new ConeGeometry(0.85, 0.9, 9), '#97783d', [0, 1.8, 0]);
  }
  // A bell on a frame. Nobody has rung it in years.
  put = near(x, z - 2.6, 0.1);
  for (const side of [-1, 1]) for (const lean of [-1, 1]) put('wood', box(0.24, 4.4, 0.24), '#5d4631', [side * 1.3, 2.1, lean * 0.6], [lean * -0.26, 0, 0]);
  put('wood', box(3.4, 0.3, 0.3), '#6b5138', [0, 4.2, 0]);
  put('iron', new CylinderGeometry(0.35, 0.95, 1.5, 12), '#a27a35', [0, 3.1, 0]); put('iron', new IcosahedronGeometry(0.36, 1), '#a27a35', [0, 3.9, 0]); put('ember', new IcosahedronGeometry(0.2, 1), '#fff', [0, 2.25, 0]);
  warm(x, 2.6, z - 0.6, 60, 14);

  // 8. The farmhouse on its hill.
  [x, z] = PLACES['the-deed'];
  put = near(x, z - 4.4, 0);
  hall(put, { w: 7, h: 5.4, d: 6, rise: 5, walls: 'stone', bays: 3, tones: ['#a39b8c', '#8d8678', '#b0a797'], round: true });
  for (const side of [-1, 1]) {
    const wing = near(x + side * 5.6, z - 4.8, 0);
    hall(wing, { w: 4.2, h: 4, d: 5, rise: 3.6, walls: 'stone', bays: 2, tones: ['#978f81', '#8d8678', '#a39b8c'], door: false });
    put('stone', box(1, 6.4, 1), '#7c776d', [side * 2.9, 9, -1.4]); for (const o of [-0.25, 0.25]) put('stone', new CylinderGeometry(0.17, 0.2, 0.8, 6), '#5d4a40', [side * 2.9 + o, 12.5, -1.4]);
    hedge(x + side * 2, z + 1, x + side * 7.5, z + 1.2, 0.9); hedge(x + side * 7.5, z + 1.2, x + side * 8, z - 4, 0.9);
    lamp(x + side * 1.6, z + 1.8, 1.8);
  }
  put('stone', box(4.4, 0.5, 1.8), '#9a9180', [0, 0.3, 3.9]); for (const a of [-1.8, -0.7, 0.7, 1.8]) put('stone', new CylinderGeometry(0.14, 0.17, 2.6, 7), '#cfc6b4', [a, 1.7, 4.6]);
  put('stone', box(4.6, 0.3, 1.9), SLATE[1], [0, 3.1, 4]);
  warm(x, 3, z + 3, 80, 16); warm(x - 6, 3, z + 1, 30, 9); warm(x + 6, 3, z + 1, 30, 9);

}

const HEDGES = other ? other.HEDGES : [[-21, 21, -9, 18.5], [-3, 13, 3, 11.4], [-20, -6, -5, -6.8], [-1, -10, 3, -9], [-20, -33, -8, -31.5], [-2, -34, 3, -35.5], [-19, -53, -8, -54], [9, -46, 20, -44.5]];

function build() {
  // The mill grows between pictures, so it goes last. Everything before it must fall the same way every time.
  if (other) other.build({ near, warm, lamp, wall, tree, fir, hall, box, pick, between, won, stage: Number(ask.get('stage') ?? 3) }); else buildFarm();
  // The road, its lamps, and everything that grows beside it.
  ROAD.forEach(([a, b], i) => {
    for (let k = 0; k < 3; k++) near(a + between(-0.8, 0.8), b + between(-0.5, 0.5))('stone', new CylinderGeometry(between(0.22, 0.42), 0.45, 0.14, 6), pick(['#a3977f', '#8f8470', '#b1a48a']), [0, 0.05, 0], [0, random() * 3, 0]);
    if (i % 12 === 6 && i < ROAD.length - 8) { const [c, d] = ROAD[i + 1], n = Math.hypot(c - a, d - b), side = i % 24 === 6 ? 1.5 : -1.5; lamp(a + ((d - b) / n) * side, b - ((c - a) / n) * side, 1.5); }
  });
  for (const line of HEDGES) hedge(...line);
  for (let i = 0, made = 0; i < 1600 && made < 120; i++) {
    const a = between(-21, 21), b = between(-72, 42);
    if (toRoad(a, b) < 2.6 || Object.values(PLACES).some(([p, q]) => Math.abs(a - p) < 8.4 && b - q < 9 && b - q > -11)) continue;
    if (PONDS.some(([p, q, r]) => Math.hypot(a - p, b - q) < r * 1.25 + 0.8)) continue;
    made++;
    if (random() < 0.55) fir(a, b, between(0.7, 1.5)); else if (random() < 0.7) tree(a, b, between(0.9, 1.7)); else near(a, b)('stone', new DodecahedronGeometry(between(0.3, 0.8), 0), pick(STONE), [0, 0.15, 0], [random() * 3, 0, 0]);
  }
  // Ponds catch the moon.
  for (const [a, b, r] of PONDS) near(a, b)('water', new CylinderGeometry(r, r, 0.1, 24), other?.SNOW ? '#8ea6c6' : '#1a1c1e', [0, 0.32, 0], [0, 0, 0], [1.25, 1, 0.8]);
}

function ground() {
  const g = new PlaneGeometry(76, 150, 190, 375).rotateX(-Math.PI / 2).translate(0, 0, -16).toNonIndexed();
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  pile.add('mud', g, '#fff');
  // Paint the fields: each corner takes the colour of the land it lies on.
  const painted = pile.parts.mud.at(-1), color = painted.attributes.color, q = painted.attributes.position, c = new Color();
  painted.computeVertexNormals();
  const FIELDS = ['#5a5a3c', '#4c5638', '#66593a', '#53492f', '#5f6042'], FROST = new Color('#8d9bb0'), PATH = new Color('#75654d');
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i), z = q.getZ(i), row = Math.floor((z + Math.sin(x * 0.2) * 1.6 + 100) / 12), column = x + Math.sin(z * 0.3) > (row % 2 ? 1 : -2) ? 1 : 0;
    c.set(FIELDS[(row * 2 + column) % 5]);
    const road = toRoadQuick(x, z);
    if (road < 1.9) c.lerp(PATH, Math.min(1, (1.9 - road) * 1.2));
    if (other?.SNOW) { c.lerp(FROST, road < 1.9 ? 0.25 : other.SNOW * (0.8 + 0.2 * Math.sin(x * 0.7 + z * 0.5))).toArray(color.array, i * 3); continue; }
    const [bx, bz] = PLACES['the-bell'] ?? PLACES['black-smoke'];
    c.lerp(FROST, 0.62 * Math.max(0, 1 - Math.hypot((x - bx) / 13, (z - bz + 2) / 9)) ** 0.6 * (0.8 + 0.2 * Math.sin(x * 3 + z * 2)));
    c.toArray(color.array, i * 3);
  }
}
/** The same as toRoad, but only looks at the stretch of road beside this spot, since the land has many corners. */
function toRoadQuick(x, z) {
  let best = 9;
  for (const [a, b] of ROAD) if (Math.abs(b - z) < 2 && Math.abs(a - x) < 2) best = Math.min(best, Math.hypot(a - x, b - z));
  return best;
}

/* ---------- Light, sky and camera ---------- */

async function draw() {
  const renderer = new WebGLRenderer({ canvas: document.querySelector('#view'), preserveDrawingBuffer: true });
  const w = Math.round(WIDTH * scale), h = Math.round(HEIGHT * scale);
  renderer.setSize(w, h);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.background = new Color('#0b0a14');

  const PITCH = 0.7, target = new Vector3(0, 0, -18), distance = 280;
  const camera = new PerspectiveCamera(18.9, WIDTH / HEIGHT, 100, 500);
  camera.position.copy(target).add(new Vector3(0, Math.sin(PITCH), Math.cos(PITCH)).multiplyScalar(distance));
  camera.lookAt(target); camera.updateMatrixWorld();

  ground(); build(); pile.build(kit, scene);
  const { getModel } = await loadModels(() => {});
  const dress = (base) => { const m = base.clone(); m.emissiveIntensity = won ? 5 : 0.6; if (!won) m.emissive?.set('#6d7fb8'); return m; };
  if (!other) {
    const [tx, tz] = PLACES['tool-yard'], shed = place(getModel('shed', dress), 7.6, tx, tz - 3.6, 0.1);
    shed.position.y = heightAt(tx, tz - 3.6); scene.add(shed);
    // Old Major's skull hangs outside the long barn.
    const [lx, lz] = PLACES['long-barn'], skull = place(getModel('skull', (b) => { const m = b.clone(); m.emissiveIntensity = won ? 5 : 2.4; return m; }), 2.5, lx + 5.4, lz + 1.6, 0.3);
    skull.position.y = heightAt(lx + 5.4, lz + 1.6) + 0.1; scene.add(skull);
  }

  // The sky stands up behind the land, square to the camera.
  const sky = new Group(); sky.quaternion.copy(camera.quaternion);
  sky.position.copy(camera.position).add(new Vector3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(420));
  const tall = 2 * 420 * Math.tan((9.45 * Math.PI) / 180), wide = (tall * WIDTH) / HEIGHT;
  const back = new PlaneGeometry(wide * 1.1, tall * 1.1, 1, 60), tint = [], at = back.attributes.position;
  for (let i = 0; i < at.count; i++) { const t = (at.getY(i) / tall + 0.5 - 0.8) / 0.2; tint.push(...new Color('#8a4a22').lerp(new Color('#2b2740'), Math.min(1, Math.max(0, t) * 1.6)).lerp(new Color('#0d1020'), Math.max(0, t * 1.4 - 0.5)).toArray()); }
  back.setAttribute('color', new back.attributes.position.constructor(new Float32Array(tint), 3));
  const plain = (extra) => new MeshBasicMaterial({ fog: false, depthWrite: false, ...extra });
  const skyMesh = new Mesh(back, plain({ vertexColors: true })); skyMesh.renderOrder = -3;
  const moon = new Mesh(new CircleGeometry(wide * 0.235, 64), plain({ map: textures.moon, color: new Color('#ffb060').multiplyScalar(1.25) })); moon.position.set(wide * 0.1, tall * 0.408, 1); moon.renderOrder = -2;
  sky.add(skyMesh, moon);
  for (let i = 0; i < 70; i++) { const star = new Mesh(new CircleGeometry(between(0.1, 0.22), 6), plain({ color: new Color('#cdd6ff').multiplyScalar(between(0.3, 1)) })); star.position.set(between(-0.5, 0.5) * wide, tall * between(0.4, 0.5), 0.5); star.renderOrder = -2.5; sky.add(star); }
  scene.add(sky);

  scene.fog = new FogExp2(won ? '#2a2026' : '#161b2e', 0.0011);
  const moonlight = new DirectionalLight(won ? '#b7b6e6' : '#9db3ff', won ? 2.2 : 4.2);
  moonlight.position.set(34, 42, 40 - 16); moonlight.target.position.set(0, 0, -16); scene.add(moonlight.target);
  moonlight.castShadow = true; moonlight.shadow.mapSize.set(4096, 4096); moonlight.shadow.normalBias = 0.14; moonlight.shadow.bias = -0.0005;
  Object.assign(moonlight.shadow.camera, { left: -66, right: 66, top: 45, bottom: -45, near: 1, far: 160 });
  const rim = new DirectionalLight('#ff9a4a', won ? 2 : 0.75); rim.position.set(-20, 16, -60);
  scene.add(moonlight, rim, new HemisphereLight(won ? '#a48fae' : '#7084bd', won ? '#5a3a20' : '#1f2233', won ? 1.4 : 1.5));
  if (won) for (const [x, y, z, power, reach] of lights) { const light = new PointLight('#ff9436', power * 1.5, reach, 1.6); light.position.set(x, y, z); scene.add(light); }

  const picture = makeTarget({ samples: 4 }), bloom = new Bloom(1); picture.setSize(w, h); bloom.resize(w, h);
  const finish = new Pass({ map: null, glow: null }, `uniform sampler2D map, glow; ${SRGB} ${FILMIC}
    void main() { vec3 c = texture2D(map, vUv).rgb + texture2D(glow, vUv).rgb * 0.6; gl_FragColor = vec4(toSrgb(filmic(c * 1.3)), 1.0); }`);
  renderer.setRenderTarget(picture); renderer.render(scene, camera);
  finish.draw(renderer, null, { map: picture.texture, glow: bloom.draw(renderer, picture) });

  /** Where each mission's pin goes, in hundredths of the picture. */
  const pins = Object.fromEntries(Object.entries(PLACES).map(([id, [x, z]]) => {
    const p = new Vector3(x, heightAt(x, z + 2.4) + 0.2, z + 2.4).project(camera);
    return [id, [Math.round((p.x + 1) * 500) / 10, Math.round((1 - p.y) * 500) / 10]];
  }));
  globalThis.map = { pins, picture: () => renderer.domElement.toDataURL('image/png') };
}
draw().catch((error) => { console.error(error); globalThis.map = { error: String(error?.stack ?? error) }; });

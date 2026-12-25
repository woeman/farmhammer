// Sculpts the stand-in figures for everyone who has no detailed model yet, and writes
// assets/models/standins/. Soft parts (wool, cloth, skin) are blended blobs turned into
// one smooth skin; tools and grafts are plain hard shapes. Not needed to run the game:
//   npm install --no-save three@0.188.0 @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   node tools/sculpt-figures.js
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Matrix4, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { quantize, simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import { writeFile } from 'node:fs/promises';

const V = (a) => new Vector3(...a);
const mixed = (hex) => new Color(hex);

/* ---------- Soft shapes: each gives the distance to its own skin ---------- */

/** A limb: a tapering tube with round ends. */
const limb = (a, b, ra, rb, color, k = 0.06) => {
  a = V(a); b = V(b);
  const ab = b.clone().sub(a), l2 = ab.lengthSq();
  return { color: mixed(color), k, d: (p) => {
    const t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / l2));
    return p.distanceTo(a.clone().addScaledVector(ab, t)) - (ra + (rb - ra) * t);
  } };
};
/** An egg, with an optional turn and a bumpy fleece. */
const egg = (at, r, color, { turn = [0, 0, 0], wool = 0, k = 0.06 } = {}) => {
  const back = new Matrix4().compose(V(at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1)).invert();
  const radii = V(r), least = Math.min(...r);
  return { color: mixed(color), k, d: (p) => {
    const q = p.clone().applyMatrix4(back).divide(radii);
    let d = (q.length() - 1) * least;
    if (wool) {
      const s = 17, n = Math.sin(p.x * s + 1.3 * Math.sin(p.y * s * 0.7)) * Math.sin(p.y * s + 1.7 * Math.sin(p.z * s * 0.6)) * Math.sin(p.z * s + 1.1 * Math.sin(p.x * s * 0.8));
      d -= wool * n;
    }
    return d;
  } };
};
/** A skirt of cloth: a cone cut off at both ends, with folds. */
const skirt = (top, bottom, rt, rb, color, folds = 9, deep = 0.03) => ({ color: mixed(color), k: 0.05, d: (p) => {
  const t = (top - p.y) / (top - bottom), c = Math.min(1, Math.max(0, t));
  const angle = Math.atan2(p.z, p.x);
  const r = rt + (rb - rt) * c + Math.sin(angle * folds) * deep * c;
  const side = (Math.hypot(p.x, p.z * 1.12) - r) * 0.88;
  return Math.max(side, p.y - top, bottom - p.y);
} });

function sculpt(shapes, size) {
  if (!shapes.length) return null;
  const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const field = (p) => shapes.reduce((d, s) => smin(d, s.d(p), s.k), 10);
  const lo = [-0.95, -0.02, -0.95], n = [1.9, 2.5, 1.9].map((v) => Math.ceil(v / size));
  const id = (x, y, z) => x + (n[0] + 1) * (y + (n[1] + 1) * z);
  const at = (x, y, z) => new Vector3(lo[0] + x * size, lo[1] + y * size, lo[2] + z * size);
  const values = new Float32Array((n[0] + 1) * (n[1] + 1) * (n[2] + 1));
  // Far from the skin, nothing needs measuring: check coarse blocks first.
  const B = 4;
  values.fill(1);
  for (let z = 0; z <= n[2]; z += B) for (let y = 0; y <= n[1]; y += B) for (let x = 0; x <= n[0]; x += B) {
    const middle = field(at(x + B / 2, y + B / 2, z + B / 2));
    const skip = Math.abs(middle) > size * B * 1.6;
    for (let k = z; k < Math.min(z + B, n[2] + 1); k++) for (let j = y; j < Math.min(y + B, n[1] + 1); j++) for (let i = x; i < Math.min(x + B, n[0] + 1); i++) values[id(i, j, k)] = skip ? middle : field(at(i, j, k));
  }
  const points = [], index = [], cellOf = new Map();
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) {
    const corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => values[id(x + (c & 1), y + ((c >> 1) & 1), z + (c >> 2))]);
    if (corner.every((v) => v > 0) || corner.every((v) => v <= 0)) continue;
    const sum = new Vector3();
    let count = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      const b = a | bit;
      if (b === a || corner[a] > 0 === corner[b] > 0) continue;
      const t = corner[a] / (corner[a] - corner[b]);
      sum.add(new Vector3((a & 1) + (bit === 1 ? t : 0), ((a >> 1) & 1) + (bit === 2 ? t : 0), (a >> 2) + (bit === 4 ? t : 0)));
      count++;
    }
    cellOf.set(id(x, y, z), points.length);
    points.push(at(x, y, z).addScaledVector(sum, size / count));
  }
  for (let z = 1; z < n[2]; z++) for (let y = 1; y < n[1]; y++) for (let x = 1; x < n[0]; x++) {
    const here = values[id(x, y, z)] <= 0;
    for (const [dx, dy, dz, quad] of [
      [1, 0, 0, [[0, -1, -1], [0, 0, -1], [0, 0, 0], [0, -1, 0]]],
      [0, 1, 0, [[-1, 0, -1], [-1, 0, 0], [0, 0, 0], [0, 0, -1]]],
      [0, 0, 1, [[-1, -1, 0], [0, -1, 0], [0, 0, 0], [-1, 0, 0]]],
    ]) {
      if (here === values[id(x + dx, y + dy, z + dz)] <= 0) continue;
      const q = quad.map(([a, b, c]) => cellOf.get(id(x + a, y + b, z + c)));
      if (q.includes(undefined)) continue;
      if (!here) q.reverse();
      index.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  const e = 0.006, axes = [new Vector3(e, 0, 0), new Vector3(0, e, 0), new Vector3(0, 0, e)];
  const position = [], normal = [], color = [];
  for (const p of points) {
    const g = new Vector3(...axes.map((a) => field(p.clone().add(a)) - field(p.clone().sub(a)))).normalize();
    // Darken creases, where moving away from the skin soon meets more skin.
    let open = 0;
    for (const t of [0.05, 0.12, 0.22]) open += Math.min(1, Math.max(0, field(p.clone().addScaledVector(g, t)) / t)) / 3;
    const c = new Color(0, 0, 0);
    let total = 0;
    for (const s of shapes) { const w = Math.exp(-Math.max(0, s.d(p)) * 70); total += w; c.add(s.color.clone().multiplyScalar(w)); }
    c.multiplyScalar((0.35 + 0.65 * open) / Math.max(total, 1e-6));
    position.push(p.x, p.y, p.z); normal.push(g.x, g.y, g.z); color.push(c.r, c.g, c.b);
  }
  return { position, normal, color, index };
}

/* ---------- Hard shapes ---------- */

const put = (geometry, color, at = [0, 0, 0], turn = [0, 0, 0], scale = 1) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.applyMatrix4(new Matrix4().compose(V(at), new Quaternion().setFromEuler(new Euler(...turn)), typeof scale === 'number' ? new Vector3(scale, scale, scale) : V(scale)));
  return { g, color: mixed(color) };
};
const rod = (a, b, ra, rb, color, sides = 7) => {
  a = V(a); b = V(b);
  const g = new CylinderGeometry(rb, ra, a.distanceTo(b), sides).toNonIndexed();
  g.applyMatrix4(new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()), new Vector3(1, 1, 1)));
  return { g, color: mixed(color) };
};
const curve = (points, ra, rb, color, sides = 7) => points.slice(1).map((p, i) => {
  const at = (k) => ra + ((rb - ra) * k) / (points.length - 1);
  return rod(points[i], p, at(i), at(i + 1), color, sides);
});
const box = (size, color, at, turn) => put(new BoxGeometry(...size), color, at, turn);
const ball = (r, color, at, scale) => put(new SphereGeometry(r, 10, 8), color, at, [0, 0, 0], scale);
const ring = (r, tube, color, at, turn) => put(new TorusGeometry(r, tube, 6, 16), color, at, turn);
const spike = (r, h, color, at, turn) => put(new ConeGeometry(r, h, 6), color, at, turn);

function hard(list) {
  const position = [], normal = [], color = [], index = [];
  for (const { g, color: c } of list) {
    const base = position.length / 3;
    position.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) { color.push(c.r, c.g, c.b); index.push(base + i); }
  }
  return list.length ? { position, normal, color, index } : null;
}

/* ---------- The figures: about 2 units tall, facing +Z, weapon hand on +X ---------- */

const IRON = '#3a3d44', BRASS = '#b98a3e', AMBER = '#ffb04a', WOOD = '#7a5a34';

/** A black iron leg with a brass knee and a glowing seam. */
const ironLeg = (x, top, z = 0) => ({
  iron: [rod([x, top, z], [x * 1.05, top * 0.52, z + 0.11], 0.1, 0.07, IRON), rod([x * 1.05, top * 0.52, z + 0.11], [x * 1.08, 0.16, z - 0.09], 0.065, 0.05, IRON), rod([x * 1.08, 0.18, z - 0.09], [x * 1.1, 0.02, z + 0.02], 0.07, 0.1, IRON)],
  brass: [put(new CylinderGeometry(0.085, 0.085, 0.15, 10), BRASS, [x * 1.05, top * 0.52, z + 0.1], [0, 0, Math.PI / 2]), ring(0.1, 0.02, BRASS, [x, top * 0.9, z], [Math.PI / 2, 0, 0])],
  glow: [rod([x * 1.3, top * 0.86, z + 0.05], [x * 1.3, top * 0.6, z + 0.13], 0.022, 0.016, AMBER, 5)],
});

const boots = (color = '#241c17') => [-1, 1].flatMap((s) => [limb([s * 0.15, 0.62, 0], [s * 0.17, 0.12, 0], 0.13, 0.1, color), limb([s * 0.17, 0.09, -0.03], [s * 0.18, 0.08, 0.16], 0.095, 0.085, color)]);
const face = (y, z, skin, hair) => [
  egg([0, y, z], [0.15, 0.185, 0.165], skin), limb([0, y - 0.01, z + 0.15], [0, y - 0.05, z + 0.2], 0.035, 0.045, skin, 0.04),
  egg([0, y - 0.09, z + 0.16], [0.1, 0.03, 0.04], hair, { k: 0.02 }), limb([0, y - 0.2, z - 0.02], [0, y - 0.3, z - 0.03], 0.09, 0.12, skin),
  ...[-1, 1].flatMap((s) => [egg([s * 0.15, y, z], [0.03, 0.05, 0.035], skin, { k: 0.02 }), egg([s * 0.06, y + 0.035, z + 0.155], [0.022, 0.016, 0.02], '#120d0b', { k: 0.01 })]),
];

const FIGURES = {
  tallow() {
    const cream = '#c9bb9b', dark = '#2c2523', leg = ironLeg(-0.17, 0.62);
    return {
      soft: [
        egg([0, 0.98, -0.03], [0.44, 0.48, 0.4], cream, { wool: 0.042 }), egg([0, 0.68, -0.02], [0.4, 0.26, 0.37], '#a99b7e', { wool: 0.042 }),
        egg([0, 1.42, 0.0], [0.27, 0.22, 0.24], cream, { wool: 0.035 }),
        limb([0, 1.62, 0.02], [0, 1.52, 0.3], 0.155, 0.095, dark), egg([0, 1.78, -0.03], [0.18, 0.13, 0.17], cream, { wool: 0.034, k: 0.03 }),
        ...[-1, 1].flatMap((s) => [limb([s * 0.14, 1.66, -0.02], [s * 0.36, 1.57, 0], 0.055, 0.035, dark, 0.03), egg([s * 0.085, 1.645, 0.165], [0.03, 0.03, 0.02], '#f3b45a', { k: 0.01 })]),
        limb([0.17, 0.6, 0], [0.18, 0.12, 0.02], 0.1, 0.075, dark), limb([0.18, 0.07, 0], [0.18, 0.06, 0.08], 0.08, 0.075, '#141110'),
        limb([0.36, 1.22, 0.04], [0.52, 0.98, 0.2], 0.12, 0.085, cream), limb([0.52, 0.98, 0.2], [0.5, 1.12, 0.42], 0.075, 0.06, dark),
        limb([-0.36, 1.2, 0.04], [-0.46, 0.9, 0.16], 0.12, 0.085, cream), limb([-0.46, 0.9, 0.16], [-0.3, 0.86, 0.38], 0.075, 0.06, dark),
        egg([0, 0.93, 0.3], [0.27, 0.34, 0.14], '#6b2a20', { k: 0.03 }),
      ],
      iron: [...leg.iron, ring(0.27, 0.05, IRON, [0, 1.3, 0.03], [Math.PI / 2 - 0.2, 0, 0])],
      brass: [...leg.brass, ball(0.06, BRASS, [0, 1.24, 0.31]), ring(0.05, 0.015, BRASS, [0, 1.16, 0.33], [0, 0, 0])],
      glow: [...leg.glow, ball(0.035, AMBER, [0, 1.24, 0.355])],
    };
  },
  nettle() {
    const coat = '#8b7a66', pale = '#cfc2aa', dark = '#3b3029', legs = [ironLeg(-0.17, 0.78), ironLeg(0.17, 0.78)];
    const horn = (s) => [[s * 0.075, 1.86, 0], [s * 0.12, 2.06, -0.06], [s * 0.18, 2.17, -0.2], [s * 0.25, 2.16, -0.36], [s * 0.31, 2.04, -0.46]];
    return {
      soft: [
        egg([0, 1.22, 0], [0.3, 0.34, 0.24], coat), egg([0, 0.88, 0], [0.26, 0.2, 0.22], dark), limb([0, 1.45, 0.02], [0, 1.66, 0.08], 0.14, 0.12, coat),
        limb([0, 1.76, 0.02], [0, 1.6, 0.34], 0.145, 0.075, coat), limb([0, 1.62, 0.3], [0, 1.58, 0.37], 0.075, 0.065, pale, 0.04), limb([0, 1.52, 0.31], [0, 1.3, 0.3], 0.05, 0.012, pale, 0.03),
        egg([0, 1.75, 0.16], [0.045, 0.1, 0.1], pale, { turn: [0.5, 0, 0], k: 0.03 }),
        ...[-1, 1].flatMap((s) => [limb([s * 0.12, 1.78, -0.02], [s * 0.34, 1.7, -0.06], 0.045, 0.025, coat, 0.03), egg([s * 0.1, 1.755, 0.16], [0.028, 0.026, 0.03], '#f3b45a', { k: 0.01 })]),
        limb([0.27, 1.4, 0], [0.45, 1.12, 0.1], 0.105, 0.08, coat), limb([0.45, 1.12, 0.1], [0.4, 1.12, 0.38], 0.075, 0.06, pale),
        limb([-0.27, 1.4, 0], [-0.46, 1.14, 0.08], 0.105, 0.08, coat), limb([-0.46, 1.14, 0.08], [-0.26, 1.02, 0.34], 0.075, 0.06, pale),
        { ...skirt(1.02, 0.56, 0.25, 0.36, '#7a1f17', 8, 0.035) },
        limb([0, 0.95, -0.2], [0, 1.08, -0.38], 0.05, 0.03, pale),
      ],
      iron: [...legs.flatMap((l) => l.iron), ...curve(horn(1), 0.062, 0.018, IRON, 8), ...curve(horn(-1), 0.062, 0.018, '#6d5c48', 8), box([0.5, 0.055, 0.03], IRON, [0, 1.38, 0.23], [0.15, 0, 0.55])],
      brass: [...legs.flatMap((l) => l.brass), put(new CylinderGeometry(0.085, 0.085, 0.07, 10), BRASS, [0.08, 1.88, 0], [-0.2, 0, -0.2]), ring(0.27, 0.032, BRASS, [0, 1.02, 0], [Math.PI / 2, 0, 0])],
      glow: [...legs.flatMap((l) => l.glow), ball(0.03, AMBER, [0.12, 2.06, -0.02]), ball(0.026, AMBER, [0.18, 2.17, -0.16])],
      arm: { pivot: [0.4, 1.12, 0.38], wood: [rod([0, -0.75, -0.18], [0, 0.72, 0.17], 0.028, 0.028, WOOD)], iron: [box([0.05, 0.42, 0.16], IRON, [0, 0.9, 0.25], [0.24, 0, 0]), spike(0.05, 0.24, IRON, [0, 1.16, 0.32], [0.3, 0, 0]), spike(0.035, 0.2, IRON, [0, 0.95, 0.4], [1.7, 0, 0])], brass: [rod([0, 0.6, 0.14], [0, 0.7, 0.165], 0.045, 0.045, BRASS)], glow: [box([0.056, 0.3, 0.02], AMBER, [0, 0.89, 0.33], [0.24, 0, 0])] },
    };
  },
  quill() {
    const white = '#cbc7bb', orange = '#d9782a', grey = '#8d897d';
    return {
      soft: [
        egg([0, 0.82, -0.06], [0.36, 0.42, 0.42], white), egg([0, 0.76, -0.42], [0.17, 0.13, 0.26], grey, { turn: [0.5, 0, 0] }), egg([0, 1.04, 0.1], [0.26, 0.3, 0.26], white),
        limb([0, 1.18, 0.12], [0, 1.45, 0.0], 0.15, 0.1, white), limb([0, 1.45, 0], [0, 1.74, 0.05], 0.1, 0.092, white), egg([0, 1.84, 0.09], [0.12, 0.12, 0.15], white),
        limb([0, 1.82, 0.2], [0, 1.79, 0.4], 0.066, 0.036, orange, 0.02),
        ...[-1, 1].flatMap((s) => [limb([s * 0.15, 0.5, 0], [s * 0.16, 0.12, 0.02], 0.06, 0.04, orange, 0.03), egg([s * 0.17, 0.05, 0.11], [0.11, 0.035, 0.17], orange, { k: 0.03 })]),
        egg([-0.38, 0.86, 0], [0.09, 0.32, 0.22], grey, { turn: [0.2, 0, -0.2] }), limb([-0.38, 0.95, 0.1], [-0.16, 0.88, 0.44], 0.09, 0.05, white),
        egg([0.36, 0.98, 0.02], [0.09, 0.2, 0.18], grey), limb([0.36, 1.0, 0.04], [0.28, 0.92, 0.34], 0.09, 0.055, white),
        egg([0, 0.72, 0.24], [0.28, 0.3, 0.15], '#5a3a22', { k: 0.03 }),
      ],
      iron: [ring(0.1, 0.022, IRON, [0, 1.87, 0.1], [Math.PI / 2, 0, 0]), box([0.34, 0.4, 0.17], IRON, [0, 0.98, -0.4], [0.25, 0, 0]), rod([0.1, 1.15, -0.45], [0.1, 1.42, -0.5], 0.035, 0.035, IRON)],
      brass: [-1, 1].map((s) => put(new CylinderGeometry(0.05, 0.05, 0.07, 10), BRASS, [s * 0.1, 1.88, 0.16], [Math.PI / 2, 0, s * -0.7])).concat([rod([-0.1, 0.8, -0.47], [-0.1, 1.2, -0.56], 0.055, 0.055, BRASS, 10), ring(0.2, 0.025, BRASS, [0, 1.16, 0.1], [Math.PI / 2 - 0.4, 0, 0])]),
      glow: [-1, 1].map((s) => put(new CylinderGeometry(0.034, 0.034, 0.078, 10), AMBER, [s * 0.103, 1.881, 0.163], [Math.PI / 2, 0, s * -0.7])).concat([box([0.2, 0.05, 0.02], AMBER, [0, 1.0, -0.505], [0.25, 0, 0]), box([0.2, 0.05, 0.02], AMBER, [0, 0.89, -0.475], [0.25, 0, 0])]),
      arm: { pivot: [0.2, 0.92, 0.36], wood: [box([0.07, 0.15, 0.22], WOOD, [0, -0.03, -0.12], [0.4, 0, 0])], iron: [box([0.12, 0.15, 0.34], IRON, [0, 0.07, 0.08]), rod([0, 0.09, 0.2], [0, 0.09, 0.78], 0.052, 0.045, IRON, 10), rod([0, 0.0, 0.2], [0, 0.0, 0.55], 0.028, 0.028, IRON)], brass: [ring(0.055, 0.02, BRASS, [0, 0.09, 0.78]), put(new CylinderGeometry(0.1, 0.1, 0.09, 12), BRASS, [0, -0.06, 0.12], [0, 0, Math.PI / 2])], glow: [box([0.126, 0.03, 0.2], AMBER, [0, 0.1, 0.08])] },
    };
  },
  hand() {
    const cloth = '#54604e';
    return {
      soft: [
        ...boots(), limb([-0.14, 0.86, 0], [-0.16, 0.5, 0], 0.15, 0.13, '#4a4038'), limb([0.14, 0.86, 0], [0.16, 0.5, 0], 0.15, 0.13, '#4a4038'),
        egg([0, 1.14, 0], [0.27, 0.34, 0.2], '#b8a88a'), egg([0, 1.18, -0.02], [0.29, 0.3, 0.21], cloth, { k: 0.02 }), skirt(1.02, 0.8, 0.26, 0.31, cloth, 6, 0.015),
        ...face(1.67, 0.03, '#c98f70', '#4b2f1c'), egg([0, 1.8, 0.0], [0.19, 0.075, 0.21], '#3d3a36', { k: 0.02 }), egg([0, 1.765, 0.18], [0.13, 0.022, 0.1], '#2c2a27', { k: 0.02 }),
        egg([0, 1.42, 0.02], [0.16, 0.07, 0.15], '#8c2f24', { k: 0.02 }),
        limb([0.27, 1.36, 0], [0.44, 1.1, 0.06], 0.1, 0.08, '#b8a88a'), limb([0.44, 1.1, 0.06], [0.38, 1.12, 0.32], 0.07, 0.055, '#c98f70'),
        limb([-0.27, 1.36, 0], [-0.42, 1.08, 0.06], 0.1, 0.08, '#b8a88a'), limb([-0.42, 1.08, 0.06], [-0.24, 1.0, 0.3], 0.07, 0.055, '#c98f70'),
      ],
      iron: [], brass: [ball(0.035, BRASS, [0, 0.98, 0.27])], glow: [],
      arm: { pivot: [0.38, 1.12, 0.32], wood: [rod([0, -0.8, -0.2], [0, 0.6, 0.15], 0.026, 0.026, WOOD)], iron: [box([0.3, 0.035, 0.035], '#6a6e76', [0, 0.62, 0.155], [0.24, 0, 0]), ...[-0.135, -0.045, 0.045, 0.135].map((x) => rod([x, 0.62, 0.155], [x, 1.02, 0.29], 0.018, 0.005, '#8b9099', 5))], brass: [], glow: [] },
    };
  },
  gateman() {
    const coat = '#6e4f33';
    return {
      soft: [
        ...boots(), limb([-0.17, 0.9, 0], [-0.17, 0.5, 0], 0.19, 0.15, '#3c3a3f'), limb([0.17, 0.9, 0], [0.17, 0.5, 0], 0.19, 0.15, '#3c3a3f'),
        egg([0, 1.18, 0.02], [0.38, 0.4, 0.31], coat), egg([0, 0.98, 0.1], [0.34, 0.28, 0.27], coat), skirt(0.95, 0.68, 0.34, 0.4, coat, 7, 0.02),
        ...face(1.73, 0.06, '#bd7f63', '#8a4a22'), egg([0, 1.6, 0.13], [0.15, 0.13, 0.11], '#8a4a22', { k: 0.03 }), egg([0, 1.85, 0.03], [0.17, 0.1, 0.18], '#33402f', { k: 0.02 }),
        limb([0.36, 1.42, 0], [0.53, 1.12, 0.08], 0.14, 0.11, coat), limb([0.53, 1.12, 0.08], [0.36, 1.02, 0.42], 0.1, 0.08, coat),
        limb([-0.36, 1.42, 0], [-0.53, 1.12, 0.08], 0.14, 0.11, coat), limb([-0.53, 1.12, 0.08], [-0.36, 1.02, 0.42], 0.1, 0.08, coat),
        egg([0.36, 1.02, 0.46], [0.08, 0.08, 0.07], '#bd7f63', { k: 0.02 }), egg([-0.36, 1.02, 0.46], [0.08, 0.08, 0.07], '#bd7f63', { k: 0.02 }),
      ],
      iron: [ring(0.09, 0.015, '#6a6e76', [0.42, 0.72, 0.12], [0, 0.9, 0]), rod([0.42, 0.64, 0.14], [0.42, 0.45, 0.14], 0.014, 0.014, '#6a6e76', 5)], brass: [box([0.1, 0.08, 0.03], BRASS, [0, 0.86, 0.36])], glow: [],
      arm: { pivot: [0, 1.0, 0.55], wood: [...[-0.42, -0.14, 0.14, 0.42].map((y) => box([1.12, 0.12, 0.045], y > 0 ? '#8a6a40' : '#76582f', [0, y, 0.02], [0, 0, y * 0.06])), ...[-0.5, 0.5].map((x) => box([0.09, 1.2, 0.06], '#5f4526', [x, 0.02, 0])), box([1.25, 0.09, 0.03], '#5f4526', [0, 0, -0.03], [0, 0, 0.68])], iron: [-0.5, 0.5].flatMap((x) => [0.42, -0.42].map((y) => box([0.12, 0.05, 0.08], '#4a4d54', [x, y, 0.02]))), brass: [], glow: [] },
    };
  },
  fowler() {
    const oil = '#8a7434';
    return {
      soft: [
        ...boots('#2b2a24'), skirt(1.42, 0.38, 0.24, 0.44, oil, 7, 0.035), egg([0, 1.36, 0], [0.27, 0.15, 0.2], oil), skirt(1.5, 1.08, 0.17, 0.4, '#77642c', 8, 0.02),
        ...face(1.66, 0.04, '#c79a80', '#8d8578'), egg([0, 1.79, 0], [0.38, 0.03, 0.36], '#5e5026', { k: 0.02, turn: [0.12, 0, 0] }), egg([0, 1.86, -0.01], [0.18, 0.11, 0.18], '#5e5026', { k: 0.04 }),
        limb([0.27, 1.34, 0], [0.4, 1.12, 0.12], 0.11, 0.09, oil), limb([0.4, 1.12, 0.12], [0.2, 1.17, 0.32], 0.075, 0.06, oil),
        limb([-0.27, 1.34, 0], [-0.32, 1.12, 0.22], 0.11, 0.09, oil), limb([-0.32, 1.12, 0.22], [0.08, 1.18, 0.6], 0.075, 0.055, oil),
      ],
      iron: [], brass: [], glow: [],
      arm: { pivot: [0.17, 1.22, 0.3], wood: [box([0.05, 0.13, 0.34], '#5c3a1e', [0, -0.05, -0.22], [0.25, 0, 0]), box([0.045, 0.06, 0.55], '#5c3a1e', [0, -0.01, 0.2])], iron: [rod([0, 0.04, 0], [0, 0.04, 1.02], 0.026, 0.022, '#4d5058', 9), rod([0, 0.04, 1.0], [0, 0.04, 1.12], 0.03, 0.06, '#4d5058', 9), box([0.05, 0.09, 0.16], '#4d5058', [0, 0.02, -0.02])], brass: [ring(0.045, 0.01, BRASS, [0, -0.06, -0.02], [0, Math.PI / 2, 0])], glow: [] },
    };
  },
  foreman() {
    const coat = '#2f2b38', trim = '#7c6b4a';
    return {
      soft: [
        ...boots(), skirt(1.4, 0.36, 0.24, 0.42, coat, 8, 0.03), egg([0, 1.28, 0], [0.31, 0.27, 0.22], coat), skirt(1.52, 1.12, 0.16, 0.42, '#3a3444', 10, 0.02),
        egg([0, 1.16, 0.17], [0.13, 0.26, 0.09], '#7d2a22', { k: 0.02 }), egg([0, 1.42, 0.08], [0.13, 0.06, 0.12], '#d8cfba', { k: 0.02 }),
        ...face(1.7, 0.03, '#cf9a7e', '#22191a'), ...[-1, 1].map((s) => egg([s * 0.135, 1.62, 0.07], [0.035, 0.09, 0.06], '#22191a', { k: 0.02 })),
        limb([0.3, 1.36, 0], [0.5, 1.2, 0.1], 0.11, 0.09, coat), limb([0.5, 1.2, 0.1], [0.47, 1.45, 0.3], 0.08, 0.06, coat), egg([0.47, 1.5, 0.33], [0.065, 0.07, 0.065], '#cf9a7e', { k: 0.02 }),
        limb([-0.3, 1.36, 0], [-0.46, 1.08, 0.08], 0.11, 0.09, coat), limb([-0.46, 1.08, 0.08], [-0.42, 1.0, 0.32], 0.075, 0.06, coat),
      ],
      iron: [put(new CylinderGeometry(0.165, 0.15, 0.34, 18), '#1d1b20', [0, 2.0, 0.0], [-0.05, 0, 0]), put(new CylinderGeometry(0.28, 0.28, 0.025, 20), '#1d1b20', [0, 1.835, 0.01], [-0.05, 0, 0]), rod([-0.42, 1.1, 0.34], [-0.44, 0.04, 0.44], 0.022, 0.018, '#2b2018')],
      brass: [put(new CylinderGeometry(0.157, 0.157, 0.05, 18), trim, [0, 1.875, 0.005], [-0.05, 0, 0]), ball(0.04, BRASS, [-0.42, 1.13, 0.34]), ...[1.3, 1.18, 1.06].map((y) => ball(0.02, BRASS, [0.05, y, 0.265]))], glow: [],
      arm: { pivot: [0.47, 1.5, 0.33], wood: [rod([0, -0.08, 0], [0, 0.12, 0], 0.028, 0.034, WOOD)], iron: [], brass: [put(new CylinderGeometry(0.06, 0.15, 0.2, 14), BRASS, [0, 0.24, 0]), ring(0.15, 0.018, BRASS, [0, 0.14, 0], [Math.PI / 2, 0, 0]), ball(0.035, '#8d6a30', [0, 0.13, 0])], glow: [] },
    };
  },
};

/* Everyone who joins later in campaign 1 has their own file, so the first battle's figures stay as they are. */
const REBELLION = {
  straw() { return scarecrow({ tall: 0, hat: false }); },
  tallstraw() { return scarecrow({ tall: 0.36, hat: true }); },
  pockets() {
    const fur = '#6f6157', pale = '#b9a48f', pink = '#c98a78', coat = '#3f4a35', leg = ironLeg(0.16, 0.5);
    return {
      soft: [
        egg([0, 0.8, 0], [0.29, 0.34, 0.25], fur), egg([0, 0.78, 0.1], [0.2, 0.27, 0.18], pale), egg([0, 0.84, -0.03], [0.32, 0.31, 0.26], coat, { k: 0.02 }), skirt(0.72, 0.36, 0.29, 0.38, coat, 7, 0.03),
        limb([0, 1.08, 0.02], [0, 1.22, 0.08], 0.15, 0.13, fur), egg([0, 1.36, 0.08], [0.2, 0.18, 0.21], fur), limb([0, 1.33, 0.2], [0, 1.27, 0.5], 0.12, 0.045, fur), egg([0, 1.275, 0.54], [0.035, 0.03, 0.03], pink, { k: 0.02 }),
        ...[-1, 1].flatMap((s) => [egg([s * 0.21, 1.55, 0], [0.13, 0.14, 0.03], pink, { k: 0.02 }), egg([s * 0.21, 1.55, -0.02], [0.15, 0.16, 0.03], fur, { k: 0.02 }), egg([s * 0.105, 1.41, 0.23], [0.03, 0.032, 0.03], '#120d0b', { k: 0.01 })]),
        limb([-0.15, 0.5, 0], [-0.17, 0.1, 0.02], 0.1, 0.06, fur), limb([-0.17, 0.06, 0], [-0.18, 0.05, 0.16], 0.055, 0.045, pink),
        limb([0.27, 1.0, 0], [0.4, 0.8, 0.12], 0.09, 0.07, coat), limb([0.4, 0.8, 0.12], [0.34, 0.86, 0.34], 0.065, 0.045, fur), limb([-0.27, 1.0, 0], [-0.4, 0.8, 0.12], 0.09, 0.07, coat), limb([-0.4, 0.8, 0.12], [-0.26, 0.8, 0.34], 0.065, 0.045, fur),
        limb([0, 0.5, -0.24], [0.1, 0.18, -0.55], 0.06, 0.045, pink), limb([0.1, 0.18, -0.55], [0.38, 0.1, -0.78], 0.045, 0.025, pink), limb([0.38, 0.1, -0.78], [0.62, 0.2, -0.7], 0.025, 0.012, pink),
        egg([0, 0.62, -0.34], [0.26, 0.3, 0.17], '#7a5a34', { k: 0.03 }), egg([0, 0.93, -0.32], [0.24, 0.07, 0.17], '#5c4226', { k: 0.02 }),
      ],
      iron: [...leg.iron, box([0.17, 0.22, 0.04], '#2b2a2f', [-0.26, 0.84, 0.4], [-0.3, 0.2, 0])],
      brass: [...leg.brass, ring(0.075, 0.016, BRASS, [0.105, 1.41, 0.27]), rod([0.18, 1.42, 0.24], [0.21, 1.46, 0.06], 0.012, 0.012, BRASS, 5), ball(0.03, BRASS, [0.1, 0.92, -0.49]), ball(0.03, BRASS, [-0.1, 0.92, -0.49])],
      glow: [...leg.glow, put(new CylinderGeometry(0.06, 0.06, 0.02, 12), AMBER, [0.105, 1.41, 0.27], [Math.PI / 2, 0, 0])],
      arm: { pivot: [0.34, 0.86, 0.36], wood: [rod([0, -0.12, -0.03], [0, 0.12, 0.03], 0.03, 0.03, WOOD)], iron: [rod([0, 0.1, 0.02], [0, 0.62, 0.16], 0.03, 0.03, '#6a6e76'), box([0.2, 0.1, 0.07], '#6a6e76', [0, 0.66, 0.17], [0.25, 0, 0]), box([0.06, 0.13, 0.07], '#6a6e76', [-0.075, 0.75, 0.19], [0.25, 0, 0]), box([0.06, 0.13, 0.07], '#6a6e76', [0.075, 0.75, 0.19], [0.25, 0, 0])], brass: [ring(0.04, 0.014, BRASS, [0, 0.13, 0.03], [Math.PI / 2, 0, 0])], glow: [] },
    };
  },
  clarion() {
    const red = '#8f2a1d', gold = '#c98a34', dark = '#20342f', leg = ironLeg(-0.15, 0.56);
    const plume = (k) => { const a = (k - 2) * 0.24; return [[Math.sin(a) * 0.1, 0.95, -0.3], [Math.sin(a) * 0.35, 1.45, -0.56], [Math.sin(a) * 0.62, 1.52, -0.84], [Math.sin(a) * 0.78, 1.22, -1.02]]; };
    return {
      soft: [
        egg([0, 0.86, 0], [0.32, 0.38, 0.36], red), egg([0, 1.02, 0.12], [0.29, 0.32, 0.26], gold), limb([0, 1.2, 0.08], [0, 1.58, 0.06], 0.2, 0.12, gold), egg([0, 1.7, 0.09], [0.13, 0.14, 0.15], red),
        limb([0, 1.69, 0.2], [0, 1.65, 0.36], 0.05, 0.018, '#d9a02a', 0.02), egg([0, 1.55, 0.21], [0.045, 0.09, 0.04], '#c4241a', { k: 0.02 }),
        ...[0, 1, 2, 3].map((i) => egg([0, 1.87 - Math.abs(i - 1) * 0.03, 0.18 - i * 0.085], [0.035, 0.1, 0.06], '#c4241a', { k: 0.03 })),
        ...[-1, 1].map((s) => egg([s * 0.105, 1.73, 0.15], [0.025, 0.028, 0.028], '#f3b45a', { k: 0.01 })),
        ...[0, 1, 2, 3, 4].flatMap((k) => plume(k).slice(1).map((p, i) => limb(plume(k)[i], p, 0.075 - i * 0.018, 0.057 - i * 0.018, k % 2 ? dark : '#2f5a4c', 0.03))),
        egg([-0.35, 0.95, -0.02], [0.09, 0.3, 0.25], '#6d1f16', { turn: [0.2, 0, -0.25] }), egg([0.35, 0.98, -0.02], [0.09, 0.27, 0.23], '#6d1f16', { turn: [0.1, 0, 0.3] }), limb([0.38, 0.98, 0.05], [0.3, 1.02, 0.34], 0.08, 0.05, red),
        limb([0.15, 0.56, 0], [0.16, 0.1, 0.02], 0.08, 0.04, '#d9a02a'), egg([0.17, 0.05, 0.1], [0.1, 0.035, 0.15], '#d9a02a', { k: 0.03 }),
        skirt(0.86, 0.5, 0.3, 0.42, '#2c2440', 9, 0.035),
      ],
      iron: [...leg.iron, ring(0.21, 0.04, IRON, [0, 1.28, 0.08], [Math.PI / 2 - 0.15, 0, 0]), spike(0.03, 0.2, '#8b9099', [0.17, 0.14, -0.09], [-1.7, 0, 0])],
      brass: [...leg.brass, rod([0, 1.3, 0.24], [0, 1.36, 0.42], 0.05, 0.13, BRASS, 14), ring(0.13, 0.016, BRASS, [0, 1.36, 0.42], [-0.32, 0, 0]), ...[0.72, 0.84].map((y) => ball(0.025, BRASS, [0.08, y, 0.36]))],
      glow: [...leg.glow, put(new CylinderGeometry(0.1, 0.1, 0.02, 14), AMBER, [0, 1.352, 0.4], [Math.PI / 2 - 0.32, 0, 0])],
      arm: { pivot: [0.3, 1.02, 0.36], wood: [rod([0, -0.98, -0.02], [0, 0.6, 0.06], 0.024, 0.024, WOOD)], iron: [ring(0.12, 0.014, IRON, [0, 0.74, 0.07])], brass: [spike(0.06, 0.3, BRASS, [0, 0.98, 0.08]), rod([-0.24, 0.74, 0.07], [0.24, 0.74, 0.07], 0.014, 0.014, BRASS, 5), spike(0.05, 0.12, BRASS, [0.28, 0.74, 0.07], [0, 0, -Math.PI / 2])], glow: [ball(0.075, AMBER, [0, 0.74, 0.07])] },
    };
  },
  pony() {
    const coat = '#a98a5e', mane = '#e6d3ab', hoof = '#2b2420';
    return {
      soft: [
        egg([0, 0.92, -0.05], [0.33, 0.34, 0.62], coat), egg([0, 0.98, 0.38], [0.27, 0.32, 0.26], coat), egg([0, 0.98, -0.5], [0.31, 0.32, 0.28], coat),
        limb([0, 1.1, 0.48], [0, 1.52, 0.72], 0.2, 0.135, coat), egg([0, 1.6, 0.78], [0.135, 0.15, 0.17], coat), limb([0, 1.58, 0.86], [0, 1.37, 1.1], 0.12, 0.085, coat), egg([0, 1.35, 1.13], [0.085, 0.075, 0.07], '#6b5138', { k: 0.03 }),
        ...[-1, 1].flatMap((s) => [limb([s * 0.08, 1.72, 0.72], [s * 0.12, 1.9, 0.72], 0.045, 0.02, coat, 0.03), egg([s * 0.12, 1.6, 0.86], [0.02, 0.03, 0.03], '#120d0b', { k: 0.01 }),
          ...[0.4, -0.5].flatMap((z) => [limb([s * 0.18, 0.82, z], [s * 0.19, 0.42, z], 0.11, 0.07, coat), limb([s * 0.19, 0.42, z], [s * 0.19, 0.14, z + 0.01], 0.06, 0.055, coat), egg([s * 0.19, 0.12, z + 0.01], [0.1, 0.09, 0.11], mane, { k: 0.03 }), limb([s * 0.19, 0.05, z + 0.02], [s * 0.19, 0.04, z + 0.04], 0.08, 0.08, hoof, 0.02)])]),
        limb([0, 1.78, 0.68], [0, 1.45, 0.48], 0.075, 0.09, mane), limb([0, 1.45, 0.48], [0, 1.2, 0.25], 0.09, 0.05, mane), limb([0, 1.76, 0.78], [0, 1.6, 0.95], 0.06, 0.03, mane),
        limb([0, 1.08, -0.74], [0, 0.72, -0.95], 0.08, 0.1, mane), limb([0, 0.72, -0.95], [0, 0.36, -0.93], 0.1, 0.03, mane),
      ],
      iron: [ring(0.36, 0.028, '#33353a', [0, 0.95, 0.12], [0, 0, 0])],
      brass: [ball(0.035, BRASS, [0, 1.32, 0.1])],
      wood: [put(new TorusGeometry(0.27, 0.065, 8, 18), '#5a2d1c', [0, 1.06, 0.55], [-0.5, 0, 0], [1, 1.2, 1])],
      glow: [],
    };
  },
};

function scarecrow({ tall, hat }) {
  const straw = '#c9a04c', pale = '#dcbc6e', cloth = hat ? '#2a2733' : '#5d4a37', y = tall;
  const tuft = (at, way, n, color = pale) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, r = 0.07 + 0.05 * (i % 2); return rod(at, [at[0] + way[0] + Math.cos(a) * r * (way[0] ? 0.3 : 1), at[1] + way[1] + (way[0] ? Math.cos(a) * r : 0), at[2] + way[2] + Math.sin(a) * r], 0.014, 0.004, color, 4); });
  return {
    soft: [
      egg([0, 1.12 + y, 0], [0.28, 0.33, 0.21], straw), egg([0, 1.15 + y, -0.01], [0.3, 0.29, 0.22], cloth, { k: 0.02 }), skirt(1.0 + y, 0.56, 0.27, 0.36, cloth, 7, 0.04),
      egg([0, 1.62 + y, 0.02], [0.19, 0.21, 0.19], '#b79a68'), limb([0, 1.42 + y, 0], [0, 1.48 + y, 0], 0.13, 0.12, straw),
      ...[-1, 1].flatMap((s) => [limb([s * 0.26, 1.32 + y, 0], [s * 0.62, 1.26 + y, 0.12], 0.1, 0.08, cloth), egg([s * 0.075, 1.65 + y, 0.18], [0.035, 0.012, 0.02], '#1a120c', { turn: [0, 0, s * 0.5], k: 0.01 })]),
      egg([0, 1.54 + y, 0.185], [0.085, 0.01, 0.02], '#1a120c', { k: 0.01 }),
      ...(hat ? [] : [egg([0, 1.79, 0], [0.2, 0.07, 0.2], '#4a3b2a', { k: 0.02 })]),
    ],
    iron: hat ? [put(new CylinderGeometry(0.2, 0.17, 0.46, 18), '#1d1b20', [0, 2.02 + y, 0], [-0.08, 0, 0.06]), put(new CylinderGeometry(0.33, 0.33, 0.03, 20), '#1d1b20', [0, 1.8 + y, 0.01], [-0.08, 0, 0.06])] : [],
    brass: hat ? [put(new CylinderGeometry(0.182, 0.178, 0.07, 18), '#7d2a22', [0, 1.86 + y, 0.005], [-0.08, 0, 0.06])] : [], glow: [],
    wood: [rod([0, 0, -0.05], [0, 1.4 + y, -0.05], 0.045, 0.04, '#5f4526', 6), rod([-0.66, 1.3 + y, 0], [0.66, 1.3 + y, 0], 0.03, 0.03, '#5f4526', 6), ...tuft([0.62, 1.26 + y, 0.12], [0.22, -0.04, 0.05], 9), ...tuft([-0.62, 1.26 + y, 0.12], [-0.22, -0.04, 0.05], 9), ...tuft([0, 0.62, 0], [0, -0.34, 0], 16), ...tuft([0, 1.45 + y, 0.1], [0, -0.16, 0.12], 8)],
    arm: { pivot: [0.6, 1.26 + y, 0.16], wood: [rod([0, -0.7, 0], [0, 0.6, 0.12], 0.024, 0.024, WOOD)], iron: [-0.09, 0, 0.09].map((x) => rod([x, 0.6, 0.12], [x * 1.4, 0.95, 0.2], 0.016, 0.005, '#8b9099', 5)).concat([box([0.22, 0.035, 0.03], '#6a6e76', [0, 0.6, 0.12])]), brass: [], glow: [] },
  };
}

/* ---------- Writing the files ---------- */

await MeshoptSimplifier.ready;
let doc, buffer, materials;

function primitive(kind, data, ratio) {
  const make = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  const uv = new Float32Array((data.position.length / 3) * 2);
  for (let i = 0; i < uv.length / 2; i++) {
    const [x, y, z] = data.position.slice(i * 3, i * 3 + 3), [nx, ny, nz] = data.normal.slice(i * 3, i * 3 + 3).map(Math.abs);
    uv.set(ny > nx && ny > nz ? [x, z] : nx > nz ? [z, y] : [x, y], i * 2);
  }
  const prim = doc.createPrimitive().setMaterial(materials[kind]).setIndices(make('SCALAR', new Uint32Array(data.index)))
    .setAttribute('POSITION', make('VEC3', new Float32Array(data.position))).setAttribute('NORMAL', make('VEC3', new Float32Array(data.normal)))
    .setAttribute('COLOR_0', make('VEC3', new Float32Array(data.color)));
  if (kind !== 'soft') prim.setAttribute('TEXCOORD_0', make('VEC2', uv));
  if (ratio) { weldPrimitive(prim); simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio, error: 0.0025 }); }
  return prim;
}

async function write(file, figures) {
  doc = new Document(); buffer = doc.createBuffer();
  const scene = doc.createScene();
  materials = Object.fromEntries(['soft', 'wood', 'iron', 'brass', 'glow'].map((name) => [name, doc.createMaterial(name)]));
  for (const [name, make] of Object.entries(figures)) {
    const parts = make(), node = doc.createNode(name), body = doc.createMesh(`${name}-body`);
    body.addPrimitive(primitive('soft', sculpt(parts.soft, 0.026), 0.4));
    for (const kind of ['wood', 'iron', 'brass', 'glow']) { const data = hard(parts[kind] ?? []); if (data) body.addPrimitive(primitive(kind, data)); }
    node.addChild(doc.createNode(`${name}-body`).setMesh(body));
    if (parts.arm) {
      const mesh = doc.createMesh(`${name}-arm`);
      for (const kind of ['wood', 'iron', 'brass', 'glow']) { const data = hard(parts.arm[kind]); if (data) mesh.addPrimitive(primitive(kind, data)); }
      node.addChild(doc.createNode(`${name}-arm`).setMesh(mesh).setTranslation(parts.arm.pivot));
    }
    scene.addChild(node);
    console.log(name, body.listPrimitives().reduce((n, p) => n + p.getIndices().getCount() / 3, 0), 'triangles');
  }
  await doc.transform(quantize({ quantizeColor: 8 }));
  const data = await new NodeIO().registerExtensions(KHRONOS_EXTENSIONS).writeBinary(doc);
  await writeFile(`assets/models/standins/${file}.glb`, data);
  console.log(`${file}: ${Math.round(data.length / 1024)} KB`);
}

// Name the files to make, or leave it empty for all: node tools/sculpt-figures.js rebellion
const FILES = { figures: FIGURES, rebellion: REBELLION };
for (const file of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(FILES)) await write(file, FILES[file]);

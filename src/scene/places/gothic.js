// The farm's old bones: black iron and dressed stone, built by nobody anyone remembers, with light still going round in them.
// Lit fronts, spires, furnace stacks, the great mains that carry the light, and stone beasts that keep watch. Each adds to a Pile, and stands off the board.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, IcosahedronGeometry, Matrix4, Path, Shape, SphereGeometry, TorusGeometry } from '../../../vendor/three.js';
import { ROWS } from '../../battle/hex.js';
import { pickFrom } from './pieces.js';

const STONE = ['#5f5d60', '#6d6a68', '#525156'], IRON = '#26282e', RUST = '#4a3226';

const PROPS = new Set(['hay', 'cart', 'trough', 'drystone', 'fence', 'tree', 'crates', 'rack', 'plough', 'barn']);
/**
 * Stands old things all round the board: [name, x, away, turn, size, tint]. `away` counts from the edge of the board: above 0 towards the player, and below 0 beyond the far side.
 * Names are those of relics.glb and of the props. What stands nearest the player should be low, or it hides the last row.
 */
export function strew(pile, list) {
  const edge = ROWS * 0.75 + 0.25;
  for (const [name, x, away, turn = 0, size = 1, tint = 1] of list) pile[PROPS.has(name) ? 'put' : 'relic'](name, x, 0, away < 0 ? away - edge : away + edge, turn, size, ...(PROPS.has(name) ? [] : [tint]));
}

/** A pointed arch, `half` wide each side and `high` to its tip. */
function arch(path, x, y, half, high) {
  const spring = high - half * 1.5;
  path.moveTo(x - half, y);
  path.lineTo(x - half, y + spring);
  path.quadraticCurveTo(x - half, y + spring + half * 0.95, x, y + high);
  path.quadraticCurveTo(x + half, y + spring + half * 0.95, x + half, y + spring);
  path.lineTo(x + half, y);
  path.closePath();
  return path;
}

/** Places shapes about a middle that can be turned: `at` and `turn` are as if it faced the player at 0, 0. */
function about(pile, x, z, turn, k = 1) {
  const c = Math.cos(turn), s = Math.sin(turn);
  return (surface, shape, color, at = [0, 0, 0], own = [0, 0, 0], scale = 1) => {
    const ready = shape.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...own))).rotateY(turn);
    pile.add(surface, ready, color, { at: [x + (at[0] * c + at[2] * s) * k, at[1] * k, z + (at[2] * c - at[0] * s) * k], scale: typeof scale === 'number' ? scale * k : scale.map((v) => v * k) });
  };
}

/** A tower that narrows as it goes up, with a spire, pinnacles and an iron spike. */
export function spire(pile, x, z, high, { wide = 1.2, tones = STONE, light = 'ember', turn = 0, k = 1 } = {}) {
  const put = about(pile, x, z, turn, k), body = high * 0.6;
  put('rock', new BoxGeometry(wide * 1.35, 0.6, wide * 1.35), tones[2], [0, 0.3, 0]);
  for (const [from, to, w] of [[0.5, 0.5, 1], [body * 0.55, body, 0.86]]) { const top = to === 0.5 ? body * 0.58 : to; put('rock', new BoxGeometry(wide * w, top - from + 0.5, wide * w), tones[w === 1 ? 0 : 1], [0, (from + top) / 2, 0]); }
  put('rock', new BoxGeometry(wide * 1.12, 0.16, wide * 1.12), tones[1], [0, body * 0.6, 0]);
  put('rock', new BoxGeometry(wide * 1.08, 0.2, wide * 1.08), tones[1], [0, body + 0.28, 0]);
  put('rock', new ConeGeometry(wide * 0.62, high * 0.42, 4), tones[2], [0, body + 0.3 + high * 0.21, 0], [0, Math.PI / 4, 0]);
  put('iron', new ConeGeometry(0.06, 1.3, 4), IRON, [0, high + 0.7, 0]);
  put('iron', new TorusGeometry(0.2, 0.035, 4, 10), IRON, [0, high + 0.75, 0]);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    put('rock', new ConeGeometry(wide * 0.15, high * 0.17, 4), tones[0], [a * wide * 0.46, body + 0.35 + high * 0.085, b * wide * 0.46], [0, Math.PI / 4, 0]);
    put('rock', new BoxGeometry(wide * 0.28, body * 0.62, wide * 0.28), tones[1], [a * wide * 0.52, body * 0.31, b * wide * 0.52]);
  }
  // A slit with the light showing, and ribs down the face.
  put(light, new BoxGeometry(wide * 0.2, body * 0.36, 0.06), '#ffffff', [0, body * 0.76, wide * 0.44]);
  put(light, new BoxGeometry(wide * 0.16, body * 0.22, 0.06), '#ffffff', [0, body * 0.3, wide * 0.51]);
}

/** The front of something enormous: a great window or door between two spires, with iron tracery and pipes. `door` leaves the way open. */
export function front(pile, x, z, { wide = 7, high = 9, light = 'ember', tones = STONE, door = false, turn = 0, k = 1, towers = true } = {}) {
  const put = about(pile, x, z, turn, k), half = wide / 2, eaves = high * 0.62, face = new Shape();
  face.moveTo(-half, 0); face.lineTo(-half, eaves); face.lineTo(0, high); face.lineTo(half, eaves); face.lineTo(half, 0); face.closePath();
  const main = [half * 0.5, high * 0.66], side = [half * 0.17, high * 0.42], rose = half * 0.2, roseY = high * 0.79;
  face.holes.push(arch(new Path(), 0, door ? 0.01 : high * 0.09, ...main));
  for (const s of [-1, 1]) face.holes.push(arch(new Path(), s * half * 0.77, high * 0.13, ...side));
  const ring = new Path(); ring.absarc(0, roseY, rose, 0, Math.PI * 2); face.holes.push(ring);
  put('rock', new ExtrudeGeometry(face, { depth: 0.7, bevelEnabled: false, curveSegments: 7 }), tones[0], [0, 0, -0.7]);
  // The light behind it, and the iron in front.
  if (!door) put(light, new BoxGeometry(main[0] * 2, main[1], 0.05), '#ffffff', [0, high * 0.09 + main[1] / 2, -0.6]);
  for (const s of [-1, 1]) put(light, new BoxGeometry(side[0] * 2, side[1], 0.05), '#ffffff', [s * half * 0.77, high * 0.13 + side[1] / 2, -0.6]);
  put(light, new CylinderGeometry(rose, rose, 0.05, 12), '#ffffff', [0, roseY, -0.6], [Math.PI / 2, 0, 0]);
  put('iron', new TorusGeometry(rose, 0.07, 4, 16), IRON, [0, roseY, 0]);
  for (let i = 0; i < 4; i++) put('iron', new BoxGeometry(rose * 2, 0.045, 0.06), IRON, [0, roseY, -0.2], [0, 0, (i * Math.PI) / 4]);
  const foot = door ? main[1] * 0.62 : high * 0.09;
  for (const o of [-0.5, 0, 0.5]) put('iron', new BoxGeometry(0.07, high * 0.09 + main[1] * (o ? 0.86 : 0.98) - foot, 0.08), IRON, [o * main[0], (foot + high * 0.09 + main[1] * (o ? 0.86 : 0.98)) / 2, -0.25]);
  for (let y = foot; y < main[1] * 0.86; y += high * 0.11) put('iron', new BoxGeometry(main[0] * 1.96, 0.06, 0.08), IRON, [0, y, -0.25]);
  put('iron', new TorusGeometry(main[0] * 0.36, 0.05, 4, 14), IRON, [0, main[1] * 0.78, -0.2]);
  // Crockets up the gable, and a beast's horns at the top.
  const slope = Math.atan2(high - eaves, half), long = Math.hypot(half, high - eaves);
  for (const s of [-1, 1]) {
    put('rock', new BoxGeometry(long + 0.3, 0.26, 1), tones[1], [s * half * 0.5, (high + eaves) / 2 + 0.06, -0.3], [0, 0, -s * slope]);
    for (let i = 1; i < 6; i++) put('rock', new ConeGeometry(0.13, 0.5, 4), tones[2], [s * half * (i / 6), high - (high - eaves) * (i / 6) + 0.36, -0.25]);
    put('iron', new TorusGeometry(0.62, 0.075, 5, 9, 1.9), IRON, [s * 0.62, high + 0.42, -0.25], [0, 0, s > 0 ? -1.7 : 2.95]);
    // Mains going up the wall.
    for (const o of [0.52, 0.99]) {
      put('iron', new CylinderGeometry(0.1, 0.1, eaves * 1.02, 6), IRON, [s * half * o, eaves * 0.51, 0.16]);
      for (let y = 0.6; y < eaves; y += 1.15) put('iron', new CylinderGeometry(0.16, 0.16, 0.12, 6), RUST, [s * half * o, y, 0.16]);
    }
    if (towers) spire(pile, x + s * (half + 0.75) * k * Math.cos(turn), z - s * (half + 0.75) * k * Math.sin(turn), high * 1.16, { wide: 1.5, tones, light, turn, k });
  }
}

/** A furnace stack: a ribbed iron tower with fire showing in its throat. */
export function stack(pile, x, z, high, { r = 0.8, light = 'ember' } = {}) {
  const iron = (shape, at, color = IRON) => pile.add('iron', shape, color, { at: [x + at[0], at[1], z + at[2]] });
  pile.add('rock', new CylinderGeometry(r * 1.35, r * 1.6, high * 0.16, 8), STONE[0], { at: [x, high * 0.08, z] });
  iron(new CylinderGeometry(r * 0.72, r, high * 0.84, 10, 1, true), [0, high * 0.58, 0], '#33323a');
  for (const y of [0.17, 0.36, 0.55, 0.74, 0.92]) iron(new TorusGeometry(r * (1.05 - y * 0.32), 0.07, 5, 14).rotateX(Math.PI / 2), [0, high * y, 0], RUST);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; iron(new ConeGeometry(0.08, high * 0.17, 4), [Math.cos(a) * r * 0.75, high * 1.05, Math.sin(a) * r * 0.75]); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + 0.94; pile.add(light, new BoxGeometry(0.16, high * 0.13, 0.06), '#ffffff', { at: [x + Math.cos(a) * r * 0.91, high * 0.455, z + Math.sin(a) * r * 0.91], turn: [0, Math.PI / 2 - a, 0] }); }
  pile.add(light, new CylinderGeometry(r * 0.62, r * 0.62, 0.05, 10), '#ffffff', { at: [x, high * 0.97, z] });
}

/** One of the great mains, along the ground: an iron pipe on stone cradles, with slots where the light shows. */
export function main(pile, x0, z0, x1, z1, { r = 0.42, y = 0.5, light = 'glow' } = {}) {
  const long = Math.hypot(x1 - x0, z1 - z0), turn = Math.atan2(x1 - x0, z1 - z0), at = (t, up = y) => [x0 + (x1 - x0) * t, up, z0 + (z1 - z0) * t];
  pile.add('iron', new CylinderGeometry(r, r, long, 9, 1, true).rotateX(Math.PI / 2).rotateY(turn), '#2e2f36', { at: at(0.5) });
  const n = Math.max(1, Math.round(long / 1.7));
  for (let i = 0; i <= n; i++) {
    pile.add('iron', new CylinderGeometry(r * 1.24, r * 1.24, 0.17, 9).rotateX(Math.PI / 2).rotateY(turn), RUST, { at: at(i / n) });
    if (i === n) continue;
    pile.add(light, new BoxGeometry(0.09, 0.05, 0.72).rotateY(turn), light === 'glow' ? '#ffb04a' : '#ffffff', { at: at((i + 0.5) / n, y + r * 0.98) });
    if (i % 2) pile.add('rock', new BoxGeometry(r * 2.8, y, 0.5).rotateY(turn), STONE[1], { at: at((i + 0.5) / n, y / 2 - 0.05) });
  }
}

/** A broken iron rib, as tall as a house, leaning away from the board. `side` is -1 or 1. */
export function rib(pile, x, z, side, { high = 6, bend = 1.15, light = 'glow' } = {}) {
  const r = high / Math.sin(bend) / 1.08;
  pile.add('iron', new TorusGeometry(r, 0.2, 5, 10, bend), '#33323a', { at: [x + side * r * 1.02, -0.2, z], turn: side > 0 ? [0, Math.PI, 0] : [0, 0, 0], scale: [1, 1, 1.6] });
  for (let i = 1; i < 5; i++) { const a = (i / 5) * bend; pile.add(i % 2 ? light : 'iron', new BoxGeometry(0.12, 0.34, 0.5), i % 2 ? '#ffb04a' : RUST, { at: [x + side * r * (1.02 - Math.cos(a) * 0.975), Math.sin(a) * r - 0.2, z], turn: [0, 0, -side * a] }); }
  pile.add('rock', new BoxGeometry(1.1, 0.9, 1.2), STONE[1], { at: [x, 0.3, z] });
}

/** A beast in stone, hooded, sitting up with a light in its lap. It keeps watch over whatever it was put there to watch. */
export function sentinel(pile, x, z, { turn = 0, k = 1, horns = true, light = 'glow', tones = STONE } = {}) {
  const put = about(pile, x, z, turn, k), lamp = light === 'glow' ? '#ffb04a' : '#ffffff';
  put('rock', new BoxGeometry(1.9, 0.5, 1.9), tones[2], [0, 0.25, 0]);
  put('rock', new BoxGeometry(1.55, 1, 1.55), tones[0], [0, 0.95, 0]);
  put('rock', new BoxGeometry(1.8, 0.18, 1.8), tones[1], [0, 1.52, 0]);
  put('rock', new CylinderGeometry(0.42, 0.95, 2.1, 7), tones[0], [0, 2.6, -0.1]);
  put('rock', new SphereGeometry(0.62, 7, 5), tones[0], [0, 3.55, -0.12], [0, 0, 0], [1.1, 0.8, 0.9]);
  for (const s of [-1, 1]) {
    put('rock', new CylinderGeometry(0.16, 0.24, 1.7, 5), tones[1], [s * 0.45, 2.35, 0.5], [0.16, 0, s * 0.08]);
    put('rock', new BoxGeometry(0.3, 0.2, 0.42), tones[2], [s * 0.45, 1.7, 0.72]);
    if (horns) put('iron', new TorusGeometry(0.4, 0.07, 4, 8, 2.2), IRON, [s * 0.5, 4.28, 0], [0, 0, s > 0 ? -1.5 : 2.45]);
  }
  put('rock', new ConeGeometry(0.58, 1.1, 6), tones[1], [0, 4.2, -0.12]); // Its hood.
  put('rock', new BoxGeometry(0.4, 0.42, 0.75), tones[0], [0, 3.88, 0.34], [0.3, 0, 0]);
  put(light, new CylinderGeometry(0.2, 0.15, 0.4, 6), lamp, [0, 2.25, 0.72]);
  put('iron', new ConeGeometry(0.28, 0.25, 6), IRON, [0, 2.58, 0.72]);
}

/** A long torn banner on an iron pole, with the farm's emblem on it. */
export function banner(pile, between, x, z, high, { color = '#4a0f0c', mark = '#a87a35', turn = 0, long = 3 } = {}) {
  const put = about(pile, x, z, turn);
  put('iron', new CylinderGeometry(0.05, 0.08, high, 6), IRON, [0, high / 2, 0]);
  put('iron', new BoxGeometry(1.5, 0.07, 0.07), IRON, [0, high - 0.25, 0.08]);
  put('iron', new ConeGeometry(0.12, 0.7, 4), IRON, [0, high + 0.3, 0]);
  for (let i = 0; i < 5; i++) { const l = long * between(0.72, 1); put('soft', new BoxGeometry(0.262, l, 0.03), color, [(i - 2) * 0.26, high - 0.3 - l / 2, 0.12 + Math.abs(i - 2) * 0.03], [0, (i - 2) * 0.12, 0]); }
  // The Furrow Arch: a pointed arch with a ploughshare hanging in it, and one line of light.
  for (const s of [-1, 1]) { put('brass', new BoxGeometry(0.05, 0.75, 0.03), mark, [s * 0.36, high - 1.65, 0.2]); put('brass', new BoxGeometry(0.05, 0.62, 0.03), mark, [s * 0.19, high - 1.03, 0.2], [0, 0, s * 0.62]); }
  put('iron', new ConeGeometry(0.2, 0.72, 4), '#8d93a0', [0, high - 1.55, 0.2], [Math.PI, 0, 0], [1, 1, 0.3]);
  put('glow', new BoxGeometry(0.035, 0.85, 0.02), '#ffb04a', [0, high - 1.5, 0.29]);
}

/** Chains hung between two points, sagging. */
export function chain(pile, [x0, y0, z0], [x1, y1, z1], { sag = 0.8, link = 0.28 } = {}) {
  const n = Math.round(Math.hypot(x1 - x0, y1 - y0, z1 - z0) / link);
  for (let i = 0; i <= n; i++) { const t = i / n; pile.add('iron', new TorusGeometry(link * 0.42, link * 0.12, 3, 6), '#3a3b42', { at: [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - Math.sin(t * Math.PI) * sag, z0 + (z1 - z0) * t], turn: [i % 2 ? Math.PI / 2 : 0, Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2, 0], scale: [1.5, 1, 1] }); }
}

/** Broken plates, gears and bones of iron, half in the ground. */
export function wreckage(pile, between, x, z, { count = 6, spread = 1 } = {}) {
  for (let i = 0; i < count; i++) {
    const at = [x + between(-spread, spread), between(0, 0.2), z + between(-spread, spread)], turn = [between(-0.6, 0.6), between(0, 3), between(-0.6, 0.6)];
    if (i % 3 === 0) { pile.add('iron', new TorusGeometry(between(0.3, 0.6), 0.1, 4, 12), RUST, { at, turn: [turn[0] + 1.3, turn[1], 0] }); }
    else if (i % 3 === 1) pile.add('iron', new BoxGeometry(between(0.5, 1), 0.07, between(0.4, 0.8)), pickFrom([IRON, RUST, '#3a3b42'], between), { at, turn });
    else pile.add('iron', new IcosahedronGeometry(between(0.15, 0.3), 0), IRON, { at, turn });
  }
}

// Shapes that several places are built from. Each adds to a Pile, so a place still draws in a few calls.
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, TorusGeometry } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';

export const FLOOR = 0.16;
export const pickFrom = (list, between) => list[Math.floor(between(0, list.length))];

/** The sides of every raised hex. Its top is part of the floor. `surface` is 'rock' for dressed blocks, or anything else for one bank. */
export function risers(pile, between, terrain, { tones = ['#8a857b', '#77736c', '#97907f'], surface = 'rock' } = {}) {
  terrain.forEach((kind, cell) => {
    if (kind !== 'step') return;
    const { x, z } = spot(cell);
    if (surface !== 'rock') { pile.add(surface, new CylinderGeometry(0.95, 1.02, 0.56, 6, 1, true), pickFrom(tones, between), { at: [x, 0.295, z] }); return; }
    for (let i = 0; i < 6; i++) { const a = (i + 0.5) * (Math.PI / 3); pile.add('rock', new BoxGeometry(0.94, 0.5, 0.2), tones[(i + cell) % tones.length], { at: [x + Math.sin(a) * 0.745, 0.32, z + Math.cos(a) * 0.745], turn: [0, a, 0] }); }
  });
}

/** A stone chest, panelled like a tomb and strapped with iron. It fills a hex that nothing gets past. */
export function tomb(pile, x, z, { high = 1.3, tones = ['#5f5d60', '#77736c'], lamp: lit = true } = {}) {
  pile.add('rock', new BoxGeometry(1.62, 0.3, 1.4), tones[0], { at: [x, 0.25, z] });
  pile.add('rock', new BoxGeometry(1.36, high - 0.3, 1.12), tones[1], { at: [x, high / 2 + 0.1, z] });
  pile.add('rock', new BoxGeometry(1.62, 0.2, 1.36), tones[0], { at: [x, high + 0.05, z] });
  pile.add('rock', new CylinderGeometry(0.12, 0.5, 1.5, 4).rotateY(Math.PI / 4).rotateZ(Math.PI / 2), tones[1], { at: [x, high + 0.18, z], scale: [1, 0.5, 1.15] });
  for (const o of [-0.45, 0.45]) pile.add('iron', new BoxGeometry(0.09, 0.06, 1.42), '#26282e', { at: [x + o, high + 0.18, z] });
  for (const o of [-0.45, 0, 0.45]) { pile.add('iron', new BoxGeometry(0.24, high * 0.4, 0.05), '#15161b', { at: [x + o, high * 0.48, z + 0.56] }); pile.add('iron', new ConeGeometry(0.17, 0.2, 4).rotateY(Math.PI / 4), '#15161b', { at: [x + o, high * 0.68 + 0.09, z + 0.56], scale: [1, 1, 0.3] }); }
  if (lit) pile.add('glow', new ConeGeometry(0.07, 0.2, 5), '#ffb04a', { at: [x, high + 0.45, z] });
}

/** A round bale, on its side. */
export const bale = (pile, x, y, z, turn = 0) => pile.put('hay', x, y, z, turn);

export function lamp(pile, x, z) {
  pile.add('iron', new CylinderGeometry(0.07, 0.12, 3.2, 6), '#2d2f34', { at: [x, 1.6, z] });
  pile.add('glow', new CylinderGeometry(0.17, 0.12, 0.42, 6), '#ffb04a', { at: [x, 3.42, z] });
  pile.add('iron', new ConeGeometry(0.34, 0.4, 6), '#2d2f34', { at: [x, 3.84, z] });
  pile.add('iron', new CylinderGeometry(0.24, 0.18, 0.09, 6), '#2d2f34', { at: [x, 3.2, z] });
  pile.lamps.push([x, 3.42, z]);
}

/** A fire in an iron basket on a post. The flames themselves come from weather.js. */
export function basket(pile, x, z, high) {
  const iron = (shape, at, turn) => pile.add('iron', shape, '#2f3136', { at: [x + at[0], at[1], z + at[2]], turn });
  iron(new CylinderGeometry(0.32, 0.42, 0.18, 8), [0, 0.09, 0]);
  iron(new CylinderGeometry(0.06, 0.09, high, 8), [0, high / 2, 0]);
  for (const y of [0.9, 1.8]) iron(new TorusGeometry(0.1, 0.035, 5, 10), [0, y, 0], [Math.PI / 2, 0, 0]);
  iron(new CylinderGeometry(0.3, 0.12, 0.14, 8), [0, high + 0.05, 0]);
  for (const [y, r] of [[high + 0.18, 0.31], [high + 0.5, 0.4]]) iron(new TorusGeometry(r, 0.028, 5, 14), [0, y, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; iron(new ConeGeometry(0.035, 0.72, 4), [Math.cos(a) * 0.37, high + 0.42, Math.sin(a) * 0.37], [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22]); }
  for (let i = 0; i < 7; i++) pile.add('glow', new IcosahedronGeometry(0.11, 0), '#ffb04a', { at: [x + Math.cos(i * 0.9) * 0.16, high + 0.18, z + Math.sin(i * 0.9) * 0.16], turn: [i, i, 0] });
  pile.fires.push([x, high + 0.45, z]);
}

const shades = new Map();
/** A darker or a lighter version of a colour. */
const shade = (tone, k) => { const key = tone + k; if (!shades.has(key)) shades.set(key, `#${new Color(tone).multiplyScalar(k).getHexString()}`); return shades.get(key); };

/** Blades of grass, or stubble in another colour. They bend in the wind. */
export function tufts(pile, between, x, z, { count = 5, spread = 0.75, color = '#5d6b38', tall = 0.34, y = FLOOR } = {}) {
  const root = shade(color, 0.35), tip = shade(color, 1.5);
  for (let i = 0; i < count; i++) { const a = between(0, 6.3), r = between(0.1, spread); pile.plants.tuft(between, x + Math.cos(a) * r, y - 0.02, z + Math.sin(a) * r, { count: 3, tall, spread: 0.07, root, tip }); }
}

/** A thorny hedge, from one point to another. */
export function hedge(pile, between, x0, z0, x1, z1, { high = 1.25, thick = 0.62, count = 84, tones = {} } = {}) {
  const far = Math.hypot(x1 - x0, z1 - z0), steps = Math.max(1, Math.round(far / 0.7));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, h = high * between(0.8, 1.1);
    const x = x0 + (x1 - x0) * t + between(-0.1, 0.1), z = z0 + (z1 - z0) * t + between(-0.1, 0.1);
    pile.add('mud', new IcosahedronGeometry(1, 0), '#1f2a16', { at: [x, h * 0.45, z], turn: [between(0, 3), between(0, 3), 0], scale: [thick * 0.85, h * 0.5, thick * 0.85] });
    pile.plants.clump(between, x, h * 0.46, z, [thick, h * 0.56, thick], { count, leaf: 0.15, ...tones });
    if (between(0, 1) < 0.4) pile.add('wood', new CylinderGeometry(0.02, 0.035, h * 0.8, 4), '#4a3a2a', { at: [x0 + (x1 - x0) * t, h * 0.95, z0 + (z1 - z0) * t], turn: [between(-0.6, 0.6), 0, between(-0.6, 0.6)] });
  }
}

export function stones(pile, between, x, z, { count = 7, size = [0.1, 0.24], spread = 0.72, color = '#6e6a62', y = 0.1 } = {}) {
  for (let i = 0; i < count; i++) {
    const a = between(0, 6.3), r = between(0.15, spread);
    pile.add('stone', new IcosahedronGeometry(between(...size), 0), color, { at: [x + Math.cos(a) * r, y, z + Math.sin(a) * r], turn: [a, r, 0], scale: [1, 0.65, 1] });
  }
}

/** A run of coursed stone wall with a ragged top. */
export function wall(pile, between, x0, z0, x1, z1, height, { tones = ['#6a655d', '#5b5853', '#756d61'], thick = 0.7, posts = true } = {}) {
  const length = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0);
  const along = (t) => [x0 + ((x1 - x0) * t) / length, z0 + ((z1 - z0) * t) / length];
  for (let y = 0, course = 0; y < height; y += 0.62, course++) {
    for (let t = course % 2 ? 0.55 : 0; t < length;) {
      const w = Math.min(between(0.9, 1.5), length - t);
      if (w > 0.2 && !(y + 0.62 >= height && between(0, 1) < 0.22)) {
        const [x, z] = along(t + w / 2);
        pile.add('stone', new BoxGeometry(w - 0.06, 0.57, thick + between(-0.08, 0.08)), pickFrom(tones, between), { at: [x, y + 0.3, z], turn: [0, turn, 0] });
      }
      t += w;
    }
  }
  if (!posts) return;
  for (const t of [0, length]) {
    const [x, z] = along(t);
    pile.add('stone', new BoxGeometry(1.05, height + 0.7, 1.05), '#67625a', { at: [x, (height + 0.7) / 2, z], turn: [0, turn, 0] });
    pile.add('stone', new ConeGeometry(0.86, 0.9, 4), '#55524e', { at: [x, height + 1.15, z], turn: [0, turn + Math.PI / 4, 0] });
  }
}

export function wheel(pile, x, y, z, { r = 0.7, turn = [0, 0, 0], surface = 'wood' } = {}) {
  pile.add(surface, new TorusGeometry(r, 0.08, 5, 16), '#4d3820', { at: [x, y, z], turn });
  for (let k = 0; k < 4; k++) pile.add(surface, new BoxGeometry(r * 1.95, 0.08, 0.06), '#6a4c2a', { at: [x, y, z], turn: [turn[0], turn[1], turn[2] + (k * Math.PI) / 4] });
  pile.add('iron', new CylinderGeometry(0.13, 0.13, 0.2, 8), '#33353a', { at: [x, y, z], turn: [turn[0] + Math.PI / 2, turn[1], turn[2]] });
}

// Shapes that several places are built from. Each adds to a Pile, so a place still draws in a few calls.
import { BoxGeometry, ConeGeometry, CylinderGeometry, IcosahedronGeometry, OctahedronGeometry, PlaneGeometry, TorusGeometry } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';

export const FLOOR = 0.16;
export const pickFrom = (list, between) => list[Math.floor(between(0, list.length))];

export function land(pile, color, y = -0.02) {
  pile.add('mud', new PlaneGeometry(90, 90, 26, 26), color, { turn: [-Math.PI / 2, 0, 0], at: [0, y, -14] });
}

/** Lays the board. `tones` colours each hex, and `lie` can treat a hex its own way by returning true. */
export function board(pile, between, terrain, { tones, surface = 'stone', rise = '#958c7c', riseSurface = surface, rough = '#4a3b2b', lie = () => false }) {
  const slab = new CylinderGeometry(0.93, 0.98, 0.18, 6);
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), turn = [between(-0.012, 0.012), 0, between(-0.012, 0.012)];
    if (lie(cell, kind, x, z)) return;
    if (kind === 'step') pile.add(riseSurface, new CylinderGeometry(0.94, 0.98, 0.6, 6), rise, { at: [x, 0.28, z] });
    else if (kind === 'rough') pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.1, 6), rough, { at: [x, 0.04, z] });
    else pile.add(surface, slab, pickFrom(tones, between), { at: [x, 0.07 + between(-0.02, 0.02), z], turn });
  });
}

export function bale(pile, x, y, z, turn = 0) {
  pile.add('hay', new BoxGeometry(1.7, 0.85, 1), '#c79a45', { at: [x, y + 0.42, z], turn: [0, turn, 0] });
  for (const o of [-0.45, 0.45]) pile.add('wood', new BoxGeometry(0.06, 0.89, 1.04), '#5a4326', { at: [x + Math.cos(turn) * o, y + 0.42, z - Math.sin(turn) * o], turn: [0, turn, 0] });
}

export function lamp(pile, x, z) {
  pile.add('iron', new CylinderGeometry(0.07, 0.12, 3.2, 6), '#2d2f34', { at: [x, 1.6, z] });
  pile.add('glow', new CylinderGeometry(0.17, 0.12, 0.42, 6), '#ffb04a', { at: [x, 3.42, z] });
  pile.add('iron', new ConeGeometry(0.34, 0.4, 6), '#2d2f34', { at: [x, 3.84, z] });
  pile.add('iron', new CylinderGeometry(0.24, 0.18, 0.09, 6), '#2d2f34', { at: [x, 3.2, z] });
}

/** Blades of grass, or stubble in another colour. */
export function tufts(pile, between, x, z, { count = 5, spread = 0.75, color = '#5d6b38', tall = 0.34, y = FLOOR } = {}) {
  for (let i = 0; i < count; i++) {
    const a = between(0, 6.3), r = between(0.1, spread), h = between(0.6, 1) * tall;
    pile.add('far', new ConeGeometry(0.05, h, 3), color, { at: [x + Math.cos(a) * r, y + h / 2 - 0.03, z + Math.sin(a) * r], turn: [between(-0.35, 0.35), a, between(-0.35, 0.35)] });
  }
}

/** A thorny hedge, from one point to another. */
export function hedge(pile, between, x0, z0, x1, z1, { high = 1.25, thick = 0.62 } = {}) {
  const far = Math.hypot(x1 - x0, z1 - z0), steps = Math.max(1, Math.round(far / 0.62));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, h = high * between(0.8, 1.1);
    const x = x0 + (x1 - x0) * t + between(-0.1, 0.1), z = z0 + (z1 - z0) * t + between(-0.1, 0.1);
    pile.add('mud', new IcosahedronGeometry(1, 0), '#2a3520', { at: [x, h * 0.45, z], turn: [between(0, 3), between(0, 3), 0], scale: [thick * 0.8, h * 0.52, thick * 0.8] });
    // Leaves: small clumps over the top and sides, paler where the sky would reach them.
    for (let n = 0; n < 13; n++) {
      const a = between(0, 6.3), up = between(0.05, 1), out = thick * Math.sqrt(1 - up * up * 0.75);
      const tone = pickFrom(up > 0.6 ? ['#7b9150', '#8b9c56', '#6d8649'] : ['#4c6336', '#57703d', '#435a32'], between);
      pile.add('hay', new OctahedronGeometry(between(0.17, 0.3), 0), tone, { at: [x + Math.cos(a) * out, h * (0.12 + up * 0.88), z + Math.sin(a) * out], turn: [a, up * 5, n], scale: [1.25, 0.75, 1] });
    }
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

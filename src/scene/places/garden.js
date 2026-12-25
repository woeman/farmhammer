// The farmhouse garden, just after sunrise: a porch with a white door, clipped hedges, and furniture nobody wanted to buy.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_DEED } from '../../missions/the-deed.js';
import { banner, main, sentinel, spire, strew } from './gothic.js';
import { FLOOR, hedge, pickFrom, risers, stones, tufts, wall } from './pieces.js';
import { setUp } from './setting.js';
import { Pile, backdrop } from '../yard.js';
import { SNOW } from './winter.js';

const WHITE = '#e9e2d2';

/** `snow` is the same garden on the morning after the longest night, with a lamp in the window and nothing for sale. */
export function buildGarden(kit, { snow = false } = {}) {
  const root = new Group(), pile = new Pile(), random = seeded(88), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_DEED, middle = spot(3).x;
  risers(pile, between, terrain);
  terrain.forEach((kind, cell) => {
    if (kind !== 'rough') return;
    // A flower bed nobody has weeded.
    const { x, z } = spot(cell);
    tufts(pile, between, x, z, { count: 8, tall: 0.5, y: 0.08, ...(snow && { color: '#8d8566' }) });
    if (!snow) for (let i = 0; i < 9; i++) { const a = between(0, 6.3), r = between(0.1, 0.75); pile.add('hay', new IcosahedronGeometry(0.1, 0), pickFrom(['#a81f1c', '#c9503a', '#d8cfe0'], between), { at: [x + Math.cos(a) * r, between(0.4, 0.58), z + Math.sin(a) * r] }); }
  });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), [, row] = colRow(cell);
    if (kind === 'bale') { if (!snow) furniture(pile, x, z, cell); }
    else if (kind === 'wall' && row < 2) { if (row === 1) urn(pile, x, z, between); else clipped(pile, between, x, z, 1.1); }
    else if (kind === 'wall') clipped(pile, between, x, z, 1.7);
    else if (kind === 'open' && colRow(cell)[0] !== 3) tufts(pile, between, x, z, { count: snow ? 2 : 4, tall: 0.2, color: snow ? SNOW.tuft : '#7b9150' });
    if (snow && kind === 'wall' && row > 1) pile.add('soft', new BoxGeometry(1.56, 0.14, 1.26), SNOW.cap, { at: [x, 1.76, z] });
  });
  if (snow) for (const s of [-1, 1]) pile.add('glow', new BoxGeometry(0.5, 0.75, 0.06), '#ffb04a', { at: [middle + s * 1.9, 5.3, -9.2] });

  house(kit, root, pile, middle);
  for (const s of [-1, 1]) {
    wall(pile, between, s * 7.8, -6.6, s * 7.8, 7.4, 1.3, { tones: ['#8a6a58', '#7d5c4b', '#946f5b'], posts: false });
    for (const z of [-6.8, 7.6]) { pile.add('stone', new BoxGeometry(0.95, 2, 0.95), '#8a7565', { at: [s * 7.8, 1, z] }); pile.add('stone', new SphereGeometry(0.42, 10, 8), '#a79c86', { at: [s * 7.8, 2.35, z] }); }
    hedge(pile, between, s * 9.4, -4, s * 9.4, 6, { high: 1.5 });
    pile.put('tree', s * 11.5, 0, -5 - s * 2, s * 1.4, 0.9);
  }
  pile.put('crates', -6.6, 0, -4.4, 0.7, 0.75);
  pile.put('cart', 6.4, 0, 9.4, 1.2, 0.8);
  stones(pile, between, 6.7, -5.2, { count: 5, size: [0.1, 0.24] });
  // The Thrales liked to be looked at: pipes from the old mains up both sides of the house, and stone beasts made to bow to it.
  for (const s of [-1, 1]) { spire(pile, middle + s * 6.4, -10.6, 11, { wide: 1.7 }); sentinel(pile, s * 6.9, -5.6, { turn: -s * 0.8, k: 0.8, horns: false }); main(pile, s * 9.2, -9, s * 9.2, 9, { r: 0.45, y: 0.6 }); banner(pile, between, middle + s * 4.3, -8.2, 6.4, { long: 3.4 }); }
  strew(pile, [['well', -4.3, 2.2, 0.4], ['tracery', -8.6, -1, 1, 0.8], ['tracery', 8.8, -1.4, -1, 0.8], ['rootree', 5.4, 3, 0.5, 0.55], ['graves', -8.4, 1, 0.8, 0.8]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: snow ? 'snow' : { is: 'grass', colors: ['#1f3324', '#3d5230'] }, tile: snow ? { is: 'snow', colors: ['#566074', '#8590a4'] } : { is: 'grass', colors: ['#35502f', '#587040'] }, other: { is: 'gravel', colors: snow ? ['#6d7280', '#8f94a0'] : ['#7a6a58', '#a08c70'] },
      cover: (cell, kind, col, row) => (col === 3 && row > 1 && kind === 'open' ? 'other' : 'tile'), joint: 0.9, frames: 0.35, wet: 0.35, glitter: snow ? 1 : 0, dapple: snow ? 0 : 0.5, windows: snow ? [[middle, -6.2, 1.4, 6]] : [], windowColors: ['#ffa552', '#ffa552'],
      places: { other: [[middle, 10, 1.6, 5, 1]], dark: [[middle, -7.6, 6, 1.5, 0.6], [-8, 0, 1.4, 9, 0.5], [8, 0, 1.4, 9, 0.5]] } },
    mist: snow ? 0.4 : 0.5, drift: snow ? ['snow'] : ['petals', 'pollen'], rays: snow ? null : { places: [[-3.6, -2, 1.6], [0.6, 1.6, 1.9], [4, -3.4, 1.5]], from: [0.4, 0.62, -0.55], color: '#ff9a58', strength: 0.13 }, halos: [-1, 1].map((s) => [middle + s * 1.35, 2.5, -6.85, 1.5]),
  });
  root.add(...backdrop(kit, between, { day: true }));
  const wallAt = spot(cellAt(6, 4)).z;
  return {
    root,
    lights: { sun: snow ? [9, 12, 8] : [8, 11, -13], shed: new Vector3(middle, 2.6, -5.6), lamps: [new Vector3(-4.6, 2.6, -6.2), new Vector3(4, 2.6, -6.2)] },
    // Over the garden wall. The last `beyond` points are on the far side of it.
    wild: { herd: ['goose', 'goose', 'goose', 'hen', 'hen', 'dog'], birds: { kind: 'doves', count: 12 } },
    exits: [{ cell: cellAt(6, 4), points: [[6.5, wallAt], [7.8, wallAt, 1.3], [9, wallAt - 0.4], [16, wallAt - 3], [34, wallAt - 12]] }],
    beyond: 4,
    air: snow ? { sky: ['#1a2440', '#5a6484', '#d8a088'], clouds: 1, stars: 0, moon: ['#b8c8f0', 2.3], rim: ['#ffb070', 2.2], fill: ['#7f90bc', '#5a5a6c', 0.95], fog: '#525c78', finish: { haze: 1.3, light: 1.2, contrast: 1.18, color: 1.05, shade: '#04060e', glow: 0.7 } }
      : { sky: ['#1a1c3c', '#a0405a', '#ffb070'], clouds: 1, rift: 0.3, stars: 0, moon: ['#ffa878', 4.6], rim: ['#8fb0f0', 2.2], fill: ['#7a78a8', '#4a3a2c', 1.25], fog: '#5c3044', finish: { haze: 1.3, light: 1.3, contrast: 1.2, color: 1.05, shade: '#0a0410', glow: 0.75 } },
  };
}

/** The house, with a wide porch and a white door on the front of it. */
function house(kit, root, pile, x) {
  const model = kit.piece('house', 'farmhouse');
  model.position.set(x, 0, -12.4);
  root.add(model);
  const z = -7.35;
  pile.add('stone', new BoxGeometry(6.6, 0.58, 1.7), '#a89d88', { at: [x, 0.29, z] });
  pile.add('wood', new BoxGeometry(1.5, 2.9, 0.12), WHITE, { at: [x, 2, z - 0.72] });
  for (const [px, py] of [[-0.34, 2.7], [0.34, 2.7], [-0.34, 1.5], [0.34, 1.5]]) pile.add('wood', new BoxGeometry(0.46, 0.8, 0.05), '#cfc6b2', { at: [x + px, py, z - 0.64] });
  pile.add('brass', new SphereGeometry(0.08, 8, 6), '#d8a855', { at: [x + 0.55, 1.95, z - 0.58] });
  pile.add('stone', new BoxGeometry(2.1, 3.3, 0.1), '#b3a994', { at: [x, 2.1, z - 0.82] });
  for (const s of [-1, 1]) {
    for (const o of [1.35, 3.05]) pile.add('wood', new CylinderGeometry(0.13, 0.16, 3.1, 10), WHITE, { at: [x + s * o, 2.1, z + 0.25] });
    pile.add('glow', new CylinderGeometry(0.13, 0.1, 0.32, 6), '#ffb04a', { at: [x + s * 1.35, 2.5, z + 0.5] });
  }
  pile.add('wood', new BoxGeometry(7, 0.24, 1.5), WHITE, { at: [x, 3.75, z - 0.1] });
  pile.add('stone', new BoxGeometry(7.2, 0.14, 1.7), '#4d4a47', { at: [x, 3.95, z - 0.15], turn: [0.12, 0, 0] });
}

/** A box hedge, cut square by somebody paid to do it. */
function clipped(pile, between, x, z, high) {
  pile.add('mud', new BoxGeometry(1.42, high, 1.12), '#1d2a18', { at: [x, high / 2, z] });
  const { plants } = pile, tones = (top) => pickFrom(top ? ['#5c7034', '#6d8240', '#4f6430'] : ['#26351d', '#31431f', '#3a4d26'], between);
  for (let i = 0; i < 150; i++) {
    const top = i % 3 === 0, side = between(0, 1) < 0.6, s = i % 2 ? 1 : -1;
    const at = top ? [x + between(-0.74, 0.74), high, z + between(-0.58, 0.58)] : side ? [x + between(-0.74, 0.74), between(0.1, high), z + 0.57] : [x + s * 0.72, between(0.1, high), z + between(-0.58, 0.58)];
    const n = top ? [0, 1, 0] : side ? [0, 0.3, 1] : [s, 0.3, 0], a = between(0, 6.3), r = between(0.1, 0.18), tone = tones(top);
    const p = (k, lift) => { const u = Math.cos(a + k) * r, v = Math.sin(a + k) * r; return top ? [at[0] + u, at[1] + lift, at[2] + v] : side ? [at[0] + u, at[1] + v, at[2] + lift] : [at[0] + s * lift, at[1] + v, at[2] + u]; };
    plants.triangle([p(0, 0.12), p(2.2, 0), p(4.1, 0)], n, [tone, tone, tone], [0.02, 0, 0]);
  }
  pile.add('hay', new SphereGeometry(0.42, 9, 7), '#6d8649', { at: [x, high + 0.36, z] });
}

function urn(pile, x, z, between) {
  pile.add('stone', new CylinderGeometry(0.42, 0.5, 0.5, 8), '#a79c86', { at: [x, 0.35, z] });
  pile.add('stone', new CylinderGeometry(0.62, 0.34, 0.7, 12), '#b3a994', { at: [x, 0.95, z] });
  for (let i = 0; i < 12; i++) { const a = between(0, 6.3), r = between(0, 0.5); pile.add('hay', new ConeGeometry(0.12, 0.6, 4), i % 3 ? '#5a6a38' : '#c9503a', { at: [x + Math.cos(a) * r, 1.5, z + Math.sin(a) * r], turn: [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5] }); }
}

/** A crate that did not sell, with a clock or a chair sticking out of it. */
function furniture(pile, x, z, cell) {
  const turn = (cell % 3) * 0.18 - 0.16;
  pile.add('wood', new BoxGeometry(1.3, 0.85, 1.05), '#8a6a42', { at: [x, FLOOR + 0.42, z], turn: [0, turn, 0] });
  for (const y of [0.14, 0.72]) pile.add('wood', new BoxGeometry(1.38, 0.13, 1.13), '#5f4526', { at: [x, FLOOR + y, z], turn: [0, turn, 0] });
  if (cell % 2) {
    // A tall clock, stopped.
    pile.add('wood', new BoxGeometry(0.46, 1.1, 0.34), '#5a2f1c', { at: [x - 0.2, FLOOR + 1.3, z], turn: [0, turn, 0.1] });
    pile.add('wood', new BoxGeometry(0.58, 0.55, 0.42), '#6b3a22', { at: [x - 0.28, FLOOR + 2.05, z], turn: [0, turn, 0.1] });
    pile.add('soft', new CylinderGeometry(0.2, 0.2, 0.04, 16), '#efe3c2', { at: [x - 0.28, FLOOR + 2.06, z + 0.23], turn: [Math.PI / 2, 0, -turn] });
    pile.add('brass', new SphereGeometry(0.07, 8, 6), '#d8a855', { at: [x - 0.3, FLOOR + 2.4, z] });
    pile.add('brass', new CylinderGeometry(0.16, 0.2, 0.3, 10), '#b98a3e', { at: [x + 0.35, FLOOR + 1, z + 0.1] });
  } else {
    // A chair on its back.
    pile.add('wood', new BoxGeometry(0.7, 0.1, 0.62), '#7a2f26', { at: [x + 0.05, FLOOR + 1.15, z], turn: [0.3, turn, 0.4] });
    for (const o of [-0.26, 0.26]) pile.add('wood', new BoxGeometry(0.08, 1.05, 0.08), '#6b3a22', { at: [x - 0.24, FLOOR + 1.45, z + o], turn: [0, turn, 0.4] });
    for (const y of [1.5, 1.8]) pile.add('wood', new BoxGeometry(0.07, 0.12, 0.6), '#6b3a22', { at: [x - 0.16 - y * 0.12, FLOOR + y, z], turn: [0, turn, 0.4] });
  }
}

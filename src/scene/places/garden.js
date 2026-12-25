// The farmhouse garden, just after sunrise: a porch with a white door, clipped hedges, and furniture nobody wanted to buy.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, colRow, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { THE_DEED } from '../../missions/the-deed.js';
import { FLOOR, board, hedge, land, pickFrom, stones, tufts, wall } from './pieces.js';
import { Pile, backdrop } from '../yard.js';
import { SNOW, snowfall } from './winter.js';

const WHITE = '#e9e2d2';

/** `snow` is the same garden on the morning after the longest night, with a lamp in the window and nothing for sale. */
export function buildGarden(kit, { snow = false } = {}) {
  const root = new Group(), pile = new Pile(), random = seeded(88), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_DEED, middle = spot(3).x;
  land(pile, snow ? '#76839a' : '#3c4a2b', -0.02, snow ? 'snow' : 'mud');
  board(pile, between, terrain, {
    tones: snow ? SNOW.tones : ['#6d8049', '#647742', '#758850', '#5d7040'], surface: snow ? 'snow' : 'mud', rise: '#b3a994', riseSurface: 'stone',
    lie(cell, kind, x, z) {
      const [col, row] = colRow(cell);
      if (kind === 'rough') {
        // A flower bed nobody has weeded.
        pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.12, 6), '#4a3322', { at: [x, 0.04, z] });
        tufts(pile, between, x, z, { count: 8, tall: 0.5, y: 0.08, ...(snow && { color: '#8d8566' }) });
        if (snow) return true;
        for (let i = 0; i < 9; i++) { const a = between(0, 6.3), r = between(0.1, 0.75); pile.add('hay', new IcosahedronGeometry(0.1, 0), pickFrom(['#c9503a', '#e0b95a', '#d8cfe0'], between), { at: [x + Math.cos(a) * r, between(0.4, 0.58), z + Math.sin(a) * r] }); }
        return true;
      }
      // A gravel path runs down the middle to the gate.
      if (kind === 'step' || col !== 3 || row < 2) return false;
      pile.add('stone', new CylinderGeometry(0.93, 0.98, 0.18, 6), pickFrom(snow ? ['#aeb0b2', '#a3a5a9'] : ['#a79c86', '#9c917c', '#b0a58f'], between), { at: [x, 0.07, z] });
      return true;
    },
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
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { day: true }));
  const flurry = snow ? snowfall(random, { count: 220 }) : null;
  if (flurry) root.add(flurry.flakes);
  const wallAt = spot(cellAt(6, 4)).z;
  return {
    root,
    lights: { shed: new Vector3(middle, 2.6, -5.6), lamps: [new Vector3(-4.6, 2.6, -6.2), new Vector3(4, 2.6, -6.2)] },
    // Over the garden wall. The last `beyond` points are on the far side of it.
    exits: [{ cell: cellAt(6, 4), points: [[6.5, wallAt], [7.8, wallAt, 1.3], [9, wallAt - 0.4], [16, wallAt - 3], [34, wallAt - 12]] }],
    beyond: 4,
    ...(snow && { tick: flurry.fall }),
    air: snow ? { sky: ['#7d92b4', '#b9bccb', '#e8d2bd'], stars: 0, moon: ['#e6e8f2', 2.6], rim: ['#ffd3a0', 1.6], fill: ['#b9c4dc', '#83848e', 1.1], fog: '#a4a9b8' } : { sky: ['#5f7fb0', '#e8b48e', '#ffdca4'], stars: 0, moon: ['#ffdcae', 3.6], rim: ['#ffbe70', 3], fill: ['#b9c4dc', '#6a6040', 1.5], fog: '#b69478' },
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
  pile.add('mud', new BoxGeometry(1.5, high, 1.2), '#33452a', { at: [x, high / 2, z] });
  for (let i = 0; i < 90; i++) {
    const top = i % 3 === 0, side = between(0, 1) < 0.6;
    const at = top ? [x + between(-0.75, 0.75), high, z + between(-0.6, 0.6)] : side ? [x + between(-0.75, 0.75), between(0.1, high), z + 0.6] : [x + (i % 2 ? 0.75 : -0.75), between(0.1, high), z + between(-0.6, 0.6)];
    pile.add('hay', new IcosahedronGeometry(between(0.09, 0.15), 0), pickFrom(top ? ['#7b9150', '#8b9c56', '#6d8649'] : ['#4c6336', '#57703d', '#435a32'], between), { at, turn: [i, i * 2, 0] });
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

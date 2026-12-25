// The old road through the wood, in the cold before a thaw. Four iron posts stand along it, and it gets lighter with every one that is lit.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { POSTS, THE_AMBER_WOOD } from '../../missions/the-amber-wood.js';
import { Pile, backdrop } from '../yard.js';
import { fir } from './millhill.js';
import { FLOOR, board, land, pickFrom, stones, tufts } from './pieces.js';

const LEAVES = ['#6b4a2c', '#7d5530', '#594028', '#8a6236'], MOSS = ['#4b5638', '#525c3c', '#444f35', '#57603f'], ROAD = ['#7a7264', '#6f685c', '#857c6c'];
/** The hexes the old road goes over, from the hollow to the top of the wood. */
const OLD_ROAD = new Set([[3, 8], [3, 7], [2, 6], [3, 6], [3, 5], [4, 5], [4, 4], [3, 4], [2, 4], [2, 3], [3, 3], [2, 2], [3, 2], [3, 1], [3, 0], [2, 0]].map((at) => cellAt(...at)));

export function buildAmberWood(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(305), between = (a, b) => a + random() * (b - a);
  const { terrain } = THE_AMBER_WOOD;
  land(pile, '#2f3527');
  board(pile, between, terrain, {
    surface: 'mud', tones: MOSS, rough: '#3a3226',
    lie(cell, kind, x, z) {
      if (!OLD_ROAD.has(cell) || kind === 'rough') return false;
      pile.add('stone', new CylinderGeometry(0.93, 0.98, 0.18, 6), pickFrom(ROAD, between), { at: [x, 0.07 + between(-0.02, 0.02), z], turn: [between(-0.015, 0.015), 0, between(-0.015, 0.015)] });
      return true;
    },
  });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'wall') { trunk(pile, between, x, z); return; }
    if (kind === 'rough') { bramble(pile, between, x, z); return; }
    fallen(pile, between, x, z, OLD_ROAD.has(cell) ? 5 : 11);
    if (!OLD_ROAD.has(cell)) tufts(pile, between, x, z, { count: 4, color: '#76804e', tall: 0.28 });
  });
  // The wood itself, thick on both sides and behind, and open towards the player.
  for (let i = 0; i < 34; i++) {
    const side = i % 2 ? 1 : -1, z = between(-13, 9), x = side * between(z < -8 ? 0.8 : 8.2, 14);
    if (z < -7.6 || Math.abs(x) > 8) { if (i % 3) fir(pile, x, z, between(4.2, 6.8), between, false); else bare(pile, between, x, z, between(4.6, 6.5)); }
  }
  for (let i = 0; i < 60; i++) fallen(pile, between, (i % 2 ? 1 : -1) * between(6.7, 9), between(-8, 9), 3, 0);
  for (const [x, z] of [[-7.2, 5.6], [7.3, -2.6], [-7.4, -4.8]]) stones(pile, between, x, z, { count: 6, size: [0.25, 0.55], color: '#6d7064' });
  // A log to sit on.
  pile.add('wood', new CylinderGeometry(0.34, 0.38, 2.6, 9), '#5a4632', { at: [-6.9, 0.3, 7.2], turn: [Math.PI / 2, 0, 0.3] });
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { mill: false }));

  // The fire is only there in scenes, when everyone is sitting round it.
  const fire = new Group(), logs = new Pile(), at = { x: 1.1, z: spot(cellAt(3, 8)).z + 0.5 };
  for (let i = 0; i < 5; i++) logs.add('wood', new CylinderGeometry(0.07, 0.09, 1, 6), '#3a2a1e', { at: [at.x, 0.27, at.z], turn: [1.15, i * 1.26, 0] });
  for (let i = 0; i < 9; i++) logs.add('stone', new IcosahedronGeometry(0.15, 0), '#6d6a62', { at: [at.x + Math.cos(i * 0.7) * 0.66, 0.22, at.z + Math.sin(i * 0.7) * 0.66] });
  logs.build(kit, fire);
  const tongues = [[0, 0.62, 0.26], [0.16, 0.5, 0.17], [-0.17, 0.48, 0.18]].map(([dx, y, r]) => { const flame = kit.surface('glow', new ConeGeometry(r, r * 3.2, 7)); flame.position.set(at.x + dx, y, at.z); fire.add(flame); return flame; });
  root.add(fire);
  const [a, b] = [spot(POSTS[0]), spot(POSTS[1])];
  return {
    root,
    lights: { shed: new Vector3(at.x, 2, at.z + 0.6), lamps: [new Vector3(a.x, 3, a.z + 0.3), new Vector3(b.x, 3, b.z + 0.3)] },
    exits: [{ cell: cellAt(3, 0), points: [[spot(3).x, -8.4], [0.4, -13], [-2, -24]] }, { cell: cellAt(2, 0), points: [[spot(2).x, -8.4], [-1, -13], [-4, -24]] }],
    wayOut: [[spot(3).x, -8.4], [0.4, -13], [-2, -24]],
    air: { sky: ['#0b1322', '#1c2a3a', '#33404a'], stars: 0.7, moon: ['#b0c6f2', 3], rim: ['#8fb0d8', 1.3], fill: ['#7f97c0', '#4a4a3a', 1.2], fog: '#1a2630' },
    // Each post lights the road a little more.
    warmer: { sky: ['#1c2136', '#4d3d42', '#b0713e'], moon: ['#ffdcae', 3.6], rim: ['#ffb056', 3.4], fill: ['#c0a890', '#8a6338', 1.55], fog: '#4a3a30' },
    warmth: ({ goal, over }) => (over === 'won' ? 1 : (goal?.lit?.length ?? 0) * 0.2),
    dress(state) { fire.visible = Boolean(state.scene); },
    tick(dt, time) { if (fire.visible) tongues.forEach((flame, i) => { flame.scale.set(1 + 0.12 * Math.sin(time * 9 + i), 1 + 0.25 * Math.sin(time * 11 + i * 2), 1); }); },
  };
}

function fallen(pile, between, x, z, count, y = FLOOR) {
  for (let i = 0; i < count; i++) {
    const a = between(0, 6.3), r = between(0.1, 0.85);
    pile.add('far', new CylinderGeometry(0.075, 0.075, 0.012, 5), pickFrom(LEAVES, between), { at: [x + Math.cos(a) * r, y + 0.012, z + Math.sin(a) * r], turn: [between(-0.25, 0.25), a, between(-0.25, 0.25)], scale: [1.5, 1, 0.8] });
  }
}

/** An old oak, broken off above head height so that nobody is lost behind it. */
function trunk(pile, between, x, z) {
  const bark = pickFrom(['#5b4a38', '#524334', '#64523e'], between);
  pile.add('wood', new CylinderGeometry(0.42, 0.6, 1.9, 9), bark, { at: [x, 1, z], turn: [between(-0.05, 0.05), between(0, 3), between(-0.05, 0.05)] });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28 + between(-0.2, 0.2); pile.add('wood', new ConeGeometry(0.2, 0.95, 5), bark, { at: [x + Math.cos(a) * 0.6, 0.22, z + Math.sin(a) * 0.6], turn: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15] }); }
  for (let i = 0; i < 5; i++) { const a = between(0, 6.3); pile.add('wood', new ConeGeometry(0.13, between(0.4, 0.8), 4), '#8a6b48', { at: [x + Math.cos(a) * 0.25, 2.1, z + Math.sin(a) * 0.25], turn: [between(-0.15, 0.15), 0, between(-0.15, 0.15)] }); }
  for (let i = 0; i < 6; i++) { const a = between(0, 6.3); pile.add('hay', new IcosahedronGeometry(between(0.14, 0.24), 0), '#5e7038', { at: [x + Math.cos(a) * 0.52, between(0.3, 1.3), z + Math.sin(a) * 0.52], scale: [1, 1.3, 1] }); }
}

function bramble(pile, between, x, z) {
  for (let i = 0; i < 9; i++) { const a = between(0, 6.3), r = between(0.1, 0.7); pile.add('wood', new CylinderGeometry(0.018, 0.03, between(0.6, 1), 4), '#54402f', { at: [x + Math.cos(a) * r, 0.3, z + Math.sin(a) * r], turn: [between(-1, 1), 0, between(-1, 1)] }); }
  for (let i = 0; i < 12; i++) { const a = between(0, 6.3), r = between(0.1, 0.8); pile.add('hay', new IcosahedronGeometry(between(0.09, 0.17), 0), pickFrom(['#58613a', '#6a5a34', '#4a5532'], between), { at: [x + Math.cos(a) * r, between(0.15, 0.5), z + Math.sin(a) * r] }); }
}

/** A leafless tree, for the edges. */
function bare(pile, between, x, z, tall) {
  pile.add('wood', new CylinderGeometry(0.12, 0.34, tall, 7), '#4c4036', { at: [x, tall / 2, z], turn: [between(-0.06, 0.06), 0, between(-0.06, 0.06)] });
  for (let i = 0; i < 8; i++) { const a = i * 2.4, y = tall * between(0.45, 0.95), long = tall * between(0.18, 0.34); pile.add('wood', new CylinderGeometry(0.02, 0.07, long, 4), '#4c4036', { at: [x + Math.cos(a) * long * 0.36, y, z + Math.sin(a) * long * 0.36], turn: [Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95] }); }
}

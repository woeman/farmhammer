// The long pasture at night, where the Thunderplough wakes. Unlike the yard its ground changes:
// the board grows when the machine arrives, and the plough leaves a furrow behind it.
import { BoxGeometry, BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Vector3 } from '../../vendor/three.js';
import { spot } from '../battle/hex.js';
import { seeded } from '../battle/random.js';
import { front, main, rib, sentinel, stack, strew } from './places/gothic.js';
import { tufts } from './places/pieces.js';
import { setUp } from './places/setting.js';
import { FLOOR, Pile, backdrop } from './yard.js';

const FAR = -11.5;
const LANTERNS = [[-4.6, FAR + 0.8], [4.4, FAR + 0.8]];

export function buildPasture(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(77);
  const between = (a, b) => a + random() * (b - a);
  edges(pile, between);
  barn(pile);
  // They built the bell its own church, and then they were afraid of it.
  front(pile, 0, FAR - 2.6, { wide: 8, high: 9.4, door: true });
  pile.add('ember', new BoxGeometry(3.6, 5.4, 0.1), '#ffffff', { at: [0, 2.8, FAR - 4.6] });
  for (const s of [-1, 1]) {
    stack(pile, s * 9.6, FAR - 0.6, 7.6); sentinel(pile, s * 9, -4.6, { turn: -s * 0.9, k: 1.05 });
    rib(pile, s * 9.4, 0.4, s, { high: 7.4 }); rib(pile, s * 9.4, 4.6, s, { high: 8 }); rib(pile, s * 9.4, 9, s, { high: 7.4 });
    main(pile, s * 8.9, FAR + 1.4, s * 8.9, 13, { r: 0.36, y: 0.5 });
  }
  strew(pile, [['rootree', -4.8, 2.8, 0.5, 0.62], ['stook', 4.6, 1.9, 0.4], ['stook', 5.5, 2.9, 1.3], ['well', 1.8, 2.9, 0.4], ['graves', -5.8, -1.6, 0.4], ['tower', -12, -7, 0.5, 1.15]]);
  const floor = setUp(kit, root, pile, between, {
    floor: { terrain: [], land: { is: 'grass', colors: ['#16261f', '#2a3c2a'] }, tile: { is: 'grass', colors: ['#28443a', '#46644a'] }, other: { is: 'earth', colors: ['#2c1c12', '#5a3a22'] }, cover: ploughed, joint: 0.95, frames: 0.3, wet: 0.6, water: 0.1, veins: 1, outside: 0.65,
      windows: [[0, FAR - 1.8, 1.9, 11]], windowColors: ['#ff9d45', '#ff9d45'], places: { other: [[0, FAR, 2, 3, 1], [0, 15, 4, 5, 1]], water: [[-5.6, -9.8, 1.4, 0.8, 0.8], [6.4, 3, 0.8, 1.6, 0.7]], dark: [[-8.6, 0, 1.4, 13, 0.55], [8.6, 0, 1.4, 13, 0.55]] } },
    mist: 0.9, drift: [{ is: 'gold', count: 60 }, 'ash'], deep: 6, halos: [[0, 3.6, FAR - 2.8, 6.5]], shafts: { windows: [[0, 0.6, 5.8, FAR - 3, 1.8, 11]], color: '#ff9a45', strength: 0.12 },
  });
  root.add(...backdrop(kit, between));

  return {
    root,
    lights: { shed: new Vector3(0, 4.5, 12.5), lamps: LANTERNS.map(([x, z]) => new Vector3(x, 2.6, z)) },
    wild: { herd: ['cow', 'calf', 'sheep', 'sheep', 'sheep', 'goose', 'hen'], birds: { kind: 'rooks', count: 16 } },
    /** Where men run to: over the far hedge. */
    wayOut: [[0, FAR + 0.6], [0.6, FAR - 5], [-3, -30], [-9, -44]],
    ...ground(kit, root, floor),
    air: { sky: ['#030b12', '#0f2f36', '#7a4420'], clouds: 1, rift: 1, stars: 0.5, moon: ['#8fd4d8', 3.8], rim: ['#ff9a45', 1.9], fill: ['#3f7e88', '#2a2418', 1], fog: '#0c2026', finish: { haze: 1.4, light: 1.4, contrast: 1.2, color: 1.06, shade: '#02080c', glow: 0.75 } },
  };
}

const GRASS = { tuft: '#5d7a62', step: '#3f3a28', dry: ['#7a7a4e', '#8a8558'], earth: ['#5d3a21', '#7a5132'] };
/** Ploughed ground is earth, whatever the rest is. */
export const ploughed = (cell, kind) => (kind === 'trench' ? 'other' : 'tile');

/** Ground that can change during a battle. `floor` is what `setUp` made, and `look` holds the colours of what stands on it. */
export function ground(kit, root, floor, look = GRASS) {
  const early = new Group(), late = new Group();
  root.add(early, late);
  let lit = null;
  return {
    /** Lays the ground again. `added` holds hexes that have only just joined the board, which `rise` lifts into place. */
    lay(terrain, added = null) {
      if (added) lit = new Set(added);
      floor.lay(terrain, added);
      for (const [group, wanted] of [[early, (c) => !lit?.has(c)], [late, (c) => lit?.has(c)]]) {
        for (const { geometry } of group.children) if (geometry?.userData.own) geometry.dispose(); // Props share theirs.
        group.clear();
        const tiles = new Pile();
        terrain.forEach((kind, cell) => { if (kind !== 'dark' && wanted(cell)) tile(tiles, kind, cell, look); });
        tiles.build(kit, group);
      }
    },
    rise(t) { late.position.y = -0.7 * (1 - t) ** 2; floor.rise(t); },
    reset() { lit = null; floor.reset(); late.position.y = 0; },
  };
}

function tile(pile, kind, cell, look) {
  const { x, z } = spot(cell), random = seeded(cell * 97 + 5);
  const between = (a, b) => a + random() * (b - a);
  const tuft = (tx, tz, high, color = look.tuft) => {
    tufts(pile, between, tx, tz, { count: 1, spread: 0.1, tall: high * 1.3, color, y: kind === 'step' ? 0.58 : FLOOR });
  };
  if (kind === 'trench') {
    // Turned earth: a deep cut, which is part of the floor, with a ridge thrown up on each side.
    for (let i = 0; i < 16; i++) {
      const a = between(0, 6.3), r = between(0.55, 0.92);
      pile.add('mud', new IcosahedronGeometry(between(0.13, 0.26), 0), look.earth[i % 3 ? 0 : 1], { at: [x + Math.cos(a) * r, 0.12, z + Math.sin(a) * r], turn: [a, r, i], scale: [1.1, 0.75, 1] });
    }
    return;
  }
  if (kind === 'step') {
    pile.add('mud', new CylinderGeometry(0.95, 1.02, 0.56, 6, 1, true), look.step, { at: [x, 0.295, z] });
    for (let i = 0; i < 6; i++) { const a = between(0, 6.3); tuft(x + Math.cos(a) * 0.8, z + Math.sin(a) * 0.8, 0.3); }
    return;
  }
  if (kind === 'open') { for (let i = 0; i < 3; i++) { const a = between(0, 6.3), r = between(0.6, 0.85); tuft(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.2); } }
  if (kind === 'rough') {
    for (let i = 0; i < 9; i++) { const a = between(0, 6.3), r = between(0.2, 0.8); tuft(x + Math.cos(a) * r, z + Math.sin(a) * r, 0.5, look.dry[i % 2]); }
    for (let i = 0; i < 5; i++) { const a = between(0, 6.3); pile.add('stone', new IcosahedronGeometry(between(0.1, 0.2), 0), '#8b8a84', { at: [x + Math.cos(a) * 0.5, 0.16, z + Math.sin(a) * 0.5], turn: [a, i, 0] }); }
  }
  if (kind === 'bale') { pile.put('hay', x, FLOOR, z, between(-0.3, 0.3)); if (look.cap) pile.add('soft', new CylinderGeometry(0.42, 0.62, 0.16, 9), look.cap, { at: [x, FLOOR + 1.06, z], scale: [1, 1, 0.75] }); }
  // What is left of a field wall.
  if (kind === 'wall') pile.put('drystone', x, FLOOR - 0.04, z, between(-0.1, 0.1) + (cell % 2) * Math.PI, [0.5, 1.15, 0.8]);
  if (kind === 'wall' && look.cap) pile.add('soft', new CylinderGeometry(0.5, 0.62, 0.14, 8), look.cap, { at: [x, FLOOR + 1.2, z], scale: [1.35, 1, 0.6] });
}

/** The side of a box that faces the field, and its underside. There is nothing to see from behind, so the camera can move in through it. */
function oneSide(...size) {
  const all = new BoxGeometry(...size).toNonIndexed(), some = new BufferGeometry();
  for (const [name, { array, itemSize: n }] of Object.entries(all.attributes)) some.setAttribute(name, new BufferAttribute(new Float32Array([...array.slice(18 * n, 24 * n), ...array.slice(30 * n, 36 * n)]), n));
  return some;
}

/** The barn's black outline behind the squad, with light in its door. The machine comes out of it. */
export function barn(pile) {
  const z = 27;
  for (const s of [-1, 1]) {
    pile.add('far', oneSide(6, 9, 0.6), '#0c0c14', { at: [s * 6.2, 4.5, z] });
    pile.add('far', oneSide(11.5, 0.5, 2), '#14141f', { at: [s * 4.6, 11.6, z], turn: [0, 0, -s * 0.72] });
  }
  pile.add('far', oneSide(6.6, 3, 0.6), '#0c0c14', { at: [0, 9.5, z] });
  pile.add('far', oneSide(12, 4, 0.5), '#0c0c14', { at: [0, 11, z + 0.2] });
  pile.add('glow', oneSide(6, 7.6, 0.2), '#ffb04a', { at: [0, 3.8, z + 3] });
}

/** Hedges and fences round the field, with the men's lanterns along the far side. */
export function edges(pile, between) {
  const bush = (x, z, size) => pile.add('hay', new IcosahedronGeometry(size, 1), ['#1f2d25', '#26352b', '#1a2620'][Math.floor(between(0, 3))], { at: [x, size * 0.55, z], turn: [between(0, 3), between(0, 3), 0], scale: [1.2, between(0.8, 1.1), 1] });
  for (let x = -17; x < 17; x += 1.15) if (Math.abs(x) > 1.6) bush(x, FAR + between(-0.4, 0.3), between(0.85, 1.25));
  for (const side of [-1, 1]) for (let z = -10.5; z < 13; z += 1.7) {
    const x = side * (8.1 + between(-0.12, 0.12));
    pile.add('wood', new BoxGeometry(0.2, 1.5, 0.2), '#6b5638', { at: [x, 0.6, z], turn: [between(-0.08, 0.08), 0, between(-0.08, 0.08)] });
    for (const y of [0.55, 1.05]) if (between(0, 1) < 0.88) pile.add('wood', new BoxGeometry(0.08, 0.14, 1.75), '#5a472d', { at: [x, y, z + 0.85], turn: [between(-0.06, 0.06), 0, 0] });
    if (between(0, 1) < 0.55) bush(side * between(9.4, 11), z, between(0.7, 1.3));
  }
  for (let i = 0; i < 9; i++) {
    const x = -6.4 + i * 1.6;
    if (Math.abs(x) < 1) continue;
    pile.add('iron', new CylinderGeometry(0.04, 0.05, 2.2, 5), '#2d2f34', { at: [x, 1.1, FAR + 0.75] });
    pile.add('glow', new CylinderGeometry(0.13, 0.1, 0.3, 6), '#ffb04a', { at: [x, 2.3, FAR + 0.75] });
    pile.add('iron', new ConeGeometry(0.22, 0.2, 6), '#2d2f34', { at: [x, 2.55, FAR + 0.75] });
  }
}

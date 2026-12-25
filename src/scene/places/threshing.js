// The threshing barn: a church of timber with a treadwheel along one side, and a hole in the floor with something under it.
import { BoxGeometry, ConeGeometry, CylinderGeometry, Group, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { DIGS, PIT, THRESHING_FLOOR, WHEEL, shown } from '../../missions/threshing-floor.js';
import { rib, strew } from './gothic.js';
import { FLOOR, bale, pickFrom, stones, tomb, tufts, wall } from './pieces.js';
import { setUp } from './setting.js';
import { Pile, backdrop, place } from '../yard.js';

const DEEP = 5;
const PLANKS = ['#8a6a42', '#7d5f3a', '#94744a', '#735735'];

export function buildThreshingFloor(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(66), between = (a, b) => a + random() * (b - a);
  const { terrain } = THRESHING_FLOOR, pit = spot(PIT);
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), high = cell > 31 ? 0.6 : 1.5; // Low at the bottom, where the player looks in.
    if (kind === 'bale') bale(pile, x, FLOOR, z, between(-0.3, 0.3));
    else if (kind === 'wall') { tomb(pile, x, z, { high: Math.max(0.5, high - 0.2), lamp: false }); }
    else if (kind === 'open') tufts(pile, between, x, z, { count: 3, spread: 0.85, color: pickFrom(['#b9924a', '#a27f3e', '#cba75c'], between), tall: 0.16 });
  });
  shaft(pile, pit, between);
  walls(pile, between);
  const x = spot(3).x;
  strew(pile, [['stook', -4.7, 2.2, 0.4], ['stook', 4.9, 2.4, -0.5, 1.1], ['crates', -2.8, 3.1, 0.7], ['lantern', 3.2, 3.1, 0.6, 0.8]]);
  setUp(kit, root, pile, between, {
    floor: { terrain, land: { is: 'earth', colors: ['#241b15', '#3a2d22'] }, tile: { is: 'planks', colors: ['#4a3222', '#74523a'] }, other: { is: 'straw', colors: ['#6a4c22', '#96753a'] }, cover: (cell, kind, col, row) => ((cell * 5) % 7 === 2 && kind === 'open' && row ? 'other' : 'tile'), hole: [pit.x, pit.z], joint: 0.85, frames: 0.6, seal: 0.7, wet: 0.1,
      windows: [[x, -7.9, 1.7, 12], [x - 3.4, -7.9, 0.45, 6], [x + 3.4, -7.9, 0.45, 6]], windowColors: ['#ffa552', '#ffa552'], places: { other: [[-6.8, 5, 2, 4, 1], [6.8, 5, 2, 4, 1]], dark: [[-8, 0, 1.6, 9, 0.6], [8, 0, 1.6, 9, 0.6]] } },
    drift: [{ is: 'dust', count: 220 }, 'gold'], mist: 0.3, rays: { places: [[-3.4, -1.6, 1.3], [-0.6, 1.2, 1.7], [2.4, -2.6, 1.3], [4.6, 2.4, 1.3]], from: [-0.18, 0.6, -0.72], color: '#ffa04e', strength: 0.15 }, halos: [[x, 7.3, -8.2, 3.4], [-6.9, 3, -3.8, 1.6], [6.9, 3, 3.6, 1.6]],
  });
  root.add(...backdrop(kit, between, { day: true }));

  const wheel = treadwheel(kit, root), relic = buried(kit, root, pit), machine = whole(kit, root, pit);
  let want = 0, now = 0;
  return {
    root,
    lights: { shed: new Vector3(pit.x, 0.7, pit.z + 0.2), lamps: [new Vector3(-6.3, 3.2, -3.8), new Vector3(6.6, 3.2, 3.6)] },
    exits: [{ cell: 3, points: [[pit.x, -8.6], [pit.x, -13], [-3, -24], [-9, -40]] }, { cell: 59, points: [[pit.x, 8.6], [pit.x, 13], [pit.x, 22]] }],
    wild: { herd: ['hen', 'hen', 'hen', 'rooster', 'goose', 'pig'], birds: { kind: 'bats', count: 10, over: [0, 6, -3, 5] } },
    wayOut: [[pit.x, -8.6], [pit.x, -13], [-3, -24], [-9, -40]],
    air: { sky: ['#1c1828', '#8a4a30', '#ffb060'], clouds: 1, stars: 0, moon: ['#ffb878', 2.6], rim: ['#ff9a48', 4.2], fill: ['#6e6a88', '#5a3a22', 1.05], fog: '#4a2c1e', finish: { haze: 1.2, light: 1.35, contrast: 1.2, color: 1.04, shade: '#0c0506', glow: 0.75 } },
    turnWheel(t) { wheel.rotation.z = -t * 1.05; },
    dress(state) {
      const done = Boolean(state.scene) && state.goal.dug >= DIGS;
      want = state.goal.dug;
      if (state.scene) now = want;
      machine.visible = done;
      relic.root.visible = !done;
      relic.parts.forEach((part, i) => { part.visible = shown(state.goal) > i; });
    },
    /** What is buried comes up a little with every spadeful. */
    tick(dt) {
      now += (want - now) * (1 - Math.exp(-dt / 350));
      relic.root.position.y = -2.1 + (now / DIGS) * 1.9;
    },
  };
}

/** The hole: six earth walls going down into the dark, with the floor's broken ends round the top. */
function shaft(pile, pit, between) {
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3, out = 0.84;
    for (let d = 0; d < 5; d++) {
      const shade = ['#5d432e', '#4a3423', '#36261a', '#221710', '#120c08'][d];
      pile.add('mud', new BoxGeometry(0.1, DEEP / 5 + 0.02, 1.02), shade, { at: [pit.x + Math.cos(a) * out, 0.05 - (d + 0.5) * (DEEP / 5), pit.z + Math.sin(a) * out], turn: [0, -a, 0] });
    }
    for (let k = -1; k <= 1; k++) {
      const long = between(0.18, 0.42), b = a + k * 0.32;
      pile.add('wood', new BoxGeometry(long, 0.09, 0.24), pickFrom(PLANKS, between), { at: [pit.x + Math.cos(b) * (0.92 - long / 2), 0.13, pit.z + Math.sin(b) * (0.92 - long / 2)], turn: [between(-0.1, 0.1), -a, -0.18] });
    }
  }
  pile.add('mud', new CylinderGeometry(0.9, 0.9, 0.1, 6), '#0a0705', { at: [pit.x, 0.05 - DEEP, pit.z] });
}

function walls(pile, between) {
  const x = spot(3).x;
  // The end wall, tall as a church, with its great doors open and a round window over them.
  for (const s of [-1, 1]) {
    wall(pile, between, x + s * 2.9, -8.3, x + s * 7.6, -8.3, 3, { posts: false });
    for (let i = 0; i < 9; i++) { const across = 2.6 + i * 0.6, high = 3.1 + (8.6 - across) * 0.72; pile.add('wood', new BoxGeometry(0.56, high, 0.16), pickFrom(['#5f4526', '#6a4c2a', '#553d22'], between), { at: [x + s * across, 3 + high / 2, -8.3] }); }
    pile.add('wood', new BoxGeometry(0.5, 5.4, 0.5), '#4d3820', { at: [x + s * 2.4, 2.7, -8.2] });
    pile.add('wood', new BoxGeometry(9.8, 0.4, 0.7), '#4d3820', { at: [x + s * 4.1, 9.1, -8.2], turn: [0, 0, -s * 0.62] });
    // The doors stand open, flat against the wall.
    pile.add('wood', new BoxGeometry(2.1, 4.4, 0.14), '#7a3b26', { at: [x + s * 3.7, 2.3, -7.7], turn: [0, -s * 0.22, 0] });
    for (const y of [1, 3.6]) pile.add('iron', new BoxGeometry(2, 0.14, 0.05), '#33353a', { at: [x + s * 3.7, y, -7.6], turn: [0, -s * 0.22, 0] });
    // Low side walls, so nobody is ever hidden, with tall posts along them.
    wall(pile, between, s * 7.7, -7.6, s * 7.7, 7.6, 1.2, { posts: false });
    for (const z of [-5.4, -1.9, 1.6, 5.1]) {
      pile.add('wood', new BoxGeometry(0.42, 4.2, 0.42), '#5f4526', { at: [s * 7.7, 2.1, z] });
      pile.add('wood', new BoxGeometry(0.3, 1.7, 0.3), '#5f4526', { at: [s * 7.25, 3.7, z], turn: [0, 0, s * 0.8] });
    }
    bale(pile, s * 7, 0, 7.6, s * 0.3);
    for (const z of [-3.6, 0, 3.6]) rib(pile, s * 8.7, z, s, { high: 6.6 });
  }
  pile.add('wood', new BoxGeometry(5.4, 0.5, 0.5), '#4d3820', { at: [x, 5.3, -8.2] });
  for (let i = -3; i <= 3; i++) if (Math.abs(i) > 1) pile.add('wood', new BoxGeometry(0.6, 3.6, 0.16), '#5f4526', { at: [x + i * 0.62, 7.2, -8.3] });
  // Mains and pipes up the end wall, like the back of an organ.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const px = x + s * (3 + i * 0.52), high = 7.4 - i * 0.75; pile.add('iron', new CylinderGeometry(0.17, 0.17, high, 7), '#2e2f36', { at: [px, high / 2 + 0.4, -7.85] }); pile.add('iron', new ConeGeometry(0.24, 0.5, 7), '#26282e', { at: [px, high + 0.65, -7.85] }); pile.add('glow', new BoxGeometry(0.08, 0.5, 0.05), '#ffb04a', { at: [px, high * 0.62, -7.67] }); }
  pile.add('glow', new CylinderGeometry(1, 1, 0.06, 20), '#ffb04a', { at: [x, 7.3, -8.3], turn: [Math.PI / 2, 0, 0] });
  pile.add('iron', new TorusGeometry(1.05, 0.12, 6, 24), '#33353a', { at: [x, 7.3, -8.2] });
  for (let k = 0; k < 3; k++) pile.add('iron', new BoxGeometry(2, 0.09, 0.08), '#33353a', { at: [x, 7.3, -8.2], turn: [0, 0, (k * Math.PI) / 3] });
  for (const [lx, z] of [[-6.9, -3.8], [6.9, 3.6]]) {
    pile.add('glow', new CylinderGeometry(0.17, 0.12, 0.42, 6), '#ffb04a', { at: [lx, 3, z] });
    pile.add('iron', new ConeGeometry(0.34, 0.4, 6), '#2d2f34', { at: [lx, 3.4, z] });
  }
  pile.put('rack', 7.2, 0, -3.6, -Math.PI / 2); pile.put('crates', 7, 0, 0, -1.4, 0.8);
  stones(pile, between, 6.9, 6, { count: 5, size: [0.12, 0.3] });
}

/** Marrow's wheel: twice her height, standing along the left wall. */
function treadwheel(kit, root) {
  const { x, z } = spot(WHEEL), holder = new Group(), turning = new Group(), rim = new Pile(), frame = new Pile();
  for (const o of [-0.5, 0.5]) rim.add('wood', new TorusGeometry(1.7, 0.1, 6, 28), '#6a4c2a', { at: [0, 0, o] });
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; rim.add('wood', new BoxGeometry(0.1, 0.3, 1.05), i % 2 ? '#8a6a42' : '#735735', { at: [Math.cos(a) * 1.68, Math.sin(a) * 1.68, 0], turn: [0, 0, a] }); }
  for (let k = 0; k < 3; k++) for (const o of [-0.5, 0.5]) rim.add('wood', new BoxGeometry(3.3, 0.12, 0.08), '#5f4526', { at: [0, 0, o], turn: [0, 0, (k * Math.PI) / 3] });
  rim.add('iron', new CylinderGeometry(0.16, 0.16, 1.5, 10), '#43464c', { turn: [Math.PI / 2, 0, 0] });
  for (const o of [-0.75, 0.75]) for (const s of [-1, 1]) frame.add('wood', new BoxGeometry(0.2, 2.2, 0.2), '#4d3820', { at: [s * 0.42, 0.95, o], turn: [0, 0, s * 0.42] });
  rim.build(kit, turning);
  frame.build(kit, holder);
  turning.position.y = 1.85;
  holder.add(turning);
  holder.position.set(x - 1.45, 0.05, z);
  holder.rotation.y = Math.PI / 2;
  root.add(holder);
  return turning;
}

/** What shows as they dig: a brass bell mouth, then a stable door, then a hoof. */
function buried(kit, root, pit) {
  const holder = new Group(), always = new Group(), parts = [new Group(), new Group(), new Group()];
  const earth = new Pile(), bell = new Pile(), door = new Pile(), hoof = new Pile();
  earth.add('mud', new ConeGeometry(0.86, 0.5, 8), '#4a3626', { at: [0, 0, 0] });
  earth.add('iron', new BoxGeometry(0.7, 0.2, 0.2), '#3a3d44', { at: [0.1, 0.16, 0.2], turn: [0.2, 0.6, 0.3] });
  bell.add('brass', new CylinderGeometry(0.5, 0.26, 0.62, 18, 1, true), '#c9984a', { at: [-0.2, 0.42, -0.2], turn: [0.35, 0, 0.25] });
  bell.add('brass', new TorusGeometry(0.5, 0.06, 8, 24), '#d8a855', { at: [-0.276, 0.713, -0.094], turn: [Math.PI / 2 + 0.35, 0.25, 0] });
  bell.add('glow', new CylinderGeometry(0.3, 0.3, 0.02, 14), '#ffb04a', { at: [-0.21, 0.46, -0.18], turn: [0.35, 0, 0.25] });
  for (const o of [-0.24, 0, 0.24]) door.add('wood', new BoxGeometry(0.22, 0.95, 0.07), '#8a3a26', { at: [0.34 + o * 0.75, 0.5, 0.3 - o * 0.66], turn: [0, 0.72, 0] });
  for (const y of [0.3, 0.75]) door.add('iron', new BoxGeometry(0.78, 0.09, 0.12), '#5b5f67', { at: [0.34, y, 0.3], turn: [0, 0.72, 0] });
  door.add('glow', new BoxGeometry(0.62, 0.06, 0.06), '#ffb04a', { at: [0.34, 1, 0.3], turn: [0, 0.72, 0] });
  hoof.add('iron', new CylinderGeometry(0.34, 0.46, 0.6, 10), '#4a4d54', { at: [-0.32, 0.95, 0.36], turn: [-0.5, 0, 0.2] });
  hoof.add('brass', new TorusGeometry(0.36, 0.06, 6, 16), '#b98a3e', { at: [-0.36, 1.2, 0.24], turn: [Math.PI / 2 - 0.5, 0.2, 0] });
  earth.build(kit, always); [bell, door, hoof].forEach((p, i) => p.build(kit, parts[i]));
  holder.add(always, ...parts);
  holder.position.set(pit.x, -2.1, pit.z);
  root.add(holder);
  return { root: holder, parts };
}

/** The whole machine on its knees among the broken floor, for the scene after the battle. Its fire is out. */
function whole(kit, root, pit) {
  const holder = new Group(), model = kit.model('engine'), rubble = new Pile(), random = seeded(9), between = (a, b) => a + random() * (b - a);
  model.traverse((node) => { if (node.isMesh) node.material.emissiveIntensity = 0; });
  const machine = place(model, 6.8, pit.x + 0.6, pit.z - 1.6, 0.35);
  machine.position.y = -1.3;
  machine.rotation.x = 0.06;
  holder.add(machine);
  for (let i = 0; i < 46; i++) {
    const a = between(0, 6.3), r = between(1.7, 2.7), at = [pit.x + 0.6 + Math.cos(a) * r, between(0.1, 0.35), pit.z - 1.6 + Math.sin(a) * r];
    if (i % 2) rubble.add('wood', new BoxGeometry(between(0.6, 1.3), 0.1, 0.26), pickFrom(PLANKS, between), { at, turn: [between(-0.5, 0.5), a, between(-0.7, 0.7)] });
    else stones(rubble, between, at[0], at[2], { count: 3, size: [0.12, 0.3], spread: 0.4, color: '#4a3626', y: 0.2 });
  }
  rubble.build(kit, holder);
  holder.visible = false;
  root.add(holder);
  return holder;
}

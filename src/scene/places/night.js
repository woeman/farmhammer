// The Night Rota's battlefields. Nobody laid these out: battle/night.js deals a map, and this dresses it as one of five
// kinds of ground, under whatever the night's weather is.
import {
  BoxGeometry, BufferGeometry, CircleGeometry, CylinderGeometry, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, MeshBasicMaterial, Vector3,
} from '../../../vendor/three.js';
import { COLS, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { CART_TURN, Pile, backdrop } from '../yard.js';
import { FLOOR, bale, board, hedge, lamp, land, pickFrom, stones, tufts, wall } from './pieces.js';
import { snowfall } from './winter.js';

const BARK = ['#5c4630', '#6a5238', '#4f3c2a'], CHALK = ['#d8d1c0', '#cbc3b0', '#e2dccd'];
const SIDES = [-1, 1];
/** Every edge has a gap at the top, where people come in and run away. */
const GAP = 2.4;

/* Things that stand on a hex. Each is drawn by the kind of ground it is on. */

function stump(pile, between, x, z) {
  pile.add('wood', new CylinderGeometry(0.52, 0.76, 1.8, 9), pickFrom(BARK, between), { at: [x, 0.9, z] });
  pile.add('wood', new CylinderGeometry(0.46, 0.46, 0.04, 9), '#c9a56c', { at: [x, 1.82, z] });
  for (let k = 0; k < 5; k++) pile.add('wood', new CylinderGeometry(0.07, 0.2, 0.9, 5), '#4f3c2a', { at: [x + Math.cos(k * 1.26) * 0.72, 0.16, z + Math.sin(k * 1.26) * 0.72], turn: [Math.sin(k * 1.26) * 1.1, 0, -Math.cos(k * 1.26) * 1.1] });
}
function logs(pile, between, x, z) {
  for (const [dz, dy] of [[-0.46, 0], [0, 0], [0.46, 0], [-0.23, 0.4], [0.23, 0.4]]) {
    pile.add('wood', new CylinderGeometry(0.23, 0.24, 1.6, 8), pickFrom(BARK, between), { at: [x, FLOOR + 0.24 + dy, z + dz], turn: [0, 0, Math.PI / 2] });
    pile.add('wood', new CylinderGeometry(0.19, 0.19, 1.63, 8), '#c9a56c', { at: [x, FLOOR + 0.24 + dy, z + dz], turn: [0, 0, Math.PI / 2] });
  }
}
function boulder(pile, between, x, z, high = 1) {
  pile.add('stone', new IcosahedronGeometry(0.78, 1), '#8f897b', { at: [x, 0.5 * high, z], scale: [1.05, high, 0.9], turn: [0.2, between(0, 3), 0.1] });
  stones(pile, between, x, z, { count: 4, spread: 0.85, color: '#7d776b' });
}
function chalk(pile, between, x, z) {
  for (const [y, w, h] of [[0.8, 1.55, 1.6], [1.9, 1.15, 0.7]]) pile.add('stone', new BoxGeometry(w, h, w * 0.94), pickFrom(CHALK, between), { at: [x, y, z], turn: [0, between(-0.2, 0.2), 0] });
}
/** A stub of old wall, as wide as its hex. */
const stub = (pile, between, x, z) => wall(pile, between, x - 0.78, z, x + 0.78, z, 1.86, { posts: false, thick: 0.9 });

/**
 * How each ground looks: the board's colours, what a wall and a bale are on it, what grows there (`grass`, and how often),
 * and `edge(pile, between)`, everything round the outside.
 */
const LOOKS = {
  yard: {
    land: '#3a332c', board: { tones: ['#7a7468', '#6e6a62', '#857c6c', '#66645f'], rise: '#958c7c' }, wall: stub, bale: (p, b, x, z) => bale(p, x, FLOOR, z, b(-0.3, 0.3)),
    edge(pile, between) {
      for (const s of SIDES) { wall(pile, between, s * 8.4, -9.4, s * 8.4, 5, 1.8); wall(pile, between, s * 8.4, -9.4, s * GAP, -9.4, 2.4); }
      pile.put('crates', -7.1, 0, -6.4, 1.2, 0.8); pile.put('rack', -7.6, 0, 0.4, Math.PI / 2); pile.put('crates', 7.3, 0, 3, -1.3, 0.8);
    },
  },
  field: {
    land: '#2f3322', board: { surface: 'mud', tones: ['#59623a', '#505a35', '#626840'], rise: '#737a48', rough: '#3d2c1f' }, grass: ['#6d7a42', '#5a6a38', '#8a8548'], often: 0.8,
    wall: (p, b, x, z) => hedge(p, b, x - 0.45, z, x + 0.45, z, { high: 1.5, thick: 0.6 }), bale: (p, b, x, z) => bale(p, x, FLOOR, z, b(-0.3, 0.3)),
    edge(pile, between) {
      for (const s of SIDES) { hedge(pile, between, s * 7.9, -8.6, s * 7.9, 7); hedge(pile, between, s * 7.9, -8.8, s * (GAP + 0.5), -8.8); }
      pile.put('tree', -9.4, 0, -9.4, 0.4); pile.put('tree', 9.4, 0, 1.2, 2.2, 0.8); pile.put('plough', 7.1, 0, 8.2, -0.7);
    },
  },
  hill: {
    land: '#39422a', board: { surface: 'mud', tones: ['#66733f', '#5e6b3a', '#6f7a45'], rise: '#858b56', rough: '#565337' }, grass: ['#6d7a42', '#7b8449', '#9a9358'], often: 0.8,
    wall: (p, b, x, z) => boulder(p, b, x, z, 2), bale: (p, b, x, z) => boulder(p, b, x, z),
    edge(pile, between) {
      for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1; tufts(pile, between, s * between(6.9, 10.5), between(-9, 10), { count: 4, y: 0, tall: 0.7, color: '#8a8a50' }); }
      for (const [x, z, s] of [[-7.8, -6.4, 1], [7.9, 5.2, 0.9], [-8.1, 3.4, 0.7], [8.4, -5, 1.1]]) pile.add('stone', new IcosahedronGeometry(s, 1), '#8b8577', { at: [x, 0.3, z], turn: [0, x, 0.2], scale: [1.2, 0.8, 1] });
      pile.put('drystone', -7.3, 0, -8.6, 0.1); pile.put('drystone', 7.3, 0, -8.6, -0.1); pile.put('tree', 9.6, 0, -8.8, 1.2, 0.8);
    },
  },
  chalk: {
    land: '#857d6c', board: { tones: ['#a8a08e', '#9d9584', '#b1a996', '#958d7d'], rise: '#c9c2b0', rough: '#857d6c' },
    wall: chalk, bale: (p, b, x, z) => p.put('crates', x, FLOOR, z, b(-0.3, 0.3), 0.85), rubble: '#cbc3b0',
    edge(pile, between) {
      const block = (x, y, z, w, h, d) => pile.add('stone', new BoxGeometry(w, h, d), pickFrom(CHALK, between), { at: [x, y, z] });
      for (const s of SIDES) for (let z = -9; z < 8; z += 1.7) { const back = Math.max(0, -z / 9); block(s * 8.8, 0.7, z, 2, 1.5 + back, 1.66); block(s * 10.5, 1.4 + back, z, 1.8, 2.8 + back * 2, 1.66); }
      for (let x = -11; x <= 11; x += 1.9) if (Math.abs(x - 0.6) > GAP + 0.2) block(x, 1.4 + between(0, 0.5), -10, 1.86, 3, 1.8);
      pile.put('rack', -7.1, 0, 6.6, 1.1);
    },
  },
  wood: {
    land: '#2c3323', board: { surface: 'mud', tones: ['#5f5a3a', '#575335', '#676040'], rise: '#6f6a44', rough: '#3c3224' }, grass: ['#5d6b38', '#6f7a40', '#8a6a34'], often: 0.6,
    wall: stump, bale: logs,
    edge(pile, between) {
      for (const s of SIDES) {
        for (const [z, size] of s < 0 ? [[-9, 1], [-2.4, 0.9]] : [[-8, 0.95], [-0.6, 0.85], [6.4, 0.8]]) pile.put('tree', s * (9.6 + (z % 2)), 0, z, z * 2.1 + s, size);
        for (const z of [-6.5, -0.5, 5]) stump(pile, between, s * between(7.6, 8.2), z);
        logs(pile, between, s * 7.3, 7.8);
      }
      for (let i = 0; i < 50; i++) { const s = i % 2 ? 1 : -1; tufts(pile, between, s * between(6.9, 10), between(-9, 9), { count: 3, y: 0, tall: 0.5, color: '#6b6a38' }); }
    },
  },
};

/* The light. The sky moves on as the hours go by, and starts again each night. */
const HOURS = [
  { sky: ['#141a34', '#4a3350', '#c2603a'], stars: 0.5, moon: ['#c4c2ff', 3.6], rim: ['#ff8a4a', 2.2], fill: ['#8a92c4', '#54402a', 1.5], fog: '#3a2c3c' }, // The last of the light.
  { sky: ['#0a1022', '#1f2748', '#4a3a4c'], stars: 1, moon: ['#b2c6ff', 4.2], rim: ['#ffb066', 1.6], fill: ['#8698d0', '#483a28', 1.4], fog: '#1c2238' },
  { sky: ['#070b18', '#131c36', '#263456'], stars: 1, moon: ['#9db8ff', 4.6], rim: ['#7fa0ff', 1.8], fill: ['#7488cc', '#33323c', 1.4], fog: '#141b30' }, // The middle of the night.
  { sky: ['#101c30', '#2c4a5e', '#7e8f86'], stars: 0.6, moon: ['#c0d8f0', 3.8], rim: ['#9fd0c8', 1.8], fill: ['#8fb0c4', '#40423a', 1.6], fog: '#2c404c' },
  { sky: ['#2a2a4c', '#8a4a5c', '#ff9a5a'], stars: 0.2, moon: ['#ffd0b0', 3.4], rim: ['#ff8a52', 2.8], fill: ['#a4a0c4', '#5c4434', 1.6], fog: '#6a4650' }, // Nearly morning.
];
const WEATHER = {
  clear: {}, embers: { rim: ['#ff6a3a', 3], sky: ['#150f1e', '#4a2030', '#b8482a'], fog: '#3a1e26' },
  fog: { sky: ['#2c3444', '#5a6474', '#7e8792'], stars: 0, fog: '#5c6674', fill: ['#a6b2c8', '#55524a', 1.9] },
  rain: { sky: ['#161d2a', '#2e3846', '#4c545e'], stars: 0, fog: '#2c3542', fill: ['#8d9eba', '#46423a', 1.7] },
  snow: { stars: 0.2, fill: ['#b4c4e6', '#6a7488', 1.6] },
  moon: { sky: ['#1a1630', '#5a3a3c', '#d98a3a'], moon: ['#ffd9a0', 5], rim: ['#ffb040', 3] },
  dark: { sky: ['#05070f', '#0c1222', '#1a2036'], moon: ['#8fa8e8', 3.3], fill: ['#6678b0', '#2a2830', 1.2], fog: '#0d1220' },
};
const SNOWED = { tones: ['#808996', '#88919d', '#7a8491', '#8e96a1'], rise: '#a4adbb', surface: 'snow', rough: '#5d5a58' };

const HIGH = 14;
function rainfall(between) {
  const at = [];
  for (let i = 0; i < 380; i++) { const x = between(-10, 10), y = between(0, HIGH), z = between(-11, 11); at.push(x, y, z, x - 0.05, y + between(0.35, 0.7), z - 0.03); }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  shape.userData.own = true;
  const paint = new LineBasicMaterial({ color: '#b9c8e6', transparent: true, opacity: 0.32, depthWrite: false });
  const sheets = [0, HIGH].map(() => { const drops = new LineSegments(shape, paint); drops.frustumCulled = false; return drops; });
  return { things: sheets, tick(dt, time) { const down = (time * 13) % HIGH; sheets[0].position.y = -down; sheets[1].position.y = HIGH - down; } };
}
/** Low banks of mist that slide about between people's knees. */
function mist(between) {
  const disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2), count = disc.attributes.position.count, colors = [];
  for (let i = 0; i < count; i++) colors.push(0.72, 0.78, 0.88, i ? 0 : 0.15); // The first point is the middle.
  disc.setAttribute('color', new Float32BufferAttribute(colors, 4));
  disc.userData.own = true;
  const paint = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, fog: false });
  const banks = Array.from({ length: 11 }, (_, i) => ({ wide: between(3, 5.5), deep: between(2, 3.4), x: between(-7, 7), y: 0.75 + i * 0.05, z: -9 + i * 1.8, pace: between(0.05, 0.13), from: between(0, 6) }));
  const all = new InstancedMesh(disc, paint, banks.length), at = new Matrix4(); // All of it in one call.
  all.frustumCulled = false;
  all.renderOrder = 2;
  const tick = (dt, time) => {
    banks.forEach((b, i) => all.setMatrixAt(i, at.makeScale(b.wide, 1, b.deep).setPosition(b.x + Math.sin(time * b.pace + b.from) * 3, b.y, b.z)));
    all.instanceMatrix.needsUpdate = true;
  };
  tick(0, 0);
  return { things: [all], tick };
}
function falling(random, weather) {
  const { flakes, fall } = snowfall(random, weather === 'embers' ? { count: 90 } : {});
  if (weather === 'embers') { flakes.material.color.set('#ff9a4a').multiplyScalar(2); flakes.material.size = 0.11; }
  return { things: [flakes], tick: fall };
}

/** Builds the place for one hour of a night, from its entry in MISSIONS. */
export function buildNight(kit, { terrain, ground, weather, hour, key }) {
  const root = new Group(), pile = new Pile(), random = seeded(hour * 977 + Number(String(key).replace(/\D/g, ''))), between = (a, b) => a + random() * (b - a);
  const look = LOOKS[ground], snowy = weather === 'snow';
  land(pile, snowy ? '#6c7582' : look.land, -0.02, snowy ? 'snow' : 'mud');
  board(pile, between, terrain, { ...look.board, ...(snowy && SNOWED) });
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell), pair = terrain[cell - 1] !== kind || cell % COLS === 0;
    if (kind === 'wall') look.wall(pile, between, x, z);
    if (kind === 'bale') look.bale(pile, between, x, z);
    if ((kind === 'cart' || kind === 'trough') && pair) pile.put(kind, x + 0.866, FLOOR, z, kind === 'cart' ? CART_TURN : 0);
    if (kind === 'rough') {
      stones(pile, between, x, z, { count: 7, color: look.rubble ?? '#6e6a62' });
      if (weather === 'rain') pile.add('water', new CylinderGeometry(0.6, 0.6, 0.03, 12), '#3a4e64', { at: [x, 0.1, z], scale: [1, 1, 0.7] });
      else if (look.grass) tufts(pile, between, x, z, { count: 4, y: 0.08, color: '#8a7f4a' });
    } else if (look.grass && (kind === 'open' || kind === 'step') && between(0, 1) < look.often) tufts(pile, between, x, z, { count: kind === 'step' ? 8 : 5, color: snowy ? '#a9a88c' : pickFrom(look.grass, between), y: kind === 'step' ? 0.58 : FLOOR });
  });
  look.edge(pile, between);
  lamp(pile, -6.9, -8.2); lamp(pile, 7.1, 6.4);
  pile.build(kit, root);
  root.add(...backdrop(kit, between, { mill: ground !== 'wood' }));
  const sky = { rain: () => rainfall(between), fog: () => mist(between), snow: () => falling(random, weather), embers: () => falling(random, weather) }[weather]?.();
  if (sky) root.add(...sky.things);
  return {
    root, passing: true,
    lights: { shed: new Vector3(0.4, 4.4, -8.8), lamps: [new Vector3(-6.9, 3.4, -8.2), new Vector3(7.1, 3.4, 6.4)] },
    wayOut: [[0.4, -8.6], [0.6, -13], [-2, -24], [-7, -40]],
    air: { ...HOURS[(hour - 1) % HOURS.length], ...WEATHER[weather] },
    tick: sky?.tick,
  };
}

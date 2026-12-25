// The walled tool yard on a wet night, laid out from the battle map: the old chapel lit up behind it, fires on the walls, rain on the stones.
import { BoxGeometry, Color, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, SphereGeometry, TorusGeometry, Vector3 } from '../../../vendor/three.js';
import { spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { TERRAIN } from '../../battle/toolyard.js';
import { wetGround } from '../ground.js';
import { Plants } from '../plants.js';
import { embers, flames, halos, mist, rain, shafts } from '../weather.js';
import { CART_TURN, FLOOR, Pile, backdrop, floorAt, place } from '../yard.js';

/** Where people run to: the gap in the wall beside the shed, then the dark road. */
const WAY_OUT = [[1.5, -8.4], [1.1, -13], [-3, -24], [-9, -40]];
/** Fire baskets: [x, z, height]. The first two are the ones that light the figures. */
const FIRES = [[-7.2, 4.6, 2.5], [7.55, -3.6, 2.5], [-0.35, -8.75, 2.9]];
/** The chapel's windows: [x, bottom, top, half width]. */
const WINDOWS = [[-6.3, 2.2, 5.4, 0.5], [-4.1, 2.2, 6.6, 0.8], [-1.9, 2.2, 5.4, 0.5]];
const WINDOW_Z = -12.3;
const AMBER = '#ff9a3c';

export function buildYard(kit) {
  const root = new Group(), pile = new Pile(), plants = new Plants(), random = seeded(21);
  const between = (a, b) => a + random() * (b - a);
  const { clock, textures } = kit, amber = new Color(AMBER), noise = textures.mudShape;
  const fires = FIRES.map(([x, z, high]) => new Vector3(x, high + 0.45, z));

  walls(pile, plants, between);
  props(pile, between);
  greenery(plants, between);
  pile.build(kit, root);
  root.traverse((node) => { node.frustumCulled = true; }); // Nothing here moves, so what is off the screen need not be drawn.
  root.add(plants.build(clock));
  root.add(wetGround({
    surfaces: textures, terrain: TERRAIN, floor: floorAt, base: FLOOR, clock, lamps: [...fires, new Vector3(4.2, 4.6, -8.6)],
    pools: [[spot(31).x, 0.96, spot(31).z, 0.6, 0.6], ...pairs('trough').map(({ x, z }) => [x, FLOOR + 0.62, z, 1.42, 0.5])],
    windows: WINDOWS.map(([x, , high, half]) => [x, -9.4, half * 1.15, high * 1.7]), places: marks(between),
    colors: { lamp: amber, high: new Color('#0b1a36'), low: new Color('#3a4a72'), moon: new Color('#8fb6d8') },
  }));
  root.add(...backdrop(kit, between));
  root.add(place(kit.model('shed'), 7.4, 5.1, -10.6, -0.42));
  const chapel = kit.piece('chapel', 'chapel');
  chapel.position.set(-4.1, 0, -15);
  chapel.traverse((node) => { node.frustumCulled = true; });
  root.add(chapel);
  root.add(
    mist({ clock, lamps: fires, lampColor: amber, texture: noise, color: new Color('#2b3c5e') }),
    shafts({ clock, windows: WINDOWS.map(([x, low, high, half]) => [x, low, high, WINDOW_Z, half, high * 1.9]), color: amber, texture: noise, strength: 0.08 }),
    halos({ places: [...fires.map(({ x, y, z }) => [x, y, z, 2.3]), ...WINDOWS.map(([x, low, high, half]) => [x, (low + high) / 2, WINDOW_Z, half * 3])], color: amber, strength: 0.22 }),
    flames({ clock, places: fires.map(({ x, y, z }) => [x, y - 0.3, z, 0.62]), texture: noise }),
    embers({ clock, from: fires.map((p) => p.toArray()), between }),
    rain({ clock, lamps: fires, lampColor: amber, between }),
  );

  return {
    root,
    wayOut: WAY_OUT,
    lights: { shed: new Vector3(-2.6, 4.6, -8), lamps: [fires[0], fires[1]] },
    air: {
      sky: ['#060d1f', '#1a2947', '#7a4024'], stars: 0.5, clouds: 1, rift: 1, moon: ['#8fc2ff', 3.7], rim: ['#ffa04e', 1.1], fill: ['#5f92b8', '#2c2a1c', 1.05], fog: '#121d33',
      finish: { haze: 1.4, light: 1.35, contrast: 1.17, color: 1.04, shade: '#040a14', glow: 0.7 },
    },
  };
}

/** What is painted on the ground: shade under everything that stands, water where it would lie, and mud where carts have been. */
function marks(between) {
  const dark = [[-4, -10.2, 6.5, 1.5, 0.75], [-8.4, -2.5, 1.5, 8, 0.7], [8.7, -1, 1.5, 6.5, 0.7], [7.2, -9.6, 4.2, 2.2, 0.75], [6.3, 9.3, 1.4, 1.2, 0.6], [-7.1, -5.4, 1.4, 1.3, 0.7], [7.5, -5.4, 1.4, 1.3, 0.7]];
  const water = [[0.8, 11.2, 4.6, 1.9, 1], [-5.4, 8.9, 2.2, 1.1, 0.8], [6.6, 5.6, 1.1, 1.9, 0.8], [1.4, -8.6, 1.5, 1.1, 0.7], [-7.3, -3.2, 1, 1.6, 0.6]];
  const mud = [[1.6, -14, 3.4, 5.5, 1], [0, 14, 15, 5.5, 0.9], [-12, 2, 4, 16, 1], [12.4, 2, 4, 16, 1], [0, -17, 20, 6, 1]];
  TERRAIN.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'rough') { mud.push([x, z, 1.15, 1.05, 0.85]); water.push([x + between(-0.2, 0.2), z + between(-0.2, 0.2), 0.75, 0.6, 0.55]); }
    if (['bale', 'wall', 'cart', 'trough'].includes(kind)) dark.push([x, z + 0.05, 1.02, 0.95, kind === 'cart' ? 0.7 : 0.62]);
    if (['wall', 'trough'].includes(kind)) water.push([x, z, 1.4, 1.2, 1]); // Seen in the well and the trough, which are higher up.
    if (kind === 'step') dark.push([x, z + 0.75, 1.1, 0.5, 0.5]);
    if (kind === 'open' && between(0, 1) < 0.22) water.push([x + between(-0.5, 0.5), z + between(-0.4, 0.4), between(0.5, 1), between(0.35, 0.6), 0.5]);
  });
  return { dark, water, mud };
}

const STONE = ['#8a857b', '#77736c', '#97907f', '#6c6b6a'];

function walls(pile, plants, between) {
  const wall = (x0, z0, x1, z1, height, out) => {
    const length = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0);
    const along = (t) => [x0 + ((x1 - x0) * t) / length, z0 + ((z1 - z0) * t) / length];
    for (let y = 0, course = 0; y < height; y += 0.46, course++) {
      for (let t = course % 2 ? 0.4 : 0; t < length;) {
        const w = Math.min(between(0.6, 1.15), length - t);
        if (w > 0.2 && !(y + 0.46 >= height && between(0, 1) < 0.4)) {
          const [x, z] = along(t + w / 2);
          pile.add('rock', new BoxGeometry(w - 0.04, 0.43, 0.7 + between(-0.1, 0.1)), STONE[Math.floor(between(0, 4))], { at: [x, y + 0.22, z], turn: [between(-0.015, 0.015), turn, between(-0.015, 0.015)] });
        }
        t += w;
      }
      if (course === 0) for (let t = 0.8; t < length; t += between(1.1, 2.4)) { const [x, z] = along(t); plants.ivy(between, x + out[0] * 0.38, 0.1, z + out[1] * 0.38, out, { count: 46, wide: between(0.5, 1), high: between(0.9, height + 0.4) }); }
    }
    // Buttresses with a pointed cap and a spike of iron.
    for (let t = 0; t <= length + 0.01; t += length / Math.round(length / 4.6)) {
      const [x, z] = along(t);
      pile.add('rock', new BoxGeometry(1.2, 0.5, 1.2), '#6f6b64', { at: [x, 0.25, z], turn: [0, turn, 0] });
      pile.add('rock', new BoxGeometry(0.95, height + 0.7, 0.95), '#7f7a70', { at: [x, (height + 0.7) / 2, z], turn: [0, turn, 0] });
      pile.add('rock', new BoxGeometry(1.15, 0.2, 1.15), '#8f897c', { at: [x, height + 0.78, z], turn: [0, turn, 0] });
      pile.add('rock', new ConeGeometry(0.8, 1.5, 4), '#8a857b', { at: [x, height + 1.5, z], turn: [0, turn + Math.PI / 4, 0] });
      pile.add('iron', new ConeGeometry(0.05, 0.8, 5), '#33353a', { at: [x, height + 2.4, z] });
    }
    for (let t = 0.7; t < length; t += 0.5) {
      const [x, z] = along(t);
      pile.add('iron', new ConeGeometry(0.05, 1, 4), '#33353a', { at: [x, height + 0.4, z] });
    }
  };
  wall(-8.6, -9.6, 0, -9.6, 1.9, [0, 1]);
  wall(-8.6, -9.6, -8.6, 7.2, 1.7, [1, 0]);
  wall(8.8, -6.6, 8.8, 7.2, 1.7, [-1, 0]);
}

/** The middle of everything that fills two hexes side by side, such as a cart or a trough. */
const pairs = (kind) => TERRAIN.flatMap((k, cell) => (k === kind && TERRAIN[cell - 1] !== kind ? [{ x: (spot(cell).x + spot(cell + 1).x) / 2, z: spot(cell).z }] : []));

function props(pile, between) {
  // Cover on the board.
  TERRAIN.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'bale') pile.put('hay', x, FLOOR, z, between(-0.3, 0.3));
    if (kind === 'wall') well(pile, x, z);
    if (kind === 'step') for (let i = 0; i < 6; i++) { // Dressed blocks round the edge. Its top is part of the ground.
      const a = (i + 0.5) * (Math.PI / 3);
      pile.add('rock', new BoxGeometry(0.94, 0.5, 0.2), STONE[(i + cell) % 4], { at: [x + Math.sin(a) * 0.745, 0.32, z + Math.cos(a) * 0.745], turn: [0, a, 0] });
    }
    if (kind === 'rough') for (let i = 0; i < 10; i++) {
      const a = between(0, 6.3), r = between(0.4, 0.85);
      pile.add('rock', new IcosahedronGeometry(between(0.08, 0.2), 0), STONE[i % 4], { at: [x + Math.cos(a) * r, 0.12, z + Math.sin(a) * r], turn: [a, r, 0], scale: [1.2, 0.6, 1] });
    }
  });
  // Stacked against the walls.
  pile.put('hay', -6.9, 0, -7.8, 0.1); pile.put('hay', -5.3, 0, -8, -0.1);
  pile.put('crates', -7.1, 0, -5.4, 1.2, 0.8); pile.put('crates', 7.5, 0, -5.4, -1.3, 0.8); pile.put('plough', 7.6, 0, 2.6, -0.6);
  for (const { x, z } of pairs('trough')) pile.put('trough', x, FLOOR, z);
  for (const { x, z } of pairs('cart')) pile.put('cart', x, FLOOR, z, CART_TURN);
  pile.put('hay', 6.2, -0.03, 9.6, 0.7); // Behind the squad, by the way in.

  for (const [x, z, high] of FIRES) basket(pile, x, z, high);
  // Light inside the chapel.
  for (const [x, low, high, half] of WINDOWS) pile.add('ember', new BoxGeometry(half * 2, high - low, 0.1), '#ffffff', { at: [x, (low + high) / 2, WINDOW_Z - 1.6] });

  for (let i = 0; i < 60; i++) {
    const side = between(0, 1) < 0.5 ? -1 : 1;
    pile.add('rock', new IcosahedronGeometry(between(0.06, 0.24), 0), STONE[i % 4], { at: [side * between(6.9, 8), 0.06, between(-8.5, 9)], turn: [between(0, 3), between(0, 3), 0], scale: [1.2, 0.7, 1] });
  }
}

/** A fire in an iron basket on a post. The flames themselves come from weather.js. */
function basket(pile, x, z, high) {
  const iron = (shape, at, turn) => pile.add('iron', shape, '#2f3136', { at: [x + at[0], at[1], z + at[2]], turn });
  iron(new CylinderGeometry(0.32, 0.42, 0.18, 8), [0, 0.09, 0]);
  iron(new CylinderGeometry(0.06, 0.09, high, 8), [0, high / 2, 0]);
  for (const y of [0.9, 1.8]) iron(new TorusGeometry(0.1, 0.035, 5, 10), [0, y, 0], [Math.PI / 2, 0, 0]);
  iron(new CylinderGeometry(0.3, 0.12, 0.14, 8), [0, high + 0.05, 0]);
  for (const [y, r] of [[high + 0.18, 0.31], [high + 0.5, 0.4]]) iron(new TorusGeometry(r, 0.028, 5, 14), [0, y, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; iron(new ConeGeometry(0.035, 0.72, 4), [Math.cos(a) * 0.37, high + 0.42, Math.sin(a) * 0.37], [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22]); }
  for (let i = 0; i < 7; i++) pile.add('glow', new IcosahedronGeometry(0.11, 0), '#ffb04a', { at: [x + Math.cos(i * 0.9) * 0.16, high + 0.18, z + Math.sin(i * 0.9) * 0.16], turn: [i, i, 0] });
}

function greenery(plants, between) {
  const leaves = ['#a8602a', '#7d3f1e', '#c08a35', '#5c3a1c'];
  for (let i = 0; i < 150; i++) {
    const side = between(0, 1) < 0.5 ? -1 : 1;
    plants.tuft(between, side * between(7.2, 8.4), 0, between(-9, 9), { tall: between(0.25, 0.6) });
  }
  for (let i = 0; i < 130; i++) { const x = between(-9, 9), z = between(8.2, 13.5); if (Math.hypot((x - 0.8) / 4.6, (z - 11.2) / 1.9) > 0.8) plants.tuft(between, x, 0, z, { tall: between(0.25, 0.65) }); }
  for (let i = 0; i < 40; i++) plants.tuft(between, between(-8, 0), 0, between(-9.2, -8.6), { tall: 0.4 });
  // Weeds in the joints, never where they would hide a hex's edge.
  TERRAIN.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'rough') for (let i = 0; i < 4; i++) { const a = between(0, 6.3); plants.tuft(between, x + Math.cos(a) * 0.75, 0.08, z + Math.sin(a) * 0.75, { count: 6, tall: 0.32 }); }
    if (['bale', 'wall'].includes(kind)) for (let i = 0; i < 4; i++) { const a = between(0, 6.3); plants.tuft(between, x + Math.cos(a) * 0.82, FLOOR, z + Math.sin(a) * 0.78, { count: 5, tall: 0.22 }); }
    if (kind === 'open') for (let i = 0; i < 2; i++) plants.leaf(between, x + between(-0.8, 0.8), FLOOR, z + between(-0.7, 0.7), leaves[Math.floor(between(0, 4))]);
  });
  for (let i = 0; i < 90; i++) plants.leaf(between, between(-8, 8), FLOOR - 0.04, between(7.4, 9.6), leaves[i % 4]);
}

/** The old well in the middle of the yard. Nothing gets past it. */
function well(pile, x, z) {
  for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 11; i++) {
    const a = ((i + (ring % 2) / 2) / 11) * Math.PI * 2;
    pile.add('rock', new BoxGeometry(0.44, 0.31, 0.24), STONE[(i * 3 + ring) % 4], { at: [x + Math.cos(a) * 0.72, 0.3 + ring * 0.32, z + Math.sin(a) * 0.72], turn: [0, -a + Math.PI / 2, 0] });
  }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; pile.add('rock', new BoxGeometry(0.54, 0.13, 0.36), STONE[(i + 1) % 4], { at: [x + Math.cos(a) * 0.72, 1.18, z + Math.sin(a) * 0.72], turn: [0, -a + Math.PI / 2, 0] }); }
  for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.13, 1.7, 0.13), '#5f4526', { at: [x + s * 0.68, 1.9, z] });
  pile.add('wood', new CylinderGeometry(0.11, 0.11, 1.4, 8), '#7a5a34', { at: [x, 2.1, z], turn: [0, 0, Math.PI / 2] });
  pile.add('iron', new CylinderGeometry(0.17, 0.13, 0.3, 8), '#43464c', { at: [x + 0.1, 1.6, z] });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pile.add('wood', new BoxGeometry(1.8, 0.05, 0.36), ['#5a4a3a', '#66543f', '#4d3f31'][i], { at: [x, 3.06 - i * 0.17, z + s * (0.14 + i * 0.27)], turn: [s * 0.62, 0, 0] });
}

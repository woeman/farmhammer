// Behind the title: the nave of an iron cathedral with no roof, a great wheel of light at the far end, and the Thunderplough awake in the middle of it.
import { BoxGeometry, CatmullRomCurve3, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute, Group, Mesh, PlaneGeometry, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from '../../../vendor/three.js';
import { seeded } from '../../battle/random.js';
import { ploughShape } from '../cathedral.js';
import { Forge, archFrame, banner, block, chain, lancet, lightWindow, relicOf, share, slab, spire } from '../forge.js';
import { embers, flames, halos, mist, rain, shafts } from '../weather.js';
import { FLOOR, place } from '../yard.js';

const AMBER = '#ff9a3c';
/** Where Boxer stands is the middle of everything. */
const MID = -0.43;
const SIDE = 6.2, BAYS = [2.5, -3.5, -9.5, -15.5, -21.5], END = -27;
const FIRES = [[MID - 3.9, 1.5, 1.2], [MID + 3.9, 1.5, 1.2], [MID - 4.6, 1.5, -6], [MID + 4.6, 1.5, -6]];

export function buildTitle(kit) {
  const root = new Group(), random = seeded(31), between = (a, b) => a + random() * (b - a);
  const { clock, textures } = kit, amber = new Color(AMBER), noise = textures.mudShape;
  const fires = FIRES.map((p) => new Vector3(...p));

  root.add(floor(kit));
  const nave = new Forge();
  for (const z of BAYS) for (const s of [-1, 1]) pier(nave, s, z, random);
  for (const z of BAYS.slice(1)) vault(nave, z);
  farWall(nave);
  // Three steps for him to stand on, with light under their edges.
  for (const [r, y] of [[3.3, 0.1], [2.6, 0.4], [1.9, 0.7]]) {
    nave.add('stone', new CylinderGeometry(r, r + 0.12, 0.3, 6), { at: [MID, y + 0.12, 3], color: '#5d5a5f' });
    nave.add('ember', new CylinderGeometry(r + 0.03, r + 0.03, 0.025, 6, 1, true), { at: [MID, y + 0.2, 3] });
  }
  for (const { x, z } of fires) brazier(nave, x, z);
  const stones = nave.build(kit);
  stones.castShadow = false; // Everything it would darken is dark already.
  root.add(stones);

  // The machine stands square behind him, so its furnace door burns behind his head.
  const engine = place(kit.model('engine'), 9.4, MID + 0.15, -8.6, 0);
  const cathedral = new Mesh(ploughShape(false), relicOf(kit, { value: 0.3 })); // What it carries, made for one 4.5 tall. Banked low, so that Boxer is the brightest.
  cathedral.scale.setScalar(9.4 / 4.5);
  engine.add(cathedral);
  root.add(engine);
  root.add(kit.sky(new SphereGeometry(85, 32, 20)));

  root.add(
    mist({ clock, lamps: fires, lampColor: amber, texture: noise, color: new Color('#33425e'), heights: [0.5, 1.3, 2.6], strength: 0.55 }),
    shafts({ clock, windows: [[MID, 12, 21, END + 1, 4.4, 30], [MID - 4.6, 3, 9, END + 1, 1, 22], [MID + 4.6, 3, 9, END + 1, 1, 22]], color: amber, texture: noise, strength: 0.07 }),
    halos({ places: [[MID, 16, END + 0.6, 8], [MID + 0.1, 4.6, -4.6, 3.4], ...fires.map(({ x, y, z }) => [x, y + 0.2, z, 2])], color: amber, strength: 0.2 }),
    flames({ clock, places: fires.map(({ x, y, z }) => [x, y - 0.1, z, 0.75]), texture: noise }),
    embers({ clock, from: [...fires.map((p) => p.toArray()), [MID - 1.5, 0.3, -5], [MID + 1.7, 0.3, -5], [MID, 0.2, -3]], between, count: 130 }),
    rain({ clock, lamps: fires, lampColor: amber, between, count: 260, middle: -2 }),
  );
  return {
    root,
    wayOut: [[0, -20]],
    lights: { shed: new Vector3(MID, 10.5, -13), lamps: [new Vector3(MID - 0.9, 1.4, 7.4), new Vector3(MID + 3, 4, 5.4)] },
    air: {
      sky: ['#070d1c', '#1d2c4a', '#43303a'], stars: 0.4, clouds: 1, rift: 1.4, moon: ['#a9c8ff', 4.4], rim: ['#ff8a3a', 3.4], fill: ['#5b7fae', '#3a2414', 0.75], fog: '#1c2234',
      finish: { haze: 0.95, light: 1.22, contrast: 1.26, color: 1.05, shade: '#05080f', glow: 0.8 },
    },
  };
}

/** Wet cobbles with a carpet of ploughshares let into them, running to the far wall. */
function floor(kit) {
  const geometry = new PlaneGeometry(120, 50, 1, 1).rotateX(-Math.PI / 2), uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 33, uv.getY(i) * 13.75);
  geometry.setAttribute('color', new Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(0.75), 3));
  const mesh = kit.surface('flags', geometry);
  mesh.position.set(MID, FLOOR, -10);
  mesh.castShadow = false;
  return mesh;
}

const STONE = '#6f6a69', DARK = '#4d4b50';

/** A pillar made of many thin ones, with a buttress behind, and between two of them an arch, a banner and a chain. */
function pier(forge, s, z, random) {
  const x = MID + s * SIDE, put = (geometry, at, options = {}) => forge.add('stone', geometry, { at, color: STONE, ...options });
  put(new CylinderGeometry(1.05, 1.25, 1.1, 8), [x, 0.55, z], { color: DARK });
  put(new CylinderGeometry(0.62, 0.7, 13, 8), [x, 6.5, z], { color: DARK });
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + 0.3; put(new CylinderGeometry(0.17, 0.17, 12.6, 6), [x + Math.cos(a) * 0.72, 6.5, z + Math.sin(a) * 0.72]); }
  for (const y of [4.4, 8.8]) forge.add('iron', new CylinderGeometry(1, 1, 0.26, 8), { at: [x, y, z] });
  put(new CylinderGeometry(1.35, 0.75, 0.9, 8), [x, 13.2, z]);
  spire(forge, 6.5, 1.5, { at: [x, 13.6, z], metal: 'stone', tip: 'brass' });
  // The arch to the next pillar, with tracery, and cloth hanging in it.
  if (z > BAYS.at(-1)) {
    forge.add('stone', archFrame(5, 12, 0.55, 0.7, 0.06, 6), { at: [x, 0.2, z - 3], turn: [0, Math.PI / 2, 0], color: STONE });
    forge.add('iron', new BoxGeometry(0.16, 6.5, 0.16), { at: [x, 7.8, z - 3] });
    for (const f of [-1, 1]) forge.add('iron', archFrame(2.1, 5, 0.16, 0.16, 0, 4), { at: [x, 4.8, z - 3 + f * 1.05], turn: [0, Math.PI / 2, 0] });
  }
  banner(forge, 1.7, 5.4, { at: [x - s * 1.1, 10, z + 0.2], turn: [0, -s * 0.75, 0], random, fold: 0.09, flare: 0.12, emblem: 1.7, torn: 0.16 });
  forge.add('iron', new CylinderGeometry(0.06, 0.06, 2.1, 6), { at: [x - s * 1.1, 10.02, z + 0.2], turn: [0, -s * 0.75, Math.PI / 2] });
  // A lantern on the inner side of the pillar.
  const lamp = [x - s * 1.05, 5.4, z + 0.45];
  forge.add('iron', new BoxGeometry(0.62, 0.1, 0.62), { at: [lamp[0], lamp[1] - 0.05, lamp[2]] });
  for (const turn of [0, -s * Math.PI / 2]) lightWindow(forge, 0.46, 0.95, { at: [lamp[0] - (turn ? s * 0.24 : 0), lamp[1], lamp[2] + (turn ? 0 : 0.24)], turn: [0, turn, 0], deep: 0.08 });
  spire(forge, 0.9, 0.7, { at: [lamp[0], lamp[1] + 0.92, lamp[2]] });
}

/** A pair of ribs that meet over the middle, all that is left of the roof. */
function vault(forge, z) {
  for (const s of [-1, 1]) {
    const line = new CatmullRomCurve3([[s * SIDE, 13.2], [s * SIDE * 0.86, 17], [s * SIDE * 0.5, 20.6], [0, 23.4]].map(([x, y]) => new Vector3(MID + x, y, z)));
    forge.add('stone', new TubeGeometry(line, 10, 0.34, 6), { color: DARK });
    for (const t of [0.25, 0.5, 0.75]) { const p = line.getPoint(t); spire(forge, 1.5, 0.4, { at: [p.x, p.y + 0.2, z], turn: [0, 0, -s * (0.9 - t * 0.7)], tip: null }); }
  }
  forge.add('iron', slab(share(1.5, 3), 0.2, 0.05), { at: [MID, 20.2, z], worn: true });
  chain(forge, [MID, 23.2, z], [MID - SIDE + 0.4, 13.8, z], { sag: 3.2, link: 0.24 });
}

/** The far wall: a wheel of light twelve paces across, whose spokes are ploughshares, over three tall windows. */
function farWall(forge) {
  const wall = lancet(17, 27), wheel = new Vector3(MID, 16, END);
  forge.add('stone', slab(wall, 1.2, 0, 8), { at: [MID, 0, END - 0.9], color: '#2f2e36' });
  forge.add('ember', new CircleGeometry(4.7, 36), { at: [wheel.x, wheel.y, END] });
  forge.add('light', new CircleGeometry(1.2, 18), { at: [wheel.x, wheel.y, END + 0.05] });
  for (const [r, thick] of [[4.8, 0.42], [3.1, 0.16], [1.25, 0.2]]) forge.add('stone', new TorusGeometry(r, thick, 6, 36), { at: [wheel.x, wheel.y, END + 0.15], color: DARK });
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    forge.add('soot', slab(share(0.95, 3.4), 0.16, 0), { at: [wheel.x + Math.sin(a) * 1.3, wheel.y + Math.cos(a) * 1.3, END + 0.2], turn: [0, 0, -a] });
    forge.add('soot', new TorusGeometry(0.62, 0.1, 4, 12), { at: [wheel.x + Math.sin(a + 0.26) * 3.95, wheel.y + Math.cos(a + 0.26) * 3.95, END + 0.18] });
  }
  for (const [x, wide, high] of [[-4.6, 2.2, 8.5], [4.6, 2.2, 8.5], [0, 3, 9.5]]) {
    forge.add('light', new ShapeGeometry(lancet(wide, high), 6), { at: [MID + x, 1.4, END] });
    forge.add('stone', archFrame(wide + 0.7, high + 0.6, 0.5, 0.6, 0, 6), { at: [MID + x, 1.1, END + 0.2], color: DARK });
    for (const f of [-1, 0, 1]) forge.add('soot', new BoxGeometry(0.11, high, 0.14), { at: [MID + x + (f * wide) / 4, 1.4 + high / 2, END + 0.15] });
  }
  for (const s of [-1, 1]) {
    forge.add('stone', block(3, 24, 3, 0.2), { at: [MID + s * 9.6, 12, END - 0.5], color: '#34333c' });
    spire(forge, 13, 3.6, { at: [MID + s * 9.6, 24, END - 0.5], metal: 'stone' });
    for (const y of [6, 13]) lightWindow(forge, 1, 4.6, { at: [MID + s * 9.6, y, END + 1.05], deep: 0.2 });
  }
}

/** A fire basket on a stand of three blades. */
function brazier(forge, x, z) {
  forge.add('iron', new CylinderGeometry(0.08, 0.12, 1.2, 6), { at: [x, 0.7, z] });
  for (let i = 0; i < 3; i++) forge.add('iron', slab(share(0.3, 0.9), 0.05, 0.012), { at: [x + Math.sin(i * 2.1) * 0.3, 0.12, z + Math.cos(i * 2.1) * 0.3], turn: [0, i * 2.1, 0], worn: true });
  forge.add('iron', new CylinderGeometry(0.42, 0.22, 0.32, 8, 1, true), { at: [x, 1.36, z] });
  forge.add('ember', new CylinderGeometry(0.36, 0.3, 0.1, 8), { at: [x, 1.4, z] });
  for (let i = 0; i < 6; i++) spire(forge, 0.34, 0.09, { at: [x + Math.sin(i * 1.047) * 0.41, 1.45, z + Math.cos(i * 1.047) * 0.41], tip: null });
}

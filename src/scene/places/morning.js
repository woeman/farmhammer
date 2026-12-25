// The end of the story. First the farmyard at sunrise, with the whole farm in it and a white door that comes off its pins.
// Then the doorstep, looking out over a field with no edges, which is where it all began.
import { BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from '../../../vendor/three.js';
import { cellAt, spot } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { CROWD } from '../../missions/the-door.js';
import { Pile, backdrop } from '../yard.js';
import { banner, front, rib, sentinel, spire } from './gothic.js';
import { FLOOR, pickFrom, tufts, wall, wheel } from './pieces.js';
import { setUp } from './setting.js';

const BRICK = ['#8e4a38', '#844334', '#97513d', '#7b3f32'], HOUSE_Z = -8;
/** Where the hinge pins are, up the left side of the door. */
const PINS = [2.95, 2.2, 1.35, 0.6];

/** Many copies of one animal, drawn together. `at` lists [x, y, z, turn, size]. */
function herd(kit, name, at) {
  const piece = kit.piece('crowd', name), group = new Group(), spin = new Quaternion(), up = new Vector3(0, 1, 0);
  piece.position.set(0, 0, 0);
  piece.updateMatrixWorld(true);
  piece.traverse((node) => {
    if (!node.isMesh) return;
    const many = new InstancedMesh(node.geometry, node.material, at.length);
    at.forEach(([x, y, z, turn, size], i) => many.setMatrixAt(i, new Matrix4().compose(new Vector3(x, y, z), spin.setFromAxisAngle(up, turn), new Vector3(size, size, size)).multiply(node.matrixWorld)));
    many.receiveShadow = true; // There are too many of them to cast real shadows on a phone. See `under`.
    many.frustumCulled = false;
    group.add(many);
  });
  return group;
}

export function buildMorning(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(71), between = (a, b) => a + random() * (b - a), doorX = spot(3).x;
  house(pile, between, doorX);
  for (const s of [-1, 1]) {
    wall(pile, between, s * 7.6, -7.6, s * 7.6, 3.4, 1.15, { tones: ['#8a8478', '#7d776c', '#948d7e'], posts: false });
    for (let i = 0; i < 26; i++) tufts(pile, between, s * between(6.8, 9.6), between(-7, 10), { count: 4, y: 0, tall: 0.34, color: '#93a05a' });
  }
  pile.put('trough', 6.5, FLOOR, -3.4, 1.4); pile.put('barn', 17, -0.1, -9, -1.2);
  // The road out, and the gatepost where the last lamp goes.
  const post = [6.7, 6.2];
  pile.add('stone', new BoxGeometry(0.62, 1.7, 0.62), '#a39b8a', { at: [post[0], 0.85, post[1]] });
  pile.add('stone', new BoxGeometry(0.76, 0.14, 0.76), '#b8b09c', { at: [post[0], 1.77, post[1]] });
  pile.add('wood', new CylinderGeometry(0.3, 0.24, 0.42, 12), '#8a6a42', { at: [doorX + 1.7, FLOOR + 0.42, HOUSE_Z + 1.35] }); // An empty bucket, on the step.
  // The Thrales' towers, with the sun on them for once.
  for (const s of [-1, 1]) { spire(pile, doorX + s * 7.5, HOUSE_Z - 0.4, 12, { wide: 1.8 }); banner(pile, between, doorX + s * 6.1, HOUSE_Z + 1, 6.4, { long: 3.4 }); sentinel(pile, s * 7.4, -4.6, { turn: -s * 0.8, k: 0.9 }); rib(pile, s * 9, 1, s, { high: 7 }); rib(pile, s * 9, 6, s, { high: 7.8 }); }
  setUp(kit, root, pile, between, {
    floor: { terrain: Array(63).fill('open'), land: { is: 'grass', colors: ['#3c4024', '#6c6034'] }, tile: { is: 'slabs', colors: ['#554c48', '#857868'] }, other: { is: 'gravel', colors: ['#6c5c48', '#948060'] }, joint: 0.9, frames: 0.4, seal: 0.8, wet: 0.45, water: 0.1, dapple: 0.3, places: { other: [[doorX, 11, 2.4, 5, 1]], dark: [[doorX, HOUSE_Z + 0.6, 7, 0.9, 0.5]] } },
    mist: 0.5, drift: ['petals', 'gold'], rays: { places: [[-4, -2.4, 1.7], [-0.6, 2, 1.9], [3.6, -3, 1.6], [5.4, 3, 1.4]], from: [0.45, 0.6, -0.6], color: '#ffa850', strength: 0.14 }, halos: [[doorX, 2, HOUSE_Z - 0.6, 4]],
  });
  root.add(...backdrop(kit, between, { day: true }));

  // The door, the light behind it, and what it turns out to have been guarding.
  const door = new Group(), leaf = new Pile(), pins = [];
  leaf.add('wood', new BoxGeometry(1.72, 3.4, 0.14), '#d5cfc0', { at: [0.86, 1.7, 0] });
  for (const x of [0.45, 1.27]) for (const [y, h] of [[0.8, 1], [2.35, 1.5]]) leaf.add('wood', new BoxGeometry(0.6, h, 0.05), '#bfb8a8', { at: [x, y, 0.09] });
  leaf.add('brass', new CylinderGeometry(0.07, 0.07, 0.12, 9), '#d8a855', { at: [1.55, 1.45, 0.13], turn: [Math.PI / 2, 0, 0] });
  leaf.build(kit, door);
  root.add(door);
  for (const y of PINS) {
    const pin = new Group(), iron = new Pile();
    iron.add('iron', new CylinderGeometry(0.075, 0.075, 0.42, 8), '#3a3d44', {});
    iron.add('brass', new CylinderGeometry(0.115, 0.115, 0.09, 9), '#d8a855', { at: [0, 0.24, 0] });
    iron.build(kit, pin);
    pins.push(pin);
    root.add(pin);
  }
  // Two sorts of curtain at each window, until Nettle gets to them.
  const curtains = new Group(), cloth = new Pile();
  for (const x of WINDOWS) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) cloth.add('soft', new CylinderGeometry(0.09, 0.12, 1.6, 6), k % 2 ? '#2f5a4a' : '#3a6f5a', { at: [doorX + x + s * (0.42 - k * 0.12), 2.2, HOUSE_Z + 0.42] });
  cloth.build(kit, curtains);
  root.add(curtains);
  const calves = [[0.35, 0.3], [-0.35, -0.4]].map(([dx, turn], i) => { const calf = kit.piece('crowd', 'calf'); calf.scale.multiplyScalar(0.62); calf.rotation.y = turn; calf.userData.to = [doorX + dx, 0.75, HOUSE_Z - 0.9 - i * 0.15]; root.add(calf); return calf; });

  // Everyone else who lives here.
  const kinds = [...new Set(CROWD.map((c) => c.kind))];
  for (const kind of kinds) root.add(herd(kit, kind, CROWD.filter((c) => c.kind === kind).map(({ x, z, turn, size }) => [x, FLOOR, z, turn, size])));
  const under = new InstancedMesh(new CircleGeometry(0.42, 10).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: '#1c130c', transparent: true, opacity: 0.42, depthWrite: false }), CROWD.length);
  const big = { hen: 0.5, goose: 0.7, dog: 0.95, sheep: 1.05, pig: 1.15, calf: 1.2, pony: 1.6 };
  CROWD.forEach(({ kind, x, z, size }, i) => under.setMatrixAt(i, new Matrix4().makeScale(size * big[kind], 1, size * big[kind]).setPosition(x + 0.08, FLOOR + 0.015, z - 0.05)));
  under.frustumCulled = false;
  root.add(under);
  // A lamp for each of them, once they have been counted.
  const lamps = new InstancedMesh(new CylinderGeometry(0.13, 0.17, 0.3, 6), kit.stuff('glow'), 80), at = new Matrix4();
  lamps.frustumCulled = false;
  lamps.count = 0;
  const last = new InstancedMesh(new ConeGeometry(0.22, 0.2, 6), kit.stuff('iron'), 80);
  last.frustumCulled = false;
  last.count = 0;
  last.geometry.setAttribute('color', last.geometry.attributes.position.clone());
  last.geometry.attributes.color.array.fill(0.06);
  root.add(lamps, last);
  let bouncing = false;
  const place = {
    root,
    pins: PINS.map((y) => [doorX - 0.84, y, HOUSE_Z + 0.42]),
    post: [post[0], 1.84, post[1]],
    /** Pulls out one pin: `t` goes from 0 to 1. */
    pull(i, t) { const pin = pins[i]; pin.position.set(doorX - 0.84 - t * 0.5, PINS[i] + t * 0.5 - t * t * (PINS[i] + 0.3), HOUSE_Z + 0.42 + t * 0.9); pin.rotation.z = t * 2.4; pin.visible = t < 1; },
    /** Lifts the door off and carries it out of the way. */
    open(t) { door.position.set(doorX - 0.86 + t * 2.6, FLOOR + Math.sin(t * Math.PI) * 0.25, HOUSE_Z + 0.3 + t * 0.55); door.rotation.set(-t * 0.16, t * 0.12, 0); },
    run(t) { bouncing = t >= 1; calves.forEach((calf, i) => { const [x, y, z] = calf.userData.to, k = Math.min(1, Math.max(0, t * 1.3 - i * 0.3)); calf.visible = k > 0; calf.position.set(doorX + (x - doorX) * k + (1 - k) * (i ? -1.6 : 1.6), FLOOR + (y - FLOOR) * k + Math.abs(Math.sin(k * 14)) * 0.18, z + (1 - k) * 4.4); calf.rotation.y = k < 1 ? Math.PI : [0.3, -0.4][i]; }); },
    eat() { curtains.visible = false; },
    light(x, y, z) {
      at.makeTranslation(x, y + 0.15, z); lamps.setMatrixAt(lamps.count++, at); lamps.instanceMatrix.needsUpdate = true;
      at.makeTranslation(x, y + 0.38, z); last.setMatrixAt(last.count++, at); last.instanceMatrix.needsUpdate = true;
    },
    reset() { PINS.forEach((_, i) => place.pull(i, 0)); place.open(0); place.run(0); curtains.visible = true; lamps.count = last.count = 0; },
    lights: { shed: new Vector3(doorX + 1.5, 3.6, HOUSE_Z + 4.5), lamps: [new Vector3(-5, 3, 2), new Vector3(post[0], 2.6, post[1])] },
    wild: { birds: { kind: 'doves', count: 16 } },
    wayOut: [[doorX, 9], [doorX, 18]],
    air: { sky: ['#28406c', '#e08a54', '#ffd48a'], clouds: 1, stars: 0, moon: ['#ffc888', 4.4], rim: ['#ffb45c', 3.6], fill: ['#8494bc', '#5c4028', 1.3], fog: '#8a5c40', finish: { haze: 1.2, light: 1.25, contrast: 1.18, color: 1.05, shade: '#0c0608', glow: 0.8 } },
    tick(dt, time) { if (bouncing) calves.forEach((calf, i) => { calf.position.y = calf.userData.to[1] + Math.abs(Math.sin(time * 5 + i * 1.3)) * 0.4; }); },
  };
  return place;
}

const WINDOWS = [-4.6, -2.6, 2.6, 4.6];
/** The front of the farmhouse, with a room behind the door and the sun going into it. */
function house(pile, between, doorX) {
  const z = HOUSE_Z, part = (x, y, w, h) => pile.add('stone', new BoxGeometry(w, h, 0.5), '#8a4a39', { at: [doorX + x, y, z] });
  part(-3.65, 2.6, 5.5, 5.2); part(3.65, 2.6, 5.5, 5.2); part(0, 4.4, 1.85, 1.6);
  for (let i = 0; i < 90; i++) { const x = between(-6.2, 6.2), y = between(0.2, 5); if (Math.abs(x) > 1.2 || y > 3.8) pile.add('stone', new BoxGeometry(between(0.4, 0.62), 0.2, 0.08), pickFrom(BRICK, between), { at: [doorX + x, y, z + 0.26] }); }
  for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.2, 3.5, 0.3), '#e9e4d6', { at: [doorX + s * 0.98, 1.85, z + 0.24] });
  pile.add('wood', new BoxGeometry(2.4, 0.26, 0.4), '#e9e4d6', { at: [doorX, 3.62, z + 0.28] });
  pile.add('stone', new BoxGeometry(3.6, 0.22, 1.5), '#b0a896', { at: [doorX + 0.5, FLOOR + 0.05, z + 1] });
  for (const x of WINDOWS) {
    pile.add('wood', new BoxGeometry(1.24, 1.9, 0.12), '#e9e4d6', { at: [doorX + x, 2.2, z + 0.27] });
    pile.add('soft', new BoxGeometry(1.02, 1.68, 0.1), '#39424e', { at: [doorX + x, 2.2, z + 0.31] });
    pile.add('wood', new BoxGeometry(1.4, 0.12, 0.34), '#e9e4d6', { at: [doorX + x, 1.2, z + 0.36] });
    pile.add('wood', new BoxGeometry(1.24, 1.2, 0.12), '#e9e4d6', { at: [doorX + x, 4.35, z + 0.27] });
    pile.add('soft', new BoxGeometry(1.02, 1, 0.1), '#39424e', { at: [doorX + x, 4.35, z + 0.31] });
  }
  pile.add('stone', new BoxGeometry(13.6, 0.3, 4), '#5a5550', { at: [doorX, 6, z - 1.2], turn: [0.6, 0, 0] });
  for (const x of [-5, 5]) pile.add('stone', new BoxGeometry(0.9, 1.8, 0.9), '#7d4234', { at: [doorX + x, 7.2, z - 1.6] });
  // The hall: wallpaper, a rug, and a sofa.
  pile.add('soft', new BoxGeometry(4.4, 4, 0.1), '#d8b06a', { at: [doorX, 2, z - 2.6] });
  pile.add('wood', new BoxGeometry(4.4, 0.1, 2.6), '#9a6c42', { at: [doorX, FLOOR, z - 1.3] });
  pile.add('soft', new BoxGeometry(1.7, 0.45, 0.8), '#a8443c', { at: [doorX, 0.42, z - 0.95] });
  pile.add('soft', new BoxGeometry(1.7, 0.7, 0.24), '#963a34', { at: [doorX, 0.95, z - 1.4] });
}

/** Looking out from the doorstep. The furrows run on across the next field, and the next, and there is no wall and no hedge. */
export function buildField(kit) {
  const root = new Group(), pile = new Pile(), random = seeded(172), between = (a, b) => a + random() * (b - a), x0 = spot(3).x;
  // Furrows, not very straight, with what is left of the light in them.
  for (let k = -9; k <= 9; k++) for (let i = 0; i < 26; i++) {
    const z = 3 - i * 2.2, x = x0 + k * (1.5 + i * 0.05) + Math.sin(i * 0.5 + k) * 0.22;
    pile.add('mud', new BoxGeometry(0.62, 0.16, 2.35), k % 2 ? '#6a4a2c' : '#745232', { at: [x, 0.03, z], turn: [0, Math.cos(i * 0.5 + k) * 0.05, 0] });
    if (k % 3 === 0) pile.add('glow', new BoxGeometry(0.09, 0.04, 2.3), '#ffb04a', { at: [x + 0.5, 0.05, z], turn: [0, Math.cos(i * 0.5 + k) * 0.05, 0] });
    else if (i < 9) tufts(pile, between, x + 0.75, z, { count: 3, spread: 0.6, y: 0, tall: 0.3, color: '#a8a85a' });
  }
  pile.add('stone', new BoxGeometry(6, 0.24, 2), '#b0a896', { at: [x0, 0.06, spot(cellAt(3, 7)).z + 0.95] });
  // The stones where the wall came down in the snow, and a gate that is standing open.
  for (let i = 0; i < 30; i++) { const x = (i % 2 ? 1 : -1) * between(4.4, 16); pile.add('stone', new IcosahedronGeometry(between(0.16, 0.36), 0), pickFrom(['#8f8878', '#a39b8a'], between), { at: [x, 0.12, -7 + between(-0.7, 0.7)], turn: [x, i, 0], scale: [1.2, 0.7, 1] }); }
  for (const s of [-1, 1]) pile.add('wood', new CylinderGeometry(0.1, 0.12, 1.5, 7), '#8a7254', { at: [x0 + s * 3.2, 0.75, -7] });
  for (const y of [0.4, 0.8, 1.2]) pile.add('wood', new BoxGeometry(0.07, 0.11, 2.6), '#e9e4d6', { at: [x0 + 3.2, y, -8.4] });
  wheel(pile, x0 - 5.8, 0.5, -5.4, { r: 0.6, turn: [0.3, 0.5, 0] });
  // The old great door, a long way out in the field, standing open with the sun coming through it.
  front(pile, x0 + 0.5, -25, { wide: 10, high: 15, door: true });
  for (const s of [-1, 1]) for (const [z, high] of [[-10, 7], [-15, 8], [-20, 9]]) rib(pile, x0 + s * (9 - z * 0.08), z, s, { high });
  setUp(kit, root, pile, between, {
    floor: { terrain: Array(63).fill('open'), land: { is: 'grass', colors: ['#4a4a24', '#887a3c'] }, tile: { is: 'grass', colors: ['#4a4a24', '#887a3c'] }, joint: 0, wet: 0.3, dapple: 0.3 },
    mist: 0.7, drift: ['seeds', 'gold'], rays: { places: [[-5, -4, 2], [0, -6, 2.4], [5, -3, 2]], from: [0.1, 0.5, -0.85], color: '#ffa850', strength: 0.13 }, halos: [[x0 + 0.5, 6, -26, 12]],
  });
  root.add(...backdrop(kit, between, { day: true, mill: false }));
  const moon = new Pile();
  moon.add('moon', new CircleGeometry(6.5, 48), '#e6cfa6', { at: [x0 - 4, 13.5, -60] });
  moon.build(kit, root);
  // The flower. Nobody saw who brought it.
  const flower = new Group(), petals = new Pile(), at = spot(cellAt(3, 7));
  petals.add('wood', new CylinderGeometry(0.018, 0.018, 0.5, 5), '#5f7a3a', { at: [0, 0.25, 0], turn: [0, 0, 0.12] });
  for (let i = 0; i < 6; i++) petals.add('soft', new IcosahedronGeometry(0.07, 0), '#f4ead6', { at: [-0.03 + Math.cos(i * 1.05) * 0.09, 0.52, Math.sin(i * 1.05) * 0.09] });
  petals.add('soft', new IcosahedronGeometry(0.05, 0), '#ffc24a', { at: [-0.03, 0.54, 0] });
  petals.build(kit, flower);
  flower.position.set(at.x + 0.34, 0.2, at.z + 0.6);
  root.add(flower);
  return {
    root, flower,
    lights: { shed: new Vector3(x0, 3, 9), lamps: [new Vector3(x0 - 6, 2, -2), new Vector3(x0 + 6, 2, -2)] },
    wild: { birds: { kind: 'doves', count: 14 } },
    wayOut: [[0, -8], [0, -20]],
    reset() { flower.visible = false; },
    air: { sky: ['#2c4878', '#e89058', '#ffd48a'], clouds: 1, stars: 0, moon: ['#ffc888', 3.8], rim: ['#ffb45c', 4], fill: ['#8494bc', '#6a4c2c', 1.25], fog: '#94643f', finish: { haze: 1.2, light: 1.25, contrast: 1.18, color: 1.05, shade: '#0c0608', glow: 0.8 } },
  };
}

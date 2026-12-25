// The walled tool yard at night, laid out from the battle map. The `kit` decides what
// each surface is made of.
import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, CircleGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector3, mergeGeometries,
} from '../../vendor/three.js';
import { COLS, ROWS, spot } from '../battle/hex.js';
import { seeded } from '../battle/random.js';
import { TERRAIN } from '../battle/toolyard.js';

export const FLOOR = 0.16;
/** The hay cart's own length runs front to back, so it is turned to lie along a row. */
export const CART_TURN = Math.PI / 2 + 0.06;
const COLD = new Color('#dfe8ff');
const HEIGHTS = { step: 0.42, rough: -0.07, trench: -0.1 };
let underfoot = TERRAIN;
/** Tells `floorAt` about the ground of the battle on screen. */
export const setGround = (terrain) => { underfoot = terrain; };
/** How high someone's feet are on a hex. */
export const floorAt = (cell) => FLOOR + (HEIGHTS[underfoot[cell]] ?? 0);
/** Where people run to: the gap in the wall beside the shed, then the dark road. */
const WAY_OUT = [[1.5, -8.4], [1.1, -13], [-3, -24], [-9, -40]];

/** Collects small shapes and joins the ones that share a surface, so the yard draws quickly. */
export class Pile {
  parts = {};
  pieces = [];

  /** Stands a detailed piece from the props among the shapes. */
  put(name, x, y, z, turn = 0, scale = 1, tilt = 0) {
    this.pieces.push({ name, at: [x, y, z], turn: [tilt, turn, 0], scale: typeof scale === 'number' ? [scale, scale, scale] : scale });
    return this;
  }

  add(surface, geometry, color, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1 } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    const s = typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale);
    g.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), s));
    const count = g.attributes.position.count, c = new Color(color), colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) c.toArray(colors, i * 3);
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    if (surface !== 'moon') boxUv(g);
    (this.parts[surface] ??= []).push(g);
    return this;
  }

  build(kit, parent) {
    for (const [surface, list] of Object.entries(this.parts)) {
      const joined = mergeGeometries(list);
      joined.userData.own = true; // Nothing else uses it, so it can go when the place does.
      parent.add(kit.surface(surface, joined));
    }
    for (const { name, at, turn, scale } of this.pieces) {
      const piece = kit.piece('props', name);
      piece.position.set(...at);
      piece.rotation.set(...turn, 'YXZ');
      piece.scale.set(...scale);
      parent.add(piece);
    }
  }
}

/** Lays textures on flat, by whichever way each face points. */
function boxUv(g) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
    uv[i * 2] = u * 0.3; uv[i * 2 + 1] = v * 0.3;
  }
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
}

export function buildYard(kit) {
  const root = new Group();
  const pile = new Pile();
  const random = seeded(21);
  const between = (a, b) => a + random() * (b - a);

  ground(pile, between);
  walls(pile, between);
  props(pile, between);
  pile.build(kit, root);
  root.add(...backdrop(kit, between));
  root.add(place(kit.model('shed'), 7.4, 5.1, -10.6, -0.42));

  return {
    root,
    wayOut: WAY_OUT,
    lights: {
      shed: new Vector3(4.2, 5, -7.4),
      lamps: LAMPS.map(([x, z]) => new Vector3(x, 3.4, z)),
    },
  };
}

const LAMPS = [[-6.95, 4.4], [7.5, -3.6]];

/** The crook that carries Old Major's skull. It stands on the ground beside whoever keeps it. */
export function makeLantern(kit) {
  const crook = new Group(), swing = new Group(), pile = new Pile();
  pile.add('iron', new CylinderGeometry(0.04, 0.055, 2.5, 6), '#2d2f34', { at: [0, 1.25, 0] });
  pile.add('iron', new TorusGeometry(0.24, 0.04, 6, 14, Math.PI), '#2d2f34', { at: [-0.24, 2.48, 0] });
  pile.build(kit, crook);
  const skull = kit.model('skull');
  fit(skull, 1.3);
  skull.position.y -= 1.3;
  swing.add(skull);
  swing.position.set(-0.48, 2.5, 0);
  crook.add(swing);
  const lit = [];
  skull.traverse((node) => { if (node.isMesh) lit.push(node.material); });
  const warm = lit.map((m) => m.emissive.clone()), own = new Color();
  /** Turns its light, and the light it throws, cold white and back again. */
  const chill = (light, on) => {
    if (on) own.copy(light.color);
    light.color.copy(on ? COLD : own);
    lit.forEach((m, i) => { m.emissive.copy(on ? COLD : warm[i]); });
  };
  const strong = lit.map((m) => m.emissiveIntensity);
  /** How much light is left in it, from 0 to 1. */
  const glow = (k) => lit.forEach((m, i) => { m.emissiveIntensity = strong[i] * k; });
  return { crook, swing, chill, glow };
}

/** Damson's lamp: a stall lamp on a hazel stick, a good deal older than the farm. */
export function makeLamp(kit) {
  const crook = new Group(), swing = new Group(), stick = new Pile(), lamp = new Pile();
  stick.add('wood', new CylinderGeometry(0.035, 0.05, 2.3, 6), '#7a5a34', { at: [0, 1.15, 0] });
  stick.add('wood', new TorusGeometry(0.2, 0.035, 6, 12, Math.PI), '#7a5a34', { at: [-0.2, 2.28, 0] });
  stick.build(kit, crook);
  lamp.add('iron', new TorusGeometry(0.1, 0.02, 5, 10), '#8a7a5a', { at: [0, -0.08, 0] });
  lamp.add('brass', new ConeGeometry(0.24, 0.22, 6), '#a87f3a', { at: [0, -0.26, 0] });
  lamp.add('brass', new CylinderGeometry(0.21, 0.24, 0.09, 6), '#a87f3a', { at: [0, -0.86, 0] });
  for (let i = 0; i < 6; i++) lamp.add('brass', new CylinderGeometry(0.014, 0.014, 0.5, 4), '#a87f3a', { at: [Math.cos(i * 1.047) * 0.2, -0.59, Math.sin(i * 1.047) * 0.2] });
  lamp.build(kit, swing);
  const flame = new Mesh(new CylinderGeometry(0.13, 0.17, 0.42, 6), new MeshStandardMaterial({ color: '#000', emissive: '#ffb04a', emissiveIntensity: 4.5 }));
  flame.position.y = -0.59;
  swing.add(flame);
  swing.position.set(-0.4, 2.28, 0);
  crook.add(swing);
  return { crook, swing, chill() {}, glow(k) { flame.material.emissiveIntensity = 4.5 * k; } };
}

/** Quill's quick cover: planks and scrap iron, riveted together. */
export function makeBarricade(kit) {
  const holder = new Group(), pile = new Pile();
  for (const [x, turn] of [[-0.42, 0.1], [0, -0.05], [0.42, 0.08]]) pile.add('wood', new BoxGeometry(0.36, 1.2, 0.09), '#7d5c33', { at: [x, 0.58, 0], turn: [-0.12, 0, turn] });
  pile.add('iron', new BoxGeometry(1.35, 0.17, 0.07), '#4a4d54', { at: [0, 0.82, 0.05], turn: [-0.12, 0, 0.1] });
  pile.add('iron', new BoxGeometry(1.35, 0.17, 0.07), '#4a4d54', { at: [0, 0.36, 0.1], turn: [-0.12, 0, -0.07] });
  for (const x of [-0.45, 0.45]) pile.add('wood', new BoxGeometry(0.1, 1.05, 0.1), '#5f4526', { at: [x, 0.42, -0.34], turn: [0.75, 0, 0] });
  for (const [x, y] of [[-0.42, 0.79], [0, 0.83], [0.42, 0.87], [-0.42, 0.39], [0, 0.36], [0.42, 0.33]]) pile.add('glow', new CylinderGeometry(0.035, 0.035, 0.05, 6), '#ffb04a', { at: [x, y, 0.13], turn: [Math.PI / 2, 0, 0] });
  pile.build(kit, holder);
  return holder;
}

/** Scales a model to a height and stands it on the ground. Raw models are about 1.9 tall, centred. */
export function fit(model, height) {
  const { min, max } = model.userData.bounds;
  model.scale.setScalar(height / (max.y - min.y));
  model.position.y = -min.y * model.scale.y;
}

export function place(model, height, x, z, turn) {
  const holder = new Group();
  fit(model, height);
  holder.add(model);
  holder.position.set(x, FLOOR, z);
  holder.rotation.y = turn;
  holder.userData.model = model;
  return holder;
}

function ground(pile, between) {
  pile.add('mud', new PlaneGeometry(90, 90, 26, 26), '#3a332c', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.02, -14] });
  const slab = new CylinderGeometry(0.93, 0.98, 0.18, 6);
  const tones = ['#7a7468', '#6e6a62', '#857c6c', '#66645f', '#776c5b'];
  for (let cell = 0; cell < COLS * ROWS; cell++) {
    const { x, z } = spot(cell), kind = TERRAIN[cell];
    const turn = [between(-0.012, 0.012), 0, between(-0.012, 0.012)], tone = tones[Math.floor(between(0, tones.length))];
    if (kind === 'step') {
      pile.add('stone', new CylinderGeometry(0.94, 0.98, 0.6, 6), '#958c7c', { at: [x, 0.28, z] });
      continue;
    }
    if (kind !== 'rough') {
      pile.add('stone', slab, tone, { at: [x, 0.07 + between(-0.02, 0.02), z], turn });
      continue;
    }
    // Broken paving and wet ruts.
    pile.add('mud', new CylinderGeometry(0.93, 0.98, 0.1, 6), '#4a3b2b', { at: [x, 0.04, z] });
    for (let i = 0; i < 9; i++) {
      const a = between(0, 6.3), r = between(0.25, 0.75);
      pile.add('stone', new IcosahedronGeometry(between(0.1, 0.22), 0), tone, { at: [x + Math.cos(a) * r, 0.1, z + Math.sin(a) * r], turn: [a, r, 0], scale: [1, 0.6, 1] });
    }
    for (const o of [-0.28, 0.3]) pile.add('water', new BoxGeometry(0.16, 0.02, 1.1), '#1d2b36', { at: [x + o, 0.095, z], turn: [0, 0.3, 0] });
  }
}

function walls(pile, between) {
  const wall = (x0, z0, x1, z1, height) => {
    const length = Math.hypot(x1 - x0, z1 - z0), turn = -Math.atan2(z1 - z0, x1 - x0);
    const along = (t) => [x0 + ((x1 - x0) * t) / length, z0 + ((z1 - z0) * t) / length];
    for (let y = 0, course = 0; y < height; y += 0.62, course++) {
      for (let t = course % 2 ? 0.55 : 0; t < length;) {
        const w = Math.min(between(0.9, 1.5), length - t);
        if (w > 0.2 && !(y + 0.62 >= height && between(0, 1) < 0.22)) {
          const [x, z] = along(t + w / 2);
          pile.add('stone', new BoxGeometry(w - 0.06, 0.57, 0.7 + between(-0.08, 0.08)), ['#6a655d', '#5b5853', '#756d61'][Math.floor(between(0, 3))], { at: [x, y + 0.3, z], turn: [0, turn, 0] });
        }
        t += w;
      }
    }
    for (let t = 0; t <= length + 0.01; t += length / Math.round(length / 4.6)) {
      const [x, z] = along(t);
      pile.add('stone', new BoxGeometry(1.05, height + 0.9, 1.05), '#67625a', { at: [x, (height + 0.9) / 2, z], turn: [0, turn, 0] });
      pile.add('stone', new ConeGeometry(0.86, 1.1, 4), '#55524e', { at: [x, height + 1.45, z], turn: [0, turn + Math.PI / 4, 0] });
    }
    for (let t = 0.7; t < length; t += 0.62) {
      const [x, z] = along(t);
      pile.add('iron', new ConeGeometry(0.06, 0.95, 4), '#33353a', { at: [x, height + 0.45, z] });
    }
  };
  wall(-8.3, -9.6, 0.9, -9.6, 2.4);
  wall(-8.3, -9.6, -8.3, 4.6, 1.8);
  wall(8.6, -6.6, 8.6, 4.6, 1.8);
}

function props(pile, between) {
  const bale = (x, y, z, turn) => pile.put('hay', x, y, z, turn);
  // Cover on the board. A cart or trough fills two hexes side by side.
  const pairs = (kind) => TERRAIN.flatMap((k, cell) => (k === kind && TERRAIN[cell - 1] !== kind ? [{ x: (spot(cell).x + spot(cell + 1).x) / 2, z: spot(cell).z }] : []));
  TERRAIN.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (kind === 'bale') bale(x, FLOOR, z, between(-0.3, 0.3));
    if (kind === 'wall') well(pile, x, z);
  });
  // Stacked against the walls.
  bale(-6.9, 0, -7.8, 0.1); bale(-5.3, 0, -8, -0.1);
  pile.put('crates', -7.1, 0, -5.4, 1.2, 0.8); pile.put('rack', -7.75, 0, -1, Math.PI / 2, 1.05); pile.put('crates', 7.5, 0, -5.4, -1.3, 0.8); pile.put('plough', 7.7, 0, 2.6, -0.6);

  // A water trough and a hay cart, each across two hexes.
  for (const { x, z } of pairs('trough')) pile.put('trough', x, FLOOR, z);
  for (const { x, z } of pairs('cart')) pile.put('cart', x, FLOOR, z, CART_TURN);

  for (const [x, z] of LAMPS) {
    pile.add('iron', new CylinderGeometry(0.07, 0.12, 3.2, 6), '#2d2f34', { at: [x, 1.6, z] });
    pile.add('glow', new CylinderGeometry(0.17, 0.12, 0.42, 6), '#ffb04a', { at: [x, 3.42, z] });
    pile.add('iron', new ConeGeometry(0.34, 0.4, 6), '#2d2f34', { at: [x, 3.84, z] });
    pile.add('iron', new CylinderGeometry(0.24, 0.18, 0.09, 6), '#2d2f34', { at: [x, 3.2, z] });
  }

  for (let i = 0; i < 46; i++) {
    const side = between(0, 1) < 0.5 ? -1 : 1;
    pile.add('stone', new IcosahedronGeometry(between(0.08, 0.26), 0), '#5b564e', { at: [side * between(6.9, 7.8), 0.05, between(-8.5, 9)], turn: [between(0, 3), between(0, 3), 0] });
  }
}

/** The old well in the middle of the yard. Nothing gets past it. */
function well(pile, x, z) {
  pile.add('stone', new CylinderGeometry(0.78, 0.84, 1.05, 10), '#807868', { at: [x, 0.6, z] });
  pile.add('water', new CylinderGeometry(0.6, 0.6, 0.04, 12), '#0d141b', { at: [x, 1.12, z] });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    pile.add('stone', new BoxGeometry(0.42, 0.2, 0.26), i % 2 ? '#958c7c' : '#857c6c', { at: [x + Math.cos(a) * 0.72, 1.2, z + Math.sin(a) * 0.72], turn: [0, -a + Math.PI / 2, 0] });
  }
  for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.13, 1.7, 0.13), '#5f4526', { at: [x + s * 0.68, 1.9, z] });
  pile.add('wood', new CylinderGeometry(0.11, 0.11, 1.4, 8), '#7a5a34', { at: [x, 2.1, z], turn: [0, 0, Math.PI / 2] });
  pile.add('iron', new CylinderGeometry(0.17, 0.13, 0.3, 8), '#43464c', { at: [x + 0.1, 1.6, z] });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pile.add('wood', new BoxGeometry(1.8, 0.05, 0.36), ['#5a4a3a', '#66543f', '#4d3f31'][i], { at: [x, 3.06 - i * 0.17, z + s * (0.14 + i * 0.27)], turn: [s * 0.62, 0, 0] });
}

/**
 * Harvest moon, hills and the old windmill, for the low camera angles. By `day` there is no moon, and the hills are greener.
 * Leave the windmill out where the story is about building one.
 */
export function backdrop(kit, between, { day = false, mill: standing = true } = {}) {
  const far = new Pile();
  if (!day) far.add('moon', new CircleGeometry(8, 48), '#ff9a3e', { at: [-5, 10.5, -62] });
  const hill = (z, base, rise, color, step) => {
    const shape = new Shape();
    shape.moveTo(-90, -6);
    for (let x = -90; x <= 90; x += step) shape.lineTo(x, base + Math.sin(x * 0.07 + z) * rise + between(0, rise * 0.5));
    shape.lineTo(90, -6);
    far.add('far', new ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false }), color, { at: [0, 0, z] });
  };
  hill(-56, 4.4, 1.8, day ? '#6d6f74' : '#20222f', 4);
  hill(-46, 2.2, 1.2, day ? '#4b5240' : '#15161f', 3);
  const mill = [13, 0, -44];
  if (standing) {
    far.add('far', new CylinderGeometry(1.3, 2.5, 10, 8), '#101118', { at: [mill[0], 6, mill[2]] });
    far.add('far', new ConeGeometry(1.8, 2.4, 8), '#101118', { at: [mill[0], 12.1, mill[2]] });
  }
  for (let k = 0; k < 4 && standing; k++) {
    const a = 0.5 + (k * Math.PI) / 2;
    far.add('far', new BoxGeometry(6.6, 0.3, 0.2), '#101118', { at: [mill[0] + Math.cos(a) * 3.3, 10.6 + Math.sin(a) * 3.3, mill[2] + 2.4], turn: [0, 0, a] });
    far.add('far', new BoxGeometry(4.8, 1.3, 0.1), '#101118', { at: [mill[0] + Math.cos(a) * 4.1 - Math.sin(a) * 0.75, 10.6 + Math.sin(a) * 4.1 + Math.cos(a) * 0.75, mill[2] + 2.3], turn: [0, 0, a] });
  }
  for (let i = 0; i < 16; i++) {
    const x = between(-44, 44), h = between(2.5, 5);
    if (Math.abs(x - mill[0]) < 4) continue;
    far.add('far', new ConeGeometry(between(0.9, 1.6), h, 5), day ? '#363d30' : '#12131b', { at: [x, 2 + h / 2, -43] });
  }
  const holder = new Group();
  far.build(kit, holder);
  return [holder, kit.sky(new SphereGeometry(85, 32, 20))];
}

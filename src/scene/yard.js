// What every place is built with: piles of shapes, the lanterns, the barricade and the far hills.
// The `kit` decides what each surface is made of.
import {
  BoxGeometry, BufferGeometry, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, CircleGeometry, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector3, mergeGeometries,
} from '../../vendor/three.js';
import { COLS, ROWS, spot } from '../battle/hex.js';
import { seeded } from '../battle/random.js';
import { TERRAIN } from '../battle/toolyard.js';
import { joinLevels, lightShadow, thin } from './levels.js';
import { Plants } from './plants.js';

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

/** How much light each relic needs, because some came to us nearly black and others nearly white. */
const RELIC_LIGHT = { tracery: 0.6, mossarch: 1.3, arches: 1.4, church: 1, crypt: 2.3, graves: 2.2, tower: 2.5, hangtree: 2.2, rootree: 1.1, well: 2, stook: 1.1, pot: 1.6, lantern: 1.6, scarecrow: 1.5, mine: 1.4, cliff: 0.85 };

/** Numbers from a packed attribute, as plain ones. */
const plain = (attribute, size) => { const out = []; for (let i = 0; i < attribute.count; i++) for (let k = 0; k < size; k++) out.push(attribute.getComponent(i, k)); return new Float32BufferAttribute(out, size); };

/** The shape of a piece from a file of many, where it stands in that file, with nothing packed. */
export function shapeOf(piece) {
  piece.updateMatrixWorld(true);
  let shape = null;
  piece.traverse((node) => {
    if (!node.isMesh) return;
    shape = new BufferGeometry().setIndex([...node.geometry.index.array]);
    shape.userData.levels = node.geometry.userData.levels;
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) shape.setAttribute(name, plain(node.geometry.attributes[name], size));
    shape.applyMatrix4(node.matrixWorld);
  });
  return shape;
}

/** With more points than this, a joined shape casts its shadow from fewer. */
const MANY = 2400;

/** Collects small shapes and joins the ones that share a surface, so the yard draws quickly. */
export class Pile {
  parts = {};
  pieces = [];
  relics = [];
  /** Leaves and grass, which bend in the wind. */
  plants = new Plants();
  /** Where its lamps and fires burn, [x, y, z], so that weather.js can light the air round them. */
  lamps = [];
  fires = [];

  /** Stands a detailed piece from the props among the shapes. */
  put(name, x, y, z, turn = 0, scale = 1, tilt = 0) {
    this.pieces.push({ name, at: [x, y, z], turn: [tilt, turn, 0], scale: typeof scale === 'number' ? [scale, scale, scale] : scale });
    return this;
  }

  /** Stands one of the old things from relics.glb here. However many there are, they are drawn at once. `tint` darkens or colours one: a number, or [red, green, blue]. */
  relic(name, x, y, z, turn = 0, scale = 1, tint = 1) {
    this.relics.push({ name, at: [x, y, z], turn, scale, tint: typeof tint === 'number' ? [tint, tint, tint] : tint });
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

  /** Moves everything of one surface to another, so that they are drawn together. `bright` makes up for how light the first one was. */
  join(from, to, bright = 1) {
    for (const g of this.parts[from] ?? []) { const { array } = g.attributes.color; for (let i = 0; i < array.length; i++) array[i] *= bright; (this.parts[to] ??= []).push(g); }
    delete this.parts[from];
  }

  build(kit, parent) {
    for (const [surface, list] of Object.entries(this.parts)) {
      const joined = mergeGeometries(list);
      joined.userData.own = true; // Nothing else uses it, so it can go when the place does.
      const big = joined.attributes.position.count > MANY;
      const mesh = kit.surface(surface, big ? lightShadow(joined, 0.09) : joined);
      parent.add(big ? thin(mesh) : mesh);
    }
    if (this.relics.length) {
      let paint = null;
      const shapes = this.relics.map(({ name, at, turn, scale, tint }) => {
        const piece = kit.piece('relics', name), shape = shapeOf(piece), k = RELIC_LIGHT[name] ?? 1, colors = new Float32Array(shape.attributes.position.count * 3);
        piece.traverse((node) => { if (node.isMesh) paint = node.material; });
        for (let i = 0; i < colors.length; i++) colors[i] = k * tint[i % 3];
        shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
        return shape.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(0, turn, 0)), new Vector3(scale, scale, scale)));
      }), joined = joinLevels(mergeGeometries(shapes), shapes), mesh = thin(new Mesh(joined, paint));
      joined.userData.own = true;
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
    if (this.plants.at.length) parent.add(this.plants.build(kit.clock));
    // Pieces of one kind are drawn together.
    for (const name of new Set(this.pieces.map((piece) => piece.name))) {
      const list = this.pieces.filter((piece) => piece.name === name), piece = kit.piece('props', name);
      piece.position.set(0, 0, 0); piece.rotation.set(0, 0, 0); piece.scale.set(1, 1, 1);
      piece.updateMatrixWorld(true);
      piece.traverse((node) => {
        if (!node.isMesh) return;
        const many = thin(new InstancedMesh(node.geometry, node.material, list.length));
        list.forEach(({ at, turn, scale }, i) => many.setMatrixAt(i, new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn, 'YXZ')), new Vector3(...scale)).multiply(node.matrixWorld)));
        many.castShadow = many.receiveShadow = true;
        parent.add(many);
      });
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

/**
 * Harvest moon, hills and the old windmill, for the low camera angles. By `day` there is no moon, and the hills are greener.
 * Leave the windmill out where the story is about building one.
 */
export function backdrop(kit, between, { day = false, mill: standing = true } = {}) {
  const far = new Pile();
  if (!day) far.add('moon', new CircleGeometry(11, 48), '#ff9a3e', { at: [-5, 12.5, -66] });
  // A ring of black iron as wide as the sky, long broken, and older than the farm.
  for (const [r, from, long] of [[21, 0.35, 1.5], [21, 2.15, 0.62], [23.5, 0.9, 0.7], [23.5, 2.05, 0.9]]) far.add('far', new TorusGeometry(r, 0.42, 4, 24, long), day ? '#8d8f98' : '#0c0d13', { at: [-5, 10, -64], turn: [0, 0, from], scale: [1, 1, 0.4] });
  for (let i = 0; i < 16; i++) { const a = 0.4 + i * 0.09; if (i % 5 !== 3) far.add('far', new BoxGeometry(0.35, 2.6, 0.3), day ? '#8d8f98' : '#0c0d13', { at: [-5 + Math.cos(a) * 22.2, 10 + Math.sin(a) * 22.2, -64], turn: [0, 0, a - Math.PI / 2] }); }
  // The great silos on the skyline, built like churches, with their fires lit.
  for (const [x, high, wide] of [[-34, 15, 5], [-27, 21, 4], [-20, 13, 4.4], [24, 24, 5], [30.5, 17, 4], [38, 20, 5]]) {
    const tone = day ? '#5a5c64' : '#0e0f16', z = -52 + (x % 3);
    far.add('far', new BoxGeometry(wide, high * 0.6, 2.4), tone, { at: [x, high * 0.3, z] });
    far.add('far', new ConeGeometry(wide * 0.62, high * 0.46, 4), tone, { at: [x, high * 0.82, z], turn: [0, Math.PI / 4, 0] });
    for (const s of [-1, 1]) far.add('far', new ConeGeometry(wide * 0.2, high * 0.42, 4), tone, { at: [x + s * wide * 0.52, high * 0.56, z + 0.6] });
    for (const y of [0.2, 0.42]) far.add('glow', new BoxGeometry(0.34, high * 0.12, 0.1), '#ffb04a', { at: [x + (y > 0.3 ? 0.5 : -0.6), high * y, z + 1.25] });
  }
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

// The walled tool yard at night. Every art style builds this same yard; each one
// passes its own `kit`, which decides what the surfaces are made of.
import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, Euler, ExtrudeGeometry, Float32BufferAttribute, Group, IcosahedronGeometry,
  Matrix4, PlaneGeometry, CircleGeometry, Quaternion, RingGeometry, Shape, SphereGeometry, TorusGeometry, Vector3, mergeGeometries,
} from '../../vendor/three.js';
import { allHexes, hexAt, neighbours } from './hex.js';
import { seeded } from './textures.js';
import { poseBoxer } from './boxer.js';

export const BOXER_HEX = [4, 6];
export const PLOUGH_AT = { x: -1.7, z: -1.6, turn: 0.32 };
const BOXER_HEIGHT = 3.5;
const PLOUGH_HEIGHT = 6.4;


/** Collects small shapes and joins the ones that share a surface, so the yard draws quickly. */
class Pile {
  parts = {};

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
    for (const [surface, list] of Object.entries(this.parts)) parent.add(kit.surface(surface, mergeGeometries(list)));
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
  root.add(...marks(kit));

  const shed = place(kit.model('shed'), 7.4, 5.1, -10.6, -0.42);
  const plough = place(kit.model('engine'), PLOUGH_HEIGHT, PLOUGH_AT.x, PLOUGH_AT.z, PLOUGH_AT.turn);
  const stand = hexAt(...BOXER_HEX);
  const boxer = place(kit.model('boxer'), BOXER_HEIGHT, stand.x, stand.z, 0.02);
  const boxerPose = poseBoxer(boxer, kit);
  root.add(shed, plough, boxer);

  // Old Major's skull, in its lantern, hung from an iron crook beside Boxer.
  const crook = hexAt(2, 7);
  const lantern = new Group();
  lantern.position.set(crook.x + 0.62, 3.46, crook.z);
  const skull = kit.model('skull');
  fit(skull, 1.9);
  skull.position.y -= 1.9;
  skull.rotation.y = 0.35;
  lantern.add(skull);
  root.add(lantern);

  const smoke = kit.smoke?.(root, { x: PLOUGH_AT.x - 0.9, y: PLOUGH_HEIGHT - 0.7, z: PLOUGH_AT.z - 1.6 });

  return {
    root,
    lights: {
      furnace: new Vector3(PLOUGH_AT.x + 0.9, 3.1, PLOUGH_AT.z + 3),
      skull: new Vector3(crook.x + 0.62, 2.1, crook.z),
      shed: new Vector3(4.2, 5, -7.4),
      lamps: [new Vector3(-6.7, 3.4, 4.4), new Vector3(6.9, 3.4, -3.6)],
    },
    /** `time` is in seconds. */
    update(time) {
      boxerPose(time);
      const step = Math.sin(time * 1.7);
      plough.position.y = 0.16 + step * 0.03;
      plough.rotation.z = Math.sin(time * 0.85) * 0.006;
      lantern.rotation.z = Math.sin(time * 1.2) * 0.07;
      lantern.rotation.x = Math.sin(time * 0.9 + 1) * 0.04;
      smoke?.(time);
    },
  };
}

/** Scales a model to a height and stands it on the ground. Raw models are about 1.9 tall, centred. */
function fit(model, height) {
  const { min, max } = model.userData.bounds;
  model.scale.setScalar(height / (max.y - min.y));
  model.position.y = -min.y * model.scale.y;
}

function place(model, height, x, z, turn) {
  const holder = new Group();
  fit(model, height);
  holder.add(model);
  holder.position.set(x, 0.16, z);
  holder.rotation.y = turn;
  holder.userData.model = model;
  return holder;
}

function ground(pile, between) {
  pile.add('mud', new PlaneGeometry(90, 90, 26, 26), '#3a332c', { turn: [-Math.PI / 2, 0, 0], at: [0, -0.02, -14] });
  const slab = new CylinderGeometry(0.93, 0.98, 0.18, 6);
  const tones = ['#7a7468', '#6e6a62', '#857c6c', '#66645f', '#776c5b'];
  for (const [col, row] of allHexes()) {
    const { x, z } = hexAt(col, row);
    pile.add('stone', slab, tones[Math.floor(between(0, tones.length))], { at: [x, 0.07 + between(-0.02, 0.02), z], turn: [between(-0.012, 0.012), 0, between(-0.012, 0.012)] });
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
  const bale = (x, y, z, turn) => {
    pile.add('hay', new BoxGeometry(1.7, 0.85, 1), '#c79a45', { at: [x, y + 0.42, z], turn: [0, turn, 0] });
    for (const o of [-0.45, 0.45]) pile.add('wood', new BoxGeometry(0.06, 0.89, 1.04), '#5a4326', { at: [x + Math.cos(turn) * o, y + 0.42, z - Math.sin(turn) * o], turn: [0, turn, 0] });
  };
  const spot = (c, r) => { const { x, z } = hexAt(c, r); return [x, z]; };
  // Cover on the board.
  const [ax, az] = spot(5, 3); bale(ax, 0.16, az, 0.25); bale(ax + 0.1, 1.01, az, 0.6);
  const [bx, bz] = spot(6, 3); bale(bx, 0.16, bz, 0.1);
  const [dx, dz] = spot(0, 5); bale(dx, 0.16, dz, 1.3);
  // Stacked against the walls.
  bale(-6.9, 0, -7.8, 0.1); bale(-5.1, 0, -8, -0.1); bale(-6, 0.85, -7.9, 0.05);

  // Water trough, across two hexes.
  const [tx, tz] = spot(5, 7), [ux] = spot(6, 7), mid = (tx + ux) / 2;
  pile.add('stone', new BoxGeometry(2.9, 0.75, 0.16), '#7d786d', { at: [mid, 0.53, tz - 0.5] });
  pile.add('stone', new BoxGeometry(2.9, 0.75, 0.16), '#7d786d', { at: [mid, 0.53, tz + 0.5] });
  for (const s of [-1, 1]) pile.add('stone', new BoxGeometry(0.16, 0.75, 1.1), '#7d786d', { at: [mid + s * 1.4, 0.53, tz] });
  pile.add('water', new BoxGeometry(2.66, 0.05, 0.9), '#1d2b36', { at: [mid, 0.74, tz] });

  // Hay cart, left where it stopped.
  const [cx, cz] = spot(5, 1), tilt = 0.14;
  pile.add('wood', new BoxGeometry(3, 0.16, 1.7), '#70522f', { at: [cx, 1.16, cz], turn: [0, 0.2, tilt] });
  for (const s of [-1, 1]) {
    for (let i = -2; i <= 2; i++) pile.add('wood', new BoxGeometry(0.12, 0.8, 0.1), '#5f4526', { at: [cx + i * 0.66 + s * 0.16, 1.62 + i * 0.09, cz + s * 0.8 - i * 0.13], turn: [0, 0.2, tilt] });
    pile.add('wood', new BoxGeometry(3, 0.14, 0.09), '#7a5a34', { at: [cx + s * 0.16, 2, cz + s * 0.8], turn: [0, 0.2, tilt] });
    const wx = cx + s * 0.2 - 0.3, wz = cz + s * 1.02;
    pile.add('wood', new TorusGeometry(0.82, 0.09, 5, 16), '#4d3820', { at: [wx, 1, wz], turn: [0, 0.2, 0] });
    for (let k = 0; k < 4; k++) pile.add('wood', new BoxGeometry(1.6, 0.08, 0.07), '#6a4c2a', { at: [wx, 1, wz], turn: [0, 0.2, (k * Math.PI) / 4] });
    pile.add('iron', new CylinderGeometry(0.15, 0.15, 0.26, 8), '#33353a', { at: [wx, 1, wz], turn: [Math.PI / 2, 0, 0.2] });
  }
  pile.add('hay', new IcosahedronGeometry(1, 1), '#b98c3d', { at: [cx, 1.6, cz], scale: [1.35, 0.7, 0.72] });

  // Lamp posts, and the crook that carries the skull lantern.
  for (const [x, z] of [[-6.7, 4.4], [6.9, -3.6]]) {
    pile.add('iron', new CylinderGeometry(0.07, 0.12, 3.2, 6), '#2d2f34', { at: [x, 1.6, z] });
    pile.add('glow', new CylinderGeometry(0.17, 0.12, 0.42, 6), '#ffb04a', { at: [x, 3.42, z] });
    pile.add('iron', new ConeGeometry(0.34, 0.4, 6), '#2d2f34', { at: [x, 3.84, z] });
    pile.add('iron', new CylinderGeometry(0.24, 0.18, 0.09, 6), '#2d2f34', { at: [x, 3.2, z] });
  }
  const { x, z } = hexAt(2, 7);
  pile.add('iron', new CylinderGeometry(0.055, 0.08, 3.5, 6), '#2d2f34', { at: [x, 1.8, z] });
  pile.add('iron', new TorusGeometry(0.31, 0.055, 6, 14, Math.PI), '#2d2f34', { at: [x + 0.31, 3.52, z] });
  pile.add('stone', new CylinderGeometry(0.34, 0.44, 0.34, 7), '#5f5b54', { at: [x, 0.3, z] });

  // Tools dropped in the mud.
  for (const [tx2, tz2, turn] of [[-7.2, -2.4, 0.2], [-7.3, 0.4, -0.15], [7.6, 1.8, 0.1]]) {
    pile.add('wood', new CylinderGeometry(0.05, 0.05, 2.5, 5), '#7a5a34', { at: [tx2, 1.25, tz2], turn: [0, 0, turn] });
    pile.add('iron', new BoxGeometry(0.5, 0.08, 0.1), '#43464c', { at: [tx2 - Math.sin(turn) * 1.25, 2.5, tz2] });
    for (let i = -1; i <= 1; i++) pile.add('iron', new ConeGeometry(0.035, 0.6, 4), '#43464c', { at: [tx2 - Math.sin(turn) * 1.5 + i * 0.2, 2.8, tz2] });
  }
  for (let i = 0; i < 46; i++) {
    const side = between(0, 1) < 0.5 ? -1 : 1;
    pile.add('stone', new IcosahedronGeometry(between(0.08, 0.26), 0), '#5b564e', { at: [side * between(6.9, 7.8), 0.05, between(-8.5, 9)], turn: [between(0, 3), between(0, 3), 0] });
  }
}

/** Harvest moon, hills and the old windmill, for the low camera angles. */
function backdrop(kit, between) {
  const far = new Pile();
  far.add('moon', new CircleGeometry(8, 48), '#ff9a3e', { at: [-5, 10.5, -62] });
  const hill = (z, base, rise, color, step) => {
    const shape = new Shape();
    shape.moveTo(-90, -6);
    for (let x = -90; x <= 90; x += step) shape.lineTo(x, base + Math.sin(x * 0.07 + z) * rise + between(0, rise * 0.5));
    shape.lineTo(90, -6);
    far.add('far', new ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false }), color, { at: [0, 0, z] });
  };
  hill(-56, 4.4, 1.8, '#20222f', 4);
  hill(-46, 2.2, 1.2, '#15161f', 3);
  const mill = [13, 0, -44];
  far.add('far', new CylinderGeometry(1.3, 2.5, 10, 8), '#101118', { at: [mill[0], 6, mill[2]] });
  far.add('far', new ConeGeometry(1.8, 2.4, 8), '#101118', { at: [mill[0], 12.1, mill[2]] });
  for (let k = 0; k < 4; k++) {
    const a = 0.5 + (k * Math.PI) / 2;
    far.add('far', new BoxGeometry(6.6, 0.3, 0.2), '#101118', { at: [mill[0] + Math.cos(a) * 3.3, 10.6 + Math.sin(a) * 3.3, mill[2] + 2.4], turn: [0, 0, a] });
    far.add('far', new BoxGeometry(4.8, 1.3, 0.1), '#101118', { at: [mill[0] + Math.cos(a) * 4.1 - Math.sin(a) * 0.75, 10.6 + Math.sin(a) * 4.1 + Math.cos(a) * 0.75, mill[2] + 2.3], turn: [0, 0, a] });
  }
  for (let i = 0; i < 16; i++) {
    const x = between(-44, 44), h = between(2.5, 5);
    if (Math.abs(x - mill[0]) < 4) continue;
    far.add('far', new ConeGeometry(between(0.9, 1.6), h, 5), '#12131b', { at: [x, 2 + h / 2, -43] });
  }
  const holder = new Group();
  far.build(kit, holder);
  return [holder, kit.sky(new SphereGeometry(85, 32, 20))];
}

/** Where Boxer can move, and the lane the war machine is about to plough. */
function marks(kit) {
  const outline = (inner, outer) => new RingGeometry(inner, outer, 6, 1, Math.PI / 2);
  const list = (hexes, geometry, y) => mergeGeometries(hexes.map(([c, r]) => {
    const { x, z } = hexAt(c, r);
    return geometry.clone().rotateX(-Math.PI / 2).translate(x, y, z);
  }));
  const lane = [[3, 5], [3, 6], [4, 7], [4, 8]];
  const taken = new Set([...lane, [5, 7]].map(String));
  const moves = neighbours(...BOXER_HEX).filter((h) => !taken.has(String(h)));
  return [
    kit.mark('select', list([BOXER_HEX], outline(0.72, 0.9), 0.2)),
    kit.mark('move', list(moves, outline(0.78, 0.88), 0.2)),
    kit.mark('danger', list(lane, outline(0.7, 0.88), 0.2)),
  ];
}


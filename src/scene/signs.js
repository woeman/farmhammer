// The things a mission is about: grafts, the lit hex, the wagon and its pony, the winch.
// `sync` shows whatever the rules say is there now, and the stage animates the moments in between.
import { AdditiveBlending, BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry } from '../../vendor/three.js';
import { ROWS, cellAt, spot } from '../battle/hex.js';
import { wheel } from './places/pieces.js';
import { Pile, floorAt } from './yard.js';

const beam = (height, radius, strength) => {
  const mesh = new Mesh(new CylinderGeometry(radius * 0.8, radius, height, 20, 1, true).translate(0, height / 2, 0), new MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: strength, side: DoubleSide, depthWrite: false, blending: AdditiveBlending }));
  mesh.frustumCulled = false;
  return mesh;
};
const flat = (geometry, color, opacity) => {
  const mesh = new Mesh(geometry.rotateX(-Math.PI / 2), new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  mesh.position.y = 0.05;
  mesh.renderOrder = 1;
  return mesh;
};

const MAKE = {
  /** A folded iron limb with an amber heart, standing where it landed. */
  graft(kit) {
    const holder = new Group(), turning = new Group(), pile = new Pile();
    pile.add('iron', new CylinderGeometry(0.13, 0.17, 0.75, 8), '#4a4d54', { at: [0, 0.62, 0], turn: [0, 0, 0.5] });
    pile.add('iron', new CylinderGeometry(0.09, 0.13, 0.7, 8), '#5b5f67', { at: [0.02, 1.12, 0], turn: [0, 0, -0.62] });
    pile.add('brass', new CylinderGeometry(0.17, 0.17, 0.24, 12), '#b98a3e', { at: [-0.18, 0.92, 0], turn: [Math.PI / 2, 0, 0] });
    pile.add('glow', new CylinderGeometry(0.1, 0.1, 0.27, 12), '#ffb04a', { at: [-0.18, 0.92, 0], turn: [Math.PI / 2, 0, 0] });
    for (const o of [-0.09, 0, 0.09]) pile.add('iron', new ConeGeometry(0.04, 0.3, 5), '#6a6e76', { at: [0.27, 1.44, o], turn: [0, 0, -0.5] });
    pile.build(kit, turning);
    holder.add(turning, beam(3.2, 0.5, 0.2), flat(new RingGeometry(0.5, 0.66, 24), '#ffb347', 0.8));
    holder.userData.turning = turning;
    return holder;
  },
  soon() { const holder = new Group(); holder.add(beam(7, 0.62, 0.12), flat(new RingGeometry(0.62, 0.8, 6, 1, Math.PI / 2), '#ffd27a', 0.8)); return holder; },
  light() { const holder = new Group(); holder.add(beam(4.5, 0.75, 0.26), flat(new CircleGeometry(0.85, 6, Math.PI / 2), '#ffd27a', 0.5)); return holder; },
  /** The hex the wagon will roll onto. Stand here to stop it. */
  next() { const holder = new Group(); holder.add(flat(new RingGeometry(0.66, 0.88, 6, 1, Math.PI / 2), '#dfe6ff', 0.75)); return holder; },
  /** The rim of the hole in the threshing floor. The hole itself is part of the barn. */
  pit() { const holder = new Group(); holder.add(flat(new RingGeometry(0.8, 0.95, 6, 1, Math.PI / 2), '#ffb347', 0.8)); return holder; },
  wheel() { const holder = new Group(); holder.add(flat(new RingGeometry(0.68, 0.88, 6, 1, Math.PI / 2), '#ffd27a', 0.8)); return holder; },
  winch(kit) {
    const holder = new Group(), pile = new Pile();
    for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.14, 1.1, 0.2), '#5f4526', { at: [s * 0.62, 0.55, 0.62] });
    pile.add('wood', new CylinderGeometry(0.22, 0.22, 1.1, 10), '#7a5a34', { at: [0, 0.85, 0.62], turn: [0, 0, Math.PI / 2] });
    for (const o of [-0.25, 0, 0.25]) pile.add('iron', new TorusGeometry(0.24, 0.04, 6, 14), '#43464c', { at: [o, 0.85, 0.62], turn: [0, Math.PI / 2, 0] });
    for (let k = 0; k < 4; k++) pile.add('iron', new BoxGeometry(0.06, 1.1, 0.06), '#5b5f67', { at: [0.76, 0.85, 0.62], turn: [(k * Math.PI) / 4, 0, 0] });
    pile.build(kit, holder);
    holder.add(flat(new RingGeometry(0.68, 0.88, 6, 1, Math.PI / 2), '#ff9a6b', 0.85));
    return holder;
  },
  wagon(kit) {
    const holder = new Group(), pile = new Pile();
    pile.add('wood', new BoxGeometry(1.7, 0.16, 1.9), '#5f4526', { at: [0, 0.78, -0.1] });
    // An open top, so the animals inside can be seen.
    for (const s of [-1, 1]) {
      pile.add('wood', new BoxGeometry(0.09, 0.5, 1.9), '#8a3a26', { at: [s * 0.83, 1.1, -0.1] });
      pile.add('wood', new BoxGeometry(1.7, 0.5, 0.09), '#8a3a26', { at: [0, 1.1, -0.1 + s * 0.93] });
      for (const z of [-0.95, -0.1, 0.75]) pile.add('wood', new BoxGeometry(0.1, 1.15, 0.1), '#4d3820', { at: [s * 0.83, 1.4, z] });
      pile.add('wood', new BoxGeometry(0.1, 0.1, 1.95), '#d8c9a4', { at: [s * 0.83, 1.96, -0.1] });
      pile.add('wood', new BoxGeometry(0.07, 0.07, 1.7), '#5f4526', { at: [s * 0.34, 0.95, 1.6] });
    }
    for (const [name, x, z, turn] of [['sheep', -0.36, -0.35, 0.25], ['pig', 0.4, -0.45, -0.3], ['hen', 0.35, 0.5, 0.6], ['goose', -0.3, 0.6, 0.1]]) {
      const animal = kit.piece('livestock', name);
      animal.position.set(x, 0.86, z);
      animal.rotation.y = turn;
      holder.add(animal);
    }
    pile.build(kit, holder);
    const wheels = [];
    for (const [x, z] of [[-0.98, -0.75], [0.98, -0.75], [-0.98, 0.6], [0.98, 0.6]]) {
      const turning = new Group(), rim = new Pile();
      wheel(rim, 0, 0, 0, { r: 0.55 });
      rim.build(kit, turning);
      const side = new Group();
      side.rotation.y = Math.PI / 2;
      side.position.set(x, 0.62, z);
      side.add(turning);
      holder.add(side);
      wheels.push(turning);
    }
    const pony = kit.piece('livestock', 'pony');
    pony.position.set(0, 0, 1.55);
    holder.add(pony);
    Object.assign(holder.userData, { wheels, pony });
    return holder;
  },
};

export function createSigns(scene, kit) {
  const shown = new Map();
  const road = (at) => ({ x: (spot(cellAt(3, Math.min(at, ROWS - 1))).x + (at < ROWS - 1 ? spot(cellAt(3, at + 1)).x : spot(cellAt(3, at)).x)) / 2, z: spot(cellAt(3, Math.min(at, ROWS - 1))).z });

  function put(sign) {
    let item = shown.get(sign.id);
    if (item?.kind !== sign.kind) {
      if (item) item.root.removeFromParent();
      item = { kind: sign.kind, root: MAKE[sign.kind](kit) };
      shown.set(sign.id, item);
    }
    item.sign = sign;
    scene.add(item.root);
    item.root.visible = true;
    return item;
  }

  return {
    /** `carrier` gives the 3D group of a unit by id, for things people pick up. */
    sync(signs, carrier) {
      for (const [id, { root }] of shown) if (!signs.some((s) => s.id === id)) root.removeFromParent();
      for (const sign of signs) {
        const { root } = put(sign);
        if (sign.kind === 'wagon') { const { x, z } = road(sign.at); root.position.set(x, 0.16, z); }
        else if (sign.by) { carrier(sign.by).add(root); root.position.set(0, 1.55, -0.3); } else { const { x, z } = spot(sign.cell); root.position.set(x, floorAt(sign.cell), z); }
      }
    },
    clear() { for (const { root } of shown.values()) root.removeFromParent(); shown.clear(); },
    get: (id) => shown.get(id)?.root,
    /** Signs with words on them, for the screen to label: [{ sign, x, y, z }]. */
    labels() { return [...shown.values()].filter((i) => i.root.parent === scene && (i.sign.text || i.sign.pins !== undefined)).map(({ sign, root }) => ({ sign, x: root.position.x, y: root.position.y + (sign.pins !== undefined ? 2.5 : 0.1), z: root.position.z + (sign.pins !== undefined ? 0 : 0.75) })); },
    roll(at, tween) {
      const wagon = shown.get('wagon').root, { wheels, pony } = wagon.userData, from = wagon.position.clone(), to = road(at);
      return tween(900, (t) => {
        const k = t * t * (3 - 2 * t);
        wagon.position.set(from.x + (to.x - from.x) * k, from.y, from.z + (to.z - from.z) * k);
        for (const w of wheels) w.rotation.z = -k * 2.7;
        pony.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.08;
      });
    },
    /** All four wheels fall off at once. */
    collapse(tween) {
      const wagon = shown.get('wagon').root, { wheels } = wagon.userData;
      return tween(700, (t) => {
        const k = Math.min(1, t * 1.8) ** 2;
        wheels.forEach((w, i) => { w.parent.rotation.x = 0; w.parent.position.y = 0.62 - 0.5 * k; w.parent.position.x = (i % 2 ? 1 : -1) * (0.98 + 0.55 * k); w.rotation.x = (i % 2 ? 1 : -1) * 1.4 * k; });
        wagon.children[0] && (wagon.position.y = 0.16 - 0.32 * k);
      });
    },
    update(time) {
      for (const { kind, root } of shown.values()) if (kind === 'graft') { root.userData.turning.rotation.y = time * 1.1; root.userData.turning.position.y = Math.sin(time * 2.2) * 0.07; }
    },
  };
}

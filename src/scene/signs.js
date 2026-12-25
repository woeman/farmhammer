// The things a mission is about: grafts, the lit hex, the wagon and its pony, the winch.
// `sync` shows whatever the rules say is there now, and the stage animates the moments in between.
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry, Vector3 } from '../../vendor/three.js';
import { ROWS, cellAt, spot } from '../battle/hex.js';
import { wheel } from './places/pieces.js';
import { JOB_THINGS } from './places/camp.js';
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

/** Four wheels that can turn, for a wagon. */
function wheelsFor(kit, holder) {
  return [[-0.98, -0.75], [0.98, -0.75], [-0.98, 0.6], [0.98, 0.6]].map(([x, z]) => {
    const turning = new Group(), rim = new Pile(), side = new Group();
    wheel(rim, 0, 0, 0, { r: 0.55 });
    rim.build(kit, turning);
    side.rotation.y = Math.PI / 2;
    side.position.set(x, 0.62, z);
    side.add(turning);
    holder.add(side);
    return turning;
  });
}
/** Stripes across a hex, so that lamplight can be told from other marks without its colour. */
function stripes(size = 0.88, bands = 4) {
  const half = (y) => (Math.abs(y) <= size / 2 ? size * 0.866 : (size - Math.abs(y)) * 1.732), points = [];
  for (let i = 0; i < bands; i++) {
    const from = -size + (i + 0.25) * (2 * size / bands), to = from + size / bands;
    const cuts = [from, ...[-size / 2, size / 2].filter((y) => y > from && y < to), to];
    for (let k = 1; k < cuts.length; k++) {
      const [a, b] = [cuts[k - 1], cuts[k]], [wa, wb] = [half(a), half(b)];
      points.push(-wa, a, 0, wa, a, 0, wb, b, 0, -wa, a, 0, wb, b, 0, -wb, b, 0);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  return geometry;
}

/** Something to do on a hex, drawn as it is before or after it has been done. */
const task = (kind, done) => (kit) => {
  const holder = new Group(), pile = new Pile();
  JOB_THINGS[kind](pile, done);
  pile.build(kit, holder);
  if (!done) holder.add(flat(new RingGeometry(0.76, 0.9, 6, 1, Math.PI / 2), '#8fe0b8', 0.85), beam(3, 0.5, 0.09));
  return holder;
};

const CAP_TOP = 5.4; // The top of the mast that the mill's cap hangs from.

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
  /** One of the Company's survey stakes, with its flag up. */
  stake(kit) {
    const holder = new Group(), pile = new Pile();
    for (let k = 0; k < 4; k++) pile.add('wood', new CylinderGeometry(0.07, 0.07, 0.42, 6), k % 2 ? '#e8e2d2' : '#b8402c', { at: [0.42, 0.21 + k * 0.42, -0.3] });
    pile.add('hay', new BoxGeometry(0.62, 0.4, 0.04), '#d8e6d0', { at: [0.76, 1.46, -0.3], turn: [0, 0.2, 0.06] });
    pile.add('hay', new BoxGeometry(0.62, 0.1, 0.05), '#2f7a58', { at: [0.76, 1.46, -0.3], turn: [0, 0.2, 0.06] });
    pile.build(kit, holder);
    holder.add(flat(new RingGeometry(0.72, 0.86, 6, 1, Math.PI / 2), '#8fe0b8', 0.75), beam(3, 0.4, 0.1));
    return holder;
  },
  ...Object.fromEntries(Object.keys(JOB_THINGS).flatMap((kind) => [[kind, task(kind, false)], [`${kind}-done`, task(kind, true)]])),
  /** A pool of light to stay out of. */
  lamplight() {
    const holder = new Group();
    holder.add(flat(new CircleGeometry(0.88, 6, Math.PI / 2), '#ffb347', 0.2), flat(stripes(), '#ffd27a', 0.5), beam(2.6, 0.7, 0.05));
    return holder;
  },
  /** Under the mill, for its label. */
  mill() { const holder = new Group(); holder.add(flat(new RingGeometry(0.8, 0.92, 6, 1, Math.PI / 2), '#ffe2ad', 0.85)); return holder; },
  /** The hole where one was, and the stake lying beside it. */
  pulled(kit) {
    const holder = new Group(), pile = new Pile();
    pile.add('mud', new CylinderGeometry(0.14, 0.18, 0.06, 8), '#241d16', { at: [0.42, 0.02, -0.3] });
    pile.add('wood', new CylinderGeometry(0.06, 0.06, 1.5, 6), '#c9b79a', { at: [0.1, 0.08, -0.62], turn: [0, 0.4, Math.PI / 2] });
    pile.build(kit, holder);
    return holder;
  },
  /** The same wagon as campaign 1's, painted over, with the mill's beams on it. */
  timber(kit) {
    const holder = new Group(), pile = new Pile(), beams = [];
    pile.add('wood', new BoxGeometry(1.7, 0.16, 2.1), '#5f4526', { at: [0, 0.78, -0.1] });
    for (const s of [-1, 1]) {
      pile.add('wood', new BoxGeometry(0.09, 0.3, 2.1), '#2f4a3a', { at: [s * 0.83, 0.98, -0.1] });
      for (const z of [-1, 0.8]) pile.add('wood', new BoxGeometry(0.1, 0.95, 0.1), '#4d3820', { at: [s * 0.83, 1.3, z] });
      pile.add('wood', new BoxGeometry(0.07, 0.07, 1.7), '#5f4526', { at: [s * 0.34, 0.95, 1.6] });
    }
    pile.build(kit, holder);
    for (let i = 0; i < 6; i++) {
      const load = new Pile(), log = new Group();
      load.add('wood', new BoxGeometry(0.34, 0.3, 3.1), ['#b98d55', '#a87d49', '#c49a62'][i % 3], {});
      load.build(kit, log);
      log.position.set((i % 3 - 1) * 0.42, 1.04 + Math.floor(i / 3) * 0.32, -0.35);
      holder.add(log);
      beams.push(log);
    }
    const wheels = wheelsFor(kit, holder), pony = kit.piece('livestock', 'pony');
    pony.position.set(0, 0, 1.55);
    holder.add(pony);
    holder.rotation.y = Math.PI; // It goes up the board, to the hill.
    Object.assign(holder.userData, { wheels, pony, beams });
    return holder;
  },
  /** The mill's cap on its rope, from the mast behind the mill down to whoever holds it. */
  cap(kit) {
    const holder = new Group(), mast = new Pile(), pile = new Pile(), cap = new Group(), arm = new Group(), sail = new Pile(), at = spot(cellAt(3, 4));
    mast.add('wood', new CylinderGeometry(0.13, 0.19, CAP_TOP, 7), '#6a4c2a', { at: [-1.05, CAP_TOP / 2, -0.75], turn: [0, 0, -0.03] });
    mast.add('wood', new BoxGeometry(2, 0.16, 0.18), '#7a5c38', { at: [-0.25, CAP_TOP - 0.1, -0.5], turn: [0, -0.5, 0] });
    mast.add('iron', new TorusGeometry(0.17, 0.06, 6, 14), '#43464c', { at: [0, CAP_TOP - 0.3, 0] });
    mast.build(kit, holder);
    pile.add('wood', new CylinderGeometry(0.86, 0.95, 0.3, 10), '#7a5c38', {});
    pile.add('stone', new ConeGeometry(0.98, 0.95, 10), '#4b5064', { at: [0, 0.6, 0] });
    pile.add('brass', new CylinderGeometry(0.1, 0.1, 0.5, 8), '#b98a3e', { at: [0, 0.2, 0.95], turn: [Math.PI / 2, 0, 0] });
    pile.add('glow', new CylinderGeometry(0.12, 0.12, 0.08, 10), '#ffb04a', { at: [0, 0.2, 1.22], turn: [Math.PI / 2, 0, 0] });
    pile.build(kit, cap);
    for (const s of [-1, 1]) sail.add('wood', new BoxGeometry(0.1, 1.3, 0.08), '#94734a', { at: [0, s * 0.65, 0] });
    sail.build(kit, arm);
    arm.position.set(0, 0.2, 1.24);
    arm.rotation.z = 0.5;
    cap.add(arm);
    holder.add(cap);
    // One rope down to the cap, and one to Boxer's shoulders.
    const rope = () => { const line = new Pile(), root = new Group(); line.add('hay', new CylinderGeometry(0.035, 0.035, 1, 5).translate(0, -0.5, 0), '#d8c08a', {}); line.build(kit, root); holder.add(root); return root; };
    const hang = rope(), pull = rope(), boxer = spot(cellAt(3, 7)), dx = boxer.x - at.x, dz = boxer.z - at.z - 0.4, dy = 1.75 - (CAP_TOP - 0.3);
    hang.position.set(0, CAP_TOP - 0.3, 0);
    pull.position.set(0, CAP_TOP - 0.3, 0.05);
    pull.scale.y = Math.hypot(dx, dy, dz);
    pull.quaternion.setFromUnitVectors(new Vector3(0, -1, 0), new Vector3(dx, dy, dz).normalize());
    /** How far up it is, from 0 to 1. */
    holder.userData.raise = (k) => { cap.position.y = 1.75 + k * 2.1; hang.scale.y = Math.max(0.05, CAP_TOP - 0.3 - cap.position.y - 1); };
    holder.userData.arm = arm;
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
    const wheels = wheelsFor(kit, holder);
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

  /** The wagon, whichever one this mission has. */
  const cart = () => [...shown.values()].find((i) => i.kind === 'wagon' || i.kind === 'timber').root;

  return {
    /** `carrier` gives the 3D group of a unit by id, for things people pick up. */
    sync(signs, carrier) {
      for (const [id, { root }] of shown) if (!signs.some((s) => s.id === id)) root.removeFromParent();
      for (const sign of signs) {
        const { root } = put(sign);
        if (sign.kind === 'timber') root.userData.beams.forEach((b, i) => { b.visible = i < sign.beams; });
        if (sign.kind === 'cap') { const { x, z } = spot(cellAt(3, 4)); root.position.set(x, 0.16, z); root.userData.raise(sign.hauls / sign.most); root.userData.turning = sign.hauls >= sign.most; }
        else if (sign.kind === 'wagon' || sign.kind === 'timber') { const { x, z } = road(sign.at); root.position.set(x, 0.16, z); }
        else if (sign.by) { carrier(sign.by).add(root); root.position.set(0, 1.55, -0.3); } else { const { x, z } = spot(sign.cell); root.position.set(x, floorAt(sign.cell), z); }
      }
    },
    clear() { for (const { root } of shown.values()) root.removeFromParent(); shown.clear(); },
    get: (id) => shown.get(id)?.root,
    /** Signs with words on them, for the screen to label: [{ sign, x, y, z }]. */
    labels() { return [...shown.values()].filter((i) => i.root.parent === scene && (i.sign.text || i.sign.pins !== undefined)).map(({ sign, root }) => ({ sign, x: root.position.x, y: root.position.y + (sign.pins !== undefined ? 2.5 : sign.high ?? 0.1), z: root.position.z + (sign.pins !== undefined || sign.high ? 0 : 0.75) })); },
    roll(at, tween) {
      const wagon = cart(), { wheels, pony } = wagon.userData, from = wagon.position.clone(), to = road(at);
      return tween(900, (t) => {
        const k = t * t * (3 - 2 * t);
        wagon.position.set(from.x + (to.x - from.x) * k, from.y, from.z + (to.z - from.z) * k);
        for (const w of wheels) w.rotation.z = -k * 2.7;
        pony.position.y = Math.abs(Math.sin(t * Math.PI * 3)) * 0.08;
      });
    },
    /** The cap goes up by one haul. */
    haul(hauls, tween) {
      const { root, sign } = [...shown.values()].find((i) => i.kind === 'cap');
      return tween(560, (t) => root.userData.raise((hauls - 1 + t * t * (3 - 2 * t)) / sign.most));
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
      for (const { kind, root } of shown.values()) if (kind === 'graft') { root.userData.turning.rotation.y = time * 1.1; root.userData.turning.position.y = Math.sin(time * 2.2) * 0.07; } else if (kind === 'cap' && root.userData.turning) root.userData.arm.rotation.z = 0.5 - time * 0.5;
    },
  };
}

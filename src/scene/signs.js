// The things a mission is about: grafts, the lit hex, the wagon and its pony, the winch.
// `sync` shows whatever the rules say is there now, and the stage animates the moments in between.
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, PlaneGeometry, RingGeometry, SphereGeometry, TorusGeometry, Vector3, mergeGeometries } from '../../vendor/three.js';
import { ROWS, cellAt, spot } from '../battle/hex.js';
import { wheel } from './places/pieces.js';
import { JOB_THINGS } from './places/camp.js';
import { Pile, fit, floorAt } from './yard.js';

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

/** One flat mesh over several hexes, which are placed around the sign's own hex. `rise` lifts each one to the height of its own floor. */
function spread(shape, cells, from, rise = false) {
  const at = spot(from);
  return mergeGeometries(cells.map((cell) => { const { x, z } = spot(cell); return shape.clone().translate(x - at.x, -(z - at.z), rise ? floorAt(cell) - floorAt(from) : 0); }));
}
/** A thing to search, with a ring round it until somebody has. */
const thing = (draw) => (kit, { done }) => {
  const holder = new Group(), pile = new Pile();
  draw(pile);
  pile.build(kit, holder);
  if (!done) holder.add(flat(new RingGeometry(0.78, 0.92, 6, 1, Math.PI / 2), '#ffd27a', 0.9), beam(3, 0.5, 0.1));
  return holder;
};
const WHEEL_UP = 1.72; // How high the middle of the treadwheel is.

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
  /** Pools of light to stay out of, all drawn together. */
  lamplight(kit, { cells, cell }) {
    const holder = new Group(), light = beam(2.6, 0.7, 0.05), at = spot(cell);
    light.geometry = mergeGeometries(cells.map((c) => { const { x, z } = spot(c); return light.geometry.clone().translate(x - at.x, floorAt(c) - floorAt(cell), z - at.z); }));
    holder.add(flat(spread(new CircleGeometry(0.88, 6, Math.PI / 2), cells, cell, true), '#ffb347', 0.2), flat(spread(stripes(), cells, cell, true), '#ffd27a', 0.5), light);
    return holder;
  },
  /** Under the mill, for its label. */
  mill() { const holder = new Group(); holder.add(flat(new RingGeometry(0.8, 0.92, 6, 1, Math.PI / 2), '#ffe2ad', 0.85)); return holder; },
  /** A stall lamp, on the ground or on somebody's back. */
  lamp(kit, { by }) {
    const holder = new Group(), pile = new Pile();
    pile.add('iron', new CylinderGeometry(0.24, 0.28, 0.1, 6), '#2d2f34', { at: [0, 0.05, 0] });
    pile.add('glow', new CylinderGeometry(0.17, 0.2, 0.4, 6), '#ffb04a', { at: [0, 0.3, 0] });
    pile.add('iron', new ConeGeometry(0.28, 0.26, 6), '#2d2f34', { at: [0, 0.62, 0] });
    pile.add('iron', new TorusGeometry(0.13, 0.025, 5, 12), '#5b5f67', { at: [0, 0.84, 0] });
    pile.build(kit, holder);
    if (!by) holder.add(beam(2.6, 0.55, 0.16), flat(new RingGeometry(0.72, 0.86, 6, 1, Math.PI / 2), '#ffb347', 0.75));
    return holder;
  },
  /** The wheel that turns the mill when there is no wind, with whoever walks it inside. */
  treadwheel(kit) {
    const holder = new Group(), turning = new Group(), rim = new Pile(), frame = new Pile();
    for (const o of [-0.62, 0.62]) rim.add('wood', new TorusGeometry(1.74, 0.09, 6, 32), '#7a5a34', { at: [0, 0, o] });
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2; rim.add('wood', new BoxGeometry(0.09, 0.3, 1.3), i % 2 ? '#94734a' : '#7d5f3a', { at: [Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0], turn: [0, 0, a] }); }
    for (let k = 0; k < 3; k++) rim.add('wood', new BoxGeometry(3.4, 0.13, 0.08), '#5f4526', { at: [0, 0, -0.66], turn: [0, 0, (k * Math.PI) / 3] });
    for (const s of [-1, 1]) frame.add('wood', new BoxGeometry(0.22, 2.3, 0.22), '#4d3820', { at: [s * 0.5, 0.95, -0.92], turn: [0, 0, s * 0.42] });
    frame.add('iron', new CylinderGeometry(0.2, 0.2, 0.6, 12), '#43464c', { at: [0, WHEEL_UP, -0.86], turn: [Math.PI / 2, 0, 0] });
    rim.build(kit, turning);
    frame.build(kit, holder);
    turning.position.y = WHEEL_UP;
    holder.add(turning);
    holder.userData.turning = turning;
    return holder;
  },
  /** A drum with a drive belt running up to the wheel, or lying loose once it has been pulled. */
  belt(kit, { off, cell, to }) {
    const holder = new Group(), pile = new Pile(), at = spot(cell), hub = spot(to);
    for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.14, 1.1, 0.16), '#4d3820', { at: [s * 0.3, 0.55, -0.62] });
    pile.add('iron', new CylinderGeometry(0.3, 0.3, 0.44, 14), '#5b5f67', { at: [0, 1, -0.62], turn: [0, 0, Math.PI / 2] });
    if (off) {
      pile.add('soft', new TorusGeometry(0.42, 0.05, 5, 18, 4.6), '#7a4a2c', { at: [0.34, 0.06, 0.1], turn: [-Math.PI / 2, 0, 0.6] });
      pile.add('soft', new TorusGeometry(0.28, 0.05, 5, 14, 4), '#6a3f25', { at: [-0.3, 0.08, -0.1], turn: [-Math.PI / 2, 0, 2.6] });
    } else {
      const dx = hub.x - at.x, dz = hub.z - 0.86 - at.z + 0.62, far = Math.hypot(dx, dz);
      for (const o of [-0.13, 0.13]) {
        const rise = WHEEL_UP - 1 + o * 0.2, long = Math.hypot(far, rise);
        pile.add('soft', new BoxGeometry(0.2, 0.04, long).rotateX(-Math.atan2(rise, far)).rotateY(Math.atan2(dx, dz)), '#8a5634', { at: [dx / 2, 1 + o + rise / 2, -0.62 + dz / 2] });
      }
    }
    pile.build(kit, holder);
    if (!off) holder.add(flat(new RingGeometry(0.78, 0.92, 6, 1, Math.PI / 2), '#ffd27a', 0.8));
    return holder;
  },
  /** Where something is about to land. The stripes say so without the colour. */
  doom(kit, { cells, cell }) {
    const holder = new Group();
    holder.add(flat(spread(stripes(0.86, 4), cells, cell), '#ff5a3c', 0.5), flat(spread(new RingGeometry(0.8, 0.93, 6, 1, Math.PI / 2), cells, cell), '#ffc2ae', 0.85));
    return holder;
  },
  /** Loose floorboards. */
  creaks(kit, { cells, cell }) {
    const holder = new Group(), bars = mergeGeometries([[-0.12, 0.4, 0.9], [0.1, 0, 1.25], [-0.04, -0.4, 0.8]].map(([x, y, w]) => new PlaneGeometry(w, 0.09).rotateZ(x * 0.8).translate(x, y, 0)));
    holder.add(flat(spread(bars, cells, cell), '#dfe6ff', 0.75), flat(spread(new RingGeometry(0.84, 0.91, 6, 1, Math.PI / 2), cells, cell), '#dfe6ff', 0.55));
    return holder;
  },
  book: thing((pile) => {
    pile.add('wood', new CylinderGeometry(0.09, 0.3, 1, 8), '#6b3a22', { at: [0, 0.5, 0] });
    pile.add('wood', new BoxGeometry(1, 0.08, 0.7), '#7d4a2c', { at: [0, 1.04, 0], turn: [0.45, 0, 0] });
    for (const s of [-1, 1]) pile.add('soft', new BoxGeometry(0.44, 0.08, 0.58), '#efe3c2', { at: [s * 0.22, 1.13, 0.02], turn: [0.45, 0, s * 0.1] });
    pile.add('soft', new BoxGeometry(0.05, 0.02, 0.72), '#a02a1c', { at: [0, 1.17, 0.06], turn: [0.45, 0, 0] });
  }),
  bucket: thing((pile) => {
    pile.add('wood', new BoxGeometry(0.9, 0.5, 0.8), '#6b4a2c', { at: [0, 0.25, 0] });
    pile.add('iron', new CylinderGeometry(0.34, 0.25, 0.52, 14), '#8a8f98', { at: [0, 0.76, 0] });
    pile.add('iron', new TorusGeometry(0.33, 0.025, 5, 16, Math.PI), '#b9bec6', { at: [0, 1.02, 0] });
    for (let i = 0; i < 11; i++) pile.add('iron', new CylinderGeometry(0.02, 0.02, 0.34, 4), '#c3cbd8', { at: [Math.cos(i * 2.4) * 0.17, 1.02, Math.sin(i * 2.4) * 0.17], turn: [Math.sin(i * 3) * 0.7, 0, Math.cos(i * 2) * 0.7] });
  }),
  desk: thing((pile) => {
    pile.add('wood', new BoxGeometry(1.45, 0.1, 0.85), '#7d4a2c', { at: [0, 0.86, 0] });
    for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.42, 0.8, 0.75), '#6b3a22', { at: [s * 0.48, 0.42, 0] });
    for (const s of [-1, 1]) for (const y of [0.24, 0.6]) pile.add('brass', new SphereGeometry(0.045, 6, 5), '#d8a855', { at: [s * 0.48, y, 0.4] });
    pile.add('soft', new BoxGeometry(0.5, 0.02, 0.36), '#efe3c2', { at: [-0.15, 0.92, 0.08], turn: [0, 0.2, 0] });
    pile.add('soft', new BoxGeometry(0.34, 0.12, 0.44), '#2f4a3a', { at: [0.48, 0.97, -0.08], turn: [0, -0.2, 0] });
    pile.add('soft', new ConeGeometry(0.03, 0.4, 4), '#f4f0e6', { at: [0.12, 1.1, -0.2], turn: [0.3, 0, -0.4] });
  }),
  /** An iron post on the old road, before and after somebody has lit it. */
  post: (kit) => lampPost(kit, false),
  postlit: (kit) => lampPost(kit, true),
  /** The farm gate, seen from the road: shut and locked, or standing open. */
  gate: (kit) => farmGate(kit, 0),
  gateopen: (kit) => farmGate(kit, 1.45),
  /** Where the plough could go first. */
  way() {
    const holder = new Group();
    holder.add(flat(new RingGeometry(0.62, 0.76, 6, 1, Math.PI / 2), '#ffe2ad', 0.75));
    const arrow = flat(new CircleGeometry(0.34, 3, Math.PI / 2), '#ffe2ad', 0.8);
    holder.add(arrow);
    return holder;
  },
  /** The deed on the table, one page after another, and the pen. */
  deed(kit, { pages }) {
    const holder = new Group(), pile = new Pile();
    for (let i = 0; i < 7 - pages; i++) pile.add('soft', new BoxGeometry(0.42, 0.018, 0.56), i % 2 ? '#efe6cf' : '#e6dcc2', { at: [-0.18, 0.98 + i * 0.02, 0.05], turn: [0, 0.06 * (i % 3), 0] });
    for (let i = 0; i < pages; i++) { pile.add('soft', new BoxGeometry(0.42, 0.018, 0.56), '#f4eedd', { at: [0.42, 0.98 + i * 0.02, 0.02], turn: [0, -0.07 * (i % 3), 0] }); pile.add('soft', new BoxGeometry(0.24, 0.02, 0.03), '#232a55', { at: [0.42, 0.981 + i * 0.02, 0.2], turn: [0, 0.1, 0] }); }
    pile.add('iron', new CylinderGeometry(0.07, 0.09, 0.12, 8), '#1c1d24', { at: [0.1, 1.02, -0.3] });
    pile.add('soft', new ConeGeometry(0.035, 0.5, 4), '#f4f0e6', { at: [0.14, 1.26, -0.28], turn: [0.25, 0, -0.35] });
    pile.build(kit, holder);
    return holder;
  },
  /** The skull in its glass case, burning white, and the case once it is broken. */
  case(kit) {
    const holder = new Group(), pile = new Pile(), skull = kit.model('skull'), glass = new Mesh(new BoxGeometry(0.98, 1.15, 0.98), new MeshBasicMaterial({ color: '#cfe0ff', transparent: true, opacity: 0.16, depthWrite: false }));
    plinth(pile);
    for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) pile.add('brass', new BoxGeometry(0.05, 1.2, 0.05), '#c9984a', { at: [x, 1.36, z] });
    pile.add('brass', new BoxGeometry(1.06, 0.06, 1.06), '#c9984a', { at: [0, 1.98, 0] });
    pile.build(kit, holder);
    fit(skull, 0.95);
    skull.position.y += 0.78;
    skull.traverse((node) => { if (node.isMesh) node.material.emissive.set('#dfe8ff'); });
    glass.position.y = 1.36;
    holder.add(skull, glass, flat(new RingGeometry(0.78, 0.92, 6, 1, Math.PI / 2), '#ffd27a', 0.9));
    return holder;
  },
  caseopen(kit) {
    const holder = new Group(), pile = new Pile();
    plinth(pile);
    for (let i = 0; i < 12; i++) { const a = i * 2.4; pile.add('water', new ConeGeometry(0.09, 0.03, 3), '#c8d8f4', { at: [Math.cos(a) * (0.5 + (i % 4) * 0.14), 0.03 + (i % 3 ? 0 : 0.78), Math.sin(a) * (0.5 + (i % 4) * 0.14)], turn: [0, a, 0] }); }
    pile.build(kit, holder);
    return holder;
  },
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

function lampPost(kit, lit) {
  const holder = new Group(), pile = new Pile();
  pile.add('stone', new CylinderGeometry(0.34, 0.44, 0.26, 8), '#6d6a62', { at: [0, 0.1, 0] });
  pile.add('iron', new CylinderGeometry(0.07, 0.11, 2.2, 8), '#33363c', { at: [0, 1.2, 0] });
  pile.add('iron', new TorusGeometry(0.13, 0.04, 6, 12), '#43464c', { at: [0, 0.7, 0], turn: [Math.PI / 2, 0, 0] });
  pile.add('iron', new CylinderGeometry(0.24, 0.16, 0.09, 6), '#33363c', { at: [0, 2.32, 0] });
  pile.add(lit ? 'glow' : 'iron', new CylinderGeometry(0.21, 0.15, 0.44, 6), lit ? '#ffb04a' : '#5a6472', { at: [0, 2.58, 0] });
  pile.add('iron', new ConeGeometry(0.33, 0.34, 6), '#33363c', { at: [0, 2.96, 0] });
  pile.build(kit, holder);
  if (lit) holder.add(flat(new CircleGeometry(1.7, 24), '#ffb347', 0.16)); else holder.add(flat(new RingGeometry(0.76, 0.9, 6, 1, Math.PI / 2), '#ffd27a', 0.9), beam(3, 0.4, 0.07));
  return holder;
}

/** Two leaves on their hinges, swung in by an angle. */
function farmGate(kit, open) {
  const holder = new Group();
  for (const s of [-1, 1]) {
    const leaf = new Group(), pile = new Pile();
    for (const y of [0.3, 0.7, 1.1, 1.5]) pile.add('wood', new BoxGeometry(0.94, 0.17, 0.09), '#e9e4d6', { at: [-s * 0.5, y, 0] });
    for (const x of [0.06, 0.92]) pile.add('wood', new BoxGeometry(0.12, 1.5, 0.12), '#dcd6c8', { at: [-s * x, 0.9, 0] });
    pile.add('wood', new BoxGeometry(1.4, 0.12, 0.07), '#e9e4d6', { at: [-s * 0.5, 0.9, 0.05], turn: [0, 0, s * 0.95] });
    pile.build(kit, leaf);
    leaf.position.x = s * 0.99;
    leaf.rotation.y = s * open;
    holder.add(leaf);
  }
  if (!open) {
    // A lock as big as a loaf.
    const lock = new Pile();
    lock.add('iron', new BoxGeometry(0.42, 0.36, 0.2), '#5b5f67', { at: [0, 0.86, 0.16] });
    lock.add('iron', new TorusGeometry(0.14, 0.045, 6, 14, Math.PI), '#8a8f98', { at: [0, 1.04, 0.16] });
    lock.add('cold', new BoxGeometry(0.07, 0.14, 0.03), '#ffffff', { at: [0, 0.86, 0.27] });
    lock.build(kit, holder);
  }
  return holder;
}

function plinth(pile) {
  pile.add('wood', new BoxGeometry(1.1, 0.66, 1.1), '#5f3a24', { at: [0, 0.33, 0] });
  pile.add('wood', new BoxGeometry(1.24, 0.1, 1.24), '#83502f', { at: [0, 0.71, 0] });
}

export function createSigns(scene, kit) {
  const shown = new Map();
  const road = (at) => ({ x: (spot(cellAt(3, Math.min(at, ROWS - 1))).x + (at < ROWS - 1 ? spot(cellAt(3, at + 1)).x : spot(cellAt(3, at)).x)) / 2, z: spot(cellAt(3, Math.min(at, ROWS - 1))).z });

  function put(sign) {
    let item = shown.get(sign.id);
    // The same sign is made again when it has to look different.
    const as = [sign.kind, sign.pages, sign.off, sign.done, sign.cells, sign.kind === 'lamp' && Boolean(sign.by)].join();
    if (item?.as !== as) {
      if (item) item.root.removeFromParent();
      item = { as, kind: sign.kind, root: MAKE[sign.kind](kit, sign) };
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
        else if (sign.by) { carrier(sign.by).add(root); if (sign.kind === 'lamp') root.position.set(0, 1.2, -0.42); else root.position.set(0, 1.55, -0.3); } else { const { x, z } = spot(sign.cell); root.position.set(x, floorAt(sign.cell), z); }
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
    update(time, dt) {
      for (const { kind, root, sign } of shown.values()) if (kind === 'treadwheel') { root.userData.turning.rotation.z -= dt * 0.0016 * sign.pace; } else if (kind === 'graft') { root.userData.turning.rotation.y = time * 1.1; root.userData.turning.position.y = Math.sin(time * 2.2) * 0.07; } else if (kind === 'cap' && root.userData.turning) root.userData.arm.rotation.z = 0.5 - time * 0.5;
    },
  };
}

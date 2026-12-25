// The iron of the Squire's men, the Ring Company's and the Masters'. Shapes are in each figure's own units, standing at rest with the feet on y = 0 and facing +Z.
// They share a few pieces, fitted to each by its measurements, and each has something of its own to be known by from across a field.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Euler, Matrix4, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from '../../vendor/three.js';
import { seeded } from '../battle/random.js';
import { Forge, along, archFrame, banner, bent, block, cable, chain, drum, lancet, lightWindow, pipe, share, slab, spire, turned } from './forge.js';

const FLAT = [Math.PI / 2, 0, 0], NAVY = '#1d2540', GREY = '#3c4150', PLUM = '#2f1f3a';

/** Where things go on a figure: middle of the chest, head [x, y, z, how big], each shoulder, how far the chest and back stand out, and the shins [x, y at the knee, z]. */
const MEASURES = {
  hand: { x: 0.1, head: [0.08, 1.88, 0, 0.17], left: [0.39, 1.6, 0], right: [-0.2, 1.6, 0], chest: [1.4, 0.2], back: -0.3, shins: [[0.29, 0.62, 0.17], [-0.05, 0.62, 0.0]] },
  foreman: { x: 0.03, head: [0.02, 2.02, 0.02, 0.18], left: [0.33, 1.78, 0], right: [-0.28, 1.78, 0], chest: [1.52, 0.22], back: -0.26, shins: [[0.26, 0.66, 0.19], [-0.2, 0.66, 0.19]] },
  gateman: { x: 0.03, head: [0.03, 1.95, -0.03, 0.18], left: [0.33, 1.66, -0.12], right: [-0.27, 1.66, -0.12], chest: [1.55, 0.2], back: -0.35, shins: [[0.17, 0.6, -0.04], [-0.27, 0.6, -0.04]] },
  fowler: { x: -0.24, head: [-0.23, 1.96, 0.02, 0.2], left: [0.12, 1.66, 0], right: [-0.6, 1.66, 0], chest: [1.3, 0.3], back: -0.42, shins: [[0.05, 0.6, 0.14], [-0.4, 0.6, 0.12]] },
  surveyor: { x: 0.02, head: [0.02, 1.95, 0.02, 0.18], left: [0.33, 1.72, 0], right: [-0.27, 1.72, 0], chest: [1.48, 0.21], back: -0.25, shins: [[0.25, 0.62, 0.18], [-0.19, 0.62, 0.18]] },
  chainman: { x: 0.1, head: [0.08, 2.03, 0, 0.18], left: [0.42, 1.74, 0], right: [-0.22, 1.74, 0], chest: [1.5, 0.24], back: -0.33, shins: [[0.3, 0.66, 0.2], [-0.05, 0.66, 0.02]] },
  clerk: { x: 0, head: [0, 1.85, 0, 0.17], left: [0.33, 1.6, -0.02], right: [-0.33, 1.6, -0.02], chest: [1.38, 0.27], back: -0.31, shins: [[0.2, 0.5, 0.18], [-0.2, 0.5, 0.18]] },
  blaster: { x: 0, head: [0, 1.93, 0.02, 0.16], left: [0.31, 1.68, -0.04], right: [-0.31, 1.68, -0.04], chest: [1.45, 0.21], back: -0.21, shins: [[0.17, 0.44, 0.02], [-0.17, 0.44, 0.02]] },
  thrale: { x: 0, head: [-0.1, 2.24, 0.05, 0.18], left: [0.4, 1.94, 0], right: [-0.44, 1.94, 0], chest: [1.68, 0.33], back: -0.26, shins: [[0.17, 0.62, 0.22], [-0.2, 0.62, 0.2]] },
  slate: { x: 0, head: [0, 2.0, 0, 0.16], left: [0.28, 1.68, -0.03], right: [-0.28, 1.68, -0.03], chest: [1.46, 0.17], back: -0.14, shins: [] },
  trustee: { x: 0, head: [0.05, 1.92, 0.04, 0.32], left: [0.42, 1.52, -0.14], right: [-0.5, 1.52, -0.14], chest: [1.28, 0.31], back: -0.5, shins: [] },
  augusta: { x: 0, head: [-0.05, 1.8, 0, 0.36], left: [0.58, 1.42, -0.05], right: [-0.6, 1.42, -0.05], chest: [1.12, 0.62], back: -0.49, shins: [[0.24, 0.42, 0.55], [-0.24, 0.42, 0.55]] },
  latchkeeper: { x: 0.19, head: [0.19, 1.78, 0.12, 0.2], left: [0.5, 1.42, 0.08], right: [-0.13, 1.42, 0.08], chest: [1.22, 0.35], back: -0.12, shins: [[0.4, 0.5, 0.25], [-0.02, 0.5, 0.25]] },
  ram: { x: 0, head: [0, 2.08, 0.05, 0.2], left: [0.44, 1.8, -0.14], right: [-0.44, 1.8, -0.14], chest: [1.5, 0.22], back: -0.4, shins: [[0.3, 0.6, 0.12], [-0.3, 0.6, 0.12]] },
  ox: { x: 0.15, head: [0.12, 2.3, 0.05, 0.28], left: [0.72, 1.92, -0.12], right: [-0.45, 1.92, -0.12], chest: [1.6, 0.34], back: -0.47, shins: [[0.42, 0.6, 0.28], [-0.12, 0.6, 0.24]] },
  crier: { x: 0, head: [0, 1.7, 0.42, 0.2], left: [0.36, 1.25, 0.2], right: [-0.36, 1.25, 0.2], chest: [1.15, 0.74], back: -0.2, shins: [] },
};

/** Collects one figure's parts by bone. */
function fitting(kind) {
  const m = MEASURES[kind], bones = {}, on = (bone) => bones[bone] ??= new Forge();
  return { m, on, body: on('body'), head: on('head'), done: (tool) => ({ parts: Object.entries(bones).filter(([, forge]) => forge.parts.length).map(([bone, forge]) => ({ bone, forge })), tool }) };
}

/** A sickle, `size` across, that starts at the frame's middle and hooks round to +X. */
function sickle(f, frame, size, metal = 'iron') {
  f.within(frame, () => {
    f.add(metal, slab(share(size * 0.3, size), size * 0.05, 0.006, 2), { at: [size * 0.18, size * 0.92, 0], turn: [Math.PI, 0, 0.35], worn: true });
    f.add('soot', new CylinderGeometry(size * 0.06, size * 0.07, size * 0.3, 5), { at: [0, 0, 0] });
  });
}

/** The mark of whoever holds the deeds: a keyhole, lit from inside. */
function keyhole(f, at, size, turn = [0, 0, 0]) {
  const place = new Matrix4().makeRotationFromEuler(new Euler(...turn)).setPosition(...at);
  f.within(place, () => {
    f.add('worn', new TorusGeometry(size, size * 0.2, 5, 14), {});
    f.add('soot', new CylinderGeometry(size, size, 0.02, 12), { turn: FLAT });
    f.add('light', new CylinderGeometry(size * 0.34, size * 0.34, 0.012, 8), { at: [0, size * 0.22, 0.014], turn: FLAT });
    f.add('light', new CylinderGeometry(size * 0.16, size * 0.36, size * 0.75, 4, 1), { at: [0, -size * 0.22, 0.012], scale: [1, 1, 0.08] });
  });
}

/** Plate over the chest with the keyhole in it, and iron round the throat. */
function breastplate(f, m, { wide = 0.4, high = 0.46, size = 0.075 } = {}) {
  const [y, z] = m.chest;
  f.add('iron', bent(share(wide, high), 0.03, 1.6), { at: [m.x, y - high * 0.62, z + 0.035], turn: [0.04, 0, 0], worn: true });
  keyhole(f, [m.x, y + high * 0.05, z + 0.065], size);
  f.add('light', new ShapeGeometry(share(0.022, high * 0.36), 2), { at: [m.x, y - high * 0.5, z + 0.062] });
}

function gorget(f, m, size = 1) {
  const [hx, hy, hz, r] = m.head;
  f.add('iron', turned([[r * 1.5, -r * 1.5], [r * 1.32, -r * 1.15], [r * 0.98, -r * 0.92], [r * 1.02, -r * 0.76]], 12), { at: [(hx + m.x) / 2, hy - 0.02, hz - r * 0.2], scale: [size, 1, size] });
  f.add('light', new TorusGeometry(r * 1.0, 0.009, 4, 16), { at: [(hx + m.x) / 2, hy - r * 0.88, hz - r * 0.2], turn: FLAT, scale: size });
}

/** Three plates down over a shoulder, with `spikes` standing out of them. */
function pauldron(f, [x, y, z], s, { size = 1, spikes = 2 } = {}) {
  for (let i = 0; i < 3; i++) f.add('iron', bent(share((0.34 - i * 0.03) * size, (0.3 + i * 0.02) * size), 0.026, 3.2), { at: [x + s * (0.05 + i * 0.035) * size, y - (0.18 + i * 0.075) * size, z], turn: [0, (s * Math.PI) / 2, s * (0.75 - i * 0.24)], worn: true });
  f.add('iron', new SphereGeometry(0.13 * size, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), { at: [x + s * 0.02, y - 0.01, z], scale: [1, 0.8, 1.1] });
  for (let i = 0; i < spikes; i++) f.within(along([x + s * (0.02 + i * 0.07) * size, y + (0.08 - i * 0.035) * size, z], [s * (0.35 + i * 0.5), 1, 0]), () => spire(f, (0.26 - i * 0.05) * size, 0.07 * size, { at: [0, 0, 0], tip: null }));
}

function greaves({ on }, m, size = 1) {
  m.shins.forEach(([x, y, z], i) => {
    const f = on(i ? 'legR' : 'legL');
    f.add('iron', bent(share(0.21 * size, 0.46 * size), 0.024, 3.5), { at: [x, y - 0.4 * size, z + 0.02], worn: true });
    f.add('light', new ShapeGeometry(share(0.018, 0.24 * size), 2), { at: [x, y - 0.3 * size, z + 0.045] });
    spire(f, 0.17 * size, 0.06 * size, { at: [x, y + 0.02, z + 0.02], turn: [1.1, 0, 0], tip: null });
  });
}

/** Iron over the top half of a face, and one cold eye. */
function mask(f, m, { eye = 1, lens = 0.05 } = {}) {
  const [x, y, z, r] = m.head;
  f.add('iron', bent(share(r * 1.5, r * 1.9), 0.02, 3.2), { at: [x, y - r * 0.75, z + r * 0.92], worn: true });
  f.add('soot', block(r * 1.5, r * 0.34, 0.03, 0.006), { at: [x, y + r * 0.14, z + r * 0.98] });
  if (eye) f.within(new Matrix4().makeTranslation(x + eye * r * 0.4, y + r * 0.14, z + r), () => {
    f.add('iron', new CylinderGeometry(lens, lens * 1.2, 0.07, 9), { at: [0, 0, 0.03], turn: FLAT });
    f.add('light', new CylinderGeometry(lens * 0.75, lens * 0.75, 0.012, 9), { at: [0, 0, 0.067], turn: FLAT });
    f.add('worn', new TorusGeometry(lens * 0.9, lens * 0.18, 4, 10), { at: [0, 0, 0.066] });
  });
  f.add('light', new BoxGeometry(r * 0.42, 0.016, 0.01), { at: [x - (eye || 1) * r * 0.36, y + r * 0.14, z + r * 0.98 + 0.018] });
}

/** A cage of cold light on a mast. */
function lampcage(f, [x, y, z], size, mast = 0.3) {
  if (mast) f.add('iron', new CylinderGeometry(0.018, 0.026, mast, 6), { at: [x, y - mast / 2, z] });
  f.add('iron', new CylinderGeometry(size * 0.62, size * 0.5, size * 0.16, 6), { at: [x, y, z] });
  f.add('light', new CylinderGeometry(size * 0.36, size * 0.36, size * 0.95, 6), { at: [x, y + size * 0.56, z] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; f.add('iron', new BoxGeometry(size * 0.11, size, size * 0.11), { at: [x + Math.sin(a) * size * 0.5, y + size * 0.56, z + Math.cos(a) * size * 0.5], turn: [0, a, 0] }); }
  spire(f, size * 1.4, size * 1.5, { at: [x, y + size * 1.05, z], sides: 6, tip: 'worn' });
}

/** Half a wheel of blades behind the head, with a ring of light in it. */
function halo(f, [x, y, z], size, { blades = 9, spread = 1.5, hooked = true, long = 0.6 } = {}) {
  f.within(new Matrix4().makeTranslation(x, y, z), () => {
    f.add('iron', new TorusGeometry(size, size * 0.075, 5, 26), {});
    f.add('light', new TorusGeometry(size * 0.88, size * 0.035, 4, 26), { at: [0, 0, 0.012] });
    for (let i = 0; i < blades; i++) {
      const a = -spread + (spread * 2 * i) / (blades - 1), way = [Math.sin(a), Math.cos(a), 0], from = [way[0] * size * 1.04, way[1] * size * 1.04, 0], frame = along(from, way);
      if (hooked) sickle(f, frame, size * (i === (blades - 1) / 2 ? long * 1.3 : long)); else f.within(frame, () => spire(f, size * (i % 2 ? long * 0.6 : long), size * 0.17, { at: [0, 0, 0], tip: null }));
    }
  });
}

/** A frame on the back for whatever they carry there. */
function rack(f, m, wide = 0.42) {
  const y = m.chest[0];
  f.add('iron', block(wide, 0.5, 0.1, 0.016), { at: [m.x, y, m.back - 0.03], worn: true });
  for (const s of [-1, 1]) f.add('soot', new BoxGeometry(0.05, 0.62, 0.05), { at: [m.x + s * wide * 0.42, y, m.back - 0.07] });
}

/* ---------- The Squire's men ---------- */

function hand() {
  const kit = fitting('hand'), { m, body, head } = kit;
  breastplate(body, m, { wide: 0.36 });
  gorget(body, m);
  pauldron(body, m.left, 1);
  rack(body, m, 0.34);
  lampcage(body, [0.27, 1.98, -0.34], 0.17, 0.5);
  mask(head, m);
  spire(head, 0.26, 0.09, { at: [0.08, 2.03, -0.02], tip: null });
  greaves(kit, m);
  // The fork is as tall as he is.
  const f = new Forge(), from = [-0.5, 0, 0.02], top = [-0.42, 1.62, 0];
  f.within(along(from, [top[0] - from[0], top[1], top[2] - from[2]]), () => {
    f.add('soot', new CylinderGeometry(0.02, 0.024, 1.66, 6), { at: [0, 0.82, 0] });
    for (const y of [0.55, 1.0, 1.5]) f.add('worn', new CylinderGeometry(0.03, 0.03, 0.05, 6), { at: [0, y, 0] });
    f.add('iron', block(0.32, 0.07, 0.06, 0.012), { at: [0, 1.68, 0], worn: true });
    f.add('light', new CylinderGeometry(0.03, 0.03, 0.07, 6), { at: [0, 1.68, 0], turn: FLAT });
    for (const x of [-0.14, 0, 0.14]) f.add('iron', slab(share(0.07, x ? 0.5 : 0.62), 0.026, 0.006, 2), { at: [x, 1.68 + (x ? 0.5 : 0.62), 0], turn: [Math.PI, 0, 0], worn: true });
  });
  return kit.done(f);
}

function foreman() {
  const kit = fitting('foreman'), { m, body } = kit, random = seeded(3);
  breastplate(body, m, { wide: 0.46, high: 0.56, size: 0.09 });
  gorget(body, m);
  pauldron(body, m.left, 1, { size: 1.15 }); pauldron(body, m.right, -1, { size: 1.15 });
  rack(body, m);
  halo(body, [0.02, 2.12, -0.36], 0.34);
  for (const s of [-1, 1]) lampcage(body, [0.02 + s * 0.42, 2.0, -0.32], 0.11, 0.42);
  banner(body, 0.5, 1.15, { at: [0.03, 1.42, -0.4], random, color: NAVY });
  greaves(kit, m, 1.1);
  // His bell hangs in an arch.
  const f = new Forge(), at = [0.36, 0.62, 0.2];
  f.within(new Matrix4().makeTranslation(...at), () => {
    f.add('iron', archFrame(0.34, 0.56, 0.05, 0.08, 0.01, 4), { worn: true });
    f.add('worn', turned([[0.12, 0.08], [0.115, 0.12], [0.07, 0.2], [0.055, 0.31], [0, 0.35]], 10));
    f.add('light', new SphereGeometry(0.035, 7, 5), { at: [0, 0.08, 0] });
    spire(f, 0.18, 0.07, { at: [0, 0.54, 0], tip: null });
  });
  return kit.done(f);
}

function gateman() {
  const kit = fitting('gateman'), { m, body } = kit;
  gorget(body, m);
  for (const [at, s] of [[m.left, 1], [m.right, -1]]) pauldron(body, at, s, { size: 1.25, spikes: 3 });
  rack(body, m, 0.46);
  for (const s of [-1, 1]) spire(body, 0.95, 0.14, { at: [0.03 + s * 0.2, 1.62, -0.42], sides: 5, tip: 'worn' });
  lampcage(body, [0.03, 2.2, -0.42], 0.15, 0.5);
  greaves(kit, m, 1.1);
  // A portcullis, in place of a hurdle.
  const f = new Forge();
  f.within(new Matrix4().makeTranslation(0.02, 0.2, 0.42), () => {
    f.add('iron', archFrame(1.16, 1.42, 0.1, 0.09, 0.016, 4), { worn: true });
    for (let i = 0; i < 5; i++) f.add('iron', slab(share(0.09, 1.5 - Math.abs(i - 2) * 0.22), 0.04, 0.008, 2), { at: [(i - 2) * 0.2, -0.16, 0], worn: true });
    for (const y of [0.28, 0.62, 0.92]) f.add('iron', block(1.0, 0.06, 0.055, 0.01), { at: [0, y, 0.01], worn: true });
    keyhole(f, [0, 0.62, 0.075], 0.13);
    for (const s of [-1, 1]) spire(f, 0.42, 0.13, { at: [s * 0.53, 0.86, 0], tip: null });
  });
  return kit.done(f);
}

function fowler() {
  const kit = fitting('fowler'), { m, body, head } = kit;
  mask(head, m, { eye: -1, lens: 0.075 });
  gorget(body, m);
  pauldron(body, m.right, -1, { size: 1.15 });
  // A fan of long barrels on his back, for something that never lands.
  for (let i = 0; i < 5; i++) {
    const a = (i - 2) * 0.24;
    body.within(along([m.x + Math.sin(a) * 0.12, 1.42, m.back - 0.08], [Math.sin(a), Math.cos(a), -0.12]), () => pipe(body, 1.02 - Math.abs(i - 2) * 0.13, 0.1, { at: [0, 0, 0], metal: i % 2 ? 'worn' : 'iron', sides: 7 }));
  }
  body.add('iron', block(0.5, 0.16, 0.16, 0.02), { at: [m.x, 1.42, m.back - 0.08], worn: true });
  keyhole(body, [m.x, 1.42, m.back - 0.17], 0.06, [0, Math.PI, 0]);
  greaves(kit, m);
  return kit.done();
}

/** The Squire himself. */
function thrale() {
  const kit = fitting('thrale'), { m, body } = kit, random = seeded(8);
  breastplate(body, m, { wide: 0.46, high: 0.62, size: 0.1 });
  gorget(body, m, 1.15);
  for (const [at, s] of [[m.left, 1], [m.right, -1]]) { pauldron(body, at, s, { size: 1.35, spikes: 3 }); lampcage(body, [at[0] + s * 0.16, 2.24, -0.2], 0.13, 0.36); }
  rack(body, m, 0.5);
  halo(body, [-0.06, 2.34, -0.34], 0.44, { blades: 13, spread: 1.75, long: 0.62 });
  halo(body, [-0.06, 2.34, -0.31], 0.27, { blades: 7, spread: 1.4, hooked: false, long: 0.4 });
  banner(body, 0.8, 1.7, { at: [0, 1.8, -0.36], random, color: PLUM, fold: 0.05, flare: 0.35 });
  greaves(kit, m, 1.15);
  return kit.done();
}

/* ---------- The Ring Company ---------- */

/** A boiler strapped to somebody's back. */
function boiler(f, m, { size = 0.2, high = 0.6, stacks = 2 } = {}) {
  const z = m.back - size * 0.8, y = m.chest[0] - high * 0.5;
  f.add('iron', turned([[size * 0.6, 0], [size, high * 0.12], [size, high * 0.84], [size * 0.55, high], [0, high * 1.05]], 12), { at: [m.x, y, z] });
  for (const t of [0.18, 0.5, 0.82]) f.add('worn', new TorusGeometry(size * 1.01, 0.014, 4, 14), { at: [m.x, y + high * t, z], turn: FLAT });
  lightWindow(f, size * 0.8, high * 0.5, { at: [m.x, y + high * 0.22, z - size * 0.98], turn: [0, Math.PI, 0] });
  for (let i = 0; i < stacks; i++) pipe(f, 0.62 - i * 0.12, 0.13, { at: [m.x + (i - (stacks - 1) / 2) * size * 1.1, y + high * 0.88, z], metal: 'iron', sides: 7 });
}

function navvy() {
  const kit = fitting('gateman'), { m, body } = kit;
  boiler(body, m);
  gorget(body, m);
  pauldron(body, m.left, 1, { size: 1.2, spikes: 1 });
  for (const s of [-1, 1]) cable(body, [[m.x + s * 0.12, 1.3, m.back - 0.1], [m.x + s * 0.42, 1.35, -0.2], [m.x + s * 0.38, 1.5, 0.02], [m.x + s * 0.2, 1.6, 0.08]], 0.032, { steps: 10 });
  greaves(kit, m, 1.1);
  // A spade the size of a church door.
  const f = new Forge();
  f.within(along([0.09, 0.0, 0.31], [-0.01, 1, 0]), () => {
    f.add('soot', new CylinderGeometry(0.024, 0.024, 1.0, 6), { at: [0, 0.8, 0] });
    f.add('worn', new CylinderGeometry(0.03, 0.03, 0.24, 6), { at: [0, 1.3, 0], turn: [0, 0, Math.PI / 2] });
    f.add('iron', bent(share(0.36, 0.6), 0.03, 1.2), { at: [0, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.03, 0.3), 2), { at: [0, 0.18, 0.024] });
  });
  return kit.done(f);
}

function surveyor() {
  const kit = fitting('surveyor'), { m, body, head } = kit;
  breastplate(body, m, { wide: 0.34, high: 0.42, size: 0.06 });
  gorget(body, m);
  rack(body, m, 0.36);
  // The glass he looks through is as big as his head.
  head.within(along([0.09, 1.98, 0.16], [0.05, 0.02, 1], [0, 1, 0]), () => {
    head.add('iron', new CylinderGeometry(0.085, 0.07, 0.24, 10), { at: [0, 0.08, 0] });
    head.add('worn', new TorusGeometry(0.09, 0.02, 5, 14), { at: [0, 0.21, 0], turn: FLAT });
    head.add('light', new CylinderGeometry(0.075, 0.075, 0.01, 12), { at: [0, 0.205, 0] });
  });
  head.add('soot', new TorusGeometry(0.19, 0.02, 4, 16), { at: [0.02, 1.98, 0.02], turn: FLAT });
  // A dial on a mast, with a needle that points at what is his.
  body.add('iron', new CylinderGeometry(0.022, 0.03, 1.0, 6), { at: [-0.16, 1.9, -0.34] });
  body.within(new Matrix4().makeTranslation(-0.16, 2.44, -0.34), () => {
    body.add('iron', new TorusGeometry(0.24, 0.025, 5, 22), {});
    body.add('light', new TorusGeometry(0.2, 0.009, 4, 22), {});
    for (let i = 0; i < 8; i++) body.within(along([Math.sin(i * 0.785) * 0.25, Math.cos(i * 0.785) * 0.25, 0], [Math.sin(i * 0.785), Math.cos(i * 0.785), 0]), () => spire(body, i % 2 ? 0.1 : 0.2, 0.05, { at: [0, 0, 0], tip: null }));
    body.add('worn', slab(share(0.08, 0.36), 0.014, 0.004, 2), { at: [0.09, -0.15, 0.02], turn: [0, 0, 0.55], worn: true });
  });
  greaves(kit, m);
  const f = new Forge();
  f.within(new Matrix4().makeTranslation(0.38, 0, 0.2), () => {
    for (let i = 0; i < 6; i++) f.add(i % 2 ? 'worn' : 'soot', new CylinderGeometry(0.03, 0.03, 0.36, 6), { at: [0, 0.18 + i * 0.36, 0] });
    lampcage(f, [0, 2.2, 0], 0.13, 0);
    f.add('worn', slab(share(0.09, 0.2), 0.03, 0.006, 2), { at: [0, -0.02, 0] });
  });
  return kit.done(f);
}

function chainman() {
  const kit = fitting('chainman'), { m, body, head } = kit;
  gorget(body, m);
  mask(head, m, { eye: 0 });
  pauldron(body, m.left, 1, { size: 1.2 }); pauldron(body, m.right, -1, { size: 1.05, spikes: 1 });
  // A winch across his back, and hooks on arms above it.
  drum(body, 0.62, 0.17, { at: [m.x, 1.5, m.back - 0.16] });
  for (const s of [-1, 1]) {
    body.add('iron', new TorusGeometry(0.2, 0.025, 5, 14), { at: [m.x + s * 0.3, 1.5, m.back - 0.16], turn: [0, Math.PI / 2, 0] });
    const arm = [[m.x + s * 0.24, 1.55, m.back - 0.1], [m.x + s * 0.42, 2.1, m.back - 0.1], [m.x + s * 0.72, 2.3, -0.12]];
    body.add('iron', new TubeGeometry(new CatmullRomCurve3(arm.map((p) => new Vector3(...p))), 8, 0.035, 6));
    chain(body, arm[2], [arm[2][0], 1.62, arm[2][2]], { sag: 0, link: 0.042 });
    sickle(body, new Matrix4().makeTranslation(arm[2][0], 1.6, arm[2][2]).multiply(new Matrix4().makeRotationZ(Math.PI)), 0.24, 'worn');
  }
  greaves(kit, m, 1.05);
  const f = new Forge();
  chain(f, [-0.34, 1.16, 0.06], [-0.4, 0.42, 0.06], { sag: 0, link: 0.05, metal: 'worn' });
  f.add('iron', new SphereGeometry(0.12, 9, 7), { at: [-0.4, 0.32, 0.06] });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; f.within(along([-0.4 + Math.cos(a) * 0.1, 0.32 + Math.sin(a) * 0.1, 0.06], [Math.cos(a), Math.sin(a), 0]), () => spire(f, 0.14, 0.07, { at: [0, 0, 0], tip: null })); }
  f.add('light', new TorusGeometry(0.122, 0.01, 4, 14), { at: [-0.4, 0.32, 0.06], turn: FLAT });
  return kit.done(f);
}

function clerk() {
  const kit = fitting('clerk'), { m, body } = kit;
  gorget(body, m);
  // Everything that anyone has ever owed, on his back, with a light on in every drawer.
  body.add('iron', slab(lancet(0.72, 1.2), 0.2, 0.02, 4), { at: [0, 1.02, m.back - 0.1], worn: true });
  for (let r = 0; r < 3; r++) for (const x of [-0.2, 0, 0.2]) {
    if (r === 2 && x) continue;
    for (const s of [-1, 1]) if (s < 0 || r === 2) lightWindow(body, 0.15, 0.24, { at: [x, 1.12 + r * 0.32, m.back - 0.1 + s * 0.15], turn: [0, s < 0 ? Math.PI : 0, 0], bars: 0 });
  }
  for (const s of [-1, 1]) { spire(body, 0.62, 0.13, { at: [s * 0.38, 1.6, m.back - 0.1], tip: 'worn' }); body.add('iron', block(0.09, 0.62, 0.22, 0.012), { at: [s * 0.38, 1.3, m.back - 0.1], worn: true }); }
  spire(body, 0.5, 0.12, { at: [0, 2.18, m.back - 0.1], tip: 'worn' });
  keyhole(body, [0, 1.36, 0.3], 0.075);
  for (const s of [-1, 1]) chain(body, [s * 0.26, 1.6, 0.12], [s * 0.07, 1.36, 0.3], { sag: 0.06, link: 0.026, metal: 'worn' });
  greaves(kit, m, 0.9);
  const f = new Forge();
  f.within(new Matrix4().makeTranslation(-0.4, 1.35, 0.22), () => {
    for (const s of [-1, 1]) f.add('iron', block(0.32, 0.42, 0.03, 0.008), { at: [0, 0, s * 0.055], worn: true });
    f.add('bone', new BoxGeometry(0.28, 0.38, 0.08), {});
    keyhole(f, [0, 0, 0.08], 0.075);
    for (const x of [-1, 1]) for (const y of [-1, 1]) f.add('worn', block(0.06, 0.06, 0.15, 0.008), { at: [x * 0.14, y * 0.19, 0] });
  });
  return kit.done(f);
}

function blaster() {
  const kit = fitting('blaster'), { m, body } = kit;
  gorget(body, m);
  pauldron(body, m.right, -1, { size: 1.1, spikes: 1 });
  rack(body, m, 0.5);
  for (const [i, x] of [-0.21, 0, 0.21].entries()) {
    const high = i === 1 ? 0.86 : 0.66;
    body.add('iron', turned([[0.05, 0], [0.105, 0.05], [0.105, high * 0.8], [0.04, high], [0.045, high + 0.05], [0, high + 0.06]], 9), { at: [x, 1.1, m.back - 0.17] });
    for (const t of [0.2, 0.6]) body.add('worn', new TorusGeometry(0.106, 0.012, 4, 12), { at: [x, 1.1 + high * t, m.back - 0.17], turn: FLAT });
    body.add('light', new ShapeGeometry(lancet(0.06, high * 0.34), 3), { at: [x, 1.1 + high * 0.26, m.back - 0.28], turn: [0, Math.PI, 0] });
    body.add('light', new SphereGeometry(0.03, 6, 5), { at: [x, 1.2 + high, m.back - 0.17] });
    cable(body, [[x, 1.18 + high, m.back - 0.17], [x * 1.6 + 0.05, 1.3 + high, m.back - 0.08], [x + 0.12, 1.12 + high, m.back - 0.04]], 0.012, { ribs: false, steps: 8, sides: 4 });
  }
  greaves(kit, m, 0.8);
  return kit.done();
}

/* ---------- The Masters ---------- */

function slate() {
  const kit = fitting('slate'), { m, body } = kit, random = seeded(12);
  gorget(body, m, 0.95);
  breastplate(body, m, { wide: 0.26, high: 0.42, size: 0.055 });
  for (const [at, s] of [[m.left, 1], [m.right, -1]]) pauldron(body, at, s, { size: 0.85, spikes: 3 });
  // A whole rose window, and the ribs of a skirt that is a bell.
  body.add('iron', new CylinderGeometry(0.02, 0.03, 0.8, 6), { at: [0, 1.7, -0.24] });
  halo(body, [0, 2.12, -0.26], 0.42, { blades: 15, spread: 2.3, hooked: false, long: 0.62 });
  for (let i = 0; i < 6; i++) body.add('iron', slab(share(0.06, 0.3), 0.02, 0.004, 2), { at: [Math.sin((i * Math.PI) / 3) * 0.38, 2.12 + Math.cos((i * Math.PI) / 3) * 0.38, -0.27], turn: [0, 0, Math.PI - (i * Math.PI) / 3], worn: true });
  for (let i = 0; i < 9; i++) {
    const a = ((i - 4) / 9) * Math.PI * 2, rib = [[0.17, 1.12], [0.27, 0.85], [0.37, 0.5], [0.45, 0.12]].map(([r, y]) => new Vector3(Math.sin(a) * r * 1.05, y, Math.cos(a) * r * 0.92));
    body.add('iron', new TubeGeometry(new CatmullRomCurve3(rib), 6, 0.014, 4));
    body.within(along(rib[3].toArray(), [Math.sin(a) * 0.5, -0.4, Math.cos(a) * 0.5]), () => spire(body, 0.12, 0.05, { at: [0, 0, 0], tip: null }));
  }
  for (const [r, y] of [[0.3, 0.76], [0.42, 0.26]]) body.add('light', new TorusGeometry(r, 0.009, 4, 24), { at: [0, y, 0], turn: FLAT, scale: [1.05, 0.92, 1] });
  banner(body, 0.4, 1.3, { at: [0, 1.52, -0.26], random, color: GREY, flare: 0.5 });
  return kit.done();
}

function trustee() {
  const kit = fitting('trustee'), { m, body } = kit;
  gorget(body, m, 0.92);
  breastplate(body, m, { wide: 0.6, high: 0.62, size: 0.11 });
  for (const [at, s] of [[m.left, 1], [m.right, -1]]) pauldron(body, at, s, { size: 1.35, spikes: 2 });
  rack(body, m, 0.6);
  halo(body, [0, 1.98, -0.6], 0.5, { blades: 11, hooked: false, long: 0.5 });
  for (const s of [-1, 1]) lampcage(body, [s * 0.62, 1.86, -0.42], 0.13, 0.42);
  for (const s of [-1, 1]) chain(body, [s * 0.4, 1.46, 0.02], [s * 0.1, 1.24, 0.4], { sag: 0.1, link: 0.036, metal: 'worn' });
  return kit.done();
}

function augusta() {
  const kit = fitting('augusta'), { m, body } = kit, random = seeded(21);
  gorget(body, m, 0.95);
  for (const [at, s] of [[m.left, 1], [m.right, -1]]) { pauldron(body, at, s, { size: 1.5, spikes: 3 }); lampcage(body, [s * 0.8, 1.86, -0.36], 0.15, 0.5); }
  rack(body, m, 0.8);
  halo(body, [-0.02, 1.92, -0.6], 0.6, { blades: 15, spread: 1.9, long: 0.5 });
  halo(body, [-0.02, 1.92, -0.57], 0.42, { blades: 9, spread: 1.6, hooked: false, long: 0.34 });
  banner(body, 1.1, 1.3, { at: [0, 1.4, -0.62], random, color: PLUM, fold: 0.05, flare: 0.25 });
  for (const s of [-1, 1]) chain(body, [s * 0.5, 1.4, 0.2], [s * 0.12, 1.14, 0.64], { sag: 0.12, link: 0.045, metal: 'worn' });
  greaves(kit, m, 0.8);
  return kit.done();
}

/** Animals that somebody else has hold of: a yoke of locks, and a lamp that they cannot see. */
function yoke(f, m, { size = 1, lamp = 0.13 } = {}) {
  for (const [at, s] of [[m.left, 1], [m.right, -1]]) {
    pauldron(f, at, s, { size: 1.05 * size, spikes: 2 });
    chain(f, [at[0], at[1] - 0.04, at[2] + 0.14], [m.x + s * 0.09, m.chest[0], m.chest[1] + 0.03], { sag: 0.08, link: 0.034, metal: 'worn' });
  }
  rack(f, m, 0.4 * size);
  f.add('iron', archFrame(0.62 * size, 0.98 * size, 0.07, 0.07, 0.01, 4), { at: [m.x, m.chest[0] + 0.12, m.back - 0.1], worn: true });
  lampcage(f, [m.x, m.chest[0] + 0.12 + 0.98 * size, m.back - 0.1], lamp * size, 0);
}

function latchkeeper() {
  const kit = fitting('latchkeeper'), { m, body } = kit;
  yoke(body, m, { size: 0.95 });
  gorget(body, m, 0.85);
  // Keys for everything, like a tail of feathers.
  for (let i = 0; i < 5; i++) body.within(along([m.x + (i - 2) * 0.06, 1.34, m.back - 0.12], [(i - 2) * 0.32, 0.9, -0.35]), () => {
    body.add('worn', new CylinderGeometry(0.014, 0.014, 0.52, 5), { at: [0, 0.3, 0] });
    body.add('worn', new TorusGeometry(0.06, 0.016, 4, 10), { at: [0, 0.62, 0] });
    body.add('light', new CylinderGeometry(0.03, 0.03, 0.01, 7), { at: [0, 0.62, 0], turn: FLAT });
    body.add('iron', new BoxGeometry(0.09, 0.05, 0.02), { at: [0.05, 0.14, 0] });
  });
  greaves(kit, m, 0.85);
  return kit.done();
}

function ram() {
  const kit = fitting('ram'), { m, body, head } = kit;
  yoke(body, m, { size: 1.05 });
  breastplate(body, m, { wide: 0.42, high: 0.5, size: 0.085 });
  for (const s of [-1, 1]) for (const [x, y, z, r] of [[0.18, 2.32, 0.02, 0.09], [0.36, 2.3, -0.02, 0.075], [0.42, 2.1, 0.0, 0.06]]) head.add('worn', new TorusGeometry(r, 0.02, 4, 10), { at: [s * x, y, z], turn: [0, Math.PI / 2, s * (x - 0.1) * 3] });
  greaves(kit, m, 1.05);
  return kit.done();
}

function ox() {
  const kit = fitting('ox'), { m, body } = kit;
  yoke(body, m, { size: 1.3, lamp: 0.15 });
  breastplate(body, m, { wide: 0.6, high: 0.62, size: 0.12 });
  boiler(body, { ...m, chest: [1.45], back: m.back - 0.08 }, { size: 0.26, high: 0.7, stacks: 3 });
  greaves(kit, m, 1.3);
  return kit.done();
}

function crier() {
  const kit = fitting('crier'), { m, body, head } = kit;
  // A town crier's horns, and iron feathers down the back.
  for (const s of [-1, 1]) {
    body.within(along([s * 0.2, 1.3, 0.0], [s * 0.55, 0.75, 0.4]), () => {
      body.add('worn', turned([[0.03, 0], [0.04, 0.28], [0.075, 0.42], [0.17, 0.54], [0.15, 0.52], [0.03, 0.34]], 10));
      body.add('light', new CylinderGeometry(0.06, 0.06, 0.01, 8), { at: [0, 0.44, 0] });
    });
    for (let i = 0; i < 4; i++) body.add('iron', bent(share(0.2, 0.62 - i * 0.05), 0.02, 2), { at: [s * (0.12 + i * 0.11), 0.72 - i * 0.02, -0.4 + i * 0.13], turn: [Math.PI + 0.5, 0, s * (0.12 + i * 0.1)], worn: true });
  }
  body.add('iron', new TorusGeometry(0.27, 0.045, 5, 16), { at: [0, 1.42, 0.34], turn: [Math.PI / 2 + 0.35, 0, 0] });
  keyhole(body, [0, 1.24, 0.79], 0.08);
  head.add('iron', bent(share(0.26, 0.4), 0.02, 2.6), { at: [0, 1.66, 0.58], turn: [-0.75, 0, 0], worn: true });
  spire(head, 0.34, 0.09, { at: [0, 1.84, 0.36], tip: 'worn' });
  return kit.done();
}

/** A steam roller that has taken holy orders. Nothing on it bends, so it is all on one bone. */
function tractor() {
  const kit = fitting('hand'), { body: f } = kit;
  f.add('iron', bent(share(1.0, 0.62), 0.06, 0.5), { at: [0, 0.12, 1.2], turn: [-0.2, 0, 0], worn: true });
  for (let i = 0; i < 5; i++) f.within(along([(i - 2) * 0.22, 0.14, 1.12], [(i - 2) * 0.08, 0.05, 1]), () => f.add('worn', slab(share(0.16, 0.36), 0.05, 0.01, 2), { at: [0, 0.34, 0], turn: [Math.PI, 0, 0], worn: true }));
  f.within(new Matrix4().makeTranslation(0, 1.42, 0.9), () => {
    f.add('iron', new TorusGeometry(0.26, 0.035, 5, 20), {});
    f.add('light', new CylinderGeometry(0.24, 0.24, 0.012, 18), { turn: FLAT });
    for (let i = 0; i < 8; i++) f.add('iron', slab(share(0.08, 0.2), 0.02, 0.005, 2), { at: [Math.cos(i * 0.785) * 0.25, Math.sin(i * 0.785) * 0.25, 0.01], turn: [0, 0, i * 0.785 + Math.PI / 2], worn: true });
    for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * Math.PI; f.within(along([Math.sin(a) * 0.28, Math.cos(a) * 0.28, 0], [Math.sin(a), Math.cos(a), 0]), () => spire(f, i % 2 ? 0.14 : 0.26, 0.06, { at: [0, 0, 0], tip: null })); }
  });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) lightWindow(f, 0.2, 0.42, { at: [s * 0.5, 1.04, -0.72 + i * 0.26], turn: [0, (s * Math.PI) / 2, 0], bars: 1 });
    f.add('iron', block(0.06, 0.14, 0.86, 0.012), { at: [s * 0.49, 0.98, -0.46], worn: true });
    for (const z of [-0.98, 0.16]) spire(f, 0.85, 0.15, { at: [s * 0.5, 1.72, z], tip: 'worn' });
    pipe(f, 1.05, 0.15, { at: [s * 0.3, 1.15, 0.3], metal: 'iron' });
  }
  f.add('iron', slab(lancet(0.9, 0.62), 0.07, 0.012, 4), { at: [0, 1.86, -0.4], worn: true });
  spire(f, 0.75, 0.24, { at: [0, 2.36, -0.4], sides: 6, tip: 'worn' });
  keyhole(f, [0, 2.12, -0.35], 0.1);
  return kit.done();
}

export const LIVERIES = { hand, foreman, gateman, fowler, thrale, navvy, surveyor, chainman, clerk, blaster, slate, director: slate, trustee, augusta, latchkeeper, ram, ox, crier, tractor };

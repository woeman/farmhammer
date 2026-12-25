// The other heroes at each stage. Stages 1 to 3 are their three grafts, in the order they win them (see battle/grafts.js), and 4 is everything.
// Shapes are in each figure's own units, standing at rest with the feet on y = 0 and facing +Z, about 2.2 tall.
import { BoxGeometry, CatmullRomCurve3, ConeGeometry, CylinderGeometry, Matrix4, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector3 } from '../../vendor/three.js';
import { seeded } from '../battle/random.js';
import { joined, keep } from './body.js';
import { Forge, along, archFrame, banner, bent, block, cable, chain, drum, lancet, lightWindow, pipe, piston, share, slab, spire, turned } from './forge.js';

export const FULL = 4;
const MIRROR = new Matrix4().makeScale(-1, 1, 1);
const curve = (points, thick, steps = 10, sides = 5) => new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, thick, sides);
const flat = { turn: [Math.PI / 2, 0, 0] };

/** Below this height the animal goes and iron stands in its place, from a stage on: [stage, height, how far to the side his legs go; past that are hands]. */
const LEGS = { nettle: [1, 0.64, 0.42], quill: [2, 0.34, 0.42], marrow: [1, 0.38, 9] };
/** What is left of the animal at each stage, for those who lose their legs. */
export function fleshOf(kind) {
  if (!LEGS[kind]) return null;
  const [from, height, wide] = LEGS[kind];
  return (skin) => { const cut = joined([keep(skin, (m) => m.y > height || Math.abs(m.x) > wide)]); return (stage) => (stage < from ? skin : cut); };
}

/** Collects a hero's parts: part(stage, name, bone, draw, pack), and both() for the same on each side, drawn for +X. */
function workshop() {
  const parts = [];
  const part = (stage, name, bone, draw, pack = false, joint = undefined) => { const forge = new Forge(); draw(forge); parts.push({ stage, name, bone, pack, joint, forge }); };
  const both = (stage, name, [right, left], draw, pack, joint) => { part(stage, `${name}-right`, right, draw, pack, joint); part(stage, `${name}-left`, left, (f) => f.within(MIRROR, () => draw(f)), pack, joint && [-joint[0], joint[1], joint[2]]); };
  return { parts, part, both };
}

/** A blade standing on a point, its tip the given way. `front` is the way its flat side looks. */
function blade(f, from, way, wide, long, { front = [0, 0, 1], thick = 0.016, metal = 'iron' } = {}) {
  f.within(along(from, way, front), () => f.add(metal, slab(share(wide, long), thick, 0.006, 3), { at: [0, long, 0], turn: [Math.PI, 0, 0], worn: true }));
}

/** An eye of glass and brass, looking along `way`. `long` draws it out like a telescope. */
function lens(f, at, way, size, long = 0.05) {
  f.within(along(at, way, [0, 1, 0]), () => {
    f.add('iron', new CylinderGeometry(size, size * 1.18, long, 10), { at: [0, 0, 0] });
    if (long > 0.1) { f.add('brass', new CylinderGeometry(size * 0.86, size * 0.86, long * 0.7, 10), { at: [0, long * 0.8, 0] }); f.add('iron', new CylinderGeometry(size * 1.05, size * 0.9, 0.03, 10), { at: [0, long * 1.15, 0] }); }
    const end = long > 0.1 ? long * 1.15 + 0.016 : long / 2;
    f.add('brass', new TorusGeometry(size * 0.86, size * 0.18, 4, 12), { at: [0, end, 0], ...flat });
    f.add('light', new SphereGeometry(size * 0.62, 9, 5), { at: [0, end, 0], scale: [1, 0.6, 1] });
  });
}

/** A fire behind a round grate, facing +Z. */
function hearth(f, at, size) {
  f.within(new Matrix4().makeTranslation(...at), () => {
    f.add('soot', new CylinderGeometry(size * 1.15, size * 1.3, size * 0.7, 12), { at: [0, 0, -size * 0.3], ...flat });
    f.add('light', new CylinderGeometry(size * 0.72, size * 0.72, 0.01, 12), { at: [0, 0, size * 0.06], ...flat });
    f.add('worn', new TorusGeometry(size, size * 0.17, 5, 16), { at: [0, 0, size * 0.12] });
    f.add('brass', new TorusGeometry(size * 0.74, size * 0.08, 4, 14), { at: [0, 0, size * 0.18] });
    for (let i = 0; i < 6; i++) f.add('iron', new BoxGeometry(size * 0.12, size * 0.8, size * 0.14), { at: [Math.sin((i * Math.PI) / 3) * size * 0.4, Math.cos((i * Math.PI) / 3) * size * 0.4, size * 0.18], turn: [0, 0, (-i * Math.PI) / 3] });
  });
}

/** Knobs of iron down a back, from one height to another. `z` says how far back it is at a height. */
function spine(f, top, bottom, count, wide, z, spike = 0.13) {
  for (let i = 0; i < count; i++) {
    const y = top + ((bottom - top) * i) / (count - 1), back = z(y);
    f.add('iron', block(wide, Math.abs(top - bottom) / count * 0.72, 0.075, 0.01), { at: [0, y, back], worn: true });
    f.add('brass', new CylinderGeometry(0.016, 0.016, wide + 0.06, 5), { at: [0, y, back], turn: [0, 0, Math.PI / 2] });
    if (i % 2) f.add('light', new BoxGeometry(wide * 0.3, 0.014, 0.08), { at: [0, y + 0.045, back] });
    if (spike) spire(f, spike * (1 - i / count / 2), 0.045, { at: [0, y, back - 0.03], turn: [-1.95, 0, 0], tip: null });
  }
}

/* ---------- Nettle, a goat who is mostly a battering ram ---------- */

function nettle() {
  const { parts, part, both } = workshop(), random = seeded(31);
  // Drover's Knee: iron legs, bent like his own.
  both(1, 'leg', ['legL', 'legR'], (f) => {
    const knee = [0.27, 0.66, 0.07], hock = [0.25, 0.42, -0.36], foot = [0.28, 0.1, -0.15];
    drum(f, 0.24, 0.085, { at: knee });
    drum(f, 0.2, 0.066, { at: hock });
    blade(f, [0.29, 0.98, 0.1], [0, -1, 0.02], 0.26, 0.36, { thick: 0.026 });
    f.add('iron', bent(share(0.26, 0.4), 0.024, 3), { at: [0.42, 0.6, -0.08], turn: [0, Math.PI / 2, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.018, 0.24), 3), { at: [0.445, 0.68, -0.08], turn: [0, Math.PI / 2, 0] });
    for (const s of [-1, 1]) piston(f, [knee[0] + s * 0.09, knee[1] - 0.02, knee[2] - 0.03], [hock[0] + s * 0.09, hock[1] + 0.03, hock[2] + 0.03], 0.046, { out: 0.3, metal: s > 0 ? 'brass' : 'iron' });
    f.add('soot', curve([[knee[0], knee[1], knee[2]], [0.26, 0.54, -0.16], hock], 0.06, 4, 6));
    f.add('iron', turned([[0.09, 0.56], [0.155, 0.62], [0.165, 0.72], [0.15, 0.78]], 9), { at: [0.27, 0, -0.06] });
    piston(f, [0.26, 0.82, -0.24], [0.25, 0.48, -0.4], 0.04);
    f.within(along(hock, [0.03, -0.32, 0.21]), () => {
      f.add('iron', turned([[0.075, 0.02], [0.09, 0.1], [0.066, 0.24], [0.08, 0.34]], 7));
      f.add('brass', new TorusGeometry(0.085, 0.011, 4, 10), { at: [0, 0.1, 0], ...flat });
    });
    blade(f, [0.25, 0.42, -0.42], [0, 0.55, -0.85], 0.1, 0.24, { front: [1, 0, 0] }); // A spur behind the hock.
    for (const s of [-1, 1]) f.within(along([foot[0] + s * 0.05, 0.13, foot[2]], [s * 0.12, -0.42, 0.62]), () => f.add('iron', block(0.095, 0.28, 0.14, 0.022), { at: [0, 0.09, 0], worn: true }));
    f.add('light', new BoxGeometry(0.02, 0.07, 0.03), { at: [foot[0], 0.12, -0.05], turn: [-0.6, 0, 0] });
  });
  // Carter's Bell: it hangs in his chest and rings when he runs.
  part(2, 'bell', 'body', (f) => {
    for (const s of [-1, 1]) for (const [i, y] of [1.63, 1.5, 1.37, 1.24].entries()) f.add('iron', curve([[s * 0.3, y + 0.08, -0.2], [s * 0.33, y + 0.03, -0.02], [s * 0.26, y, 0.15], [s * (0.16 - (i % 3 ? 0 : 0.05)), y - 0.02, 0.24]], 0.026 - i * 0.002, 7));
    f.add('soot', new CylinderGeometry(0.19, 0.21, 0.1, 14), { at: [0, 1.43, 0.17], ...flat });
    f.add('light', new CylinderGeometry(0.15, 0.15, 0.01, 14), { at: [0, 1.43, 0.225], ...flat });
    f.add('worn', new TorusGeometry(0.175, 0.026, 6, 18), { at: [0, 1.43, 0.235] });
    f.add('brass', turned([[0.13, 0], [0.135, 0.02], [0.095, 0.07], [0.08, 0.15], [0.05, 0.19], [0, 0.2]], 12), { at: [0, 1.34, 0.26] });
    f.add('iron', new SphereGeometry(0.03, 7, 5), { at: [0, 1.325, 0.26] });
    blade(f, [0, 1.27, 0.23], [0, -1, -0.05], 0.2, 0.28);
    f.add('light', new ShapeGeometry(share(0.018, 0.18), 3), { at: [0, 1.04, 0.255] });
    for (const s of [-1, 1]) { f.add('iron', bent(share(0.24, 0.3), 0.022, 2), { at: [s * 0.17, 1.6, 0.18], turn: [-0.3, s * 0.35, s * -0.5], worn: true }); chain(f, [s * 0.3, 1.72, 0.04], [s * 0.05, 1.53, 0.28], { sag: 0.05, link: 0.04 }); }
  });
  part(2, 'spine', 'body', (f) => {
    spine(f, 1.78, 1.0, 9, 0.15, (y) => (y > 1.5 ? -0.41 : y > 1.25 ? -0.36 : -0.39), 0.2);
    for (const s of [-1, 1]) cable(f, [[s * 0.07, 1.75, -0.4], [s * 0.14, 1.45, -0.37], [s * 0.11, 1.15, -0.37], [s * 0.07, 0.95, -0.38]], 0.026, { steps: 16 });
  });
  // Lamplighter's Eye, and iron over the horns it looks out from.
  part(3, 'eye', 'head', (f) => {
    lens(f, [0.1, 2.0, 0.22], [0.75, 0.1, 0.62], 0.055, 0.07);
    f.add('iron', bent(share(0.24, 0.4), 0.022, 3), { at: [0, 1.79, 0.36], turn: [-0.42, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.02, 0.28), 3), { at: [0, 1.84, 0.358], turn: [-0.42, 0, 0] });
    for (const s of [-1, 1]) cable(f, [[s * 0.1, 2.06, 0.06], [s * 0.17, 1.95, -0.1], [s * 0.15, 1.8, -0.22], [s * 0.08, 1.7, -0.32]], 0.02);
  });
  both(3, 'horn', ['head', 'head'], (f) => {
    // Sleeves and a cutting edge along the curl of the horn.
    const curl = [[0.09, 2.1, 0.14], [0.19, 2.23, 0.08], [0.31, 2.21, 0.02], [0.395, 2.09, -0.06], [0.4, 1.97, 0.01], [0.36, 1.91, 0.08]].map((p) => new Vector3(...p)), path = new CatmullRomCurve3(curl);
    for (let i = 0; i < 6; i++) {
      const at = path.getPointAt(0.06 + i * 0.17), way = path.getTangentAt(0.06 + i * 0.17), r = 0.092 - i * 0.009;
      f.within(along(at.toArray(), way.toArray()), () => { f.add(i % 2 ? 'brass' : 'iron', new CylinderGeometry(r, r * 1.08, 0.07, 8)); });
      const out = at.clone().sub(new Vector3(0.24, 2.05, 0)).setZ(0).normalize();
      blade(f, at.clone().addScaledVector(out, r * 0.6).toArray(), out.toArray(), 0.1, 0.17 - i * 0.012);
    }
    f.within(along(path.getPointAt(1).toArray(), path.getTangentAt(1).toArray()), () => f.add('worn', new ConeGeometry(0.045, 0.2, 6), { at: [0, 0.09, 0] }));
  });
  // Everything: a ram's head of iron across the shoulders, smokestacks, and a claw.
  part(4, 'yoke', 'body', (f) => {
    f.add('iron', block(0.5, 0.36, 0.2, 0.03), { at: [0, 1.62, -0.52], worn: true });
    f.add('iron', slab(lancet(0.5, 0.36), 0.2, 0.014, 4), { at: [0, 1.79, -0.52], worn: true });
    f.add('light', new CylinderGeometry(0.075, 0.075, 0.02, 12), { at: [0, 1.9, -0.635], ...flat });
    f.add('brass', new TorusGeometry(0.08, 0.013, 4, 14), { at: [0, 1.9, -0.64] });
    for (const x of [-0.14, 0, 0.14]) lightWindow(f, 0.1, 0.25, { at: [x, 1.48, -0.635], turn: [0, Math.PI, 0] });
    for (const s of [-1, 1]) {
      [[0.31, 0.95, 0.15], [0.42, 0.72, 0.3], [0.52, 0.5, 0.46]].forEach(([x, tall, lean]) => pipe(f, tall, 0.1, { at: [s * x, 1.6, -0.5], turn: [-0.22, 0, -s * lean], sides: 7 }));
      f.add('iron', block(0.36, 0.06, 0.12, 0.012), { at: [s * 0.38, 1.7, -0.5], turn: [0, 0, s * -0.2], worn: true });
    }
  }, true);
  both(4, 'shoulder', ['arm', 'body'], (f) => {
    for (const [y, w, l, out] of [[1.86, 0.4, 0.44, 0.5], [1.7, 0.34, 0.4, 0.57], [1.55, 0.28, 0.34, 0.61]]) f.add('iron', bent(share(w, l), 0.026, 2.2), { at: [out, y - l * 0.74, -0.1], turn: [0.0, Math.PI / 2, 0], worn: true });
    for (const [x, y, a, l] of [[0.46, 1.82, 0.45, 0.32], [0.56, 1.76, 0.85, 0.28], [0.62, 1.64, 1.25, 0.24]]) blade(f, [x, y, -0.12], [Math.sin(a), Math.cos(a), -0.15], 0.11, l);
    f.add('light', new ShapeGeometry(share(0.022, 0.26), 3), { at: [0.628, 1.5, -0.1], turn: [0, Math.PI / 2, 0] });
  });
  part(4, 'claw', 'body', (f) => f.within(MIRROR, () => {
    const elbow = [0.53, 1.28, -0.14], wrist = [0.63, 0.9, 0.0];
    drum(f, 0.22, 0.085, { at: elbow });
    f.within(along(elbow, [0.1, -0.38, 0.14]), () => {
      f.add('iron', turned([[0.09, 0.04], [0.13, 0.12], [0.12, 0.3], [0.09, 0.42]], 8));
      for (const y of [0.1, 0.36]) f.add('brass', new TorusGeometry(y < 0.2 ? 0.13 : 0.108, 0.013, 4, 12), { at: [0, y, 0], ...flat });
      lightWindow(f, 0.08, 0.2, { at: [-0.125, 0.12, 0], turn: [0, -Math.PI / 2, 0] });
      lightWindow(f, 0.08, 0.2, { at: [0, 0.12, 0.128] });
    });
    for (const a of [-0.7, 0, 0.7]) blade(f, [wrist[0], wrist[1], wrist[2]], [Math.sin(a) * 0.45, -1, 0.35 + Math.cos(a) * 0.1], 0.12, 0.42, { thick: 0.03 });
    f.add('light', new SphereGeometry(0.05, 7, 5), { at: wrist });
  }));
  part(4, 'cloth', 'hips', (f) => {
    f.add('brass', new BoxGeometry(0.44, 0.05, 0.03), { at: [0, 1.0, 0.14] });
    banner(f, 0.34, 0.66, { at: [0, 0.99, 0.16], turn: [-0.1, 0, 0], random, fold: 0.014, flare: 0.14, emblem: 0.3 });
  });
  return parts;
}

/* ---------- Quill, a goose with a workshop on her back ---------- */

function quill() {
  const { parts, part, both } = workshop(), random = seeded(32);
  // Weathercock Eye: a telescope where one eye was, and lenses to swing in front of it.
  part(1, 'eye', 'head', (f) => {
    lens(f, [0.14, 1.85, 0.16], [0.42, 0.04, 0.9], 0.085, 0.16);
    f.add('iron', new TorusGeometry(0.178, 0.018, 5, 20), { at: [0, 1.87, 0.0], turn: [Math.PI / 2 - 0.15, 0, 0] });
    f.add('leather', new TorusGeometry(0.182, 0.028, 4, 20), { at: [0, 1.84, 0.0], turn: [Math.PI / 2 - 0.15, 0, 0] });
    for (const [i, a] of [0.5, 1.0].entries()) f.within(along([0.2, 1.92, 0.12], [Math.sin(a), Math.cos(a), 0.4]), () => {
      f.add('brass', new BoxGeometry(0.014, 0.13, 0.014), { at: [0, 0.06, 0] });
      f.add('brass', new TorusGeometry(0.05 - i * 0.008, 0.008, 4, 12), { at: [0, 0.17, 0] });
      f.add('ember', new CylinderGeometry(0.044 - i * 0.008, 0.044 - i * 0.008, 0.004, 10), { at: [0, 0.17, 0], ...flat });
    });
    // A weather vane on top.
    spire(f, 0.3, 0.05, { at: [0, 2.0, -0.03] });
    f.add('brass', new BoxGeometry(0.012, 0.012, 0.34), { at: [0, 2.17, -0.03], turn: [0, 0.5, 0] });
    f.within(new Matrix4().makeRotationY(0.5).setPosition(0, 2.17, -0.03), () => { blade(f, [0, 0, 0.14], [0, 0, 1], 0.07, 0.1, { front: [1, 0, 0] }); blade(f, [0, 0, -0.1], [0, 0.4, -1], 0.13, 0.12, { front: [1, 0, 0] }); });
  });
  part(1, 'neck', 'head', (f) => {
    for (const [y, r] of [[1.62, 0.15], [1.55, 0.146], [1.48, 0.15]]) f.add(y === 1.55 ? 'brass' : 'iron', new TorusGeometry(r, 0.022, 5, 16), { at: [0, y, -0.02], ...flat });
    cable(f, [[0.14, 1.82, 0.05], [0.21, 1.7, 0.02], [0.17, 1.55, 0.05], [0.14, 1.42, 0.08]], 0.018);
    cable(f, [[-0.12, 1.85, -0.08], [-0.17, 1.7, -0.13], [-0.15, 1.52, -0.12], [-0.13, 1.4, -0.1]], 0.016);
  });
  // Long Road Boots.
  both(2, 'boot', ['legL', 'legR'], (f) => {
    const x = 0.2, z = -0.09;
    f.add('iron', turned([[0.09, 0.37], [0.13, 0.42], [0.12, 0.5], [0.07, 0.53]], 8), { at: [x, 0, z] });
    drum(f, 0.17, 0.056, { at: [x, 0.35, z] });
    for (const s of [-1, 1]) piston(f, [x + s * 0.06, 0.12, z], [x + s * 0.055, 0.34, z], 0.026, { out: 0.45, metal: s > 0 ? 'brass' : 'iron' });
    f.add('soot', new CylinderGeometry(0.036, 0.05, 0.24, 6), { at: [x, 0.2, z] });
    f.add('iron', turned([[0.115, 0], [0.12, 0.03], [0.09, 0.1], [0.06, 0.13]], 8), { at: [x, 0, z] });
    for (const a of [-0.45, 0, 0.45]) blade(f, [x + Math.sin(a) * 0.05, 0.05, z + 0.05], [Math.sin(a), -0.08, Math.cos(a)], 0.09, 0.26, { front: [0, 1, 0], thick: 0.03 });
    blade(f, [x, 0.08, z - 0.06], [0, 0.1, -1], 0.07, 0.15, { front: [0, 1, 0] });
    f.add('light', new TorusGeometry(0.088, 0.01, 4, 12), { at: [x, 0.105, z], ...flat });
  });
  // Passed Flame: a boiler in her waistcoat, and the workshop it drives.
  part(3, 'hearth', 'body', (f) => {
    hearth(f, [0.0, 0.86, 0.37], 0.15);
    for (const s of [-1, 1]) for (const y of [1.02, 0.86, 0.7]) f.add('iron', curve([[s * 0.44, y, -0.12], [s * 0.42, y, 0.12], [s * 0.3, y, 0.3], [s * 0.15, y * 0.6 + 0.344, 0.39]], 0.02, 7));
    for (let i = 0; i < 3; i++) { f.add('brass', new CylinderGeometry(0.034, 0.034, 0.02, 9), { at: [-0.12 + i * 0.12, 0.6, 0.35], ...flat }); f.add('bone', new CylinderGeometry(0.026, 0.026, 0.024, 9), { at: [-0.12 + i * 0.12, 0.6, 0.352], ...flat }); }
  });
  part(3, 'workshop', 'body', (f) => {
    f.add('iron', turned([[0, 0.62], [0.2, 0.66], [0.24, 0.74], [0.24, 1.08], [0.2, 1.18], [0.09, 1.26], [0.07, 1.34], [0, 1.36]], 12), { at: [0, 0, -0.4] });
    for (const y of [0.76, 0.92, 1.08]) f.add('brass', new TorusGeometry(0.245, 0.014, 4, 18), { at: [0, y, -0.4], ...flat });
    lightWindow(f, 0.16, 0.28, { at: [0, 0.78, -0.65], turn: [0, Math.PI, 0], bars: 2 });
    for (const s of [-1, 1]) { lightWindow(f, 0.1, 0.22, { at: [s * 0.2, 0.8, -0.55], turn: [0, Math.PI - s * 0.95, 0] }); pipe(f, 0.8, 0.09, { at: [s * 0.24, 0.98, -0.42], turn: [-0.15, 0, -s * 0.22], sides: 7 }); pipe(f, 0.52, 0.075, { at: [s * 0.33, 0.9, -0.4], turn: [-0.15, 0, -s * 0.42], sides: 7 }); cable(f, [[s * 0.2, 1.05, -0.35], [s * 0.42, 1.15, -0.25], [s * 0.42, 1.05, 0.05], [s * 0.2, 0.92, 0.33]], 0.022, { steps: 14 }); }
    // Tools on a rail, each on its own hook.
    f.add('iron', new BoxGeometry(0.6, 0.03, 0.03), { at: [0, 1.2, -0.6] });
    for (const [i, x] of [-0.26, -0.13, 0.13, 0.26].entries()) { f.add('worn', new CylinderGeometry(0.013, 0.013, 0.2, 5), { at: [x, 1.1, -0.64] }); f.add(i % 2 ? 'brass' : 'worn', i % 2 ? new TorusGeometry(0.034, 0.013, 4, 8, 4.8) : block(0.09, 0.05, 0.05, 0.008), { at: [x, 0.98, -0.64] }); }
  }, true);
  // Everything: wings of iron, every feather a ploughshare.
  both(4, 'wing', ['body', 'body'], (f) => {
    const root = [0.24, 1.12, -0.36], elbow = [0.72, 1.62, -0.5], tip = [1.12, 1.42, -0.42];
    drum(f, 0.16, 0.075, { at: root, turn: [Math.PI / 2, 0, 0] });
    drum(f, 0.14, 0.066, { at: elbow, turn: [Math.PI / 2, 0, 0] });
    piston(f, root, elbow, 0.045, { out: 0.5 });
    f.add('iron', curve([[0.26, 1.2, -0.36], [0.46, 1.52, -0.44], [0.72, 1.7, -0.5]], 0.028, 6));
    f.add('iron', curve([elbow, [0.95, 1.6, -0.48], tip], 0.036, 6));
    f.add('light', curve([[0.72, 1.655, -0.46], [0.95, 1.64, -0.44], [1.12, 1.46, -0.385]], 0.009, 6, 3));
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = 0.42 + t * 0.7, y = 1.38 + Math.sin(t * 2.3 + 0.35) * 0.24, a = 0.12 + t * 0.95;
      blade(f, [x, y, -0.46 - (i % 2) * 0.022], [Math.sin(a), -Math.cos(a), -0.06], 0.13, 0.46 + Math.sin(t * 2.6) * 0.26);
      f.add('brass', new CylinderGeometry(0.018, 0.018, 0.07, 6), { at: [x, y - 0.02, -0.46], ...flat });
    }
    for (let i = 0; i < 5; i++) blade(f, [0.45 + i * 0.14, 1.52 + Math.sin(i * 0.7 + 0.4) * 0.1, -0.43], [0.25 + i * 0.12, -1, 0], 0.1, 0.26);
  }, true, [0.24, 1.12, -0.36]);
  part(4, 'crown', 'head', (f) => {
    for (const a of [-1.1, -0.72, -0.36, 0.36, 0.72, 1.1]) blade(f, [Math.sin(a) * 0.15, 1.88 + Math.cos(a) * 0.12, -0.1], [Math.sin(a), Math.cos(a), -0.35], 0.075, 0.34 - Math.abs(a) * 0.1);
    f.add('iron', bent(share(0.17, 0.3), 0.016, 5), { at: [0, 1.76, 0.3], turn: [-0.75, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.016, 0.2), 3), { at: [0, 1.79, 0.285], turn: [-0.75, 0, 0] });
    f.add('light', new TorusGeometry(0.3, 0.008, 3, 26, Math.PI * 1.3).rotateZ(-0.15 * Math.PI), { at: [0, 1.9, -0.17] });
    f.add('iron', new TorusGeometry(0.32, 0.018, 4, 26, Math.PI * 1.3).rotateZ(-0.15 * Math.PI), { at: [0, 1.9, -0.18] });
  });
  part(4, 'cloth', 'body', (f) => banner(f, 0.4, 0.62, { at: [0, 0.66, -0.6], turn: [0.25, Math.PI, 0], random, fold: 0.025, flare: 0.4, emblem: 0.28 }), true);
  return parts;
}

/* ---------- Tallow, a ewe who carries the light ---------- */

function tallow() {
  const { parts, part } = workshop(), random = seeded(33);
  // Lambing Lamp: a small shrine set in her breast, with a flame in it.
  part(1, 'lamp', 'body', (f) => {
    f.within(new Matrix4().makeTranslation(0.0, 1.3, 0.2), () => {
      f.add('iron', slab(lancet(0.25, 0.36), 0.06, 0.012, 4), { at: [0, -0.16, 0], worn: true });
      lightWindow(f, 0.17, 0.27, { at: [0, -0.13, 0.05], bars: 2, frame: 'brass' });
      f.add('worn', archFrame(0.29, 0.41, 0.03, 0.04, 0.006, 4), { at: [0, -0.18, 0.045] });
      for (const s of [-1, 1]) spire(f, 0.22, 0.05, { at: [s * 0.145, -0.02, 0.03] });
      spire(f, 0.16, 0.055, { at: [0, 0.21, 0.03] });
      blade(f, [0, -0.18, 0.03], [0, -1, 0.12], 0.17, 0.24);
      f.add('light', new ShapeGeometry(share(0.016, 0.16), 3), { at: [0, -0.385, 0.075] });
    });
    for (const s of [-1, 1]) { f.add('iron', curve([[s * 0.13, 1.4, 0.21], [s * 0.24, 1.44, 0.1], [s * 0.25, 1.46, -0.08], [s * 0.1, 1.42, -0.2]], 0.02, 8)); f.add('iron', curve([[s * 0.13, 1.2, 0.24], [s * 0.23, 1.18, 0.1], [s * 0.21, 1.17, -0.08], [s * 0.08, 1.16, -0.18]], 0.018, 8)); }
  });
  part(1, 'spine', 'body', (f) => spine(f, 1.5, 1.12, 5, 0.12, () => -0.2, 0.13));
  // Shepherd's Glass: a lens on a brass arm, and a ring of lamps that never lets her out of the light.
  // She looks a little to one side, so her mask is set to her face.
  part(2, 'glass', 'head', (f) => f.within(new Matrix4().makeRotationY(0.39).setPosition(0.08, 2, 0.04), () => {
    lens(f, [0.13, 0.03, 0.03], [0.8, 0.04, 0.6], 0.058, 0.13);
    f.add('brass', new TorusGeometry(0.15, 0.014, 5, 18), { at: [0, 0.09, -0.01], turn: [Math.PI / 2 - 0.12, 0, 0] });
    f.add('iron', bent(share(0.17, 0.26), 0.016, 4), { at: [0, 0.035, 0.285], turn: [-1.05, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.016, 0.18), 3), { at: [0, 0.06, 0.265], turn: [-1.05, 0, 0] });
    for (const s of [-1, 1]) cable(f, [[s * 0.14, 0.06, -0.06], [s * 0.2, -0.08, -0.16], [s * 0.18, -0.28, -0.2], [s * 0.1, -0.46, -0.22]], 0.017);
  }));
  part(2, 'halo', 'head', (f) => {
    const mid = 0.07, at = [mid, 2.02, -0.2];
    f.add('iron', new TorusGeometry(0.37, 0.022, 5, 28), { at });
    f.add('light', new TorusGeometry(0.34, 0.008, 3, 28), { at: [mid, 2.02, -0.19] });
    f.add('iron', new BoxGeometry(0.05, 0.3, 0.05), { at: [0, 1.72, -0.21] });
    for (let i = 0; i < 9; i++) {
      const a = -1.75 + i * 0.4375, x = Math.sin(a), y = Math.cos(a);
      if (i % 2) blade(f, [mid + x * 0.37, 2.02 + y * 0.37, -0.2], [x, y, 0], 0.075, 0.2);
      else { f.add('bone', new CylinderGeometry(0.02, 0.022, 0.12, 6), { at: [mid + x * 0.4, 2.1 + y * 0.4, -0.2] }); f.add('light', new ConeGeometry(0.02, 0.07, 6), { at: [mid + x * 0.4, 2.195 + y * 0.4, -0.2] }); f.add('brass', new CylinderGeometry(0.036, 0.02, 0.03, 7), { at: [mid + x * 0.4, 2.035 + y * 0.4, -0.2] }); }
    }
  }, true);
  // Long Crook: a third arm, folded over her shoulder, holding a crook with a lamp on it.
  part(3, 'crook', 'body', (f) => {
    const a = [0.1, 1.38, -0.28], b = [0.5, 1.72, -0.42], c = [0.66, 1.3, -0.02];
    f.add('iron', block(0.26, 0.34, 0.12, 0.02), { at: [0, 1.32, -0.27], worn: true });
    lightWindow(f, 0.11, 0.24, { at: [0, 1.2, -0.34], turn: [0, Math.PI, 0] });
    drum(f, 0.14, 0.075, { at: a, turn: [Math.PI / 2, 0, 0] });
    piston(f, a, b, 0.045, { out: 0.4 });
    f.add('iron', curve([a, [0.26, 1.64, -0.4], b], 0.024, 6));
    drum(f, 0.13, 0.066, { at: b, turn: [Math.PI / 2, 0, 0] });
    f.within(along(b, [0.16, -0.42, 0.4], [1, 0, 0]), () => { f.add('iron', turned([[0.04, 0.04], [0.07, 0.1], [0.06, 0.4], [0.045, 0.55]], 7)); piston(f, [0.065, 0.06, 0], [0.05, 0.5, 0], 0.022); });
    for (const s of [-1, 1]) blade(f, [c[0], c[1], c[2]], [0.3 + s * 0.12, -0.2 + s * 0.45, 0.7], 0.07, 0.2, { front: [1, 0, 0] });
    // The crook itself, taller than she is.
    f.add('iron', new CylinderGeometry(0.026, 0.032, 2.5, 7), { at: [0.72, 1.27, 0.06] });
    f.add('iron', curve([[0.72, 2.5, 0.06], [0.72, 2.76, 0.07], [0.62, 2.92, 0.1], [0.46, 2.88, 0.13], [0.42, 2.72, 0.14]], 0.028, 12));
    for (const y of [0.2, 0.95, 1.6, 2.35]) f.add('brass', new CylinderGeometry(0.042, 0.042, 0.06, 7), { at: [0.72, y, 0.06] });
    for (const [x, y, w] of [[0.74, 2.72, [1, 0.35, 0]], [0.67, 2.9, [0.5, 1, 0]], [0.52, 2.93, [-0.3, 1, 0]]]) blade(f, [x, y, 0.08], w, 0.08, 0.2);
    chain(f, [0.42, 2.72, 0.14], [0.42, 2.58, 0.14], { sag: 0, link: 0.028 });
    f.within(new Matrix4().makeTranslation(0.42, 2.28, 0.14), () => {
      for (let i = 0; i < 4; i++) f.within(new Matrix4().makeRotationY((i * Math.PI) / 2), () => lightWindow(f, 0.13, 0.22, { at: [0, 0.02, 0.07], frame: 'iron' }));
      f.add('iron', new ConeGeometry(0.115, 0.13, 4), { at: [0, 0.27, 0], turn: [0, Math.PI / 4, 0] });
      f.add('brass', new BoxGeometry(0.17, 0.025, 0.17));
      spire(f, 0.1, 0.05, { at: [0, 0, 0], turn: [Math.PI, 0, 0], tip: null });
    });
    blade(f, [0.72, 0.16, 0.06], [0, -1, 0], 0.11, 0.17);
  }, true, [0.1, 1.38, -0.28]);
  // Everything: her skirts are the walls of a lantern.
  part(4, 'lantern', 'hips', (f) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), low = 0.42, high = 0.24, ribs = [[x * high + 0.03, 1.06, z * high * 0.9 + 0.03], [x * (high + 0.1) + 0.03, 0.72, z * (high + 0.08) + 0.04], [x * low + 0.03, 0.18, z * low + 0.04]];
      f.add('iron', curve(ribs, 0.022, 6));
      blade(f, ribs[2], [x * 0.35, -1, z * 0.35], 0.09, 0.19, { front: [x, 0, z] });
      spire(f, 0.14, 0.04, { at: ribs[1], turn: [z * 1.2, 0, -x * 1.2], tip: null });
      if (i % n) { const b = (i / n) * Math.PI * 2; f.within(new Matrix4().makeRotationY(b).setPosition(0.03, 0.2, 0.04), () => f.within(new Matrix4().makeRotationX(-0.27).setPosition(0, 0, 0.4), () => { if (i !== 7) lightWindow(f, 0.17, 0.42, { at: [0, 0, 0], bars: 2 }); })); }
    }
    for (const [y, r] of [[1.05, 0.245], [0.7, 0.35], [0.2, 0.43]]) f.add(y === 0.7 ? 'brass' : 'iron', new TorusGeometry(r, 0.02, 4, 24), { at: [0.03, y, 0.04], ...flat });
  });
  part(4, 'mantle', 'body', (f) => {
    for (const s of [-1, 1]) {
      for (const [y, x, w, l] of [[1.56, 0.25, 0.26, 0.32], [1.46, 0.3, 0.22, 0.28]]) f.add('iron', bent(share(w, l), 0.02, 3), { at: [s * x, y - l * 0.7, 0], turn: [0, s * Math.PI / 2, 0], worn: true });
      for (const [a, l] of [[0.5, 0.26], [0.95, 0.22]]) blade(f, [s * 0.26, 1.54, -0.05], [s * Math.sin(a), Math.cos(a), -0.2], 0.09, l);
      for (const [x, tall, lean] of [[0.14, 0.62, 0.1], [0.23, 0.44, 0.26]]) pipe(f, tall, 0.07, { at: [s * x, 1.36, -0.3], turn: [-0.35, 0, -s * lean], sides: 7 });
    }
    banner(f, 0.46, 1.1, { at: [0, 1.2, -0.3], turn: [0.2, Math.PI, 0], random, fold: 0.028, flare: 0.5, emblem: 0.32 });
  }, true);
  return parts;
}

/* ---------- Pockets, a mole who came to rob the place ---------- */

function pockets() {
  const { parts, part, both } = workshop(), random = seeded(34);
  // Cellar Ear: great brass ear trumpets where his ears were, and lenses for the dark.
  part(1, 'ears', 'head', (f) => {
    for (const s of [-1, 1]) f.within(along([-0.1 + s * 0.17, 1.64, 0.08], [s * 0.55, 0.55, 0.75]), () => {
      f.add('brass', turned([[0.035, 0], [0.045, 0.08], [0.08, 0.17], [0.17, 0.25], [0.2, 0.27], [0.17, 0.262], [0.07, 0.18], [0, 0.12]], 14));
      f.add('iron', new TorusGeometry(0.2, 0.016, 4, 18), { at: [0, 0.27, 0], ...flat });
      f.add('light', new SphereGeometry(0.035, 7, 5), { at: [0, 0.2, 0] });
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; f.add('iron', curve([[Math.sin(a) * 0.05, 0.03, Math.cos(a) * 0.05], [Math.sin(a) * 0.1, 0.16, Math.cos(a) * 0.1], [Math.sin(a) * 0.205, 0.27, Math.cos(a) * 0.205]], 0.009, 4, 4)); }
      blade(f, [0, 0.27, -0.2], [0, 0.1, -1], 0.08, 0.17, { front: [0, 1, 0] });
    });
    for (const s of [-1, 1]) lens(f, [-0.1 + s * 0.12, 1.56, 0.26], [s * 0.55, 0.1, 0.8], 0.048, 0.06);
    f.add('iron', bent(share(0.2, 0.36), 0.018, 5), { at: [-0.1, 1.52, 0.56], turn: [-1.2, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.016, 0.24), 3), { at: [-0.1, 1.555, 0.53], turn: [-1.2, 0, 0] });
    for (const s of [-1, 1]) cable(f, [[-0.1 + s * 0.15, 1.62, 0.06], [-0.1 + s * 0.25, 1.5, -0.02], [-0.08 + s * 0.24, 1.36, -0.1], [-0.05 + s * 0.12, 1.24, -0.22]], 0.019);
  });
  part(1, 'spine', 'body', (f) => spine(f, 1.3, 0.75, 6, 0.13, (y) => -0.24 - (1.3 - y) * 0.3, 0.12));
  // Burglar's Wrist: an iron forearm, with a set of keys for fingers.
  part(2, 'wrist', 'body', (f) => {
    const shoulder = [-0.35, 1.18, 0.05], elbow = [-0.46, 0.94, 0.14], hand = [-0.54, 0.68, 0.4];
    drum(f, 0.17, 0.085, { at: shoulder });
    piston(f, shoulder, elbow, 0.05);
    drum(f, 0.19, 0.078, { at: elbow });
    f.within(along(elbow, [-0.08, -0.26, 0.26]), () => {
      f.add('iron', turned([[0.07, 0.03], [0.105, 0.09], [0.11, 0.24], [0.075, 0.34]], 8));
      for (const y of [0.09, 0.25]) f.add('brass', new TorusGeometry(0.112, 0.012, 4, 12), { at: [0, y, 0], ...flat });
      for (const a of [0, 2.1, 4.2]) f.within(new Matrix4().makeRotationY(a), () => lightWindow(f, 0.055, 0.12, { at: [0, 0.11, 0.106] }));
    });
    f.add('light', new SphereGeometry(0.045, 7, 5), { at: hand });
    for (let i = 0; i < 4; i++) f.within(along(hand, [(i - 1.5) * 0.32 - 0.1, -0.7, 0.55]), () => {
      const long = 0.26 + (i % 2) * 0.07;
      f.add(i % 2 ? 'brass' : 'worn', new CylinderGeometry(0.01, 0.017, long, 5), { at: [0, long / 2, 0] });
      for (const [y, w] of [[long - 0.02, 0.055], [long - 0.065, 0.035]]) f.add(i % 2 ? 'brass' : 'worn', new BoxGeometry(w, 0.022, 0.012), { at: [w / 2, y, 0] });
    });
    f.add('iron', bent(share(0.26, 0.32), 0.022, 3), { at: [-0.47, 1.0, 0.03], turn: [0, -1.4, 0.15], worn: true });
  });
  // Honest Weight: a pair of scales in his chest that always know what a thing is worth.
  part(3, 'scales', 'body', (f) => f.within(new Matrix4().makeTranslation(-0.05, 0, 0.02), () => {
    hearth(f, [0, 1.02, 0.34], 0.12);
    f.add('iron', new CylinderGeometry(0.02, 0.026, 0.3, 6), { at: [0, 1.2, 0.36] });
    f.add('brass', new BoxGeometry(0.5, 0.024, 0.024), { at: [0, 1.29, 0.4], turn: [0, 0, 0.09], worn: true });
    blade(f, [0, 1.3, 0.4], [0, 1, 0.1], 0.07, 0.13, { metal: 'brass' });
    for (const s of [-1, 1]) {
      const top = 1.29 + s * 0.022, low = top - 0.3;
      for (const q of [-1, 1]) f.add('iron', new CylinderGeometry(0.005, 0.005, 0.29, 3), { at: [s * 0.24 + q * 0.035, top - 0.145, 0.4], turn: [0, 0, q * 0.24] });
      f.add('brass', turned([[0, 0], [0.06, 0.012], [0.085, 0.04], [0.07, 0.038], [0, 0.015]], 12), { at: [s * 0.24, low, 0.4] });
      if (s > 0) f.add('light', new SphereGeometry(0.04, 7, 5), { at: [0.24, low + 0.045, 0.4] });
      else for (const [x, h] of [[-0.25, 0.05], [-0.215, 0.035]]) f.add('worn', new CylinderGeometry(0.02, 0.026, h, 7), { at: [x, low + 0.04, 0.4] });
      for (const y of [1.1, 0.96]) f.add('iron', curve([[s * 0.32, y + 0.05, -0.14], [s * 0.34, y + 0.02, 0.06], [s * 0.26, y, 0.26], [s * 0.12, y, 0.33]], 0.019, 7));
    }
  }));
  // Everything: four long arms folded over him like the legs of a spider, and the lamp they work by.
  part(4, 'pack', 'body', (f) => {
    f.add('iron', block(0.36, 0.44, 0.16, 0.024), { at: [0, 1.06, -0.34], worn: true });
    f.add('iron', slab(lancet(0.36, 0.3), 0.16, 0.012, 4), { at: [0, 1.28, -0.34], worn: true });
    for (const x of [-0.09, 0.09]) lightWindow(f, 0.11, 0.3, { at: [x, 0.92, -0.43], turn: [0, Math.PI, 0] });
    f.add('light', new CylinderGeometry(0.05, 0.05, 0.02, 10), { at: [0, 1.36, -0.43], ...flat });
    f.add('brass', new TorusGeometry(0.056, 0.012, 4, 12), { at: [0, 1.36, -0.435] });
    for (const s of [-1, 1]) pipe(f, 0.5, 0.07, { at: [s * 0.13, 1.25, -0.36], turn: [-0.35, 0, -s * 0.25], sides: 7 });
  }, true);
  both(4, 'arms', ['body', 'body'], (f) => {
    const reach = (root, elbow, wrist, tip) => {
      drum(f, 0.12, 0.06, { at: root, turn: [Math.PI / 2, 0, 0] });
      piston(f, root, elbow, 0.038, { out: 0.45 });
      f.add('iron', curve([root, root.map((v, i) => (v + elbow[i]) / 2 + (i === 1 ? 0.07 : 0)), elbow], 0.02, 5));
      drum(f, 0.11, 0.054, { at: elbow, turn: [Math.PI / 2, 0, 0] });
      const way = wrist.map((v, i) => v - elbow[i]), long = Math.hypot(...way);
      f.within(along(elbow, way), () => { f.add('iron', turned([[0.03, 0.03], [0.052, 0.1], [0.044, long * 0.7], [0.026, long]], 7)); f.add('brass', new TorusGeometry(0.05, 0.009, 4, 9), { at: [0, long * 0.4, 0], ...flat }); });
      blade(f, elbow, [elbow[0] * 0.6, 1, -0.2], 0.085, 0.24);
      f.add('light', new SphereGeometry(0.03, 6, 4), { at: wrist });
      for (const q of [-1, 0, 1]) blade(f, wrist, tip.map((v, i) => v + (i === 0 ? q * 0.4 : 0)), 0.05, q ? 0.17 : 0.26, { thick: 0.02 });
    };
    reach([0.15, 1.24, -0.38], [0.6, 1.92, -0.38], [0.86, 1.5, 0.14], [0.1, -0.8, 0.6]);
    reach([0.17, 0.98, -0.38], [0.84, 1.26, -0.42], [1.06, 0.74, 0.02], [0.1, -1, 0.35]);
  }, true, [0.16, 1.1, -0.38]);
  part(4, 'hood', 'head', (f) => {
    for (const a of [-1.15, -0.6, 0, 0.6, 1.15]) blade(f, [-0.1 + Math.sin(a) * 0.17, 1.6 + Math.cos(a) * 0.15, -0.04], [Math.sin(a), Math.cos(a), -0.6], 0.08, 0.34 - Math.abs(a) * 0.08);
    f.add('iron', bent(share(0.3, 0.42), 0.02, 2.4), { at: [-0.1, 1.42, -0.12], turn: [0.2, Math.PI, 0], worn: true });
  });
  part(4, 'tail', 'hips', (f) => { // Iron rings down his tail, ending in a hook.
    for (const [i, p] of [[-0.22, 0.16, -0.44], [-0.4, 0.13, -0.5], [-0.58, 0.09, -0.5], [-0.76, 0.06, -0.47], [-0.93, 0.05, -0.45]].entries()) {
      f.within(along(p, [-1, -0.1, 0]), () => f.add(i % 2 ? 'brass' : 'iron', new CylinderGeometry(0.075 - i * 0.009, 0.1 - i * 0.012, 0.1, 8)));
      blade(f, [p[0], p[1] + 0.05, p[2]], [-0.4, 1, 0], 0.06, 0.17 - i * 0.015);
    }
    blade(f, [-1.0, 0.05, -0.45], [-1, 0.12, 0], 0.13, 0.28, { front: [0, 1, 0], thick: 0.028 });
  });
  part(4, 'cloth', 'hips', (f) => banner(f, 0.24, 0.46, { at: [-0.05, 0.78, 0.36], turn: [-0.08, 0, 0], random, fold: 0.012, flare: 0.1, emblem: 0.2 }));
  return parts;
}

/* ---------- Clarion, a cockerel who is his own bell tower ---------- */

function clarion() {
  const { parts, part } = workshop(), random = seeded(35), mid = 0.07;
  // Bell Throat: a collar of trumpets, with the bell under his beak.
  part(1, 'throat', 'body', (f) => f.within(new Matrix4().makeTranslation(mid, 0, 0.26), () => {
    f.add('iron', turned([[0.25, 1.46], [0.29, 1.5], [0.25, 1.58], [0.22, 1.6]], 16));
    f.add('light', new TorusGeometry(0.268, 0.012, 3, 24), { at: [0, 1.555, 0], ...flat });
    for (let i = 0; i < 6; i++) { const a = [-1.75, -1.15, -0.62, 0.62, 1.15, 1.75][i]; f.within(along([Math.sin(a) * 0.24, 1.53, Math.cos(a) * 0.24], [Math.sin(a), 0.32, Math.cos(a)]), () => { f.add('brass', turned([[0.026, 0], [0.034, 0.13], [0.05, 0.19], [0.09, 0.24], [0.045, 0.2], [0, 0.17]], 9)); }); }
    f.within(new Matrix4().makeTranslation(0, 0.04, 0.13), () => {
    f.add('brass', turned([[0.135, 0], [0.14, 0.02], [0.1, 0.08], [0.085, 0.16], [0.05, 0.2], [0, 0.21]], 14), { at: [0, 1.28, 0.3] });
    f.add('light', new CylinderGeometry(0.115, 0.115, 0.01, 12), { at: [0, 1.285, 0.3] });
    f.add('iron', new SphereGeometry(0.035, 7, 5), { at: [0, 1.255, 0.3] });
    f.add('iron', archFrame(0.38, 0.46, 0.035, 0.05, 0.007, 4), { at: [0, 1.2, 0.27], worn: true });
    for (const s of [-1, 1]) spire(f, 0.22, 0.05, { at: [s * 0.19, 1.42, 0.27] });
    blade(f, [0, 1.2, 0.27], [0, -1, 0], 0.18, 0.26);
    f.add('light', new ShapeGeometry(share(0.016, 0.17), 3), { at: [0, 0.99, 0.29] });
  });
  }));
  // Gale Spurs: bellows behind his shins, and spurs like scythes.
  for (const [side, bone, x] of [['left', 'legL', 0.38], ['right', 'legR', -0.25]]) part(2, `spur-${side}`, bone, (f) => f.within(new Matrix4().makeTranslation(0, 0, 0.1), () => {
    const s = Math.sign(x), z = 0.18;
    drum(f, 0.24, 0.075, { at: [x, 0.46, 0.27] });
    f.add('iron', bent(share(0.2, 0.42), 0.022, 4), { at: [x, 0.2, 0.36], turn: [-0.08, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.016, 0.25), 3), { at: [x, 0.28, 0.385], turn: [-0.08, 0, 0] });
    for (const q of [-1, 1]) piston(f, [x + q * 0.075, 0.44, 0.24], [x + q * 0.065, 0.12, 0.22], 0.026, { metal: q > 0 ? 'brass' : 'iron' });
    // The bellows' mouth blows down and back.
    f.within(along([x + s * 0.06, 0.42, z - 0.06], [s * 0.1, -0.55, -0.6]), () => { f.add('iron', turned([[0.05, 0], [0.09, 0.05], [0.075, 0.16], [0.105, 0.26], [0.08, 0.255], [0, 0.2]], 10)); for (const y of [0.07, 0.12]) f.add('brass', new TorusGeometry(0.09, 0.01, 4, 12), { at: [0, y, 0], ...flat }); f.add('light', new CylinderGeometry(0.078, 0.078, 0.01, 10), { at: [0, 0.23, 0] }); });
    blade(f, [x, 0.2, 0.14], [s * 0.15, 0.45, -1], 0.1, 0.42, { front: [1, 0, 0], thick: 0.026 });
    blade(f, [x, 0.13, 0.14], [s * 0.1, 0.05, -1], 0.08, 0.26, { front: [1, 0, 0], thick: 0.022 });
    for (const a of [-0.5, 0, 0.5]) blade(f, [x + Math.sin(a) * 0.06, 0.06, 0.3], [Math.sin(a), -0.08, Math.cos(a)], 0.08, 0.27, { front: [0, 1, 0], thick: 0.03 });
  }));
  // True Hour: the face of a clock behind his head.
  part(3, 'clock', 'head', (f) => f.within(new Matrix4().makeTranslation(mid, 1.98, -0.02), () => {
    f.add('iron', new TorusGeometry(0.52, 0.034, 6, 36));
    f.add('brass', new TorusGeometry(0.46, 0.013, 4, 32), { at: [0, 0, 0.02] });
    f.add('light', new TorusGeometry(0.49, 0.009, 3, 36), { at: [0, 0, 0.03] });
    f.add('iron', new TorusGeometry(0.27, 0.016, 4, 24));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6, x = Math.sin(a), y = Math.cos(a), major = i % 3 === 0;
      f.add('iron', new BoxGeometry(0.018, 0.22, 0.022), { at: [x * 0.365, y * 0.365, 0], turn: [0, 0, -a] });
      f.add(major ? 'light' : 'brass', new BoxGeometry(major ? 0.034 : 0.022, 0.08, 0.02), { at: [x * 0.415, y * 0.415, 0.022], turn: [0, 0, -a] });
      if (y > -0.6) blade(f, [x * 0.53, y * 0.53, 0], [x, y, 0], major ? 0.1 : 0.065, major ? 0.3 : 0.17);
    }
    blade(f, [0, 0, 0.045], [-0.35, 1, 0], 0.075, 0.42, { metal: 'brass', thick: 0.012 });
    blade(f, [0, 0, 0.06], [0.95, 0.42, 0], 0.09, 0.3, { metal: 'brass', thick: 0.012 });
    for (const s of [-1, 1]) f.add('iron', curve([[s * 0.36, -0.36, 0], [s * 0.3, -0.5, 0.06], [s * 0.2, -0.56, 0.14]], 0.022, 5));
  }), true);
  // Everything: a tail of ploughshares, an iron comb, and a belfry on each shoulder.
  part(4, 'tail', 'body', (f) => {
    const root = [-0.06, 1.05, -0.24];
    drum(f, 0.26, 0.09, { at: root });
    for (let i = 0; i < 9; i++) {
      const t = i / 8, side = i % 2 ? 0.08 : -0.08, lift = 1.12 - t * 0.55, long = 0.74 - t * 0.14;
      const p = [root, [root[0] + side * 0.6, root[1] + long * 0.62 * lift, root[2] - long * (0.22 + t * 0.35)], [root[0] + side, root[1] + long * 0.72 * lift - t * 0.1, root[2] - long * (0.62 + t * 0.4)], [root[0] + side * 1.2, root[1] + long * (0.42 - t * 0.55), root[2] - long * (0.92 + t * 0.22)]];
      f.add(i % 3 ? 'iron' : 'brass', curve(p, 0.018, 8, 4));
      const path = new CatmullRomCurve3(p.map((q) => new Vector3(...q)));
      for (const [u, w, l] of [[0.42, 0.13, 0.26], [0.62, 0.15, 0.3], [0.8, 0.14, 0.3], [0.98, 0.12, 0.34]]) blade(f, path.getPointAt(u).toArray(), path.getTangentAt(u).add(new Vector3(0, -0.12, 0)).toArray(), w, l, { front: [1, 0, 0], thick: 0.014 });
    }
    f.add('light', curve([[root[0], 1.12, -0.28], [root[0], 1.55, -0.42], [root[0], 1.63, -0.7], [root[0], 1.38, -0.92]], 0.011, 10, 3));
  }, true, [-0.06, 1.05, -0.24]);
  part(4, 'comb', 'head', (f) => {
    for (const [z, y, a] of [[0.52, 2.02, 0.5], [0.44, 2.07, 0.25], [0.35, 2.1, 0.02], [0.26, 2.08, -0.25], [0.18, 2.03, -0.55]]) for (const s of [-1, 1]) blade(f, [mid + s * 0.035, y - 0.03, z], [s * 0.1, Math.cos(a), Math.sin(a)], 0.09, 0.2, { front: [1, 0, 0], thick: 0.014 });
    lens(f, [mid + 0.1, 1.9, 0.42], [0.85, 0.05, 0.5], 0.05, 0.06);
    f.add('iron', bent(share(0.12, 0.24), 0.016, 8), { at: [mid, 1.82, 0.62], turn: [-0.75, 0, 0], worn: true });
    for (const s of [-1, 1]) cable(f, [[mid + s * 0.1, 1.95, 0.24], [mid + s * 0.19, 1.82, 0.16], [mid + s * 0.2, 1.66, 0.14]], 0.018);
  });
  for (const s of [-1, 1]) part(4, s > 0 ? 'belfry-left' : 'belfry-right', s > 0 ? 'body' : 'arm', (f) => {
    const x = mid + s * 0.42, z = 0.2;
    for (const [y, w, l, o] of [[1.62, 0.36, 0.4, 0.06], [1.48, 0.3, 0.36, 0.1]]) f.add('iron', bent(share(w, l), 0.024, 2.2), { at: [x + s * o, y - l * 0.72, z], turn: [0, s * Math.PI / 2, 0], worn: true });
    f.within(new Matrix4().makeTranslation(x, 1.6, z), () => {
      f.add('iron', block(0.24, 0.05, 0.24, 0.01), { worn: true });
      for (let i = 0; i < 4; i++) f.within(new Matrix4().makeRotationY((i * Math.PI) / 2), () => lightWindow(f, 0.15, 0.24, { at: [0, 0.03, 0.09] }));
      f.add('iron', new ConeGeometry(0.14, 0.24, 4), { at: [0, 0.38, 0], turn: [0, Math.PI / 4, 0] });
      spire(f, 0.18, 0.04, { at: [0, 0.48, 0] });
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) spire(f, 0.2, 0.034, { at: [a * 0.1, 0.18, b * 0.1], tip: null });
    });
    for (const a of [0.75, 1.15]) blade(f, [x + s * 0.1, 1.56, z], [s * Math.sin(a), Math.cos(a), -0.1], 0.1, 0.3);
  }, true);
  part(4, 'cloth', 'hips', (f) => banner(f, 0.3, 0.55, { at: [mid, 0.82, 0.52], turn: [-0.1, 0, 0], random, fold: 0.014, flare: 0.12, emblem: 0.26 }));
  return parts;
}

/* ---------- Marrow, a bull who carries the big gun ---------- */

function marrow() {
  const { parts, part } = workshop(), random = seeded(36), mid = 0.1;
  // Quarry Shoes: feet like stone crushers.
  for (const [side, bone, x] of [['left', 'legL', 0.42], ['right', 'legR', -0.2]]) part(1, `shoe-${side}`, bone, (f) => {
    const s = Math.sign(x), z = 0.04;
    f.add('iron', turned([[0.3, 0], [0.31, 0.05], [0.25, 0.15], [0.235, 0.3], [0.26, 0.4], [0.24, 0.44]], 10), { at: [x, 0, z - 0.05] });
    f.add('brass', new TorusGeometry(0.262, 0.018, 4, 16), { at: [x, 0.17, z - 0.05], ...flat });
    f.add('light', new TorusGeometry(0.252, 0.012, 3, 16), { at: [x, 0.33, z - 0.05], ...flat });
    for (const a of [-0.4, 0.4]) f.within(along([x + Math.sin(a) * 0.16, 0.1, z + 0.17], [Math.sin(a) * 0.5, -0.12, 1]), () => f.add('iron', block(0.17, 0.26, 0.17, 0.03), { at: [0, 0.06, 0], worn: true }));
    drum(f, 0.54, 0.09, { at: [x, 0.46, z + 0.02] });
    for (const [a, b] of [[-1, -0.6], [1, -0.6], [-1, 0.5], [1, 0.5]]) piston(f, [x + a * 0.25, 0.46, z + b * 0.16], [x + a * 0.25, 0.08, z + b * 0.24], 0.034, { metal: b > 0 ? 'brass' : 'iron' });
    f.add('iron', bent(share(0.32, 0.46), 0.03, 2.4), { at: [x, 0.16, z + 0.23], turn: [-0.06, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.022, 0.26), 3), { at: [x, 0.27, z + 0.265], turn: [-0.06, 0, 0] });
    blade(f, [x, 0.12, z - 0.3], [s * 0.1, 0.35, -1], 0.13, 0.26, { front: [1, 0, 0], thick: 0.03 });
  });
  // Quiet Heart: a furnace that burns without a sound.
  part(2, 'heart', 'body', (f) => f.within(new Matrix4().makeTranslation(mid, 0, 0), () => {
    hearth(f, [0, 1.66, 0.36], 0.18);
    for (const s of [-1, 1]) {
      for (const [i, y] of [1.84, 1.68, 1.52, 1.38].entries()) f.add('iron', curve([[s * 0.4, y + 0.04, -0.2], [s * 0.42, y + 0.02, 0.06], [s * 0.33, y, 0.28], [s * (i === 1 || i === 2 ? 0.2 : 0.09), y, 0.38]], 0.028, 7));
      f.add('iron', bent(share(0.28, 0.34), 0.026, 2), { at: [s * 0.23, 1.74, 0.33], turn: [-0.2, s * 0.4, s * -0.5], worn: true });
      cable(f, [[s * 0.18, 1.5, 0.37], [s * 0.34, 1.3, 0.3], [s * 0.42, 1.2, 0.02], [s * 0.3, 1.25, -0.3]], 0.03, { steps: 14 });
    }
    blade(f, [0, 1.46, 0.38], [0, -1, 0], 0.24, 0.34, { thick: 0.024 });
    f.add('light', new ShapeGeometry(share(0.02, 0.22), 3), { at: [0, 1.18, 0.405] });
  }));
  part(2, 'spine', 'body', (f) => f.within(new Matrix4().makeTranslation(mid, 0, 0), () => spine(f, 2.02, 1.2, 8, 0.17, (y) => (y > 1.8 ? -0.42 : -0.43 + (1.8 - y) * 0.1), 0.2)));
  // Listening Post: ears for guns two valleys away.
  part(3, 'post', 'head', (f) => f.within(new Matrix4().makeTranslation(mid, 0, 0.14), () => {
    for (const s of [-1, 1]) {
      f.within(along([s * 0.17, 2.12, 0], [s, 0.28, 0.45]), () => {
        f.add('brass', turned([[0.04, 0], [0.05, 0.1], [0.085, 0.2], [0.18, 0.29], [0.21, 0.31], [0.17, 0.3], [0.07, 0.21], [0, 0.15]], 14));
        f.add('iron', new TorusGeometry(0.21, 0.018, 4, 18), { at: [0, 0.31, 0], ...flat });
        f.add('light', new SphereGeometry(0.04, 7, 5), { at: [0, 0.24, 0] });
        for (let i = 0; i < 5; i++) { const a = i * 1.257; f.add('iron', curve([[Math.sin(a) * 0.055, 0.04, Math.cos(a) * 0.055], [Math.sin(a) * 0.1, 0.19, Math.cos(a) * 0.1], [Math.sin(a) * 0.215, 0.31, Math.cos(a) * 0.215]], 0.01, 4, 4)); }
      });
      cable(f, [[s * 0.18, 2.06, -0.05], [s * 0.25, 1.94, -0.2], [s * 0.18, 1.86, -0.4], [s * 0.08, 1.8, -0.52]], 0.024);
    }
    lens(f, [0.12, 2.2, 0.16], [0.5, 0.08, 0.85], 0.06, 0.12);
    f.add('iron', bent(share(0.26, 0.4), 0.024, 3), { at: [0, 2.0, 0.31], turn: [-0.5, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.02, 0.28), 3), { at: [0, 2.06, 0.305], turn: [-0.5, 0, 0] });
  }));
  // Everything: a siege engine that walks.
  part(4, 'keep', 'body', (f) => f.within(new Matrix4().makeTranslation(mid, 0, 0), () => {
    f.add('iron', block(0.64, 0.5, 0.24, 0.03), { at: [0, 1.62, -0.58], worn: true });
    f.add('iron', slab(lancet(0.64, 0.44), 0.24, 0.014, 4), { at: [0, 1.86, -0.58], worn: true });
    for (const x of [-0.19, 0, 0.19]) lightWindow(f, 0.13, x ? 0.34 : 0.42, { at: [x, 1.42, -0.72], turn: [0, Math.PI, 0] });
    f.add('light', new CylinderGeometry(0.085, 0.085, 0.02, 12), { at: [0, 2.02, -0.72], ...flat });
    f.add('brass', new TorusGeometry(0.09, 0.015, 4, 14), { at: [0, 2.02, -0.725] });
    for (let i = 0; i < 6; i++) f.add('iron', new BoxGeometry(0.018, 0.15, 0.018), { at: [0, 2.02, -0.725], turn: [0, 0, (i * Math.PI) / 6] });
    for (const s of [-1, 1]) {
      for (const [x, tall, w, lean] of [[0.2, 1.15, 0.15, 0.06], [0.36, 0.9, 0.13, 0.18], [0.5, 0.62, 0.11, 0.34]]) pipe(f, tall, w, { at: [s * x, 1.7, -0.56], turn: [-0.2, 0, -s * lean], metal: x === 0.36 ? 'iron' : 'brass', sides: 8 });
      spire(f, 0.4, 0.09, { at: [s * 0.33, 1.86, -0.62] });
    }
  }), true);
  for (const s of [-1, 1]) part(4, s > 0 ? 'shoulder-left' : 'shoulder-right', s > 0 ? 'body' : 'arm', (f) => {
    const x = mid + s * 0.47;
    for (const [y, w, l, o] of [[2.08, 0.54, 0.54, 0.08], [1.9, 0.46, 0.5, 0.17], [1.72, 0.38, 0.42, 0.23]]) f.add('iron', bent(share(w, l), 0.032, 1.6), { at: [x + s * o, y - l * 0.74, -0.04], turn: [0, s * Math.PI / 2, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.028, 0.32), 3), { at: [x + s * 0.27, 1.58, -0.04], turn: [0, s * Math.PI / 2, 0] });
    for (const [a, l, y] of [[0.35, 0.4, 2.02], [0.75, 0.38, 1.98], [1.15, 0.32, 1.9]]) blade(f, [x + s * a * 0.12, y, -0.06], [s * Math.sin(a), Math.cos(a), -0.12], 0.14, l, { thick: 0.024 });
    f.add('iron', curve([[x, 2.0, 0.16], [x + s * 0.06, 1.94, 0.26], [x - s * 0.08, 1.84, 0.32]], 0.03, 6));
  });
  part(4, 'horns', 'head', (f) => { for (const s of [-1, 1]) {
    const path = new CatmullRomCurve3([[0.16, 2.3, 0.1], [0.34, 2.33, 0.1], [0.46, 2.45, 0.09], [0.53, 2.62, 0.08]].map(([x, y, z]) => new Vector3(mid + s * x, y, z)));
    for (let i = 0; i < 5; i++) { const u = 0.06 + i * 0.19, at = path.getPointAt(u), r = 0.072 - i * 0.009; f.within(along(at.toArray(), path.getTangentAt(u).toArray()), () => f.add(i % 2 ? 'brass' : 'iron', new CylinderGeometry(r * 0.92, r, 0.08, 8))); if (i) blade(f, at.toArray(), [s * 0.5, -0.8, 0], 0.075, 0.2 - i * 0.02); }
    f.within(along(path.getPointAt(0.94).toArray(), path.getTangentAt(1).toArray()), () => f.add('worn', new ConeGeometry(0.042, 0.3, 6), { at: [0, 0.12, 0] }));
  } });
  part(4, 'fist', 'body', (f) => {
    const elbow = [0.72, 1.44, -0.06], wrist = [0.8, 0.98, 0.1];
    drum(f, 0.27, 0.115, { at: elbow });
    f.within(along(elbow, [0.08, -0.46, 0.16]), () => {
      f.add('iron', turned([[0.11, 0.04], [0.165, 0.13], [0.17, 0.34], [0.12, 0.48]], 9));
      for (const y of [0.13, 0.34]) f.add('brass', new TorusGeometry(0.172, 0.017, 4, 14), { at: [0, y, 0], ...flat });
      for (const a of [0, 1.57, 3.14]) f.within(new Matrix4().makeRotationY(a), () => lightWindow(f, 0.09, 0.19, { at: [0, 0.15, 0.165] }));
      blade(f, [0.14, 0.1, 0], [0.7, -0.5, 0], 0.12, 0.3);
    });
    for (let i = 0; i < 4; i++) { const q = (i - 1.5) * 0.062; f.within(along([wrist[0] + 0.06, wrist[1], wrist[2] + q], [0.12, -1, 0.1]), () => { f.add('iron', block(0.05, 0.15, 0.052, 0.01), { at: [0, 0.09, 0], worn: true }); f.add('iron', block(0.046, 0.13, 0.048, 0.01), { at: [-0.03, 0.22, 0], turn: [0, 0, 0.35], worn: true }); }); }
    f.add('light', new SphereGeometry(0.07, 7, 5), { at: wrist });
  });
  part(4, 'gun', 'arm', (f) => f.within(along([-0.72, 0.98, 0.32], [0, 1.26, 0.45]), () => { // The gun gets a chapel of its own.
    for (let i = 0; i < 6; i++) f.within(new Matrix4().makeRotationY((i * Math.PI) / 3 + 0.52), () => {
      lightWindow(f, 0.12, 0.3, { at: [0, 0.14, 0.2] });
      lightWindow(f, 0.12, 0.3, { at: [0, 0.54, 0.205] });
      f.add('iron', new BoxGeometry(0.03, 0.96, 0.05), { at: [0.115, 0.46, 0.2] });
      blade(f, [0, 1.18, 0.17], [0, 1, 0.35], 0.12, 0.3);
    });
    for (const y of [0.06, 0.48, 0.92]) f.add('iron', new TorusGeometry(0.225, 0.024, 4, 18), { at: [0, y, 0], ...flat });
    f.add('light', new TorusGeometry(0.17, 0.016, 3, 18), { at: [0, 1.33, 0], ...flat });
    blade(f, [0, 0.02, 0], [0, -1, 0], 0.24, 0.32, { thick: 0.03 });
  }));
  part(4, 'cloth', 'hips', (f) => {
    f.add('brass', new BoxGeometry(0.42, 0.05, 0.03), { at: [mid, 1.18, 0.34] });
    banner(f, 0.36, 0.76, { at: [mid, 1.17, 0.37], turn: [-0.04, 0, 0], random, fold: 0.014, flare: 0.12, emblem: 0.32 });
  });
  return parts;
}

export const AUGMENTS = { nettle, quill, tallow, pockets, clarion, marrow };

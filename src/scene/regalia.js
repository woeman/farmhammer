// What the machine puts in place of the animal, a stage at a time: iron limbs, a fire in the chest, a chapel on the back.
// Everything is in the model's own units, standing as it does at rest, and is tied to a bone.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, LatheGeometry, Matrix4, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3 } from '../../vendor/three.js';
import { seeded } from '../battle/random.js';
import { Forge, along, archFrame, banner, block, cable, chain, drum, lancet, lightWindow, pipe, piston, share, slab, spire } from './forge.js';

/** What comes off to sit or lie down. */
const PACK = new Set(['chapel', 'pipes', 'arch', 'cloak', 'buttress', 'rays']);
const MIRROR = new Matrix4().makeScale(-1, 1, 1);
/** A turned shape: `line` is [how far out, how high] from the bottom up. */
const turned = (line, sides = 10) => new LatheGeometry(line.map(([r, y]) => new Vector2(r, y)), sides);
/** A plate bent back at its sides, like something beaten over a round thing. */
function bent(shape, deep, bend, bevel = 0.008) {
  const g = slab(shape, deep, bevel, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * bend);
  g.computeVertexNormals();
  return g;
}

/**
 * Boxer, about 1.9 tall with his feet at -0.95, facing +Z. His graft is on +X. Returns [{ stage, name, bone, pack, forge }], in the order they go on,
 * where `pack` is whatever he takes off his back to sit or lie down.
 * 1 is his first iron: the arm. 2 is a fire in his chest, and iron up to his throat and down his spine. 3 is the chapel. 4 takes half his face and
 * both his legs. 5 is everything.
 */
export const BOXER_FULL = 5;
export function boxerParts() {
  const parts = [], random = seeded(11);
  const part = (stage, name, bone, draw) => { const forge = new Forge(); draw(forge); parts.push({ stage, name, bone, forge, pack: PACK.has(name.split('-')[0]) }); };
  const both = (stage, name, bones, draw) => { part(stage, `${name}-right`, bones[0], draw); part(stage, `${name}-left`, bones[1], (f) => f.within(MIRROR, () => draw(f))); };
  const SHOULDER = [0.25, 0.37, -0.112], ELBOW = [0.41, 0.13, -0.131], WRIST = [0.625, -0.095, -0.012];
  const upper = along(SHOULDER, [0.16, -0.24, -0.019]), fore = along(ELBOW, [0.215, -0.225, 0.119]);

  /* ---------- 1: the arm ---------- */

  // What is left of his own shoulder, bound in cloth. Only seen until the socket goes over it.
  part(1, 'binding', 'chest', (f) => {
    f.add('cloth', new SphereGeometry(0.115, 9, 7), { at: [0.2, 0.33, -0.11], scale: [0.8, 1.05, 1], wind: 0, color: '#8d7f68' });
    for (const [i, a] of [0.3, 0.9, 1.4].entries()) f.add('cloth', new TorusGeometry(0.1, 0.016, 4, 12), { at: [0.215 + i * 0.012, 0.33, -0.11], turn: [a, Math.PI / 2 - 0.3, 0], wind: 0, color: i % 2 ? '#7a2a20' : '#b3a488' });
  });
  part(1, 'socket', 'chest', (f) => {
    f.within(along([0.2, 0.345, -0.112], [0.95, 0.2, 0]), () => {
      f.add('iron', turned([[0.155, -0.05], [0.16, 0], [0.125, 0.035], [0.12, 0.06], [0.075, 0.07], [0.07, 0.03]], 12));
      f.add('light', new TorusGeometry(0.122, 0.008, 4, 16), { at: [0, 0.045, 0], turn: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; f.add('worn', new CylinderGeometry(0.014, 0.014, 0.03, 6), { at: [Math.cos(a) * 0.143, 0.012, Math.sin(a) * 0.143] }); }
    });
    // Straps of iron over the chest and down the back, bolted to him.
    f.add('iron', block(0.17, 0.045, 0.02, 0.006), { at: [0.12, 0.375, 0.055], turn: [-0.5, 0.45, 0.28], worn: true });
    f.add('iron', block(0.17, 0.045, 0.02, 0.006), { at: [0.13, 0.27, 0.075], turn: [0, 0.4, -0.35], worn: true });
    f.add('iron', block(0.2, 0.05, 0.02, 0.006), { at: [0.13, 0.33, -0.305], turn: [0, 0, 0.1], worn: true });
  });
  part(1, 'upper-arm', 'graftArm', (f) => f.within(upper, () => {
    f.add('iron', new SphereGeometry(0.078, 10, 8));
    f.add('soot', new CylinderGeometry(0.042, 0.036, 0.26, 7), { at: [0, 0.14, 0] });
    for (const s of [-1, 1]) piston(f, [s * 0.072, 0.02, 0.012], [s * 0.058, 0.265, 0], 0.03, { metal: s > 0 ? 'brass' : 'iron' });
    piston(f, [0, 0.03, -0.068], [0, 0.25, -0.052], 0.024);
    cable(f, [[0.03, 0, 0.07], [0.085, 0.1, 0.075], [0.03, 0.2, 0.07], [0, 0.28, 0.05]], 0.014);
    cable(f, [[-0.02, 0, 0.075], [-0.07, 0.12, 0.07], [0, 0.22, 0.075], [0.03, 0.29, 0.05]], 0.011, { metal: 'brass' });
    f.add('light', new CylinderGeometry(0.044, 0.044, 0.02, 8), { at: [0, 0.2, 0] });
    // Two plates over the shoulder, the lower one ending in a ploughshare's point.
    f.add('iron', bent(share(0.17, 0.24), 0.018, 5), { at: [0.0, 0.185, 0.098], turn: [Math.PI, Math.PI, 0], worn: true });
    f.add('iron', bent(share(0.2, 0.3), 0.022, 4.6), { at: [0.1, 0.2, -0.01], turn: [Math.PI, Math.PI / 2, 0.12], worn: true });
    f.add('ember', new ShapeGeometry(share(0.016, 0.2), 3), { at: [0.124, 0.165, -0.01], turn: [Math.PI, Math.PI / 2, 0.12] });
  }));
  part(1, 'forearm', 'graftForearm', (f) => f.within(fore, () => {
    drum(f, 0.17, 0.066, { at: [0, 0, 0] });
    f.add('iron', turned([[0.05, 0.03], [0.084, 0.08], [0.09, 0.17], [0.074, 0.27], [0.06, 0.3], [0.066, 0.32], [0.045, 0.33]], 8));
    for (const y of [0.075, 0.285]) f.add('brass', new TorusGeometry(y < 0.1 ? 0.086 : 0.068, 0.009, 4, 12), { at: [0, y, 0], turn: [Math.PI / 2, 0, 0] });
    lightWindow(f, 0.062, 0.15, { at: [0.088, 0.1, 0.012], turn: [0, Math.PI / 2, 0], bars: 1 });
    lightWindow(f, 0.062, 0.15, { at: [0.012, 0.1, 0.09], bars: 1 });
    f.add('iron', bent(share(0.13, 0.33), 0.02, 6), { at: [0, 0.33, -0.088], turn: [Math.PI, 0, 0], worn: true }); // A blade along the bone, its point behind the elbow.
    for (const [i, y] of [0.09, 0.16, 0.23].entries()) spire(f, 0.12 - i * 0.02, 0.04, { at: [0.05, y, -0.095], turn: [-1.9, 0, -0.35], tip: null });
    piston(f, [-0.075, 0.05, 0.02], [-0.045, 0.31, 0.015], 0.021, { out: 0.3 });
    cable(f, [[0.03, -0.01, 0.07], [0.075, 0.06, 0.095], [0.06, 0.24, 0.07], [0.03, 0.33, 0.04]], 0.012);
    // The palm. The fingers are hung on a bone of their own.
    f.add('iron', block(0.105, 0.1, 0.05, 0.012), { at: [0, 0.365, 0], worn: true });
    f.add('light', new CylinderGeometry(0.02, 0.02, 0.006, 8), { at: [0, 0.365, 0.028], turn: [Math.PI / 2, 0, 0] });
    f.add('iron', block(0.03, 0.08, 0.036, 0.007), { at: [-0.072, 0.375, 0.02], turn: [0.35, 0, 0.55], worn: true });
  }));
  part(1, 'fingers', 'graftFingers', (f) => f.within(along(WRIST, [0.215, -0.225, 0.119]), () => {
    f.add('brass', new CylinderGeometry(0.02, 0.02, 0.12, 7), { at: [0, 0.085, 0], turn: [0, 0, Math.PI / 2] });
    for (const [i, x] of [-0.045, -0.015, 0.015, 0.045].entries()) {
      const long = 0.062 - Math.abs(i - 1.4) * 0.007;
      f.add('iron', block(0.026, long, 0.03, 0.006), { at: [x, 0.09 + long / 2, 0], worn: true });
      f.add('iron', block(0.023, long * 0.9, 0.026, 0.006), { at: [x, 0.09 + long * 1.35, 0.016], turn: [0.55, 0, 0], worn: true });
      f.add('worn', new CylinderGeometry(0, 0.012, 0.04, 4), { at: [x, 0.09 + long * 1.85, 0.043], turn: [0.85, 0, 0] });
    }
  }));

  /* ---------- 2: the heart ---------- */

  part(2, 'heart', 'chest', (f) => {
    const z = 0.15;
    f.add('soot', new CylinderGeometry(0.115, 0.13, 0.07, 14), { at: [0, 0.18, z - 0.03], turn: [Math.PI / 2, 0, 0] });
    f.add('light', new CylinderGeometry(0.066, 0.066, 0.01, 14), { at: [0, 0.18, z + 0.008], turn: [Math.PI / 2, 0, 0] });
    f.add('worn', new TorusGeometry(0.094, 0.016, 6, 18), { at: [0, 0.18, z + 0.014] });
    f.add('brass', new TorusGeometry(0.07, 0.008, 4, 16), { at: [0, 0.18, z + 0.02] });
    for (let i = 0; i < 8; i++) f.add('iron', new BoxGeometry(0.012, 0.075, 0.014), { at: [Math.sin((i * Math.PI) / 4) * 0.038, 0.18 + Math.cos((i * Math.PI) / 4) * 0.038, z + 0.02], turn: [0, 0, (-i * Math.PI) / 4] });
    // Iron ribs curling round from the spine to hold it.
    for (const s of [-1, 1]) for (const [i, y] of [0.3, 0.21, 0.12, 0.035].entries()) {
      f.add('iron', new TubeGeometry(new CatmullRomCurve3([[s * 0.2, y + 0.05, -0.18], [s * 0.225, y + 0.03, -0.04], [s * 0.175, y + 0.005, 0.085], [s * (0.1 - (i % 3 ? 0 : 0.03)), y - 0.012, z + 0.012]].map((p) => new Vector3(...p))), 8, 0.017 - i * 0.0015, 5));
      f.add('worn', new SphereGeometry(0.02, 6, 5), { at: [s * (0.1 - (i % 3 ? 0 : 0.03)), y - 0.012, z + 0.014] });
    }
    f.add('iron', bent(share(0.16, 0.2), 0.02, 3), { at: [0, -0.1, 0.118], worn: true });
    f.add('light', new ShapeGeometry(share(0.014, 0.13), 3), { at: [0, -0.07, 0.136] });
  });
  part(2, 'throat', 'chest', (f) => {
    // A gorget of overlapping plates, high at the back.
    for (const [i, a] of [-0.95, -0.48, 0, 0.48, 0.95].entries()) f.add('iron', bent(share(0.15, i === 2 ? 0.22 : 0.18), 0.018, 5), { at: [Math.sin(a) * 0.2, 0.3 + Math.abs(a) * 0.05, -0.05 + Math.cos(a) * 0.19], turn: [-0.35, a, 0], worn: true });
    f.add('brass', new TorusGeometry(0.19, 0.014, 5, 22), { at: [0, 0.475, -0.075], turn: [Math.PI / 2 - 0.28, 0, 0] });
    for (const s of [-1, 1]) {
      cable(f, [[s * 0.1, 0.3, 0.1], [s * 0.15, 0.4, 0.13], [s * 0.13, 0.5, 0.06], [s * 0.1, 0.56, 0]], 0.019);
      cable(f, [[s * 0.17, 0.3, -0.2], [s * 0.19, 0.46, -0.24], [s * 0.12, 0.6, -0.22], [s * 0.06, 0.68, -0.17]], 0.022);
    }
  });
  part(2, 'spine', 'chest', (f) => {
    for (let i = 0; i < 9; i++) {
      const y = 0.44 - i * 0.075, z = i < 2 ? -0.3 : -0.31 + Math.min(4, i - 2) * 0.008, w = 0.1 - i * 0.004;
      f.add('iron', block(w, 0.05, 0.06, 0.01), { at: [0, y, z], worn: true });
      f.add('brass', new CylinderGeometry(0.014, 0.014, w + 0.05, 6), { at: [0, y, z], turn: [0, 0, Math.PI / 2] });
      if (i % 3) f.add('light', new BoxGeometry(0.03, 0.012, 0.064), { at: [0, y - 0.0375, z] });
      spire(f, 0.11 - i * 0.004, 0.036, { at: [0, y + 0.005, z - 0.026], turn: [-1.95, 0, 0], tip: null });
    }
    for (const s of [-1, 1]) cable(f, [[s * 0.05, 0.42, -0.3], [s * 0.08, 0.2, -0.3], [s * 0.07, 0, -0.285], [s * 0.05, -0.18, -0.29]], 0.017, { steps: 18 });
  });
  part(2, 'left-shoulder', 'arm', (f) => f.within(MIRROR, () => f.within(upper, () => {
    f.add('iron', bent(share(0.26, 0.34), 0.024, 3.4), { at: [0.085, 0.2, 0.0], turn: [Math.PI, Math.PI / 2, 0.16], worn: true });
    f.add('iron', bent(share(0.2, 0.26), 0.02, 4), { at: [0.108, 0.1, 0.0], turn: [Math.PI, Math.PI / 2, 0.3], worn: true });
    f.add('brass', new TorusGeometry(0.098, 0.011, 4, 14), { at: [0, 0.16, 0], turn: [Math.PI / 2, 0, 0] });
    for (const [y, l] of [[-0.02, 0.17], [0.06, 0.13]]) spire(f, l, 0.045, { at: [0.12, y, 0], turn: [0, 0, -2.0], tip: 'brass' });
  })));

  /* ---------- 3: the chapel ---------- */

  const wide = 0.4, deep = 0.24, low = -0.06, high = 0.46, z = -0.47;
  part(3, 'chapel', 'chest', (f) => {
    f.add('iron', block(wide, high, deep), { at: [0, low + high / 2, z], worn: true });
    f.add('brass', new BoxGeometry(wide + 0.03, 0.022, deep + 0.03), { at: [0, low + high, z] });
    f.add('iron', block(wide + 0.07, 0.06, deep + 0.07), { at: [0, low, z], worn: true });
    f.add('iron', slab(lancet(wide + 0.03, 0.36), deep + 0.02, 0.012), { at: [0, low + high, z], worn: true });
    f.add('worn', archFrame(wide + 0.07, 0.42, 0.03, 0.03), { at: [0, low + high - 0.01, z - deep / 2 - 0.02] });
    f.add('light', new CylinderGeometry(0.07, 0.07, 0.02, 14).rotateX(Math.PI / 2), { at: [0, low + high + 0.13, z - deep / 2 - 0.018] });
    for (let i = 0; i < 6; i++) f.add('iron', new BoxGeometry(0.15, 0.009, 0.02), { at: [0, low + high + 0.13, z - deep / 2 - 0.026], turn: [0, 0, (i * Math.PI) / 6] });
    f.add('brass', new TorusGeometry(0.073, 0.01, 5, 18), { at: [0, low + high + 0.13, z - deep / 2 - 0.026] });
    for (const x of [-0.115, 0, 0.115]) lightWindow(f, 0.095, x ? 0.29 : 0.36, { at: [x, low + 0.05, z - deep / 2 - 0.012], turn: [0, Math.PI, 0], bars: 1 });
    for (const s of [-1, 1]) lightWindow(f, 0.12, 0.3, { at: [s * (wide / 2 + 0.012), low + 0.06, z], turn: [0, (s * Math.PI) / 2, 0], bars: 1 });
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      f.add('iron', block(0.055, high + 0.08, 0.055, 0.008), { worn: true, at: [s * (wide / 2 + 0.01), low + high / 2, z + e * (deep / 2 + 0.005)] });
      if (e < 0) spire(f, 0.26, 0.07, { at: [s * (wide / 2 + 0.01), low + high + 0.03, z - deep / 2 - 0.005] });
    }
    for (const s of [-1, 1]) cable(f, [[s * 0.2, 0.1, z + 0.06], [s * 0.33, 0.02, -0.33], [s * 0.27, 0.08, -0.12], [s * 0.2, 0.12, 0.02]], 0.02, { steps: 14 });
  });
  // Organ pipes for chimneys, tallest in the middle.
  both(3, 'pipes', ['chest', 'chest'], (f) => {
    [[0.28, 0.92], [0.355, 0.74], [0.425, 0.56], [0.49, 0.38]].forEach(([x, tall], i) => pipe(f, tall, 0.08 - i * 0.006, { at: [x, 0.3 - i * 0.05, z + 0.05], turn: [-0.08, 0, -(0.06 + i * 0.08)] }));
    f.add('iron', block(0.32, 0.05, 0.09, 0.01), { at: [0.35, 0.33, z + 0.05], turn: [0, 0, -0.22], worn: true });
    f.add('iron', block(0.25, 0.04, 0.1, 0.01), { at: [0.33, 0.55, z + 0.04], turn: [0, 0, -0.35], worn: true });
  });
  part(3, 'arch', 'chest', (f) => {
    const rib = (r, out) => new TubeGeometry(new CatmullRomCurve3([[0.2, 0.36, -0.1], [0.29 + out, 0.62, -0.24], [0.28 + out, 0.96, -0.29], [0.16 + out * 0.8, 1.26, -0.3], [0, 1.5 + out * 1.8, -0.3]].map((p) => new Vector3(...p))), 12, r, r > 0.01 ? 5 : 3);
    for (const s of [1, -1]) {
      f.add('iron', rib(0.032, 0).scale(s, 1, 1));
      f.add('light', rib(0.006, -0.036).scale(s, 1, 1));
      for (const [x, y, a, long] of [[0.305, 0.7, -1.15, 0.15], [0.3, 0.86, -0.95, 0.2], [0.265, 1.03, -0.75, 0.25], [0.2, 1.2, -0.55, 0.28], [0.1, 1.36, -0.3, 0.3]]) f.add('iron', slab(share(0.075, long), 0.016, 0.006), { at: [s * (x + Math.sin(-a) * long), y + Math.cos(a) * long, -0.3], turn: [0, 0, s * (a + Math.PI)], worn: true });
    }
    spire(f, 0.42, 0.085, { at: [0, 1.47, -0.3] });
    f.add('brass', slab(share(0.15, 0.28), 0.025, 0.008), { at: [0, 1.06, -0.3], worn: true });
    chain(f, [0, 1.46, -0.3], [0, 1.33, -0.3], { sag: 0, link: 0.022 });
  });
  part(3, 'cloak', 'chest', (f) => banner(f, 0.52, 0.94, { at: [0, 0.0, -0.36], turn: [0.1, Math.PI, 0], random, fold: 0.03, flare: 0.42, emblem: 0.32, torn: 0.26 }));
  part(3, 'tabard', 'hips', (f) => {
    f.add('brass', new BoxGeometry(0.3, 0.035, 0.02), { at: [0, -0.115, 0.118] });
    banner(f, 0.25, 0.56, { at: [0, -0.12, 0.122], turn: [-0.05, 0, 0], random, fold: 0.012, flare: 0.12, emblem: 0.24 });
    f.pair('iron', slab(share(0.19, 0.34), 0.02, 0.008), { at: [0.25, -0.47, -0.08], turn: [0, 1.35, 0], worn: true });
    f.pair('iron', slab(share(0.14, 0.26), 0.02, 0.008), { at: [0.2, -0.4, 0.075], turn: [0, 0.6, 0], worn: true });
  });

  /* ---------- 4: half his face, and his legs ---------- */

  part(4, 'face', 'head', (f) => {
    // The brow plate, ending in a ploughshare's point, with light down the middle.
    const plate = bent(share(0.2, 0.36), 0.016, 3.4, 0.007);
    f.add('iron', plate, { at: [0, 0.585, 0.312], turn: [-0.52, 0, 0], worn: true });
    f.add('light', new ShapeGeometry(share(0.018, 0.26), 3), { at: [0, 0.62, 0.314], turn: [-0.52, 0, 0] });
    for (const [y, zz, long] of [[0.87, 0.15, 0.2], [0.82, 0.18, 0.14], [0.77, 0.205, 0.09]]) spire(f, long, 0.04, { at: [0, y, zz], turn: [0.3, 0, 0], tip: null });
    // His right side is iron from the ear to the teeth, with a lens where the eye was.
    f.add('iron', bent(share(0.17, 0.27), 0.02, 4), { at: [0.105, 0.47, 0.2], turn: [-0.5, 1.25, 0.1], worn: true });
    f.within(along([0.095, 0.735, 0.135], [0.86, 0.12, 0.5]), () => {
      f.add('iron', new CylinderGeometry(0.052, 0.062, 0.05, 12));
      f.add('brass', new TorusGeometry(0.044, 0.009, 5, 14), { at: [0, 0.027, 0], turn: [Math.PI / 2, 0, 0] });
      f.add('soot', new CylinderGeometry(0.036, 0.036, 0.04, 12), { at: [0, 0.03, 0] });
      f.add('light', new SphereGeometry(0.026, 10, 7), { at: [0, 0.045, 0] });
      for (let i = 0; i < 3; i++) f.add('worn', new BoxGeometry(0.01, 0.03, 0.06), { at: [Math.cos(i * 2.1) * 0.055, 0.02, Math.sin(i * 2.1) * 0.055], turn: [0, -i * 2.1, 0] });
    });
    // A jaw on two rams.
    for (const s of [-1, 1]) {
      piston(f, [s * 0.1, 0.62, 0.02], [s * 0.075, 0.515, 0.19], 0.018, { out: 0.35 });
      f.add('iron', block(0.022, 0.05, 0.17, 0.006), { at: [s * 0.072, 0.49, 0.2], turn: [0.12, s * -0.1, 0], worn: true });
      cable(f, [[s * 0.075, 0.8, -0.05], [s * 0.125, 0.72, -0.12], [s * 0.12, 0.6, -0.12], [s * 0.09, 0.5, -0.08]], 0.015);
    }
    f.add('iron', block(0.15, 0.035, 0.04, 0.008), { at: [0, 0.475, 0.265], worn: true });
    // Iron down his crest, instead of a mane.
    for (let i = 0; i < 5; i++) f.add('iron', slab(share(0.09 - i * 0.008, 0.2 - i * 0.012), 0.014, 0.005), { at: [0, 0.93 - i * 0.075, -0.16 - i * 0.032 - 0.13], turn: [0, Math.PI / 2, 0.95 + i * 0.12], worn: true });
  });
  both(4, 'leg', ['hips', 'hips'], (f) => {
    const x = 0.145, zc = -0.115;
    // A thigh plate, a knee, twin rams for a shin, and an iron hoof with fire in the cleft.
    f.add('iron', bent(share(0.22, 0.32), 0.024, 3), { at: [x + 0.01, -0.62, 0.035], turn: [0.06, 0.1, 0], worn: true });
    f.add('iron', turned([[0.075, -0.63], [0.115, -0.58], [0.12, -0.5], [0.105, -0.44], [0.09, -0.42]], 9), { at: [x, 0, zc] });
    drum(f, 0.2, 0.06, { at: [x, -0.635, zc] });
    f.add('iron', slab(share(0.11, 0.17), 0.03, 0.01), { at: [x, -0.71, zc + 0.082], worn: true });
    f.add('light', new ShapeGeometry(share(0.014, 0.1), 3), { at: [x, -0.68, zc + 0.108] });
    f.add('soot', new CylinderGeometry(0.036, 0.042, 0.2, 7), { at: [x, -0.74, zc] });
    for (const s of [-1, 1]) piston(f, [x + s * 0.062, -0.86, zc + 0.01], [x + s * 0.066, -0.645, zc], 0.024, { out: 0.35, metal: s > 0 ? 'iron' : 'brass' });
    piston(f, [x, -0.85, zc - 0.075], [x, -0.62, zc - 0.07], 0.028, { out: 0.4 });
    f.add('iron', turned([[0.128, -0.95], [0.135, -0.93], [0.105, -0.85], [0.07, -0.815], [0.05, -0.8]], 10), { at: [x, 0, zc + 0.03], scale: [1, 1, 1.0] });
    f.add('worn', new TorusGeometry(0.126, 0.013, 4, 16), { at: [x, -0.935, zc + 0.03], turn: [Math.PI / 2, 0, 0] });
    f.add('light', new BoxGeometry(0.014, 0.075, 0.02), { at: [x, -0.893, zc + 0.142], turn: [-0.35, 0, 0] });
    for (const a of [-0.9, 0.9]) spire(f, 0.1, 0.04, { at: [x + Math.sin(a) * 0.11, -0.88, zc + 0.03 + Math.cos(a) * 0.1], turn: [0.9, a, 0], tip: null });
  });

  /* ---------- 5: everything ---------- */

  // Two more arms, folded up out of the chapel like flying buttresses, each ending in three ploughshares.
  both(5, 'buttress', ['chest', 'chest'], (f) => {
    const a = [0.23, 0.42, -0.47], b = [0.66, 0.92, -0.5];
    drum(f, 0.16, 0.085, { at: a, turn: [Math.PI / 2, 0, 0] });
    const first = [0.43, 0.5, -0.03], second = [0.24, -0.42, 0.4];
    f.within(along(a, first, [0, 0, 1]), () => {
      for (const s of [-1, 1]) f.add('iron', block(0.03, 0.58, 0.075, 0.008), { at: [s * 0.055, 0.33, 0], worn: true });
      for (const y of [0.16, 0.3, 0.44]) f.add('iron', archFrame(0.1, 0.13, 0.02, 0.05, 0.004, 3), { at: [0, y, 0] });
      piston(f, [0, 0.05, -0.07], [0, 0.55, -0.07], 0.036);
      for (const [y, l] of [[0.18, 0.16], [0.33, 0.2], [0.48, 0.24]]) spire(f, l, 0.05, { at: [0.075, y, 0], turn: [0, 0, -0.9], tip: 'brass' });
    });
    drum(f, 0.15, 0.075, { at: b, turn: [Math.PI / 2, 0, 0] });
    f.within(along(b, second, [1, 0, 0]), () => {
      f.add('iron', turned([[0.04, 0.05], [0.07, 0.1], [0.075, 0.28], [0.05, 0.42], [0.06, 0.46]], 8));
      f.add('brass', new TorusGeometry(0.072, 0.009, 4, 12), { at: [0, 0.12, 0], turn: [Math.PI / 2, 0, 0] });
      lightWindow(f, 0.06, 0.16, { at: [0, 0.14, 0.078], bars: 1 });
      piston(f, [0.07, 0.06, 0.02], [0.05, 0.44, 0.02], 0.024);
      for (let i = 0; i < 3; i++) {
        const c = Math.cos(i * 2.094 + 0.5), n = Math.sin(i * 2.094 + 0.5);
        f.within(along([c * 0.045, 0.44, n * 0.045], [c * 0.42, 1, n * 0.42], [c, 0, n]), () => {
          f.add('iron', slab(share(0.12, 0.17), 0.026, 0.009), { at: [0, 0.17, 0], turn: [Math.PI, 0, 0], worn: true });
          f.within(along([0, 0.14, 0], [0, 1, -0.75]), () => f.add('iron', slab(share(0.1, 0.27), 0.02, 0.008), { at: [0, 0.27, 0], turn: [Math.PI, 0, 0], worn: true }));
          f.add('brass', new CylinderGeometry(0.02, 0.02, 0.1, 7), { at: [0, 0.13, 0], turn: [0, 0, Math.PI / 2] });
        });
      }
      f.add('light', new SphereGeometry(0.042, 8, 6), { at: [0, 0.48, 0] });
    });
    cable(f, [[0.2, 0.3, -0.5], [0.45, 0.45, -0.62], [0.68, 0.75, -0.62], [0.72, 0.9, -0.5]], 0.024, { steps: 16 });
  });
  // Blades standing out behind the arch, like light round a head.
  part(5, 'rays', 'chest', (f) => {
    for (const [i, a] of [-1.25, -0.95, -0.65, -0.35, 0.35, 0.65, 0.95, 1.25].entries()) {
      const long = 0.5 - Math.abs(Math.abs(a) - 0.65) * 0.22;
      f.within(along([Math.sin(a) * 0.36, 0.86 + Math.cos(a) * 0.44, -0.36], [Math.sin(a), Math.cos(a), 0]), () => {
        f.add('iron', slab(share(0.1, long), 0.018, 0.007), { at: [0, long, 0], turn: [Math.PI, 0, 0], worn: true });
        f.add(i % 2 ? 'light' : 'ember', new BoxGeometry(0.008, long * 0.5, 0.03), { at: [0, long * 0.34, 0] });
      });
    }
    f.add('brass', new TorusGeometry(0.4, 0.012, 4, 26, Math.PI * 1.1).rotateZ(-Math.PI * 0.05), { at: [0, 0.9, -0.36] });
    f.add('light', new TorusGeometry(0.42, 0.006, 3, 26, Math.PI * 1.1).rotateZ(-Math.PI * 0.05), { at: [0, 0.9, -0.36] });
  });
  // His own arm goes into iron as well.
  part(5, 'left-forearm', 'forearm', (f) => f.within(MIRROR, () => f.within(fore, () => {
    f.add('iron', turned([[0.07, 0.02], [0.092, 0.06], [0.088, 0.18], [0.07, 0.29], [0.075, 0.32]], 8));
    for (const y of [0.055, 0.3]) f.add('brass', new TorusGeometry(y < 0.1 ? 0.092 : 0.074, 0.01, 4, 12), { at: [0, y, 0], turn: [Math.PI / 2, 0, 0] });
    lightWindow(f, 0.062, 0.17, { at: [0.092, 0.09, 0], turn: [0, Math.PI / 2, 0], bars: 1 });
    f.add('iron', bent(share(0.15, 0.42), 0.02, 5), { at: [0, 0.36, -0.092], turn: [Math.PI, 0, 0], worn: true });
    piston(f, [-0.07, 0.03, 0.045], [-0.05, 0.31, 0.04], 0.02);
  })));
  return parts;
}

/** What Boxer strikes with. The first is a fencing maul off the farm: two rounds of elm and an iron band. */
export function boxerMaul(kit) {
  const f = new Forge();
  f.add('wood', new CylinderGeometry(0.05, 0.06, 2.95, 7), { at: [0, 1.47, 0] });
  f.add('wood', new CylinderGeometry(0.25, 0.27, 0.86, 10), { at: [0, 2.95, 0], turn: [0, 0, Math.PI / 2], color: '#7d5a36' });
  f.pair('wood', new CylinderGeometry(0.235, 0.235, 0.02, 10), { at: [0.43, 2.95, 0], turn: [0, 0, Math.PI / 2], color: '#a98a5c' });
  f.pair('leather', new CylinderGeometry(0.276, 0.28, 0.07, 10), { at: [0.27, 2.95, 0], turn: [0, 0, Math.PI / 2] });
  for (const y of [1.2, 1.28, 1.36]) f.add('leather', new CylinderGeometry(0.07, 0.07, 0.07, 7), { at: [0, y, 0] });
  const maul = new Group();
  maul.add(f.build(kit));
  return maul;
}

/** Boxer's hammer: a small iron church on a pole. It stands on y = 0 and is 3.6 tall, and strikes with either end. */
export function boxerHammer(kit) {
  const forge = new Forge(), random = seeded(4), mid = 3.02, long = 0.94, tall = 0.52, deep = 0.46;
  forge.add('wood', new CylinderGeometry(0.052, 0.066, 2.9, 8), { at: [0, 1.45, 0] });
  for (const y of [0.1, 0.95, 1.75, 2.5]) forge.add('iron', new CylinderGeometry(0.082, 0.082, 0.1, 8), { at: [0, y, 0] });
  forge.add('iron', slab(share(0.2, 0.34), 0.05, 0.012), { at: [0, -0.02, 0], worn: true });
  // The head: a nave with a steep roof, lit through three windows on each side, and buttresses between them.
  forge.add('iron', block(long - 0.2, tall, deep, 0.03), { at: [0, mid, 0], worn: true });
  for (const y of [-1, 1]) forge.add('brass', new BoxGeometry(long - 0.22, 0.03, deep + 0.05), { at: [0, mid + y * (tall / 2 - 0.02), 0] });
  for (const s of [-1, 1]) {
    // A striking face: heavy plates, each smaller than the last, worn bright.
    [[0.08, 0.14], [0.05, 0.05], [0.05, -0.05]].reduce((x, [thick, more], i) => {
      forge.add('iron', block(deep + more, tall + more, thick, 0.022).rotateY(Math.PI / 2), { at: [s * (x + thick / 2), mid, 0] });
      forge.add(i ? 'worn' : 'iron', block(deep + more - 0.05, tall + more - 0.05, thick + 0.012, 0.03).rotateY(Math.PI / 2), { at: [s * (x + thick / 2 + 0.006), mid, 0] });
      return x + thick;
    }, long / 2 - 0.12);
    forge.add('ember', new BoxGeometry(0.02, tall + 0.1, deep + 0.1), { at: [s * (long / 2 - 0.13), mid, 0] });
    for (const x of [-0.18, 0, 0.18]) lightWindow(forge, 0.13, x ? 0.32 : 0.4, { at: [x, mid - 0.2, s * (deep / 2 + 0.014)], turn: [0, s > 0 ? 0 : Math.PI, 0], bars: 1 });
    for (const x of [-0.09, 0.09, -0.27, 0.27]) { forge.add('iron', block(0.035, tall + 0.04, 0.07, 0.008), { at: [x, mid, s * (deep / 2 + 0.03)], worn: true }); spire(forge, 0.13, 0.05, { at: [x, mid + tall / 2 + 0.01, s * (deep / 2 + 0.03)], tip: null }); }
    for (const f of [-1, 1]) spire(forge, 0.3, 0.09, { at: [s * (long / 2 - 0.08), mid + tall / 2 + 0.05, f * (deep / 2 + 0.01)] });
  }
  const roof = lancet(deep, 0.36);
  forge.add('iron', slab(roof, long - 0.26, 0, 4).rotateY(Math.PI / 2), { at: [0, mid + tall / 2 - 0.01, 0] });
  for (const x of [-0.3, -0.1, 0.1, 0.3]) forge.add('worn', slab(lancet(deep + 0.05, 0.4), 0.03, 0, 4).rotateY(Math.PI / 2), { at: [x, mid + tall / 2 - 0.015, 0] });
  spire(forge, 0.5, 0.12, { at: [0, mid + tall / 2 + 0.3, 0] });
  chain(forge, [0.07, 2.66, 0], [0.07, 2.0, 0.02], { sag: 0, link: 0.055 });
  banner(forge, 0.26, 0.7, { at: [0, 2.62, 0.09], random, fold: 0.02, flare: 0.2, torn: 0.4 });
  const hammer = new Group();
  hammer.add(forge.build(kit));
  return hammer;
}

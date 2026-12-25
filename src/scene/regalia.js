// What the heroes wear and carry in the gothic look, made of forged parts and hung on their bones.
import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, ShapeGeometry, TubeGeometry, Vector3 } from '../../vendor/three.js';
import { seeded } from '../battle/random.js';
import { Forge, banner, block, chain, lancet, lightWindow, pipe, share, slab, spire } from './forge.js';

/**
 * Boxer's harness, in his model's own units: about 1.9 tall, his feet at -0.95, facing +Z. An iron chapel with a fire in it rides on his back, and the
 * hames of his collar rise into a pointed arch behind his head. Returns a mesh for each bone that carries something.
 */
export function boxerHarness(kit) {
  const random = seeded(11), back = new Forge(), head = new Forge(), hips = new Forge(), arm = new Forge();

  // The arch behind his head: two iron ribs from the collar to a point, thorns up the outside, a line of light inside.
  const rib = (r, out) => new TubeGeometry(new CatmullRomCurve3([[0.2, 0.36, -0.1], [0.27 + out, 0.6, -0.22], [0.255 + out, 0.92, -0.27], [0.15 + out * 0.8, 1.2, -0.28], [0, 1.42 + out * 1.8, -0.28]].map((p) => new Vector3(...p))), 12, r, r > 0.01 ? 5 : 3);
  for (const s of [1, -1]) {
    back.add('iron', rib(0.03, 0).scale(s, 1, 1));
    back.add('ember', rib(0.006, -0.034).scale(s, 1, 1));
    for (const [x, y, a, long] of [[0.285, 0.7, -1.1, 0.13], [0.27, 0.87, -0.9, 0.17], [0.225, 1.04, -0.7, 0.2], [0.15, 1.2, -0.5, 0.22]]) spire(back, long, 0.05, { at: [s * x, y, -0.27], turn: [0, 0, s * a], tip: null });
  }
  for (const [x, y] of [[0.236, 0.78], [0.215, 0.96], [0.15, 1.13]]) back.pair('light', new CylinderGeometry(0.014, 0.022, 0.05, 6), { at: [x, y, -0.25] });
  spire(back, 0.34, 0.075, { at: [0, 1.39, -0.28] });
  back.add('brass', slab(share(0.13, 0.24), 0.025, 0.008), { at: [0, 1.04, -0.28], worn: true });
  chain(back, [0, 1.4, -0.28], [0, 1.27, -0.28], { sag: 0, link: 0.022 });

  // The chapel: a furnace with lit windows, buttresses at its corners and a steep roof.
  const wide = 0.36, deep = 0.24, low = -0.06, high = 0.42, z = -0.42;
  back.add('iron', block(wide, high, deep), { at: [0, low + high / 2, z], worn: true });
  back.add('brass', new BoxGeometry(wide + 0.03, 0.022, deep + 0.03), { at: [0, low + high, z] });
  back.add('iron', block(wide + 0.07, 0.06, deep + 0.07), { at: [0, low, z], worn: true });
  const gable = lancet(wide + 0.03, 0.3);
  back.add('iron', slab(gable, deep + 0.02, 0.012), { at: [0, low + high, z], worn: true });
  back.add('light', new CylinderGeometry(0.045, 0.045, 0.02, 12).rotateX(Math.PI / 2), { at: [0, low + high + 0.11, z - deep / 2 - 0.018] });
  for (let i = 0; i < 6; i++) back.add('iron', new BoxGeometry(0.1, 0.009, 0.02), { at: [0, low + high + 0.11, z - deep / 2 - 0.026], turn: [0, 0, (i * Math.PI) / 6] });
  for (const x of [-0.1, 0, 0.1]) lightWindow(back, 0.085, x ? 0.26 : 0.32, { at: [x, low + 0.05, z - deep / 2 - 0.012], turn: [0, Math.PI, 0], bars: 1 });
  for (const s of [-1, 1]) lightWindow(back, 0.12, 0.28, { at: [s * (wide / 2 + 0.012), low + 0.06, z], turn: [0, (s * Math.PI) / 2, 0], bars: 1 });
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    back.add('iron', block(0.055, high + 0.08, 0.055, 0.008), { worn: true, at: [s * (wide / 2 + 0.01), low + high / 2, z + f * (deep / 2 + 0.005)] });
    if (f < 0) spire(back, 0.2, 0.06, { at: [s * (wide / 2 + 0.01), low + high + 0.03, z - deep / 2 - 0.005] });
  }
  // Organ pipes for chimneys, tallest in the middle.
  for (const s of [-1, 1]) [[0.255, 0.78], [0.33, 0.58], [0.4, 0.4]].forEach(([x, tall], i) => pipe(back, tall, 0.072 - i * 0.006, { at: [s * x, 0.3 - i * 0.05, z + 0.05], turn: [-0.06, 0, -s * (0.05 + i * 0.07)] }));
  for (const s of [-1, 1]) back.add('iron', new BoxGeometry(0.24, 0.04, 0.08), { at: [s * 0.29, 0.32, z + 0.05], turn: [0, 0, -s * 0.12] });

  // Chains over his chest, and a small lantern hung from each side of the collar.
  for (const s of [-1, 1]) {
    chain(back, [s * 0.2, 0.36, 0.08], [s * 0.21, 0.02, 0.09], { sag: -0.04, link: 0.03 });
    chain(back, [s * 0.3, 0.42, -0.2], [s * 0.17, 0.34, 0.1], { sag: 0.06, link: 0.03 });
  }
  // A torn cloak under the chapel.
  banner(back, 0.5, 0.92, { at: [0, 0.02, -0.33], turn: [0.1, Math.PI, 0], random, fold: 0.03, flare: 0.42, emblem: 0.32, torn: 0.26 });

  // The brow plate, ending in a ploughshare's point, with light down the middle.
  const plate = slab(share(0.2, 0.34), 0.016, 0.007, 8), p = plate.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - Math.abs(p.getX(i)) ** 1.6 * 2.2); // Folded down the middle like the bone under it.
  plate.computeVertexNormals();
  head.add('iron', plate, { at: [0, 0.6, 0.302], turn: [-0.52, 0, 0], worn: true });
  head.add('light', new ShapeGeometry(share(0.018, 0.25), 3), { at: [0, 0.635, 0.303], turn: [-0.52, 0, 0] });
  for (const [y, zz, long] of [[0.845, 0.165, 0.13], [0.79, 0.198, 0.09]]) spire(head, long, 0.036, { at: [0, y, zz], turn: [0.35, 0, 0], tip: null });

  // Ox-blood cloth from his belt, with the Furrow Arch on it.
  hips.add('brass', new BoxGeometry(0.3, 0.035, 0.02), { at: [0, -0.115, 0.108] });
  banner(hips, 0.27, 0.56, { at: [0, -0.12, 0.112], turn: [-0.05, 0, 0], random, fold: 0.012, flare: 0.12, emblem: 0.25 });
  hips.pair('iron', slab(share(0.17, 0.3), 0.02, 0.008), { at: [0.235, -0.45, -0.05], turn: [0, 1.35, 0], worn: true });

  // Fins on the graft arm, like a row of small spires.
  for (const [i, t] of [0.12, 0.34, 0.56].entries()) spire(arm, 0.13 - i * 0.02, 0.045, { at: [0.41 + 0.2 * t + 0.045, 0.13 - 0.22 * t + 0.05, -0.15 + 0.11 * t], turn: [0, 0, -0.75], tip: 'brass' });

  return { chest: back.build(kit, [0, 0.1, 0]), head: head.build(kit, [0, 0.48, 0]), hips: hips.build(kit, [0, -0.1, 0]), graftForearm: arm.build(kit, [0.41, 0.13, -0.1307]) };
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

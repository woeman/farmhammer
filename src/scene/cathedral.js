// What the Thunderplough carries: a cathedral on its back, a wheel of light at each end, teeth on the plough and iron on its legs.
// Shapes are as it stands in a battle, 4.5 tall at the top of its bell tower, facing +Z with its feet on y = 0.
import { BoxGeometry, CylinderGeometry, Matrix4, ShapeGeometry, TorusGeometry } from '../../vendor/three.js';
import { seeded } from '../battle/random.js';
import { pared } from './body.js';
import { Forge, along, archFrame, banner, bent, block, cable, chain, furrowArch, lancet, lightWindow, share, slab, spire } from './forge.js';

const MIRROR = new Matrix4().makeScale(-1, 1, 1);
const FLAT = [Math.PI / 2, 0, 0];

/** A wheel of light, facing +Z: ploughshares for spokes, a brass eye, and points all round it. `rays` go from one angle to another, over the top. */
function wheel(f, at, size, { spokes = 12, rays = 13, from = -0.25, to = Math.PI + 0.25 } = {}) {
  f.within(new Matrix4().makeTranslation(...at), () => {
    f.add('iron', new TorusGeometry(size, size * 0.12, 6, 28), {});
    f.add('brass', new TorusGeometry(size * 0.9, size * 0.035, 4, 28), { at: [0, 0, size * 0.1] });
    f.add('light', new CylinderGeometry(size * 0.9, size * 0.9, 0.02, 24), { turn: FLAT });
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      for (const side of [-1, 1]) f.add('iron', slab(share(size * 0.26, size * 0.74), 0.03, 0.008, 2), { at: [Math.cos(a) * size * 0.93, Math.sin(a) * size * 0.93, side * 0.05], turn: [0, 0, a + Math.PI / 2], worn: true });
    }
    for (const side of [-1, 1]) {
      f.add('brass', new TorusGeometry(size * 0.25, size * 0.05, 5, 14), { at: [0, 0, side * 0.08] });
      f.add('iron', new CylinderGeometry(size * 0.12, size * 0.16, 0.1, 8), { at: [0, 0, side * 0.08], turn: FLAT });
    }
    for (let i = 0; i < rays; i++) {
      const a = from + ((to - from) * i) / (rays - 1), long = size * (i % 2 ? 0.42 : 0.78);
      f.within(along([Math.cos(a) * size * 1.08, Math.sin(a) * size * 1.08, 0], [Math.cos(a), Math.sin(a), 0]), () => {
        f.add('iron', slab(share(size * 0.17, long), 0.035, 0.008, 2), { at: [0, long, 0], turn: [Math.PI, 0, 0], worn: true });
        if (!(i % 2)) f.add('brass', new CylinderGeometry(size * 0.055, size * 0.07, 0.07, 6), { at: [0, 0.03, 0] });
      });
    }
  });
}

/** A buttress of masonry iron with a spire on it. */
function pinnacle(f, [x, y, z], high, wide) {
  f.add('iron', block(wide, high * 0.42, wide, 0.02), { at: [x, y + high * 0.21, z], worn: true });
  f.add('brass', block(wide * 1.25, 0.05, wide * 1.25, 0.01), { at: [x, y + high * 0.42, z] });
  spire(f, high * 0.62, wide * 1.15, { at: [x, y + high * 0.42, z], turn: [0, Math.PI / 4, 0] });
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) f.add('worn', slab(share(wide * 0.4, high * 0.22), 0.02, 0, 2), { at: [x + dx * wide * 0.55, y + high * 0.64, z + dz * wide * 0.55], turn: [Math.PI, dx ? Math.PI / 2 : 0, 0] });
}

/** Everything that stays still on the hull. */
function hull(f) {
  const random = seeded(77), both = (draw) => { draw(1); f.within(MIRROR, () => draw(-1)); };

  // The front: a wheel of light over the furnace door, and a gable round the door itself.
  wheel(f, [0.12, 3.72, 0.02], 0.62);
  f.add('iron', archFrame(1.02, 1.5, 0.12, 0.16, 0.02, 5), { at: [0, 1.78, 0.98], worn: true });
  both(() => { spire(f, 0.9, 0.2, { at: [0.62, 2.9, 0.72] }); f.add('iron', block(0.16, 1.15, 0.2, 0.02), { at: [0.62, 2.36, 0.72], worn: true }); lightWindow(f, 0.1, 0.55, { at: [0.62, 2.2, 0.835], bars: 0 }); });

  // The back, which is what whoever drives it sees: a west front with three tall windows, a wheel over them and torn banners.
  f.add('iron', slab(lancet(1.9, 2.25), 0.16, 0.02, 5), { at: [0, 2.45, -2.2], worn: true });
  for (const [x, wide, high] of [[-0.58, 0.36, 0.95], [0, 0.42, 0.98], [0.58, 0.36, 0.95]]) lightWindow(f, wide, high, { at: [x, 2.52, -2.32], turn: [0, Math.PI, 0], deep: 0.07 });
  wheel(f, [0, 3.86, -2.36], 0.36, { spokes: 10, rays: 11, from: 0.1, to: Math.PI - 0.1 });
  both(() => {
    pinnacle(f, [1.02, 2.3, -2.12], 2.5, 0.26);
    banner(f, 0.42, 1.15, { at: [0.72, 2.42, -2.36], turn: [0.06, Math.PI, 0], random, emblem: 0.34, fold: 0.04 });
  });

  // Down the sides, a wall of windows with points between them, and flying buttresses out over the legs.
  both((side) => {
    for (let i = 0; i < 4; i++) {
      const z = -1.86 + i * 0.44;
      lightWindow(f, 0.32, 0.74, { at: [1.06, 3.0, z], turn: [0, Math.PI / 2, 0], deep: 0.07 });
      f.add('iron', new BoxGeometry(0.1, 0.5, 0.44), { at: [1.04, 2.77, z] });
      if (i < 3) spire(f, 0.62, 0.13, { at: [1.06, 3.5, z + 0.22] });
    }
    f.add('brass', block(0.06, 0.05, 1.84, 0.01), { at: [1.1, 3.0, -1.2] });
    f.add('iron', block(0.12, 0.09, 1.84, 0.015), { at: [1.06, 3.72, -1.2], worn: true });
    pinnacle(f, [1.1, 2.85, 0.0], 1.75, 0.2);
    for (const z of [-1.62, 0.36]) {
      // Half an arch, from the wall out to a block over the shoulder of each leg.
      const rise = z < 0 ? 3.42 : 2.95;
      for (let i = 0; i < 5; i++) {
        const t = i / 5, u = (i + 1) / 5, bow = (k) => [1.05 + 0.62 * k, rise - 0.78 * k * k, z];
        const [ax, ay] = bow(t), [bx, by] = bow(u);
        f.within(along([ax, ay, z], [bx - ax, by - ay, 0]), () => f.add('iron', block(0.11, Math.hypot(bx - ax, by - ay) + 0.03, 0.15, 0.012), { at: [0, Math.hypot(bx - ax, by - ay) / 2, 0], worn: true }));
      }
      if (side > 0 || z < 0) pinnacle(f, [1.66, 2.42, z], 1.25, 0.19); // The iron ball hangs in the way of the last one.
    }
    chain(f, [1.12, 2.95, -0.05], [1.62, 2.75, -1.55], { sag: 0.35, link: 0.06 });
  });

  // A great spire amidships, with a gallery of light under it.
  f.within(new Matrix4().makeTranslation(0.16, 3.35, -1.62), () => {
    f.add('iron', new CylinderGeometry(0.27, 0.36, 0.62, 6), { at: [0, 0.2, 0], worn: true });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; lightWindow(f, 0.17, 0.5, { at: [Math.sin(a) * 0.29, 0.52, Math.cos(a) * 0.29], turn: [0, a, 0], bars: 0 }); spire(f, 0.46, 0.09, { at: [Math.sin(a + 0.52) * 0.34, 0.86, Math.cos(a + 0.52) * 0.34], tip: null }); }
    f.add('soot', new CylinderGeometry(0.2, 0.24, 0.6, 6), { at: [0, 0.8, 0] });
    spire(f, 1.75, 0.6, { at: [0, 1.04, 0], sides: 6 });
    f.within(new Matrix4().makeTranslation(0, 2.72, 0), () => furrowArch(0.42).forEach((shape) => f.add('brass', shape, {})));
  });

  // Hoses from the hull to the plough.
  both(() => cable(f, [[0.75, 2.3, 0.6], [1.0, 2.0, 1.1], [0.85, 1.5, 1.5], [0.62, 1.2, 1.75]], 0.055, { steps: 14 }));
}

/** How far forward the plough reaches `x` from its middle: it is a wedge. */
const prow = (x) => 2.5 - Math.abs(x) * 0.95;

/** On the plough: a row of teeth, a horn at each end, and the arch lit in the middle. */
function plough(f) {
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.225;
    f.within(along([x, 0.12, prow(x) - 0.12], [Math.sign(x) * 0.35, -0.05, 1]), () => f.add('iron', slab(share(0.25, 0.52), 0.07, 0.014, 2), { at: [0, 0.5, 0], turn: [Math.PI, 0, 0], worn: true }));
  }
  for (const s of [-1, 1]) {
    f.within(new Matrix4().makeTranslation(s * 0.42, 1.4, 1.93).multiply(new Matrix4().makeRotationY(s * 0.6)), () => {
      f.add('brass', block(1.02, 0.07, 0.12, 0.015), {});
      for (let i = 0; i < 3; i++) spire(f, 0.36, 0.13, { at: [(i - 0.7) * s * 0.3, 0.02, 0], tip: null });
      f.add('iron', bent(share(0.42, 0.95), 0.05, 0.8), { at: [s * 0.12, -1.0, 0.0], turn: [-0.12, 0, 0], worn: true });
      f.add('light', new ShapeGeometry(share(0.04, 0.6), 3), { at: [s * 0.12, -0.84, 0.045], turn: [-0.12, 0, 0] });
    });
    f.within(along([s * 0.86, 1.2, 1.5], [s * 0.6, 0.7, 0.55]), () => { f.add('worn', slab(share(0.3, 1.0), 0.08, 0.018, 3), { at: [0, 1.0, 0], turn: [Math.PI, 0, 0], worn: true }); f.add('brass', new CylinderGeometry(0.1, 0.13, 0.12, 8), { at: [0, 0.14, 0] }); });
  }
  f.within(new Matrix4().makeTranslation(0, 1.3, 2.24), () => {
    f.add('iron', slab(lancet(0.56, 0.86), 0.09, 0.015, 4), { worn: true });
    furrowArch(0.68).forEach((shape) => f.add('light', shape, { at: [0, 0.06, 0.062] }));
    spire(f, 0.42, 0.1, { at: [0, 0.84, 0] });
  });
}

/** On a leg on +X, whose front is at `line`, [height, how far forward], from the hip down to the foot. It moves with the leg. */
function leg(f, line) {
  const X = 1.38, [hip, knee, ankle, foot] = line;
  /** A plate lying along the front of the leg between two of those, its point down, with a slit of light in it. */
  const plate = ([y0, z0], [y1, z1], wide) => f.within(along([X, y1, z1 + 0.05], [0, y0 - y1, z0 - z1], [0, 0, 1]), () => {
    const long = Math.hypot(y0 - y1, z0 - z1);
    f.add('iron', bent(share(wide, long), 0.05, 1.4), { worn: true });
    f.add('light', new ShapeGeometry(share(0.045, long * 0.62), 3), { at: [0, long * 0.16, 0.045] });
  });
  plate(hip, knee, 0.5);
  plate([knee[0] - 0.1, knee[1] + 0.04], ankle, 0.4);
  f.within(along([X, knee[0], knee[1]], [0, 0.45, 1]), () => { f.add('worn', slab(share(0.22, 0.55), 0.06, 0.014, 3), { at: [0, 0.55, 0], turn: [Math.PI, 0, 0], worn: true }); f.add('brass', new CylinderGeometry(0.1, 0.13, 0.1, 8), { at: [0, 0.06, 0] }); });
  f.add('iron', bent(share(0.5, 1.0), 0.05, 1.2), { at: [1.53, 1.35, hip[1] - 0.02], turn: [0, Math.PI / 2, 0], worn: true });
  f.add('light', new ShapeGeometry(share(0.045, 0.6), 3), { at: [1.585, 1.52, hip[1] - 0.02], turn: [0, Math.PI / 2, 0] });
  for (const [x, turn] of [[X - 0.17, -0.35], [X, 0], [X + 0.17, 0.35]]) f.within(along([x, 0.12, foot[1] - 0.12], [Math.sin(turn), -0.16, Math.cos(turn)]), () => f.add('iron', slab(share(0.19, 0.46), 0.12, 0.018, 3), { at: [0, 0.44, 0], turn: [Math.PI, 0, 0], worn: true }));
}
const LEGS = [[[2.1, 0.0], [1.3, 0.42], [0.4, 0.68], [0.1, 0.76]], [[2.1, -1.46], [1.3, -1.25], [0.4, -1.68], [0.1, -1.52]]];

const made = {};
/** All of it as one shape. Not `near` leaves out what cannot be seen from across the field. */
export function ploughShape(near = true) {
  return made[near] ??= near ? (() => {
    const f = new Forge();
    hull(f); plough(f);
    for (const line of LEGS) { leg(f, line); f.within(MIRROR, () => leg(f, line)); }
    const shape = f.shape(), uv = shape.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.45, uv.getY(i) * 0.45); // It is bigger than anybody, so its plates are too.
    return shape;
  })() : pared(ploughShape(true), 0.09);
}

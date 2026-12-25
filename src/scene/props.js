// Things on the board that can be broken, and the charges that break them.
import { BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshBasicMaterial, RingGeometry, TorusGeometry } from '../../vendor/three.js';
import { blastCells } from '../battle/company.js';
import { cellAt, spot } from '../battle/hex.js';
import { seeded } from '../battle/random.js';
import { makeMill } from './places/winter.js';
import { Pile, floorAt } from './yard.js';

const CHALK = ['#e9e4d6', '#dcd6c6', '#f1ece0', '#d3ccbb'], TIMBER = ['#8a6a42', '#7a5c38', '#94734a'];
/** The mill stands here, so its legs lean this way. */
const MIDDLE = cellAt(3, 4);

/** How each kind looks with `hp` left, out of what it started with. With none, a heap is left lying there. */
const LOOKS = {
  stone(pile, hp, between) {
    const pick = () => CHALK[Math.floor(between(0, CHALK.length))];
    if (!hp) {
      for (let i = 0; i < 9; i++) { const a = between(0, 6.3), r = between(0.1, 0.7); pile.add('stone', new BoxGeometry(between(0.2, 0.45), 0.24, between(0.2, 0.4)), pick(), { at: [Math.cos(a) * r, 0.1, Math.sin(a) * r], turn: [between(-0.4, 0.4), a, between(-0.4, 0.4)] }); }
      return;
    }
    pile.add('wood', new BoxGeometry(1.5, 0.12, 1.2), '#6a4c2a', { at: [0, 0.06, 0] });
    const courses = hp > 1 ? 3 : 2;
    for (let y = 0; y < courses; y++) for (let x = 0; x < 3; x++) for (let z = 0; z < 2; z++) {
      if (hp === 1 && y === 1 && (x + z) % 2) continue;
      const loose = hp === 1 ? 0.16 : 0.015;
      pile.add('stone', new BoxGeometry(0.44, 0.38, 0.52), pick(), { at: [(x - 1) * 0.46, 0.32 + y * 0.4, (z - 0.5) * 0.55], turn: [between(-loose, loose), between(-loose, loose), between(-loose, loose)] });
    }
    if (hp > 1) for (const x of [-0.42, 0.42]) pile.add('hay', new BoxGeometry(0.05, 1.26, 1.14), '#a98a55', { at: [x, 0.72, 0] });
  },
  leg(pile, hp, between) {
    const pick = () => TIMBER[Math.floor(between(0, TIMBER.length))];
    pile.add('stone', new CylinderGeometry(0.6, 0.72, 0.34, 8), '#d3ccbb', { at: [0, 0.12, 0] });
    if (!hp) {
      for (const [x, turn] of [[-0.25, 0.4], [0.2, -0.7], [0.1, 1.5]]) pile.add('wood', new BoxGeometry(0.22, 0.22, 1.5), pick(), { at: [x, 0.36, 0], turn: [0.1, turn, 0.05] });
      return;
    }
    // Two posts with braces between them, leaning in to the mill.
    for (const s of [-1, 1]) pile.add('wood', new BoxGeometry(0.24, 2.5, 0.24), pick(), { at: [s * 0.36, 1.4, 0.24], turn: [0.32, 0, s * 0.08] });
    pile.add('wood', new BoxGeometry(0.98, 0.16, 0.16), pick(), { at: [0, 0.95, 0.1], turn: [0, 0, hp === 1 ? 0.35 : 0] });
    if (hp > 1) pile.add('wood', new BoxGeometry(0.86, 0.16, 0.16), pick(), { at: [0, 1.95, 0.42] });
    pile.add('iron', new BoxGeometry(0.9, 0.3, 0.34), '#4a4d54', { at: [0, 2.48, 0.6] });
    if (hp === 1) for (const [x, y] of [[-0.3, 1.3], [0.42, 1.6]]) pile.add('wood', new ConeGeometry(0.08, 0.5, 4), '#d8b982', { at: [x, y, 0.2], turn: [0.9, 0, x] });
  },
};

/** An iron main, white with the light of the whole farm, and what a plough leaves of it. */
LOOKS.main = (pile, hp, between) => {
  if (!hp) {
    for (const s of [-1, 1]) pile.add('iron', new CylinderGeometry(0.27, 0.27, 0.5, 10), '#4a4d54', { at: [s * 0.72, 0.16, s * 0.12], turn: [between(-0.4, 0.4), 0, Math.PI / 2 + s * 0.35] });
    for (let i = 0; i < 8; i++) { const a = i * 0.8; pile.add('glow', new CylinderGeometry(between(0.1, 0.24), between(0.12, 0.28), 0.05, 7), '#ffb04a', { at: [Math.cos(a) * between(0, 0.45), 0.05, Math.sin(a) * between(0.1, 0.8)] }); }
    return;
  }
  pile.add('mud', new BoxGeometry(1.72, 0.14, 1.05), '#4d3a28', { at: [0, 0.04, 0] });
  pile.add('iron', new CylinderGeometry(0.32, 0.32, 1.76, 12), '#565a63', { at: [0, 0.4, 0], turn: [0, 0, Math.PI / 2] });
  for (const x of [-0.8, 0, 0.8]) { pile.add('iron', new CylinderGeometry(0.42, 0.42, 0.14, 12), '#6b707a', { at: [x, 0.4, 0], turn: [0, 0, Math.PI / 2] }); for (let i = 0; i < 6; i++) pile.add('brass', new CylinderGeometry(0.045, 0.045, 0.2, 6), '#b98a3e', { at: [x, 0.4 + Math.sin(i * 1.05) * 0.36, Math.cos(i * 1.05) * 0.36], turn: [0, 0, Math.PI / 2] }); }
  for (const x of [-0.4, 0.4]) pile.add('cold', new CylinderGeometry(0.33, 0.33, 0.22, 12), '#ffffff', { at: [x, 0.4, 0], turn: [0, 0, Math.PI / 2] });
};
/** Quill's mill, cracked and pegged and full of light. It is a model, so `showProp` stands it up. */
LOOKS.oldmill = () => {};

const hot = new MeshBasicMaterial({ color: '#ff6a2e', transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
/** A pale border on the hex, so that what must be saved is easy to find. */
const edge = new MeshBasicMaterial({ color: '#ffe2ad', transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const border = new RingGeometry(0.8, 0.9, 6, 1, Math.PI / 2).rotateX(-Math.PI / 2);
const hexagon = new CircleGeometry(0.84, 6, Math.PI / 2).rotateX(-Math.PI / 2);

/** A bundle of sticks with a short fuse, and every hex it will reach. */
function makeCharge(kit, cell) {
  const root = new Group(), pile = new Pile(), here = spot(cell), floor = floorAt(cell);
  for (const [x, z] of [[-0.14, 0], [0.14, 0], [0, 0.2], [0, -0.18]]) pile.add('wood', new CylinderGeometry(0.12, 0.12, 0.62, 8), '#c0402a', { at: [x, 0.33, z] });
  pile.add('iron', new TorusGeometry(0.27, 0.04, 6, 14), '#33353a', { at: [0, 0.36, 0], turn: [Math.PI / 2, 0, 0] });
  pile.add('hay', new CylinderGeometry(0.025, 0.025, 0.42, 5), '#e0d2a8', { at: [0.09, 0.82, 0], turn: [0, 0, -0.45] });
  pile.build(kit, root);
  const tip = kit.surface('glow', new IcosahedronGeometry(0.1, 0));
  tip.position.set(0.2, 1.02, 0);
  root.add(tip);
  for (const c of blastCells(cell)) {
    const { x, z } = spot(c), mesh = new Mesh(hexagon, hot);
    mesh.position.set(x - here.x, floorAt(c) - floor + 0.02, z - here.z);
    mesh.renderOrder = 1;
    root.add(mesh);
  }
  root.position.set(here.x, floor, here.z);
  root.userData.tip = tip;
  return root;
}

export function createProps(scene, kit) {
  let mill = null;
  const shown = new Map(), charges = new Map();

  function showProp({ id, kind, cell, hp }) {
    const before = shown.get(id);
    if (before?.hp === hp && before.cell === cell) return;
    before?.root.removeFromParent();
    if (!LOOKS[kind]) return;
    const root = new Group(), pile = new Pile(), random = seeded(cell + hp * 40 + 3), { x, z } = spot(cell);
    LOOKS[kind](pile, hp, (a, b) => a + random() * (b - a));
    pile.build(kit, root);
    if (kind === 'oldmill') { mill ??= makeMill(kit, 0, 0, { size: 0.95 }); mill.crack(true); mill.root.rotation.z = 0.05; root.add(mill.root); }
    root.position.set(x, floorAt(cell), z);
    if (hp && kind !== 'oldmill') {
      const ring = new Mesh(border, edge);
      ring.position.y = 0.03;
      ring.renderOrder = 1;
      root.add(ring);
    }
    if (kind === 'leg') { const to = spot(MIDDLE); root.rotation.y = Math.atan2(to.x - x, to.z - z); if (hp) root.children.at(-1).rotation.y = -root.rotation.y; }
    scene.add(root);
    shown.set(id, { root, hp, cell });
  }

  return {
    /** Shows whatever the rules say is standing or lit now. */
    sync({ props = [], charges: lit = [] }) {
      for (const [id, { root }] of shown) if (!props.some((p) => p.id === id)) { root.removeFromParent(); shown.delete(id); }
      props.forEach(showProp);
      for (const [cell, root] of charges) if (!lit.some((c) => c.cell === cell)) { root.removeFromParent(); charges.delete(cell); }
      for (const { cell } of lit) this.lay(cell);
    },
    set: showProp,
    lay(cell) { if (!charges.has(cell)) { const root = makeCharge(kit, cell); charges.set(cell, root); scene.add(root); } return charges.get(cell); },
    /** Takes a charge away, whether it was put out or went off. */
    lift(cell) { charges.get(cell)?.removeFromParent(); charges.delete(cell); },
    get: (id) => shown.get(id)?.root,
    clear() { for (const { root } of shown.values()) root.removeFromParent(); for (const root of charges.values()) root.removeFromParent(); shown.clear(); charges.clear(); },
    update(time) {
      mill?.turn(time * 0.5);
      hot.opacity = 0.24 + 0.1 * Math.sin(time * 6);
      for (const root of charges.values()) root.userData.tip.scale.setScalar(1 + 0.5 * Math.sin(time * 23) * Math.sin(time * 11));
    },
  };
}

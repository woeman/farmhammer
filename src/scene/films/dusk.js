// The last ordinary evening. A small farm, a tired horse, and one star too many.
import { AdditiveBlending, Color, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Sprite, SpriteMaterial, Vector3 } from '../../../vendor/three.js';

const ease = (t) => t * t * (3 - 2 * t);
/** How far Boxer gets with the plough, and how fast his legs go. */
const FROM = -8.5, TO = 3.4, ROW = -1.2;

export function dusk({ scene, kit, actors, effects, acting, hear, textures, screen, wait }) {
  const set = new Group(), boxer = actors.get('boxer'), up = new Vector3(0, 1, 0);
  scene.add(set);
  const animal = (name, x, z, turn, k = 1) => { const one = kit.piece('livestock', name); one.position.set(x, 0.16, z); one.rotation.y = turn; one.scale.multiplyScalar(k); set.add(one); return one; };
  const flock = [animal('sheep', 5.2, -1.2, -2.2), animal('sheep', 6.1, 0.6, -1.2), animal('sheep', 4.6, 1.2, 2.6), animal('hen', 3.6, 3.4, 0.6), animal('hen', 4.3, 3.9, -1.6), animal('hen', 3.1, 4.3, 2.4), animal('pig', 5.7, 3.1, -0.7)];
  const plough = kit.piece('props', 'plough');
  set.add(plough);
  const rope = new MeshStandardMaterial({ color: '#8a6d43', roughness: 0.95 });
  const ropes = [-1, 1].map((side) => { const mesh = new Mesh(new CylinderGeometry(0.025, 0.025, 1, 5), rope); mesh.userData.side = side; set.add(mesh); return mesh; });
  const star = new Sprite(new SpriteMaterial({ map: textures.puff, color: new Color('#ffb04a').multiplyScalar(3), transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending, fog: false }));
  star.position.set(-3, 34, -62);
  set.add(star);

  /** Moves the horse and the plough along the row, 0 to 1. */
  let gone = 0;
  const haul = (k) => {
    gone = k;
    const z = FROM + (TO - FROM) * k;
    boxer.root.position.set(ROW, 0.16, z);
    boxer.step(z * 1.9, 0.75);
    plough.position.set(ROW, 0.1 + Math.sin(z * 5) * 0.02, z - 3.1);
    plough.rotation.set(Math.sin(z * 3.1) * 0.03, 0, Math.sin(z * 2.3) * 0.04);
    for (const line of ropes) {
      const a = new Vector3(ROW + line.userData.side * 0.62, 1.85, z - 0.25), b = new Vector3(ROW + line.userData.side * 0.26, 0.55, z - 2.5);
      line.position.copy(a).lerp(b, 0.5);
      line.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      line.scale.y = a.distanceTo(b);
    }
  };
  const on = (from, to) => (t) => { haul(from + (to - from) * t); graze(t); };
  const graze = (t) => flock.forEach((one, i) => { one.rotation.x = Math.max(0, Math.sin(t * 9 + i * 2)) * (one === flock[3] || one === flock[4] || one === flock[5] ? 0.28 : 0.06); });
  const shown = (ids, on) => ids.forEach((id) => { actors.get(id).root.visible = on; });
  /** The horse and the plough, which would stand in front of the lane. */
  const row = (on) => { shown(['boxer'], on); for (const thing of [plough, ...ropes]) thing.visible = on; };
  const clods = () => effects.chips(ROW, 0.25, boxer.root.position.z - 2.6, 5, { x: 1, z: 0 }, { size: 1.2, fast: 0.6, colors: ['#4a3122', '#5f4430', '#3a271b'] });
  boxer.arm.visible = false;
  boxer.ring.visible = false;
  acting.pose('boxer', 'trudge');
  haul(0);

  const at = (id, x, z, turn) => { const actor = actors.get(id); actor.root.position.set(x, 0.16, z); actor.turn = actor.wanted = turn; };
  at('tallow', 3.6, -0.2, 0.9); at('nettle', 2.7, 6.2, 0.4); at('quill', 4, 6.6, -0.6);
  const hands = ['hand1', 'hand2', 'hand3'].map((id) => actors.get(id));
  hands.forEach((one, i) => { one.root.position.set(-1.1 + i * 1.15, 0.1, -13 - (i % 2) * 0.8); one.turn = one.wanted = 0; one.root.visible = false; one.ring.visible = false; });

  return {
    shots: [
      { ms: 7600, say: 'This was a farm.', card: ['Before the iron', ''], view: { at: [-1, 3.4, 0], see: 7, tall: 11, turn: 3, tilt: 93, fov: 34, from: { at: [-1, 5.2, 0], see: 11, tall: 13 }, eased: true },
        start: () => { screen.shade('#000', 1, 0); wait(60).then(() => screen.shade('#000', 0, 1800)); screen.music(0.55); }, step: on(0, 0.42), cues: [[3200, () => screen.card(null)], [900, clods], [2600, clods], [4300, clods], [6100, clods]], end: () => { screen.card(null); haul(0.42); } },
      { ms: 6200, say: 'Boxer pulled the plough. His right arm had stopped working in the spring. He hadn’t liked to mention it.', view: { at: [-1.1, 2.1, 0.2], see: 4.4, turn: -24, tilt: 91, fov: 34, from: { at: [-1.2, 2.2, -2.6], turn: -34 } },
        step: on(0.42, 0.68), cues: [[300, () => hear('step')], [500, clods], [1900, clods], [2300, () => hear('step', { rate: 0.9 })], [3700, clods], [4300, () => hear('step')]], end: () => haul(0.68) },
      { ms: 4800, say: 'Tallow counted everyone in at night. Then she counted them again.', view: { at: [4.4, 1.2, 0.3], see: 3.9, turn: -16, tilt: 86, fov: 36, from: { turn: -4, see: 4.6 } },
        start: () => { shown(['nettle', 'quill'], false); acting.pose('tallow', 'easy'); acting.look('tallow', [5.2, 0.6, 1.2]); }, step: on(0.68, 0.72), cues: [[600, () => acting.deed('tallow', 'nod')], [1700, () => acting.look('tallow', [6.1, 0.6, 0.6])], [1900, () => acting.deed('tallow', 'nod')], [3100, () => acting.look('tallow', [3.8, 0.3, 3.6])], [3300, () => acting.deed('tallow', 'nod')]], end: () => shown(['nettle', 'quill'], true) },
      { ms: 4800, say: 'Quill measured things. Nettle ate them.', view: { at: [3.35, 1.1, 6.4], see: 3.3, turn: 4, tilt: 87, fov: 36, from: { turn: 14, see: 3.9 } },
        start: () => { acting.look('nettle', 'quill'); acting.look('quill', [3.3, 0.2, 7]); acting.pose('quill', 'bent'); acting.deed('nettle', 'chew'); }, step: graze, cues: [[1700, () => { acting.pose('quill', 'easy'); acting.look('quill', 'nettle'); acting.deed('quill', 'recoil'); }], [2300, () => acting.deed('nettle', 'gulp')], [3300, () => acting.deed('nettle', 'shrug')]], end: () => acting.pose('quill', 'easy') },
      { ms: 6000, say: 'It all belonged to Squire Thrale. Once a month his men came up the lane, and after that there were fewer to count.', view: { at: [0, 2.2, -11], see: 5.6, turn: 2, tilt: 90, fov: 26, from: { see: 8.5 } },
        start: () => { row(false); hands.forEach((one) => { one.root.visible = true; }); screen.music(0.25); hear('run', { rate: 0.55 }); }, step: (t) => hands.forEach((one, i) => { one.root.position.z = -13.4 - (i % 2) * 0.8 + t * 2.2; one.step(t * 13 + i, 0.6); }), end: () => { row(true); hands.forEach((one) => { one.root.visible = false; }); } },
      { ms: 5600, say: 'Nobody had ever looked down on that field and asked how they were.', view: { at: [-1.2, 2.5, 3.4], see: 3.7, turn: 12, tilt: 97, fov: 34, from: { see: 4.6 } },
        start: () => { haul(1); boxer.step(0); acting.pose('boxer', 'slump'); }, cues: [[2600, () => { acting.pose('boxer', 'tower'); acting.look('boxer', [-3, 34, -8]); }]], end: () => { haul(1); boxer.step(0); } },
      { ms: 6400, say: '', view: { at: [-1.6, 8.6, 0], see: 7, tall: 12, turn: 2, tilt: 104, fov: 40, from: { at: [-1.4, 4, 0], see: 6, tall: 9 }, eased: true },
        start: () => { acting.face('boxer', Math.PI); screen.music(0); },
        step: (t) => { const k = Math.max(0, (t - 0.3) / 0.7); star.material.opacity = Math.min(1, k * 2.4); star.scale.setScalar(1.2 + ease(k) * 3.6 + Math.sin(t * 40) * 0.12 * k); },
        cues: [[2300, () => { screen.say('That night, something did.'); hear('dream'); }], [5000, () => screen.shade('#000', 1, 1300)]] },
    ],
    done() { set.removeFromParent(); rope.dispose(); ropes.forEach((one) => one.geometry.dispose()); star.material.dispose(); screen.shade('#000', 1, 0); screen.shade('#000', 0, 1200); screen.music(1); },
  };
}

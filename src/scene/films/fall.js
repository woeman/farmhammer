// The night the iron came down. The sky comes open over a plain field, everything in it falls, and when the smoke goes the field is not plain any more.
import { Vector3 } from '../../../vendor/three.js';
import { buildCrater, buildReliquary, buildRent } from '../places/thefall.js';

const ease = (t) => t * t * (3 - 2 * t);
/** Where the reliquary lands: behind Boxer, to one side. */
export const RELIC = [-3.2, 0.1, -2.2];
const EVERYONE = ['boxer', 'tallow', 'nettle', 'quill', 'gilt'];
/** The parts of Boxer that hang in the reliquary, waiting for him. */
export const GIFT = ['socket', 'upper-arm', 'forearm', 'fingers'];

/** Puts up whatever the fall leaves behind, or finds it if it is already there. Later films use it too. */
export function wreck({ kit, kept, keep }) {
  return kept.wreck ??= (() => {
    const sky = buildRent(kit), relic = buildReliquary(kit), crater = buildCrater(kit);
    relic.root.position.set(...RELIC); crater.root.position.set(...RELIC);
    relic.root.rotation.y = 0.35; relic.root.visible = crater.root.visible = false;
    relic.open(0); relic.shine(0);
    for (const one of [sky, relic, crater]) keep(one);
    return { sky, relic, crater };
  })();
}

/** The arm, whole, turning slowly in the light over the open reliquary. */
export function hang({ actors, scene, tween, kept }, relic) {
  const boxer = actors.get('boxer');
  boxer.wear(1);
  const parts = boxer.pieces.filter(({ stage, name }) => stage === 1 && GIFT.includes(name));
  boxer.root.updateMatrixWorld(true);
  const first = parts.find(({ name }) => name === 'forearm') ?? parts[0], middle = first.mesh.getWorldPosition(new Vector3());
  const held = parts.map(({ mesh, name }) => { scene.attach(mesh); const from = mesh.position.clone().sub(middle); return { mesh, name, from, turn: mesh.quaternion.clone() }; });
  // He has none of it yet. It is hung in the air as he will wear it.
  boxer.wear(0);
  const at = relic.root.position.clone().add(relic.lift), up = new Vector3(0, 1, 0);
  held.forEach((one) => { one.mesh.visible = true; scene.add(one.mesh); });
  const pose = (time) => held.forEach(({ mesh, from, turn }) => {
    const spin = time * 0.55;
    mesh.position.copy(from).applyAxisAngle(up, spin).add(at).setY(at.y + from.y + Math.sin(time * 1.3) * 0.08);
    mesh.quaternion.setFromAxisAngle(up, spin).multiply(turn);
  });
  const gift = kept.gift = { held, on: true, drop() { gift.on = false; held.forEach(({ mesh }) => mesh.removeFromParent()); } };
  tween(600000, (t) => { if (gift.on) pose(t * 600); });
  return gift;
}

export function fall(world) {
  const { actors, acting, effects, cam, jar, hear, screen, wait, surge, calm, lamp, blaze, mood } = world;
  const { sky, relic, crater } = wreck(world), at = new Vector3(...RELIC);
  const all = (what) => EVERYONE.filter((id) => actors.has(id)).forEach(what), look = (at) => all((id) => acting.look(id, at));
  const home = world.place;
  const thump = (size, sound = 'stomp', rate = 1) => { jar(size); cam.knock(size); hear(sound, { rate }); };
  let clanged = 0;

  return {
    shots: [
      { ms: 3000, say: 'The wind stopped.', view: { at: [0.3, 2, 3.8], see: 6.6, turn: 6, tilt: 90, fov: 36, from: { see: 7.6 } },
        start: () => { screen.music(0); all((id) => acting.freeze(id, true)); world.ready('falling-iron'); }, cues: [[1500, () => { all((id) => acting.freeze(id, false)); look([-5, 40, -60]); hear('turn', { rate: 0.6 }); }]], end: () => all((id) => acting.freeze(id, false)) },
      // Behind them now, very small, with all of the sky over them.
      { ms: 7600, still: true, view: { at: [-2.4, 11.5, 0], see: 22, turn: 2, tilt: 102, fov: 52, from: { at: [-2.4, 8, 0], see: 17 }, eased: true },
        start: () => { all((id) => { acting.face(id, Math.PI); acting.pose(id, 'easy'); }); look([-5, 30, -60]); hear('tear'); },
        step: (t) => { sky.open(t < 0.36 ? t / 0.36 * 0.3 : 0.3 + ease((t - 0.36) / 0.64) * 0.7); },
        cues: [[1500, () => thump(0.7, 'crash', 0.6)], [2750, () => { home.torn = 1; mood(); thump(1.3, 'crash', 0.45); screen.say('The sky over the top field came open.'); all((id) => acting.deed(id, 'recoil')); }], [6000, () => screen.say('')]],
        end: () => { sky.open(1); home.torn = 1; mood(); all((id) => acting.face(id, Math.PI)); } },
      { ms: 6600, still: true, say: 'Behind it was the field out of Old Major’s dream. It had gates.', view: { at: [-5, 25, -40], see: 44, turn: 0, tilt: 97, fov: 46, from: { at: [-4, 18, -30], see: 30 }, eased: true },
        start: () => { screen.music(0.5); hear('chain', { rate: 0.6 }); },
        step: (t) => { for (let i = 0; i < sky.count; i++) { const k = Math.min(1, Math.max(0, (t * 6600 - 500 - i * 2100) / 1500)); sky.frame(i, k); if (k === 1 && clanged === i) { clanged++; thump(1.6, 'toll', 0.7 - i * 0.12); } } },
        end: () => { for (let i = 0; i < sky.count; i++) sky.frame(i, 1); } },
      { ms: 6400, still: true, say: 'And it let go of everything it had been holding.', view: { at: [-2, 9, -6], see: 24, turn: -9, tilt: 98, fov: 50, from: { turn: 7, see: 20 } },
        step: (t) => sky.hail(ease(Math.min(1, t * 1.5))),
        cues: [600, 1500, 2100, 2900, 3500, 4000, 4600, 5100, 5700].map((ms, i) => [ms, () => {
          const x = [-11, 9, -7, 12, 5, -13, 8, -9.5, 2][i], z = [-15, -12, -9, -7, -14, -6, -5, -11, -10][i], to = new Vector3(x, 0.3, z);
          effects.bolt(to.clone().add(new Vector3(-6, 30, -17)), to, '#ffc27a', 300).then(() => { effects.flash(x, 1, z, 7, '#ffb04a', 150); effects.sparks(x, 0.6, z, 30, [6, 2.8, 0.8]); effects.chips(x, 0.4, z, 12, null, { size: 2, fast: 1.8 }); effects.smoke(x, 0.6, z, 9, 2, { size: 3, up: 3 }); effects.ring(x, 0.3, z, 7, 700); thump(0.6 + (i % 3) * 0.3, i % 2 ? 'heavy' : 'stomp', 0.6 + (i % 4) * 0.08); });
        }]), end: () => sky.hail(1) },
      { ms: 3600, say: '', view: { at: [-0.4, 1.8, 3.6], see: 5.6, turn: 4, tilt: 93, fov: 36, from: { see: 7 } },
        start: () => { all((id) => acting.face(id, 0)); look([-4, 26, 14]); all((id) => id !== 'boxer' && acting.pose(id, 'duck')); hear('whoosh', { rate: 0.35 }); },
        cues: [[700, () => all((id) => id !== 'boxer' && acting.deed(id, 'fright'))], [1500, () => { acting.walk('boxer', [[-1.1, 4.7]], 420); acting.pose('boxer', 'tower'); }]],
        end: () => { all((id) => acting.face(id, 0)); acting.pose('boxer', 'tower'); } },
      // The one that was meant for somebody.
      { ms: 1500, view: { at: [-2.8, 4.4, -1], see: 11, turn: 4, tilt: 92, fov: 42 },
        start: () => effects.bolt(at.clone().add(new Vector3(-3, 44, -26)), at.clone().setY(1), '#fff0c4', 560).then(() => { effects.flash(at.x, 1.6, at.z, 26, '#ffd690', 260); thump(3, 'fallen'); hear('crash'); if (!calm) screen.shade('#ffe6b8', 1, 60); else screen.shade('#000', 1, 200); }),
        cues: [[1050, () => screen.shade('#000', 1, 260)]],
        end: () => {
          screen.shade('#000', 1, 0); screen.music(0);
          world.move({ mission: 'falling-iron' }, 'falling-iron');
          sky.hail(0.16); sky.power(0.6);
          relic.root.visible = crater.root.visible = true;
          effects.clear();
          all((id) => acting.pose(id, 'duck')); look([RELIC[0], 2, RELIC[2]]);
          acting.walk('boxer', [[-1.5, 3.5]], 1); actors.get('boxer').root.position.set(-1.5, 0.16, 3.5);
          actors.get('gilt')?.root.position.set(-4.6, 0.16, 4.6); // Out of the light.
          lamp.position.set(RELIC[0], 3.6, RELIC[2] + 0.6);
        } },
      { ms: 6200, view: { at: [-2.6, 5.6, -4], see: 16, turn: 3, tilt: 92, fov: 44, from: { at: [-3.2, 2.6, -2.2], see: 6 }, eased: true },
        start: () => { wait(900).then(() => screen.shade('#000', 0, 1700)); for (let i = 0; i < 5; i++) wait(i * 260).then(() => effects.smoke(RELIC[0], 0.5, RELIC[2], 9, 2.2, { size: 3.4, up: 2, thick: 0.6 })); },
        cues: [[1300, () => hear('chain', { rate: 0.7 })], [2100, () => { screen.say('Where it came down, the farm was never quite a farm again.'); screen.music(0.45); }]],
        step: (t) => { crater.heat(1.5 - t); blaze(0.2 + t * 0.2); }, end: () => screen.shade('#000', 0, 200) },
      { ms: 5600, say: '', view: { at: [-3, 2.9, -2], see: 6.2, tall: 7, turn: 10, tilt: 86, fov: 38, from: { turn: -8, see: 8 }, eased: true },
        start: () => { hang(world, relic); }, step: (t) => { for (let i = 0; i < 6; i++) { const k = Math.min(1, Math.max(0, (t * 5600 - 500 - i * 230) / 900)); relic.open(k < 1 ? 1 - (1 - k) ** 3 : 1, i); } relic.shine(ease(Math.min(1, t * 1.8))); blaze(0.2 + t * 0.2); },
        cues: [[450, () => hear('unfold')], ...[1300, 1560, 1780, 2010, 2240, 2470].map((ms, i) => [ms, () => { hear('heavy', { rate: 1.1 + i * 0.05 }); cam.knock(0.35); effects.dust(RELIC[0], RELIC[2], 6); }]), [2700, () => { surge(1400, 0.35); effects.motes(RELIC[0], 1.4, RELIC[2], 40); screen.say('Black iron, brass and amber. It opened beside Boxer, and waited the way a good dog waits.'); }]],
        end: () => { relic.open(1); relic.shine(1); blaze(0.4); if (!world.kept.gift) hang(world, relic); } },
    ],
    done() { all((id) => acting.pose(id, 'easy')); screen.music(0.4); },
  };
}

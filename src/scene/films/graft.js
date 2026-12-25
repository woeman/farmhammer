// Somebody puts the iron on. It works for any hero with stages, and any stage: { film: 'graft', id: 'boxer', form: 1 }.
// `aside` says where the others stand meanwhile, { id: [x, z, angle] }, and with `back` they come back when it is over.
// The pieces come out of the light, go round them, and lock on one at a time. Then everything goes out. Then it catches.
import { Quaternion, Vector3 } from '../../../vendor/three.js';
import { STAGES } from '../../battle/forms.js';
import { ROSTER } from '../../battle/roster.js';
import { GIFT, RELIC, wreck } from './fall.js';

const ease = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.min(1, Math.max(0, t));

export function graft(world, { id = 'boxer', form = 1, spot: [x, z] = [0.4, 4], aside = {}, back = false }) {
  const { actors, acting, effects, cam, jar, hear, screen, scene, surge, lamp, blaze } = world;
  const hero = actors.get(id), { relic, sky } = wreck(world), [name] = STAGES[id][form - 1], first = form === 1 && Boolean(world.kept.gift);
  /** Most of them are smaller than Boxer. Everything about the camera and the ring of iron is measured in him. */
  const big = id === 'boxer' ? 1 : hero.height / 2.95;
  let before = 1;
  const stood = Object.keys(aside).map((who) => { const { root, turn } = actors.get(who); return [who, root.position.x, root.position.z, turn]; });
  const embers = world.kit.stuff('ember'), burn = embers.emissiveIntensity, opened = sky.isOpen;
  let parts = [], small = 1, lit = 0, over = false;
  const home = () => { hero.root.position.set(x, 0.16, z); hero.wanted = hero.turn = 0.1; };

  /** Changes him under the flash, and hangs every new piece in the air. */
  const undress = () => {
    if (parts.length) return;
    world.kept.gift?.drop();
    hero.wear(form - 1); before = hero.height;
    hero.wear(form);
    small = before / hero.height;
    hero.root.scale.setScalar(small);
    hero.kindle(0.12);
    parts = hero.pieces.filter(({ stage }) => stage === form).map(({ mesh, name: called, bone }, i, { length }) => {
      const from = first && GIFT.includes(called) ? new Vector3(RELIC[0], 2.7, RELIC[2]) : new Vector3(x + Math.sin(i * 2.4) * 7, 13 + i * 1.5, z - 9);
      scene.add(mesh);
      mesh.visible = true;
      return { mesh, bone, from, i, on: false, a: (i / length) * Math.PI * 2, high: (1.3 + ((i * 2) % length) / length * 2.9) * big, spin: new Quaternion().setFromAxisAngle(new Vector3(Math.sin(i), 1, Math.cos(i * 2)).normalize(), 1) };
    });
  };
  const to = new Vector3(), turn = new Quaternion(), size = new Vector3(), round = new Vector3(), own = new Quaternion(), UP = new Vector3(0, 1, 0);
  /** Where a piece is `time` seconds in, `out` of the light so far, and `on` its way to its bone. */
  const fly = (part, time, out, on) => {
    if (part.on) return;
    const a = part.a + time * 0.9, wide = (2.35 * small + 0.25) * (0.35 + 0.65 * big);
    round.set(x + Math.sin(a) * wide, 0.16 + part.high + Math.sin(time * 1.7 + part.i) * 0.12, z + Math.cos(a) * wide * 0.8);
    part.bone.updateWorldMatrix(true, false);
    part.bone.matrixWorld.decompose(to, turn, size);
    own.setFromAxisAngle(UP, a + part.i).multiply(part.spin);
    part.mesh.position.copy(part.from).lerp(round, out).lerp(to, on);
    part.mesh.quaternion.copy(own).slerp(turn, Math.min(1, on * 1.15));
    part.mesh.scale.copy(size);
  };
  const lock = (part, quiet) => {
    if (part.on) return;
    part.on = true;
    part.bone.add(part.mesh);
    part.mesh.position.set(0, 0, 0); part.mesh.quaternion.identity(); part.mesh.scale.setScalar(1);
    if (quiet) return;
    const p = part.mesh.getWorldPosition(new Vector3()), k = part.i / parts.length;
    effects.flash(p.x, p.y, p.z + 0.5, 1.9 + k, '#ffcf8a', 110);
    effects.sparks(p.x, p.y, p.z + 0.4, 34, [6, 3, 0.9]);
    effects.chips(p.x, p.y, p.z + 0.4, 5, null, { size: 0.5, colors: ['#ffb04a', '#8d93a0'] });
    effects.smoke(p.x, p.y, p.z + 0.2, 4, 0.8, { color: [0.45, 0.42, 0.4], size: 0.8, up: 2 });
    cam.knock(0.8 + k * 0.7); cam.freeze(55);
    hear('lock', { rate: 0.86 + k * 0.3 });
    hero.flinch?.(p.x, p.z + 1, 0.35);
  };

  const slam = () => {
    if (over) return;
    jar(2.4); cam.knock(2.6); cam.freeze(90); hear('fallen', { rate: 1.15 });
    effects.crack(x, 0.2, z + 0.6, 3.6, '#ffb04a', 3200); effects.ring(x, 0.26, z + 0.5, 16, 1300); effects.flash(x, 0.6, z + 1.2, 5, '#ffd690', 120);
    effects.smoke(x, 0.4, z, 26, 3.2, { size: 2.4, up: 1.5 }); effects.chips(x, 0.3, z + 0.6, 34, null, { size: 1.4, fast: 1.5 }); effects.sparks(x, 0.5, z + 0.8, 60, [7, 3.4, 1]);
  };

  // The beat between one lock and the next gets shorter.
  const count = world.actors.get(id).wardrobe ? hero.pieces.filter(({ stage }) => stage === form).length : 1, starts = [];
  let ms = 350;
  for (let i = 0; i < count; i++) { starts.push(ms); ms += Math.max(300, 820 - i * 95); }
  /** How much bigger than a horse this stage is, for the camera. Only he grows enough to notice. */
  hero.wear(form); const scale = id === 'boxer' ? hero.height / 3.57 : 1;
  // The camera goes in on wherever the new iron is.
  const focus = new Vector3(), bones = hero.pieces.filter(({ stage }) => stage === form).map(({ bone }) => hero.root.worldToLocal(bone.getWorldPosition(new Vector3())));
  hero.root.updateWorldMatrix(true, true);
  bones.forEach((p) => focus.addScaledVector(p, 1 / bones.length));
  hero.wear(form - 1);
  /** A view meant for Boxer, brought in and down for somebody smaller. */
  const fit = ({ from, at, ...view }) => {
    const own = Object.fromEntries(Object.entries(view).map(([key, v]) => [key, key === 'see' || key === 'tall' ? v * big : v]));
    return { ...own, ...(at && { at: [at[0], at[1] * big, at[2]] }), ...(from && { from: fit(from) }) };
  };
  const FLY = 420, locking = ms + FLY + 250;

  return {
    shots: [
      ...(first ? [{ ms: 3200, view: { at: [RELIC[0] + 0.3, 2.9, RELIC[2]], see: 4.6, tall: 6, turn: 16, tilt: 89, fov: 36, from: { turn: 4, see: 6 } }, start: () => { home(); screen.music(0.15); hear('dream', { rate: 0.8 }); }, step: (t) => { relic.shine(1 + t * 1.6); blaze(0.75 + t * 0.6); }, cues: [[1400, () => effects.motes(RELIC[0], 2, RELIC[2], 40)]] }] : []),
      { ms: 1700, view: fit({ at: [x, 2.5, z], see: 2.6, tall: 4.4, turn: 8, tilt: 93, fov: 34, from: { see: 3.2, tall: 5.2 } }),
        start: () => { home(); for (const [who, [ax, az, facing]] of Object.entries(aside)) { const other = actors.get(who); other.root.position.set(ax, 0.16, az); other.turn = other.wanted = facing; } acting.look(id, null); acting.pose(id, 'tower'); lamp.position.set(x + 1.9, 3.9, z + 2.8); sky.power(0.45); embers.emissiveIntensity = burn * 0.4; screen.music(0.15); if (!opened) hear('tear', { rate: 1.2 }); },
        step: (t) => { blaze(1 + t * 0.4); if (!opened) sky.open(t); }, cues: [[1450, () => { const p = hero.root.position; effects.flash(p.x, 2.4 * big, p.z + 0.8, 11 * big, '#ffd690', 420); hear('whoosh', { rate: 0.6 }); }]], end: () => { home(); undress(); sky.open(1); } },
      { ms: 4600, view: fit({ at: [x, 2.7, z], see: 5, tall: 6, turn: -16, tilt: 92, fov: 40, from: { turn: 38, tilt: 86, see: 6.4 }, eased: true }),
        start: () => { jar(0.6); relic.shine(0.3); hear('chain', { rate: 0.8 }); effects.ring(x, 0.24, z, 5, 800); }, step: (t) => { if (!opened) for (let i = 0; i < sky.count; i++) sky.frame(i, clamp(t * 2.6 - i * 0.9)); parts.forEach((part) => fly(part, t * 4.6, ease(clamp(t * 2.2 - part.i * 0.09)), 0)); },
        cues: [[1200, () => hear('chain', { rate: 1.1 })], [2600, () => hear('chain', { rate: 0.95 })]], end: () => { for (let i = 0; i < sky.count; i++) sky.frame(i, 1); parts.forEach((part) => fly(part, 4.6, 1, 0)); } },
      { ms: locking, view: fit({ at: [x + focus.x * 0.7, (0.5 + focus.y * 0.85) / big, z], see: form === 1 ? 2.3 : 3, tall: (form === 1 ? 3.3 : 4.4) * scale, turn: 24, tilt: 93, fov: 36, from: { at: [x, 2.65, z], turn: -16, see: 4.2, tall: 5 } }),
        step: (t) => parts.forEach((part, i) => { const k = clamp((t * locking - starts[i]) / FLY); fly(part, 4.6 + (t * locking) / 1000, 1, k ** 3); if (k === 1) lock(part); }), end: () => parts.forEach((part) => lock(part, true)) },
      // Dead iron. For a moment it looks as if that was all it was.
      { ms: 1900, view: fit({ at: [x, 2.7, z], see: 3.6, tall: 5.4 * scale, turn: 4, tilt: 92, fov: 38 }), start: () => { screen.music(0); screen.shade('#000', 0.5, 350); acting.pose(id, 'slump'); sky.power(0.25); hear('turn', { rate: 0.5 }); }, step: (t) => { hero.kindle(0.12 * (1 - t)); blaze(0.5 * (1 - t)); }, end: () => sky.power(0.25) },
      { ms: 4200, view: fit({ at: [x, 3, z], see: 5.4, tall: 7 * scale, turn: 0, tilt: 95, fov: 44, from: { see: 3.4, tall: 5 * scale }, eased: true }),
        start: () => { screen.shade('#000', 0, 120); hear('kindle'); acting.pose(id, 'tower'); acting.deed(id, 'stamp'); },
        step: (t) => { lit = t < 0.08 ? t / 0.08 * 2.6 : 1 + 1.6 * (1 - ease(clamp((t - 0.08) / 0.7))); hero.kindle(lit); hero.root.scale.setScalar(small + (1 - small) * ease(clamp(t * 2.4))); sky.power(0.25 + 0.6 * ease(clamp(t * 3))); embers.emissiveIntensity = burn * (0.4 + 0.3 * t); blaze(1.6 - t * 0.5); },
        cues: [[240, () => { surge(1500, 0.6); jar(1.6); cam.knock(1.8); effects.ring(x, 0.3, z, 8, 800, '#fff0c4'); effects.sparks(x, 3, z, 70, [7, 3.4, 1]); screen.music(1); Object.keys(aside).forEach((who) => acting.deed(who, 'recoil')); }],
          // And the first thing he does with it.
          [1250, () => { acting.pose(id, 'easy'); hero.strike(false, { power: 1.5 }).then(slam); }]],
        end: () => { hero.kindle(1); hero.root.scale.setScalar(1); sky.power(0.85); acting.pose(id, 'tower'); } },
      { ms: 6200, card: [ROSTER[hero.kind].name, name], view: fit({ at: [x, 2.9 * scale, z], see: 3.5 * scale, tall: 5.6 * scale, turn: 0, tilt: 97, fov: 48, from: { see: 3 * scale, tall: 5 * scale, turn: 14 } }),
        start: () => { for (const s of [0, 900, 1900, 3000, 4100]) world.wait(s).then(() => effects.motes(x, 0.8, z - 2.2, 26)); }, step: (t) => blaze(1.2 - t * 0.2), end: () => screen.card(null) },
    ],
    done() {
      over = true;
      if (back) for (const [who, ax, az, facing] of stood) { const other = actors.get(who); other.root.position.set(ax, 0.16, az); other.turn = other.wanted = facing; }
      embers.emissiveIntensity = burn;
      hero.wear(form); hero.kindle(1); hero.root.scale.setScalar(1);
      acting.pose(id, 'easy'); relic.shine(0.35); blaze(0.7);
    },
  };
}

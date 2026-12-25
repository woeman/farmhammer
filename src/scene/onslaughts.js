// How each hero attacks, beyond a plain swing. The rules have already decided what the blow does: this only makes it worth watching.
//
// Every attack grows with the hero. `might` goes from 0, a farm animal with dust and muscle and no fire at all, to 1, the whole machine.
// `epic` is true for a blow that ends something: it goes higher, slows down, and shows more of itself.
//
// Each attack in ATTACKS resolves as the blow lands, and the hero gets their balance back by themselves afterwards.
// To add one, move the hero with a.pose(), hang a ribbon on a weapon with a.trail(), and call a.hit() at the moment of contact.
import { Color, Vector3 } from '../../vendor/three.js';
import { weigh } from './blows.js';
import { sideOn } from './camerawork.js';
import { SIGILS } from './sigils.js';

const ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3, dive = (t) => t ** 2.2, arc = (t) => Math.sin(Math.PI * t), mix = (a, b, k) => a + (b - a) * k;
/** What a blow looks like before there is any iron in it. */
const DUST = '#e6d3ae', STRAW = ['#d8b868', '#b8944c', '#8a6a44', '#5b4a3a'], WHITE = ['#ffffff', '#f2ecd8', '#dfe4ff'];

/** From 0 to 1: how much of the machine a hero is by now. Whoever has no stages is all of it. */
export const mightOf = ({ form, full }) => (full ? Math.min(1, (form ?? full) / full) : 1);

export function createOnslaughts({ tween, effects, cam, blows, hear, chest }) {
  const wait = (ms) => tween(ms, () => {});

  /** Everything an attack needs to know and do. */
  function prepare(actor, other, event, { ends, last }) {
    const from = chest(actor), to = chest(other), gap = Math.hypot(to.x - from.x, to.z - from.z) || 1, f = { x: (to.x - from.x) / gap, z: (to.z - from.z) / gap };
    const might = mightOf(actor), iron = might > 0.15, hot = might >= 0.35, epic = Boolean(event.heavy || ends || last), hue = iron ? SIGILS[actor.kind].hue : DUST;
    const blow = { ...weigh({ kind: actor.kind, far: gap > 2.6, amount: event.amount, heavy: event.heavy, ends, last, ours: true }), color: hue };
    const warm = new Color(hue), glow = [warm.r * 4.4, warm.g * 4.4, warm.b * 4.4], flame = [0.5 + warm.r * 2.1, 0.12 + warm.g * 1.5, warm.b * 0.9], { lean, root } = actor;
    const a = {
      actor, other, event, from, to, gap, f, might, iron, hot, epic, ends, last, hue, blow, glow, flame,
      /** Puts the body `ahead` of where it stands, `up` off the ground and `aside`, tipped forward by `pitch` and over by `roll`. */
      pose(ahead = 0, up = 0, pitch = 0, aside = 0, roll = 0) {
        lean.position.set(f.x * ahead + f.z * aside, up, f.z * ahead - f.x * aside);
        lean.rotation.x = pitch; lean.rotation.z = roll;
      },
      /** Moves a machine part that has a joint of its own. A pair moves as mirror images. Does nothing for a hero who has not got it yet. */
      limb(name, x = 0, y = 0, z = 0) {
        const { joints } = actor;
        joints[name]?.rotation.set(x, y, z);
        joints[`${name}-right`]?.rotation.set(x, y, z);
        joints[`${name}-left`]?.rotation.set(x, -y, -z);
      },
      /** Turns them right round, from the way they face the other. */
      turn(by) { actor.turn = actor.wanted = facing + by; },
      /** Where the body is now. */
      at: (up = 1) => new Vector3(root.position.x + lean.position.x, root.position.y + lean.position.y + up, root.position.z + lean.position.z),
      /** A ribbon behind two points on something the hero carries. Call what it returns every frame, and end() on it at the end. */
      trail(thing, base, tip, color = hue, ms = 240, k = 1.8) {
        const line = effects.trail(color, ms, k), p = new Vector3(), q = new Vector3();
        const step = () => { thing.updateWorldMatrix(true, false); line.add(p.copy(base).applyMatrix4(thing.matrixWorld), q.copy(tip).applyMatrix4(thing.matrixWorld)); return q; };
        step.end = line.end;
        return step;
      },
      /** The camera comes round low beside them and rides along. `see` is how many metres it takes in. */
      watch(see = 8.4, tilt = 50, { into = 300, hold = 420, away = 480, most = 30, up = 1.2 } = {}) {
        const turn = sideOn(from, to, most), spot = { x: mix(from.x, to.x, 0.34), z: mix(from.z, to.z, 0.34) };
        cam.shot(() => {
          // On whoever strikes at first, and over to where it lands.
          const k = a.landed ? (gap > 2.6 ? 0.5 : 0.62) : 0.36;
          if (!(a.landed && last)) { spot.x += (mix(from.x + lean.position.x * 0.8, to.x, k) - spot.x) * 0.14; spot.z += (mix(from.z + lean.position.z * 0.8, to.z, k) - spot.z) * 0.14; }
          if (a.landed && last) { spot.x += (other.root.position.x - spot.x) * 0.06; spot.z += (other.root.position.z - spot.z) * 0.06; }
          return { x: spot.x, y: up + lean.position.y * 0.6, z: spot.z, see: Math.max(see, gap * 1.2 + 3), turn, tilt };
        }, { into, hold: last ? 2300 : hold, out: last ? 700 : away });
      },
      /** The moment it lands. Everybody who is finished by it goes up in the air; the rest are rocked by it. */
      hit({ power = 1, high = 1, first = true, ...more } = {}) {
        a.landed = true;
        blows.land({ ...blow, ...more, ...(!iron && { ground: false }) }, from, to);
        if (!iron && (more.ground ?? blow.ground)) { effects.crack(to.x, 0.21, to.z, 1.2, '#2c2018', 1300); effects.smoke(to.x, 0.3, to.z, 10, 2); }
        if (hot && first) effects.fire(to.x, to.y - 0.2, to.z, Math.round(6 + might * 10), { wide: 2.2, up: 1.9, size: 0.9 + might * 0.35, color: flame });
        if (epic) effects.rays(to.x, to.y, to.z, 5.5 + might * 2, hue, last ? 80 : 150);
        if (ends && other.bones && !other.wheels && other.side !== 'fold') {
          const spins = high > 1.25 && other.phase % 3 === 0 ? 2 : 1;
          other.launch(from.x, from.z, { high: (0.7 + might * 1.15) * high, spins, far: 0.45 + might * 0.35, ms: 460 + might * 260 * high, landed: ({ x, z }) => { effects.smoke(x, 0.3, z, 8, 1.4); effects.chips(x, 0.3, z, 6); cam.knock(0.6); hear('step', { rate: 0.7 }); } });
        } else other.flinch(from.x, from.z, (0.7 + blow.weight * 0.45) * power);
      },
      /** Gets their balance back, from wherever they are now. */
      async settle(held = 110, ms = 340, also = () => {}) {
        const p = lean.position.clone(), { x, z } = lean.rotation, arm = actor.bones?.arm.rotation.x ?? 0, body = actor.bones?.body.rotation.y ?? 0, bow = { ...actor.bow }, joints = Object.values(actor.joints).map((joint) => [joint.rotation, joint.rotation.x, joint.rotation.y, joint.rotation.z]);
        await wait(held);
        await tween(ms, (t) => {
          const k = 1 - ease(t);
          lean.position.set(p.x * k, p.y * k + arc(t) * 0.1, p.z * k);
          lean.rotation.x = x * k; lean.rotation.z = z * k;
          if (actor.bones) { actor.bones.arm.rotation.x = arm * k; actor.bones.body.rotation.y = body * k; actor.step(arc(t) * 0.7); }
          for (const key of Object.keys(bow)) actor.bow[key] = bow[key] * k;
          for (const [turn, rx, ry, rz] of joints) turn.set(rx * k, ry * k, rz * k);
          also(k, t);
        });
        actor.pickUpTool();
        actor.grasp?.(0);
        actor.kindle(1);
        lean.scale.setScalar(1);
      },
      squash(k) { lean.scale.set(1 + k * 0.5, 1 - k, 1 + k * 0.5); },
    };
    const facing = Math.atan2(f.x, f.z);
    return a;
  }

  /** The ground splits from the foot of a blow and runs on past whoever took it, with fire coming up behind. */
  function fissure({ to, f, might, hue, flame, epic }, steps, wide = 1) {
    for (let i = 0; i < steps; i++) wait(i * 52).then(() => {
      const far = 0.35 + i * 0.72, off = (i % 2 ? 1 : -1) * 0.2, x = to.x + f.x * far + f.z * off, z = to.z + f.z * far - f.x * off, less = 1 - i / (steps + 2);
      effects.crack(x, 0.21, z, (0.75 + might * 0.5) * less * wide, hue, 1500);
      effects.gout(x, 0.15, z, { high: (1.3 + might * 2) * (0.55 + less * 0.5) * (epic ? 1.25 : 1), wide: 0.75 + might * 0.45, color: hue, ms: 420 + might * 180, tip: off * 0.5 });
      effects.chips(x, 0.3, z, 4, f, { size: 1 + might * 0.5 });
      if (i % 2) effects.fire(x, 0.5, z, 4, { wide: 0.7, up: 2.4, color: flame });
      if (i) cam.knock(0.55 * less);
    });
  }

  const V = (x, y, z) => new Vector3(x, y, z);

  const ATTACKS = {
    /** Boxer jumps, with a hammer the size of a church, and comes down. */
    async boxer(a) {
      const { actor, to, f, might, hot, iron, epic, flame } = a, high = (epic ? 0.9 : 0.35) + might * (epic ? 1.25 : 0.8), back = 0.5 + might * 0.15;
      const line = a.trail(actor.arm, V(0, actor.form < 2 ? 1.7 : 3, 0), V(0, actor.form < 2 ? 2.4 : 3.9, 0), a.hue, 170 + might * 70, iron ? 1.15 : 0.2);
      a.watch(epic ? 6.6 + might * 2.4 : 7.2 + might * 1.6, epic ? 65 : 52, { hold: epic ? 1050 : 620, up: 1.4 + might * 0.7 });
      await tween(epic ? 330 : 250, (t) => { // Down on his haunches, and the hammer goes back.
        const k = ease(t);
        actor.overhead(-k, true); a.pose(-back * k, -0.16 * k, -0.06 * k); a.squash(0.05 * k);
        a.limb('buttress', -0.7 * k, 0, 0.75 * k); a.limb('talon', -0.5 * k);
        actor.kindle(1 + k * might * 1.6);
        if (hot && t > 0.25) { const p = line(); effects.gather(p.x, p.y - 0.5, p.z, 2, a.glow, 1.7); }
      });
      a.squash(0);
      hear('whoosh', { rate: 0.85 - might * 0.2 });
      const start = a.at(0);
      effects.smoke(start.x, 0.3, start.z, Math.round(5 + might * 6), 1.3);
      if (hot) for (const s of [-1, 1]) effects.gout(start.x + f.z * s * 0.35, 0.1, start.z - f.x * s * 0.35, { high: 1.6 + might, wide: 0.6, color: a.hue, ms: 340, tip: s * 0.25 });
      if (epic && might > 0) wait(190).then(() => cam.slow(0.35, 150));
      await tween(epic ? 330 : 240, (t) => { // Up.
        actor.overhead(-1, true); a.pose(mix(-back, 0.05, t), high * Math.sin((Math.PI / 2) * t) - 0.16 * (1 - t), -0.06 - 0.06 * arc(t));
        const p = line(); if (hot) { effects.fire(p.x, p.y - 0.4, p.z, 1, { size: 0.8, color: flame }); const b = a.at(2.4); effects.fire(b.x - f.x * 0.7, b.y, b.z - f.z * 0.7, 1, { up: -1.4, size: 0.9 + might * 0.4, color: flame }); }
      });
      wait(20).then(() => hear('heavy', { rate: 1.08 - might * 0.24 }));
      await tween(130, (t) => { // And down.
        const k = dive(t);
        actor.overhead(mix(-1, 1, k), true); a.pose(mix(0.05, 0.3, k), high * (1 - k), mix(-0.06, 0.24, k));
        a.limb('buttress', mix(-0.7, 0.8, k), 0, mix(0.75, 0.1, k)); a.limb('talon', mix(-0.5, 0.35, k));
        const p = line(); if (hot) effects.fire(p.x, p.y, p.z, 2, { size: 1, up: 0.6, color: flame });
      });
      line.end();
      a.hit({ power: 1.25, high: 1.1, ground: true, weight: a.blow.weight + might * 0.5, debris: Math.round(a.blow.debris * (1 + might * 0.6)) });
      effects.wave(to.x, 0.15, to.z, 1.7 + might * 1.9, 380 + might * 160, a.hue, iron ? 0.5 + might * 0.9 : 0.25);
      effects.smoke(to.x, 0.35, to.z, Math.round(6 + might * 10), 2.4, { size: 1.3 + might * 0.6, thick: 0.6 });
      if (!iron) effects.chips(to.x, 0.5, to.z, 12, f, { colors: STRAW });
      if (hot) fissure(a, epic ? 3 + Math.round(might * 4) : 1 + Math.round(might * 2));
      if (might === 1) for (let i = 0; i < 5; i++) { const angle = (i / 5) * Math.PI * 2 + 0.4; effects.gout(to.x + Math.cos(angle) * 1.15, 0.1, to.z + Math.sin(angle) * 0.8, { high: epic ? 2.8 : 1.6, wide: 0.7, color: a.hue, ms: 460, after: 40 + i * 24, tip: -Math.cos(angle) * 0.3 }); }
      a.settle(epic ? 240 : 150, 420, (k) => { if (k > 0) actor.overhead(k, false); actor.kindle(1 + k * might * 1.6); });
    },

    /** Nettle takes a run at it, goes in under, and throws her head up. */
    async nettle(a) {
      const { actor, from, to, f, might, hot, iron, epic, event, flame } = a, { bow } = actor, back = event.heavy ? 0.25 : 0.95 + might * 0.45;
      const line = a.trail(actor.bones.head, V(0, 0.15, 0.1), V(0, 0.75, 0.42), a.hue, 260, iron ? 1.8 : 0.4);
      a.watch(epic ? 6.8 : 7.2, epic ? 60 : 50, { hold: epic ? 1000 : 560 });
      await tween(event.heavy ? 120 : 250, (t) => { const k = ease(t); a.pose(-back * k, arc(t) * 0.22, 0.2 * k); bow.nod = 0.55 * k; actor.step(-t * 4, 1.2); });
      if (!event.heavy) { // One scrape of the hoof.
        const p = a.at(0.3);
        effects.chips(p.x, 0.35, p.z, 7, { x: -f.x, z: -f.z }); effects.smoke(p.x, 0.3, p.z, 5, 1.2);
        if (iron) effects.sparks(p.x, 0.35, p.z, 12, a.glow);
        actor.kindle(1 + might * 1.3);
        await tween(130, (t) => { a.pose(-back, 0, 0.2 + arc(t) * 0.14); actor.step(t * 7, 1.6); });
      }
      hear('whoosh', { rate: 1.05 });
      await tween(170, (t) => { // In.
        const k = dive(t), far = mix(-back, 0.85, k);
        a.pose(far, arc(t) * 0.12, mix(0.2, 0.62, k)); bow.nod = 0.55 + 0.25 * k; actor.step(t * 13, 1.8); line();
        const p = a.at(0.3);
        effects.smoke(p.x, 0.3, p.z, 1, 0.8);
        if (iron) effects.sparks(p.x, 0.3, p.z, 3, a.glow);
        if (hot) effects.fire(p.x - f.x * 0.3, 0.4, p.z - f.z * 0.3, 2, { size: 0.85 + might * 0.3, up: 1.3, color: flame });
      });
      hear('hit', { rate: 0.92 - might * 0.12 });
      a.hit({ power: 1.3, high: 1.5, debris: a.blow.debris + 6 });
      effects.slash(to.x, to.y + 0.25, to.z, Math.PI / 2 - 0.35 * Math.sign(f.x || 1), 1.9 + might * 1.5, a.hue, 260);
      if (iron) effects.wave(to.x, 0.3, to.z, 1 + might * 1.1, 320, a.hue, 0.5 + might * 0.6);
      if (hot) { effects.gout(to.x, 0.1, to.z, { high: 2 + might * 2.2, wide: 1 + might * 0.4, color: a.hue, ms: 520 }); effects.crack(to.x, 0.21, to.z, 0.9 + might * 0.6, a.hue); }
      // Up she goes, onto her back legs, and holds it there.
      tween(150, (t) => { const k = out(t); a.pose(0.85, 0.42 * k * (0.6 + might * 0.6), mix(0.62, -0.42, k)); bow.nod = mix(0.8, -0.55, k); actor.bones.arm.rotation.x = -0.7 * k; line(); })
        .then(() => { line.end(); return a.settle(epic ? 260 : 100, 380); }).then(() => { const p = from; effects.smoke(p.x, 0.3, p.z, 3, 0.8); });
    },

    /** Quill plants himself, and the rivets go in one after another. The last one is not a rivet any more. */
    async quill(a) {
      const { actor, to, f, might, iron, epic, hot } = a, shots = epic ? 3 + Math.round(might * 3) : 1 + Math.round(might * 2), tip = V(0, 0, 0.62);
      const muzzle = () => { actor.arm.updateWorldMatrix(true, false); const p = tip.clone().applyMatrix4(actor.arm.matrixWorld); return p.distanceTo(a.at(1)) < 2 ? p : a.at(1).add(V(f.x * 0.9, 0, f.z * 0.9)); };
      a.watch(epic ? 7.4 : 8.2, epic ? 56 : 44, { hold: epic ? 1150 : 650, most: 24 });
      if (iron) hear('rivets', { rate: 1.5 });
      await tween(epic ? 340 : 200, (t) => { // Feet apart, wings out, and it winds up.
        const k = ease(t);
        a.pose(-0.12 * k, -0.1 * k, 0.1 * k); a.squash(0.04 * k); actor.step(0.5 * k); a.limb('wing', 0, 0.2 * k, 0.75 * k); actor.kindle(1 + k * might * 1.8);
        if (iron && t > 0.15) { const p = muzzle(); effects.gather(p.x, p.y, p.z, 2, a.glow, 0.9 + might * 0.7); }
      });
      for (let i = 0; i < shots; i++) {
        const p = muzzle(), q = to.clone().add(V((Math.random() - 0.5) * 0.55, (Math.random() - 0.4) * 0.7, (Math.random() - 0.5) * 0.3)), side = i % 2 ? 1 : -1;
        hear('shot', { rate: 1.18 + i * 0.05 });
        effects.flash(p.x, p.y, p.z, 1.1 + might * 0.9, a.hue, 70);
        effects.smoke(p.x, p.y, p.z, 2, 0.4, { color: [0.36, 0.38, 0.38], up: 0.8, thick: 0.35 });
        effects.chips(p.x - f.x * 0.5, p.y, p.z - f.z * 0.5, 1, { x: f.z * side, z: -f.x * side }, { colors: ['#e8c25a', '#c89a3a'], size: 0.8, fast: 0.9 }); // The brass comes out.
        cam.knock(0.32 + might * 0.2, f);
        tween(95, (t) => a.pose(-0.12 - arc(t) * 0.16, -0.1 + arc(t) * 0.05, 0.1 - arc(t) * 0.24));
        effects.bolt(p, q, a.hue, 85).then(() => { effects.flash(q.x, q.y, q.z, 0.9 + might * 0.4, a.hue); effects.sparks(q.x, q.y, q.z, 7, a.glow); a.other.lean.rotation.z = side * 0.12; });
        await wait(epic ? 78 : 92);
      }
      const big = might >= 0.5;
      if (epic) { // A breath. Everything it has goes into the last.
        await tween(250, (t) => { a.pose(-0.12, -0.1, 0.1 + 0.08 * t); actor.kindle(1 + might * (1.8 + t)); const p = muzzle(); effects.gather(p.x, p.y, p.z, 3, a.glow, 1.8); });
      } else await wait(60);
      const p = muzzle(), past = to.clone().add(V(f.x * (big ? 2.6 : 0), 0, f.z * (big ? 2.6 : 0)));
      hear('shot', { rate: 0.75 - might * 0.12 });
      if (might > 0.4) hear('heavy', { rate: 1.25 });
      effects.flash(p.x, p.y, p.z, 1.9 + might * 1.5, a.hue, 110);
      if (hot) effects.fire(p.x + f.x * 0.3, p.y, p.z + f.z * 0.3, 8, { wide: 1.3, up: 0.7, color: a.flame });
      if (big) { effects.beam(p, past, a.hue, 0.08 + might * (epic ? 0.13 : 0.06), epic ? 330 : 220); effects.ring(p.x, 0.25, p.z, 1.6, 300, a.hue); }
      else await effects.bolt(p, to, a.hue, 100);
      a.other.lean.rotation.z = 0;
      a.hit({ power: 1.1, high: 0.8, sound: null });
      if (big) for (const [i, s] of [-1, 1, 0].entries()) effects.gout(to.x + f.x * (0.5 + i * 0.5) + f.z * s * 0.3, 0.1, to.z + f.z * (0.5 + i * 0.5) - f.x * s * 0.3, { high: 1.2 + might * (epic ? 1.7 : 0.7), wide: 0.8, color: a.hue, ms: 430, after: i * 60, tip: s * 0.2 });
      const kick = 0.3 + might * (epic ? 0.65 : 0.25); // It moves him more than it moves them.
      tween(140, (t) => { a.pose(-0.12 - kick * out(t), arc(t) * 0.18, mix(0.1, -0.34, out(t))); a.squash(0); a.limb('wing', 0, 0.2 - 0.6 * out(t), 0.75 - 0.5 * out(t)); })
        .then(() => { const q = a.at(0); effects.smoke(q.x, 0.3, q.z, 6, 1.1); return a.settle(110, 340); });
    },

    /** Tallow swings the lamp right round herself, and lets them have the light. */
    async tallow(a) {
      const { actor, to, f, might, hot, iron, epic, flame } = a, rounds = epic && iron ? 2 : 1, lamp = a.lamp;
      const line = effects.trail(a.hue, 340, iron ? 2 : 0.4), centre = V(0, 0, 0), base = V(0, 0, 0);
      a.watch(epic ? 7.6 : 9.2, epic ? 57 : 47, { hold: epic ? 1150 : 700 });
      const swing = (angle, up) => { // The light really goes round, at arm's length.
        const p = a.at(up), turn = Math.atan2(f.x, f.z) + angle, far = 1.25 + might * 0.35;
        centre.set(p.x + Math.sin(turn) * far, p.y, p.z + Math.cos(turn) * far); base.set(p.x + Math.sin(turn) * far * 0.45, p.y - 0.1, p.z + Math.cos(turn) * far * 0.45);
        line.add(base, centre);
        if (hot) effects.fire(centre.x, centre.y, centre.z, 1, { size: 0.75 + might * 0.35, up: 0.9, color: flame });
        else if (iron) effects.motes(centre.x, centre.y - 0.2, centre.z, 1, a.glow);
      };
      await tween(210, (t) => { const k = ease(t); a.turn(-1.1 * k); a.pose(-0.2 * k, -0.08 * k, -0.08 * k, 0, 0.06 * k); a.limb('crook', -0.45 * k); actor.kindle(1 + k * might * 1.5); });
      hear('whoosh', { rate: 0.95 });
      if (rounds > 1) wait(260).then(() => hear('whoosh', { rate: 1.15 }));
      const all = Math.PI * 2 * rounds + 1.1;
      await tween(rounds > 1 ? 560 : 340, (t) => {
        const k = t * t * (1.6 - 0.6 * t), angle = -1.1 + all * k;
        a.turn(angle); a.pose(mix(-0.2, 0.5, k), arc(t) * (0.25 + might * 0.5), 0.1 * k, 0, Math.sin(angle) * 0.1); a.limb('crook', mix(-0.45, 0.6, k)); actor.step(angle * 1.4, 1.1);
        swing(angle, mix(0.9, 1.25, k));
      });
      line.end();
      hear(iron ? 'heavy' : 'hit', { rate: 1.2 - might * 0.15 });
      a.hit({ power: 1.15, high: 1, debris: a.blow.debris + 4 });
      effects.slash(to.x, to.y, to.z, 0.12, 2.1 + might * 1.5, a.hue, 240);
      if (iron) effects.wave(to.x, 0.2, to.z, 1.2 + might * 1.6, 420, a.hue, 0.5 + might * 0.8);
      if (hot) { const n = epic ? 8 : 4; for (let i = 0; i < n; i++) { const angle = (i / n) * Math.PI * 2; effects.gout(to.x + Math.sin(angle) * 0.85, 0.1, to.z + Math.cos(angle) * 0.6, { high: 1.3 + might * (epic ? 1.9 : 0.8), wide: 1.05, color: a.hue, ms: 560, after: i * 26 }); } }
      if (lamp) { const p = lamp(); effects.flash(p.x, p.y, p.z, 1.2 + might, a.hue, 120); }
      a.settle(epic ? 200 : 100, 360, (_, t) => { if (t === 1) a.turn(0); });
    },

    /** Pockets goes through them. Then he goes through them again on the way home. */
    async pockets(a) {
      const { actor, to, f, might, iron, epic, hot } = a, cuts = epic ? 2 + Math.round(might * 2) : 1 + Math.round(might), past = a.gap + 0.95, tilt = [0.55, -0.6, 0.1, -1.15];
      const color = iron ? a.hue : DUST;
      a.watch(epic ? 6.8 : 7, epic ? 59 : 48, { hold: epic ? 1000 : 640 });
      await tween(170, (t) => { const k = ease(t); a.pose(-0.35 * k, -0.12 * k, 0.32 * k); a.squash(0.16 * k); a.limb('arms', -0.8 * k, 0, 0.6 * k); actor.kindle(1 + k * might * 1.5); });
      a.squash(0);
      let here = -0.35;
      for (let i = 0; i < cuts; i++) {
        const there = i === cuts - 1 && cuts > 1 ? 0.55 : i % 2 ? 0.1 : past, line = effects.trail(color, 210, iron ? 1.7 : 0.4), go = Math.sign(there - here), p0 = a.at(0);
        const side = (i % 2 ? -1 : 1) * 0.32, final = i === cuts - 1, was = here;
        a.turn(go > 0 ? 0 : Math.PI);
        hear('whoosh', { rate: 1.35 + i * 0.12 });
        effects.smoke(p0.x, 0.3, p0.z, 5, 0.9, iron ? { color: [0.17, 0.24, 0.07], thick: 0.6 } : {});
        await tween(105, (t) => {
          const k = ease(t);
          a.pose(mix(was, there, k), 0.12 + arc(t) * (0.2 + (epic ? 0.35 * (i % 2) : 0)), 0.5, arc(t) * side, side * 1.2); actor.step(t * 12, 1.8); actor.bones.arm.rotation.x = -1.7 * arc(t); a.limb('arms', mix(-0.8, 0.9, k), 0, mix(0.6, -0.15, k));
          const p = a.at(0.7), q = a.at(1.35); line.add(p, q);
          if (iron) effects.motes(p.x, p.y, p.z, 1, a.glow);
        });
        here = there; line.end();
        effects.slash(to.x, to.y + (i % 2) * 0.12, to.z, tilt[i % 4], 2 + might * 1.1, color, 230);
        effects.sparks(to.x, to.y, to.z, 8, a.glow);
        if (!final) { hear('snip', { rate: 1.2 + i * 0.1 }); a.other.lean.rotation.z = side * 0.35; cam.knock(0.5); await wait(55); }
      }
      a.other.lean.rotation.z = 0;
      if (epic) await wait(120); // He is already looking the other way.
      hear('snip', { rate: 0.95 }); hear('hit', { rate: 0.95 });
      a.hit({ power: 1, high: 1 });
      if (cuts > 1) { for (let i = 0; i < 2; i++) effects.slash(to.x, to.y, to.z, tilt[i], 2.3 + might * 1.1, color, 170 + i * 30); }
      effects.chips(to.x, to.y, to.z, 5, f, { colors: ['#e8c25a', '#f0d890'], size: 0.8, fast: 1.3 });
      if (hot) effects.wave(to.x, 0.2, to.z, 1 + might, 340, color, 0.6);
      a.turn(0);
      if (cuts === 1) tween(190, (t) => { a.pose(mix(past, 0, ease(t)), arc(t) * 0.75, spinOver(t), 0, 0); }).then(() => a.settle(0, 120)); // Over their head and home.
      else a.settle(110, 300);
    },

    /** Clarion goes up out of the picture, and comes back down with the morning behind him. */
    async clarion(a) {
      const { actor, to, f, might, iron, epic, hot, flame } = a, high = 1.1 + might * (epic ? 2.1 : 1.1), claws = 1 + Math.round(might * 2);
      const line = a.trail(actor.lean, V(-0.75, 1.1, -0.2), V(0.75, 1.1, -0.2), a.hue, 300, iron ? 1.2 : 0.3);
      a.watch(epic ? 8 : 7.8, epic ? 60 : 50, { hold: epic ? 1050 : 700, up: 1.3 });
      await tween(170, (t) => { const k = ease(t); a.pose(-0.25 * k, -0.12 * k, 0.2 * k); a.squash(0.15 * k); a.limb('tail', 0.35 * k); actor.kindle(1 + k * might * 1.6); });
      a.squash(0);
      const s = a.at(0);
      effects.smoke(s.x, 0.3, s.z, 7, 1.4);
      effects.chips(s.x, 0.6, s.z, 7, null, { colors: iron ? ['#ffcf70', '#b8652a', '#f0d890'] : ['#d8b08a', '#8a4a2a', '#efe2c8'], size: 0.9, fast: 0.8 }); // Feathers.
      hear('whoosh', { rate: 1.15 });
      await tween(epic ? 340 : 260, (t) => { a.pose(mix(-0.25, -0.1, t), high * Math.sin((Math.PI / 2) * t), mix(0.2, -0.45, t)); a.limb('tail', mix(0.35, -0.6, t)); actor.bones.arm.rotation.x = -1.7 * Math.abs(Math.sin(t * 9)); actor.step(t * 7, 1.3); });
      if (epic && iron) { // The sun comes up behind him.
        hear('crow', { rate: 1.25 });
        const p = a.at(1.3);
        effects.rays(p.x, p.y, p.z - 0.6, 5.5 + might * 2, a.hue, 420); effects.flash(p.x, p.y, p.z - 0.4, 1.5 + might * 0.5, a.hue, 200);
        await tween(230, (t) => { a.pose(-0.1, high + arc(t) * 0.12, -0.45); actor.bones.arm.rotation.x = -2.1; });
      }
      await tween(epic ? 150 : 130, (t) => {
        const k = dive(t);
        a.pose(mix(-0.1, 0.95, k), mix(high, 0.55, k), mix(-0.45, -0.75, k)); a.limb('tail', mix(-0.6, 0.5, k)); actor.step(Math.PI / 2, 0.4); line();
        if (hot) { const p = a.at(1); effects.fire(p.x, p.y, p.z, 3, { size: 1 + might * 0.4, up: 0.4, color: flame }); }
      });
      line.end();
      hear('hit', { rate: 0.95 }); if (hot) hear('heavy', { rate: 1.3 });
      a.hit({ power: 1.2, high: 0.9, ground: iron });
      for (let i = 0; i < claws; i++) effects.slash(to.x + (i - (claws - 1) / 2) * 0.32, to.y + 0.1, to.z, -1.05, 2 + might * 1.1, a.hue, 250 + i * 30);
      if (iron) effects.wave(to.x, 0.2, to.z, 1.3 + might * 1.7, 440, a.hue, 0.6 + might * 0.7);
      if (hot) for (let i = 0; i < (epic ? 7 : 4); i++) { const n = epic ? 7 : 4, u = i - (n - 1) / 2; effects.gout(to.x + u * 0.22, 0.1, to.z - 0.2, { high: 2.2 + might * (epic ? 2.2 : 0.8) - Math.abs(u) * 0.3, wide: 0.85, color: a.hue, ms: 560, tip: -u * 0.3, after: Math.abs(u) * 26 }); }
      // He kicks off, goes over backwards, and lands where he began.
      const p = actor.lean.position.clone();
      wait(70).then(() => tween(330, (t) => { const k = ease(t); actor.lean.position.set(p.x * (1 - k), p.y * (1 - k) + arc(t) * 0.9, p.z * (1 - k)); actor.lean.rotation.x = -0.75 * (1 - k); actor.bones.arm.rotation.x = -2 * arc(t); })).then(() => { const q = a.at(0); effects.smoke(q.x, 0.3, q.z, 5, 1); return a.settle(0, 130); });
    },

    /** Marrow sits down, tips her head back, and it rains. */
    async marrow(a) {
      const { actor, to, f, might, iron, epic, hot } = a, shells = epic ? 2 + Math.round(might * 3) : 1 + Math.round(might);
      const gun = () => a.at(2).add(V(f.x * 0.7, 0, f.z * 0.7));
      a.watch(epic ? 8.2 : 8.6, epic ? 54 : 44, { hold: 760 + shells * 120, most: 24 });
      await tween(epic ? 330 : 240, (t) => { const k = ease(t); a.pose(-0.15 * k, -0.2 * k, -0.2 * k); a.squash(0.06 * k); actor.bones.arm.rotation.x = -0.35 * k; actor.kindle(1 + k * might * 1.6); if (iron && t > 0.2) { const p = gun(); effects.gather(p.x, p.y, p.z, 2, a.glow, 1.2); } });
      const s = a.at(0);
      effects.smoke(s.x, 0.3, s.z, 6, 1.4);
      const falls = [];
      for (let i = 0; i < shells; i++) {
        const p = gun(), final = i === shells - 1, angle = i * 2.4, q = V(to.x + (final ? 0 : Math.cos(angle) * 1.05), final ? to.y : 0.3, to.z + (final ? 0 : Math.sin(angle) * 0.85)), kick = 0.24 + might * 0.2;
        hear('shot', { rate: 0.85 - might * 0.15 + i * 0.03 });
        effects.flash(p.x, p.y, p.z, 1.1 + might * 0.5, a.hue, 90);
        effects.smoke(p.x, p.y, p.z, 5, 0.8, { color: [0.45, 0.45, 0.48], up: 1.2, thick: 0.5, size: 1.2 });
        if (hot) effects.fire(p.x, p.y, p.z, 6, { wide: 0.9, up: 2.4, color: a.flame });
        cam.knock(0.6 + might * 0.4, f);
        tween(115, (t) => { a.pose(-0.15 - arc(t) * kick, -0.2 - arc(t) * 0.06, -0.2 - arc(t) * 0.16); });
        falls.push(effects.lob(p, q, a.hue, 480).then(() => {
          if (final) return;
          hear('splat', { rate: 1.15 + i * 0.06 });
          effects.flash(q.x, q.y + 0.2, q.z, 1.6 + might * 0.6, a.hue); effects.chips(q.x, 0.4, q.z, 9, null, { colors: WHITE, size: 1.1 }); effects.smoke(q.x, 0.4, q.z, 4, 1.2, { color: [0.62, 0.62, 0.68] });
          if (hot) effects.gout(q.x, 0.1, q.z, { high: 1.4 + might * 1.2, wide: 0.9, color: a.hue, ms: 420 });
          effects.crack(q.x, 0.21, q.z, 0.8, a.hue); cam.knock(0.7); a.other.lean.rotation.z = (i % 2 ? 1 : -1) * 0.15;
        }));
        if (!final) await wait(125);
      }
      a.settle(320, 420);
      await falls.at(-1);
      a.other.lean.rotation.z = 0;
      hear('splat'); hear('heavy', { rate: 1.1 - might * 0.15 });
      a.hit({ power: 1.25, high: 1.25, ground: true, debris: 4 });
      effects.chips(to.x, to.y, to.z, Math.round(12 + might * 16), f, { colors: WHITE, size: 1.3, fast: 1.25 });
      effects.smoke(to.x, 0.5, to.z, Math.round(8 + might * 8), 2, { color: [0.7, 0.7, 0.76], size: 1.5, up: 1.8 });
      effects.wave(to.x, 0.2, to.z, 1.5 + might * 1.8, 420, a.hue, 0.5 + might * 0.8);
      if (hot) for (let i = 0; i < 5; i++) { const angle = (i / 5) * Math.PI * 2; effects.gout(to.x + Math.cos(angle) * 0.7, 0.1, to.z + Math.sin(angle) * 0.5, { high: 1.6 + might * (epic ? 2.2 : 1), wide: 1.3, color: a.hue, ms: 520, after: i * 20, tip: -Math.cos(angle) * 0.35 }); }
    },
  };

  return {
    /** Whether this hero has an attack of their own. */
    has: (kind) => kind in ATTACKS,
    /** Plays a hero's attack. Resolves just after it lands. `ends` when it drives somebody off, `last` when it settles the battle. */
    async play(actor, other, event, { ends = false, last = false, lamp = null } = {}) {
      const a = prepare(actor, other, event, { ends, last });
      a.lamp = lamp;
      actor.faceTo(a.to.x, a.to.z);
      other.faceTo(a.from.x, a.from.z);
      await wait(70);
      await ATTACKS[actor.kind](a);
    },
  };
}

/** A whole turn over in the air. */
const spinOver = (t) => -Math.PI * 2 * ease(t);

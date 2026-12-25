// How the heroes' signature moves look. Each opens the same way: the hero's own window burns on the ground and behind
// their head like a saint's. After that no two are alike. What a move does has already been decided by the rules.
import { AdditiveBlending, CanvasTexture, Color, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, Object3D, PlaneGeometry, Sprite, SpriteMaterial, SRGBColorSpace, Vector3 } from '../../vendor/three.js';
import { spot } from '../battle/hex.js';
import { weigh } from './blows.js';
import { SIGILS, drawSigil } from './sigils.js';
import { floorAt } from './yard.js';

const WHOSE = { lean: 'boxer', warm: 'tallow', headlong: 'nettle', barricade: 'quill', braces: 'pockets', dawn: 'clarion', curdle: 'marrow' };
/** What is heard as each move begins. The sounds are in tools/audio/effects.mjs. */
export const FEAT_SOUNDS = { lean: 'bulwark', warm: 'vigil', headlong: 'stampede', barricade: 'rivets', braces: 'snip', dawn: 'crow', curdle: 'churn' };
const ease = (t) => t * t * (3 - 2 * t), out = (t) => 1 - (1 - t) ** 3, arc = (t) => Math.sin(Math.PI * t);

function paint(width, height, draw) {
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  draw(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}
/** A lancet window, glowing at its edges, for Boxer's wall. */
const lancet = (hue, glass) => paint(128, 256, (c, w, h) => {
  const shape = (m) => { c.beginPath(); c.moveTo(m, h); c.lineTo(m, 96); c.quadraticCurveTo(m + 4, 34, w / 2, m); c.quadraticCurveTo(w - m - 4, 34, w - m, 96); c.lineTo(w - m, h); };
  const fill = c.createLinearGradient(0, 0, 0, h);
  fill.addColorStop(0, `${hue}cc`); fill.addColorStop(0.4, `${glass[1]}99`); fill.addColorStop(1, `${glass[0]}22`);
  shape(8); c.fillStyle = fill; c.fill();
  c.strokeStyle = hue; c.lineWidth = 7; c.stroke();
  shape(24); c.lineWidth = 3; c.stroke();
  c.beginPath(); c.moveTo(w / 2, 60); c.lineTo(w / 2, h); for (const y of [110, 165, 220]) { c.moveTo(24, y); c.lineTo(w - 24, y); } c.stroke();
  c.beginPath(); c.arc(w / 2, 62, 15, 0, 7); c.stroke();
});
/** A shaft of light: brightest at the foot, soft at the sides. */
const shaftPaint = () => paint(64, 128, (c, w, h) => {
  const data = c.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; data.data.fill(255, i, i + 3); data.data[i + 3] = 255 * Math.sin((Math.PI * (x + 0.5)) / w) ** 2 * (y / h) ** 1.4; }
  c.putImageData(data, 0, 0);
});
/** Milk, thrown down hard. */
const spill = () => paint(256, 256, (c) => {
  c.translate(128, 128); c.fillStyle = '#fff';
  c.beginPath();
  for (let i = 0; i <= 44; i++) { const a = (i / 44) * Math.PI * 2, r = 78 + 24 * Math.sin(i * 2.4) + 14 * Math.sin(i * 5.1); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  c.fill();
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 92 + (i * 37 % 30); c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 2 + (i * 7 % 6), 0, 7); c.fill(); }
});

export function createFeats({ scene, tween, effects, cam, blows, actors, calm, hear, plays: usual, surge, lantern }) {
  const relics = new Group(), made = new Map(), wait = (ms) => tween(ms, () => {});
  scene.add(relics);
  const kept = (name, make) => made.get(name) ?? made.set(name, make()).get(name);
  const sign = (hero) => kept(`sign-${hero}`, () => paint(512, 512, (c) => drawSigil(c, hero, 256, 256, 250, { light: true })));
  const bright = (color, k) => new Color(color).multiplyScalar(k);
  const flat = kept('flat', () => new PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), tube = kept('tube', () => new PlaneGeometry(1, 1).translate(0, 0.5, 0)), pane = kept('pane', () => new PlaneGeometry(1.3, 2.6).translate(0, 1.3, 0));
  const glowing = (map, color, more) => new MeshBasicMaterial({ map, color, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, ...more });
  /** Shows something for `ms`. The shapes and pictures are kept, and only the paint is thrown away. */
  function brief(thing, ms, step) {
    relics.add(thing);
    step(0);
    return tween(ms, step).then(() => { relics.remove(thing); thing.material.dispose(); if (thing.isInstancedMesh) thing.dispose(); });
  }
  const spin = calm.matches ? 0 : 1;
  /** Comes up fast, stays, and goes. */
  const swell = (t, up = 0.14, down = 0.6) => (t < up ? t / up : t > down ? 1 - (t - down) / (1 - down) : 1);

  /** A hero's window, burning on the ground. */
  function seal(hero, { x, z }, y, size, ms, k = 1.7) {
    const one = new Mesh(flat, glowing(sign(hero), bright('#fff', k), { polygonOffset: true, polygonOffsetFactor: -4 }));
    one.position.set(x, y + 0.05, z);
    one.renderOrder = 2;
    return brief(one, ms, (t) => { one.scale.setScalar(size * (0.55 + 0.45 * out(Math.min(1, t * 4)))); one.rotation.y = spin * t * 1.1; one.material.opacity = swell(t); });
  }
  /** The same window behind their head. */
  function nimbus(actor, hero, ms) {
    const one = new Sprite(new SpriteMaterial({ map: sign(hero), color: bright('#fff', 1.9), transparent: true, depthWrite: false, blending: AdditiveBlending }));
    return brief(one, ms, (t) => {
      const { x, y, z } = actor.root.position;
      one.visible = actor.root.visible;
      one.position.set(x, y + actor.lean.position.y + actor.height * 0.78, z - 0.55);
      one.scale.setScalar(actor.height * 1.25 * (0.4 + 0.6 * out(Math.min(1, t * 5))));
      one.material.rotation = spin * t * -0.9;
      one.material.opacity = swell(t, 0.12, 0.62);
    });
  }
  /** Light standing straight up, turned to face the player. `lean` tips it to one side. */
  function shaft(x, y, z, { high = 7, wide = 1.4, color = '#ffe0a0', ms = 800, lean = 0, k = 1.3 } = {}) {
    const one = new Mesh(tube, glowing(kept('shaft', shaftPaint), bright(color, k)));
    one.position.set(x, y, z);
    one.rotation.set(-0.25, 0, lean);
    return brief(one, ms, (t) => { one.scale.set(wide * (1 - 0.45 * t), high * out(Math.min(1, t * 4)), 1); one.material.opacity = swell(t, 0.1, 0.35); });
  }
  /** Lancet windows rising in a ring round somebody. */
  function wall({ x, z }, y, far, count, ms) {
    const { hue, glass } = SIGILS.boxer, one = new InstancedMesh(pane, glowing(kept('lancet', () => lancet(hue, glass)), bright('#fff', 1.7)), count), dummy = new Object3D();
    one.frustumCulled = false;
    return brief(one, ms, (t) => {
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.5) / count) * Math.PI * 2, up = out(Math.min(1, Math.max(0, t * 5 - (i % 3) * 0.25)));
        dummy.position.set(x + Math.sin(a) * far, y, z + Math.cos(a) * far);
        dummy.rotation.set(0, a, 0);
        dummy.scale.set(1, Math.max(0.001, up), 1);
        dummy.updateMatrix();
        one.setMatrixAt(i, dummy.matrix);
      }
      one.instanceMatrix.needsUpdate = true;
      one.material.opacity = swell(t, 0.05, 0.55);
    });
  }
  /** A puddle that lies there for a while. `set` makes it go hard. */
  function puddle(x, y, z, size, set) {
    const one = new Mesh(flat, new MeshBasicMaterial({ map: kept('spill', spill), color: '#f3f1ff', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    one.position.set(x, y + 0.03, z);
    one.renderOrder = 1;
    const from = new Color('#f3f1ff'), to = new Color(set ? '#c9b87e' : '#8f90b4');
    return brief(one, set ? 3600 : 2600, (t) => { one.scale.setScalar(size * out(Math.min(1, t * 9))); one.material.color.copy(from).lerp(to, Math.min(1, t * 2)); one.material.opacity = 0.92 * Math.min(1, (1 - t) * 2.5); });
  }
  /** A line of light that arcs from one point to another, shedding sparks. */
  async function thread(from, to, color, ms = 380) {
    const p = new Vector3(), glow = new Color(color).multiplyScalar(4).toArray();
    const high = 0.9 + from.distanceTo(to) * 0.22;
    await tween(ms, (t) => { p.lerpVectors(from, to, ease(t)); p.y += arc(t) * high; effects.motes(p.x, p.y - 0.2, p.z, 3, glow); });
    effects.flash(to.x, to.y, to.z, 1.7, color, 120);
  }

  const place = (id) => actors.get(id).root.position;
  const chest = (id) => { const actor = actors.get(id); return actor.root.position.clone().add(new Vector3(0, actor.height * 0.52, 0)); };
  let now = null; // The signature being played, so that the blow that follows knows whose it is.

  /** What each hero does as their window lights. Resolves when the move itself should start. */
  const OPENINGS = {
    async lean(actor) {
      const { x, y, z } = actor.root.position;
      await actor.strike(false, { move: 'slam', power: 1.2 });
      blows.land({ ...weigh({ kind: 'boxer', amount: 6, heavy: true }), debris: 26 }, new Vector3(x, y + 1.5, z - 0.2), new Vector3(x, y + 0.5, z + 0.5));
    },
    async warm(actor) { actor.bounce(0.22); surge(900, 0.7); await wait(300); },
    async headlong(actor) {
      // Two scrapes of the hoof.
      for (const _ of [0, 1]) {
        await tween(150, (t) => { actor.lean.rotation.x = 0.3 * arc(t); actor.step(t * 5, 1.4); });
        const { x, z } = actor.root.position, back = { x: -Math.sin(actor.turn), z: -Math.cos(actor.turn) };
        effects.chips(x, 0.35, z, 7, back); effects.smoke(x + back.x * 0.5, 0.3, z + back.z * 0.5, 4, 1.1); effects.sparks(x, 0.4, z, 10, [6, 1.6, 0.4]);
      }
      actor.lean.rotation.x = 0;
    },
    async barricade(actor) { actor.bounce(0.2); await wait(180); },
    async braces(actor) { await tween(260, (t) => { actor.lean.scale.y = 1 - 0.22 * arc(t); }); actor.lean.scale.y = 1; },
    async dawn(actor) {
      const { x, y, z } = actor.root.position;
      // Up on nothing at all, chest out, and the sun comes up behind him.
      for (let i = 0; i < 9; i++) shaft(x, y + 0.7, z - 0.7, { high: 9 + (i % 2) * 3, wide: 1.5, color: i % 2 ? '#ff9a4a' : '#ffd23f', ms: 1500, lean: (i - 4) * 0.34, k: 0.95 });
      surge(1300, 0.7);
      actor.tween(1000, (t) => { actor.lean.position.y = 1.15 * Math.min(1, arc(t) * 1.5); if (actor.bones) actor.bones.arm.rotation.x = -1.6 * arc(t); }).then(() => { actor.lean.position.y = 0; if (actor.bones) actor.bones.arm.rotation.x = 0; });
      await wait(360);
    },
    async curdle(actor) { await tween(300, (t) => { actor.lean.rotation.z = Math.sin(t * 22) * 0.05; }); actor.lean.rotation.z = 0; },
  };

  const plays = {
    async signature({ unit, id, cell, temper = null }) {
      const actor = actors.get(unit), hero = WHOSE[id], { x, y, z } = actor.root.position, to = spot(cell);
      now = { id, unit, temper };
      if (Math.hypot(to.x - x, to.z - z) > 0.1) actor.faceTo(to.x, to.z);
      hear(FEAT_SOUNDS[id]);
      cam.shot({ x, z, y: 1.5, see: 6.4, tilt: 63, turn: x > 0 ? -12 : 12 }, { into: 260, hold: 430, out: 380 });
      seal(hero, { x, z }, y, 1.9, 1500);
      nimbus(actor, hero, 1250);
      effects.motes(x, y + 0.2, z, 22, new Color(SIGILS[hero].hue).multiplyScalar(3).toArray());
      await wait(380);
      await OPENINGS[id](actor);
    },

    /* Boxer */
    async brace({ units }) {
      const { x, y, z } = place('boxer'), wide = now?.temper === 'barn';
      cam.shot({ x, z, y: 1.1, see: wide ? 12 : 8.6, tilt: 60, turn: x > 0 ? -12 : 12 }, { into: 260, hold: 700, out: 520 });
      wall({ x, z }, y, wide ? 4.1 : 2.45, wide ? 16 : 9, 1500);
      effects.ring(x, y + 0.06, z, wide ? 4.6 : 2.8, 520, SIGILS.boxer.hue);
      for (const id of units) { const p = place(id); if (id !== 'boxer') seal('boxer', p, p.y, 0.85, 1200, 1.2); effects.motes(p.x, p.y, p.z, 10); if (now?.temper === 'push') effects.sparks(p.x, p.y + 1, p.z, 10); }
      await wait(620);
    },
    async pushback({ unit, target }) {
      const from = chest(unit), to = chest(target), actor = actors.get(unit);
      actor.faceTo(to.x, to.z);
      hear('bulwark', { rate: 1.3 });
      wall(actor.root.position, actor.root.position.y, 0.95, 6, 520);
      blows.land({ ...weigh({ kind: 'boxer', amount: 3 }), ground: false }, from, to);
      actors.get(target).flinch(from.x, from.z, 1.2);
      await wait(260);
    },

    /* Tallow */
    async heal(event, state) {
      if (now?.id === 'warm') {
        const from = lantern(), hue = SIGILS.tallow.hue, p = place(event.unit);
        if (now.first === undefined) { now.first = event.unit; if (event.unit !== now.unit) cam.shot({ x: (from.x + p.x) / 2, z: (from.z + p.z) / 2, y: 1.2, see: 8, tilt: 58, turn: p.x > 0 ? -12 : 12 }, { into: 260, hold: 900, out: 480 }), await thread(from, chest(event.unit), hue); }
        shaft(p.x, p.y, p.z, { color: hue, wide: 1.8, high: 9, ms: 1000 });
        seal('tallow', p, p.y, 1.15, 1200);
      }
      await usual.heal(event, state);
    },
    async passed({ unit, from }) { hear('vigil', { rate: 1.3 }); await thread(chest(from), chest(unit), SIGILS.tallow.hue, 300); },
    async glare({ unit, units }) {
      const p = place(unit), from = chest(unit);
      if (now?.first === undefined && unit !== now?.unit) await thread(lantern(), from, SIGILS.tallow.hue);
      effects.flash(p.x, p.y + 1.4, p.z, 5.5, '#fff0c8', 160);
      for (let i = 0; i < 6; i++) shaft(p.x, p.y + 0.8, p.z, { color: '#fff0c8', wide: 0.9, high: 5, ms: 620, lean: (i * Math.PI) / 3, k: 1.6 });
      effects.ring(p.x, p.y + 0.08, p.z, 2.8, 420, '#fff0c8');
      cam.knock(0.9);
      for (const id of units) actors.get(id).flinch(p.x, p.z, 0.9);
      await wait(240);
    },

    /* Nettle, whose charge and blow are the usual ones with fire on */
    async move(event, state) {
      if (!event.rush) return usual.move(event, state);
      const actor = actors.get(event.unit);
      let going = true;
      const blaze = () => tween(45, () => {}).then(() => {
        if (!going) return;
        const { x, z } = actor.root.position;
        effects.sparks(x, 0.35, z, 7, [7, 1.7, 0.35]); effects.smoke(x, 0.35, z, 2, 0.7, { color: [0.35, 0.12, 0.07], up: 1.2 }); effects.crack(x, 0.2, z, 0.55, SIGILS.nettle.hue, 900);
        blaze();
      });
      blaze();
      await usual.move(event, state);
      going = false;
    },
    async skittle({ unit, by }) {
      const p = place(by), q = chest(unit);
      effects.flash(q.x, q.y, q.z, 2.2, SIGILS.nettle.hue);
      effects.chips(q.x, q.y, q.z, 14, { x: q.x - p.x, z: q.z - p.z });
      hear('hit', { rate: 0.8 });
      cam.knock(1.2, { x: q.x - p.x, z: q.z - p.z });
      actors.get(unit).flinch(p.x, p.z, 1.6);
      await wait(180);
    },
    async leap({ unit, path }) {
      const actor = actors.get(unit), from = actor.root.position.clone(), { x, z } = spot(path.at(-1)), y = floorAt(path.at(-1)), high = 1.6 + from.distanceTo(new Vector3(x, y, z)) * 0.2;
      hear('whoosh', { rate: 0.7 });
      cam.shot(() => ({ x: actor.root.position.x, z: actor.root.position.z, y: 1.4, see: 9, tilt: 58 }), { into: 200, hold: 420, out: 460 });
      effects.smoke(from.x, 0.3, from.z, 8, 1.2);
      await tween(560, (t) => {
        actor.root.position.set(from.x + (x - from.x) * t, from.y + (y - from.y) * t + arc(t) * high, from.z + (z - from.z) * t);
        actor.lean.rotation.x = spin * -Math.PI * 2 * ease(t); // Right over backwards.
        actor.step(t * 9, 1.4);
      });
      actor.lean.rotation.x = 0;
      actor.step(0);
      hear('step');
      effects.smoke(x, 0.3, z, 8, 1.3); effects.crack(x, y + 0.02, z, 0.9, SIGILS.nettle.hue);
      cam.knock(0.7);
    },

    /* Quill */
    async build(event, state) {
      if (!event.by) return usual.build(event, state);
      const { x, z } = spot(event.cell), y = floorAt(event.cell), from = chest(event.by), { hue } = SIGILS.quill, actor = actors.get(event.by);
      seal('quill', { x, z }, y, 1.05, 1300);
      cam.shot({ x, z, y: 0.9, see: 7.4, tilt: 57, turn: x > 0 ? -14 : 14 }, { into: 240, hold: 620, out: 480 });
      await usual.build(event, state);
      cam.knock(0.8);
      effects.crack(x, y + 0.02, z, 1, hue);
      actor.faceTo(x, z);
      // One, two, three, and it isn't going anywhere.
      for (const i of [-1, 0, 1]) {
        const to = new Vector3(x + i * 0.45, y + 0.55 + (i & 1) * 0.3, z + 0.15);
        await effects.bolt(from, to, hue, 55);
        effects.flash(to.x, to.y, to.z, 0.9, hue); effects.sparks(to.x, to.y, to.z, 8, [1.5, 5, 4.2]);
      }
    },
    async rivets({ cell, units }) {
      const { x, z } = spot(cell), y = floorAt(cell) + 0.8, from = new Vector3(x, y, z);
      hear('rivets', { rate: 1.25 });
      effects.flash(x, y, z, 2.6, SIGILS.quill.hue, 100);
      cam.knock(1);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; effects.bolt(from, new Vector3(x + Math.cos(a) * 1.9, y - 0.3, z + Math.sin(a) * 1.9), SIGILS.quill.hue, 150); }
      await wait(130);
      for (const id of units) { const p = chest(id); actors.get(id).flinch(x, z, 0.9); effects.sparks(p.x, p.y, p.z, 10, [1.5, 5, 4.2]); }
      await wait(120);
    },

    /* Pockets, who isn't there, and then is, behind you */
    async strike(event, state) {
      if (now?.id !== 'braces' || now.unit !== event.unit) return usual.strike(event, state);
      const { unit, target, amount } = event, actor = actors.get(unit), other = actors.get(target), { hue } = SIGILS.pockets;
      now = null;
      const home = actor.root.position.clone(), foe = other.root.position.clone(), smoke = { color: [0.17, 0.24, 0.07], up: 1.1, thick: 0.7, size: 1.2 };
      const vanish = (p) => { effects.smoke(p.x, p.y + 0.6, p.z, 13, 0.8, smoke); effects.motes(p.x, p.y + 0.3, p.z, 10, [2, 3.4, 0.7]); };
      vanish(home);
      actor.root.visible = false;
      await wait(190);
      const behind = foe.clone().add(foe.clone().sub(home).normalize().multiplyScalar(0.95));
      actor.root.position.copy(behind);
      actor.faceTo(foe.x, foe.z);
      actor.turn = actor.wanted;
      actor.root.visible = true;
      vanish(behind);
      const one = state.units.find((u) => u.id === target), ends = Boolean(one.out), blow = { ...weigh({ kind: 'pockets', amount: amount + 1, heavy: true, ends, last: ends && Boolean(state.over), ours: true }), color: hue };
      const from = chest(unit), to = chest(target);
      blows.follow(blow, from, to, () => other.root.position);
      await actor.strike(false, { move: 'jab', power: 1.1, onSwing: () => {
        effects.streak(from.x, from.y + 0.35, from.z, actor.turn, 'across', hue, 240);
        wait(70).then(() => effects.streak(from.x, from.y - 0.25, from.z, actor.turn + 0.5, 'across', hue, 240));
      } });
      hear('snip', { rate: 1.2 }); hear('hit');
      blows.land(blow, from, to);
      other.flinch(from.x, from.z, 1.2);
      effects.chips(to.x, to.y - 0.2, to.z, 5, { x: from.x - to.x, z: from.z - to.z }, { colors: ['#e8c25a', '#f0d890'], size: 0.8, fast: 1.3 }); // Brass buttons.
      await wait(230);
      vanish(actor.root.position);
      actor.root.visible = false;
      await wait(110);
      actor.root.position.copy(home);
      actor.root.visible = true;
      vanish(home);
    },
    async fingers({ unit, target }) {
      const { x, y, z } = place(target), actor = actors.get(unit);
      hear('heal', { rate: 1.3 });
      await thread(new Vector3(x, y + 1, z), chest(unit), '#ffd27a', 320);
      actor.bounce(0.4);
    },

    /* Clarion */
    async dawn({ unit, units, note }) {
      const { x, y, z } = place(unit), { hue } = SIGILS.clarion;
      if (note) {
        const from = chest(unit).setY(y + 2.6), to = chest(units[0]), p = new Vector3();
        // One note goes straight to where it is wanted.
        await tween(420, (t) => { p.lerpVectors(from, to, t); effects.motes(p.x, p.y, p.z, 5, [6, 4, 0.9]); effects.sparks(p.x, p.y, p.z, 2, [6, 4, 0.9]); });
        shaft(to.x, y, to.z, { color: hue, wide: 2.2, high: 12, ms: 900, k: 1.7 });
        seal('clarion', to, y, 1.3, 1100);
        blows.land({ ...weigh({ kind: 'clarion', amount: 6, heavy: true }), color: hue }, from, to);
        actors.get(units[0]).flinch(x, z, 1.5);
        await wait(200);
        return;
      }
      for (const i of [0, 1, 2]) wait(i * 130).then(() => effects.ring(x, y + 0.1 + i * 0.05, z, 6 - i * 0.9, 640, i % 2 ? '#ff9a4a' : hue));
      effects.motes(x, y + 1, z, 36);
      cam.knock(1.1);
      await wait(480);
      for (const id of units) { const p = place(id); shaft(p.x, p.y, p.z, { color: hue, high: 5, wide: 1.1, ms: 560 }); actors.get(id).flinch(x, z, 0.8); }
      await wait(160);
    },

    /* Marrow */
    async curdle({ unit, cell, units }) {
      const actor = actors.get(unit), { x, z } = spot(cell), y = floorAt(cell), white = ['#ffffff', '#f2ecd8', '#dfe4ff'], solid = now?.temper === 'solid';
      actor.faceTo(x, z);
      seal('marrow', { x, z }, y, 2.7, 1900, 1.3); // Everyone can see where it is going to land. It doesn't help.
      await actor.strike(true);
      const from = chest(unit);
      effects.flash(from.x, from.y, from.z, 2, '#fff3d0'); effects.smoke(from.x, from.y, from.z, 8, 0.8, { color: [0.5, 0.5, 0.55], up: 1 });
      cam.knock(1);
      cam.shot({ x, z, y: 0.8, see: 8.4, tilt: 48, turn: x > 0 ? -10 : 10 }, { into: 520, hold: 620, out: 520 });
      await effects.lob(from, new Vector3(x, y + 0.3, z), '#fff3d0', 640);
      hear('splat');
      effects.flash(x, y + 0.7, z, 4, '#f6f2ff', 110);
      puddle(x, y, z, 3, solid);
      effects.chips(x, y + 0.4, z, 40, null, { size: 1.5, fast: 1.5, colors: white });
      effects.smoke(x, y + 0.4, z, 18, 2, { color: [0.75, 0.75, 0.82], size: 1.9, up: 2.2, thick: 0.6 });
      for (let i = 0; i < 5; i++) shaft(x, y, z, { color: '#f6ead0', wide: 0.8, high: 4.6, ms: 520, lean: (i - 2) * 0.42 });
      effects.ring(x, y + 0.06, z, 3, 520, '#fff3d0');
      cam.knock(2); cam.freeze(100);
      for (const id of units) { const p = place(id); actors.get(id).flinch(x, z - 0.01, 1.2); if (solid) wait(420).then(() => { effects.chips(p.x, p.y + 0.2, p.z, 8, null, { colors: ['#e9d9a0', '#cdb978'], fast: 0.6, size: 1.4 }); effects.ring(p.x, p.y + 0.08, p.z, 1, 420, '#e9d9a0'); }); }
      await wait(solid ? 420 : 160);
    },
    async splash({ cell, thrown }) {
      const middle = spot(cell);
      hear('whoosh', { rate: 0.6 });
      await Promise.all(thrown.map(({ unit, path, blocked }) => {
        const actor = actors.get(unit), from = actor.root.position.clone(), end = path.at(-1), { x, z } = spot(end), y = floorAt(end);
        if (blocked) { const p = chest(unit); return wait(120).then(() => { effects.flash(p.x, p.y, p.z, 1.6); effects.chips(p.x, p.y, p.z, 8); hear('hit', { rate: 0.8 }); cam.knock(0.9); return actor.flinch(middle.x, middle.z, 1.3); }); }
        return tween(440, (t) => { actor.root.position.set(from.x + (x - from.x) * t, from.y + (y - from.y) * t + arc(t) * 1.25, from.z + (z - from.z) * t); actor.lean.rotation.z = spin * ease(t) * Math.PI * 2 * (actor.phase % 2 ? 1 : -1); actor.step(t * 12, 1.6); })
          .then(() => { actor.lean.rotation.z = 0; actor.step(0); effects.smoke(x, 0.3, z, 4, 1); });
      }));
    },
  };

  return {
    plays,
    clear() { relics.clear(); now = null; },
    /** One of each kind of paint, unseen, so that a phone prepares them before the first move. Call what it returns to take them away. */
    warm() {
      const all = [new Mesh(flat, glowing(sign('boxer'), '#000')), new InstancedMesh(pane, glowing(kept('lancet', () => lancet(SIGILS.boxer.hue, SIGILS.boxer.glass)), '#000'), 1), new Mesh(flat, new MeshBasicMaterial({ map: kept('spill', spill), transparent: true, opacity: 0, depthWrite: false })), new Mesh(tube, glowing(kept('shaft', shaftPaint), '#000'))];
      for (const one of all) { one.frustumCulled = false; scene.add(one); }
      return () => { for (const one of all) { scene.remove(one); one.material.dispose(); if (one.isInstancedMesh) one.dispose(); } };
    },
  };
}

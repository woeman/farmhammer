// The Door: the last thing the player does in the whole story. Four pins to pull, and then everybody to count.
// Who says what is in missions/the-door.js, and the yard is scene/places/morning.js.
import { COLS, spot } from '../battle/hex.js';
import { ALL, COUNTED, CROWD, INSIDE, ON_THE_ROAD, PINS, SAY, YARD } from '../missions/the-door.js';

const $ = (selector) => document.querySelector(selector);
const DOOR_X = spot(3).x, STEP_Z = -6.1;
/** The camera for each part, for a screen of any shape. `aspect` is its width over its height. */
const wide = (fov, across, aspect) => across / (2 * Math.tan((fov * Math.PI) / 360) * aspect);
export const LOOKS = {
  pins: (aspect) => ({ x: DOOR_X - 0.35, y: 1.75, z: -7.6, turn: -5, tilt: 68, distance: Math.max(6.6, wide(40, 2.7, aspect)), fov: 40, ox: 0, oy: 0 }),
  inside: (aspect, height) => ({ x: DOOR_X, y: 1.5, z: -7.7, turn: 10, tilt: 80, distance: Math.max(10, wide(34, 6, aspect)), fov: 34, ox: 0, oy: height * 0.16 }),
  yard: (aspect) => ({ x: 0, y: 0, z: 1.4, turn: 0, tilt: 40, distance: Math.max(38, wide(26, 14.6, aspect)), fov: 26, ox: 0, oy: 0 }),
  post: (aspect, height) => ({ x: 5.2, y: 1.1, z: 5.4, turn: -24, tilt: 79, distance: Math.max(10, wide(34, 6.4, aspect)), fov: 34, ox: 0, oy: height * 0.18 }),
};
/** Those with no number of their own are called at these when Tallow counts by herself. */
const ABOUT = { damson: 33, marrow: 47 };
const IDLE = 2600, PACE = 240;

/**
 * Plays The Door on a stage that is already showing the yard. `say(scene, options)` plays lines and answers 'done', 'skipped' or false when
 * the game has moved on, `line(name, text)` says something without stopping, and `still()` says whether it is still this scene's turn.
 */
export function createDoor({ stage, sound, say, line, still }) {
  const box = $('#door'), number = $('#door-number'), hint = $('#door-hint');
  let tapped = null, skipping = false;
  const screen = (name, words = '') => { document.body.dataset.screen = name; hint.textContent = words; hint.classList.remove('late'); void hint.offsetWidth; hint.classList.add('late'); };
  const home = Object.fromEntries(YARD.map(([kind, col, row]) => { const { x, z } = spot(row * COLS + col); return [kind, [x, 0.16, z]]; }));
  $('#door-skip').onclick = () => { skipping = true; sound.play('tap'); tapped?.(null); };

  /** Waits for a tap. It answers with where on the screen it was, or null when the player skips or leaves. */
  const tap = () => new Promise((done) => { tapped = done; }).then((at) => { tapped = null; return at; });
  const nearest = (list, { x, y }) => list.map((item) => { const p = stage.screen(...item.at); return { item, far: Math.hypot(p.x - x, p.y - y) }; }).sort((a, b) => a.far - b.far)[0];

  async function pins() {
    const place = stage.scenery, left = place.pins.map((at, i) => ({ i, at }));
    stage.look(LOOKS.pins, 0);
    for (const [who, words] of PINS) {
      if (!still()) return;
      let pin = left[0];
      if (!skipping) {
        screen('door', left.length === PINS.length ? 'Tap a hinge pin' : '');
        for (;;) {
          const at = await tap();
          if (!still()) return;
          if (!at || skipping) break;
          const near = nearest(left, at);
          if (near.far < 130) { pin = near.item; break; }
          sound.play('tap');
        }
        screen('watch');
      }
      left.splice(left.indexOf(pin), 1);
      if (skipping) { place.pull(pin.i, 1); continue; }
      sound.play('step');
      await stage.walk(who, [[DOOR_X - 1.5, 0.16, STEP_Z]], { pace: 95 });
      if (!still()) return;
      sound.play(who === 'boxer' ? 'heavy' : 'build');
      stage.face(who, 3);
      await stage.tween(620, (t) => place.pull(pin.i, t));
      if (!still() || !(await say(words))) return;
      stage.walk(who, [home[who]], { pace: 110 }).then(() => still() && stage.turnToPlayer(who));
    }
    skipping = false;
    screen('watch');
    sound.play('stand');
    await stage.tween(1300, (t) => place.open(t * t * (3 - 2 * t)));
  }

  async function inside() {
    const place = stage.scenery;
    stage.look(LOOKS.inside, 900);
    stage.tween(2300, (t) => place.run(t));
    await say(INSIDE, { onLine: (name) => { if (name === 'Nettle') { place.eat(); sound.play('panic'); } } });
    place.run(1);
    place.eat();
  }

  async function count() {
    const place = stage.scenery;
    const own = Object.fromEntries(Object.entries(SAY).map(([id, s]) => [id, s.number ?? ABOUT[id]]));
    const saved = new Set(Object.values(own)), left = new Map();
    for (const { id, x, z, size } of CROWD) left.set(id, { id, x, z, at: [x, 0.5 + size * 0.3, z] });
    for (const [kind] of YARD) { const [x, , z] = home[kind]; left.set(kind, { id: kind, x, z, figure: true, at: [x, 1.1, z] }); }
    let next = 1, idle = 0, alone = false, last = home.tallow, asked = false;
    const plain = () => { while (saved.has(next)) next++; return next++; };
    const one = (who) => {
      const n = own[who.id] ?? plain(), said = SAY[who.id];
      left.delete(who.id);
      last = [who.x, 0, who.z];
      place.light(who.x + (who.figure ? 0.6 : 0.36), 0.17, who.z + (who.figure ? 0.5 : 0.34));
      if (who.figure) stage.speak(who.id);
      number.textContent = n;
      number.classList.remove('said');
      void number.offsetWidth;
      number.classList.add('said');
      sound.play(said ? 'heal' : 'step');
      if (said && who.id !== 'boxer') line(said.name, said.line);
    };
    stage.look(LOOKS.yard, 1100);
    screen('count', 'Tap anybody, and Tallow counts them');
    number.textContent = '';
    const pick = (at) => {
      if (!at) return;
      idle = 0;
      const near = nearest([...left.values()], at);
      if (near.far > 70) return;
      if (near.item.id === 'boxer' && left.size > 1) { sound.play('tap'); stage.speak('boxer'); return; } // She is saving him.
      alone = false;
      hint.textContent = '';
      one(near.item);
    };
    const listen = () => { tapped = (at) => { pick(at); listen(); }; };
    listen();
    while (left.size > 1 && still() && !skipping) {
      await stage.wait(60);
      idle += 60;
      if (idle < (alone ? PACE : IDLE)) continue;
      // Nobody has to be found. If the player stops, she carries on by herself.
      alone = true;
      idle = 0;
      hint.textContent = '';
      while (saved.has(next) && !own_(next)) next++;
      const known = own_(next);
      if (known) { one(known); next++; continue; }
      const others = [...left.values()].filter((w) => own[w.id] === undefined);
      one(others.length ? others.sort((a, b) => Math.hypot(a.x - last[0], a.z - last[2]) - Math.hypot(b.x - last[0], b.z - last[2]))[0] : [...left.values()].find((w) => w.id !== 'boxer'));
    }
    function own_(n) { return [...left.values()].find((w) => w.id !== 'boxer' && own[w.id] === n); }
    tapped = null;
    if (!still()) return;
    if (skipping) for (const who of [...left.values()]) if (who.id !== 'boxer') { left.delete(who.id); place.light(who.x + 0.36, 0.17, who.z + 0.34); }
    await stage.wait(skipping ? 0 : 900);
    if (!still()) return;
    if (!skipping) {
      line('Boxer', SAY.boxer.line);
      stage.speak('boxer');
      hint.textContent = 'Tap Boxer';
      idle = 0;
      tapped = (at) => { if (at) asked = true; };
      while (!asked && !skipping && still() && idle < 5200) { await stage.wait(60); idle += 60; }
      tapped = null;
      if (!still()) return;
    }
    if (left.has('boxer')) one(left.get('boxer'));
    hint.textContent = '';
    await stage.wait(skipping ? 0 : 1300);
    skipping = false;
  }

  async function lamp() {
    const place = stage.scenery, [x, y, z] = place.post;
    if (!still() || !(await say(COUNTED.slice(0, 1)))) return;
    stage.look(LOOKS.post, 1200);
    const walk = stage.walk('tallow', [[4.4, 0.16, 5.2], [x - 0.95, 0.16, z + 0.1]], { pace: 200 }).then(() => { if (still()) { place.light(x, y, z); sound.play('heal'); } });
    if (!(await say(COUNTED.slice(1)))) return;
    screen('watch');
    await walk;
    if (!still()) return;
    stage.turnToPlayer('tallow');
    stage.walk('nettle', [[4.6, 0.16, 6.6]], { pace: 70 }).then(() => still() && stage.turnToPlayer('nettle'));
    await say(ON_THE_ROAD);
  }

  return {
    async play() {
      box.classList.remove('over');
      for (const part of [pins, inside, count, lamp]) { if (!still()) return false; await part(); }
      number.textContent = '';
      return still();
    },
    tap(x, y) { tapped?.({ x, y }); },
    stop() { skipping = true; tapped?.(null); tapped = null; },
  };
}

/** Two words over the last picture. Resolves when they have been read. */
export function theEnd(sound) {
  document.body.dataset.screen = 'over';
  return new Promise((done) => { $('#the-end').onclick = () => { sound.play('tap'); done(); }; });
}

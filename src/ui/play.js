// Plays an acted scene: people who move, look at each other and talk over each other, with a camera that cuts between them.
//
// A scene is { place, stand, beats, last, holds, bare, homeward, voices }. `stand` says where everyone is: { id: [x, z, which way they face] }. An id is a hero's kind, or a
// kind and a number for anyone else, such as hand2. Beats are played in order, and every part of one is optional:
//
// `holds` is who has the lantern, a hex [column, row] that it stands on, or null for nowhere. `bare` leaves out the marks a battle has. `homeward` puts the farm behind the squad, for battlefields that are bare on that side. `voices` are heard but have no figure:
// { id: { name, side, at: [x, y, z] } }, where `at` is where people look. `low` puts the balloon at the foot of the screen, for somebody
// the camera sees everything through.
//
//   who, say     somebody talks. A word between *stars* is leaned on
//   how          'shout', 'whisper' or 'soft'
//   to           whom they say it to. Otherwise it is whoever spoke last
//   cut          the next one talks over the end of this
//   shot         a new camera: { on: [ids], turn, tilt, wide, up, fov, ms }. See `frame` below. Without one, the camera stays.
//                `from` is where a long move starts, as whatever is different there, and `ms` is then how long it takes
//   pose, does   { id: name } from POSES, held until changed, and DEEDS, done once. Both are in scene/acting.js
//   title, note  the place, at the top, or something that happens, at the bottom
//   then         like `does`, once the words are out
//   looks        { id: whom or [x, y, z] } for anyone who should not be watching the talker
//   turns        { id: angle } to face another way
//   signs        { id: '!' } over their heads
//   prop         ['unroll', id] or ['eat', id], for the plan, or ['fall', id], for something out of the sky beside them
//   still        true and nobody moves or breathes, until a beat says false
//   music        how loud, from 0 to 1
//   sound        an effect from audio-list.js
//   walk         { id: [[x, z], ...] }
//   wait         milliseconds with nothing said, or longer after the words
//   film         a filmed scene takes over until it is done: see scene/films. Anything else on the beat is for the film. A tap goes to its next shot
import { ROSTER } from '../battle/roster.js';

const $ = (selector) => document.querySelector(selector);
const kindOf = (id) => id.replace(/\d+$/, '');
const plain = (text) => text.replaceAll('*', '');
/** Milliseconds for a word to come out, and for a line to be read once it has. */
const PACE = { say: [62, 27], shout: [40, 20], whisper: [66, 27], soft: [95, 38] };
const afterwards = (text) => 540 + text.length * 23;

/** The people a camera is on, seen from `turn` degrees round from the front of the board, with room for a balloon over them. */
export function frame(people, { turn = 0, tilt = 82, wide = 1.5, up = [0.76, 0.66, 0.66][people.length - 1] ?? 0.95, fov = 44 }, aspect, height) {
  const a = (turn * Math.PI) / 180, across = people.map(({ x, z }) => x * Math.cos(a) - z * Math.sin(a));
  const low = Math.min(...across), high = Math.max(...across), middle = (low + high) / 2;
  const deep = people.reduce((sum, { x, z }) => sum + x * Math.sin(a) + z * Math.cos(a), 0) / people.length;
  if (aspect > 1) { up = Math.min(up, 0.76); if (people.length > 3) aspect = 1; } // On a wide screen the height is what has to fit.
  const slope = Math.tan((fov * Math.PI) / 360);
  const y = Math.max(...people.map((p) => p.height)) * up, distance = Math.max((high - low + wide) / (2 * slope * aspect), 1.75 / slope);
  // A low camera is grand, but not one that is under the ground.
  const lowest = (Math.acos(Math.max(-1, Math.min(1, (0.75 - y) / distance))) * 180) / Math.PI;
  return {
    x: middle * Math.cos(a) + deep * Math.sin(a), z: deep * Math.cos(a) - middle * Math.sin(a), y,
    turn, tilt: Math.min(tilt, lowest), fov, distance, ox: 0, oy: height * 0.03,
  };
}

export function createPlay({ stage, sound, saved, scene }) {
  const { acting } = stage, talk = $('#play-talk'), heard = $('#play-heard'), title = $('#play-place'), on = $('#play-on'), auto = $('#play-auto');
  const everyone = Object.keys(scene.stand);
  const voices = scene.voices ?? {}, note = $('#play-note');
  const above = (id) => (voices[id] ? stage.screen(...voices[id].at) : stage.above(id));
  let tapped = () => {}, going = true, finished = true, balloon = null, cutOff = null, signs = [], spoke = null, flows = saved.get('auto') ?? true;
  const showAuto = () => { auto.textContent = flows ? 'Auto: on' : 'Auto: off'; auto.setAttribute('aria-label', `Go on by itself: ${flows ? 'on' : 'off'}`); };
  /** Until it is time, or a tap, whichever comes first. Says whether it was a tap. */
  const until = (ms) => Promise.race([new Promise((done) => { tapped = () => done(true); }), ...(ms === null ? [] : [stage.wait(ms).then(() => false)])]);

  /** Balloons follow whoever they belong to. Called for every frame. */
  function place() {
    const inside = (v, low, high) => Math.max(low, Math.min(high, v)), low = innerHeight < 500, top = low ? 10 : 66;
    let under = null; // The balloon that has the floor. Whoever it cut off goes above it, or beside it where there is no room.
    for (const b of [balloon, cutOff]) {
      if (!b) continue;
      const head = above(b.id), w = b.node.offsetWidth, h = b.node.offsetHeight;
      if (voices[b.id]?.low) Object.assign(head, { x: innerWidth / 2, y: innerHeight - (low ? 16 : 96) });
      const away = !voices[b.id]?.low && (head.x < -30 || head.x > innerWidth + 30 || head.y < 0 || head.y > innerHeight);
      let x = inside(head.x - w * (head.x < innerWidth / 2 ? 0.42 : 0.58), 8, innerWidth - w - 8);
      let y = away ? Math.max(top, innerHeight * 0.2) : inside(head.y - h - 12, top, innerHeight - h - (voices[b.id]?.low ? 14 : 80)), beside = false;
      if (low && !away && head.y - h - 12 < top) { // No room over the head on a phone held sideways.
        beside = true;
        x = head.x + 46 + w < innerWidth - 96 ? head.x + 46 : Math.max(8, head.x - 46 - w);
      }
      if (under && y + h > under.y - 4) {
        y = under.y - h - 4;
        if (y < 8) { y = under.y; x = under.x > w + 16 ? under.x - w - 8 : Math.min(innerWidth - w - 8, under.x + under.w + 8); }
      }
      under ??= { x, y, w };
      b.node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)${b === cutOff ? ' rotate(-4deg)' : ''}`;
      b.node.style.setProperty('--tail', `${inside(head.x - x, 26, w - 26).toFixed(1)}px`);
      b.node.classList.toggle('away', away || Boolean(voices[b.id]) || beside || head.y - 12 < y + h - 24);
    }
    for (const { id, node } of signs) { const head = stage.above(id); node.style.transform = `translate(${head.x.toFixed(1)}px, ${(head.y - 6).toFixed(1)}px)`; }
  }

  /** What to look at, for somebody who may only be a voice. */
  const gaze = (at) => voices[at]?.at ?? at;

  function clearTalk() {
    for (const b of [balloon, cutOff]) if (b) { b.node.classList.add('gone'); setTimeout(() => b.node.remove(), 130); }
    balloon = cutOff = null;
  }
  function clearSigns() { signs.forEach(({ node }) => node.remove()); signs = []; }

  /** Puts somebody's words in a balloon, a word at a time. */
  async function speak({ who, say, how = 'say', cut, then = {} }, over) {
    const kind = kindOf(who), { name, side } = voices[who] ?? ROSTER[kind];
    if (over) { cutOff?.node.remove(); cutOff = balloon; balloon.node.classList.add('cut'); balloon = null; } else clearTalk();
    const node = Object.assign(document.createElement('div'), { className: `balloon ${how} ${side}` }), inner = document.createElement('div');
    const words = say.split(' ').map((word) => {
      const span = document.createElement('span');
      if (word.includes('*')) span.append(Object.assign(document.createElement('em'), { textContent: plain(word) })); else span.textContent = word;
      return span;
    });
    inner.append(Object.assign(document.createElement('b'), { textContent: name }), ...words.flatMap((word) => [word, ' ']), document.createElement('i'));
    node.append(inner);
    talk.append(node);
    balloon = { id: who, node };
    heard.textContent = `${name}: ${plain(say)}`;
    place();
    const [base, letter] = PACE[how], starts = [];
    let ms = 0;
    for (const span of words) { starts.push(ms); ms += base + span.textContent.length * letter + (/[.?!…–]$/.test(span.textContent) ? 190 : /,$/.test(span.textContent) ? 80 : 0); }
    let out = 0, all = false;
    const show = (now) => {
      while (out < words.length && (all || starts[out] <= now)) {
        words[out].classList.add('said');
        if (!all) { const last = out === words.length - 1; sound.voice(kind, how, { stretch: Math.min(2.2, 0.7 + words[out].textContent.length * 0.09) * (words[out].querySelector('em') ? 1.35 : 1), lift: words[out].querySelector('em') ? 0.14 : last && say.endsWith('?') ? 0.2 : 0 }); acting.word(who); }
        out++;
      }
    };
    show(0);
    stage.tween(ms, (t) => { if (balloon?.node === node || cutOff?.node === node) show(t * ms); });
    if (await until(cut ? ms - 60 : ms)) { all = true; show(ms); }
    Object.entries(then).forEach(([id, deed]) => acting.deed(id, deed));
  }

  /** What a film can do to the page. */
  const card = $('#play-card'), shade = $('#play-shade');
  const screen = {
    say(text) { note.classList.toggle('shown', Boolean(text)); if (text) heard.textContent = note.textContent = text; },
    card(words) { card.classList.toggle('shown', Boolean(words)); if (!words) return; const [name, line] = words; card.replaceChildren(...[['b', name], ['span', line]].map(([tag, text]) => Object.assign(document.createElement(tag), { textContent: text }))); heard.textContent = words.join('. '); },
    shade(color, k, ms) { shade.style.transition = ms ? `opacity ${ms}ms` : 'none'; shade.style.background = color; void shade.offsetWidth; shade.style.opacity = k; },
    music: (level) => sound.dip(level, level < 0.5 ? 0.15 : 0.8),
  };

  async function beat(b, over) {
    if (b.film) {
      clearSigns(); clearTalk();
      title.classList.remove('shown'); note.classList.remove('shown');
      $('#play').classList.add('film');
      await stage.film(b.film, b, screen, { tapped: () => new Promise((done) => { tapped = done; }), skipped: () => !going });
      $('#play').classList.remove('film');
      return;
    }
    const { who, say, to = spoke, shot, pose = {}, does = {}, looks = {}, turns = {}, prop, still, music, wait = 0 } = b;
    clearSigns();
    if (!say && !b.keep) clearTalk();
    if (still !== undefined) everyone.forEach((id) => acting.freeze(id, still));
    if (music !== undefined) sound.dip(music, music < 0.5 ? 0.03 : 0.5);
    if (b.sound) sound.play(b.sound);
    title.classList.toggle('shown', Boolean(b.title));
    if (b.title) { title.textContent = b.title; heard.textContent = b.title; }
    note.classList.toggle('shown', Boolean(b.note));
    if (b.note) heard.textContent = note.textContent = b.note;
    for (const [id, angle] of Object.entries(turns)) acting.face(id, angle);
    if (who) { for (const id of everyone) if (!looks[id]) acting.look(id, id === who ? (to === who ? null : gaze(to)) : gaze(who)); }
    for (const [id, at] of Object.entries(looks)) acting.look(id, at === 'ahead' ? null : gaze(at));
    for (const [id, name] of Object.entries(pose)) acting.pose(id, name);
    for (const [id, name] of Object.entries(does)) { acting.deed(id, name); if (name === 'honk') { stage.jar(1.6); sound.voice(kindOf(id), 'shout', { stretch: 6 }); } }
    for (const [id, way] of Object.entries(b.walk ?? {})) acting.walk(id, way, b.pace ?? 260);
    if (shot) {
      const people = () => shot.on.map((id) => (typeof id === 'string' ? acting.where(id) : { x: id[0], z: id[1], height: id[2] ?? 2.3 }));
      const seen = people(), view = (near, other = {}) => (aspect, height) => { const v = frame(seen, { ...shot, ...other }, aspect, height); return { ...v, distance: v.distance * near }; };
      if (shot.from) { stage.look(view(1, stage.calm ? {} : shot.from), 0); if (!stage.calm) stage.look(view(1), shot.ms ?? 5000, true); }
      else if (shot.ms) stage.look(view(1), shot.ms);
      else { stage.look(view(1.03), 0); if (!stage.calm) stage.look(view(0.93), 7000, true); } // Every cut goes on moving in, slowly.
    }
    for (const [id, mark] of Object.entries(b.signs ?? {})) {
      const node = Object.assign(document.createElement('div'), { className: 'sign-over' });
      node.append(Object.assign(document.createElement('b'), { textContent: mark }));
      talk.append(node);
      signs.push({ id, node });
    }
    place();
    if (prop) { const [what, id] = prop; acting[what](id); if (what === 'fall') stage.wait(260).then(() => { stage.jar(2); sound.play('crash'); }); if (what === 'eat') for (let i = 0; i < 5; i++) stage.wait(180 + i * 190).then(() => sound.munch()); }
    if (!say) { await until(wait); return; }
    await speak(b, over);
    spoke = who;
    if (b.cut || !going) return;
    await until(flows ? afterwards(plain(say)) + wait : null);
  }

  $('#play').onclick = (event) => { if (!event.target.closest('button')) tapped(); };
  $('#play-skip').onclick = () => { going = false; sound.play('tap'); tapped(); };
  auto.onclick = () => { flows = !flows; saved.set('auto', flows); sound.play('tap'); showAuto(); if (flows) tapped(); };
  const keys = (event) => {
    if (document.body.dataset.screen !== 'play' || event.target.closest?.('button')) return;
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); tapped(); }
    if (event.key === 'Escape') { going = false; tapped(); }
  };

  return {
    place,
    /** Resolves true at the end, or when it is skipped, and false if the player left. */
    async play() {
      document.body.dataset.screen = 'play';
      addEventListener('keydown', keys);
      showAuto();
      on.hidden = true;
      acting.enter(scene.stand, scene.homeward);
      let over = false;
      for (const b of scene.beats) { if (!going) break; await beat(b, over); over = Boolean(b.cut); }
      if (going && scene.last) {
        on.textContent = scene.last;
        on.hidden = false;
        await new Promise((done) => { on.onclick = () => { sound.play('build'); done(); }; tapped = done; });
      }
      removeEventListener('keydown', keys);
      clearTalk();
      clearSigns();
      title.classList.remove('shown');
      note.classList.remove('shown');
      on.hidden = true;
      sound.dip(1, 0.6);
      return finished;
    },
    stop() { going = finished = false; tapped(); },
  };
}

// Watch me play: the game plays itself, for ?watch=1. Loaded by index.html, and only then.
//
//   ?watch=1            any style      &style=<id>  one of STYLES in styles.js      &tv=1  inside the TV channel, so no way out of it
//   &chapter=<n>        starts at a chapter, counting from 1
//   &fast=<n>           n times as fast, for tests. 0 leaves the clock to whoever is testing: farmhammer.tick(ms, step) moves it on
//
// It taps the board as a player would (main.js's own `tap` and buttons), so every rule, camera and enemy turn is the game's. What to do comes from
// player.js, what to show from styles.js, and where to look from eye.js. The player's saves are out of reach: see the top of index.html.
import { dealHour, isNight, readNight } from '../battle/night.js';
import { distance, spot, step as beyond } from '../battle/hex.js';
import { LEVERS } from '../battle/machine.js';
import { active, find, jobsFor, sheet, sideOf } from '../battle/rules.js';
import { createEye, standing } from './eye.js';
import { STYLES } from './styles.js';

const HOME = 'https://woeman.github.io';
const asked = new URLSearchParams(location.search), tv = asked.has('tv'), fast = asked.has('fast') ? Number(asked.get('fast')) : null;
const $ = (selector) => document.querySelector(selector);
const el = (name, props) => Object.assign(document.createElement(name), props);

/* ---------- The channel page ---------- */

const friends = [HOME, location.origin];
function tell(event, more = {}) {
  if (parent === window) return;
  for (const origin of new Set(friends)) try { parent.postMessage({ app: 'watch', event, ...more }, origin); } catch { /* Not a page that is listening. */ }
}

const cloth = el('div', { id: 'watch-cloth' }), title = el('div', { id: 'watch-name' });
document.head.append(el('link', { rel: 'stylesheet', href: new URL('watch.css', import.meta.url).href }));
document.body.append(title, cloth);

/** Time in the game, which stops when it is paused, and goes on when a battle is cleared away. */
const clock = { now: 0, waiting: new Set(), wait: (ms) => new Promise((done) => clock.waiting.add({ at: clock.now + ms, done })), tick(ms) { clock.now += ms; for (const w of [...clock.waiting]) if (w.at <= clock.now) { clock.waiting.delete(w); w.done(true); } } };
const { wait } = clock;
/** Waits for something to be so. Says no if it takes too long. */
async function until(test, most = 20000) {
  for (const end = clock.now + most; !test();) { if (clock.now > end) return false; await wait(40); }
  return true;
}

/* ---------- Thinking ---------- */

function createMind() {
  const asking = new Map();
  let n = 0, worker = null, here = null;
  const plainly = async ({ open: chapter, state, id }) => { here ??= await import('./thinker.js'); return chapter ? here.open(chapter) : here.think(state, id); };
  try {
    worker = new Worker(new URL('thinker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => { const { done, failed } = asking.get(data.n) ?? {}; asking.delete(data.n); if (data.error) failed?.(new Error(data.error)); else done?.(data.answer); };
    worker.onerror = () => { worker = null; for (const { question, done, failed } of asking.values()) plainly(question).then(done, failed); asking.clear(); };
  } catch { worker = null; }
  return (question) => (worker ? new Promise((done, failed) => { asking.set(++n, { question, done, failed }); worker.postMessage({ n, ...question }); }) : plainly(question));
}
const mind = createMind();

/* ---------- Playing ---------- */

const game = () => globalThis.farmhammer;
let stage = null, eye = null, pace = 1, over = false;
const beat = (ms) => wait(ms * pace);

/** Where the game looks for a finger on this hex. The camera is so low that the height of a step would land it on the next one. */
function tapHex(cell) { const at = spot(cell), { x, y } = stage.screen(at.x, 0.2, at.z); game().tap(x, y); }
/** Presses one of the game's own buttons by the first word on it. */
function press(text, where = '#buttons') {
  const button = [...$(where).children].find((b) => b.firstChild?.textContent === text && b.getAttribute('aria-disabled') !== 'true');
  button?.click();
  return Boolean(button);
}
const settled = () => !game().busy || game().state.over;
const done = () => until(() => settled() || press('Got it'), 60000);

async function choose(id) {
  const { state } = game(), hero = find(state, id);
  if (game().chosen === id) return;
  tapHex(hero.cell);
  if (game().chosen !== id && !hero.acted) tapHex(hero.cell);
}
/** Shows the forecast for a moment, then does it. */
async function confirm(ms, again) {
  await beat(ms);
  if (game().plan) again();
}

/** The hexes a list of orders is about, for the camera: where they start, where they end, and whom they are for. */
function placesOf(actions, state) {
  const hero = find(state, actions[0].unit), out = hero ? [hero.cell] : [];
  let end = hero?.cell ?? null, on = null;
  for (const a of actions) {
    if (a.type === 'move') out.push(end = a.to);
    if (a.type === 'attack') out.push(on = find(state, a.target).cell);
    if (a.type === 'signature') { out.push(a.cell); if (a.cell !== end) on = a.cell; }
  }
  return { cells: [...new Set(out)], end, on };
}

/** One hero's orders, or one lever, given the way a player gives them. */
async function give(actions) {
  const { state } = game(), first = actions[0], hero = first.unit && find(state, first.unit), { cells, end, on } = placesOf(actions, state);
  if (first.type === 'end') { await beat(300); game().order(actions); return done(); }
  if (hero && !(first.type === 'wait')) {
    const foes = active(state, 'humans').map((u) => u.cell).sort((a, b) => distance(a, end) - distance(b, end));
    eye.between(cells[0], on ?? cells.at(-1), [...cells, ...(on === null && foes.length ? [foes[0]] : [])], {}, 850);
    await beat(450);
    await choose(hero.id);
    await beat(first.type === 'move' ? 750 : 450);
  }
  for (const action of actions) {
    if (game().state.over) return;
    const before = game().state;
    await act(action, before);
    // Whatever the taps came to, the order is given.
    if (game().state === before && !game().busy && !before.over) await game().order([action]).catch(() => game().put(before));
    if (!(await done())) game().put(game().state);
    await beat(120);
  }
}

async function act(action, state) {
  const { type } = action, unit = action.unit && find(state, action.unit), go = () => press($('#buttons .main')?.firstChild.textContent);
  if (type === 'wait') return game().order([action]);
  if (type === 'move') return tapHex(action.to);
  if (type === 'attack') {
    await choose(action.unit);
    const { cell } = find(state, action.target);
    tapHex(cell);
    return confirm(1000, () => tapHex(cell));
  }
  if (type === 'signature') {
    await choose(action.unit);
    const { name, pick } = sheet(unit).signature;
    if (!press(name)) return;
    if (pick !== 'self') { await beat(650); tapHex(action.cell); }
    return confirm(1100, go);
  }
  if (type === 'use') { await choose(action.unit); await beat(300); return void press(jobsFor(state, find(state, action.unit)).find((j) => j.id === action.job)?.name); }
  if (type === 'lever') {
    const { machine } = state, ahead = action.direction === null ? null : beyond(machine.cell, action.direction);
    eye.go([...standing(machine.cell, 5), ...(ahead === null ? [] : standing(ahead)), ...active(state, 'humans').map((u) => u.cell).sort((a, b) => distance(a, machine.cell) - distance(b, machine.cell)).slice(0, 4).flatMap((c) => standing(c))], { turn: action.direction === null ? 14 : [16, 20, -20, -16, -20, 20][action.direction], see: 12 }, 1000);
    await beat(600);
    if (!press(LEVERS[action.lever].name, '#levers')) return;
    if (ahead !== null && game().plan?.actions[0].direction !== action.direction) { await beat(500); tapHex(ahead); }
    return confirm(1100, go);
  }
  if (type === 'cut') { await choose(action.unit); await beat(300); return game().order([action]); }
  if (type === 'hand' || type === 'ring' || type === 'store' || type === 'dream') return beat(300).then(() => game().order([action]));
}

/** Follows the enemies' turn, and anything else that happens by itself. */
function watchTheirs() {
  const { play } = stage;
  stage.play = (event, state) => {
    try { if (!over) glance(event, state); } catch (error) { console.warn(error); }
    return play(event, state);
  };
}
function glance(event, state) {
  const who = event.unit !== undefined && event.unit !== null ? find(state, event.unit) : null, target = event.target ? find(state, event.target) : null;
  if (event.type === 'arrive') return eye.yield(); // The machine's own entrance.
  if (event.type === 'grow') return void wait(1).then(() => eye.all(active(state, 'fold').map((u) => u.cell), { turn: 0, see: 13, tilt: 78, tall: 4 }, 1100, { drift: 4 })); // The board gets longer, and would like to be seen from above.
  if (['harness', 'bell'].includes(event.type)) return eye.all(active(state, 'fold').map((u) => u.cell), { turn: 8, see: 11, tilt: 76, tall: 4 }, 1800, { drift: -10, push: 0.15 });
  if (event.type === 'wave') { const cells = (event.units ?? []).map((id) => find(state, id).cell); if (cells.length) eye.all(cells, { turn: 8, see: 12 }, 900); return; }
  if (!who || state.turn !== 'humans' || sideOf(who) !== 'humans') return;
  if (event.type === 'move') {
    const to = event.path.at(-1), near = active(state, 'fold').map((u) => u.cell).sort((a, b) => distance(a, to) - distance(b, to)).slice(0, 2), cells = [event.path[0], to, ...near];
    if (eye.holds(cells, 0.74) && eye.age < 9000) return;
    eye.between(to, near[0] ?? to, cells, { see: 8.5 }, 800);
  } else if (event.type === 'strike' && target && !eye.holds([who.cell, target.cell], 0.74)) eye.between(who.cell, target.cell, [], { see: 7.5 }, 600);
}

/* ---------- Chapters ---------- */

const lift = async (ms = 800) => { cloth.style.transitionDuration = `${ms}ms`; cloth.classList.add('up'); };
const drop = async (ms = 700) => { cloth.style.transitionDuration = `${ms}ms`; cloth.classList.remove('up'); title.classList.remove('on'); await wait(ms + 80); };
const quiet = (on) => document.body.toggleAttribute('data-quiet', on);
async function name([big, small = '']) {
  title.replaceChildren(el('b', { textContent: big }), el('span', { textContent: small }));
  title.classList.add('on');
  await wait(4200);
  title.classList.remove('on');
}

/** The whole field, from low down on one side, sliding across. `look` is a chapter's own idea of where to stand. */
function establish(look = {}, ms = 9000) {
  const { at = [0, 2, 0], see = 19, turn = -14, tilt = 77, to = {} } = look, aim = (v) => (aspect, height) => ({ x: v.at[0], y: v.at[1], z: v.at[2], turn: v.turn, tilt: v.tilt, fov: 36, distance: v.see / (2 * Math.tan(0.314) * Math.min(1.5, Math.max(0.75, aspect))), ox: 0, oy: height * 0.05 });
  const from = { at, see, turn, tilt };
  eye.rest();
  stage.look(aim(from), 0);
  stage.look(aim({ ...from, turn: turn + 24, see: see * 0.78, ...to }), ms, true);
}

const KINDS = {
  /** The cathedral, and the four of them in front of it. */
  async title({ ms = 9000 }) {
    eye.rest();
    quiet(false);
    if (document.body.dataset.screen !== 'title') game().toTitle();
    await wait(120);
    lift(1400);
    await wait(ms);
  },

  /** A filmed or acted scene: { mission, scene }. */
  async scene({ mission, scene, name: called }) {
    await game().fetch(mission);
    eye.rest();
    let ended = false;
    Promise.resolve(game().perform(mission, scene)).catch((error) => console.warn(error)).then(() => { ended = true; });
    await wait(120);
    lift(900);
    if (called) name(called);
    await until(() => ended, 120000);
    await drop();
  },

  async battle(chapter) {
    const { mission, player = {}, look, end = {} } = chapter;
    if (isNight(mission)) { const { key, hour } = readNight(mission); dealHour(key, hour); }
    await game().fetch(mission);
    const state = await chapter.ready;
    pace = player.pace ?? 1;
    over = false;
    game().begin(state).catch?.(console.warn);
    await until(() => document.body.dataset.screen === 'battle' && !game().busy);
    quiet(true);
    establish(look);
    await wait(150);
    lift(1000);
    if (chapter.name) name(chapter.name);
    await wait(look?.ms ?? 5200);
    quiet(false);
    let still = 0;
    while (!game().state.over) {
      if (press('Got it')) continue;
      if (game().busy) { if (!(await done())) throw new Error(`stuck in ${mission}`); continue; }
      const now = game().state, orders = await mind({ state: now, id: chapter.id });
      if (game().state !== now) continue;
      await give(orders);
      still = game().state === now ? still + 1 : 0;
      if (still > 3) throw new Error(`nothing happens in ${mission}`);
      if (end.round && game().state.round > end.round && game().state.turn === 'fold') break;
    }
    over = true;
    quiet(true);
    await wait(500);
    const ours = active(game().state, 'fold');
    if (ours.length) eye.all(ours.map((u) => u.cell), { turn: -10, tilt: 76, see: 9, tall: 3.2 }, 1500, { drift: 14, push: 0.12, lasts: 6000 });
    await wait(700);
    game().putDown();
    if (game().state.over === 'won') for (const u of ours) { stage.speak(u.id); await wait(130); }
    await wait(2300);
    await drop();
  },
};

async function run() {
  const fh = game();
  ({ stage } = fh);
  const clockwork = stage.advance;
  stage.advance = (time, real) => { clockwork(time, real); clock.tick(real); };
  eye = createEye({ stage, clock, field: () => game().state });
  watchTheirs();
  if (fast !== null) {
    fh.stop();
    let ms = 0;
    const more = () => { for (let i = 0; i < fast; i++) fh.tick(ms += 33, 33); fh.frame(ms += 1, 1); requestAnimationFrame(more); };
    if (fast) requestAnimationFrame(more);
  }
  const names = Object.keys(STYLES), id = STYLES[asked.get('style')] ? asked.get('style') : names[Math.floor(Math.random() * names.length)], { chapters, seconds } = STYLES[id];
  document.body.dataset.style = id;
  tell('ready', { game: 'farmhammer', style: id, seconds });
  const list = chapters.map((c, i) => ({ ...c, id: `${id}-${i}` })).slice(Math.max(0, Number(asked.get('chapter') ?? 1) - 1));
  /** Works out a battle before its chapter, so nobody waits for it. */
  const prepare = (c) => { if (c?.mission && !c.scene) { c.ready ??= mind({ open: c }); c.ready.catch(() => {}); } };
  for (const [i, chapter] of list.entries()) {
    prepare(chapter);
    tell('chapter', { title: chapter.name?.[0] ?? chapter.title ?? '' });
    document.body.dataset.chapter = String(i + 1);
    const soon = list[i + 1];
    if (chapter.kind !== 'battle') prepare(soon);
    try { await KINDS[chapter.kind](chapter); if (chapter.kind === 'title' && soon) await drop(); } catch (error) { console.warn('Moving on:', error); fh.putDown(); await drop(); }
  }
  document.body.dataset.chapter = 'done';
  tell('ended');
}

/* ---------- Coming and going ---------- */

addEventListener('message', ({ origin, data }) => {
  if (!friends.includes(origin) || data?.app !== 'watch' || fast !== null) return;
  if (data.do === 'pause') game()?.stop();
  if (data.do === 'play' && !playing) game()?.go();
  playing = data.do === 'play' ? true : data.do === 'pause' ? false : playing;
});
let playing = true;

if (!tv) {
  // Any key or tap gives the game back.
  const leave = () => { const url = new URL(location.href); for (const key of ['watch', 'style', 'chapter', 'fast']) url.searchParams.delete(key); location.replace(url); };
  for (const type of ['keydown', 'pointerdown']) addEventListener(type, (event) => { if (!event.isTrusted) return; event.stopImmediatePropagation(); event.preventDefault(); leave(); }, { capture: true });
} else for (const type of ['keydown', 'pointerdown', 'pointermove', 'wheel']) addEventListener(type, (event) => event.stopImmediatePropagation(), { capture: true });

const began = performance.now();
(function start() {
  if (game()?.stage && document.body.dataset.screen === 'title') return void run().catch((error) => { console.error(error); tell('failed', { reason: String(error) }); });
  if ($('#progress').hidden) return tell('failed', { reason: 'It could not load.' });
  if (performance.now() - began > 120000) return tell('failed', { reason: 'It took too long to load.' });
  setTimeout(start, 100);
})();

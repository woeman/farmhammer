// Runs the battle: turns taps into orders, plays back what the rules say, and saves after every order.
import { nextHumanAction } from './battle/ai.js';
import { cellAt } from './battle/hex.js';
import { MISSIONS, startWith } from './battle/missions.js';
import { DREAM_COST, SAVE_VERSION, act, active, approach, canAttack, canDream, createBattle, find, hooks, jobFor, movesFor, sheet, sideOf, signatureCells, threat, unitAt } from './battle/rules.js';
import { CAMPAIGN } from './campaign/missions.js';
import { DOWN, PANICKING, RUNNING, cues } from './missions/chatter.js';
import { ROSTER } from './battle/roster.js';
import { loadModels } from './scene/models.js';
import { createStage } from './scene/stage.js';
import { makeTextures } from './scene/textures.js';
import { createCampaign } from './ui/campaign.js';
import { createHud, healthWord } from './ui/hud.js';
import { pickSquad } from './ui/squad.js';
import { sound } from './ui/sound.js';
import { createStory } from './ui/story.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#view');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const saved = {
  get: (key) => { try { return JSON.parse(localStorage.getItem(`farmhammer-${key}`)); } catch { return null; } },
  set: (key, value) => { try { localStorage.setItem(`farmhammer-${key}`, JSON.stringify(value)); } catch { /* Private windows may refuse. */ } },
};
const hud = createHud();
const story = createStory({ sound });
let stage = null;

let state = createBattle();
let undo = [];         // States to go back to, until someone acts.
let chosen = null;     // The id of the hero being given orders.
let aiming = false;    // Choosing where to use that hero's signature.
let plan = null;       // Orders shown as a forecast, waiting for a second tap: { actions, key }.
let busy = true;       // Something is being played back.
let sure = false;      // End turn was tapped once with heroes still able to act.
let game = 0;          // Goes up with each new battle, so an old one stops playing.

// Where everyone stands behind the title.
const LINE_UP = [['boxer', 3, 6], ['tallow', 1, 7], ['nettle', 5, 7], ['quill', 4, 8], ['hand', 1, 0], ['foreman', 3, 0], ['gateman', 4, 1], ['hand', 6, 2]];

const wordsFor = (id) => MISSIONS[id].words ?? {};
const HEROES = new Map(Object.entries(ROSTER).filter(([, r]) => r.side === 'fold').map(([kind, r]) => [r.name, kind]));
let said = new Set();  // Which of the mission's lines have been spoken.
let chatter = new Set(); // Which everyday lines have been used in this battle.

/** A line nobody has used yet in this battle. */
function fresh(lines) {
  const left = lines?.filter((l) => !chatter.has(l)) ?? [];
  const line = left[Math.floor(Math.random() * left.length)];
  if (line) chatter.add(line);
  return line;
}

/** Says whatever the mission has to say about something that just happened. */
function listen(event) {
  const { lines } = wordsFor(state.mission);
  if (!lines) return;
  const present = new Set([...HEROES].filter(([, kind]) => active(state, 'fold').some((u) => u.kind === kind)).map(([name]) => name));
  for (const [who, text] of cues(lines, event, state, { said, names: HEROES, present })) story.line(who, text);
  saved.set('said', [...said]);
}

/* ---------- Showing where things stand ---------- */

function refresh() {
  for (const unit of state.units) hud.tag(unit);
  hud.top(state);
  stage.ready(state);
  const hero = chosen && find(state, chosen);
  if (busy) { stage.mark([]); hud.buttons([]); return; }
  if (plan) return;
  if (hero && aiming) showAiming(hero);
  else if (hero) showHero(hero);
  else showIdle();
}

const endTurn = () => {
  const left = active(state, 'fold').filter((u) => !u.acted).length;
  return { text: sure ? 'End anyway?' : 'End turn', small: left ? `${left} can still act` : '', main: !left || sure, onClick: () => {
    if (left && !sure) { sure = true; refresh(); return; }
    order([{ type: 'end' }]);
  } };
};
const undoButton = () => undo.length > 0 && { text: 'Undo', narrow: true, onClick: () => { state = undo.pop(); sound.play('tap'); clear(); stage.show(state); refresh(); } };

function showIdle() {
  stage.mark(active(state, 'fold').filter((u) => !u.acted).map((u) => [u.cell, 'path']));
  const left = active(state, 'fold').filter((u) => !u.acted);
  hud.hint(hooks(state).hint?.(state) && left.length ? hooks(state).hint(state)
    : !left.length ? 'Everyone has acted. End the turn when you are ready.'
    : state.lantern.cell !== null ? 'The lantern is down. Walk someone onto its hex, or the squad earns no Light.'
      : state.round === 1 && left.length === 4 ? 'Tap a hero to give orders. Hold a finger on anyone to see what they can do.'
        : 'Tap a hero to give orders.');
  const dream = MISSIONS[state.mission].light !== null && !state.dreamed && { text: 'Major\'s Dream', small: `${DREAM_COST} Light, once a battle`, off: !canDream(state), onClick: planDream };
  hud.buttons([undoButton(), dream, endTurn()]);
}

function showHero(hero) {
  const moves = movesFor(state, hero), marks = [[hero.cell, 'select']];
  for (const cell of moves.keys()) if (cell !== hero.cell) marks.push([cell, 'move']);
  let near = 0, reach = 0;
  const figures = active(state, 'humans').some((u) => sheet(u).hollow);
  if (!hero.acted) for (const foe of active(state, 'humans')) {
    if (canAttack(state, hero, foe)) { marks.push([foe.cell, 'target']); near++; } else if (approach(state, hero, foe) !== null) { marks.push([foe.cell, 'reach']); reach++; }
  }
  stage.mark(marks);
  const todo = hero.acted ? 'Finished for this round.'
    : near + reach ? `Tap a red ${figures ? 'figure' : 'human'} to see the hit.${reach && !near ? ` ${sheet(hero).name} will walk up first.` : ''}`
      : hero.moved ? 'No one in reach from here.' : 'Tap an amber hex to move.';
  hud.unit(hero, state.round === 1 || hero.acted ? todo : '');
  const { signature } = sheet(hero);
  const cells = signatureCells(state, hero), job = jobFor(state, hero);
  hud.buttons([
    undoButton(),
    job && { text: job.name, small: job.small, off: job.off, main: !job.off, onClick: () => { if (!job.off) order([{ type: 'use', unit: hero.id }]); } },
    MISSIONS[state.mission].light !== null && { text: signature.name, small: `${signature.cost} Light`, off: !cells.length, onClick: () => startSignature(hero, cells) },
    endTurn(),
  ]);
}

const WHY = {
  braces: 'No one is next to him.', dawn: 'No human is within 3 hexes.', warm: 'No one within 2 hexes needs it.', headlong: 'No human stands in a clear straight line within 5 hexes.', barricade: 'There is no empty hex within 3.' };

function startSignature(hero, cells) {
  const { signature } = sheet(hero);
  sound.play('tap');
  if (!cells.length) {
    hud.unit(hero, hero.acted ? `${sheet(hero).name} has already acted.` : state.light < signature.cost ? `${signature.name} needs ${signature.cost} Light. ${signature.text}` : `${WHY[signature.id]} ${signature.text}`);
    return;
  }
  if (signature.pick === 'self') return forecast([{ type: 'signature', unit: hero.id, cell: hero.cell }], hero);
  aiming = true;
  refresh();
}

function showAiming(hero) {
  const { signature } = sheet(hero);
  stage.mark([[hero.cell, 'select'], ...signatureCells(state, hero).map((cell) => [cell, signature.pick === 'foe' ? 'target' : 'power'])]);
  hud.top(state, signature.cost);
  hud.forecast(signature.name, '', signature.text);
  hud.buttons([{ text: 'Back', onClick: () => { aiming = false; refresh(); } }]);
}

function showStranger(unit) {
  stage.mark([[unit.cell, 'select'], ...[...threat(state, unit)].filter((c) => c !== unit.cell).map((c) => [c, 'threat'])]);
  hud.unit(unit, sideOf(unit) === 'humans' && sheet(unit).trait === undefined ? 'Red hexes are what he can hit next turn.' : '');
}

/* ---------- Forecasts: the rules are run on a copy, so the numbers are always right ---------- */

function forecast(actions, hero) {
  let after = state;
  const events = [];
  for (const action of actions) { if (after.over) break; const step = act(after, action); after = step.state; events.push(...step.events); }
  plan = { actions, key: JSON.stringify(actions.at(-1)) };

  const strike = events.find((e) => e.type === 'strike'), move = events.find((e) => e.type === 'move'), push = events.find((e) => e.type === 'push');
  const spent = Math.max(0, ...events.filter((e) => e.type === 'light').map((e) => state.light - e.value));
  const running = events.filter((e) => e.type === 'run' || e.type === 'heap').map((e) => e.unit);
  for (const unit of state.units) {
    const end = find(after, unit.id);
    const note = running.includes(unit.id) ? (sheet(unit).hollow ? 'Falls!' : 'Runs!') : end.hp !== unit.hp ? `${end.hp > unit.hp ? '+' : '−'}${Math.abs(end.hp - unit.hp)}` : '';
    hud.tag(unit, { after: end.hp, note });
  }
  hud.top(state, spent);

  const marks = [];
  const name = hero && sheet(hero).name, last = actions.at(-1);
  if (move) marks.push(...move.path.map((c) => [c, 'path'])); else if (hero) marks.push([hero.cell, 'select']);
  if (push) marks.push(...push.path.slice(1).map((c) => [c, 'reach']));
  const more = running.length - (strike && running.includes(strike.target) ? 1 : 0);
  const shaken = new Set(events.filter((e) => e.type === 'hurt' && e.cause === 'panic').map((e) => e.unit)).size;
  const spread = [shaken && `Panic shakes ${shaken} more`, more > 0 && strike && `${more} of them ${more === 1 ? 'runs' : 'run'} too`].filter(Boolean).join(', ');

  if (strike) {
    const target = find(state, strike.target), left = find(after, strike.target);
    marks.push([target.cell, 'target']);
    const sums = strike.parts.map(([label, value], i) => `${label} ${i ? (value > 0 ? '+' : '−') : ''}${Math.abs(value)}`).join(', ');
    hud.forecast(`${name} hits for ${strike.amount}.`, left.out ? (sheet(target).hollow ? 'It falls in a heap!' : `${sheet(target).name} runs!`) : `${sheet(target).name} keeps ${left.hp} ${healthWord(target)}.`, sums, spread && `${spread}.`, last.type === 'signature' && sheet(hero).signature.id === 'braces' && !left.out && 'Then he has no Guard until your next turn ends.');
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: last.type === 'signature' ? sheet(hero).signature.name : 'Hit', small: 'or tap the target again', main: true, onClick: confirm }]);
  } else if (last.type === 'dream') {
    hud.forecast('Major\'s Dream.', running.length ? `${running.length} will run.` : '', 'Every ally recovers 3 Grit and every human loses 2 Nerve. Once a battle.');
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: 'Wake the skull', small: `${DREAM_COST} Light`, main: true, onClick: confirm }]);
  } else {
    const { signature } = sheet(hero);
    const lit = events.find((e) => e.type === 'dawn');
    if (lit) marks.push(...lit.units.map((id) => [find(state, id).cell, 'target']));
    const healed = events.find((e) => e.type === 'heal'), braced = events.find((e) => e.type === 'brace');
    if (braced) marks.push(...braced.units.map((id) => [find(state, id).cell, 'power'])); else marks.push([last.cell, 'power']);
    hud.forecast(`${signature.name}.`, lit ? `Shakes ${lit.units.length}${running.length ? `, and ${running.length} will run` : ''}.` : healed ? `${sheet(find(state, healed.unit)).name} recovers ${healed.amount} Grit.` : braced ? `Covers ${braced.units.map((id) => sheet(find(state, id)).name).join(', ')}.` : '', signature.text);
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: signature.name, small: `${signature.cost} Light`, main: true, onClick: confirm }]);
  }
  stage.mark(marks);
}

function planDream() {
  sound.play('tap');
  if (canDream(state)) return forecast([{ type: 'dream' }], null);
  hud.hint(state.lantern.carrier ? `Major's Dream needs ${DREAM_COST} Light. You have ${state.light}. Every human who runs gives 1 more.` : 'Someone has to carry the lantern first.');
}

function clear() { chosen = plan = null; aiming = sure = false; }
function back() { plan = null; sound.play('tap'); refresh(); }
function confirm() { const { actions } = plan; clear(); order(actions); }

/* ---------- Giving orders and playing them back ---------- */

async function order(actions) {
  const now = game, by = chosen;
  busy = true;
  plan = null; sure = false;
  refresh();
  for (const action of actions) {
    if (state.over) break;
    if (action.type === 'move' && state.turn === 'fold') undo.push(state); else undo = [];
    const result = act(state, action);
    state = result.state;
    saved.set('battle', state);
    await playBack(result.events);
    if (game !== now) return;
  }
  stage.turnToFoes(state);
  if (state.over) return finish();
  if (state.turn === 'humans') return humansTurn();
  busy = false;
  // Keep giving orders to someone who has only walked.
  chosen = by && !find(state, by).acted && !find(state, by).out ? by : null;
  aiming = false;
  refresh();
}

async function humansTurn() {
  const now = game;
  busy = true;
  hud.hint(wordsFor(state.mission).enemies ?? 'The Deedholders are moving.');
  refresh();
  while (state.turn === 'humans' && !state.over) {
    const action = nextHumanAction(state);
    const result = act(state, action);
    state = result.state;
    saved.set('battle', state);
    await playBack(result.events);
    if (game !== now) return;
    if (action.type === 'attack') await stage.wait(260);
  }
  stage.turnToFoes(state);
  if (state.over) return finish();
  clear();
  busy = false;
  refresh();
}

async function playBack(events) {
  for (const event of events) {
    const unit = event.unit && find(state, event.unit);
    const noise = {
      move: 'step', push: 'step', heal: 'heal', brace: 'brace', build: 'build', run: 'run', panic: 'panic', down: 'down', dream: 'dream', lantern: 'heal',
      take: 'heal', lift: 'panic', drop: 'hit', land: 'heavy', roll: 'step', halt: 'brace', pin: 'build', join: 'heal', dawn: 'dream', winch: 'panic', rise: 'step', heap: 'hit', step: 'heal', bare: 'build', sunrise: 'won',
    }[event.type];
    if (noise) sound.play(noise);
    if (event.type === 'strike') setTimeout(() => sound.play(event.heavy || unit.kind === 'boxer' ? 'heavy' : ['quill', 'fowler'].includes(unit.kind) ? 'shot' : 'hit'), 380);
    if (event.type === 'light') hud.top({ ...state, light: event.value });
    if (event.type === 'hurt' || event.type === 'heal') {
      hud.tag(unit, { hp: event.hp, out: false });
      hud.float(stage.above(event.unit), `${event.type === 'heal' ? '+' : '−'}${event.amount}`, { color: event.type === 'heal' ? '#ffd27a' : sideOf(unit) === 'humans' ? '#dfe6ff' : '#ff8a6b' });
      if (event.type === 'hurt' && event.cause === 'strike') navigator.vibrate?.(18);
    }
    if (event.type === 'run') { hud.hideTag(event.unit); const line = fresh(RUNNING[unit.kind]); if (line) hud.float(stage.above(event.unit), line, { words: true }); }
    if (event.type === 'heap') hud.hideTag(event.unit);
    if (event.type === 'panic' && Math.random() < 0.5) {
      const near = active(state, 'humans').find((u) => !event.holding.includes(u.id)), line = near && fresh(PANICKING);
      if (line) hud.float(stage.above(near.id), line, { words: true });
    }
    if (event.type === 'down') { hud.hideTag(event.unit); story.line(sheet(unit).name, DOWN[unit.kind]); }
    if (event.type === 'pin') hud.float(stage.above(event.unit), event.left ? `${event.left} left` : 'The last pin!', { words: true });
    if (event.type === 'halt') hud.float(stage.above(event.unit), 'The wagon stops', { words: true });
    if (event.type === 'turn') {
      hud.top(state);
      sound.play('turn');
      await hud.banner(event.side === 'fold' ? `Round ${event.round}` : wordsFor(state.mission).turn ?? 'The Deedholders', stage.wait);
    }
    listen(event);
    await stage.play(event, state);
    if (['wave', 'rise', 'join'].includes(event.type)) for (const id of event.units ?? [event.unit]) hud.tag(find(state, id));
  }
}

async function finish() {
  const now = game, won = state.over === 'won', { mission } = state, words = wordsFor(mission);
  const result = { rounds: state.round, standing: active(state, 'fold').length, down: state.units.filter((u) => sideOf(u) === 'fold' && u.out).length, goal: state.goal };
  saved.set('battle', null);
  justWon = won && campaign.win(mission, result) ? mission : null;
  clear();
  stage.mark([]);
  hud.top(state);
  sound.play(state.over);
  await stage.wait(words.lines && won ? 2600 : 1300);
  if (game !== now) return;
  story.hush();
  const end = state;
  const extra = won && CAMPAIGN.missions.find((m) => m.id === mission)?.extraMet?.(result);
  if (won && words.after) {
    await tell(mission, words.after, { cast: words.castAfter, last: extra && words.glimpse ? 'Tap to go on' : 'Done' });
    if (game !== now) return;
    if (extra && words.glimpse) await tell(mission, [['The skull remembers', words.glimpse]], { cast: words.castAfter, small: 'You met the extra goal', last: 'Done' });
    if (game !== now) return;
    state = end;
  }
  hud.end(end, words);
  $('#to-map').classList.toggle('main', won);
  $('#again').classList.toggle('main', !won);
  $('#again').textContent = won ? 'Play again' : 'Try again';
  hud.screen('end');
}

/** Plays a scene in the mission's own place, with whoever is in it looking at the player. */
function tell(id, scene, { cast = wordsFor(id).cast, ...options } = {}) {
  busy = true;
  hud.clear();
  if (cast) {
    state = createBattle(id, cast);
    stage.show(state);
    stage.pose(state);
    stage.mark([]);
    stage.setView('title', true);
  }
  return story.scene(scene, { ...options, onLine: (name) => { const kind = HEROES.get(name); if (cast?.some(([who]) => who === kind)) stage.speak(kind); } });
}

async function begin(from, id = 'tool-yard', start = MISSIONS[id].start) {
  game++;
  story.stop();
  story.hush();
  state = from ?? createBattle(id, start);
  lastStart = start;
  justWon = null;
  undo = [];
  said = new Set(from ? saved.get('said') : []);
  chatter = new Set();
  clear();
  busy = true;
  saved.set('battle', state);
  hud.clear();
  stage.show(state);
  hud.setting(MISSIONS[state.mission], CAMPAIGN.missions.find((m) => m.id === state.mission)?.name);
  hud.screen('battle');
  hud.top(state);
  measure();
  refresh();
  hud.hint('');
  const now = game;
  await stage.setView('board');
  if (game !== now) return;
  if (state.over) return finish();
  if (state.turn === 'humans') return humansTurn();
  if (!from) listen({ type: 'start' });
  busy = false;
  refresh();
}

/* ---------- Between battles ---------- */

let lastStart = null; // Who went last time, for trying again.
let justWon = null; // A mission won for the first time, until the map has shown it.
/** A battle that was left half done, if this version of the game can still read it. */
const halfDone = () => { const old = saved.get('battle'); return old?.version === SAVE_VERSION && !old.over ? old : null; };
const campaign = createCampaign({ saved, sound, calm, onPlay: play, unfinished: () => halfDone()?.mission ?? null });

/** Starts a mission from the map. Every mission with `built: true` needs a battle in battle/missions.js. */
async function play(id, resume) {
  if (resume) return begin(halfDone());
  const now = ++game, { squad, words } = MISSIONS[id];
  if (words?.before) await tell(id, words.before, { last: squad ? 'Choose who goes' : 'Begin' });
  if (game !== now) return;
  if (!squad) return begin(null, id);
  const heroes = await pickSquad(squad, sound);
  if (game !== now) return;
  if (!heroes) return toMap();
  begin(null, id, startWith(id, heroes));
}

/** Stops the battle on screen. It was saved after the last order, so it can be carried on later. */
function putDown() {
  game++;
  busy = true;
  story.stop();
  story.hush();
  clear();
  $('#menu').close();
}

function toMap() {
  putDown();
  campaign.open(justWon);
  justWon = null;
}

function toTitle() {
  putDown();
  const half = halfDone();
  $('#resume').hidden = !half;
  $('#start').textContent = half ? 'Farm map' : campaign.started ? 'Continue' : 'Begin the Rebellion';
  $('#start').classList.toggle('main', !half);
  undo = [];
  state = createBattle('tool-yard', LINE_UP);
  stage.show(state);
  stage.pose(state);
  stage.mark([]);
  stage.setView('title');
  hud.screen('title');
}

/* ---------- Taps ---------- */

function tap(x, y) {
  if (busy) return;
  sure = false;
  const { cell, body } = stage.pick(x, y, state);
  const hero = chosen && find(state, chosen);

  if (hero && aiming) {
    const cells = signatureCells(state, hero);
    const at = cells.includes(cell) ? cell : body && cells.includes(find(state, body).cell) ? find(state, body).cell : null;
    if (at === null) { aiming = false; plan = null; return refresh(); }
    const action = { type: 'signature', unit: hero.id, cell: at };
    if (plan?.key === JSON.stringify(action)) return confirm();
    sound.play('tap');
    return forecast([action], hero);
  }

  // A tap means the hex under it, unless that hex is no use and the finger is on somebody's body.
  let unit = cell === null ? null : unitAt(state, cell);
  const canWalk = hero && cell !== hero.cell && movesFor(state, hero).has(cell);
  if (!unit && !canWalk && body) unit = find(state, body);

  if (!unit) {
    plan = null;
    if (canWalk) return order([{ type: 'move', unit: hero.id, to: cell }]);
    clear();
    return refresh();
  }
  sound.play('tap');
  if (sideOf(unit) === 'fold') {
    plan = null;
    chosen = chosen === unit.id ? null : unit.id;
    return refresh();
  }
  if (!hero || hero.acted) { clear(); refresh(); return showStranger(unit); }
  const actions = [{ type: 'attack', unit: hero.id, target: unit.id }];
  if (plan?.key === JSON.stringify(actions[0])) return confirm();
  if (!canAttack(state, hero, unit)) {
    const from = approach(state, hero, unit);
    if (from === null) { plan = null; refresh(); return hud.unit(unit, `${sheet(hero).name} cannot reach him this round.`); }
    actions.unshift({ type: 'move', unit: hero.id, to: from });
  }
  forecast(actions, hero);
}

function hold(x, y) {
  if (busy) return;
  const { cell, body } = stage.pick(x, y, state);
  const unit = (cell !== null && unitAt(state, cell)) || (body && find(state, body));
  if (!unit) return;
  navigator.vibrate?.(8);
  clear();
  refresh();
  showStranger(unit);
}

const fingers = new Map();
let press = null, gap = 0;
canvas.addEventListener('pointerdown', (event) => {
  sound.wake();
  fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  try { canvas.setPointerCapture(event.pointerId); } catch { /* The finger may already be gone. */ }
  gap = 0;
  clearTimeout(press?.timer);
  press = fingers.size > 1 ? null : { x: event.clientX, y: event.clientY, moved: false, timer: setTimeout(() => { if (press && !press.moved) { hold(press.x, press.y); press = null; } }, 450) };
});
canvas.addEventListener('pointermove', (event) => {
  const last = fingers.get(event.pointerId);
  if (!last) return;
  const at = { x: event.clientX, y: event.clientY };
  fingers.set(event.pointerId, at);
  if (press && Math.hypot(at.x - press.x, at.y - press.y) > 12) { press.moved = true; clearTimeout(press.timer); }
  if (fingers.size === 1) { if (!press || press.moved) stage.drag(at.x - last.x, at.y - last.y); return; }
  const [a, b] = [...fingers.values()], wide = Math.hypot(a.x - b.x, a.y - b.y);
  if (gap) stage.pinch(gap / wide);
  gap = wide;
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (event) => {
  fingers.delete(event.pointerId);
  gap = 0;
  clearTimeout(press?.timer);
  if (type === 'pointerup' && press && !press.moved) tap(press.x, press.y);
  press = null;
});
canvas.addEventListener('wheel', (event) => { event.preventDefault(); stage.pinch(Math.exp(event.deltaY * 0.001)); }, { passive: false });
canvas.addEventListener('contextmenu', (event) => event.preventDefault());
addEventListener('keydown', (event) => {
  if (busy || $('#menu').open) return;
  if (event.key === 'Escape') { if (plan) back(); else { clear(); refresh(); } }
  if (event.key === 'Enter' && plan && event.target === document.body) confirm();
});

$('#start').addEventListener('click', () => { sound.wake(); sound.play('tap'); toMap(); });
$('#resume').addEventListener('click', () => { sound.wake(); play(halfDone()?.mission, true); });
$('#map-back').addEventListener('click', toTitle);
$('#to-map').addEventListener('click', toMap);
$('#leave').addEventListener('click', toMap);
$('#again').addEventListener('click', () => begin(null, state.mission, lastStart ?? undefined));
$('#open-menu').addEventListener('click', () => $('#menu').showModal());
$('#close-menu').addEventListener('click', () => $('#menu').close());
$('#restart').addEventListener('click', () => { $('#menu').close(); begin(null, state.mission, lastStart ?? undefined); });
const showMute = () => { $('#mute').textContent = sound.on ? 'Sound: on' : 'Sound: off'; };
$('#mute').addEventListener('click', () => { sound.on = !sound.on; sound.wake(); saved.set('sound', sound.on); showMute(); });

/* ---------- Drawing ---------- */

/** Tells the stage how much of the screen the top bar and the order card leave free. */
function measure() {
  if (!stage) return;
  const width = innerWidth, height = innerHeight;
  const top = $('#top').getBoundingClientRect().bottom, panel = $('#panel').getBoundingClientRect();
  const beside = panel.left > width / 3;
  stage.resize({ width, height }, { left: 4, top: top + 12, width: (beside ? panel.left + 30 : width) - 8, height: (beside ? height - 10 : panel.top + 14) - top - 12 });
}
addEventListener('resize', measure);

let last = 0, slow = 20, running = true;
/** Moves the game on by `step` milliseconds without drawing the 3D picture. */
function tick(ms, step) {
  stage.advance(calm.matches && !stage.moving ? 2 : ms / 1000, step);
  if (document.body.dataset.screen !== 'loading') hud.place(state, stage.above);
  if (document.body.dataset.screen === 'battle') hud.signs(stage.labels());
}
function frame(ms, step) {
  tick(ms, step);
  stage.draw(ms / 1000);
}
function loop(ms) {
  if (!running) return;
  requestAnimationFrame(loop);
  const step = Math.min(100, ms - last);
  if (document.body.dataset.screen === 'map') { last = ms; return; } // The map is a picture, so the 3D can rest.
  // With nothing going on, half the frames are plenty, and kinder to the battery.
  if (!stage.moving && !fingers.size && step < 30) return;
  last = ms;
  if (stage.moving) {
    // Keep it smooth: when a phone falls behind, draw fewer pixels.
    slow = slow * 0.95 + step * 0.05;
    if (slow > 30 && stage.quality > 0.5) { stage.quality -= 0.15; slow = 20; }
  }
  frame(ms, step);
}

async function start() {
  const bar = $('#progress');
  const models = await loadModels((done) => { bar.value = done; });
  stage = createStage({ canvas, ...models, textures: makeTextures(), calm });
  sound.on = saved.get('sound') ?? true;
  showMute();
  measure();
  toTitle();
  frame(0, 0);
  requestAnimationFrame(loop);
}

start().catch((error) => {
  console.error(error);
  $('#loading p').textContent = 'The yard could not load. Check your connection, then reload the page.';
  $('#progress').hidden = true;
});

// For tests, and for stepping through frames by hand.
globalThis.farmhammer = {
  get state() { return state; },
  get busy() { return busy; },
  begin, play, tap, tick, frame,
  stop: () => { running = false; },
  go: () => { running = true; requestAnimationFrame(loop); },
  point: (col, row) => stage.cellPoint(cellAt(col, row)),
};

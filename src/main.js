// Runs the battle: turns taps into orders, plays back what the rules say, and saves after every order.
import { nextHumanAction } from './battle/ai.js';
import { COLS, DIRECTIONS, ROWS, cellAt, distance, spot } from './battle/hex.js';
import { LEVERS, STRAIN_CHOKE, STRAIN_COST, STRAIN_SAFE, canPull, canRing, driveLine, driveSweep, pullsLeft, restedGrit, stillHere, threshCells } from './battle/machine.js';
import { MISSIONS, startWith } from './battle/missions.js';
import { isNight } from './battle/night.js';
import { ROSTER } from './battle/roster.js';
import { BLAST, DREAM_COST, SAVE_VERSION, act, active, approach, approachMachine, canAttack, canDream, canOpenStore, createBattle, danger, find, hasSkull, hooks, jobsFor, movesFor, pathTo, sheet, showsLight, sideOf, signatureCells, terrainAt, threat, unitAt } from './battle/rules.js';
import { bearer, handsFor, hasLamp } from './battle/lamp.js';
import { CHANGES } from './missions/changes.js';
import { CLAY } from './missions/the-last-furrow.js';
import { DOORSTEP, YARD } from './missions/the-door.js';
import { DOUBTING, DOWN, FUSE, LAYING, LEVIED, PANICKING, PANICKING_AS, RUNNING, STIRRING, WAKING, cues } from './missions/chatter.js';
import { createPace } from './render/pace.js';
import { loadModels } from './scene/models.js';
import { createStage } from './scene/stage.js';
import { loadSurfaces, makeTextures } from './scene/textures.js';
import { GRAFTS, temperable, wornBy } from './battle/grafts.js';
import { temperOf } from './battle/tempers.js';
import { missionOf } from './campaign/missions.js';
import { createCampaign } from './ui/campaign.js';
import { choose } from './ui/choice.js';
import { createDoor, theEnd } from './ui/door.js';
import { createHud, healthWord } from './ui/hud.js';
import { createRota } from './ui/rota.js';
import { pickSquad } from './ui/squad.js';
import { sound } from './ui/sound.js';
import { createStory } from './ui/story.js';
import { createTaunter } from './ui/taunter.js';
import { createTemperScreen } from './ui/tempers.js';
import { cry, plate } from './ui/feat-plate.js';
import { createPlay } from './ui/play.js';
import { WALK, createWalk } from './ui/walk.js';

const $ = (selector) => document.querySelector(selector);
const canvas = $('#view');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const saved = {
  get: (key) => { try { return JSON.parse(localStorage.getItem(`farmhammer-${key}`)); } catch { return null; } },
  set: (key, value) => { try { localStorage.setItem(`farmhammer-${key}`, JSON.stringify(value)); } catch { /* Private windows may refuse. */ } },
};
const hud = createHud();
const story = createStory({ sound });
/** What the farmers shout. See missions/taunts.js. */
const taunts = createTaunter({ sound, talking: () => story.talking, gesture: (...how) => stage.gesture(...how), say: (id, text, ms) => hud.float(stage.above(id), text, { words: true, taunt: ms }) });
let loadFor = null;
let stage = null;

let state = createBattle();
let undo = [];         // States to go back to, until someone acts.
let chosen = null;     // The id of the hero being given orders.
let aiming = false;    // Choosing where to use that hero's signature, or 'hand' while choosing who gets the lamp.
let plan = null;       // Orders shown as a forecast, waiting for a second tap: { actions, key }.
let busy = true;       // Something is being played back.
let sure = false;      // End turn was tapped once with heroes still able to act.
let taught = null;     // The last lesson the player has read in this battle.
let game = 0;          // Goes up with each new battle, so an old one stops playing.

// Behind the title: who is there, and exactly where they stand: [x, height, z].
const LINE_UP = [['boxer', 3, 6], ['tallow', 1, 5], ['nettle', 5, 5], ['quill', 6, 5]];
const STAND = { boxer: [-0.43, 0.97, 3], tallow: [-2.35, 0.67, 1.9], nettle: [1.5, 0.67, 1.5], quill: [2.75, 0.3, 3.2] };

/** A mission's story: its own `words`, or the same parts written on the mission itself. */
function wordsFor(id) {
  const { words, before, after, ending, cast, castAfter, standAfter, lyingAfter, glimpse } = MISSIONS[id];
  return words ?? { before, after, cast, castAfter, standAfter, lyingAfter, glimpse, won: ending.won, lost: { '': ending.lost, ...ending.why } };
}
/** Everyone by the name they speak under, and those of them who fight. */
const PEOPLE = new Map(Object.entries(ROSTER).map(([kind, r]) => [r.name, kind]));
const HEROES = new Map([...PEOPLE].filter(([, kind]) => ROSTER[kind].side === 'fold' && !ROSTER[kind].story));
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
  saved.set(slot('said'), [...said]);
}

/** Nights on the rota are saved beside the campaigns' battle, not over it. */
const slot = (key) => (isNight(state.mission) ? `night-${key}` : key);

/* ---------- Showing where things stand ---------- */

/** What to call the other side: humans, straw figures, or neighbours who aren't themselves. */
function foes(n = 1) {
  const here = active(state, 'humans'), them = (here.length ? here : state.units.filter((u) => sideOf(u) === 'humans')).map(sheet);
  const [one, many] = them.some((s) => s.wintered || s.animal) ? ['enemy', 'enemies'] : them.some((s) => s.hollow) ? ['figure', 'figures'] : ['human', 'humans'];
  return n === 1 ? one : many;
}
/** What happens to somebody at 0. */
const goes = (unit) => (sheet(unit).hollow ? 'Falls!' : sheet(unit).wintered ? 'Wakes!' : 'Runs!');

function refresh() {
  for (const unit of state.units) hud.tag(unit);
  hud.top(state);
  hud.engine(state);
  hud.levers();
  stage.ready(state);
  const hero = chosen && find(state, chosen);
  if (busy) { stage.mark([]); hud.buttons([]); return; }
  if (plan) return;
  if (hero && aiming) showAiming(hero);
  else if (hero) showHero(hero);
  else showIdle();
}

const endTurn = () => {
  const left = active(state, 'fold').filter((u) => !u.acted).length + pullsLeft(state);
  const levers = pullsLeft(state);
  return { text: sure ? 'End anyway?' : 'End turn', small: sure && hooks(state).careful?.(state) ? wordsFor(state.mission).caught ?? 'They will see you' : levers ? `${levers} ${levers === 1 ? 'lever' : 'levers'} left` : left ? `${left} can still act` : '', main: !left || sure, onClick: () => {
    if ((left || hooks(state).careful?.(state)) && !sure) { sure = true; refresh(); return; }
    order([{ type: 'end' }]);
  } };
};
const undoButton = () => undo.length > 0 && { text: 'Undo', narrow: true, onClick: () => { state = undo.pop(); sound.play('tap'); clear(); stage.show(state); refresh(); } };

function showIdle() {
  const coming = state.waves.filter((w) => w.round <= state.round + 1).flatMap((w) => w.units.map(([, col, row]) => cellAt(col, row)));
  stage.mark([...active(state, 'fold').filter((u) => !u.acted).map((u) => [u.cell, 'path']), ...coming.map((cell) => [cell, 'wave'])]);
  if (state.machine) return showMachine();
  const left = active(state, 'fold').filter((u) => !u.acted);
  const rope = canRing(state), careful = sure && hooks(state).careful?.(state);
  hud.hint(careful ? careful : hooks(state).hint?.(state) && left.length ? hooks(state).hint(state)
    : !left.length ? 'Everyone has acted. End the turn when you are ready.'
    : state.lantern.cell !== null ? hasLamp(state) ? 'The lamp is down. Walk someone onto its hex to pick it up.' : 'The lantern is down. Walk someone onto its hex, or the squad earns no Light.'
      : state.round === 1 && left.length === 4 ? `${state.bell ? '' : 'Make every human run. '}Tap a hero to give orders, or hold a finger on anyone to see what they can do.`
        : rope ? 'Ring for Boxer now, or let him sleep another round and wake stronger.'
          : state.bell?.rope && state.round >= state.bell.rope ? 'You can ring again at the start of the next round, before anyone moves.'
            : state.bell ? 'Hold until something changes. Blue rings show where more men will come.' : 'Tap a hero to give orders.');
  hud.buttons([undoButton(), skipButton(), ringButton(), storeButton(), dreamButton(), endTurn()]);
}

/** For a battle that is only lessons, and a player who has had them. */
const skipButton = () => hooks(state).skip && { text: hooks(state).skip.text, onClick: askSkip };
function askSkip() {
  const { ask, about, yes } = hooks(state).skip, actions = [{ type: 'skip' }];
  sound.play('tap');
  hud.lesson();
  chosen = null;
  plan = { actions, key: JSON.stringify(actions[0]) };
  stage.mark([]);
  hud.forecast(ask, '', about);
  hud.buttons([{ text: 'Back', onClick: () => { plan = null; busy = false; sound.play('tap'); teach(); } }, { text: yes, main: true, onClick: confirm }]);
}

/** Stops to explain a word the first time it matters, then lets the player carry on. */
function teach() {
  const lesson = hooks(state).lesson?.(state);
  busy = Boolean(lesson && lesson.id !== taught);
  if (!busy) return refresh();
  refresh();
  stage.mark(lesson.shows?.(state) ?? []);
  hud.lesson(lesson);
  hud.buttons([skipButton(), { text: 'Got it', main: true, onClick: () => { sound.play('tap'); taught = lesson.id; busy = false; hud.lesson(); refresh(); } }]);
}

/** Where the mission wants the next tap, if it is teaching. */
const pointing = () => (busy || state.over || state.turn !== 'fold' ? null : hooks(state).point?.(state, { chosen, aiming, plan: plan?.actions ?? null }));

/** The bell rope, where the player decides when Boxer wakes. */
const ringButton = () => state.bell?.rope && { text: 'Ring for Boxer', small: `${restedGrit(state)} Grit if he wakes now`, off: !canRing(state), onClick: planRing };
function planRing() {
  sound.play('tap');
  if (!canRing(state)) return hud.hint(state.round < state.bell.rope ? `The rope is frozen until round ${state.bell.rope}. Let him sleep.` : 'The rope can only be pulled before anyone moves or acts. Try at the start of the next round.');
  const actions = [{ type: 'ring' }];
  plan = { actions, key: JSON.stringify(actions[0]) };
  stage.mark([]);
  hud.forecast('Ring the bell.', `Boxer wakes with ${restedGrit(state)} Grit.`, `One more round of sleep is worth ${state.bell.rest} Grit. Once he is up, the fire burns for ${state.bell.fire} rounds, and everyone on foot gets some Grit back.`);
  hud.buttons([{ text: 'Let him sleep', onClick: back }, { text: 'Ring', main: true, onClick: confirm }]);
}

/** Says who could hit a hero where they stand, or nothing when they are safe. */
function riskText(at, hero) {
  if (hooks(at).unfallen) return ''; // Nobody can fall in a dream.
  if (hooks(at).quiet?.(at)) return hooks(at).careful?.(at) ?? '';
  const { count, down, blast } = danger(at, hero, [hero.cell]).get(hero.cell);
  const name = sheet(hero).name, many = `${count} ${foes(count)}`;
  if (blast) {
    const what = hooks(at).blast?.(at, hero.cell) ? hooks(at).blastText(at, name) : `A charge goes off here when you end the turn. It takes ${BLAST} from ${name}.`;
    return down ? `${what} ${name} could go down.` : what;
  }
  if (!count) return '';
  return down ? `${name} could go down here: ${many} in reach.` : `${many} could hit ${name} here next turn.`;
}

function showHero(hero) {
  const moves = movesFor(state, hero), marks = [[hero.cell, 'select']];
  const risks = danger(state, hero, [hero.cell, ...moves.keys()]);
  for (const cell of moves.keys()) if (cell !== hero.cell) marks.push([cell, 'move']);
  if (!hooks(state).unfallen && !hooks(state).quiet?.(state)) for (const [cell, { count, down, blast }] of risks) if (count || blast) marks.push([cell, down ? 'peril' : 'risk']);
  const loud = hooks(state).creaks ? [...moves.keys()].filter((cell) => cell !== hero.cell && pathTo(state, hero, cell).slice(1).some((c) => hooks(state).creaks(state, c))) : [];
  marks.push(...loud.map((cell) => [cell, 'creak']));
  let near = 0, reach = 0;
  if (!hero.acted) for (const foe of active(state, 'humans')) {
    if (canAttack(state, hero, foe)) { marks.push([foe.cell, 'target']); near++; } else if (approach(state, hero, foe) !== null) { marks.push([foe.cell, 'reach']); reach++; }
  }
  stage.mark(marks);
  const todo = hero.acted ? 'Finished for this round.'
    : near + reach ? `Tap a red ${foes()} to see the hit.${reach && !near ? ` ${sheet(hero).name} will walk up first.` : ''}`
      : hero.moved ? 'No one in reach from here.' : `Tap an amber hex to move.${loud.length ? ' White triangle: the way there creaks.' : hooks(state).unfallen || hooks(state).quiet?.(state) ? '' : ` Red triangle: ${foes(2)} could hit you there.`}`;
  const here = hero.moved || hero.acted ? riskText(state, hero) : '';
  hud.unit(hero, here || (state.round === 1 || hero.acted || hooks(state).point ? todo : ''), state);
  if (pointing()) hud.unit(hero, hooks(state).hint(state), state);
  const { signature } = sheet(hero);
  const cells = signatureCells(state, hero);
  hud.buttons([
    undoButton(),
    handButton(hero),
    ...jobsFor(state, hero).map((job) => ({ text: job.name, small: job.small, off: job.off, main: !job.off, onClick: () => { if (!job.off) order([{ type: 'use', unit: hero.id, job: job.id }]); } })),
    showsLight(state) && { text: signature.name, small: `${signature.cost} Light`, off: !cells.length, main: Boolean(pointing()?.signature), onClick: () => startSignature(hero, cells) },
    approachMachine(state, hero) === null ? endTurn() : { text: 'Cut a chain', small: `${state.machine.chains.length} on the legs`, main: true, onClick: () => planCut(hero) },
  ]);
}

/** Damson's lamp goes to somebody else, once a round, for nothing. */
const handButton = (hero) => bearer(state)?.id === hero.id && handsFor(state).length > 0 && { text: 'Hand it on', small: 'The lamp, for free', main: Boolean(state.lantern.dim), onClick: startHand };
function startHand() {
  sound.play('tap');
  const near = handsFor(state);
  if (near.length === 1) return forecast([{ type: 'hand', to: near[0].id }], bearer(state));
  aiming = 'hand';
  refresh();
}

/* ---------- The Thunderplough's levers ---------- */

const dreamButton = () => showsLight(state) && hasSkull(state) && state.lightMost >= DREAM_COST && !state.dreamed && { text: 'Major\'s Dream', small: `${DREAM_COST} Light, once a battle`, off: !canDream(state), onClick: planDream };
/** The farm's store of light, if it chose to keep one. */
const storeButton = () => state.store && { text: state.store === 'full' ? 'Open the store' : 'Store is empty', small: state.store === 'full' ? hooks(state).storeText ?? `${state.gives} Light, once a battle` : '', off: !canOpenStore(state), onClick: openStore };
function openStore() {
  if (canOpenStore(state)) return order([{ type: 'store' }]);
  sound.play('tap');
  hud.hint(state.store === 'spent' ? 'The store has been opened in this battle.' : hooks(state).openStore ? 'There is no Strain to take off yet.' : 'The lantern is full, so there is nowhere to put more Light.');
}

function leverRow() {
  return Object.fromEntries(Object.keys(LEVERS).map((id) => [id, { pulled: state.machine.pulled.includes(id), off: !canPull(state, id), onClick: () => startLever(id) }]));
}

function showMachine() {
  const { choked, chains, fire } = state.machine, pulls = pullsLeft(state), men = stillHere(state).length, who = state.bell.counts === 'tractor' ? 'must be stopped' : 'must run';
  hud.levers(leverRow());
  hud.hint(choked ? 'The furnace is choked. No levers this round, so guard the legs.'
    : chains.length && pulls ? `${chains.length === 1 ? 'A chain is' : `${chains.length} chains are`} on the legs. Tap a hero to cut one.`
      : hooks(state).hint?.(state) ? hooks(state).hint(state)
      : fire === 1 ? `Last round of fire. ${men > state.bell.mayRemain ? `${men - state.bell.mayRemain} more ${who}.` : 'Hold on.'}`
        : pulls ? `Pull ${pulls === 1 ? 'one more lever' : 'two levers'}, and give the heroes their orders.` : 'Give the heroes their orders.');
  hud.buttons([undoButton(), storeButton(), dreamButton(), endTurn()]);
}

/** The ways a lever could point now, with how much Nerve each would cost the men. */
function ways(lever) {
  return DIRECTIONS.filter((d) => lever !== 'drive' || driveLine(state, d).length > 1).map((direction) => {
    const action = { type: 'lever', lever, direction }, { events } = act(state, action);
    const worth = events.reduce((sum, e) => sum + (e.type === 'run' ? 4 : e.type === 'hurt' ? e.amount : 0), 0);
    return { action, worth };
  });
}

function startLever(lever) {
  sound.play('tap');
  const { machine } = state;
  if (!canPull(state, lever)) {
    plan = null;
    return hud.forecast(`${LEVERS[lever].name}.`, '', machine.choked ? 'The furnace is choked until next round.' : machine.pulled.includes(lever) ? 'Already pulled this round. Each lever works once a round.'
      : machine.pulled.length > 1 ? 'Two levers is all he can pull in a round.' : 'No room to walk, or too many chains on the legs.');
  }
  if (!LEVERS[lever].aimed) return forecast([{ type: 'lever', lever, direction: null }], null);
  // Start with the best way. A tap on another side of the machine turns it.
  forecast([ways(lever).sort((a, b) => b.worth - a.worth)[0].action], null);
}

/** Turns a planned lever towards a tapped hex. Tapping the same way twice pulls it. */
function turnLever(cell) {
  const action = plan.actions[0];
  if (cell === null || cell === state.machine.cell || !LEVERS[action.lever].aimed) return back();
  const from = spot(state.machine.cell), to = spot(cell);
  const direction = (Math.round(Math.atan2(to.z - from.z, to.x - from.x) / (Math.PI / 3)) + 6) % 6;
  if (direction === action.direction) return confirm();
  if (action.lever === 'drive' && driveLine(state, direction).length < 2) { sound.play('tap'); return; }
  sound.play('tap');
  forecast([{ ...action, direction }], null);
}

/** What the card says about a planned lever. Returns the marks to show. */
function leverForecast({ lever, direction }, events, after) {
  const { name, text, aimed } = LEVERS[lever], next = after.machine.strain;
  const ran = events.filter((e) => e.type === 'run').length, shaken = new Set(events.filter((e) => e.type === 'hurt').map((e) => e.unit)).size - ran;
  const result = lever === 'stand' ? `Strain falls to ${next}.` : ran ? `${ran} ${ran === 1 ? 'man runs' : 'men run'}!` : shaken ? `Shakes ${shaken}.` : 'Reaches no one.';
  const cost = next > STRAIN_CHOKE ? 'If the round ends like this, the furnace chokes and next round has no levers.' : next > STRAIN_SAFE ? `If the round ends like this, it takes ${STRAIN_COST} Grit from Boxer.` : '';
  const clay = events.filter((e) => e.type === 'clay').length ? `It breaks a main. The clay puts ${CLAY} more Strain on.` : '';
  hud.forecast(`${name}.`, clay ? 'It cuts a furrow!' : result, [clay, cost].filter(Boolean).join(' ') || (aimed ? 'Tap another side of the machine to turn it.' : text));
  if (lever === 'thresh') return threshCells(state, direction).map((c) => [c, 'threat']);
  if (lever === 'drive') return [...driveSweep(state, direction).map((c) => [c, 'threat']), ...driveLine(state, direction).slice(1).map((c) => [c, 'path'])];
  return [];
}

function planCut(hero) {
  const beside = approachMachine(state, hero);
  sound.play('tap');
  const near = [...state.machine.chains].sort((a, b) => distance(find(state, a).cell, beside) - distance(find(state, b).cell, beside))[0];
  const actions = [{ type: 'cut', unit: hero.id, chain: near }];
  if (beside !== hero.cell) actions.unshift({ type: 'move', unit: hero.id, to: beside });
  if (plan?.key === JSON.stringify(actions.at(-1))) return confirm();
  forecast(actions, hero);
}

const WHY = {
  braces: 'No one is next to him.', dawn: 'Nobody to shake is close enough.', warm: 'No one close enough needs it.', headlong: 'No one to charge stands in a clear straight line within 5 hexes.', barricade: 'There is no empty hex within 3.', curdle: 'No one to aim at is 2 to 5 hexes away.' };

function startSignature(hero, cells) {
  const { signature } = sheet(hero);
  sound.play('tap');
  if (!cells.length) {
    const why = hero.acted ? `${sheet(hero).name} has already acted.` : state.light < signature.cost ? `It needs ${signature.cost} Light. You have ${state.light}.` : WHY[signature.id];
    hud.forecast(`${signature.name}.`, '', why, signature.text);
    return;
  }
  if (signature.pick === 'self') return forecast([{ type: 'signature', unit: hero.id, cell: hero.cell }], hero);
  aiming = true;
  refresh();
}

function showAiming(hero) {
  if (aiming === 'hand') {
    stage.mark([[hero.cell, 'select'], ...handsFor(state).map((u) => [u.cell, 'power'])]);
    hud.forecast('Hand the lamp on.', '', 'Tap whoever should have it. It costs nothing, once a round.');
    return hud.buttons([{ text: 'Back', onClick: () => { aiming = false; refresh(); } }]);
  }
  const { signature } = sheet(hero);
  stage.mark([[hero.cell, 'select'], ...signatureCells(state, hero).map((cell) => [cell, signature.pick === 'foe' ? 'target' : 'power'])]);
  hud.top(state, signature.cost);
  hud.forecast(signature.name, '', signature.text);
  hud.buttons([{ text: 'Back', onClick: () => { aiming = false; refresh(); } }]);
}

function showStranger(unit) {
  stage.mark([[unit.cell, 'select'], ...[...threat(state, unit)].filter((c) => c !== unit.cell).map((c) => [c, 'threat'])]);
  hud.unit(unit, sideOf(unit) === 'humans' && sheet(unit).trait === undefined ? 'Red hexes are what he can hit next turn.' : '', state);
}

/* ---------- Forecasts: the rules are run on a copy, so the numbers are always right ---------- */

function forecast(actions, hero) {
  let after = state;
  const events = [];
  for (const action of actions) { if (after.over) break; const step = act(after, action); after = step.state; events.push(...step.events); }
  plan = { actions, key: JSON.stringify(actions.at(-1)) };

  const strike = events.find((e) => e.type === 'strike'), move = events.find((e) => e.type === 'move'), push = events.find((e) => e.type === 'push');
  const spent = Math.max(0, ...events.filter((e) => e.type === 'light').map((e) => state.light - e.value));
  const running = events.filter((e) => ['run', 'heap', 'wake', 'slip'].includes(e.type)).map((e) => e.unit);
  for (const unit of state.units) {
    const end = find(after, unit.id);
    const note = running.includes(unit.id) ? goes(unit) : end.hp !== unit.hp ? `${end.hp > unit.hp ? '+' : '−'}${Math.abs(end.hp - unit.hp)}` : '';
    hud.tag(unit, { after: end.hp, note });
  }
  hud.top(state, spent);

  const marks = [];
  const name = hero && sheet(hero).name, last = actions.at(-1);
  hud.levers();
  if (last.type === 'lever') {
    marks.push(...leverForecast(last, events, after));
    hud.engine(state, after);
    if (running.length) hud.top(state, 0);
    hud.levers(leverRow());
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: `Pull ${LEVERS[last.lever].name}`, small: LEVERS[last.lever].aimed ? 'or tap that way again' : '', main: true, onClick: confirm }]);
    return stage.mark([...marks, ...state.units.filter((u) => !u.out && events.some((e) => e.type === 'hurt' && e.unit === u.id && e.cause !== 'panic')).map((u) => [u.cell, 'target'])]);
  }
  if (move) marks.push(...move.path.map((c) => [c, 'path'])); else if (hero) marks.push([hero.cell, 'select']);
  if (push) marks.push(...push.path.slice(1).map((c) => [c, 'reach']));
  const leap = events.find((e) => e.type === 'leap');
  if (leap) marks.push([leap.path.at(-1), 'power']);
  marks.push(...events.filter((e) => e.type === 'splash').flatMap((e) => e.thrown.map(({ path }) => [path.at(-1), 'reach'])));
  const more = running.length - (strike && running.includes(strike.target) ? 1 : 0);
  const shaken = new Set(events.filter((e) => e.type === 'hurt' && e.cause === 'panic').map((e) => e.unit)).size, wakes = events.some((e) => e.type === 'wake');
  const spread = [shaken && `${wakes ? 'Waking stirs' : 'Panic shakes'} ${shaken} more`, more > 0 && strike && `${more} of them ${wakes ? (more === 1 ? 'wakes' : 'wake') : more === 1 ? 'runs' : 'run'} too`].filter(Boolean).join(', ');

  if (strike) {
    const target = find(state, strike.target), left = find(after, strike.target);
    marks.push([target.cell, 'target']);
    const sums = strike.parts.map(([label, value], i) => `${label} ${i ? (value > 0 ? '+' : '−') : ''}${Math.abs(value)}`).join(', ');
    hud.forecast(`${name} hits for ${strike.amount}.`, left.out ? (sheet(target).hollow ? 'It falls in a heap!' : `${sheet(target).name} ${sheet(target).wintered ? 'wakes' : 'runs'}!`) : `${sheet(target).name} keeps ${left.hp} ${healthWord(target)}.`, sums, spread && `${spread}.`, last.type === 'signature' && sheet(hero).signature.id === 'braces' && (left.out ? events.some((e) => e.type === 'fingers') && 'Light Fingers pays 2 Light.' : (find(after, target.id).fumbles ? 'No Guard until your next turn ends. Hits for 2 less.' : 'Then he has no Guard until your next turn ends.')), last.type === 'signature' && temperText(events, hero), !after.over && riskText(after, find(after, hero.id)));
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: last.type === 'signature' ? sheet(hero).signature.name : 'Hit', small: 'or tap the target again', main: true, onClick: confirm }]);
  } else if (last.type === 'cut') {
    const chains = state.machine.chains.length - 1;
    hud.forecast(`${name} cuts a chain.`, chains ? `${chains} left.` : 'The legs are free.', `Drive can go ${4 - chains} ${chains === 3 ? 'hex' : 'hexes'}.`);
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: 'Cut it', main: true, onClick: confirm }]);
  } else if (last.type === 'hand') {
    const to = find(state, last.to), first = !state.lantern.held.includes(to.id);
    marks.push([to.cell, 'power']);
    hud.forecast(`${sheet(to).name} takes the lamp.`, after.light > state.light ? '+1 Light.' : '', first ? `The first time ${sheet(to).name} has had it.` : '', state.lantern.dim ? 'It will burn bright again.' : 'It goes to somebody else once a round, and it costs nothing.');
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: 'Hand it on', main: true, onClick: confirm }]);
  } else if (last.type === 'dream') {
    hud.forecast('Major\'s Dream.', running.length ? `${running.length} will ${events.some((e) => e.type === 'wake') ? 'wake' : 'run'}.` : '', events.some((e) => e.type === 'wake') || foes() === 'enemy' ? 'Every ally recovers 3 Grit, and every enemy loses 1 Hold or Nerve. Once a battle.' : 'Every ally recovers 3 Grit and every human loses 1 Nerve. Once a battle.');
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: 'Wake the skull', small: `${DREAM_COST} Light`, main: true, onClick: confirm }]);
  } else {
    const { signature } = sheet(hero);
    const lit = events.find((e) => e.type === 'dawn' || e.type === 'curdle');
    if (lit) marks.push(...lit.units.map((id) => [find(state, id).cell, 'target']));
    const healed = !lit && events.find((e) => e.type === 'heal'), braced = events.find((e) => e.type === 'brace'), built = events.filter((e) => e.type === 'build');
    if (braced) marks.push(...braced.units.map((id) => [find(state, id).cell, 'power'])); else if (built.length) marks.push(...built.map((e) => [e.cell, 'power'])); else marks.push([last.cell, 'power']);
    const extra = temperText(events, hero);
    hud.forecast(`${signature.name}.`, lit ? `${lit.type === 'dawn' ? 'Shakes' : 'Hits'} ${lit.units.length}${running.length ? `, and ${running.length} will ${events.some((e) => e.type === 'wake') ? 'wake' : 'run'}` : ''}.` : healed ? `${sheet(find(state, healed.unit)).name} recovers ${healed.amount} Grit.` : braced ? `Covers ${braced.units.map((id) => sheet(find(state, id)).name).join(', ')}.` : extra, signature.text, (lit || healed || braced) && extra);
    hud.buttons([{ text: 'Back', narrow: true, onClick: back }, { text: signature.name, small: `${signature.cost} Light`, main: true, onClick: confirm }]);
  }
  stage.mark(marks);
}

/** What a hero's temper adds to this very use of their signature, in one line, or ''. */
function temperText(events, hero) {
  const the = (type) => events.find((e) => e.type === type), called = (id) => sheet(find(state, id)).name, some = (n) => `${n} ${n === 1 ? 'enemy' : 'enemies'}`;
  const passed = the('passed'), stung = the('glare') ?? the('rivets'), skittle = the('skittle'), chorus = the('dawn') ? events.filter((e) => e.type === 'heal') : [];
  if (passed) return `Then ${called(passed.unit)} recovers ${events.findLast((e) => e.type === 'heal' && e.unit === passed.unit).amount}.`;
  if (stung) return `${stung.type === 'glare' ? 'The glare hurts' : 'The rivets hurt'} ${some(stung.units.length)}.`;
  if (skittle) return `${called(events.find((e) => e.type === 'push').unit)} flies into the ${called(skittle.unit)}.`;
  if (the('leap')) return `Then ${sheet(hero).name} leaps back.`;
  if (chorus.length) return `${chorus.map((e) => called(e.unit)).join(', ')} ${chorus.length === 1 ? 'recovers' : 'recover'} Grit.`;
  return '';
}

function planDream() {
  sound.play('tap');
  if (canDream(state)) return forecast([{ type: 'dream' }], null);
  hud.hint(state.lantern.carrier ? `Major's Dream needs ${DREAM_COST} Light. You have ${state.light}. Every ${foes()} who ${foes() === 'enemy' ? 'wakes or runs' : 'runs'} gives 1 more.` : 'Someone has to carry the lantern first.');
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
    saved.set(slot('battle'), state);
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
  teach();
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
    saved.set(slot('battle'), state);
    await playBack(result.events);
    if (game !== now) return;
    if (['attack', 'batter', 'chain', 'smash', 'meddle'].includes(action.type)) await stage.wait(260);
  }
  stage.turnToFoes(state);
  if (state.over) return finish();
  clear();
  teach();
}

/** Says the mission's lines for a moment, the first time it comes. */
function speak(moment) {
  const lines = MISSIONS[state.mission].lines?.[moment];
  if (!lines || said.has(moment)) return;
  said.add(moment);
  saved.set(slot('said'), [...said]);
  const standing = new Set(active(state).map((u) => sheet(u).name)).add('Squire Thrale').add('Boxer').add('Hired Hand');
  for (const [who, line] of lines) if (standing.has(who)) story.line(who, line);
}

/** What the Thunderplough does to the sound, the bars and the talk. */
function machineEvent(event) {
  const { type } = event;
  const noise = { drive: 'furrow', thresh: 'thresh', toll: 'toll', stand: 'stand', choke: 'choke', unchain: 'chain' }[type];
  if (noise) sound.play(noise);
  if (type === 'chain') setTimeout(() => sound.play('chain'), 340);
  if (type === 'batter' && event.cause === 'strike') setTimeout(() => sound.play('hit'), 400);
  if (type === 'bell') { story.hush(); hud.levers(); hud.buttons([]); hud.hint(''); sound.music('thunderplough'); }
  if (type === 'harness') { hud.hideTag(event.unit); document.body.toggleAttribute('data-watch', true); }
  if (type === 'grow') { hud.engine(state); measure(); }
  if (type === 'rise' && event.unit) hud.tag(find(state, event.unit));
  if (type === 'wave') { for (const id of event.units) hud.tag(find(state, id)); hud.hint('More men are coming.'); }
  if (type === 'batter') {
    hud.float(stage.above('machine'), event.cause === 'strain' ? `The Strain takes ${event.amount} from Boxer` : `−${event.amount}`, { color: '#ff8a6b', words: event.cause === 'strain' });
    navigator.vibrate?.(18);
  }
  if (['lever', 'batter', 'choke', 'fire'].includes(type)) hud.engine(state);
  if (type === 'fire' && event.left === 0) sound.music(null);
  if (['bell', 'harness', 'lever', 'chain', 'choke'].includes(type)) speak(type);
  if (type === 'lever' && event.strain > STRAIN_SAFE) speak('strain');
}

/** When somebody last said something on waking, so that a yard full of them doesn't talk at once. */
let spokeAt = -9999;
async function playBack(events) {
  for (const event of events) {
    machineEvent(event);
    if (event.type === 'step') story.hush(); // The next lesson has begun, so nobody is still talking about the last one.
    if (event.type === 'signature') plate(sheet(find(state, event.unit)), cry(find(state, event.unit).kind, fresh), stage.wait);
    const unit = event.unit && find(state, event.unit);
    const noise = {
      move: 'step', push: 'step', heal: 'heal', brace: 'brace', build: 'build', run: 'run', panic: 'panic', down: 'down', dream: 'dream', lantern: 'heal',
      take: 'heal', lift: 'panic', drop: 'hit', land: 'heavy', roll: 'step', halt: 'brace', pin: 'build', join: 'heal', winch: 'panic', roused: 'panic', call: 'turn', waver: 'panic', dig: 'build', rise: 'step', heap: 'hit', step: 'heal', bare: 'build', sunrise: 'won',
      lay: 'build', fuse: 'heal', blast: 'stomp', break: 'furrow', smash: 'heavy', overtime: 'turn', mark: 'tap', hitch: 'chain', store: 'dream', stake: 'build', beam: 'hit', haul: 'chain',
      alarm: 'panic', job: 'build', sluice: 'dream', ease: 'heal', bill: 'panic', whistle: 'turn',
      wake: 'heal', slip: 'panic', levy: 'chain', doubt: 'panic', doom: 'panic', belt: 'chain', find: 'heal', buckle: 'chain', glare: 'dream', bridge: 'panic',
      hand: 'heal', post: 'dream', wind: 'chain', heave: 'chain', clay: 'dream', getup: 'heavy', page: 'tap', glass: 'hit',
    }[event.type];
    if (noise) sound.play(noise);
    if (event.type === 'knock') for (const i of [0, 1, 2]) setTimeout(() => sound.play('heavy'), 300 + i * 560);
    if (event.type === 'shared') hud.tag(unit, { hp: event.hp, out: false });
    if (event.type === 'light') hud.top({ ...state, light: event.value });
    if (event.type === 'hurt' || event.type === 'heal') {
      hud.tag(unit, { hp: event.hp, out: false });
      hud.float(stage.above(event.unit), `${event.type === 'heal' ? '+' : '−'}${event.amount}`, { color: event.type === 'heal' ? '#ffd27a' : sideOf(unit) === 'humans' ? '#dfe6ff' : '#ff8a6b', size: event.type === 'hurt' && event.cause === 'strike' ? event.amount : 0 });
      if (event.type === 'hurt' && event.cause === 'strike') navigator.vibrate?.(18);
    }
    if (event.type === 'run') { hud.hideTag(event.unit); const line = !taunts.flee(unit) && fresh(RUNNING[unit.kind]); if (line) hud.float(stage.above(event.unit), line, { words: true }); }
    if (event.type === 'heap') hud.hideTag(event.unit);
    if (event.type === 'wake') { hud.hideTag(event.unit); const line = performance.now() - spokeAt > 2200 && fresh(WAKING[unit.kind]); if (line) spokeAt = performance.now(), hud.float(stage.above(event.unit), line, { words: true }); }
    if (event.type === 'slip') { hud.hideTag(event.unit); hud.float(stage.above(event.unit), 'Gone with a lamp', { words: true }); }
    if (event.type === 'lift' && sheet(unit).wintered) hud.float(stage.above(event.unit), 'Takes the lamp', { words: true });
    if (event.type === 'levy') hud.float(stage.above(event.unit), fresh(LEVIED[unit.kind]) ?? '−1 Light', { words: true });
    if (event.type === 'doubt') { hud.tag(unit, { doubt: true }); hud.float(stage.above(event.unit), fresh(DOUBTING[unit.kind]) ?? 'Doubting', { words: true }); }
    if (event.type === 'belt') hud.float(stage.above(event.unit), event.left ? `${event.left} ${event.left === 1 ? 'belt' : 'belts'} left` : 'The last belt!', { words: true });
    if (event.type === 'buckle') hud.float(stage.above(event.unit), event.left ? `${event.left} left` : 'The last buckle!', { words: true });
    if (event.type === 'noise') { sound.play(event.why === 'creak' ? 'step' : 'panic'); hud.top(state); if (event.cell !== null) hud.float(stage.at(event.cell), `${event.why === 'creak' ? 'Creak! ' : ''}Noise ${event.noise}`, { words: true }); }
    if (event.type === 'panic' && event.waking) {
      const near = active(state, 'humans').find((u) => !event.holding.includes(u.id) && STIRRING[u.kind]), line = near && fresh(STIRRING[near.kind]);
      if (line) hud.float(stage.above(near.id), line, { words: true });
    } else if (event.type === 'panic' && Math.random() < 0.5) {
      const near = active(state, 'humans').find((u) => !event.holding.includes(u.id)), line = near && fresh([...PANICKING_AS[near.kind] ?? [], ...PANICKING]);
      if (line) hud.float(stage.above(near.id), line, { words: true });
    }
    if (event.type === 'down') { hud.hideTag(event.unit); story.line(sheet(unit).name, DOWN[unit.kind]); }
    if (event.type === 'pin') hud.float(stage.above(event.unit), event.left ? `${event.left} left` : 'The last pin!', { words: true });
    if (event.type === 'mark') { hud.tag(unit, { marked: true }); hud.float(stage.above(event.unit), 'Marked', { words: true }); }
    if (event.type === 'hitch') { hud.tag(unit, { hitched: true }); hud.float(stage.above(event.unit), 'Chained', { words: true }); }
    if (event.type === 'lay') { const line = fresh(LAYING); if (line) hud.float(stage.above(event.unit), line, { words: true }); }
    if (event.type === 'pushback') hud.float(stage.above(event.target), 'Shoved back!', { words: true });
    if (event.type === 'bare' && unit.fumbles && !unit.out) hud.float(stage.above(event.unit), sheet(unit).machine ? 'Something fell off' : sheet(unit).wintered ? 'Where\'s my belt?' : 'My trousers!', { words: true });
    if (event.type === 'fuse') { const line = fresh(FUSE[unit.kind]); if (line) hud.float(stage.above(event.unit), line, { words: true }); }
    if (event.type === 'alarm' && active(state, 'humans').length) hud.float(stage.above(active(state, 'humans')[0].id), state.mission === 'the-count' ? 'The house is awake!' : 'The alarm!', { words: true });
    if (event.type === 'bill') hud.float(stage.above(event.unit), `−${event.amount} for the tractor`, { words: true });
    if (event.type === 'whistle') hud.float(stage.above(event.unit), 'Second shift!', { words: true });
    if (event.type === 'sluice') { story.hush(); hud.hint('All the light in the mill goes into the harness.'); }
    if (['sluice', 'ease'].includes(event.type)) hud.engine(state);
    if (event.type === 'overtime') hud.float(stage.above(event.unit), 'Overtime!', { words: true });
    if (event.type === 'haul') hud.float(stage.above(event.unit), 'Heave!', { words: true });
    if (['stake', 'beam', 'haul', 'break', 'roll', 'crack', 'job', 'alarm', 'bill', 'sluice', 'belt', 'buckle', 'find', 'lift', 'drop', 'slip', 'wake', 'shared', 'post', 'wind', 'clay', 'page', 'glass'].includes(event.type)) hud.top(state);
    if (['heave', 'clay'].includes(event.type)) hud.engine(state);
    const words = { heave: event.all ? 'All together!' : 'Heave!', wind: `${event.turns} of 3`, post: `${event.lit} lit`, knock: 'Knock, knock, knock', hand: 'Takes the lamp', page: `Page ${event.page} of ${event.of}`, clay: `Main ${event.cut} cut` }[event.type];
    if (words) hud.float(event.type === 'page' ? stage.at(cellAt(3, 3)) : event.type === 'clay' ? stage.above('machine') : stage.above(event.unit), words, { words: true });
    if (event.type === 'idle') hud.hint('Nobody was beside the wagon, so it stayed where it was.');
    if (event.type === 'dig') { if (event.found) sound.play('toll'); hud.float(stage.above(event.unit), event.by < 0 ? `Filled in. ${event.dug} dug` : `${event.dug} of 12 dug`, { words: true }); }
    if (event.type === 'halt') hud.float(stage.above(event.unit), 'The wagon stops', { words: true });
    if (event.type === 'turn') {
      hud.top(state);
      sound.play('turn');
      await hud.banner(event.side === 'fold' ? `Round ${event.round}` : wordsFor(state.mission).turn ?? 'The Deedholders', stage.wait);
    }
    listen(event);
    await stage.play(event, state);
    taunts.hear(event, state);
    if (event.type === 'turn' && event.side === 'humans' && !state.over) { taunts.meet(state); const ms = taunts.open(state, nextHumanAction(state)?.unit); if (ms) await stage.wait(ms); }
    if (['rise', 'join'].includes(event.type)) for (const id of event.units ?? [event.unit]) hud.tag(find(state, id));
    if (event.type === 'arrive') { document.body.toggleAttribute('data-watch', false); speak('arrive'); listen({ type: 'arrived' }); }
    if (event.type === 'turn' && event.side === 'fold') {
      if (event.round === 2 && !state.machine) speak('round2');
      if (state.machine?.fire === 1) speak('lastFire');
    }
  }
}

async function finish() {
  const now = game, won = state.over === 'won', { mission } = state, words = wordsFor(mission);
  const result = { rounds: state.round, standing: active(state, 'fold').length, down: state.units.filter((u) => sideOf(u) === 'fold' && u.out).length, goal: state.goal, eased: state.machine?.strained === false, lamp: state.lantern, kept: hooks(state).kept?.(state) };
  saved.set(slot('battle'), null);
  if (isNight(mission)) return endHour(won, now);
  justWon = won && campaign.win(mission, result) ? mission : null;
  clear();
  stage.mark([]);
  hud.top(state);
  if (state.why === 'fire') { speak(won ? 'gaveUp' : 'wentOut'); await stage.wait(2600); }
  sound.play(state.over);
  await stage.wait(words.lines && won ? 2600 : 1300);
  if (game !== now) return;
  story.hush();
  const end = state, so = { over: 'won', goal: state.goal, props: state.props, lying: words.lyingAfter, place: words.placeAfter }; // So the light stays as the battle left it.
  const extra = won && missionOf(mission)?.extraMet?.(result);
  if (won && words.after) {
    await tell(mission, words.after, { cast: words.castAfter, stand: words.standAfter, so: { ...so, ...holding(words.holdsAfter) }, about: end, last: words.epilogue || (extra && words.glimpse) ? 'Tap to go on' : 'Done' });
    if (game !== now) return;
    for (const [i, scene] of [words.epilogue].flat().filter(Boolean).entries()) {
      if (scene.walk) await walkOut(mission); else await tellElsewhere(mission, scene, { about: end, last: words.door || (extra && words.glimpse) || words.epilogue[i + 1] ? 'Tap to go on' : 'Done' });
      if (game !== now) return;
    }
    if (words.door) { if (!(await doorOut(mission, extra && words.glimpse))) return; } else if (extra && words.glimpse) await tell(mission, [[MISSIONS[mission].skull === false ? 'Somebody remembers' : 'The skull remembers', words.glimpse]], { cast: words.castAfter, stand: words.standAfter, so, small: 'You met the extra goal', last: 'Done' });
    if (game !== now) return;
    state = end;
  }
  if (won && !(await decide(mission, now))) return;
  hud.end(end, words, justWon ? GRAFTS[mission] : null);
  $('#to-map').classList.toggle('main', won);
  $('#again').classList.toggle('main', !won);
  $('#again').textContent = won ? 'Play again' : 'Try again';
  hud.screen('end');
}

/** An hour on the rota is over. The rota says what comes next. */
async function endHour(won, now) {
  const end = state;
  rota.record(end, won);
  clear();
  stage.mark([]);
  hud.top(end);
  sound.play(end.over);
  await stage.wait(1500);
  if (game !== now) return;
  story.hush();
  rota.next(end, won);
}

/** Lets the farm choose, where a mission ends with a choice that hasn't been made. Says no if the player left. */
async function decide(id, now = game) {
  const { choice } = MISSIONS[id];
  if (!choice || !campaign.undecided) return true;
  hud.screen('choice');
  const picked = await choose(choice, sound);
  if (game !== now) return false;
  campaign.decide(picked);
  await tell(id, choice.after[picked], { cast: wordsFor(id).castAfter, so: { place: wordsFor(id).placeAfter }, last: 'Done' });
  return game === now;
}

/** Where people stand in a scene, in the order its cast is listed, unless the mission's words have a `stand` of their own. */
const CAST_PLACES = [[3, 6], [2, 7], [4, 7], [3, 8], [4, 8], [2, 5], [4, 5]];

/** What a scene that depends on the battle is told: its goal, the farm, and how many rounds the fire burned. `end` is the battle's last state. */
const facts = (end) => ({ goal: end?.goal ?? {}, farm: end?.farm ?? {}, burned: end?.machine ? end.bell.fire - end.machine.fire + 1 : 0 });

/** Quill goes to the gate. See ui/walk.js. */
let walking = null;
async function walkOut(id) {
  const now = game, still = () => game === now;
  busy = true;
  state = { ...createBattle(id, WALK.cast), scene: true, place: WALK.place, terrain: Array(COLS * ROWS).fill('open'), props: [] };
  stage.show(state);
  stage.pose(state);
  stage.stroll('quill');
  stage.setView('walk', true);
  sound.music('walk');
  walking = createWalk({ stage, sound, still, say: async (scene) => {
    let skipped = false;
    const finished = await story.scene(scene, { last: 'Tap to go on', onSkip: () => { skipped = true; } });
    return finished && (skipped ? 'skipped' : 'done');
  } });
  await walking.play();
  walking = null;
}

/** A place of the story's own, with people in it who are nobody's enemy. */
function setScene(id, place, cast, so = {}) {
  busy = true;
  hud.clear();
  state = { ...createBattle(id, cast), scene: true, place, terrain: Array(COLS * ROWS).fill('open'), props: [], ...so };
  stage.show(state);
  stage.pose(state);
  stage.mark([]);
}

/** The Door, and then the doorstep. See ui/door.js. Says no if the player left. */
let opening = null;
async function doorOut(id, glimpse = '') {
  const now = game, still = () => game === now;
  if (!(await fetchFor('the-door', now))) return false;
  setScene(id, 'the-door', YARD, holding(null));
  sound.music('title');
  opening = createDoor({ stage, sound, still, line: story.line, say: async (scene, { onLine = () => {} } = {}) => story.scene(scene, { last: 'Tap to go on', onLine: (name) => { const kind = PEOPLE.get(name); if (YARD.some(([k]) => k === kind)) stage.speak(kind); onLine(name); } }) });
  const done = await opening.play();
  opening = null;
  if (!done) return false;
  story.hush();
  setScene(id, 'the-field', [['boxer', 2, 7], ['tallow', 4, 7]], { lantern: { carrier: null, cell: cellAt(3, 7) }, away: ['boxer', 'tallow'], sitting: ['boxer'] });
  stage.look((aspect, height) => ({ x: spot(3).x + 0.45, y: 1.9, z: 3.2, turn: 0, tilt: 81, distance: Math.max(10, 6.2 / (2 * Math.tan(0.32) * aspect)), fov: 36.7, ox: 0, oy: height * 0.12 }), 0);
  let light = 1;
  const { x, z } = spot(cellAt(4, 7)), beside = () => stage.walk('tallow', [[x, 0.16, z]], { pace: 170 }).then(() => { if (still()) { stage.face('tallow', cellAt(4, 0)); stage.sit('tallow', 700); } });
  stage.put('tallow', x + 5, 0.16, z + 1);
  for (const { glow, say } of DOORSTEP) {
    const from = light;
    light = glow;
    if (say === DOORSTEP[1].say) beside();
    stage.tween(3600, (t) => { if (still()) stage.keep(from + (glow - from) * t); });
    if (!(await story.scene(say, { last: 'Tap to go on' }))) return false;
    stage.keep(glow);
  }
  if (glimpse) {
    stage.scenery.flower.visible = true;
    if (!(await story.scene([glimpse], { small: 'You met the extra goal', last: 'Tap to go on' }))) return false;
  }
  await theEnd(sound);
  return still();
}

/** Who has the lantern in a scene. */
const holding = (kind) => (kind === undefined ? {} : { lantern: { carrier: kind, cell: null } });

/** Plays a scene in the mission's own place, with whoever is in it looking at the player. */
function tell(id, scene, { cast = wordsFor(id).cast, stand = wordsFor(id).stand ?? CAST_PLACES, so = { ...holding(wordsFor(id).holds), lying: wordsFor(id).lying }, about = null, onLine = () => {}, ...options } = {}) {
  if (typeof scene === 'function') scene = scene(facts(about));
  busy = true;
  hud.clear();
  if (!cast && state.mission !== id) { state = createBattle(id); stage.show(state); stage.mark([]); measure(); stage.setView('board', true); }
  if (cast) {
    state = { ...createBattle(id, cast.map((kind, i) => [kind, ...stand[i]])), scene: true, ...so };
    // Where the machine is up from the start, a scene comes before it wakes or after it has stopped.
    if (state.machine) { Object.assign(state, { machine: null, bell: null, terrain: MISSIONS[id].terrain }); state.units.forEach((unit, i) => Object.assign(unit, { aboard: false, out: false, cell: cellAt(...stand[i]) })); }
    stage.show(state);
    stage.pose(state);
    stage.mark([]);
    stage.setView('scene', true);
  }
  return story.scene(scene, { ...options, onLine: (name, text) => { const kind = cast?.find((k) => ROSTER[k].name === name); if (kind) stage.speak(kind); onLine(text); } });
}

/** Plays an acted scene, where people move about and the camera cuts between them. See ui/play.js. */
let acted = null;
async function perform(id, scene) {
  busy = true;
  hud.clear();
  state = { ...createBattle(id, scene.cast), scene: true, bare: scene.bare, ...(scene.forms && { forms: scene.forms }), ...(scene.place && { place: scene.place }), ...(scene.holds !== undefined && { lantern: { carrier: Array.isArray(scene.holds) ? null : scene.holds, cell: Array.isArray(scene.holds) ? cellAt(...scene.holds) : null } }) };
  if (state.machine) Object.assign(state, { machine: null, bell: null, terrain: MISSIONS[id].terrain }); // It is not up yet, or it has stopped.
  for (const unit of state.units) if (unit.aboard) unit.out = unit.aboard = false; // Nobody is in the harness yet.
  stage.show(state);
  stage.mark([]);
  acted = createPlay({ stage, sound, saved, scene });
  const done = await acted.play();
  acted = null;
  return done;
}

/** Plays a prologue or an epilogue, in a place of its own. */
function tellElsewhere(id, { place, cast, stand, lying, scene, flicker, wear }, options) {
  const now = game;
  return tell(id, scene, { cast, stand, so: { place, lying }, ...options, onLine: (text) => { if (wear && text.includes(wear[2])) stage.wear(wear[0], stage.scenery[wear[1]]); if (flicker && text.includes(flicker)) setTimeout(() => { if (game === now) stage.flicker(); }, 1400); } });
}

/** Starts a mission, or carries on `from` a saved battle. */
async function begin(from, id = from?.mission ?? 'tool-yard', start = MISSIONS[id].start) {
  const now = ++game;
  busy = true;
  story.stop();
  story.hush();
  document.body.toggleAttribute('data-watch', false);
  if (!(await fetchFor(id, now))) return;
  state = from ?? createBattle(id, start, isNight(id) ? { ...rota.farm(), tempers: campaign.tempers } : campaign.farm(id));
  lastStart = start;
  document.body.dataset.mission = id;
  $('#leave').textContent = isNight(id) ? 'Back to the rota' : 'Leave for the map';
  hud.engine(state);
  justWon = null;
  taught = null;
  hud.lesson();
  undo = [];
  said = new Set(from ? saved.get(slot('said')) : []);
  saved.set(slot('said'), [...said]);
  chatter = new Set(state.units.some((u) => u.kind === 'quill') ? [] : RUNNING.hand.filter((line) => /goose/i.test(line))); // Nobody runs from a goose who isn't there.
  saved.set(slot('voices'), taunts.begin(state, from && saved.get(slot('voices'))));
  clear();
  busy = true;
  saved.set(slot('battle'), state);
  hud.clear();
  stage.show(state);
  hud.setting(MISSIONS[state.mission], missionOf(state.mission)?.name ?? MISSIONS[state.mission].name);
  hud.screen('battle');
  hud.top(state);
  measure();
  refresh();
  hud.hint('');
  if (state.machine) sound.music('thunderplough', { arrive: false });
  await stage.setView('board');
  if (game !== now) return;
  if (state.over) return finish();
  if (!from) speak('start');
  if (state.turn === 'humans') return humansTurn();
  if (!from) listen({ type: 'start' });
  teach();
}

/** Fetches the big models a mission needs. Says no if that failed, or if the player went elsewhere meanwhile. */
async function fetchFor(id, now) {
  const words = $('#loading p'), slow = setTimeout(() => { words.textContent = 'Something is stirring under the floor'; $('#progress').removeAttribute('value'); hud.screen('loading'); }, 200);
  try {
    await loadFor(id);
    return game === now;
  } catch (error) {
    console.error(error);
    if (game !== now) return false;
    toMap();
    alertCard('That battle could not load. Check your connection, then try again.');
    return false;
  } finally { clearTimeout(slow); }
}

/** A short message over whatever is on screen. */
function alertCard(text) {
  const note = Object.assign(document.createElement('p'), { id: 'notice', textContent: text });
  note.setAttribute('role', 'alert');
  document.body.append(note);
  setTimeout(() => note.remove(), 5000);
}

/* ---------- Between battles ---------- */

let lastStart = null; // Who went last time, for trying again.
let justWon = null; // A mission won for the first time, until the map has shown it.
/** A battle that was left half done, if this version of the game can still read it. */
const halfDone = () => { const old = saved.get('battle'); return old?.version === SAVE_VERSION && !old.over ? old : null; };
const campaign = createCampaign({ saved, askTemper: createTemperScreen({ sound, screen: hud.screen }), sound, calm, screen: hud.screen, onPlay: play, unfinished: () => halfDone()?.mission ?? null,
  onForget: (c) => { if (c.missions.some((m) => m.id === halfDone()?.mission)) saved.set('battle', null); } });

const rota = createRota({ saved, sound, screen: hud.screen, version: SAVE_VERSION,
  pick: async (squad, wears) => { const now = ++game, heroes = await pickSquad(squad, sound, wears, (hero) => temperOf(hero, campaign.tempers)); return game === now ? heroes : null; },
  begin: (id, heroes) => begin(null, id, startWith(id, heroes)), resume: (battle, heroes) => begin(battle, battle.mission, startWith(battle.mission, heroes)),
  farmStarted: () => campaign.started });

/** Starts a mission from the map. Every mission with `built: true` needs a battle in battle/missions.js. */
async function play(id, resume) {
  if (resume) return begin(halfDone());
  const now = ++game, { squad } = MISSIONS[id], { before } = wordsFor(id);
  // The game may have been closed before the farm chose its plan.
  if (MISSIONS[id].light?.plan && campaign.undecided && !((await fetchFor('timber-road', now)) && (await decide('timber-road', now)))) return;
  if (!(await fetchFor(id, now))) return;
  if (CHANGES[id] && !(await perform(id, CHANGES[id]))) return;
  const { prologue } = wordsFor(id);
  if (prologue && !(await (prologue.beats ? perform(id, { last: 'Go on', ...prologue }) : tellElsewhere(id, prologue, { last: 'Tap to go on' })))) return;
  const last = squad ? 'Choose who goes' : 'To battle';
  if (before && !(await (before.beats ? perform(id, { last, ...before }) : tell(id, before, { last })))) return;
  if (!squad) return begin(null, id);
  const { grafts = [], tempers = {} } = campaign.farm(id) ?? {}, tempered = temperable(grafts);
  const heroes = await pickSquad(squad, sound, (hero) => wornBy(hero, grafts), (hero) => (tempered.includes(hero) ? temperOf(hero, tempers) : null));
  if (game !== now) return;
  if (!heroes) return toMap();
  begin(null, id, startWith(id, heroes));
}

/** Stops the battle on screen. It was saved after the last order, so it can be carried on later. */
function putDown() {
  game++;
  walking?.stop();
  opening?.stop();
  acted?.stop();
  busy = true;
  taunts.hush();
  story.stop();
  story.hush();
  clear();
  $('#menu').close();
}

function toMap() {
  putDown();
  if (isNight(state.mission) || rota.atBarn) return rota.open();
  campaign.open(justWon);
  justWon = null;
}

function toTitle() {
  putDown();
  const half = halfDone();
  $('#resume').hidden = !half;
  $('#start').textContent = half ? 'Farm map' : campaign.started ? 'Continue' : 'Begin the Rebellion';
  $('#start').classList.toggle('main', !half);
  $('#open-rota').textContent = rota.label;
  undo = [];
  state = { ...createBattle('tool-yard', LINE_UP), place: 'the-title' };
  hud.engine(state);
  stage.show(state);
  stage.pose(state);
  for (const [who, at] of Object.entries(STAND)) stage.put(who, ...at);
  stage.mark([]);
  stage.setView('title', true);
  hud.screen('title');
}

/* ---------- Taps ---------- */

function tap(x, y) {
  const talk = $('#speech').getBoundingClientRect();
  if (x > talk.left && x < talk.right && y > talk.top && y < talk.bottom) $('#speech').click(); // Read it, move on.
  if (opening) return opening.tap(x, y);
  if (walking) return walking.tap(stage.pick(x, y, state).cell);
  if (busy) return;
  sure = false;
  const { cell, body } = stage.pick(x, y, state);
  const hero = chosen && find(state, chosen);

  if (plan?.actions[0].type === 'lever') return turnLever(cell);
  if (state.machine && cell !== null && terrainAt(state, cell) === 'machine' && !body) {
    if (hero && approachMachine(state, hero) !== null) return planCut(hero);
    clear();
    return refresh();
  }

  if (hero && aiming) {
    const cells = aiming === 'hand' ? handsFor(state).map((u) => u.cell) : signatureCells(state, hero);
    const at = cells.includes(cell) ? cell : body && cells.includes(find(state, body).cell) ? find(state, body).cell : null;
    if (at === null) { aiming = false; plan = null; return refresh(); }
    const action = aiming === 'hand' ? { type: 'hand', to: unitAt(state, at).id } : { type: 'signature', unit: hero.id, cell: at };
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
    if (from === null) { plan = null; refresh(); return hud.unit(unit, `${sheet(hero).name} cannot reach ${sheet(unit).name === 'Marrow' ? 'her' : 'him'} this round.`, state); }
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
$('#open-rota').addEventListener('click', () => { sound.wake(); sound.play('tap'); rota.open(); });
$('#campaigns-rota').addEventListener('click', () => { sound.wake(); sound.play('tap'); $('#campaigns').close(); toTitle(); rota.open(); });
$('#rota-back').addEventListener('click', toTitle);
$('#choice-back').addEventListener('click', toMap);
$('#to-map').addEventListener('click', toMap);
$('#leave').addEventListener('click', toMap);
$('#again').addEventListener('click', () => (isNight(state.mission) ? rota.again() : begin(null, state.mission, lastStart ?? undefined)));
$('#open-menu').addEventListener('click', () => $('#menu').showModal());
$('#close-menu').addEventListener('click', () => $('#menu').close());
$('#restart').addEventListener('click', () => { $('#menu').close(); begin(null, state.mission, lastStart ?? undefined); });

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

const pace = createPace(saved);
let last = 0, running = true;
/** The sign over whatever the player should tap next. */
function pointer() {
  const to = pointing();
  if (to?.cell === undefined) return [];
  const { x, y } = stage.at(to.cell), left = x > innerWidth * 0.6; // Beside them, so it never covers anybody's health.
  return [{ x, y, text: to.text, tap: left ? 'left' : 'right' }];
}
/** Moves the game on by `step` milliseconds without drawing the 3D picture. */
function tick(ms, step) {
  stage.advance(calm.matches && !stage.moving ? 2 : ms / 1000, step);
  if (document.body.dataset.screen !== 'loading') hud.place(state, stage.above);
  acted?.place();
  if (document.body.dataset.screen === 'battle') {
    hud.signs([...stage.labels(), ...pointer()]);
    taunts.tick(step, state, !busy && !plan && !fingers.size && !$('dialog[open]'));
  }
}
function frame(ms, step) {
  tick(ms, step);
  stage.draw(ms / 1000);
}
function loop(ms) {
  if (!running) return;
  requestAnimationFrame(loop);
  const step = Math.min(100, ms - last);
  if (['map', 'rota'].includes(document.body.dataset.screen)) { last = ms; return; } // These cover the whole screen, so the 3D can rest.
  // With nothing going on, half the frames are plenty, and kinder to the battery.
  if (!stage.moving && !fingers.size && step < 30) return;
  last = ms;
  if (stage.moving && pace.frame(step)) stage.quality = pace.quality;
  frame(ms, step);
}

async function start() {
  const bar = $('#progress');
  const [models, surfaces] = await Promise.all([loadModels((done) => { bar.value = done; }), loadSurfaces()]);
  loadFor = models.loadFor;
  stage = createStage({ canvas, ...models, textures: { ...makeTextures(), ...surfaces }, calm, hear: sound.play });
  stage.quality = pace.quality;
  measure();
  toTitle();
  frame(0, 0);
  requestAnimationFrame(loop);
  // For trying one part of the game: an address ending in a mission's id opens it, #the-walk opens The Walk, and #the-door opens The Door.
  const asked = location.hash.slice(1);
  if (asked === 'the-door') { if (await fetchFor('the-farmhouse', game)) { await tellElsewhere('the-farmhouse', wordsFor('the-farmhouse').epilogue, { last: 'Tap to go on' }); await doorOut('the-farmhouse', wordsFor('the-farmhouse').glimpse); toTitle(); } }
  else if (asked === 'the-walk') { if (await fetchFor('the-bill', game)) { await tellElsewhere('the-bill', wordsFor('the-bill').epilogue[0], { last: 'Tap to go on' }); await walkOut('the-bill'); for (const scene of wordsFor('the-bill').epilogue.slice(2)) await tellElsewhere('the-bill', scene, { last: 'Tap to go on' }); toTitle(); } }
  else if (asked === 'rota') rota.open();
  else if (missionOf(asked)?.built) play(asked);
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
  get chosen() { return chosen; },
  get plan() { return plan; },
  begin, play, tap, tick, frame, order, perform, putDown, toTitle, fetch: fetchFor,
  /** How much the last picture took to draw. */
  get cost() { return stage.cost; },
  get scenery() { return stage.scenery; },
  get stage() { return stage; },
  put: (next) => { state = next; clear(); busy = false; stage.show(state); measure(); refresh(); },
  stop: () => { running = false; },
  go: () => { running = true; requestAnimationFrame(loop); },
  point: (col, row) => stage.cellPoint(cellAt(col, row)),
};

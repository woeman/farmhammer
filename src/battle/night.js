// The Night Rota: battles nobody drew. One night is a run of hours, each a battle on a new map against more of them,
// and it goes on until the squad falls. Everything is dealt from the night's key, so the same date gives the same
// night on every phone, with no server. A key is a date, '20261225', or 'x' and a number for any other night.
import { GRAFTS } from './grafts.js';
import { COLS, ROWS, around, cellAt, distance, setRows } from './hex.js';
import { MISSIONS } from './missions.js';
import { seeded } from './random.js';
import { ROSTER } from './roster.js';
import { TWISTS, refit } from './twists.js';
import { active, sheet, sideOf } from './units.js';

/** Goes up when a change here would deal a different battle for the same key. Battles half done under an old one are dropped. */
export const DEALT = 1;
export const HEROES = ['boxer', 'tallow', 'nettle', 'quill', 'pockets', 'clarion', 'marrow'];
export const REST = 4;       // Grit everyone gets back between hours. Someone who fell comes back with this much.
export const BOSS = 5;       // Somebody big turns up every fifth hour.
const TALL = 9, HOLD = 5, FINDS = 3;
const LATER = [4, 8, 12];    // The hours that bring another twist.
const PLACES = [[2, 7], [4, 7], [1, 8], [4, 8]];

/** Who could be out there: what each is worth, out of a night's budget. */
const SIDES = {
  squire: { turn: 'The Deedholders', enemies: 'The Deedholders are moving.', worth: { hand: 1, gateman: 1.6, fowler: 1.4, foreman: 1.7 }, boss: ['foreman', { name: 'The Night Foreman', role: 'Has never once gone home on time', hp: 18, power: 5, guard: 2 }] },
  company: { turn: 'The Company', enemies: 'The Company is moving.', worth: { navvy: 1.4, chainman: 1.4, surveyor: 1.2, clerk: 1.2, blaster: 1, tractor: 3.4 }, boss: ['tractor', { name: 'The Night Engine', role: 'Runs on overtime', hp: 20, power: 6 }] },
  masters: { turn: 'The other side', enemies: 'They are moving.', worth: { latchkeeper: 1.1, ram: 1.6, crier: 1.2, ox: 2.6, trustee: 1.6 }, boss: ['ox', { name: 'The Big Ox', role: 'Pulling the whole night along behind it', hp: 18, power: 6 }] },
};
/** Never more than this many of these in one battle. */
const MOST = { foreman: 1, tractor: 1, ox: 1, trustee: 1, clerk: 1, blaster: 2, fowler: 3, surveyor: 2, crier: 2 };

export const GROUNDS = {
  yard: ['The Cold Yard', 'The Lower Cobbles', 'Behind the Dairy', 'The Pump Yard'],
  field: ['Long Acre', 'The Turnip Field', 'Nobody\'s Meadow', 'The Wet Corner'],
  hill: ['Harrow Top', 'The Sheep Walk', 'Windy Knock', 'The Bare Shoulder'],
  chalk: ['The Old Workings', 'White Bottom', 'The Lime Pit', 'Dusty Hollow'],
  wood: ['Owl Copse', 'The Stump Ride', 'Coppice End', 'The Dark Mile'],
};

/** Who isn't on tonight, and why. */
const OFF = {
  boxer: 'He did last night, and the night before, and both of ours.', tallow: 'Lambing. Nobody argues with lambing.', nettle: 'Ate the rota. Says it doesn\'t count.', quill: 'Building something. It has started to hum.',
  pockets: 'Whereabouts unknown. So is the biscuit tin.', clarion: 'Resting his voice. Everyone voted.', marrow: 'No.',
};

const hash = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const dice = (...parts) => { const random = seeded(hash(parts.join('/'))); random(); return random; };
const pick = (random, list) => list[Math.floor(random() * list.length)];
const shuffle = (random, list) => list.map((item) => [random(), item]).sort((a, b) => a[0] - b[0]).map(([, item]) => item);

/* ---------- The night ---------- */

/** The key for a day, by the player's own calendar. */
export const keyOf = (date) => `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
export const dateOf = (key) => (/^\d{8}$/.test(key) ? new Date(Number(key.slice(0, 4)), Number(key.slice(4, 6)) - 1, Number(key.slice(6))) : null);

/** What holds for a whole night: { twists, off, why, sides, grounds }. The first twist lasts all night, and the rest join it later. */
export function nightOf(key) {
  const random = dice(DEALT, key), off = pick(random, HEROES);
  return { twists: shuffle(random, Object.keys(TWISTS)), off, why: OFF[off], sides: shuffle(random, Object.keys(SIDES)), grounds: shuffle(random, Object.keys(GROUNDS)) };
}

/** The twists in force at an hour, first one first. Two that both set the Light, or both say how the squad walks, don't share a night. */
export function twistsAt(key, hour) {
  const [first, ...rest] = nightOf(key).twists, out = [first];
  for (const id of rest) {
    if (out.length > LATER.filter((h) => hour >= h).length) break;
    if (!(TWISTS[id].light && out.some((o) => TWISTS[o].light)) && !(TWISTS[id].weather && out.some((o) => TWISTS[o].weather))) out.push(id);
  }
  return out;
}

export const isNight = (id) => String(id).startsWith('night-');
const idFor = (key, hour) => `night-${DEALT}-${key}-${hour}`;
/** { key, hour } for an id made by this version, or null. */
export function readNight(id) {
  const [, dealt, key, hour] = String(id).match(/^night-(\d+)-(\w+)-(\d+)$/) ?? [];
  return Number(dealt) === DEALT ? { key, hour: Number(hour) } : null;
}

/* ---------- The map ---------- */

const FREE = new Set(['open', 'rough', 'step']);
const TOP = Array.from({ length: COLS }, (_, col) => cellAt(col, 0));

/** A board nobody can be shut into, with the squad's two rows and the top one left clear. */
function drawMap(random, more) {
  const size = COLS * TALL;
  for (;;) {
    const map = Array(size).fill('open'), row = (cell) => Math.floor(cell / COLS);
    const between = (a, b) => a + Math.floor(random() * (b - a + 1));
    const spare = () => { for (;;) { const cell = between(COLS, COLS * 7 - 1); if (map[cell] === 'open') return cell; } };
    /** A few hexes that touch, for ground that comes in patches. */
    const patch = (kind, count) => {
      const cells = [spare()];
      while (cells.length < count) { const next = pick(random, around(pick(random, cells))); if (map[next] === 'open' && row(next) > 0 && row(next) < 8 && !cells.includes(next)) cells.push(next); else if (random() < 0.05) break; }
      for (const cell of cells) map[cell] = kind;
    };
    if (random() < 0.7) patch('step', between(2, 4));
    for (let left = between(2, 6) + more; left > 0;) { const n = Math.min(left, between(2, 4)); patch('rough', n); left -= n; }
    // Carts and troughs fill two hexes side by side.
    for (const kind of shuffle(random, ['cart', 'trough']).slice(0, between(0, 2))) {
      const cell = cellAt(between(0, COLS - 2), between(2, 6));
      if (map[cell] === 'open' && map[cell + 1] === 'open' && !['cart', 'trough'].includes(map[cell - 1]) && !['cart', 'trough'].includes(map[cell + 2])) map[cell] = map[cell + 1] = kind;
    }
    for (let i = between(1, 3); i > 0; i--) map[spare()] = 'wall';
    for (let i = between(2, 4); i > 0; i--) map[spare()] = 'bale';
    if (whole(map)) return map;
  }
}

/** Whether every free hex can be reached from the way out, and no row is nearly shut. */
export function whole(map) {
  const seen = new Set([3]), open = [3];
  while (open.length) for (const next of around(open.shift())) if (FREE.has(map[next]) && !seen.has(next)) { seen.add(next); open.push(next); }
  if (map.some((kind, cell) => FREE.has(kind) && !seen.has(cell))) return false;
  for (let row = 0; row < TALL; row++) if (map.slice(row * COLS, (row + 1) * COLS).filter((kind) => FREE.has(kind)).length < 4) return false;
  return true;
}

/* ---------- Who turns up ---------- */

/** Each hour brings more of them, until there is no more room. After that they are only harder to frighten. */
const budget = (hour) => Math.min(22, 9 + (hour - 1) * 1.7);
const tougher = (hour) => ({ hp: Math.floor(hour / 3), power: Math.floor(hour / 4) });

function callUp(random, side, worth) {
  const { worth: prices } = SIDES[side], count = {}, out = [];
  // Two kinds are left at home, so that no two hours are the same crowd.
  const kinds = shuffle(random, Object.keys(prices)).slice(0, Object.keys(prices).length > 4 ? 4 : 3);
  const usual = Object.keys(prices)[0];
  if (!kinds.includes(usual)) kinds[0] = usual;
  for (let left = worth; left > 0.6;) {
    const can = kinds.filter((k) => prices[k] <= left + 0.5 && (count[k] ?? 0) < (MOST[k] ?? 99)), kind = can.length ? pick(random, can) : usual;
    count[kind] = (count[kind] ?? 0) + 1;
    out.push(kind);
    left -= prices[kind];
  }
  return out;
}

/* ---------- One hour ---------- */

/** Every graft on the farm, since the rota is the same for everyone. */
export const ALL_GRAFTS = Object.keys(GRAFTS);

/** What there is to do: `rout` them, `hold` for some rounds, or `find` three things. */
function goalAt(random, hour) {
  if (hour === 1 || hour % BOSS === 0) return 'rout';
  return pick(random, ['rout', 'rout', 'hold', 'find']);
}
const ASKS = {
  rout: { short: 'Drive them all off', help: ['Drive them all off.', 'That is the whole job.'] },
  hold: { short: `Hold for ${HOLD} rounds`, help: [`Hold for ${HOLD} rounds.`, 'You also win if you drive everyone off first.'] },
  find: { short: `Pick up ${FINDS} grafts`, help: [`Pick up ${FINDS} grafts.`, 'End a move on one to take it. You also win if you drive everyone off first.'] },
};

/**
 * Deals one hour of a night and puts it in MISSIONS, where the rest of the game looks for a battle. Gives back its id.
 * The same key and hour always make the same battle, so a save only needs the id.
 */
export function dealHour(key, hour) {
  const id = idFor(key, hour);
  if (MISSIONS[id]) return id;
  const rows = ROWS;
  setRows(TALL);
  MISSIONS[id] = hourOf(id, key, hour);
  setRows(rows);
  return id;
}

function hourOf(id, key, hour) {
  const random = dice(DEALT, key, hour), { sides, grounds, off, why } = nightOf(key);
  const ids = twistsAt(key, hour), twists = ids.map((t) => TWISTS[t]);
  const side = sides[(hour - 1) % sides.length], ground = grounds[(hour - 1) % grounds.length], { turn, enemies, boss } = SIDES[side];
  const terrain = drawMap(random, twists.reduce((sum, t) => sum + (t.rough ?? 0), 0)), goal = goalAt(random, hour), big = hour % BOSS === 0;

  const squad = PLACES.map(([col, row]) => cellAt(col, row));
  const free = (from, to) => shuffle(random, terrain.map((_, cell) => cell).slice(from * COLS, to * COLS).filter((cell) => FREE.has(terrain[cell]) && squad.every((s) => distance(s, cell) > 4)));
  let worth = budget(hour) * twists.reduce((x, t) => x * t.foes, 1) * (goal === 'rout' ? 1 : 1.15);
  if (big) worth -= 3.5;
  const crowd = callUp(random, side, worth), first = Math.min(big ? 7 : 8, Math.ceil(crowd.length * 0.65)), stand = free(0, 3);
  const at = (cell) => [cell % COLS, Math.floor(cell / COLS)];
  const start = [...(big ? [[boss[0], ...at(stand.shift()), { ...boss[1], hp: boss[1].hp + hour }]] : []), ...crowd.slice(0, first).map((kind) => [kind, ...at(stand.shift())])];
  // The rest come in rounds 2 and 3, half and half.
  const late = crowd.slice(first), half = Math.ceil(late.length / 2), behind = twists.some((t) => t.behind);
  const doors = (n) => shuffle(random, behind ? [cellAt(0, 8), cellAt(6, 8), cellAt(0, 7), cellAt(6, 7), cellAt(0, 6), cellAt(6, 6)] : TOP).filter((cell) => FREE.has(terrain[cell])).slice(0, n);
  const waves = [[2, late.slice(0, half)], [3, late.slice(half)]].filter(([, list]) => list.length).map(([round, list]) => { const ways = doors(list.length); return { round, units: list.map((kind, i) => [kind, ...at(ways[i % ways.length])]) }; });

  const finds = goal === 'find' ? free(0, 5).filter((cell) => !start.some(([, col, row]) => cellAt(col, row) === cell)).slice(0, FINDS) : [];
  const light = twists.find((t) => t.light)?.light ?? { start: 2, most: 6 };
  const name = pick(random, GROUNDS[ground]), grown = tougher(hour);
  const chance = (state, what) => dice(DEALT, key, hour, what, state.round);

  return {
    id, name, terrain, waves, light, ground, hour, key, side, goalKind: goal, twists: ids, weather: twists.find((t) => t.weather)?.weather ?? 'clear',
    ask: ASKS[goal].short, start: [...HEROES.filter((h) => h !== off).slice(0, 4).map((h, i) => [h, ...PLACES[i]]), ...start],
    squad: { fixed: [], choose: 4, from: HEROES.filter((h) => h !== off), suggest: HEROES.filter((h) => h !== off).slice(0, 4), places: PLACES, absent: [off, why], note: 'They stay on until morning, or until they fall.' },
    goal: { finds, falls: [], found: 0 },
    rules: rulesFor({ twists, goal, grown, chance }),
    words: {
      place: name, turn, enemies,
      help: [ASKS[goal].help, ...twists.map((t) => [`${t.name}.`, t.text]), ['The night goes on', `until your squad falls. After each hour everyone gets ${REST} Grit back, and you choose something from the barn.`]],
      // Somebody grumbles about a twist in the hour it turns up, and then they all get used to it.
      lines: (hour === 1 || LATER.includes(hour) ? twists.at(-1).say : []).map((say) => ({ on: (e, state) => e.type === 'start' && speaks(state, twists.at(-1), key, hour) === say[0], say })),
    },
  };
}

/** Which of a twist's grumblers is here to grumble. */
function speaks(state, { say }, key, hour) {
  const here = say.map(([name]) => name).filter((name) => active(state, 'fold').some((u) => sheet(u).name === name));
  return here.length ? pick(dice(key, hour, 'says'), here) : null;
}

/** The twists' hooks and the goal's, as one set of rules. */
function rulesFor({ twists, goal, grown, chance }) {
  const each = (hook) => twists.filter((t) => t[hook]);
  const first = (hook, ...args) => { for (const t of each(hook)) { const answer = t[hook](...args); if (answer) return answer; } return null; };
  /** Gives everyone who hasn't had them yet tonight's numbers. */
  const dress = (state) => {
    for (const unit of active(state).filter((u) => !u.dressed)) {
      const s = sheet(unit), mine = sideOf(unit) === 'fold', extra = mine ? supper(s, state.farm.night?.boons) : { hp: s.hp + grown.hp, power: s.power + grown.power };
      unit.fit = refit(unit, twists, extra);
      unit.hp = sheet(unit).hp;
      unit.dressed = true;
      const hurt = mine && state.farm.night?.hurt?.[unit.kind];
      if (hurt) unit.hp = Math.max(1, unit.hp - hurt);
    }
  };
  const left = (state) => state.goal.finds.length;
  return {
    setUp(state) {
      dress(state);
      state.light = Math.min(state.lightMost, state.light + 2 * (state.farm.night?.boons ?? []).filter((b) => b === 'oil').length);
      for (const t of each('setUp')) t.setUp(state, chance(state, t.name));
    },
    named: (unit) => Boolean(unit.fit?.role && sideOf(unit) === 'humans'),
    newRound(state, tell) { for (const t of each('newRound')) t.newRound(state, tell, chance(state, t.name)); },
    squadDone(state, tell) { for (const t of each('squadDone')) if (!state.over) t.squadDone(state, tell); },
    humansTurn: dress,
    gone(state, unit, tell) { for (const t of each('gone')) t.gone(state, unit, tell); },
    ...(each('blast').length && { blast: (state, cell) => first('blast', state, cell) ?? 0, blastText: (state, name) => first('blastText', state, name) }),
    ...(goal === 'hold' && { roundOver(state, { end }) { if (state.round >= HOLD) end('won'); } }),
    ...(goal === 'find' && {
      moved(state, unit, { say }) {
        const { goal: g } = state;
        if (sideOf(unit) !== 'fold' || !g.finds.includes(unit.cell)) return;
        g.finds = g.finds.filter((c) => c !== unit.cell);
        g.found++;
        say('take', { unit: unit.id, cell: unit.cell, found: g.found });
      },
      settle(state, { end }) { if (!left(state) || (!active(state, 'humans').length && !state.waves.length)) end('won'); },
    }),
    goalText: (state) => (goal === 'hold' ? `Hold for ${HOLD} rounds. ${HOLD - state.round + 1} to go` : goal === 'find' ? `Grafts ${state.goal.found} of ${FINDS}` : `Drive them all off. ${active(state, 'humans').length + state.waves.reduce((sum, w) => sum + w.units.length, 0)} to go`),
    hint: (state) => first('hint', state) ?? (state.round > 1 ? null : goal === 'find' ? 'End a move on a graft to pick it up. Three of them, and the hour is yours.' : goal === 'hold' ? `Still be here after round ${HOLD}. That is all anybody is asking.` : 'Send every one of them home. Hold a finger on anyone to see what they can do.'),
    signs: (state) => [...each('signs').flatMap((t) => t.signs(state)), ...state.goal.finds.map((cell) => ({ id: `find-${cell}`, kind: 'graft', cell }))],
  };
}

/* ---------- Between hours ---------- */

/** What the barn can spare. `once` is only offered until it has been taken, and the rest can be taken `most` times. */
export const BOONS = {
  straw: { name: 'Fresh straw', who: 'Lie down in it', line: 'Ten minutes, with your boots off.', effect: 'Everyone gets all their Grit back, now', most: 99 },
  oats: { name: 'Warm oats', who: 'One bucket each', line: 'With a bit of treacle, if you ask Tallow.', effect: '2 more Grit each, all night', most: 3 },
  whet: { name: 'The whetstone', who: 'Quill\'s, so give it back', line: 'Horns, hooves, rivets. She\'ll do beaks if you hold still.', effect: '1 more Power each, all night', most: 1 },
  oil: { name: 'Lamp oil', who: 'From the high shelf', line: 'It was labelled DO NOT TOUCH. Pockets can\'t read that label.', effect: 'Start each battle with 2 more Light', most: 2 },
  shoes: { name: 'New shoes', who: 'Hot from the forge', line: 'Clarion wants spurs as well. Clarion has been told no.', effect: '1 more Stride each, all night', most: 1 },
  harness: { name: 'Old harness', who: 'Cut to fit', line: 'It used to hold them back. Now it can hold somebody else back.', effect: '1 more Guard each, all night', most: 1 },
};

/** The two things on offer after an hour. */
export function offered(key, hour, boons = []) {
  const can = Object.keys(BOONS).filter((id) => boons.filter((b) => b === id).length < BOONS[id].most);
  return shuffle(dice(DEALT, key, hour, 'barn'), can).slice(0, 2);
}

/** What tonight's suppers and shoes add to a hero's numbers. */
function supper(s, boons = []) {
  const n = (id) => boons.filter((b) => b === id).length;
  return { hp: s.hp + 2 * n('oats'), power: s.power + n('whet'), guard: s.guard + n('harness'), stride: s.stride + n('shoes') };
}

/** A night on the rota, as it starts: who is on it, what they have picked up, and how much Grit each is short of. */
export const startNight = (key, squad) => ({ key, hour: 1, squad, boons: [], hurt: {}, choosing: false });

/** The night after an hour is won. The squad has rested, and has yet to choose something. */
export function hourWon(run, state) {
  const hurt = {};
  for (const unit of state.units.filter((u) => run.squad.includes(u.kind))) {
    const most = sheet(unit).hp;
    hurt[unit.kind] = Math.max(0, most - Math.min(most, (unit.out ? 0 : unit.hp) + REST));
  }
  return { ...run, hour: run.hour + 1, hurt, choosing: true };
}
export const takeBoon = (run, id) => ({ ...run, choosing: false, ...(id === 'straw' ? { hurt: {} } : { boons: [...run.boons, id] }) });

/** What the squad brings to a battle, for createBattle. */
export const farmAt = (run) => ({ grafts: ALL_GRAFTS, night: { boons: run.boons, hurt: run.hurt } });

/** Everyone a night's battle needs a model for. */
export const facesIn = (id) => [...new Set([...MISSIONS[id].start, ...MISSIONS[id].waves.flatMap((w) => w.units)].map(([kind]) => kind)), ...HEROES].filter((kind) => ROSTER[kind]);

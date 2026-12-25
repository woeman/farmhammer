// Plays the battle by itself, many times, to check the balance:
//   node tools/autoplay.js [battles]
import { pathToFileURL } from 'node:url';
import { distance } from '../src/battle/hex.js';
import { nextHumanAction } from '../src/battle/ai.js';
import { act, active, canAttack, canDream, createBattle, find, movesFor, sheet, signatureCells } from '../src/battle/rules.js';
import { seeded } from '../src/battle/random.js';

/** How good a position looks to the animals. `care` is how much they mind being hit back. */
function worth(state, care) {
  if (state.over) return state.over === 'won' ? 1e4 : -1e4;
  let score = state.light * 1.2;
  for (const u of state.units) {
    if (sheet(u).side === 'humans') score -= u.out ? 0 : 9 + u.hp * 1.5;
    else score += u.out ? -14 : u.hp * 0.8;
  }
  const humans = active(state, 'humans');
  for (const a of active(state, 'fold')) {
    const gaps = humans.map((h) => distance(h.cell, a.cell) - sheet(h).stride - sheet(h).reach);
    score -= Math.min(...humans.map((h) => distance(h.cell, a.cell))) * 0.4;
    score -= care * gaps.filter((g) => g <= 0).length * (4 - sheet(a).guard) * (a.hp < 5 ? 1.6 : 0.8) * 0.5;
  }
  return score;
}

/** One hero's best turn: maybe a move, then maybe a hit or a signature. */
function options(state, unit, signatures) {
  const out = [];
  for (const cell of [null, ...movesFor(state, unit).keys()]) {
    const first = cell === null ? [] : [{ type: 'move', unit: unit.id, to: cell }];
    const there = cell === null ? state : act(state, first[0]).state;
    const me = find(there, unit.id);
    const then = [{ type: 'wait', unit: unit.id }];
    for (const foe of active(there, 'humans')) if (canAttack(there, me, foe)) then.push({ type: 'attack', unit: unit.id, target: foe.id });
    if (signatures) for (const c of signatureCells(there, me)) if (sheet(me).signature.id !== 'barricade') then.push({ type: 'signature', unit: unit.id, cell: c });
    for (const last of then) out.push({ actions: [...first, last], state: act(there, last).state });
  }
  return out;
}

export function playBattle(seed, { care = 0.3, slip = 3, signatures = true } = {}) {
  const random = seeded(seed);
  let state = createBattle();
  const tally = { heroesDown: 0, signatures: {} };
  while (!state.over && state.round < 40) {
    if (state.turn === 'humans') { ({ state } = act(state, nextHumanAction(state, random))); continue; }
    if (signatures && canDream(state)) { ({ state } = act(state, { type: 'dream' })); tally.dream = state.round; continue; }
    const ready = active(state, 'fold').filter((u) => !u.acted);
    if (!ready.length) { ({ state } = act(state, { type: 'end' })); continue; }
    let best = null;
    for (const unit of ready) for (const option of options(state, unit, signatures)) {
      const score = worth(option.state, care) + random() * slip;
      if (!best || score > best.score) best = { ...option, score };
    }
    for (const a of best.actions) if (a.type === 'signature') tally.signatures[a.unit] = (tally.signatures[a.unit] ?? 0) + 1;
    state = best.state;
  }
  return { ...tally, result: state.over ?? 'stuck', rounds: state.round, heroesDown: 4 - active(state, 'fold').length };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const battles = Number(process.argv[2] ?? 100);
  const players = {
    'careful, uses signatures': { care: 0.6, slip: 2 },
    'average, uses signatures': { care: 0.3, slip: 8 },
    'average, attacks only': { care: 0.3, slip: 8, signatures: false },
    'careless': { care: 0, slip: 22 },
  };
  for (const [name, player] of Object.entries(players)) {
    const played = Array.from({ length: battles }, (_, i) => playBattle(i + 1, player));
    const won = played.filter((p) => p.result === 'won');
    const mean = (list, get) => (list.length ? (list.reduce((s, p) => s + get(p), 0) / list.length).toFixed(1) : '-');
    const uses = {};
    for (const p of played) for (const [k, n] of Object.entries(p.signatures)) uses[k] = (uses[k] ?? 0) + n / battles;
    console.log(`${name}: won ${Math.round((100 * won.length) / battles)}%, ${mean(won, (p) => p.rounds)} rounds, ${mean(won, (p) => p.heroesDown)} heroes down in a win, stuck ${played.filter((p) => p.result === 'stuck').length}`, Object.fromEntries(Object.entries(uses).map(([k, n]) => [k, n.toFixed(1)])));
  }
}

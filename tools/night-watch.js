// Plays whole nights on the rota, to check that they are fair and get harder at a sensible rate:
//   node tools/night-watch.js [nights] [first number]
// Each night is played by a careful, an average and a careless player, with a squad picked at random. It uses every core.
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { MISSIONS } from '../src/battle/missions.js';
import { dealHour, farmAt, hourWon, nightOf, offered, startNight, takeBoon, twistsAt } from '../src/battle/night.js';
import { seeded } from '../src/battle/random.js';
import { playBattle, squadsFor } from './autoplay.js';

const PLAYERS = { careful: { care: 0.6, slip: 2 }, average: { care: 0.3, slip: 8 }, careless: { care: 0, slip: 22 } };
const LATEST = 16;
/** What a sensible player takes: rest when they need it, and otherwise whatever lasts. */
const WANTS = ['whet', 'harness', 'oats', 'oil', 'shoes', 'straw'];

/** One night, until the squad falls. Gives back every hour played. */
export function playNight(key, player, seed = 1) {
  dealHour(key, 1);
  const squads = squadsFor(dealHour(key, 1)), squad = squads[Math.floor(seeded(seed * 7919)() * squads.length)], hours = [];
  for (let run = startNight(key, squad); run.hour <= LATEST;) {
    const id = dealHour(key, run.hour), { goalKind, side } = MISSIONS[id];
    const end = playBattle(seed * 100 + run.hour, { ...player, mission: id, heroes: squad, farm: farmAt(run) });
    hours.push({ hour: run.hour, result: end.result, rounds: end.rounds, goal: goalKind, side, twists: twistsAt(key, run.hour), down: end.heroesDown });
    if (end.result !== 'won') break;
    run = hourWon(run, end.state);
    const offer = offered(key, run.hour, run.boons), tired = Object.values(run.hurt).reduce((a, b) => a + b, 0) > 12;
    run = takeBoon(run, tired && offer.includes('straw') ? 'straw' : WANTS.find((id2) => offer.includes(id2)));
  }
  return { key, squad, off: nightOf(key).off, hours };
}

if (!isMainThread) {
  for (const [name, n] of workerData) parentPort.postMessage([name, playNight(`x${n}`, PLAYERS[name], n)]);
} else if (process.argv[1]?.endsWith('night-watch.js')) {
  const nights = Number(process.argv[2] ?? 30), from = Number(process.argv[3] ?? 1), cores = availableParallelism();
  const jobs = Array.from({ length: nights }, (_, i) => Object.keys(PLAYERS).map((name) => [name, from + i])).flat();
  const played = [];
  await Promise.all(Array.from({ length: cores }, (_, i) => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url), { workerData: jobs.filter((__, j) => j % cores === i) });
    worker.on('message', (m) => played.push(m)); worker.on('error', fail); worker.on('exit', done);
  })));
  const share = (list) => `${Math.round((100 * list.filter((h) => h.result === 'won').length) / list.length)}% of ${list.length}`;
  for (const name of Object.keys(PLAYERS)) {
    const mine = played.filter(([n]) => n === name).map(([, night]) => night), held = mine.map((n) => n.hours.filter((h) => h.result === 'won').length).sort((a, b) => a - b);
    console.log(`${name}: holds ${held[Math.floor(held.length / 2)]} hours in the middle, ${held[0]} at worst, ${held.at(-1)} at best`);
    console.log('  by hour ', Array.from({ length: 10 }, (_, h) => { const at = mine.flatMap((n) => n.hours).filter((x) => x.hour === h + 1); return at.length ? `${h + 1}: ${share(at)}` : ''; }).filter(Boolean).join(', '));
  }
  // Hours 1 to 4 only, since only good nights get further.
  const early = played.filter(([n]) => n === 'average').flatMap(([, night]) => night.hours).filter((h) => h.hour <= 4), by = (get, list = early) => { const out = {}; for (const h of list) for (const k of [get(h)].flat()) (out[k] ??= []).push(h); return Object.entries(out).map(([k, l]) => `${k} ${share(l)}`).join(', '); };
  console.log('average player, hours 1 to 4');
  console.log('  twist', by((h) => h.twists[0])); console.log('  goal ', by((h) => h.goal)); console.log('  side ', by((h) => h.side));
  console.log('  rounds in a win', (early.filter((h) => h.result === 'won').reduce((s, h) => s + h.rounds, 0) / early.filter((h) => h.result === 'won').length).toFixed(1));
  console.log('stuck', played.flatMap(([, n]) => n.hours.map((h) => [n.key, h])).filter(([, h]) => h.result === 'stuck').map(([k, h]) => `${k} hour ${h.hour}`));
}

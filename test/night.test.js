// The Night Rota: that a night is the same for everyone, that every battle it deals can be fought, and what is kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { around, cellAt } from '../src/battle/hex.js';
import { MISSIONS, startWith } from '../src/battle/missions.js';
import { BOONS, HEROES, REST, dealHour, facesIn, farmAt, hourWon, keyOf, offered, readNight, startNight, takeBoon, twistsAt, whole } from '../src/battle/night.js';
import { ROSTER } from '../src/battle/roster.js';
import { SAVE_VERSION, act, active, createBattle, find, sheet, sideOf } from '../src/battle/rules.js';
import { TWISTS } from '../src/battle/twists.js';
import { carriesOn, freshRota, goOn, hourOver, restoreRota, streak, take, week } from '../src/campaign/rota.js';
import { playBattle } from '../tools/autoplay.js';

const NIGHTS = Array.from({ length: 40 }, (_, i) => `x${i}`), HOURS = [1, 2, 3, 4, 5, 8, 10, 12];
const FREE = ['open', 'rough', 'step'];
const each = (check) => { for (const key of NIGHTS) for (const hour of HOURS) check(MISSIONS[dealHour(key, hour)], `${key} hour ${hour}`); };
/** The first hour in some nights whose twists include this one, as a battle. */
function battleWith(twist, farm = farmAt(startNight('x0', []))) {
  for (let i = 0; i < 400; i++) if (twistsAt(`x${i}`, 1).includes(twist)) { const id = dealHour(`x${i}`, 1); return createBattle(id, MISSIONS[id].start, farm); }
  throw new Error(twist);
}

test('the same night is the same battle on every phone', () => {
  const id = dealHour('20261225', 3), first = JSON.stringify(MISSIONS[id]);
  delete MISSIONS[id];
  assert.equal(JSON.stringify(MISSIONS[dealHour('20261225', 3)]), first);
  assert.notDeepEqual(MISSIONS[dealHour('20261226', 3)].terrain, MISSIONS[id].terrain);
  assert.deepEqual(readNight(id), { key: '20261225', hour: 3 });
  assert.equal(readNight('tool-yard'), null);
});

test('every map is whole, and everyone starts and arrives on a free hex of their own', () => {
  each(({ terrain, start, waves, goal }, at) => {
    assert.ok(whole(terrain), at);
    const cells = start.map(([, col, row]) => cellAt(col, row));
    assert.equal(new Set(cells).size, cells.length, at);
    for (const cell of [...cells, ...goal.finds]) assert.ok(FREE.includes(terrain[cell]), at);
    for (const { units } of waves) for (const [, col, row] of units) assert.ok(FREE.includes(terrain[cellAt(col, row)]), at);
    for (const cell of goal.finds) assert.ok(!cells.includes(cell), at);
  });
});

test('no battle starts with more people than a phone can draw, and later hours bring more of them', () => {
  const many = (hour) => NIGHTS.reduce((sum, key) => { const m = MISSIONS[dealHour(key, hour)]; return sum + m.start.length + m.waves.reduce((n, w) => n + w.units.length, 0); }, 0);
  each(({ start }, at) => assert.ok(start.length <= 13, at));
  assert.ok(many(3) > many(1) && many(8) > many(3));
});

test('every twist and all three goals turn up, and no two twists fight over the Light or the weather', () => {
  const twists = new Set(), goals = new Set();
  each((m, at) => {
    m.twists.forEach((t) => twists.add(t));
    goals.add(m.goalKind);
    for (const what of ['light', 'weather']) assert.ok(m.twists.filter((t) => TWISTS[t][what]).length < 2, `${what}, ${at}`);
  });
  assert.deepEqual([...twists].sort(), Object.keys(TWISTS).sort());
  assert.deepEqual([...goals].sort(), ['find', 'hold', 'rout']);
});

test('the hero with the night off cannot be chosen, and the rest can', () => {
  each(({ squad }, at) => {
    assert.equal(squad.from.length, HEROES.length - 1, at);
    assert.ok(!squad.from.includes(squad.absent[0]), at);
  });
});

test('Ground Fog holds everyone to 3 hexes', () => {
  for (const unit of active(battleWith('fog'))) assert.ok(sheet(unit).reach <= 3, unit.kind);
});

test('Harvest Moon and Low Oil set the Light', () => {
  const light = (twist) => { const { light: now, lightMost } = battleWith(twist); return [now, lightMost]; };
  assert.deepEqual([light('moon'), light('oil')], [[5, 6], [0, 4]]);
});

test('Iron Weather hits whoever is on a striped hex when the squad is done, on either side', () => {
  const state = battleWith('iron'), [mine] = active(state, 'fold'), theirs = active(state, 'humans')[0];
  state.goal.falls = [mine.cell, theirs.cell];
  const { events } = act(state, { type: 'end' });
  assert.deepEqual(events.filter((e) => e.type === 'land').map((e) => e.cell), [mine.cell, theirs.cell]);
  const after = act(state, { type: 'end' }).state;
  assert.ok(find(after, mine.id).hp < mine.hp && find(after, theirs.id).hp < theirs.hp);
});

test('what the squad took from the barn, and its wounds, come with it to the next hour', () => {
  const id = dealHour('x3', 2), squad = MISSIONS[id].squad.suggest, [who] = squad;
  const plain = createBattle(id, startWith(id, squad), farmAt(startNight('x3', squad)));
  const run = { ...startNight('x3', squad), boons: ['oats', 'whet', 'shoes', 'harness'], hurt: { [who]: 3 } };
  const fed = createBattle(id, startWith(id, squad), farmAt(run)), [a, b] = [plain, fed].map((s) => sheet(s.units.find((u) => u.kind === who)));
  assert.deepEqual([b.hp - a.hp, b.power - a.power, b.stride - a.stride, b.guard - a.guard], [2, 1, 1, 1]);
  assert.equal(fed.units.find((u) => u.kind === who).hp, b.hp - 3);
});

test('after an hour everyone rests, and whoever fell gets up again', () => {
  const id = dealHour('x3', 1), squad = MISSIONS[id].squad.suggest, run = startNight('x3', squad), end = createBattle(id, startWith(id, squad), farmAt(run));
  const [fell, hurt] = squad.map((kind) => end.units.find((u) => u.kind === kind));
  Object.assign(fell, { hp: 0, out: true });
  hurt.hp -= 1;
  const next = hourWon(run, end);
  assert.equal(next.hour, 2);
  assert.equal(next.hurt[fell.kind], sheet(fell).hp - REST);
  assert.equal(next.hurt[hurt.kind], 0);
  assert.deepEqual(takeBoon(next, 'straw').hurt, {});
});

test('the barn always has two different things, and never more of one than there is', () => {
  const all = Object.entries(BOONS).flatMap(([id, { most }]) => (most > 9 ? [] : Array(most).fill(id)));
  for (let hour = 2; hour < 20; hour++) {
    assert.equal(new Set(offered('x1', hour)).size, 2);
    assert.deepEqual(offered('x1', hour, all), ['straw']);
  }
});

test('hours can be won and lost by playing them, and always end', () => {
  const results = NIGHTS.slice(0, 12).flatMap((key) => [1, 5, 9].map((hour) => playBattle(7, { mission: dealHour(key, hour), farm: farmAt(startNight(key, [])) }).result));
  assert.deepEqual([...new Set(results)].sort(), ['lost', 'won']);
});

test('a watch counts the hours held, on the night and as the longest ever', () => {
  const key = '20261225', squad = MISSIONS[dealHour(key, 1)].squad.suggest, end = createBattle(dealHour(key, 1), startWith(dealHour(key, 1), squad), farmAt(startNight(key, squad)));
  for (const u of end.units) if (sideOf(u) === 'humans') u.out = true;
  let rota = hourOver(goOn(freshRota(), key, squad), end, true);
  assert.deepEqual([rota.nights[key], rota.best, rota.run.hour, rota.run.choosing], [1, 1, 2, true]);
  assert.ok(rota.run.sent > 0);
  rota = hourOver(take(rota, 'oats'), end, false);
  assert.deepEqual([rota.nights[key], rota.run, rota.last.held], [1, null, 1]);
  // A worse go at the same night doesn't take the better one away, and a night from no calendar isn't a day held.
  rota = hourOver(goOn(rota, key, squad), end, false);
  assert.equal(rota.nights[key], 1);
  assert.deepEqual(Object.keys(hourOver(goOn(freshRota(), 'x5', squad), end, true).nights), []);
});

test('nights in a row are counted over the end of a month, and tonight does not break them until it is over', () => {
  const rota = { ...freshRota(), nights: { 20261230: 2, 20261231: 1, 20270101: 4 } };
  assert.equal(streak(rota, new Date(2027, 0, 1)), 3);
  assert.equal(streak(rota, new Date(2027, 0, 2)), 3);
  assert.equal(streak(rota, new Date(2027, 0, 3)), 0);
  assert.deepEqual(week(rota, new Date(2027, 0, 2)).map((d) => d.held), [null, null, null, 2, 1, 4, null]);
  assert.equal(keyOf(new Date(2027, 0, 2)), '20270102');
});

test('a save is only trusted as far as it makes sense', () => {
  const squad = HEROES.slice(0, 4), good = goOn(freshRota(), 'x5', squad);
  assert.deepEqual(restoreRota(JSON.parse(JSON.stringify(good))).run, good.run);
  for (const bad of [null, 'x', { version: 9 }, { version: 1 }]) assert.deepEqual(restoreRota(bad), freshRota());
  for (const wrong of [{ dealt: 0 }, { squad: ['ox'] }, { boons: ['gold'] }, { hour: -1 }, { hurt: null }]) assert.equal(restoreRota({ ...good, run: { ...good.run, ...wrong } }).run, null, JSON.stringify(wrong));
});

test('a battle is only carried on if it belongs to the hour the squad is in', () => {
  const run = goOn(freshRota(), 'x5', MISSIONS[dealHour('x5', 1)].squad.suggest).run, battle = createBattle(dealHour('x5', 1), MISSIONS[dealHour('x5', 1)].start, farmAt(run));
  assert.equal(carriesOn(run, battle, SAVE_VERSION), battle);
  assert.equal(carriesOn({ ...run, hour: 2 }, battle, SAVE_VERSION), null);
  assert.equal(carriesOn({ ...run, choosing: true }, battle, SAVE_VERSION), null);
  assert.equal(carriesOn(run, { ...battle, version: -1 }, SAVE_VERSION), null);
  assert.equal(carriesOn(run, null, SAVE_VERSION), null);
});

test('everyone a night can bring has a figure that is saved for offline play', () => {
  const actors = readFileSync(new URL('../src/scene/actors.js', import.meta.url), 'utf8'), sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const wears = Object.fromEntries([...actors.match(/FIGURE = \{([^}]*)\}/)[1].matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]));
  const kinds = new Set();
  each((m) => facesIn(m.id).forEach((kind) => kinds.add(kind)));
  for (const kind of kinds) { assert.ok(ROSTER[kind], kind); if (kind !== 'boxer') assert.ok(sw.includes(`assets/models/cast/${wears[kind] ?? kind}.glb`), kind); }
});

// Campaign 3, missions 1 to 4.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../src/battle/missions.js';
import { SEASONED, act, active, createBattle, find, hooks, jobsFor, movesFor, pathTo, sheet } from '../src/battle/rules.js';
import { cellAt } from '../src/battle/hex.js';
import { GRAFTS } from '../src/battle/grafts.js';
import { CREAKS, FINDS } from '../src/missions/count.js';
import { next } from '../src/missions/low-road.js';
import { finished, fresh, recordWin, startOver, statusOf } from '../src/campaign/progress.js';
import { CAMPAIGNS, THE_NEW_MASTERS } from '../src/campaign/missions.js';

const stage = (id, ...units) => createBattle(id, units);
/** The rest of the round, with every enemy standing still. */
function pass(state) {
  const events = [];
  const go = (action) => { const done = act(state, action); state = done.state; events.push(...done.events); };
  if (state.turn === 'fold') go({ type: 'end' });
  while (state.turn === 'humans' && !state.over) {
    const foe = active(state, 'humans').find((u) => !u.acted);
    go(foe ? { type: 'wait', unit: foe.id } : { type: 'end' });
  }
  return { state, events };
}

test('nobody Wintered can panic or be driven off: they wake', () => {
  let state = stage('the-lamp-round', ['tallow', 3, 5], ['latchkeeper', 3, 4], ['latchkeeper', 5, 1]);
  find(state, 'latchkeeper1').hp = 1;
  const { events } = act(state, { type: 'attack', unit: 'tallow', target: 'latchkeeper1' });
  assert.ok(events.some((e) => e.type === 'wake' && e.unit === 'latchkeeper1'));
  assert.ok(!events.some((e) => e.type === 'run'));
});

test('campaign 3 has no skull until it is won back, so no Dream', () => {
  for (const id of ['the-treadwheel', 'the-count', 'the-low-road']) assert.equal(MISSIONS[id].skull, false);
  assert.throws(() => act(createBattle('the-treadwheel'), { type: 'dream' }));
});

test('The Lamp Round: a Latchkeeper picks up a lamp, and drops it when he wakes', () => {
  let state = stage('the-lamp-round', ['tallow', 3, 5], ['latchkeeper', 3, 2]);
  state = act(state, { type: 'end' }).state;
  let done = act(state, { type: 'move', unit: 'latchkeeper1', to: cellAt(3, 3) });
  assert.ok(done.events.some((e) => e.type === 'lift'));
  assert.equal(done.state.goal.lamps[1].by, 'latchkeeper1');
  state = done.state;
  state = pass(state).state;
  find(state, 'latchkeeper1').hp = 1;
  done = act(state, { type: 'attack', unit: 'tallow', target: 'latchkeeper1' });
  assert.deepEqual([done.state.goal.lamps[1].is, done.state.goal.lamps[1].cell], ['down', cellAt(3, 3)]);
});

test('The Treadwheel: the marked hexes give a full turn to walk out', () => {
  const first = pass(createBattle('the-treadwheel'));
  assert.ok(first.events.some((e) => e.type === 'doom'));
  assert.ok(!first.events.some((e) => e.type === 'curdle'));
  const { mark } = first.state.goal;
  const stood = active(first.state, 'fold').filter((u) => hooks(first.state).blast(first.state, u.cell));
  assert.ok(mark !== null && stood.length);
  const second = pass(first.state).events.find((e) => e.type === 'curdle');
  assert.deepEqual([second.cell, second.units.length], [mark, stood.length]);
});

test('The Treadwheel: a belt takes Hold off Marrow whatever her Guard, and each comes off once', () => {
  let state = stage('the-treadwheel', ['tallow', 1, 5], ['treadmarrow', 3, 3]);
  const before = find(state, 'treadmarrow1').hp;
  assert.deepEqual(jobsFor(state, find(state, 'tallow')).map((j) => j.id), ['belt']);
  state = act(state, { type: 'use', unit: 'tallow', job: 'belt' }).state;
  assert.equal(find(state, 'treadmarrow1').hp, before - 4);
  assert.equal(state.goal.off, 1);
  assert.equal(jobsFor(pass(state).state, find(state, 'tallow')).length, 0);
});

test('The Count: a hero takes the quiet way when there is one, and a creak is Noise', () => {
  const state = stage('the-count', ['pockets', 3, 7], ['latchkeeper', 0, 0]);
  const pockets = find(state, 'pockets');
  for (const cell of movesFor(state, pockets).keys()) {
    const loud = pathTo(state, pockets, cell).slice(1).filter((c) => CREAKS.includes(c)).length;
    const { goal } = act(state, { type: 'move', unit: 'pockets', to: cell }).state;
    assert.equal(goal.noise, loud);
  }
  assert.ok(!pathTo(state, pockets, cellAt(3, 5)).slice(1).some((c) => CREAKS.includes(c)));
});

test('The Count: everyone dozes until the house wakes, and the way out wins', () => {
  let { state } = pass(createBattle('the-count'));
  assert.equal(state.goal.awake, null);
  state.goal.noise = 5;
  assert.ok(hooks(state).careful(state));
  assert.ok(pass(state).events.some((e) => e.type === 'alarm'));
  state = stage('the-count', ['pockets', 0, 6], ['latchkeeper', 6, 0]);
  state.goal.found = Object.keys(FINDS).filter((id) => id !== 'desk');
  state = act(state, { type: 'use', unit: 'pockets', job: 'desk' }).state;
  assert.equal(state.over, null);
  state = act(pass(state).state, { type: 'move', unit: 'pockets', to: cellAt(0, 7) }).state;
  assert.equal(state.over, 'won');
});

test('The Low Road: the striped hexes tell the truth', () => {
  let state = createBattle('the-low-road');
  for (let i = 0; i < 3; i++) {
    const { cells } = next(state), hit = active(state, 'fold').filter((u) => cells.includes(u.cell)).map((u) => u.id);
    const done = pass(state), hurt = done.events.filter((e) => e.type === 'hurt' && ['plough', 'thresh'].includes(e.cause)).map((e) => e.unit);
    assert.deepEqual(hurt.sort(), hit.sort());
    ({ state } = done);
  }
  assert.ok(find(state, 'quill'), 'Quill comes back');
});

test('The Low Road: two buckles a round, and the bridge loses it', () => {
  let state = stage('the-low-road', ['tallow', 1, 8], ['nettle', 5, 8], ['marrow', 1, 9], ['navvy', 0, 0]);
  for (const id of ['tallow', 'nettle']) state = act(state, { type: 'use', unit: id, job: 'buckle' }).state;
  assert.equal(state.goal.buckles, 6);
  assert.ok(jobsFor(state, find(state, 'marrow')).every((j) => j.off));
  for (let i = 0; i < 9 && !state.over; i++) ({ state } = pass(state));
  assert.deepEqual([state.over, state.why], ['lost', 'bridge']);
});

test('campaign 3 keeps its own progress and the farm\'s plan', () => {
  const won = (progress, id) => recordWin(progress, id, { rounds: 4, standing: 3, goal: createBattle(id).goal });
  let progress = { ...fresh(), farm: { ...fresh().farm, plan: 'store' } };
  assert.equal(statusOf(progress, 'the-lamp-round'), 'open');
  assert.equal(statusOf(progress, 'the-treadwheel'), 'locked');
  for (const m of THE_NEW_MASTERS.missions.filter((x) => x.built)) progress = won(progress, m.id);
  assert.ok(finished(progress, THE_NEW_MASTERS));
  const again = startOver(progress, THE_NEW_MASTERS);
  assert.equal(statusOf(again, 'the-treadwheel'), 'locked');
  assert.equal(again.farm.plan, 'store');
  assert.equal(sheet(createBattle('the-low-road').units[0]).side, 'fold');
});

test('the reserves only come for a player who has found most of the grafts', () => {
  const wavesWith = (n) => createBattle('the-farmhouse', undefined, { grafts: Object.keys(GRAFTS).slice(0, n) }).waves.length;
  assert.equal(wavesWith(SEASONED), wavesWith(0) + 1);
  for (const { missions } of CAMPAIGNS) assert.ok(missions.filter((m) => GRAFTS[m.id]).length < SEASONED, 'one campaign is not enough');
});

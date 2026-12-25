// Campaign 3, missions 5 to 8, and The Door.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../src/battle/missions.js';
import { act, active, createBattle, find, hooks, jobsFor } from '../src/battle/rules.js';
import { handsFor } from '../src/battle/lamp.js';
import { cellAt } from '../src/battle/hex.js';
import { ALL, COUNTED, CROWD, PINS, SAY, YARD } from '../src/missions/the-door.js';
import { POSTS } from '../src/missions/the-amber-wood.js';
import { CLAY, EASE } from '../src/missions/the-last-furrow.js';
import { PAGES } from '../src/missions/the-farmhouse.js';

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

test('The Amber Wood: the lamp is handed on once a round, for free, and warms each new pair of hands once', () => {
  let state = stage('the-amber-wood', ['quill', 3, 7], ['tallow', 2, 7], ['latchkeeper', 3, 0]);
  const light = state.light;
  state = act(state, { type: 'hand', to: 'tallow' }).state;
  assert.equal(state.lantern.carrier, 'tallow');
  assert.equal(state.light, light + 1);
  assert.ok(!find(state, 'quill').acted && !find(state, 'tallow').acted);
  assert.deepEqual(handsFor(state), []);
  assert.throws(() => act(state, { type: 'hand', to: 'quill' }));
  state = pass(state).state;
  state.light = 2;
  state = act(state, { type: 'hand', to: 'quill' }).state;
  assert.equal(state.light, 2, 'Quill has had it before');
});

test('The Amber Wood: nobody lights two posts in a row, and the fourth wins', () => {
  let state = stage('the-amber-wood', ['quill', 1, 7], ['tallow', 0, 7], ['latchkeeper', 3, 0]);
  const job = () => jobsFor(state, find(state, 'quill')).find((j) => j.id === 'post');
  assert.equal(job().off, false);
  state = act(state, { type: 'use', unit: 'quill', job: 'post' }).state;
  assert.deepEqual(state.goal.lit, [POSTS[0]]);
  assert.ok(state.lantern.dim);
  state = act(state, { type: 'hand', to: 'tallow' }).state;
  assert.ok(!state.lantern.dim, 'it burns again in somebody else\'s hands');
  state.goal.lit = POSTS.slice(1);
  assert.equal(act(state, { type: 'use', unit: 'tallow', job: 'post' }).state.over, 'won');
});

test('The Open Gate: a knock takes 1 from everyone inside as the squad\'s turn ends, and Boxer gets no orders', () => {
  const state = stage('the-open-gate', ['boxer', 3, 5], ['nettle', 1, 7], ['ox', 3, 3], ['crier', 5, 1]);
  assert.ok(find(state, 'boxer').acted && find(state, 'boxer').moved);
  const before = Object.fromEntries(active(state, 'humans').map((u) => [u.id, u.hp]));
  const { state: after, events } = act(state, { type: 'end' });
  assert.ok(events.some((e) => e.type === 'knock' && e.times === 1));
  for (const [id, hp] of Object.entries(before)) assert.equal(find(after, id).hp, hp - 1);
});

test('The Open Gate: three turns of the winch win it, and Boxer going down loses it', () => {
  let state = stage('the-open-gate', ['boxer', 3, 5], ['nettle', 2, 2], ['clarion', 1, 2], ['marrow', 3, 2], ['ox', 6, 0]);
  for (const unit of ['nettle', 'clarion', 'marrow']) { assert.equal(state.over, null); state = act(state, { type: 'use', unit, job: 'winch' }).state; }
  assert.equal(state.over, 'won');
  state = stage('the-open-gate', ['boxer', 3, 5], ['nettle', 1, 7], ['ox', 3, 4]);
  find(state, 'boxer').hp = 1;
  Object.assign(find(state, 'ox1'), { cell: cellAt(3, 6) });
  state = act(state, { type: 'end' }).state;
  state = act(state, { type: 'attack', unit: 'ox1', target: 'boxer' }).state;
  assert.deepEqual([state.over, state.why], ['lost', 'boxer']);
});

test('The Last Furrow: a broken main puts Strain on, and a hero on a rope takes it off', () => {
  let state = createBattle('the-last-furrow');
  for (let i = 0; i < 2 && !state.goal.cut; i++) {
    const tries = [0, 1, 2, 3, 4, 5].flatMap((direction) => { try { return [act(state, { type: 'lever', lever: 'drive', direction }).state]; } catch { return []; } });
    state = tries.find((s) => s.goal.cut) ?? tries[0];
    if (!state.goal.cut) state = pass(state).state;
  }
  assert.equal(state.goal.cut, 1);
  assert.ok(state.machine.strain >= CLAY + 2, 'the lever and the clay both cost');
  const puller = active(state, 'fold').find((u) => jobsFor(state, u).some((j) => j.id === 'heave'));
  if (puller) assert.equal(act(state, { type: 'use', unit: puller.id, job: 'heave' }).state.machine.strain, Math.max(0, state.machine.strain - EASE));
});

test('The Farmhouse: Gilt and Slate have one Nerve between them, get up together and leave together', () => {
  let state = stage('the-farmhouse', ['tallow', 2, 4], ['boxer', 3, 4], ['augusta', 2, 3], ['director', 4, 2]);
  const both = () => ['augusta', 'director'].map((kind) => state.units.find((u) => u.kind === kind));
  const full = both()[0].hp;
  assert.ok(hooks(state).rooted(state, both()[0]));
  state = act(state, { type: 'attack', unit: 'boxer', target: both()[0].id }).state;
  assert.ok(both()[0].hp < full);
  assert.equal(both()[0].hp, both()[1].hp);
  for (const u of both()) u.hp = 1;
  state = act(state, { type: 'attack', unit: 'tallow', target: both()[0].id }).state;
  assert.equal(state.over, 'won');
  assert.ok(both().every((u) => u.out));
});

test('The Farmhouse: the seventh page loses it', () => {
  let state = stage('the-farmhouse', ['tallow', 0, 8], ['boxer', 3, 8], ['augusta', 2, 2], ['director', 4, 2]);
  for (let page = 1; page <= PAGES; page++) { assert.equal(state.over, null); state = pass(state).state; assert.equal(state.goal.pages, page); }
  assert.deepEqual([state.over, state.why], ['lost', 'signed']);
});

test('The Door: seventy-one of them, each in the count once, and Boxer last', () => {
  assert.equal(YARD.length + CROWD.length, ALL);
  const ids = [...YARD.map(([kind]) => kind), ...CROWD.map((c) => c.id)];
  assert.equal(new Set(ids).size, ALL);
  for (const id of Object.keys(SAY)) assert.ok(ids.includes(id), `${id} is in the yard`);
  assert.equal(SAY.boxer.number, ALL);
  assert.equal(PINS.length, 4);
  assert.match(COUNTED[0][1], /seventy-one/);
  assert.ok(MISSIONS['the-farmhouse'].words.door);
});

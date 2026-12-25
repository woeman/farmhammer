// Campaign 2: charges, things that break, marks and chains, the farm's plan, and its first four missions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { nextHumanAction } from '../src/battle/ai.js';
import { cellAt } from '../src/battle/hex.js';
import { seeded } from '../src/battle/random.js';
import { act, active, createBattle, danger, find, jobsFor, sheet } from '../src/battle/rules.js';
import { CAMPAIGNS } from '../src/campaign/missions.js';
import { fresh, startOver } from '../src/campaign/progress.js';

const stage = (id, units, farm) => createBattle(id, units, farm);
const end = (state) => act(state, { type: 'end' });
const saw = (events, type) => events.filter((e) => e.type === type);
/** The rest of the round, with every human standing still. */
function pass(state) {
  let { state: next } = end(state);
  while (next.turn === 'humans' && !next.over) {
    const man = active(next, 'humans').find((u) => !u.acted);
    next = act(next, man ? { type: 'wait', unit: man.id } : { type: 'end' }).state;
  }
  return next;
}

test('a charge goes off when the squad ends its turn, on the stone and on everyone beside it', () => {
  const state = stage('chalk-quarry', [['boxer', 3, 7], ['tallow', 1, 7], ['navvy', 3, 1]]);
  state.charges = [{ cell: cellAt(3, 6) }];
  const { state: after, events } = end(state);
  assert.equal(saw(events, 'blast').length, 1);
  assert.equal(after.goal.left, 2);
  assert.equal(find(after, 'boxer').hp, find(state, 'boxer').hp - 3, 'Guard does not help');
  assert.equal(find(after, 'tallow').hp, find(state, 'tallow').hp);
  assert.deepEqual(after.charges, []);
});

test('a hero beside a charge can pull its fuse, and then nothing goes off', () => {
  const state = stage('chalk-quarry', [['boxer', 3, 7], ['navvy', 3, 1]]);
  state.charges = [{ cell: cellAt(3, 6) }];
  assert.equal(jobsFor(state, find(state, 'boxer'))[0].id, 'fuse');
  assert.ok(danger(state, find(state, 'boxer'), [cellAt(3, 7)]).get(cellAt(3, 7)).blast, 'and the warning shows the blast');
  const { state: safe } = act(state, { type: 'use', unit: 'boxer', job: 'fuse' });
  assert.equal(find(safe, 'boxer').acted, true);
  assert.equal(end(safe).state.goal.left, 3);
});

test('losing the last stack loses the quarry, and what stands is saved for later', () => {
  const state = stage('chalk-quarry', [['boxer', 3, 8], ['navvy', 3, 1]]);
  for (const prop of state.props.slice(1)) prop.hp = 0;
  state.goal.left = 1;
  state.charges = [{ cell: cellAt(1, 6) }];
  const { state: lost } = end(state);
  assert.equal(lost.over, 'lost');
  assert.equal(lost.why, 'stone');
});

test('a stake takes a hero\'s hit to pull, and sunrise ends it', () => {
  const state = stage('stakes-in-the-hill', [['quill', 1, 2], ['navvy', 6, 8]]);
  const { state: pulled } = act(state, { type: 'use', unit: 'quill' });
  assert.equal(pulled.goal.stakes.filter((s) => s.out).length, 1);
  assert.throws(() => act(pulled, { type: 'use', unit: 'quill' }));
  let late = pulled;
  for (let i = 0; i < 6 && !late.over; i++) late = pass(late);
  assert.equal(late.over, 'lost');
  assert.equal(late.why, 'sunrise');
});

test('the wagon rolls only with a hero beside it, and stops for a man in the road', () => {
  const alone = end(stage('timber-road', [['boxer', 0, 8], ['navvy', 6, 0]]));
  assert.equal(alone.state.goal.at, 6);
  const beside = end(stage('timber-road', [['boxer', 2, 7], ['navvy', 6, 0]]));
  assert.equal(beside.state.goal.at, 5);
  const blocked = end(stage('timber-road', [['boxer', 2, 7], ['chainman', 3, 5]]));
  assert.equal(blocked.state.goal.at, 6);
  assert.equal(saw(blocked.events, 'halt').length, 1);
});

test('a man at the wagon throws a beam off', () => {
  const { state } = end(stage('timber-road', [['boxer', 0, 8], ['navvy', 4, 6]]));
  const action = nextHumanAction(state, seeded(1));
  assert.equal(action.type, 'meddle');
  assert.equal(act(state, action).state.goal.beams, 5);
});

test('Boxer hauls where he stands, and one hero beside him helps each round', () => {
  const state = stage('the-cap', [['boxer', 3, 7], ['quill', 3, 6], ['tallow', 2, 7], ['navvy', 0, 0]], { plan: 'share' });
  assert.throws(() => act(state, { type: 'move', unit: 'boxer', to: cellAt(3, 8) }));
  let next = act(state, { type: 'use', unit: 'boxer' }).state;
  next = act(next, { type: 'use', unit: 'quill' }).state;
  assert.equal(next.goal.hauls, 2);
  assert.throws(() => act(next, { type: 'use', unit: 'tallow' }), 'only one helper');
  next.goal.hauls = 9;
  assert.equal(act(pass(next), { type: 'use', unit: 'boxer' }).state.over, 'won');
});

test('the farm\'s plan sets the Light: shared starts at 4, stored at 2 with 4 more once', () => {
  assert.equal(stage('the-cap', undefined, { plan: 'share' }).light, 4);
  const stored = stage('the-cap', undefined, { plan: 'store' });
  assert.equal(stored.light, 2);
  const open = act(stored, { type: 'store' }).state;
  assert.equal(open.light, 6);
  assert.throws(() => act(open, { type: 'store' }));
  assert.throws(() => act(stage('the-cap', undefined, { plan: 'share' }), { type: 'store' }));
});

test('before the vote, the squad starts dark and can hold only 4', () => {
  for (const id of ['stakes-in-the-hill', 'chalk-quarry', 'timber-road']) {
    const state = createBattle(id);
    assert.deepEqual([state.light, state.lightMost, state.store], [0, 4, null], id);
  }
});

test('a graft from one mission is worn in the next', () => {
  const plain = createBattle('chalk-quarry'), better = createBattle('chalk-quarry', undefined, { grafts: ['stakes-in-the-hill'] });
  assert.equal(sheet(find(plain, 'tallow')).reach, 2);
  assert.equal(sheet(find(better, 'tallow')).reach, 3);
});

test('starting The Windmill again clears its wins and its plan, and nothing of campaign 1', () => {
  const [first, second] = CAMPAIGNS;
  const won = { [first.missions[0].id]: { rounds: 2 }, 'timber-road': { rounds: 5 } };
  const again = startOver({ ...fresh(), won, farm: { ...fresh().farm, plan: 'store', beams: 5 } }, second);
  assert.deepEqual(Object.keys(again.won), [first.missions[0].id]);
  assert.equal(again.farm.plan, null);
});

// Campaign 2, missions 5 to 8.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cellAt, distance } from '../src/battle/hex.js';
import { canRing } from '../src/battle/machine.js';
import { act, active, createBattle, find, hooks, jobsFor } from '../src/battle/rules.js';
import { JOBS, LAMPLIGHT } from '../src/missions/company-camp.js';
import { millOf } from '../src/missions/ring-it-yourself.js';

const stage = (id, ...units) => createBattle(id, units);
const share = { plan: 'share' }, store = { plan: 'store' };
/** The rest of the round, with every human standing still. */
function pass(state) {
  let next = state.turn === 'fold' ? act(state, { type: 'end' }).state : state;
  while (next.turn === 'humans' && !next.over) {
    const man = active(next, 'humans').find((u) => !u.acted);
    next = act(next, man ? { type: 'wait', unit: man.id } : { type: 'end' }).state;
  }
  return next;
}

test('Black Smoke: the machine wakes in round 2, and the farm\'s plan sets its fire and its Strain', () => {
  const wake = (farm) => pass(createBattle('black-smoke', undefined, farm));
  const shared = pass(wake(share)), stored = pass(wake(store));
  assert.ok(shared.machine && stored.machine);
  assert.ok(stored.machine.fire > shared.machine.fire, 'a full store burns longer');
  assert.ok(shared.bell.ease && !stored.bell.ease, 'a warm farm eases the Strain');
});

test('Black Smoke: a tractor on the bottom row loses the hill', () => {
  const state = pass(stage('black-smoke', ['boxer', 0, 5], ['tractor', 3, 12]));
  assert.deepEqual([state.over, state.why], ['lost', 'mill']);
});

test('Company Camp: jobs are done from beside them, and four and a way home win', () => {
  let state = stage('company-camp', ['pockets', 0, 1], ['navvy', 6, 8]);
  assert.deepEqual(jobsFor(state, find(state, 'pockets')).map((j) => j.id), ['powder']);
  state = act(state, { type: 'use', unit: 'pockets', job: 'powder' }).state;
  assert.deepEqual(state.goal.done, ['powder']);
  assert.equal(state.over, null);
  const last = stage('company-camp', ['pockets', 3, 7], ['navvy', 6, 0]);
  last.goal.done = Object.keys(JOBS);
  assert.equal(act(last, { type: 'move', unit: 'pockets', to: cellAt(3, 8) }).state.over, 'won');
});

test('Company Camp: crossing the lamplight is safe, stopping in it is not', () => {
  const dark = stage('company-camp', ['pockets', 3, 7], ['navvy', 6, 0]);
  assert.equal(hooks(dark).careful(dark), null);
  assert.equal(pass(dark).goal.alarm, null);
  const at = LAMPLIGHT[0], lit = stage('company-camp', ['pockets', at % 7, Math.floor(at / 7)], ['navvy', 6, 0]);
  assert.ok(hooks(lit).careful(lit), 'the player is warned first');
  assert.equal(pass(lit).goal.alarm, 1);
});

test('Company Camp: a man who runs from one hit says nothing, and one who stays shouts', () => {
  const hit = (hp) => { const state = stage('company-camp', ['pockets', 3, 7], ['navvy', 3, 6]); active(state, 'humans')[0].hp = hp; return act(state, { type: 'attack', unit: 'pockets', target: 'navvy1' }).state; };
  assert.equal(hit(1).goal.alarm, null);
  assert.equal(hit(7).goal.alarm, 1);
});

test('Ring It Yourself: the rope works from round 3, and Boxer is stronger for each round he slept', () => {
  let state = stage('ring-it-yourself', ['quill', 3, 7], ['navvy', 0, 0]);
  assert.equal(canRing(state), false);
  assert.throws(() => act(state, { type: 'ring' }));
  const at = (round) => { const s = structuredClone(state); s.round = round; assert.ok(canRing(s)); return act(s, { type: 'ring' }).state; };
  const early = at(3), late = at(6);
  assert.ok(early.machine && late.machine);
  assert.ok(find(late, 'boxer').hp > find(early, 'boxer').hp);
  assert.equal(late.goal.woke, 6);
});

test('Ring It Yourself: before the bell the mill can\'t fall, and the blow that would do it wakes Boxer', () => {
  const state = stage('ring-it-yourself', ['quill', 0, 8], ['navvy', 3, 5]);
  millOf(state).hp = 1;
  state.turn = 'humans';
  const next = act(state, { type: 'smash', unit: 'navvy1', prop: millOf(state).id }).state;
  assert.ok(next.machine);
  assert.equal(next.over, null);
  assert.ok(millOf(next).hp >= 2);
});

test('Ring It Yourself: the sluice works once, empties the Strain and heals everyone', () => {
  let state = stage('ring-it-yourself', ['quill', 3, 7], ['tallow', 2, 7], ['navvy', 0, 0]);
  state.round = 4;
  state = act(state, { type: 'ring' }).state;
  state.machine.strain = 7;
  const quill = find(state, 'quill');
  Object.assign(quill, { cell: cellAt(3, 7), hp: 3, acted: false });
  assert.equal(distance(quill.cell, millOf(state).cell), 1);
  const job = jobsFor(state, quill)[0];
  assert.equal(job.id, 'sluice');
  const next = act(state, { type: 'use', unit: 'quill', job: 'sluice' }).state;
  assert.equal(next.machine.strain, 0);
  assert.equal(find(next, 'quill').hp, 7);
  assert.equal(hooks(next).job(next, { ...find(next, 'quill'), acted: false }), null);
});

test('The Bill: a tractor that stops costs Slate 4, Panic costs her nothing, and she ends it by leaving', () => {
  const state = stage('the-bill', ['quill', 3, 5], ['slate', 3, 0], ['tractor', 3, 4], ['navvy', 2, 1]);
  find(state, 'tractor1').hp = 1;
  const next = act(state, { type: 'attack', unit: 'quill', target: 'tractor1' }).state;
  assert.equal(find(next, 'slate1').hp, 16);
  assert.equal(next.goal.stopped, 1);
  const nearly = stage('the-bill', ['quill', 3, 2], ['slate', 3, 0], ['navvy', 0, 0]);
  find(nearly, 'slate1').hp = 1;
  assert.equal(act(nearly, { type: 'attack', unit: 'quill', target: 'slate1' }).state.over, 'won');
});

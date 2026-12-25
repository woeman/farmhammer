import test from 'node:test';
import assert from 'node:assert/strict';
import { nextHumanAction } from '../src/battle/ai.js';
import { ROWS, around, cellAt, colRow, distance } from '../src/battle/hex.js';
import { besideMachine, canPull, driveLine, driver, footprint, threshCells } from '../src/battle/machine.js';
import { MISSIONS } from '../src/battle/missions.js';
import { act, active, approachMachine, createBattle, damage, find, terrainAt, useBoard } from '../src/battle/rules.js';
import { playBattle } from '../tools/autoplay.js';

const men = (state) => active(state, 'humans');
const types = (events) => events.map((e) => e.type);
const pull = (state, lever, direction = null) => act(state, { type: 'lever', lever, direction });
const endRound = (state) => { let s = act(state, { type: 'end' }).state; while (s.turn === 'humans' && !s.over) s = act(s, nextHumanAction(s)).state; return s; };

/** The battle just after the bell, with only these men on the board: [kind, col, row]. */
function awake(list = [['hand', 0, 0]], waves = []) {
  const heroes = [['boxer', 3, 9], ['tallow', 0, 9], ['nettle', 6, 9], ['quill', 0, 10]];
  const state = createBattle('the-bell', [...heroes, ...list]);
  Object.assign(state, { round: 3, turn: 'humans', waves });
  for (const u of men(state)) u.acted = true;
  return act(state, { type: 'end' }).state;
}

test('every mission stands its units and waves on ground they can use', () => {
  for (const { id, terrain, start, waves = [], reserves = [] } of Object.values(MISSIONS)) {
    assert.equal(terrain.length % 7, 0, id);
    for (const [who, col, row] of [...start, ...[...waves, ...reserves].flatMap((w) => w.units)]) assert.ok(['open', 'rough', 'step'].includes(terrain[row * 7 + col]), `${id} ${who} ${col},${row}`);
  }
});

test('the bell tolls after round 3: Boxer goes in, the board grows and the machine fills seven hexes', () => {
  const before = createBattle('the-bell');
  assert.equal(before.terrain.filter((t) => t === 'dark').length, 14);
  Object.assign(before, { round: 3, turn: 'humans' });
  find(before, 'boxer').hp = 3;
  find(before, 'tallow').hp = 2;
  const { state, events } = act(before, { type: 'end' });
  assert.deepEqual(types(events).filter((t) => ['bell', 'harness', 'grow', 'arrive'].includes(t)), ['bell', 'harness', 'grow', 'arrive']);
  assert.equal(ROWS, 13);
  assert.equal(driver(state).hp, 14);
  assert.equal(find(state, 'boxer').out, true);
  assert.equal(find(state, 'tallow').hp, 6);
  assert.ok(!state.terrain.includes('dark'));
  assert.equal(footprint(state.machine.cell).filter((c) => terrainAt(state, c) === 'machine').length, 7);
  for (const u of active(state)) assert.notEqual(terrainAt(state, u.cell), 'machine', u.id);
  assert.equal(state.turn, 'fold');
});

test('the bell saves a squad that would have lost, and gets them back up', () => {
  const state = createBattle('the-bell', [['tallow', 3, 9], ['boxer', 3, 10], ['hand', 3, 8]]);
  Object.assign(state, { turn: 'humans' });
  Object.assign(find(state, 'boxer'), { out: true, hp: 0 });
  find(state, 'tallow').hp = 1;
  const after = act(state, { type: 'attack', unit: 'hand1', target: 'tallow' }).state;
  assert.equal(after.over, null);
  assert.ok(after.machine);
  assert.equal(find(after, 'tallow').hp, 4);
  assert.equal(after.lantern.carrier, 'tallow');
  assert.equal(after.round, 2);
});

test('an early bell brings the later waves forward with it', () => {
  const state = createBattle('the-bell');
  Object.assign(state, { round: 2, turn: 'humans' });
  Object.assign(find(state, 'nettle'), { out: true, hp: 0 });
  const after = act(state, { type: 'end' }).state;
  assert.ok(after.machine);
  assert.deepEqual(after.waves.map((w) => w.round), [2, 3, 4]);
});

test('a wave arrives as the humans\' turn begins, and waits a round to act', () => {
  const state = createBattle('the-bell');
  state.round = 3;
  const { state: after, events } = act(state, { type: 'end' });
  const { units } = events.find((e) => e.type === 'wave');
  assert.equal(units.length, 7);
  assert.equal(new Set(after.units.map((u) => u.id)).size, after.units.length);
  assert.equal(new Set(active(after).map((u) => u.cell)).size, active(after).length);
  for (const id of units) assert.equal(find(after, id).acted, true);
});

test('Drive throws men aside for 6 Nerve, breaks walls and leaves a trench', () => {
  const state = awake([['gateman', 2, 8], ['hand', 0, 0]]);
  const direction = 4, line = driveLine(state, direction);
  assert.equal(line.length, 5);
  state.terrain[line[3]] = 'wall';
  const { state: after } = pull(state, 'drive', direction);
  assert.equal(after.machine.cell, line[4]);
  assert.equal(find(after, 'gateman1').hp, 3);
  assert.equal(after.machine.strain, 2);
  for (const c of line.slice(0, 3)) assert.equal(terrainAt(after, c), 'trench');
  assert.ok(!after.terrain.some((kind, c) => kind === 'wall' && line.includes(c)));
  for (const u of active(after)) assert.notEqual(terrainAt(after, u.cell), 'machine');
});

test('heroes in the way are moved, never hurt', () => {
  const state = awake();
  find(state, 'nettle').cell = driveLine(state, 5)[2];
  const { state: after } = pull(state, 'drive', 5);
  assert.equal(find(after, 'nettle').hp, find(state, 'nettle').hp);
  assert.notEqual(terrainAt(after, find(after, 'nettle').cell), 'machine');
});

test('a trench shelters heroes from shots, and gives men nothing', () => {
  const state = awake([['fowler', 3, 3]]);
  const cell = cellAt(3, 6), tallow = find(state, 'tallow'), quill = find(state, 'quill'), gun = find(state, 'fowler1');
  tallow.cell = cell;
  state.terrain[cell] = 'open';
  const open = damage(state, gun, tallow).total;
  state.terrain[cell] = 'trench';
  assert.equal(damage(state, gun, tallow).total, open - 2);
  gun.cell = cell;
  quill.cell = cellAt(3, 3);
  assert.ok(!damage(state, quill, gun).parts.some(([label]) => label === 'Trench'));
});

test('Thresh takes 5 Nerve in front only, and Toll takes 2 from everyone', () => {
  const state = awake([['gateman', 3, 8], ['gateman', 0, 0]]);
  const direction = [4, 5].find((d) => threshCells(state, d).includes(cellAt(3, 8)));
  const threshed = pull(state, 'thresh', direction).state;
  assert.deepEqual(['gateman1', 'gateman2'].map((id) => find(threshed, id).hp), [4, 9]);
  find(state, 'quill').hp = 3;
  const tolled = pull(state, 'toll').state;
  assert.deepEqual(['gateman1', 'gateman2'].map((id) => find(tolled, id).hp), [7, 7]);
  assert.equal(find(tolled, 'quill').hp, 5);
});

test('only two different levers can be pulled in a round', () => {
  let state = pull(awake(), 'toll').state;
  assert.equal(canPull(state, 'toll'), false);
  assert.throws(() => pull(state, 'toll'));
  state = pull(state, 'stand').state;
  assert.equal(state.machine.strain, 0);
  assert.equal(canPull(state, 'thresh'), false);
});

test('Strain above 5 costs Boxer 2 Grit, and above 8 chokes the next round', () => {
  const state = awake();
  state.machine.strain = 6;
  const tired = endRound(state);
  assert.equal(driver(tired).hp, 12);
  assert.equal(tired.machine.strained, true);
  state.machine.strain = 9;
  const choked = endRound(state);
  assert.equal(choked.machine.choked, true);
  assert.equal(choked.machine.strain, 4);
  assert.equal(canPull(choked, 'stand'), false);
  assert.equal(endRound(choked).machine.choked, false);
});

test('men beside the machine chain it, chains shorten Drive, and a hero can cut them', () => {
  let state = awake([['hand', 3, 9], ['hand', 0, 0]]);
  assert.ok(besideMachine(state, find(state, 'hand1').cell));
  state = endRound(state);
  assert.deepEqual(state.machine.chains, ['hand1']);
  assert.equal(driveLine(state, 5).length, 4);
  const nettle = find(state, 'nettle');
  nettle.cell = cellAt(6, 9);
  const beside = approachMachine(state, nettle);
  assert.notEqual(beside, null);
  if (beside !== nettle.cell) state = act(state, { type: 'move', unit: 'nettle', to: beside }).state;
  const cut = act(state, { type: 'cut', unit: 'nettle', chain: 'hand1' }).state;
  assert.deepEqual(cut.machine.chains, []);
  assert.equal(find(cut, 'nettle').acted, true);
});

test('a chain falls off when its man runs', () => {
  const state = awake([['hand', 3, 9], ['hand', 0, 0]]);
  state.machine.chains = ['hand1'];
  find(state, 'hand1').hp = 1;
  assert.deepEqual(pull(state, 'toll').state.machine.chains, []);
});

test('a hit on the machine costs Boxer 2, or 1 while it stands, and at 0 the battle is lost', () => {
  const state = awake([['hand', 3, 9]]);
  state.machine.chains = ['hand1'];
  state.turn = 'humans';
  const hit = (s) => act(s, { type: 'batter', unit: 'hand1' }).state;
  assert.equal(driver(hit(state)).hp, 12);
  state.machine.standing = true;
  assert.equal(driver(hit(state)).hp, 13);
  driver(state).hp = 1;
  const lost = hit(state);
  assert.deepEqual([lost.over, lost.why], ['lost', 'boxer']);
});

test('when the fire goes out, 3 men or fewer is a win and 4 is not', () => {
  const crowd = (n) => { const s = awake(Array.from({ length: n }, (_, i) => ['gateman', i, 0])); s.machine.fire = 1; return endRound(s); };
  assert.deepEqual([crowd(3).over, crowd(3).why], ['won', 'fire']);
  assert.deepEqual([crowd(4).over, crowd(4).why], ['lost', 'fire']);
});

test('clearing the board is not a win while more men are on their way', () => {
  const list = [['hand', 0, 0]], waves = [{ round: 5, units: [['hand', 3, 0]] }];
  const early = awake(list, waves), late = awake(list);
  find(early, 'hand1').hp = find(late, 'hand1').hp = 2;
  assert.equal(pull(early, 'toll').state.over, null);
  assert.equal(pull(late, 'toll').state.over, 'won');
});

test('a saved battle carries on the same, on its own board', () => {
  const state = pull(awake([['hand', 3, 8], ['gateman', 0, 1]]), 'drive', 4).state;
  const loaded = JSON.parse(JSON.stringify(state));
  createBattle('tool-yard');
  assert.equal(ROWS, 9);
  useBoard(loaded);
  assert.equal(ROWS, 13);
  assert.deepEqual(endRound(loaded), endRound(state));
  assert.equal(around(cellAt(3, 11)).length, 6);
  assert.deepEqual(colRow(cellAt(3, 11)), [3, 11]);
  assert.equal(distance(cellAt(3, 11), cellAt(3, 9)), 2);
});

test('10 whole battles end, and some are won', () => {
  const played = Array.from({ length: 10 }, (_, i) => playBattle(i + 1, { mission: 'the-bell', care: 0.3, slip: 6 }));
  assert.ok(played.every((p) => p.result !== 'stuck'));
  assert.ok(played.some((p) => p.result === 'won'));
});

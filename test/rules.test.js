import test from 'node:test';
import assert from 'node:assert/strict';
import { cellAt, distance } from '../src/battle/hex.js';
import { TERRAIN } from '../src/battle/toolyard.js';
import { act, active, approach, canAttack, canDream, charge, createBattle, damage, danger, find, movesFor, sight, signatureCells, terrainAt } from '../src/battle/rules.js';
import { nextHumanAction } from '../src/battle/ai.js';
import { playBattle } from '../tools/autoplay.js';

const events = (result, type) => result.events.filter((e) => e.type === type);
/** A battle with only these units: [kind, col, row, hp?]. */
function set(...list) {
  const state = createBattle('tool-yard', list.map(([kind, col, row]) => [kind, col, row]));
  list.forEach(([, , , hp], i) => { if (hp) state.units[i].hp = hp; });
  if (!find(state, 'tallow')) state.lantern = { carrier: state.units[0].id, cell: null };
  return state;
}

test('everyone starts on their own open hex', () => {
  const { units } = createBattle();
  assert.equal(new Set(units.map((u) => u.cell)).size, units.length);
  for (const u of units) assert.ok(['open', 'rough', 'step'].includes(TERRAIN[u.cell]), u.id);
});

test('the example in the game bible: Boxer alone leaves a Hired Hand standing, with Nettle beside him the Hand runs', () => {
  const alone = set(['boxer', 3, 7], ['hand', 4, 7], ['hand', 0, 0]);
  assert.equal(events(act(alone, { type: 'attack', unit: 'boxer', target: 'hand1' }), 'run').length, 0);
  const pair = set(['boxer', 3, 7], ['nettle', 5, 7], ['hand', 4, 7], ['hand', 0, 0]);
  const result = act(pair, { type: 'attack', unit: 'boxer', target: 'hand1' });
  assert.equal(events(result, 'strike')[0].amount, 6);
  assert.equal(events(result, 'run').length, 1);
});

test('an action never changes the state it was given', () => {
  const state = createBattle(), before = structuredClone(state);
  act(state, { type: 'move', unit: 'boxer', to: cellAt(3, 7) });
  assert.deepEqual(state, before);
});

test('one runner can set off a chain, and each one gives Light', () => {
  const state = set(['boxer', 3, 7], ['hand', 4, 7, 5], ['hand', 5, 7, 1], ['hand', 6, 8, 1], ['hand', 0, 0]);
  const result = act(state, { type: 'attack', unit: 'boxer', target: 'hand1' });
  assert.equal(events(result, 'run').length, 3);
  assert.equal(result.state.light, 5);
});

test('a Foreman steadies himself and whoever is next to him', () => {
  const state = set(['boxer', 3, 7], ['hand', 4, 7, 5], ['foreman', 5, 7], ['hand', 5, 8, 1]);
  const after = act(state, { type: 'attack', unit: 'boxer', target: 'hand1' }).state;
  assert.equal(find(after, 'foreman1').hp, 8);
  assert.equal(find(after, 'hand2').out, false);
});

test('rough ground slows everyone but Nettle, and enemies block the way', () => {
  const rough = cellAt(1, 4);
  assert.equal(terrainAt(createBattle(), rough), 'rough');
  const boxer = set(['boxer', 0, 4], ['hand', 6, 0]);
  assert.equal(movesFor(boxer, boxer.units[0]).get(rough).cost, 2);
  const nettle = set(['nettle', 0, 4], ['hand', 6, 0]);
  assert.equal(movesFor(nettle, nettle.units[0]).get(rough).cost, 1);
  for (const cell of movesFor(boxer, boxer.units[0]).keys()) assert.ok(!['wall', 'bale', 'cart', 'trough'].includes(terrainAt(boxer, cell)));
});

test('a wall stops shots, and a bale only softens them from beyond', () => {
  const state = createBattle();
  assert.equal(sight(state, cellAt(2, 4), cellAt(4, 4)).clear, false);
  const behind = sight(state, cellAt(4, 5), cellAt(4, 2));
  const beside = set(['quill', 5, 4], ['hand', 5, 2]);
  const { parts } = damage(beside, beside.units[0], beside.units[1]);
  assert.ok(behind.clear);
  assert.ok(parts.some(([label, value]) => label === 'Cover' && value === -2));
  assert.equal(sight(state, cellAt(4, 2), cellAt(5, 2)).cover, false);
});

test('high ground adds 1 only downhill, and damage is never below 1', () => {
  const state = set(['quill', 5, 0], ['hand', 5, 1], ['hand', 3, 1]);
  const labels = (target) => damage(state, state.units[0], find(state, target)).parts.map(([l]) => l);
  assert.ok(!labels('hand1').includes('High ground'));
  assert.ok(labels('hand2').includes('High ground'));
  const tough = set(['boxer', 3, 7], ['tallow', 2, 6], ['hand', 4, 7]);
  tough.units[0].braced = true;
  assert.equal(damage(tough, find(tough, 'hand1'), tough.units[0]).total, 1);
});

test('Headlong runs, hits and pushes, and hits harder with nowhere to go', () => {
  const open = set(['nettle', 0, 7], ['hand', 0, 0], ['gateman', 1, 7]);
  assert.equal(charge(open, open.units[0], open.units[2]).blocked, true); // A bale stands behind him.
  const clear = set(['nettle', 2, 8], ['gateman', 4, 8], ['hand', 0, 0]);
  const result = act(clear, { type: 'signature', unit: 'nettle', cell: cellAt(4, 8) });
  assert.equal(find(result.state, 'nettle').cell, cellAt(3, 8));
  assert.equal(find(result.state, 'gateman1').cell, cellAt(6, 8));
  assert.equal(events(result, 'strike')[0].amount, 3);
  const edge = act(set(['nettle', 3, 8], ['gateman', 6, 8], ['hand', 0, 0]), { type: 'signature', unit: 'nettle', cell: cellAt(6, 8) });
  assert.equal(events(edge, 'strike')[0].amount, 5);
});

test('the lantern: dropped with its keeper, no Light until someone picks it up', () => {
  let state = set(['tallow', 3, 7, 1], ['quill', 5, 8], ['hand', 4, 7]);
  state.turn = 'humans';
  state = act(state, { type: 'attack', unit: 'hand1', target: 'tallow' }).state;
  assert.deepEqual(state.lantern, { carrier: null, cell: cellAt(3, 7) });
  state = act(state, { type: 'end' }).state;
  assert.equal(state.light, 2);
  state = act(state, { type: 'move', unit: 'quill', to: cellAt(4, 8) }).state;
  state = act(act(state, { type: 'end' }).state, { type: 'end' }).state;
  state = act(state, { type: 'move', unit: 'quill', to: cellAt(3, 7) }).state;
  assert.equal(state.lantern.carrier, 'quill');
  state = act(act(state, { type: 'end' }).state, { type: 'end' }).state;
  assert.equal(state.light, 3);
});

test('Tallow brings 2 Light a round, and the pool stops at 6', () => {
  let state = createBattle();
  for (const light of [4, 6, 6]) {
    state = act(act(state, { type: 'end' }).state, { type: 'end' }).state;
    assert.equal(state.light, light);
  }
});

test('Major\'s Dream works once', () => {
  const state = createBattle();
  assert.equal(canDream(state), false);
  state.light = 6;
  state.units[0].hp = 5;
  const after = act(state, { type: 'dream' }).state;
  assert.equal(find(after, 'boxer').hp, 8);
  assert.equal(find(after, 'gateman1').hp, 8);
  after.light = 6;
  assert.equal(canDream(after), false);
});

test('signatures: Warm Light heals up to full, Lean on Me lasts until the next round, only two barricades stand', () => {
  const hurt = set(['tallow', 3, 7], ['boxer', 3, 6, 12], ['hand', 0, 0]);
  assert.equal(find(act(hurt, { type: 'signature', unit: 'tallow', cell: cellAt(3, 6) }).state, 'boxer').hp, 14);
  let state = act(createBattle(), { type: 'signature', unit: 'boxer', cell: cellAt(3, 6) }).state;
  assert.ok(find(state, 'boxer').braced);
  state = act(act(state, { type: 'end' }).state, { type: 'end' }).state;
  assert.ok(!find(state, 'boxer').braced);
  state.barricades = [cellAt(0, 4), cellAt(6, 4)];
  state.light = 6;
  const [cell] = signatureCells(state, find(state, 'quill'));
  assert.deepEqual(act(state, { type: 'signature', unit: 'quill', cell }).state.barricades, [cellAt(6, 4), cell]);
});

test('orders that break the rules are refused', () => {
  const state = createBattle();
  assert.throws(() => act(state, { type: 'move', unit: 'boxer', to: 0 }));
  assert.throws(() => act(state, { type: 'attack', unit: 'boxer', target: 'foreman1' }));
  assert.throws(() => act(state, { type: 'move', unit: 'hand1', to: cellAt(1, 0) }));
  const acted = act(state, { type: 'wait', unit: 'boxer' }).state;
  assert.throws(() => act(acted, { type: 'move', unit: 'boxer', to: cellAt(3, 7) }));
});

test('the suggested hex for a walk-up attack really is in reach', () => {
  const state = createBattle();
  for (const hero of active(state, 'fold')) for (const foe of active(state, 'humans')) {
    const cell = approach(state, hero, foe);
    if (cell === null) continue;
    const there = act(state, { type: 'move', unit: hero.id, to: cell }).state;
    assert.ok(canAttack(there, find(there, hero.id), find(there, foe.id)));
  }
});

test('the humans always finish their turn and close in', () => {
  let state = act(createBattle(), { type: 'end' }).state;
  const gap = (s) => Math.min(...active(s, 'humans').map((h) => distance(h.cell, find(s, 'boxer').cell)));
  const before = gap(state);
  let steps = 0;
  while (state.turn === 'humans') { state = act(state, nextHumanAction(state)).state; assert.ok(++steps < 30); }
  assert.ok(gap(state) < before);
});

test('30 whole battles end, and neither side always loses', () => {
  const played = Array.from({ length: 30 }, (_, i) => playBattle(i + 1, { care: 0.3, slip: 8 }));
  assert.ok(played.every((p) => p.result !== 'stuck'));
  const won = played.filter((p) => p.result === 'won').length;
  assert.ok(won >= 15 && won < 30, `won ${won} of 30`);
});

test('danger counts the humans who could hit a hero, and says when it is enough to bring them down', () => {
  const state = createBattle('tool-yard', [['nettle', 3, 7], ['hand', 2, 5], ['hand', 3, 5], ['hand', 4, 5], ['gateman', 3, 0]]);
  const hero = find(state, 'nettle'), far = cellAt(3, 8);
  const here = danger(state, hero, [hero.cell]).get(hero.cell);
  assert.deepEqual(here, { count: 3, down: true });
  assert.equal(danger(state, { ...hero, braced: true }, [hero.cell]).get(hero.cell).down, false);
  const alone = createBattle('tool-yard', [['nettle', 3, 8], ['gateman', 3, 0]]);
  assert.deepEqual(danger(alone, find(alone, 'nettle'), [far]).get(far), { count: 0, down: false });
});

test('Marrow lobs over walls, but not at someone next to her', () => {
  const state = set(['marrow', 3, 6], ['quill', 2, 6], ['hand', 3, 2], ['hand', 4, 6]); // The well is between her and the first.
  assert.equal(terrainAt(state, cellAt(3, 4)), 'wall');
  assert.equal(canAttack(state, find(state, 'marrow'), find(state, 'hand1')), true);
  assert.equal(canAttack(state, find(state, 'marrow'), find(state, 'hand2')), false);
});

test('Curdle hits a hex and its neighbours, and slows them for one turn', () => {
  const state = set(['marrow', 3, 8], ['hand', 2, 5], ['gateman', 3, 5], ['hand', 0, 0]);
  state.light = 3;
  const before = movesFor({ ...state, turn: 'humans' }, find(state, 'hand1')).size;
  const { state: after } = act(state, { type: 'signature', unit: 'marrow', cell: cellAt(2, 5) });
  assert.deepEqual(after.units.map((u) => u.hp), [12, 2, 7, 6]);
  assert.equal(after.light, 0);
  let next = act(after, { type: 'end' }).state;
  assert.ok(movesFor(next, find(next, 'hand1')).size < before);
  while (next.turn === 'humans') { const man = active(next, 'humans').find((u) => !u.acted); next = act(next, man ? { type: 'wait', unit: man.id } : { type: 'end' }).state; }
  assert.equal(find(next, 'hand1').slow, undefined);
});

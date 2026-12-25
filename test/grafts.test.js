// The grafts: what each does in a battle, how two on one hero add up, and how a player comes by them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAFTS, fitsFrom } from '../src/battle/grafts.js';
import { cellAt } from '../src/battle/hex.js';
import { ROSTER } from '../src/battle/roster.js';
import { act, createBattle, damage, find, sheet, signatureCells } from '../src/battle/rules.js';
import { CAMPAIGN, CAMPAIGNS } from '../src/campaign/missions.js';
import { farmFor, fresh, graftsFound, graftsUntold, recordWin, restore, startOver, tellGrafts } from '../src/campaign/progress.js';

const stage = (grafts, ...units) => createBattle('tool-yard', units, { grafts });
/** The same battle twice: without the graft, and with it. */
const both = (graft, ...units) => [stage([], ...units), stage([graft], ...units)];

test('every mission of campaign 1 but the first brings a graft, one to a slot', () => {
  assert.deepEqual(CAMPAIGN.missions.map((m) => m.id).filter((id) => !GRAFTS[id]), ['long-barn']);
  const ids = new Set(CAMPAIGNS.flatMap((c) => c.missions.map((m) => m.id))), slots = Object.values(GRAFTS).map((g) => `${g.hero} ${g.slot}`);
  for (const id of Object.keys(GRAFTS)) assert.ok(ids.has(id), id);
  assert.equal(new Set(slots).size, slots.length);
});

test('Lambing Lamp: Warm Light gives back 5', () => {
  const healed = both('falling-iron', ['tallow', 3, 7], ['boxer', 3, 6], ['hand', 0, 0]).map((state) => {
    find(state, 'boxer').hp = 2;
    return find(act(state, { type: 'signature', unit: 'tallow', cell: cellAt(3, 6) }).state, 'boxer').hp;
  });
  assert.deepEqual(healed, [6, 7]);
});

test('Drover\'s Knee and Weathercock Eye change Stride and Reach', () => {
  assert.equal(sheet(find(stage(['tool-yard'], ['nettle', 3, 7]), 'nettle')).stride, 5);
  assert.equal(sheet(find(stage(['gatehouse'], ['quill', 3, 7]), 'quill')).reach, 5);
});

test('Hinge Wrist takes 1 off a Guard, and does nothing where there is none', () => {
  const hit = (state) => damage(state, find(state, 'boxer'), state.units[1]).total;
  assert.deepEqual(both('market-wagon', ['boxer', 3, 7], ['gateman', 3, 6]).map(hit), [3, 4]);
  assert.deepEqual(both('market-wagon', ['boxer', 3, 7], ['hand', 3, 6]).map(hit), [5, 5]);
});

test('Cellar Ear softens shots, but not blows from the next hex', () => {
  const hit = (state) => damage(state, state.units[1], find(state, 'pockets')).total;
  const [far, heard] = both('threshing-floor', ['pockets', 3, 8], ['foreman', 3, 6]).map(hit);
  assert.equal(far - heard, 1);
  const [near, same] = both('threshing-floor', ['pockets', 3, 8], ['hand', 3, 7]).map(hit);
  assert.equal(near, same);
});

test('Bell Throat: First Light reaches a man 4 hexes off', () => {
  const reaches = both('the-bell', ['clarion', 3, 8], ['hand', 3, 4]).map((state) => { state.light = 6; return signatureCells(state, find(state, 'clarion')).length; });
  assert.deepEqual(reaches, [0, 1]);
  const state = stage(['the-bell'], ['clarion', 3, 8], ['hand', 3, 4]);
  state.light = 6;
  assert.equal(act(state, { type: 'signature', unit: 'clarion', cell: cellAt(3, 8) }).state.units[1].hp, ROSTER.hand.hp - 2);
});

test('Banked Furnace: Lean on Me costs 1', () => {
  const state = stage(['the-deed'], ['boxer', 3, 7], ['hand', 0, 0]);
  state.light = 1;
  assert.equal(act(state, { type: 'signature', unit: 'boxer', cell: cellAt(3, 7) }).state.light, 0);
});

test('two grafts on one signature add up, whichever came first, and leave the roster alone', () => {
  const pair = ['falling-iron', 'ring-it-yourself'];
  for (const won of [pair, [...pair].reverse()]) {
    const { tallow } = fitsFrom(won);
    assert.deepEqual([tallow.warms, tallow.warmth], [5, 3]);
    assert.equal(tallow.signature.text, 'Tallow or an ally within 3 hexes recovers 5 Grit.');
    assert.equal(tallow.signature.cost, 2);
  }
  assert.match(ROSTER.tallow.signature.text, /within 2 hexes recovers 4 Grit/);
  assert.deepEqual([fitsFrom(['the-deed'], { boxer: { hp: 12 } }).boxer.hp, ROSTER.boxer.signature.cost], [12, 2]);
});

test('every graft that changes a signature changes its words or its cost', () => {
  for (const [id, { hero, fit, swap }] of Object.entries(GRAFTS)) {
    if (!swap && !fit.signature) continue;
    assert.notDeepEqual(fitsFrom([id])[hero].signature, ROSTER[hero].signature, id);
  }
});

test('a graft won in campaign 1 is worn in its next battle and in campaign 2', () => {
  const progress = recordWin(fresh(), 'market-wagon', { rounds: 5, standing: 3, goal: { at: 2 } });
  for (const id of ['gatehouse', 'chalk-quarry']) assert.deepEqual(farmFor(progress, id).grafts, ['market-wagon'], id);
});

test('a win from before there were grafts brings its graft, and the player is told once', () => {
  let progress = restore({ version: 1, won: { 'long-barn': { rounds: 3, standing: 1 }, 'falling-iron': { rounds: 5, standing: 2 }, 'tool-yard': { rounds: 5, standing: 4 } } });
  assert.deepEqual(graftsFound(progress), ['falling-iron', 'tool-yard']);
  assert.deepEqual(graftsUntold(progress), ['falling-iron', 'tool-yard']);
  progress = restore(JSON.parse(JSON.stringify(tellGrafts(progress, graftsUntold(progress)))));
  assert.deepEqual(graftsUntold(progress), []);
  assert.deepEqual(graftsFound(startOver(progress, CAMPAIGN)), []);
});

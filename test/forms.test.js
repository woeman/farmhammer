import assert from 'node:assert/strict';
import test from 'node:test';
import { STAGES, formIn } from '../src/battle/forms.js';
import { GRAFTS } from '../src/battle/grafts.js';
import { CHANGES } from '../src/missions/changes.js';
import { CAMPAIGNS, missionOf } from '../src/campaign/missions.js';

test('Boxer starts as a plain horse and only ever gains iron', () => {
  assert.equal(formIn('boxer', 'long-barn'), 0);
  assert.equal(formIn('boxer', 'falling-iron'), 1);
  assert.equal(formIn('boxer', 'market-wagon'), 1);
  assert.equal(formIn('boxer', 'gatehouse'), 2, 'the mission after The Market Wagon');
  assert.equal(formIn('boxer', 'stakes-in-the-hill'), 3, 'the mission after The Deed');
  assert.equal(formIn('boxer', 'black-smoke'), 3);
  assert.equal(formIn('boxer', 'company-camp'), 4);
  assert.equal(formIn('boxer', 'the-low-road'), 4);
  assert.equal(formIn('boxer', 'the-amber-wood'), 5);
  assert.equal(formIn('boxer', 'the-farmhouse'), 5);
});

test('The others are plain when the iron comes down, and change after each graft', () => {
  for (const kind of ['tallow', 'nettle', 'quill', 'pockets', 'clarion', 'marrow']) {
    assert.equal(formIn(kind, 'falling-iron'), 0);
    assert.equal(formIn(kind, 'the-farmhouse'), 4);
    const all = CAMPAIGNS.flatMap(({ missions }) => missions.map(({ id }) => id)), won = all.filter((id) => GRAFTS[id]?.hero === kind);
    won.forEach((id, i) => { assert.equal(formIn(kind, id), i, `${kind} in ${id}`); assert.ok(formIn(kind, all[all.indexOf(id) + 1]) > i); });
  }
});

test('everybody else, the title screen and the Night Rota show the last stage', () => {
  assert.equal(formIn('navvy', 'long-barn'), undefined);
  assert.equal(formIn('boxer', null), undefined);
  assert.equal(formIn('boxer', 'night-20261225-1'), undefined);
});

test('the Squire\'s men have no iron until it has fallen', () => {
  for (const kind of ['hand', 'foreman', 'gateman', 'fowler']) assert.deepEqual(['long-barn', 'falling-iron', 'tool-yard', 'the-deed'].map((id) => formIn(kind, id)), [0, 0, 1, 1]);
});

test('every stage starts at a real mission', () => {
  for (const [kind, stages] of Object.entries(STAGES)) for (const [name, from] of stages) assert.ok(name && missionOf(from), `${kind}: ${from}`);
});

test('each scene of a change shows a stage that the mission after it starts with', () => {
  for (const [mission, { forms, beats }] of Object.entries(CHANGES)) {
    const { id, form } = beats.find((b) => b.film);
    assert.equal(formIn(id, mission), form, mission);
    assert.equal(STAGES[id][form - 1][1], mission, `${id} changes in ${mission}`);
    assert.deepEqual(forms, { [id]: form - 1 }, mission);
  }
  assert.equal(new Set(Object.values(CHANGES).map(({ beats }) => beats.find((b) => b.film).id)).size, 7, 'everyone has one');
});

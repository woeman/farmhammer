// Tempers: what each one does in a battle, who can have one, and how the choice is kept.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAFTS, fitsFrom, temperable } from '../src/battle/grafts.js';
import { cellAt, distance } from '../src/battle/hex.js';
import { ROSTER } from '../src/battle/roster.js';
import { TEMPERS } from '../src/battle/tempers.js';
import { act, createBattle, damage, find, sheet, signatureCells, strideOf, threat } from '../src/battle/rules.js';
import { FEAT_SOUNDS } from '../src/scene/feats.js';
import { AUDIO } from '../src/ui/audio-list.js';
import { CAMPAIGN } from '../src/campaign/missions.js';
import { askTempers, chooseTemper, farmFor, fresh, heroesReady, heroesUnasked, restore, startOver } from '../src/campaign/progress.js';

/** Each hero's first graft that leaves their signature alone, or else any. */
const FIRST = { boxer: 'market-wagon', tallow: 'stakes-in-the-hill', nettle: 'tool-yard', quill: 'gatehouse', pockets: 'threshing-floor', clarion: 'the-cap', marrow: 'chalk-quarry' };
/** An open field, so that nothing is in the way but whoever is put there. */
function field(tempers, ...units) {
  const state = createBattle('tool-yard', units, { grafts: Object.keys(tempers).map((h) => FIRST[h]), tempers });
  return { ...state, light: 6, terrain: state.terrain.map(() => 'open') };
}
const use = (state, unit, col, row) => act(state, { type: 'signature', unit, cell: cellAt(col, row) });
const hp = (state, id) => find(state, id).hp;

test('every hero has two tempers, each with a name, a rule and its own words on the signature', () => {
  assert.deepEqual(Object.keys(TEMPERS).sort(), Object.keys(ROSTER).filter((k) => ROSTER[k].signature).sort());
  for (const [hero, two] of Object.entries(TEMPERS)) {
    assert.equal(Object.keys(two).length, 2, hero);
    for (const [id, { name, text, play }] of Object.entries(two)) {
      assert.ok(name && text && play, id);
      const all = Object.keys(GRAFTS);
      for (const grafts of [[FIRST[hero]], all]) assert.notEqual(fitsFrom(grafts, {}, { [hero]: id })[hero].signature.text, (fitsFrom(grafts)[hero].signature ?? ROSTER[hero].signature).text, id);
    }
  }
});

test('a temper needs a graft, and leaves the roster alone', () => {
  assert.equal(fitsFrom([], {}, { boxer: 'push' }).boxer, undefined);
  assert.equal(fitsFrom(['tool-yard'], {}, { boxer: 'push', nettle: 'back' }).boxer, undefined);
  assert.equal(fitsFrom(['tool-yard'], {}, { nettle: 'back' }).nettle.springs, true);
  assert.equal(fitsFrom(['tool-yard'], {}, { nettle: 'no-such-temper' }).nettle.temper, undefined);
  assert.equal(ROSTER.nettle.springs, undefined);
});

test('a temper keeps what the grafts did to the signature', () => {
  const { clarion, tallow, boxer } = fitsFrom(Object.keys(GRAFTS), {}, { clarion: 'note', tallow: 'glare', boxer: 'barn' });
  assert.match(clarion.signature.text, /within 6 hexes loses 4/);
  assert.match(tallow.signature.text, /within 3 hexes recovers 5 Grit\. Enemies/);
  assert.equal(boxer.signature.cost, 1);
  assert.match(boxer.signature.text, /within 2 hexes/);
});

test('Boxer, Wide as a Barn: covers someone 2 hexes off', () => {
  const braced = (tempers) => find(use(field(tempers, ['boxer', 3, 6], ['quill', 3, 8], ['hand', 0, 0]), 'boxer', 3, 6).state, 'quill').braced;
  assert.equal(braced({}), false);
  assert.equal(braced({ boxer: 'barn' }), true);
});

test('Boxer, Push Back: a man who hits a covered hero up close pays, and one who shoots does not', () => {
  let state = act(use(field({ boxer: 'push' }, ['boxer', 3, 6], ['hand', 3, 5], ['fowler', 3, 2]), 'boxer', 3, 6).state, { type: 'end' }).state;
  state = act(state, { type: 'attack', unit: 'hand1', target: 'boxer' }).state;
  assert.equal(hp(state, 'hand1'), ROSTER.hand.hp - 2);
  state = act(state, { type: 'attack', unit: 'fowler1', target: 'boxer' }).state;
  assert.equal(hp(state, 'fowler1'), ROSTER.fowler.hp);
  state = act(state, { type: 'end' }).state;
  assert.equal(find(state, 'boxer').pushesBack, undefined);
});

test('Boxer, Push Back: it can finish a battle in the other side\'s turn', () => {
  const state = act(use(field({ boxer: 'push' }, ['boxer', 3, 6], ['hand', 3, 5]), 'boxer', 3, 6).state, { type: 'end' }).state;
  state.waves = []; find(state, 'hand1').hp = 2;
  assert.equal(act(state, { type: 'attack', unit: 'hand1', target: 'boxer' }).state.over, 'won');
});

test('Tallow, Pass It On: some of it goes on to the worst hurt ally close by', () => {
  const state = field({ tallow: 'passed' }, ['tallow', 3, 7], ['boxer', 3, 6], ['nettle', 3, 5], ['quill', 4, 6], ['hand', 0, 0]);
  find(state, 'boxer').hp = find(state, 'nettle').hp = 3; find(state, 'quill').hp = 7;
  const after = use(state, 'tallow', 3, 6).state;
  assert.deepEqual(['boxer', 'nettle', 'quill'].map((id) => hp(after, id)), [7, 5, 7]);
});

test('Tallow, Too Bright to Look At: works on a friend who isn\'t hurt, if somebody is next to them', () => {
  const units = [['tallow', 3, 7], ['boxer', 3, 6], ['gateman', 3, 5], ['hand', 0, 0]];
  assert.deepEqual(signatureCells(field({}, ...units), find(field({}, ...units), 'tallow')), []);
  const state = field({ tallow: 'glare' }, ...units), after = use(state, 'tallow', 3, 6).state;
  assert.equal(hp(after, 'gateman1'), ROSTER.gateman.hp - 2);
  assert.equal(hp(after, 'hand1'), ROSTER.hand.hp);
});

test('Nettle, Skittles: whoever is behind goes down with him', () => {
  const units = [['nettle', 0, 4], ['gateman', 2, 4], ['foreman', 3, 4]];
  for (const [tempers, loss] of [[{}, 0], [{ nettle: 'skittles' }, 3]]) assert.equal(hp(use(field(tempers, ...units), 'nettle', 2, 4).state, 'foreman1'), ROSTER.foreman.hp - loss);
});

test('Nettle, There and Back: she ends where she began, and still takes the lantern she ran over', () => {
  const state = field({ nettle: 'back' }, ['nettle', 0, 4], ['gateman', 4, 4]);
  state.lantern = { carrier: null, cell: cellAt(3, 4) };
  const { state: after, events } = use(state, 'nettle', 4, 4);
  assert.equal(find(after, 'nettle').cell, cellAt(0, 4));
  assert.equal(after.lantern.carrier, 'nettle');
  assert.ok(hp(after, 'gateman1') < ROSTER.gateman.hp);
  assert.ok(events.some((e) => e.type === 'leap'));
});

test('Quill, Loose Rivets: everyone beside the new barricade loses 2, whatever their Guard', () => {
  const after = use(field({ quill: 'rivets' }, ['quill', 3, 7], ['gateman', 3, 4], ['foreman', 0, 0]), 'quill', 3, 5).state;
  assert.equal(hp(after, 'gateman1'), ROSTER.gateman.hp - 2);
  assert.equal(hp(after, 'foreman1'), ROSTER.foreman.hp);
});

test('Quill, Long Fence: two go up side by side, and no more than three stand', () => {
  let { state } = use(field({ quill: 'fence' }, ['quill', 3, 7], ['hand', 0, 0]), 'quill', 3, 5);
  assert.equal(state.barricades.length, 2);
  assert.equal(distance(...state.barricades), 1);
  find(state, 'quill').acted = false; state.light = 6;
  ({ state } = use(state, 'quill', 5, 6));
  assert.equal(state.barricades.length, 3);
  assert.equal(new Set(state.barricades).size, 3);
});

test('Pockets, Trousers Down: he hits for 2 less, for one turn', () => {
  let { state } = use(field({ pockets: 'trousers' }, ['pockets', 3, 6], ['gateman', 3, 5]), 'pockets', 3, 5);
  const hit = () => damage(state, find(state, 'gateman1'), find(state, 'pockets')).total;
  assert.equal(hit(), ROSTER.gateman.power - 2);
  state = act(act(state, { type: 'end' }).state, { type: 'end' }).state;
  assert.equal(hit(), ROSTER.gateman.power);
});

test('Pockets, Light Fingers: pays only when they leave', () => {
  const cut = (nerve) => { const state = field({ pockets: 'fingers' }, ['pockets', 3, 6], ['hand', 3, 5], ['hand', 0, 0]); state.light = 2; find(state, 'hand1').hp = nerve; return use(state, 'pockets', 3, 5).state.light; };
  assert.equal(cut(6), 0);
  assert.equal(cut(1), 3); // 1 for anyone who runs, and 2 out of his pockets.
});

test('Clarion, Everybody Up: friends in reach get some back, and he doesn\'t', () => {
  const state = field({ clarion: 'chorus' }, ['clarion', 3, 6], ['boxer', 3, 7], ['hand', 3, 5], ['hand', 0, 0]);
  find(state, 'boxer').hp = find(state, 'clarion').hp = 4;
  const after = use(state, 'clarion', 3, 6).state;
  assert.deepEqual([hp(after, 'boxer'), hp(after, 'clarion'), hp(after, 'hand1')], [6, 4, ROSTER.hand.hp - 2]);
});

test('Clarion, One Long Note: one man, a long way off, and nobody else', () => {
  const state = field({ clarion: 'note' }, ['clarion', 3, 8], ['gateman', 3, 3], ['hand', 3, 4], ['foreman', 3, 1]);
  assert.deepEqual(signatureCells(state, find(state, 'clarion')).sort(), [cellAt(3, 3), cellAt(3, 4)]);
  const after = use(state, 'clarion', 3, 3).state;
  assert.deepEqual([hp(after, 'gateman1'), hp(after, 'hand1')], [ROSTER.gateman.hp - 4, ROSTER.hand.hp]);
});

test('Marrow, Set Solid: nobody caught can walk, but they can still hit, and it wears off', () => {
  let { state } = use(field({ marrow: 'solid' }, ['marrow', 3, 8], ['thrale', 3, 4]), 'marrow', 3, 4);
  assert.equal(strideOf(state, find(state, 'thrale1')), 0);
  assert.ok([...threat(state, find(state, 'thrale1'))].every((c) => distance(c, cellAt(3, 4)) <= 2));
  state = act(act(state, { type: 'end' }).state, { type: 'end' }).state;
  assert.equal(strideOf(state, find(state, 'thrale1')), 3);
});

test('Marrow, Big Splash: out from the middle, and worse for whoever has no room', () => {
  const units = [['marrow', 3, 8], ['gateman', 3, 4], ['gateman', 2, 4], ['ox', 4, 4]];
  const state = field({ marrow: 'splash' }, ...units);
  const { state: after } = use(state, 'marrow', 3, 4), plain = use(field({}, ...units), 'marrow', 3, 4).state;
  assert.equal(find(after, 'gateman1').cell, cellAt(3, 4));
  assert.equal(find(after, 'gateman2').cell, cellAt(1, 4));
  assert.equal(find(after, 'ox1').cell, cellAt(4, 4));
  assert.equal(hp(after, 'gateman2'), hp(plain, 'gateman2'));
  assert.equal(hp(after, 'ox1'), hp(plain, 'ox1'));
  state.terrain[cellAt(1, 4)] = 'wall';
  assert.equal(hp(use(state, 'marrow', 3, 4).state, 'gateman2'), hp(plain, 'gateman2') - 1);
});

test('a battle saved before there were tempers can be carried on', () => {
  const old = createBattle('gatehouse', undefined, { grafts: ['tool-yard'] });
  delete old.farm.tempers;
  assert.equal(act(old, { type: 'end' }).state.turn, 'humans');
});

test('old progress loads, and the heroes who already have grafts can choose', () => {
  const progress = restore({ version: 1, won: { 'falling-iron': { rounds: 5, standing: 2 }, 'tool-yard': { rounds: 5, standing: 4 } }, shown: ['falling-iron', 'tool-yard'] });
  assert.deepEqual([progress.tempers, heroesReady(progress), heroesUnasked(progress)], [{}, ['tallow', 'nettle'], ['tallow', 'nettle']]);
  assert.deepEqual(temperable([]), []);
});

test('a choice is kept, changed, dropped and brought to battle', () => {
  let progress = restore({ version: 1, won: { 'tool-yard': { rounds: 5, standing: 4 } } });
  progress = restore(JSON.parse(JSON.stringify(chooseTemper(askTempers(progress, ['nettle']), 'nettle', 'back'))));
  assert.deepEqual([progress.tempers, heroesUnasked(progress)], [{ nettle: 'back' }, []]);
  assert.equal(sheet(find(createBattle('tool-yard', undefined, farmFor(progress, 'tool-yard')), 'nettle')).temper, 'back');
  assert.equal(sheet(find(createBattle('tool-yard', undefined, farmFor(startOver(progress, CAMPAIGN), 'tool-yard')), 'nettle')).temper, undefined);
  assert.deepEqual(chooseTemper(progress, 'nettle', 'skittles').tempers, { nettle: 'skittles' });
  assert.deepEqual(chooseTemper(progress, 'nettle', null).tempers, {});
  assert.deepEqual(restore({ version: 1, won: {}, tempers: { nettle: 'constructor', toString: 'x', boxer: 'push' } }).tempers, { boxer: 'push' });
  assert.deepEqual(fresh().tempers, {});
});

test('every signature has a sound of its own that exists', () => {
  const sounds = Object.keys(TEMPERS).map((hero) => FEAT_SOUNDS[ROSTER[hero].signature.id]);
  assert.equal(new Set(sounds).size, sounds.length);
  for (const sound of sounds) assert.ok(AUDIO.effects[sound], `no sound called ${sound}`);
});

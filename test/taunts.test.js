import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { createBattle, find } from '../src/battle/rules.js';
import { HANDS, TAUNTS, VOICES, dealVoices } from '../src/missions/taunts.js';
import { GESTURES } from '../src/scene/gestures.js';
import { VOICE_CUTS } from '../src/ui/voice-list.js';
import { createTaunter } from '../src/ui/taunter.js';

const WHEN = ['turn', 'hit', 'hurt', 'idle', 'flee'];

test('every taunt has a recording and a gesture, and every voice has something for each moment', () => {
  const shell = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const [voice, lines] of Object.entries(TAUNTS)) {
    assert.ok(existsSync(new URL(`../assets/audio/voices/${voice}.mp3`, import.meta.url)), voice);
    assert.ok(shell.includes(`'assets/audio/voices/${voice}.mp3'`), voice);
    assert.deepEqual(lines.map((l) => l.id).sort(), Object.keys(VOICE_CUTS[voice]).sort(), voice);
    assert.deepEqual(new Set(lines.map((l) => l.when)), new Set(WHEN), voice);
    for (const { id, when, how, say } of lines) {
      assert.ok(when === 'flee' ? !how : GESTURES[how], `${voice} ${id}`);
      assert.ok(say.length < 60, say);
      const [start, length] = VOICE_CUTS[voice][id];
      assert.ok(start > 0 && length > 1 && length < 5.5, `${voice} ${id}`);
    }
  }
  assert.deepEqual([...HANDS, ...Object.values(VOICES)].sort(), Object.keys(TAUNTS).sort());
});

test('Hired Hands all sound different, and keep their voices when a battle is picked up again', () => {
  const men = Array.from({ length: 8 }, (_, i) => ({ id: `hand${i}`, kind: 'hand' })), dealt = dealVoices(men);
  assert.equal(new Set(men.slice(0, 6).map((m) => dealt[m.id])).size, 6);
  assert.deepEqual(dealVoices(men, dealt), dealt);
  const late = dealVoices(men.slice(0, 3), { hand0: 'welsh', hand1: 'scots' });
  assert.equal(new Set(Object.values(late)).size, 3);
  assert.deepEqual(dealVoices([{ id: 'boxer', kind: 'boxer' }, { id: 'straw1', kind: 'straw' }]), {});
});

function setUp({ talking = false } = {}) {
  const heard = [], state = createBattle('tool-yard');
  const taunter = createTaunter({ sound: { learn() {}, say() {}, hushVoices() {} }, talking: () => talking, gesture() {}, say: (id, text) => heard.push([id, text]), random: () => 0 });
  return { heard, state, taunter, voices: taunter.begin(state) };
}

test('they shout one at a time, never the same thing twice, and never over the story', () => {
  const { heard, state, taunter } = setUp();
  assert.ok(taunter.open(state, 'fowler1') > 0);
  assert.notEqual(heard[0][0], 'fowler1');
  assert.equal(taunter.open(state), 0);
  for (let i = 0; i < 60; i++) { taunter.tick(8000, state, false); taunter.open(state); }
  assert.equal(new Set(heard.map(([, text]) => text)).size, heard.length);
  assert.ok(heard.length > 10);
  const quiet = setUp({ talking: true });
  quiet.taunter.open(quiet.state);
  assert.equal(quiet.taunter.flee(quiet.state.units.find((u) => u.kind === 'hand')), false);
  assert.equal(quiet.heard.length, 0);
});

test('they gloat, answer back, get bored, and always get a word in as they run', () => {
  const { heard, state, taunter } = setUp();
  taunter.hear({ type: 'strike', unit: 'hand1', target: 'boxer' }, state);
  taunter.hear({ type: 'hurt', unit: 'boxer', cause: 'strike', hp: 5 }, state);
  assert.equal(heard.at(-1)[0], 'hand1');
  taunter.tick(9000, state, false);
  taunter.hear({ type: 'hurt', unit: 'hand2', cause: 'strike', hp: 2 }, state);
  assert.equal(heard.at(-1)[0], 'hand2');
  assert.ok(taunter.flee(find(state, 'hand3')));
  assert.equal(heard.length, 3);
  for (let i = 0; i < 300; i++) taunter.tick(1000, state, true);
  assert.equal(heard.length, 5); // Twice in one turn is plenty.
});

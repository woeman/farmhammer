import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../src/battle/roster.js';
import { AUDIO } from '../src/ui/audio-list.js';
import { STYLES, styleOf, weigh } from '../src/scene/blows.js';
import { createCamerawork, sideOn } from '../src/scene/camerawork.js';

const base = { x: 0, y: 0.6, z: 0, turn: 0, tilt: 32, distance: 60, fov: 20, ox: 3, oy: 4 };
const still = { matches: false };
const run = (cam, ms, from = base) => { let spec; for (let t = 0; t < ms; t += 16) spec = cam.apply(from, 16, 0.5); return spec; };

test('everyone who can hit has a style, near and far, with a sound that exists', () => {
  for (const kind of Object.keys(ROSTER)) for (const far of [false, true]) assert.ok(styleOf(kind, far)?.move, kind);
  for (const { sound } of Object.values(STYLES)) assert.ok(AUDIO.effects[sound], sound);
  for (const name of ['whoosh', 'crash']) assert.ok(AUDIO.effects[name], name);
});

test('a harder blow weighs more, and the last one of a battle is the biggest moment', () => {
  const plain = weigh({ kind: 'hand', amount: 3 }), hero = weigh({ kind: 'quill', amount: 3, far: true, ours: true }), heavy = weigh({ kind: 'nettle', amount: 6, heavy: true, ours: true });
  assert.equal(plain.size, 'plain');
  assert.equal(hero.size, 'ours');
  assert.equal(heavy.size, 'big');
  assert.ok(heavy.weight > plain.weight && heavy.freeze > plain.freeze);
  assert.equal(weigh({ kind: 'hand', ends: true }).size, 'ends');
  assert.equal(weigh({ kind: 'hand', ends: true, last: true }).size, 'last');
});

test('a shot goes where it is sent and comes all the way back', () => {
  const cam = createCamerawork({ calm: still });
  cam.shot({ x: 3, z: -2, see: 7, tilt: 50 }, { into: 200, hold: 200, out: 200 });
  const there = run(cam, 300);
  assert.equal(there.x, 3);
  assert.ok(there.distance < 40);
  assert.equal(there.oy, base.oy);
  assert.deepEqual(run(cam, 600), base);
  assert.equal(cam.busy, false);
});

test('a shot that waits to be let go ends when it is, and a new one carries on from the last', () => {
  const cam = createCamerawork({ calm: still });
  cam.shot({ x: 4, z: 0, see: 7 }, { into: 100, hold: Infinity });
  assert.equal(run(cam, 5000).x, 4);
  cam.shot({ x: -4, z: 0, see: 7 }, { into: 100, hold: Infinity });
  assert.ok(run(cam, 16).x > 3);
  run(cam, 200);
  cam.release(100);
  assert.deepEqual(run(cam, 300), base);
});

test('time stops for a freeze, crawls in slow motion, and always runs on again', () => {
  const cam = createCamerawork({ calm: still });
  cam.freeze(80);
  assert.equal(cam.pace(50), 0);
  assert.equal(cam.pace(50), 20);
  cam.slow(0.25, 400);
  assert.equal(cam.pace(20), 5);
  for (let i = 0; i < 60; i++) cam.pace(20);
  assert.equal(cam.pace(20), 20);
  assert.equal(cam.busy, false);
});

test('nothing moves or stops for people who ask for less movement', () => {
  const cam = createCamerawork({ calm: { matches: true } });
  cam.shot({ x: 3, z: 0, see: 5 }); cam.knock(2); cam.pulse(0.1); cam.freeze(100); cam.slow(0.2, 500);
  assert.equal(cam.pace(16), 16);
  assert.deepEqual(cam.apply(base, 16, 0.5), base);
  assert.equal(cam.busy, false);
});

test('a fight is watched from the side, but never from behind the scenery', () => {
  assert.equal(sideOn({ x: 0, z: 0 }, { x: 2, z: 0 }), 0);
  for (let a = 0; a < 6.3; a += 0.3) assert.ok(Math.abs(sideOn({ x: 0, z: 0 }, { x: Math.sin(a), z: Math.cos(a) }, 30)) <= 30);
});

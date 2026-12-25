// The lighter versions of each model: made by tools/far-shapes.mjs, picked by src/scene/levels.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { BoxGeometry, SphereGeometry, mergeGeometries } from '../vendor/three.js';
import { indexOf, joinLevels, lightShadow } from '../src/scene/levels.js';

const folder = new URL('../assets/models/', import.meta.url);
const files = ['', 'cast/'].flatMap((under) => readdirSync(new URL(under || '.', folder)).filter((f) => f.endsWith('.glb')).map((f) => under + f));

test('every big shape in the models the game loads has a lighter version and one for its shadow', () => {
  for (const file of files) {
    const data = readFileSync(new URL(file, folder)), { meshes, accessors } = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
    for (const { primitives, name } of meshes) for (const { indices, extras } of primitives) {
      const { count } = accessors[indices], levels = extras?.levels;
      if (!levels) { assert.ok(count < 1200, `${file} ${name}: run node tools/squeeze-models.mjs`); continue; }
      assert.equal(levels.reduce((a, b) => a + b), count, `${file} ${name}`);
      assert.ok(levels[1] < levels[0] && levels[2] < levels[0] * 0.4, `${file} ${name}: ${levels}`);
    }
  }
});

test('a shape made in the game gets a lighter shadow and keeps itself whole', () => {
  const ball = new SphereGeometry(1, 40, 30), whole = [...ball.index.array], [full, far, shade] = lightShadow(ball, 0.3).userData.levels;
  assert.deepEqual([...indexOf(ball)], whole);
  assert.equal(full, whole.length);
  assert.equal(far, 0);
  assert.ok(shade > 0 && shade < full / 3);
  assert.deepEqual([...indexOf(ball, true)], whole, 'with no lighter version it is drawn whole');
});

test('joined shapes keep their versions apart', () => {
  const ball = lightShadow(new SphereGeometry(1, 40, 30), 0.3), box = new BoxGeometry(), [full, , shade] = ball.userData.levels;
  const both = joinLevels(mergeGeometries([ball, box]), [ball, box]), { levels } = both.userData;
  assert.deepEqual(levels, [full + 36, full + 36, shade + 36]);
  assert.equal(both.index.count, levels[0] + levels[1] + levels[2]);
  const first = ball.attributes.position.count;
  assert.ok([...both.index.array].slice(full, full + 36).every((i) => i >= first), 'the box follows the ball in the full version');
});

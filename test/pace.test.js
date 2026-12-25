import test from 'node:test';
import assert from 'node:assert/strict';
import { createPace, pixelRatio } from '../src/render/pace.js';

const store = (start = {}) => ({ data: start, get(key) { return this.data[key] ?? null; }, set(key, value) { this.data[key] = value; } });
const run = (pace, frames, ms) => { for (let i = 0; i < frames; i++) pace.frame(ms); };

test('a fast phone keeps the full picture, even with a hitch', () => {
  const pace = createPace(store());
  run(pace, 100, 16);
  run(pace, 5, 100);
  run(pace, 100, 16);
  assert.equal(pace.quality, 1);
});

test('a slow phone gets a smaller picture, but never a tiny one', () => {
  const saved = store(), pace = createPace(saved);
  run(pace, 24, 50);
  assert.equal(pace.quality, 0.85);
  const crawling = createPace(store());
  run(crawling, 8, 150);
  assert.equal(crawling.quality, 0.7, 'two steps at once when it is very slow');
  run(pace, 1000, 50);
  assert.equal(pace.quality, 0.4);
  assert.equal(saved.data.quality, 0.4);
});

test('an iPhone saving its battery keeps the full picture', () => {
  const pace = createPace(store());
  run(pace, 500, 33.4);
  assert.equal(pace.quality, 1);
});

test('a phone that keeps up climbs back over a few visits', () => {
  const saved = store({ quality: 0.4 });
  for (let visit = 0; visit < 5; visit++) run(createPace(saved), 24, 16);
  assert.equal(saved.data.quality, 1);
});

test('it starts near where it ended last time, one step better', () => {
  assert.equal(createPace(store({ quality: 0.55 })).quality, 0.7000000000000001);
  assert.equal(createPace(store({ quality: 1 })).quality, 1);
});

test('phones draw at their own sharpness, tablets a little under, and mice always get it all', () => {
  assert.equal(pixelRatio(390, 844, 3, true), 2);
  assert.ok(pixelRatio(1024, 1366, 2, true) < 1.4);
  assert.equal(pixelRatio(1512, 982, 2, false), 2);
  assert.equal(pixelRatio(3000, 2000, 1, true), 1);
});

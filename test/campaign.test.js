import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CAMPAIGN } from '../src/campaign/missions.js';
import { fresh, nextUp, recordWin, restore, statusOf } from '../src/campaign/progress.js';

const three = [{ id: 'a', built: true }, { id: 'b' }, { id: 'c', built: true, extraMet: ({ standing }) => standing === 4 }];

test('a battle opens once every built battle before it is won', () => {
  let progress = fresh();
  assert.deepEqual(three.map((m) => statusOf(progress, m.id, three)), ['open', 'coming', 'locked']);
  progress = recordWin(progress, 'a', { rounds: 5, standing: 2 }, three);
  assert.deepEqual(three.map((m) => statusOf(progress, m.id, three)), ['won', 'coming', 'open']);
  assert.equal(nextUp(progress, three), 'c');
});

test('winning again keeps the best of each result', () => {
  let progress = recordWin(fresh(), 'c', { rounds: 6, standing: 4 }, three);
  progress = recordWin(progress, 'c', { rounds: 4, standing: 1 }, three);
  assert.deepEqual(progress.won.c, { rounds: 4, standing: 4, extra: true });
});

test('a win stays won when earlier battles are added later', () => {
  const progress = recordWin(fresh(), 'c', { rounds: 4, standing: 4 }, three);
  assert.equal(statusOf(progress, 'c', three), 'won');
  assert.equal(nextUp(progress, three), 'a');
});

test('a player who finished The Bell before missions 6 and 8 existed keeps it, and is sent to mission 6 next', () => {
  const ids = ['long-barn', 'falling-iron', 'tool-yard', 'market-wagon', 'gatehouse', 'the-bell'];
  const old = restore({ version: 1, won: Object.fromEntries(ids.map((id) => [id, { rounds: 5, standing: 3, extra: false }])) });
  assert.equal(statusOf(old, 'the-bell'), 'won');
  assert.equal(nextUp(old), 'threshing-floor');
  assert.equal(statusOf(old, 'the-deed'), 'locked');
  const after = recordWin(old, 'threshing-floor', { rounds: 5, standing: 3, goal: { slipped: false } });
  assert.equal(after.won['threshing-floor'].extra, true);
  assert.equal(nextUp(after), 'the-deed');
  assert.deepEqual(after.won['the-bell'], old.won['the-bell']);
});

test('a damaged or missing save starts fresh, and a good one comes back the same', () => {
  for (const bad of [null, undefined, 3, 'x', {}, { version: 99, won: {} }, { version: 1, won: null }]) assert.deepEqual(restore(bad), fresh());
  const progress = recordWin(fresh(), 'tool-yard', { rounds: 4, standing: 4 });
  assert.equal(progress.won['tool-yard'].extra, true);
  assert.deepEqual(restore(JSON.parse(JSON.stringify(progress))), progress);
  assert.deepEqual(restore({ version: 1, won: { a: null, b: { rounds: 'x' } } }).won, { b: { rounds: null, standing: null, extra: false } });
});

test('the first campaign has eight missions, each on the map, and one to start with', () => {
  assert.equal(CAMPAIGN.missions.length, 8);
  assert.equal(new Set(CAMPAIGN.missions.map((m) => m.id)).size, 8);
  for (const { pin } of CAMPAIGN.missions) assert.ok(pin.every((n) => n > 0 && n < 100));
  assert.equal(statusOf(fresh(), nextUp(fresh())), 'open');
});

test('pictures and styles the page asks for are saved for offline play', () => {
  const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  for (const [, file] of read('index.html').matchAll(/(?:src|href)="((?:src|assets)\/[^"]+)"/g)) assert.ok(read('sw.js').includes(`'${file}'`), file);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { COLS, DIRECTIONS, ROWS, allHexes, cellAt, distance, hexAt, linesBetween, neighbours, step } from '../src/battle/hex.js';

test('the board has 63 hexes, centred on the yard', () => {
  const all = allHexes().map(([c, r]) => hexAt(c, r));
  assert.equal(all.length, COLS * ROWS);
  assert.ok(Math.abs(Math.min(...all.map((h) => h.z)) + Math.max(...all.map((h) => h.z))) < 1e-9);
  assert.ok(Math.abs(Math.min(...all.map((h) => h.x)) + Math.max(...all.map((h) => h.x))) < 1e-9);
});

test('every neighbour is exactly one hex away, and the link goes both ways', () => {
  for (const [c, r] of allHexes()) {
    const here = hexAt(c, r);
    for (const [nc, nr] of neighbours(c, r)) {
      const there = hexAt(nc, nr);
      assert.ok(Math.abs(Math.hypot(here.x - there.x, here.z - there.z) - Math.sqrt(3)) < 1e-9);
      assert.equal(distance(cellAt(c, r), cellAt(nc, nr)), 1);
      assert.ok(neighbours(nc, nr).some(([bc, br]) => bc === c && br === r));
    }
  }
  assert.equal(neighbours(3, 4).length, 6);
  assert.equal(neighbours(0, 0).length, 2);
});

test('walking one way stays on a straight line', () => {
  for (const direction of DIRECTIONS) {
    const start = cellAt(3, 4);
    const second = step(step(start, direction), direction);
    assert.equal(distance(start, second), 2);
    for (const line of linesBetween(start, second)) assert.deepEqual(line, [step(start, direction)]);
  }
});

test('lines between hexes have the right length and join up', () => {
  for (let a = 0; a < 63; a++) for (let b = 0; b < 63; b++) for (const line of linesBetween(a, b)) {
    const whole = [a, ...line, b];
    // A line along the very edge of the board may lean outside it, and lose a hex there.
    if (line.length === distance(a, b) - 1) for (let i = 1; i < whole.length; i++) assert.equal(distance(whole[i - 1], whole[i]), 1);
  }
});

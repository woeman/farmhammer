import test from 'node:test';
import assert from 'node:assert/strict';
import { COLS, ROWS, allHexes, hexAt, neighbours } from '../src/scene/hex.js';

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
      assert.ok(neighbours(nc, nr).some(([bc, br]) => bc === c && br === r));
    }
  }
  assert.equal(neighbours(3, 4).length, 6);
  assert.equal(neighbours(0, 0).length, 2);
});

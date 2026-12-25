import test from 'node:test';
import assert from 'node:assert/strict';
import { createOnslaughts, mightOf } from '../src/scene/onslaughts.js';
import { SIGILS } from '../src/scene/sigils.js';

test('an attack grows with the hero, from a farm animal to the whole machine', () => {
  assert.equal(mightOf({ form: 0, full: 5 }), 0);
  assert.equal(mightOf({ form: 5, full: 5 }), 1);
  assert.ok(mightOf({ form: 2, full: 5 }) < mightOf({ form: 3, full: 5 }));
  assert.equal(mightOf({}), 1);
});

test('every hero with a signature has an attack of their own', () => {
  const onslaughts = createOnslaughts({});
  for (const kind of Object.keys(SIGILS)) assert.ok(onslaughts.has(kind), kind);
  assert.equal(onslaughts.has('hand'), false);
});

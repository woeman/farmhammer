import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';

const folder = new URL('../assets/models/community/', import.meta.url);
const catalogue = JSON.parse(readFileSync(new URL('catalogue.json', folder), 'utf8'));

test('every community model is in the catalogue, and the other way round', () => {
  const files = readdirSync(folder).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));
  assert.deepEqual(files.sort(), Object.keys(catalogue).sort());
});

test('every community model says where it came from and is small enough for a phone', () => {
  for (const [name, entry] of Object.entries(catalogue)) {
    assert.ok(entry.title && entry.author, name);
    assert.match(entry.source, /^https:\/\/www\.meshy\.ai\/posts\//, name);
    assert.equal(entry.licence, 'CC0 1.0', name);
    assert.ok(statSync(new URL(`${name}.glb`, folder)).size < 1024 * 1024, name);
  }
});

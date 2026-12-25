import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const exists = (file) => existsSync(new URL(`../${file}`, import.meta.url));

test('every file saved for offline play exists', () => {
  const list = read('sw.js').match(/const SHELL = \[([^\]]*)\]/)[1];
  const files = [...list.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './');
  assert.ok(files.length > 20);
  for (const file of files) assert.ok(exists(file), file);
});

test('each install manifest has a normal and a maskable icon that exist', () => {
  const manifests = readdirSync(new URL('..', import.meta.url)).filter((f) => f.endsWith('.webmanifest'));
  assert.equal(manifests.length, 4);
  for (const file of manifests) {
    const { icons, start_url, display } = JSON.parse(read(file));
    assert.equal(start_url, './');
    assert.equal(display, 'fullscreen');
    assert.ok(icons.some((i) => i.sizes === '192x192') && icons.some((i) => i.sizes === '512x512') && icons.some((i) => i.purpose === 'maskable'));
    for (const { src } of icons) assert.ok(exists(src), src);
  }
});

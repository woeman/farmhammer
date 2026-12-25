import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8');
const exists = (file) => existsSync(new URL(file, root));
const shell = [...read('sw.js').match(/const SHELL = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);

test('every file saved for offline play exists', () => {
  for (const file of shell) assert.ok(file === './' || exists(file), file);
});

test('every script, and every model the game loads, is saved for offline play', () => {
  const scripts = readdirSync(new URL('src', root), { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => `src/${f}`);
  const models = [...read('src/scene/models.js').match(/NAMES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => `assets/models/${m[1]}.glb`);
  for (const file of [...scripts, ...models]) assert.ok(shell.includes(file), file);
});

test('the install manifest has a normal and a maskable icon that exist', () => {
  const { icons, start_url, display } = JSON.parse(read('manifest.webmanifest'));
  assert.equal(start_url, './');
  assert.equal(display, 'fullscreen');
  assert.ok(icons.some((i) => i.sizes === '192x192') && icons.some((i) => i.sizes === '512x512') && icons.some((i) => i.purpose === 'maskable'));
  for (const { src } of icons) assert.ok(exists(src), src);
});

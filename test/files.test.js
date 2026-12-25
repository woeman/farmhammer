import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS } from '../src/battle/missions.js';
import { ROSTER } from '../src/battle/roster.js';
import { AUDIO } from '../src/ui/audio-list.js';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

/** Some people wear somebody else's figure. */
const FIGURE = Object.fromEntries([...readFileSync(new URL('../src/scene/actors.js', import.meta.url), 'utf8').match(/FIGURE = \{([^}]*)\}/)[1].matchAll(/(\w+): '(\w+)'/g)].map((m) => [m[1], m[2]]));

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
  models.push(...[...read('src/scene/models.js').match(/EXTRA = \{([\s\S]*?)\n\};/)[1].matchAll(/\[([^\]]*)\]/g)].flatMap((m) => [...m[1].matchAll(/'([^']+)'/g)].map((n) => `assets/models/${n[1]}.glb`)));
  assert.ok(models.includes('assets/models/engine.glb'));
  for (const file of [...scripts, ...models]) assert.ok(shell.includes(file), file);
});

test('the page asks early for exactly the models the title needs', () => {
  const names = [...read('src/scene/models.js').match(/NAMES = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => `assets/models/${m[1]}.glb`);
  assert.deepEqual([...read('index.html').matchAll(/as="fetch" crossorigin href="([^"]+)"/g)].map((m) => m[1]).sort(), names.sort());
});

test('every model the game loads is squeezed', () => {
  // If this fails, run: node tools/squeeze-models.mjs <the file>
  for (const file of shell.filter((f) => f.endsWith('.glb'))) assert.ok(readFileSync(new URL(file, root)).includes('EXT_meshopt_compression'), file);
});

test('everyone who can turn up in a mission has their model loaded for it', () => {
  const source = read('src/scene/models.js'), names = (list) => [...list.matchAll(/'cast\/([^']+)'/g)].map((m) => m[1]);
  const always = names(source.match(/NAMES = \[([^\]]*)\]/)[1]);
  for (const [id, mission] of Object.entries(MISSIONS)) {
    const extra = source.match(new RegExp(`\\n  '?${id}'?: \\[(.*)\\]`))?.[1] ?? '';
    const loaded = new Set(['boxer', ...always, ...names(extra)]), text = JSON.stringify(mission);
    for (const kind of Object.keys(ROSTER)) if (text.includes(`"${kind}"`)) assert.ok(loaded.has(FIGURE[kind] ?? kind), `${kind} in ${id}`);
  }
});

test('all the music and effects exist, are saved for offline play, and cover every sound the game asks for', () => {
  for (const name of [...Object.keys(AUDIO.tracks), 'effects']) {
    assert.ok(exists(`assets/audio/${name}.mp3`), name);
    assert.ok(shell.includes(`assets/audio/${name}.mp3`), name);
  }
  const main = read('src/main.js');
  const asked = [...main.matchAll(/sound\.play\('([a-z]+)'/g)].map((m) => m[1]);
  assert.ok(asked.length > 0);
  for (const name of asked) assert.ok(AUDIO.effects[name], name);
});

test('the install manifest has a normal and a maskable icon that exist', () => {
  const { icons, start_url, display } = JSON.parse(read('manifest.webmanifest'));
  assert.equal(start_url, './');
  assert.equal(display, 'fullscreen');
  assert.ok(icons.some((i) => i.sizes === '192x192') && icons.some((i) => i.sizes === '512x512') && icons.some((i) => i.purpose === 'maskable'));
  for (const { src } of icons) assert.ok(exists(src), src);
});

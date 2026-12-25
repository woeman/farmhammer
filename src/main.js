import { PCFShadowMap, PerspectiveCamera, Vector3, WebGLRenderer } from '../vendor/three.js';
import { BOXER_HEX, PLOUGH_AT } from './scene/yard.js';
import { hexAt } from './scene/hex.js';
import { loadModels } from './scene/models.js';
import { makeTextures } from './scene/textures.js';
import { createIron } from './styles/iron.js';
import { createPixel } from './styles/pixel.js';
import { createInk } from './styles/ink.js';
import { createGlass } from './styles/glass.js';

const STYLES = [
  { id: 'iron', create: createIron },
  { id: 'pixel', create: createPixel },
  { id: 'ink', create: createInk },
  { id: 'glass', create: createGlass },
];

// `tilt` is degrees away from looking straight down. `wide` and `tall` are the half-size that must fit.
const boxerAt = hexAt(...BOXER_HEX);
const VIEWS = {
  yard: { target: [0, 3.1, -0.6], turn: 14, tilt: 78, wide: 5, tall: 5.6 },
  board: { target: [0, 0, -0.9], turn: 0, tilt: 34, wide: 6.6, tall: 8.6 },
  boxer: { target: [boxerAt.x + 0.25, 2, boxerAt.z], turn: 6, tilt: 84, wide: 1.95, tall: 2.3 },
  plough: { target: [PLOUGH_AT.x + 0.75, 3.1, PLOUGH_AT.z + 0.6], turn: -22, tilt: 78, wide: 4.7, tall: 4.4 },
};

const $ = (selector) => document.querySelector(selector);
const stage = $('#stage'), canvas = $('#view');
const panes = Object.fromEntries(STYLES.map(({ id }) => [id, $(`#${id}`)]));
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const remember = {
  get: (key) => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key, value) => { try { localStorage.setItem(key, value); } catch { /* Private windows may refuse. */ } },
};

let open = null;
let view = 'yard';
let styles = [];
let quality = 1;
let next = 0;
const camera = new PerspectiveCamera(36, 1, 1, 170);
const goal = {}, now = {};
let spun = false;

/* ---------- Page ---------- */

function show(name) {
  view = name;
  const { target, turn, tilt, wide, tall } = VIEWS[name];
  Object.assign(goal, { x: target[0], y: target[1], z: target[2], turn, tilt, wide, tall, zoom: 1 });
  if (now.x === undefined) Object.assign(now, goal);
  spun = false;
  for (const button of document.querySelectorAll('[data-view]')) button.setAttribute('aria-pressed', button.dataset.view === name);
}

function setOpen(id) {
  open = panes[id] ? id : null;
  stage.dataset.open = open ?? '';
  document.body.classList.toggle('one', Boolean(open));
  for (const [key, pane] of Object.entries(panes)) pane.hidden = Boolean(open) && key !== open;
  const wanted = open ? `#${open}` : '';
  if (location.hash !== wanted) try { history.replaceState(null, '', wanted || location.pathname + location.search); } catch { /* Some embedded frames refuse. */ }
}

function useIcon(id) {
  $('link[rel=manifest]').href = `manifest-${id}.webmanifest`;
  $('link[rel=apple-touch-icon]').href = `assets/icons/${id}-180.png`;
  $('link[rel=icon]').href = `assets/icons/${id}-192.png`;
  for (const button of document.querySelectorAll('[data-icon]')) {
    const on = button.dataset.icon === id;
    button.setAttribute('aria-pressed', on);
    button.querySelector('span').textContent = on ? 'Phone icon in use' : 'Use as phone icon';
  }
  remember.set('farmhammer-icon', id);
}

for (const button of document.querySelectorAll('[data-view]')) button.addEventListener('click', () => show(button.dataset.view));
for (const button of document.querySelectorAll('[data-open]')) button.addEventListener('click', () => setOpen(open ? null : button.dataset.open));
for (const button of document.querySelectorAll('[data-icon]')) button.addEventListener('click', () => useIcon(button.dataset.icon));
addEventListener('hashchange', () => setOpen(location.hash.slice(1)));
addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && open) setOpen(null);
  if (event.key === 'ArrowLeft') spin(-8, 0);
  if (event.key === 'ArrowRight') spin(8, 0);
});

const saved = remember.get('farmhammer-icon');
useIcon(panes[saved] ? saved : 'iron');
setOpen(location.hash.slice(1));
show('yard');

/* ---------- Turning the camera ---------- */

function spin(turn, tilt) {
  spun = true;
  goal.turn += turn;
  goal.tilt = Math.min(88, Math.max(12, goal.tilt + tilt));
}
const fingers = new Map();
let gap = 0;
stage.addEventListener('pointerdown', (event) => {
  if (event.target.closest('button')) return;
  fingers.set(event.pointerId, event);
  stage.setPointerCapture(event.pointerId);
  gap = 0;
});
stage.addEventListener('pointermove', (event) => {
  const last = fingers.get(event.pointerId);
  if (!last) return;
  fingers.set(event.pointerId, event);
  if (fingers.size === 1) spin(-(event.clientX - last.clientX) * 0.4, -(event.clientY - last.clientY) * 0.25);
  else {
    const [a, b] = [...fingers.values()];
    const wide = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (gap) zoom(gap / wide);
    gap = wide;
  }
});
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (event) => { fingers.delete(event.pointerId); gap = 0; });
stage.addEventListener('wheel', (event) => { event.preventDefault(); zoom(Math.exp(event.deltaY * 0.001)); }, { passive: false });
function zoom(by) { spun = true; goal.zoom = Math.min(1.6, Math.max(0.35, goal.zoom * by)); }

/* ---------- Drawing ---------- */

const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.setClearColor('#0b0a14');

function aim(time, aspect) {
  const sway = spun || calm.matches ? 0 : Math.sin(time * 0.35) * 7;
  const turn = ((now.turn + sway) * Math.PI) / 180, tilt = (now.tilt * Math.PI) / 180;
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const distance = Math.max(now.wide / (half * aspect), now.tall / half) * now.zoom;
  camera.aspect = aspect;
  camera.near = Math.max(0.5, distance - 40);
  camera.far = distance + 130;
  camera.updateProjectionMatrix();
  const target = new Vector3(now.x, now.y, now.z);
  camera.position.set(Math.sin(turn) * Math.sin(tilt), Math.cos(tilt), Math.cos(turn) * Math.sin(tilt)).multiplyScalar(distance).add(target);
  camera.position.y = Math.max(0.4, camera.position.y);
  camera.lookAt(target);
  camera.updateMatrixWorld();
  camera.userData.distance = distance;
}

/** Draws every visible style. When a phone falls behind, only `budget` of them move on each frame. */
function draw(time, budget = 4) {
  const box = canvas.getBoundingClientRect();
  const ratio = Math.min(devicePixelRatio, 2) * quality;
  const width = Math.round(box.width * ratio), height = Math.round(box.height * ratio);
  if (!width || !height) return;
  if (canvas.width !== width || canvas.height !== height) {
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
  }
  const visible = styles.filter(({ id }) => !panes[id].hidden);
  visible.forEach((style, i) => {
    const r = panes[style.id].querySelector('.window').getBoundingClientRect();
    const rect = [r.left - box.left, box.bottom - r.bottom, r.width, r.height].map((v) => Math.round(v * ratio));
    const key = `${rect[2]}x${rect[3]}`;
    const resized = style.size !== key;
    if (resized) { style.size = key; style.resize(rect[2], rect[3], ratio); }
    const turnToDraw = (i - next + visible.length) % visible.length < budget;
    if (resized || turnToDraw) {
      aim(time, rect[2] / rect[3]);
      style.update(time);
      style.frames = (style.frames ?? 0) + 1;
      if (style.frames % 3 === 1) renderer.shadowMap.needsUpdate = true;
      style.present = style.render(camera, time);
    }
    renderer.setRenderTarget(null);
    renderer.setViewport(...rect);
    renderer.setScissor(...rect);
    renderer.setScissorTest(true);
    style.present(null);
    renderer.setScissorTest(false);
  });
  next = (next + budget) % visible.length;
}

let last = 0, slow = 0, budget = 4, running = true;
function loop(ms) {
  if (!running) return;
  requestAnimationFrame(loop);
  const step = Math.min(100, ms - last);
  last = ms;
  const ease = 1 - Math.exp(-step / 160);
  for (const key of Object.keys(goal)) now[key] += (goal[key] - now[key]) * ease;
  // Keep it smooth: first draw fewer pixels, then take turns between the styles.
  slow = slow * 0.95 + step * 0.05;
  if (slow > 36) {
    if (quality > 0.6) quality -= 0.2; else if (budget > 1) budget--;
    slow = 20;
  }
  draw(calm.matches ? 2 : ms / 1000, Math.max(budget, open ? 1 : 0));
}

async function start() {
  const bar = $('#progress');
  const getModel = await loadModels((done) => { bar.value = done; });
  const shared = { renderer, getModel, textures: makeTextures() };
  styles = STYLES.map(({ id, create }) => ({ id, ...create(shared) }));
  draw(0);
  document.body.classList.add('ready');
  requestAnimationFrame(loop);
}

start().catch((error) => {
  console.error(error);
  $('#loading p').textContent = 'The yard could not load. Check your connection, then reload the page.';
  $('#progress').hidden = true;
});

// For checking single frames by hand or from a test.
globalThis.farmhammer = {
  show: (name) => { show(name); Object.assign(now, goal); },
  open: setOpen,
  stop: () => { running = false; },
  draw,
};

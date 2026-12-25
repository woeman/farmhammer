// Everything the player sees in 3D: the yard, the actors, the marked hexes and the camera.
// It plays back what the rules say happened, and decides nothing itself.
import { Color, Group, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Plane, Raycaster, RingGeometry, CircleGeometry, Vector2, Vector3, WebGLRenderer } from '../../vendor/three.js';
import { COLS, ROWS, around, spot } from '../battle/hex.js';
import { facing } from '../battle/ai.js';
import { active, find, hooks, sideOf, terrainAt } from '../battle/rules.js';
import { createIron } from '../render/iron.js';
import { Actor } from './actors.js';
import { createEffects } from './effects.js';
import { createSigns } from './signs.js';
import { WAY_OUT, floorAt, makeBarricade, makeLantern } from './yard.js';

const TITLE_FAR = 13;
const VIEWS = {
  title: { x: 0.35, y: 2.9, z: 4, turn: 10, tilt: 84, distance: TITLE_FAR, ox: 0, oy: 0, fov: 34 },
  board: { x: 0, y: 0.6, z: 0.15, turn: 0, tilt: 37, distance: 0, ox: 0, oy: 0, fov: 20 },
};
const MARKS = {
  move: { color: '#ffb347', ring: [0.8, 0.9], fill: 0.13 },
  path: { color: '#ffe2ad', ring: [0.74, 0.9], fill: 0.3 },
  select: { color: '#fff0d0', ring: [0.8, 0.94], fill: 0 },
  target: { color: '#ff4a2e', ring: [0.72, 0.92], fill: 0.2 },
  reach: { color: '#ff4a2e', ring: [0.86, 0.92], fill: 0.05 },
  power: { color: '#fff3c4', ring: [0.76, 0.9], fill: 0.22 },
  threat: { color: '#ff4a2e', ring: [0.9, 0.93], fill: 0.17 },
};

export function createStage({ canvas, getModel, getFigure, textures, calm }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor('#0b0a14');
  const look = createIron({ renderer, getModel, getFigure, textures });
  const { scene, kit } = look;
  const camera = new PerspectiveCamera(20, 1, 1, 170);

  /* ---------- Time ---------- */

  const tweens = new Set();
  /** Calls `step` with 0 to 1 over `ms`, and resolves at the end. */
  const tween = (ms, step) => new Promise((done) => tweens.add({ age: 0, ms, step, done }));
  const wait = (ms) => tween(ms, () => {});
  const effects = createEffects(scene, textures.puff, tween), signs = createSigns(scene, kit);
  const syncSigns = (state) => signs.sync(hooks(state).signs?.(state) ?? [], (id) => actors.get(id).lean);

  /* ---------- Marked hexes ---------- */

  const marks = new Group();
  scene.add(marks);
  const looks = Object.fromEntries(Object.entries(MARKS).map(([kind, { color, ring, fill }]) => {
    const paint = (opacity, strength) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    return [kind, { ring: new RingGeometry(...ring, 6, 1, Math.PI / 2).rotateX(-Math.PI / 2), ringPaint: paint(0.95, 1.15), fill: fill ? new CircleGeometry(0.86, 6, Math.PI / 2).rotateX(-Math.PI / 2) : null, fillPaint: paint(fill, 1) }];
  }));

  /** Shows these marks and no others: [[cell, kind], ...]. */
  function mark(list) {
    marks.clear();
    for (const [cell, kind] of list) {
      const { x, z } = spot(cell), { ring, ringPaint, fill, fillPaint } = looks[kind];
      for (const mesh of [new Mesh(ring, ringPaint), fill && new Mesh(fill, fillPaint)]) {
        if (!mesh) continue;
        mesh.position.set(x, floorAt(cell) + 0.03, z);
        mesh.renderOrder = 1;
        marks.add(mesh);
      }
    }
  }

  /* ---------- Actors, lantern and barricades ---------- */

  let shake = 0, surge = 0;
  const surgeOnce = (ms, high) => tween(ms, (t) => { surge = Math.sin(Math.PI * t) * high; }).then(() => { surge = 0; });
  const actors = new Map();
  const lantern = makeLantern(kit);
  const barricades = new Map();
  scene.add(lantern.crook);
  const SIDE = { boxer: [-1.0, 0.1], tallow: [-0.62, 0.32], nettle: [-0.66, 0.3], quill: [-0.72, 0.3] };

  function hangLantern(state) {
    const { carrier, cell } = state.lantern;
    lantern.crook.visible = Boolean(carrier) || cell !== null;
    if (!lantern.crook.visible) return;
    if (carrier) {
      actors.get(carrier).lean.add(lantern.crook);
      const [x, z] = SIDE[find(state, carrier).kind];
      lantern.crook.position.set(x, 0, z);
      lantern.crook.rotation.set(0, 0, 0);
    } else {
      scene.add(lantern.crook);
      const { x, z } = spot(cell);
      lantern.crook.position.set(x + 0.25, floorAt(cell), z);
      lantern.crook.rotation.set(0, 0, 0.12);
    }
  }

  function addBarricade(cell) {
    const mesh = makeBarricade(kit), { x, z } = spot(cell);
    mesh.position.set(x, floorAt(cell), z);
    mesh.rotation.y = Math.PI;
    scene.add(mesh);
    barricades.set(cell, mesh);
    return mesh;
  }
  function dropBarricade(cell) { scene.remove(barricades.get(cell)); barricades.delete(cell); }

  /** Everyone looks at the player, for the title screen. */
  function pose(state) {
    for (const unit of active(state)) {
      const actor = actors.get(unit.id);
      actor.face(sideOf(unit) === 'fold' ? 0.17 + actor.root.position.x * -0.1 : 0.2);
      actor.turn = actor.wanted;
      actor.ring.visible = false;
    }
  }

  function turnToFoes(state) {
    for (const unit of active(state)) actors.get(unit.id).face(facing(state, unit));
  }

  /** The actor for a unit, made the first time they are needed. */
  function meet(unit) {
    if (!actors.has(unit.id)) {
      const actor = new Actor(kit, unit, sideOf(unit), tween);
      actors.set(unit.id, actor);
      scene.add(actor.root);
    }
    return actors.get(unit.id);
  }

  /** Shows a state at once, with no movement. */
  function show(state) {
    // Anything still moving belongs to what was shown before, so it stops here for good.
    tweens.clear();
    effects.clear();
    surge = shake = 0;
    for (const [cell] of barricades) dropBarricade(cell);
    look.goTo(state);
    look.settle();
    for (const actor of actors.values()) actor.root.visible = false;
    for (const unit of state.units) meet(unit).snap(unit);
    signs.clear();
    syncSigns(state);
    state.barricades.forEach(addBarricade);
    hangLantern(state);
    turnToFoes(state);
    ready(state);
  }

  /** Dims the ring of everyone who has finished this round. */
  function ready(state) {
    for (const unit of state.units) actors.get(unit.id).glow(sideOf(unit) === 'humans' || !(unit.acted && state.turn === 'fold'));
  }

  /* ---------- Playing back what happened ---------- */

  const chest = (actor) => actor.root.position.clone().add(new Vector3(0, actor.height * 0.52, 0));
  const step = (cell) => { const { x, z } = spot(cell); return [x, floorAt(cell), z]; };

  /** Hexes to the way out, around the furniture. */
  function wayOut(state, from) {
    const goal = 3, back = new Map([[goal, null]]), open = [goal];
    while (open.length && !back.has(from)) {
      const here = open.shift();
      for (const next of around(here)) if (!back.has(next) && ['open', 'rough', 'step'].includes(terrainAt(state, next))) { back.set(next, here); open.push(next); }
    }
    const path = [];
    for (let at = back.get(from) ?? null; at !== null; at = back.get(at)) path.push(step(at));
    return [...path, ...WAY_OUT.map(([x, z]) => [x, 0.02, z])];
  }

  const plays = {
    async move({ unit, path, rush }) {
      const actor = actors.get(unit);
      await actor.walk(path.slice(1).map(step), rush ? { pace: 95, hop: 0.06 } : {});
      effects.dust(actor.root.position.x, actor.root.position.z);
    },
    async strike({ unit, target, heavy }) {
      const actor = actors.get(unit), other = actors.get(target);
      const from = chest(actor), to = chest(other), far = from.distanceTo(to) > 2.6;
      actor.faceTo(to.x, to.z);
      other.faceTo(from.x, from.z);
      await wait(110);
      await actor.strike(far);
      if (far) {
        const color = { quill: '#ffb04a', tallow: '#ffd27a', fowler: '#e8ecff' }[actor.kind] ?? '#ffd9b0';
        from.lerp(to, 0.28);
        effects.sparks(from.x, from.y, from.z, 6);
        await effects.bolt(from, to, color, 130);
      }
      effects.sparks(to.x, to.y, to.z, heavy ? 34 : 18);
      if (!calm.matches) shake = heavy || actor.kind === 'boxer' ? 1 : 0.4;
      other.flinch(from.x, from.z, heavy ? 1.5 : 1);
    },
    async push({ unit, path, blocked }) {
      const actor = actors.get(unit);
      if (path.length > 1) await actor.walk(path.slice(1).map(step), { pace: 80, hop: 0.05, look: false });
      if (blocked) { const p = chest(actor); effects.sparks(p.x, p.y, p.z, 22); if (!calm.matches) shake = 1; }
    },
    async hurt({ unit, cause }) {
      const actor = actors.get(unit);
      if (cause === 'panic') actor.shake();
      if (cause === 'dream') actor.shake();
    },
    async heal({ unit }) { const p = actors.get(unit).root.position; effects.motes(p.x, p.y + 0.3, p.z, 20); actors.get(unit).bounce(0.18); },
    async brace({ units }) {
      const p = actors.get('boxer').root.position;
      effects.ring(p.x, p.y + 0.06, p.z, 2.7, 520);
      for (const id of units) { const q = actors.get(id).root.position; effects.motes(q.x, q.y, q.z, 9); }
      await wait(420);
    },
    async build({ cell }, state) {
      const mesh = addBarricade(cell), y = mesh.position.y;
      effects.dust(mesh.position.x, mesh.position.z, 14);
      await tween(260, (t) => { mesh.position.y = y + (1 - t) ** 2 * 2.2; mesh.scale.setScalar(0.6 + 0.4 * t); });
      effects.sparks(mesh.position.x, 0.7, mesh.position.z, 14);
      turnToFoes(state);
    },
    async clear({ cell }) { effects.dust(...['x', 'z'].map((k) => spot(cell)[k]), 14); dropBarricade(cell); },
    async run({ unit }, state) {
      const actor = actors.get(unit);
      actor.runAway(wayOut(state, find(state, unit).cell), scene);
      await wait(380);
    },
    async heap({ unit }) {
      const actor = actors.get(unit), { x, y, z } = actor.root.position;
      effects.sparks(x, y + 1, z, 30, [1.6, 1.1, 0.4]);
      effects.dust(x, z, 14);
      actor.heap();
      await wait(460);
    },
    async rise({ units }, state) {
      for (const id of units) { const unit = find(state, id), actor = meet(unit); actor.snap(unit); effects.dust(actor.root.position.x, actor.root.position.z, 16); actor.rise(); }
      turnToFoes(state);
      await wait(640);
    },
    async join({ unit: id }, state) {
      const unit = find(state, id), actor = meet(unit);
      actor.snap(unit);
      turnToFoes(state);
      await actor.rise(unit.kind === 'clarion' ? 6 : 1.6);
      effects.dust(actor.root.position.x, actor.root.position.z, 16);
      effects.motes(actor.root.position.x, 0.6, actor.root.position.z, 18);
      actor.bounce();
    },
    async step({ step: n }, state) { syncSigns(state); surgeOnce(900, 0.25 + n * 0.1); await wait(200); },
    async take({ cell }, state) {
      const { x, z } = spot(cell);
      effects.motes(x, 0.6, z, 34);
      syncSigns(state);
      await effects.ring(x, floorAt(cell) + 0.06, z, 2.6, 420);
    },
    async lift({ unit }, state) { syncSigns(state); actors.get(unit).bounce(); await wait(320); },
    async drop({ cell }, state) { const { x, z } = spot(cell); syncSigns(state); effects.dust(x, z, 14); await wait(200); },
    async land({ cell }, state) {
      const { x, z } = spot(cell), at = floorAt(cell);
      await effects.bolt(new Vector3(x - 7, 26, z - 13), new Vector3(x, at + 0.4, z), '#ffb347', 520);
      syncSigns(state);
      if (!calm.matches) shake = 1;
      effects.sparks(x, at + 0.3, z, 40);
      effects.dust(x, z, 16);
      await effects.ring(x, at + 0.06, z, 3.4, 460);
    },
    async roll({ at }, state) { await signs.roll(at, tween); syncSigns(state); },
    async halt({ unit }) { actors.get(unit).bounce(0.2); const { x, z } = actors.get(unit).root.position; await effects.ring(x, 0.22, z, 1.9, 420, '#dfe6ff'); },
    async pin({ unit, left }, state) {
      const { x, z } = actors.get(unit).root.position;
      actors.get(unit).bounce(0.2);
      effects.sparks(x, 0.8, z, 16);
      syncSigns(state);
      if (left) await wait(260); else { if (!calm.matches) shake = 1; effects.dust(x, z, 20); await signs.collapse(tween); }
    },
    async winch({ unit }) { actors.get(unit).bounce(); await wait(300); },
    async bare({ unit }) { const p = chest(actors.get(unit)); effects.sparks(p.x, p.y - 0.3, p.z, 12, [3, 2.6, 1.2]); await wait(160); },
    async dawn({ unit, units }) {
      const p = actors.get(unit).root.position;
      actors.get(unit).bounce(0.5);
      surgeOnce(900, 0.5);
      effects.motes(p.x, p.y + 1, p.z, 36);
      await effects.ring(p.x, p.y + 0.1, p.z, 5.6, 620);
      for (const id of units) actors.get(id).shake();
    },
    async panic({ from, reach = 2 }) { const { x, z } = spot(from); await effects.ring(x, floorAt(from) + 0.06, z, reach * 1.8, 380, '#9fb4ff'); },
    async down({ unit }, state) { if (state.lantern.carrier !== unit) hangLantern(state); actors.get(unit).fall(); await wait(620); },
    async lantern({ unit }, state) {
      hangLantern(state);
      const p = lantern.crook.getWorldPosition(new Vector3());
      effects.motes(p.x, 1.2, p.z, 18);
      if (unit) actors.get(unit).bounce(0.25);
      await wait(200);
    },
    async dream() {
      const p = lantern.swing.getWorldPosition(new Vector3());
      tween(1700, (t) => { surge = Math.sin(Math.PI * t) ** 0.6; }).then(() => { surge = 0; });
      effects.motes(p.x, p.y - 1, p.z, 40);
      await wait(500);
      effects.ring(p.x, 0.3, p.z, 17, 1100);
      await wait(550);
    },
  };

  /** Plays one event. Resolves when the next one may start. */
  async function play(event, state) { look.goTo(state); await plays[event.type]?.(event, state); }

  /* ---------- Camera ---------- */

  const goal = { ...VIEWS.title }, now = { ...VIEWS.title };
  let view = 'title', safe = null, box = { width: 1, height: 1 }, zoom = 1;
  const pan = { x: 0, z: 0 };

  function aim(spec) {
    const turn = (spec.turn * Math.PI) / 180, tilt = (spec.tilt * Math.PI) / 180;
    const target = new Vector3(spec.x, spec.y, spec.z);
    camera.position.set(Math.sin(turn) * Math.sin(tilt), Math.cos(tilt), Math.cos(turn) * Math.sin(tilt)).multiplyScalar(spec.distance).add(target);
    camera.lookAt(target);
    camera.fov = spec.fov;
    camera.near = Math.max(1, spec.distance - 40);
    camera.far = spec.distance + 130;
    camera.updateMatrixWorld();
  }

  /** Finds the closest camera that keeps the whole board inside the free part of the screen. */
  function frame() {
    if (!safe) return;
    camera.aspect = box.width / box.height;
    const ox = box.width / 2 - (safe.left + safe.width / 2), oy = box.height / 2 - (safe.top + safe.height / 2);
    camera.setViewOffset(box.width, box.height, ox, oy, box.width, box.height);
    const spec = { ...VIEWS.board, ox, oy, tilt: safe.width > safe.height * 1.2 ? 44 : 32 };
    const edges = [];
    for (const cell of [0, COLS - 1, COLS * 4, COLS * 4 - 1, COLS * (ROWS - 1), COLS * ROWS - 1]) {
      const { x, z } = spot(cell);
      for (const side of [-0.95, 0.95]) { edges.push(new Vector3(x + side, 0.16, z + 0.9)); edges.push(new Vector3(x + side * 0.6, 2.9, z)); }
    }
    let near = 15, far = 160;
    for (let i = 0; i < 22; i++) {
      spec.distance = (near + far) / 2;
      aim(spec);
      const fits = edges.every((p) => {
        const q = p.clone().project(camera);
        const x = ((q.x + 1) / 2) * box.width, y = ((1 - q.y) / 2) * box.height;
        return x >= safe.left && x <= safe.left + safe.width && y >= safe.top && y <= safe.top + safe.height;
      });
      if (fits) far = spec.distance; else near = spec.distance;
    }
    spec.distance = far;
    VIEWS.board = spec;
  }

  const titleFar = () => TITLE_FAR * Math.max(1, 0.6 / (box.width / box.height));

  function resize(size, free) {
    box = size;
    safe = free;
    frame();
    if (view === 'title') {
      goal.distance = titleFar();
      Object.assign(now, goal);
    } else { Object.assign(goal, VIEWS.board); Object.assign(now, goal); }
  }

  async function setView(name, atOnce = false) {
    if (view === name) { if (atOnce) Object.assign(now, goal); return; }
    view = name;
    zoom = 1; pan.x = pan.z = 0;
    const from = { ...now };
    frame();
    const to = name === 'title' ? { ...VIEWS.title, distance: titleFar() } : VIEWS.board;
    Object.assign(goal, to);
    if (atOnce) { Object.assign(now, to); return; }
    await tween(calm.matches ? 1 : 1500, (t) => {
      const k = t * t * (3 - 2 * t);
      for (const key of Object.keys(goal)) now[key] = from[key] + (goal[key] - from[key]) * k;
    });
  }

  const limit = (v, most) => Math.min(most, Math.max(-most, v));
  function pinch(by) { zoom = Math.min(1, Math.max(0.45, zoom * by)); drag(0, 0); }
  /** Slides the picture by a number of screen pixels. Only does anything when zoomed in. */
  function drag(dx, dy) {
    const perPixel = (2 * Math.tan((now.fov * Math.PI) / 360) * now.distance * zoom) / box.height;
    pan.x = limit(pan.x - dx * perPixel, 7 * (1 - zoom) * 1.4);
    pan.z = limit(pan.z - (dy * perPixel) / Math.cos((now.tilt * Math.PI) / 180), 8 * (1 - zoom) * 1.4);
  }

  /* ---------- Where things are on the screen ---------- */

  const caster = new Raycaster(), ground = new Plane(new Vector3(0, 1, 0), -0.2);
  const toScreen = (p) => { const q = p.project(camera); return { x: ((q.x + 1) / 2) * box.width, y: ((1 - q.y) / 2) * box.height }; };

  /** The hex under a tap, and the unit whose body was tapped, which can be a different hex. */
  function pick(x, y, state) {
    caster.setFromCamera(new Vector2((x / box.width) * 2 - 1, 1 - (y / box.height) * 2), camera);
    const hit = caster.ray.intersectPlane(ground, new Vector3());
    let cell = null;
    if (hit) {
      let best = 1.05;
      for (let c = 0; c < COLS * ROWS; c++) { const s = spot(c), d = Math.hypot(s.x - hit.x, s.z - hit.z); if (d < best) { best = d; cell = c; } }
    }
    let body = null, near = Infinity;
    for (const unit of active(state)) {
      const actor = actors.get(unit.id), feet = toScreen(actor.root.position.clone()), head = toScreen(actor.root.position.clone().setY(actor.root.position.y + actor.height));
      const wide = (feet.y - head.y) * 0.3;
      const off = Math.abs(x - (feet.x + head.x) / 2);
      if (y > head.y && y < feet.y && off < wide && off < near) { near = off; body = unit.id; }
    }
    return { cell, body };
  }

  const above = (id) => { const a = actors.get(id); return toScreen(a.root.position.clone().add(a.lean.position).setY(a.root.position.y + a.height + 0.2)); };
  /** The words that sit on the board, and where they are on the screen. */
  const labels = () => signs.labels().map(({ sign, x, y, z }) => ({ ...toScreen(new Vector3(x, y, z)), text: sign.pins !== undefined ? `${sign.pins} pins` : sign.text, warn: sign.kind === 'winch' }));
  const cellPoint = (cell) => { const { x, z } = spot(cell); return toScreen(new Vector3(x, floorAt(cell), z)); };

  /* ---------- Drawing ---------- */

  let quality = 1, frames = 0, size = '';
  /** Moves everything on by `dt` milliseconds. */
  function advance(time, dt) {
    for (const t of [...tweens]) {
      t.age += dt;
      const at = Math.min(1, t.age / t.ms);
      t.step(at);
      if (at === 1) { tweens.delete(t); t.done(); }
    }
    for (const actor of actors.values()) if (actor.root.visible) actor.update(time, dt);
    lantern.swing.rotation.z = Math.sin(time * 1.2) * 0.07;
    lantern.swing.rotation.x = Math.sin(time * 0.9 + 1) * 0.05;
    lantern.swing.getWorldPosition(look.skull.position);
    look.skull.position.y -= 0.9;
    look.skull.position.z += 0.5;
    effects.update(dt);
    signs.update(time);
    look.update(time, surge);
    for (const { ringPaint } of [looks.target, looks.power]) ringPaint.opacity = 0.75 + 0.25 * Math.sin(time * 5);

    const sway = view === 'title' && !calm.matches ? Math.sin(time * 0.3) * 5 : 0;
    const spec = { ...now, turn: now.turn + sway, x: now.x + pan.x, z: now.z + pan.z, distance: now.distance * (view === 'board' ? zoom : 1) };
    if (shake > 0.01) { spec.x += Math.sin(time * 90) * 0.09 * shake; spec.z += Math.cos(time * 77) * 0.07 * shake; shake *= Math.exp(-dt / 70); }
    aim(spec);
    scene.fog.density = Math.min(0.017, 0.33 / spec.distance); // The board camera is far away, but the air should look the same.
    camera.setViewOffset(box.width, box.height, spec.ox, spec.oy, box.width, box.height);
  }

  function draw(time) {
    const ratio = Math.min(devicePixelRatio, 2) * quality;
    const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio), key = `${w}x${h}`;
    if (key !== size) { size = key; renderer.setPixelRatio(1); renderer.setSize(w, h, false); look.resize(w, h); }
    if (frames++ % 2 === 0) renderer.shadowMap.needsUpdate = true;
    look.render(camera, time);
  }

  return {
    show, pose, play, labels,
    /** Whoever is talking gives a small hop. */
    speak: (id) => actors.get(id)?.bounce(0.14), mark, ready, pick, above, cellPoint, resize, setView, advance, draw, wait, pinch, drag, turnToFoes,
    get moving() { return tweens.size > 0 || effects.busy; },
    get quality() { return quality; },
    set quality(value) { quality = value; },
    face: (id, cell) => { const { x, z } = spot(cell); actors.get(id).faceTo(x, z); },
  };
}

// Everything the player sees in 3D: the yard, the actors, the marked hexes and the camera.
// It plays back what the rules say happened, and decides nothing itself.
import { Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, Plane, Raycaster, RingGeometry, CircleGeometry, Vector2, Vector3, WebGLRenderer } from '../../vendor/three.js';
import { COLS, ROWS, around, spot } from '../battle/hex.js';
import { facing } from '../battle/ai.js';
import { formIn } from '../battle/forms.js';
import { footprint, heading } from '../battle/machine.js';
import { active, find, hasLamp, hooks, sideOf, terrainAt, useBoard } from '../battle/rules.js';
import { createIron } from '../render/iron.js';
import { pixelRatio } from '../render/pace.js';
import { createActing } from './acting.js';
import { Actor, createRings } from './actors.js';
import { createBlows, weigh } from './blows.js';
import { createCamerawork } from './camerawork.js';
import { createEffects } from './effects.js';
import { createFilms } from './films/index.js';
import { createGestures } from './gestures.js';
import { createFeats } from './feats.js';
import { createOnslaughts } from './onslaughts.js';
import { setTall } from './levels.js';
import { Plough } from './plough.js';
import { createProps } from './props.js';
import { createSigns } from './signs.js';
import { floorAt, makeBarricade, makeLamp, makeLantern, setGround } from './yard.js';

const SCENE_FAR = 13;
const VIEWS = {
  title: { x: -0.3, y: 4.25, z: 3, turn: 0, tilt: 100.5, distance: 16, ox: 0, oy: 0, fov: 34 }, // From near the ground, looking up at him.
  scene: { x: 0.75, y: 2.9, z: 4, turn: 10, tilt: 84, distance: SCENE_FAR, ox: 0, oy: 0, fov: 34 },
  arrival: { x: 0, y: 2.6, z: 10, turn: 157, tilt: 80, distance: 16.5, ox: 0, oy: 0, fov: 40 },
  walk: { x: -0.1, y: 1.1, z: 0, turn: 0, tilt: 70, distance: 13.5, ox: 0, oy: 0, fov: 34 },
  board: { x: 0, y: 0.6, z: 0.15, turn: 0, tilt: 37, distance: 0, ox: 0, oy: 0, fov: 20 },
};
const MARKS = {
  move: { color: '#ffb347', ring: [0.8, 0.9], fill: 0.13 },
  path: { color: '#ffe2ad', ring: [0.74, 0.9], fill: 0.3 },
  select: { color: '#fff0d0', ring: [0.8, 0.94], fill: 0 },
  target: { color: '#ff4a2e', ring: [0.72, 0.92], fill: 0.2 },
  reach: { color: '#ff4a2e', ring: [0.86, 0.92], fill: 0.05 },
  power: { color: '#fff3c4', ring: [0.76, 0.9], fill: 0.22 },
  risk: { color: '#ff4a2e', ring: [0.2, 0.32], fill: 0, sides: 3 },
  peril: { color: '#ff4a2e', ring: [0.02, 0.42], fill: 0, sides: 3 },
  threat: { color: '#ff4a2e', ring: [0.9, 0.93], fill: 0.17 },
  creak: { color: '#dfe6ff', ring: [0.2, 0.32], fill: 0, sides: 3 },
  wave: { color: '#9fb4ff', ring: [0.5, 0.62], fill: 0.1 },
};

export function createStage({ canvas, getModel, getFigure, getPiece, has, textures, calm, hear = () => {} }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor('#0b0a14');
  const look = createIron({ renderer, getModel, getFigure, getPiece, has, textures });
  const { scene, kit } = look;
  const camera = new PerspectiveCamera(20, 1, 1, 170);

  /* ---------- Time ---------- */

  const tweens = new Set();
  /** Calls `step` with 0 to 1 over `ms`, and resolves at the end. */
  const tween = (ms, step) => new Promise((done) => tweens.add({ age: 0, ms, step, done }));
  const wait = (ms) => tween(ms, () => {});
  const effects = createEffects(scene, textures.puff, tween), signs = createSigns(scene, kit), props = createProps(scene, kit);
  // Whatever makes sparks also makes the birds and the animals jump.
  for (const loud of ['sparks', 'flash']) { const make = effects[loud]; effects[loud] = (x, y, z, ...rest) => { place?.life?.startle(x, z); return make(x, y, z, ...rest); }; }
  const cam = createCamerawork({ calm }), blows = createBlows({ effects, cam, hear });
  const puff = (x, z, count) => effects.smoke(x, 0.28, z, count, 0.7, { size: 0.9 });
  const syncSigns = (state) => signs.sync((!state.bare && hooks(state).signs?.(state)) || [], (id) => actors.get(id).lean);

  /* ---------- Marked hexes ---------- */

  const marks = new Group();
  scene.add(marks);
  const looks = Object.fromEntries(Object.entries(MARKS).map(([kind, { color, ring, fill, sides = 6 }]) => {
    const paint = (opacity, strength) => new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    return [kind, { ring: new RingGeometry(...ring, sides, 1, Math.PI / 2).rotateX(-Math.PI / 2), ringPaint: paint(0.95, 1.15), fill: fill ? new CircleGeometry(0.86, 6, Math.PI / 2).rotateX(-Math.PI / 2) : null, fillPaint: paint(fill, 1) }];
  }));

  const unmark = () => { for (const mesh of marks.children) mesh.dispose(); marks.clear(); };
  /** Shows these marks and no others: [[cell, kind], ...]. */
  function mark(list) {
    unmark();
    // All the hexes with one kind of mark are drawn together.
    for (const kind of new Set(list.map(([, kind]) => kind))) {
      const cells = list.filter((l) => l[1] === kind).map(([cell]) => cell), { ring, ringPaint, fill, fillPaint } = looks[kind];
      for (const [shape, paint] of [[ring, ringPaint], [fill, fillPaint]]) {
        if (!shape) continue;
        const mesh = Object.assign(new InstancedMesh(shape, paint, cells.length), { renderOrder: 1, frustumCulled: false });
        cells.forEach((cell, i) => { const { x, z } = spot(cell); mesh.setMatrixAt(i, new Matrix4().makeTranslation(x, floorAt(cell) + 0.03, z)); });
        marks.add(mesh);
      }
    }
  }

  /* ---------- Actors, lantern and barricades ---------- */

  let shake = 0, surge = 0, held = false; // Held: shadows wait.
  const surgeOnce = (ms, high) => tween(ms, (t) => { surge = Math.sin(Math.PI * t) * high; }).then(() => { surge = 0; });
  let place = null, plough = null, ground = [];
  let clock = 0, tolled = 0; // Milliseconds, for keeping the arrival in time with its music.
  const engine = { choked: false, strain: 0, cold: false }; // How the machine feels, for its glow.
  const actors = new Map(), drawRings = createRings(scene);
  const acting = createActing({ actors, scene, kit, effects, tween });
  const gestures = createGestures({ actors, tween, calm });
  const skull = makeLantern(kit);
  let lamp = null, lantern = skull; // Whichever of the two this battle has.
  const barricades = new Map();
  scene.add(lantern.crook);
  const SIDE = { boxer: [-1.0, 0.1], tallow: [-0.62, 0.32], nettle: [-0.66, 0.3], quill: [-0.72, 0.3], marrow: [0.95, 0.2], damson: [0.7, 0.3], pockets: [-0.55, 0.3] };

  /** How bright the light is that somebody carries, from 0 to 1. */
  function keep(k) { lantern.glow(k); look.keep = k; }

  function hangLantern(state) {
    const right = hasLamp(state) ? lamp ??= makeLamp(kit) : skull;
    if (right !== lantern) { lantern.crook.removeFromParent(); lantern = right; }
    keep(state.lantern.dim ? 0.12 : 1);
    const { carrier, cell } = state.lantern;
    lantern.crook.visible = Boolean(carrier) || cell !== null;
    if (!lantern.crook.visible) return;
    if (carrier) {
      actors.get(carrier).lean.add(lantern.crook);
      const [x, z] = SIDE[find(state, carrier).kind] ?? SIDE.nettle;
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

  /** Everyone looks at the player, for the title screen and for scenes. */
  function pose(state) {
    signs.clear();
    props.clear();
    for (const unit of active(state)) {
      const actor = actors.get(unit.id);
      actor.face(sideOf(unit) === 'fold' ? 0.17 + actor.root.position.x * -0.1 : 0.2);
      actor.turn = actor.wanted;
      actor.ring.visible = false;
      if (state.lying?.includes(unit.kind)) actor.lie();
      if (state.sitting?.includes(unit.kind)) actor.sit();
      if (state.away?.includes(unit.kind)) actor.turn = actor.wanted = Math.PI;
      if (state.over === 'won') actor.wideAwake();
    }
  }

  function turnToFoes(state) {
    for (const unit of active(state)) actors.get(unit.id).face(facing(state, unit));
  }

  /** Which mission is on, and who is at another stage than they should be by then: { kind: stage }, for scenes. See battle/forms.js. */
  let playing = null, forms = {}, films = null;
  /** The actor for a unit, made the first time they are needed. */
  function enlist(unit) {
    unit.form = forms[unit.kind] ?? formIn(unit.kind, playing);
    if (!actors.has(unit.id)) {
      const actor = new Actor(kit, unit, sideOf(unit), tween);
      actor.root.visible = false; // Until it is shown, or walks on.
      actors.set(unit.id, actor);
      scene.add(actor.root);
    }
    return actors.get(unit.id);
  }

  /** Shows a state at once, with no movement. */
  function show(state) {
    // Anything still moving belongs to what was shown before, so it stops here for good.
    tweens.clear();
    acting.leave();
    films.clear();
    held = false;
    gestures.clear();
    effects.clear();
    feats.clear();
    cam.clear();
    frames = 0; // So the shadows are drawn afresh at once.
    surge = shake = 0;
    playing = state.place === 'the-title' ? null : state.mission;
    forms = state.forms ?? {};
    useBoard(state);
    setGround(state.terrain);
    ground = [...state.terrain];
    place = look.setPlace(state);
    place.reset?.();
    place.lay?.(ground);
    const taken = hooks(state).engine?.(state) ?? null; // Somebody else has it.
    if (state.bell || state.machine || taken) {
      if (!plough) { plough = new Plough(kit, tween, effects); scene.add(plough.root); }
    }
    plough?.snap(state, taken);
    engine.cold = Boolean(taken?.cold);
    if (!plough?.root.visible) look.furnace.color.copy(look.flame);
    if (taken) Object.assign(engine, { choked: false, strain: 0 });
    if (state.machine) Object.assign(engine, { choked: state.machine.choked, strain: state.machine.strain });
    for (const actor of actors.values()) actor.root.visible = actor.arm.visible = false; // Someone who ran may have dropped a tool.
    for (const [cell] of barricades) dropBarricade(cell);
    for (const unit of state.units) enlist(unit).snap(unit);
    for (const id of state.machine?.chains ?? []) plough.hook(id, actors.get(id));
    signs.clear();
    syncSigns(state);
    props.sync(state);
    state.barricades.forEach(addBarricade);
    hangLantern(state);
    turnToFoes(state);
    ready(state);
  }

  /** Dims the ring of everyone who has finished this round. */
  function ready(state) {
    for (const unit of state.units) enlist(unit).glow(sideOf(unit) === 'humans' || !(unit.acted && state.turn === 'fold'));
  }

  /* ---------- Playing back what happened ---------- */

  const chest = (actor) => actor.root.position.clone().add(new Vector3(0, actor.height * 0.52, 0));
  const flameAt = () => lantern.swing.getWorldPosition(new Vector3());
  const onslaughts = createOnslaughts({ tween, effects, cam, blows, hear, chest });
  const step = (cell) => { const { x, z } = spot(cell); return [x, floorAt(cell), z]; };

  /** Hexes to the nearest way out, around the furniture. */
  function wayOut(state, from) {
    const ways = (place.exits ?? [{ cell: 3, points: place.wayOut }]).map((exit) => wayTo(state, from, exit));
    return ways.reduce((a, b) => (b.length < a.length ? b : a));
  }
  function wayTo(state, from, { cell: goal, points }) {
    const back = new Map([[goal, null]]), open = [goal];
    while (open.length && !back.has(from)) {
      const here = open.shift();
      for (const next of around(here)) if (!back.has(next) && ['open', 'rough', 'step', 'trench'].includes(terrainAt(state, next))) { back.set(next, here); open.push(next); }
    }
    const path = [];
    for (let at = back.get(from) ?? null; at !== null; at = back.get(at)) path.push(step(at));
    return [...path, ...points.map(([x, z, y = 0.02]) => [x, y, z])];
  }

  /** A tractor's boiler gives out, and its driver climbs down and leaves on foot. */
  async function breakDown(actor, state, cell) {
    const { x, y, z } = actor.root.position;
    for (const i of [0, 1, 2]) wait(i * 260).then(() => effects.motes(x, y + 1.4 - i * 0.3, z, 26, [0.9, 0.9, 0.95]));
    effects.sparks(x, y + 1, z, 30, [3, 1.8, 0.6]);
    if (!calm.matches) shake = 1;
    actor.stop();
    await wait(300);
    const driver = new Actor(kit, { id: `${actor.id}-driver`, kind: 'navvy' }, 'humans', tween);
    driver.root.position.set(x + 0.7, y, z);
    scene.add(driver.root);
    driver.runAway(wayOut(state, cell), scene, null, puff).then(() => { driver.root.removeFromParent(); driver.arm.removeFromParent(); });
    await wait(380);
  }

  /** A fallen hero gets up again when the machine wakes. */
  async function backUp(id, state) {
    const actor = actors.get(id);
    actor.snap(find(state, id));
    const { x, y, z } = actor.root.position;
    effects.motes(x, y + 0.3, z, 24);
    actor.bounce(0.4);
    await wait(260);
  }

  const plays = {
    async move({ unit, path, rush }) {
      const actor = actors.get(unit);
      await actor.walk(path.slice(1).map(step), rush ? { pace: 95, hop: 0.06 } : {});
      effects.dust(actor.root.position.x, actor.root.position.z);
    },
    async strike({ unit, target, heavy, amount }, state) {
      const actor = actors.get(unit), other = actors.get(target);
      const from = chest(actor), to = chest(other), far = from.distanceTo(to) > 2.6;
      const ends = Boolean(find(state, target).out), last = ends && Boolean(state.over);
      // The heroes have attacks of their own. Whoever asked for less movement gets the plain ones.
      if (onslaughts.has(actor.kind) && actor.side === 'fold' && !calm.matches) return onslaughts.play(actor, other, { heavy, amount }, { ends, last, lamp: find(state, unit).id === state.lantern.carrier ? flameAt : null });
      const blow = weigh({ kind: actor.kind, far, amount, heavy, ends, last, ours: actor.side === 'fold' });
      actor.faceTo(to.x, to.z);
      other.faceTo(from.x, from.z);
      blows.follow(blow, from, to, () => other.root.position);
      await wait(blow.big && !calm.matches ? 170 : 110);
      await actor.strike(far, { move: blow.move, power: 0.8 + blow.weight * 0.25, onSwing: (left) => {
        if (!blow.shot) hear('whoosh', { rate: 1.25 - blow.weight * 0.25 });
        if (blow.early) wait(Math.max(0, left - blow.early)).then(() => hear(blow.sound));
        if (blow.arc && !far) wait(Math.max(0, left - 45)).then(() => effects.streak(from.x, blow.arc === 'down' ? from.y - 0.2 : from.y, from.z, actor.turn, blow.arc, blow.color));
      } });
      if (!blow.early) hear(blow.sound, { rate: 1.12 - blow.weight * 0.12 });
      if (far) {
        const muzzle = from.clone().lerp(to, 0.9 / from.distanceTo(to));
        effects.flash(muzzle.x, muzzle.y, muzzle.z, blow.move === 'gun' ? 1.5 : 0.8, blow.color, 100);
        if (blow.move === 'gun') effects.smoke(muzzle.x, muzzle.y, muzzle.z, 4, 0.5, { color: [0.4, 0.38, 0.38], up: 0.8, thick: 0.4 });
        if (blow.shot === 'lob') await effects.lob(muzzle, to, blow.color); else await effects.bolt(muzzle, to, blow.color, 110);
      }
      blows.land(blow, from, to);
      other.flinch(from.x, from.z, 0.6 + blow.weight * 0.45);
    },
    async push({ unit, path, blocked }) {
      const actor = actors.get(unit);
      if (path.length > 1) await actor.walk(path.slice(1).map(step), { pace: 80, hop: 0.05, look: false, onStep: (x, z) => puff(x, z, 4) });
      if (blocked) {
        const p = chest(actor), { x, z } = actor.root.position;
        effects.flash(p.x, p.y, p.z, 1.8);
        effects.sparks(p.x, p.y, p.z, 22);
        effects.chips(p.x, p.y, p.z, 14);
        effects.smoke(x, 0.3, z, 8, 1.2);
        actor.flinch(x, z + 1, 1);
        cam.knock(1.5);
        cam.freeze(90);
        hear('heavy');
      }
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
      const cell = find(state, unit).cell;
      if (actor.wheels) return breakDown(actor, state, cell);
      const way = wayOut(state, cell), wall = actor.kind === 'thrale' ? way.length - (place.beyond ?? 0) : null;
      actor.runAway(way, scene, wall, puff);
      await wait(380);
    },
    async wake({ unit }, state) {
      const actor = actors.get(unit), { x, y, z } = actor.root.position;
      effects.motes(x, y + actor.height * 0.6, z, 26, [2.6, 1.7, 0.7]);
      effects.ring(x, y + 0.06, z, 1.5, 420, '#ffcf8a');
      const one = find(state, unit), stay = hooks(state).rooted?.(state, one);
      actor.wakeUp(stay ? [] : wayOut(state, one.cell), stay);
      await wait(480);
    },
    async heap({ unit }) {
      const actor = actors.get(unit), { x, y, z } = actor.root.position;
      effects.sparks(x, y + 1, z, 30, [1.6, 1.1, 0.4]);
      effects.dust(x, z, 14);
      actor.heap();
      await wait(460);
    },
    async rise({ unit: one, units }, state) {
      if (one) return backUp(one, state);
      for (const id of units) { const unit = find(state, id), actor = enlist(unit); actor.snap(unit); effects.dust(actor.root.position.x, actor.root.position.z, 16); actor.rise(); }
      turnToFoes(state);
      await wait(640);
    },
    async join({ unit: id }, state) {
      const unit = find(state, id), actor = enlist(unit);
      if (state.bell && unit.kind === 'boxer') return; // He comes out of the barn in the harness.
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
    /* The Improvement Company */
    async lay({ unit, cell }) {
      const actor = actors.get(unit), { x, z } = spot(cell);
      actor.faceTo(x, z);
      await actor.strike(false);
      const charge = props.lay(cell), { y } = charge.position;
      await tween(240, (t) => { charge.position.y = y + (1 - t) ** 2 * 1.2; });
      effects.sparks(x + 0.2, y + 1, z, 10);
      await wait(200);
    },
    async fuse({ unit, cell }) {
      const { x, z } = spot(cell);
      actors.get(unit).faceTo(x, z);
      actors.get(unit).bounce(0.3);
      props.lift(cell);
      effects.motes(x, floorAt(cell) + 0.5, z, 22, [1.2, 1.3, 1.6]);
      await wait(280);
    },
    async blast({ cell }) {
      const { x, z } = spot(cell), y = floorAt(cell);
      props.lift(cell);
      effects.flash(x, y + 0.9, z, 4.2, '#ffb26a', 110);
      effects.sparks(x, y + 0.5, z, 60, [6, 2.8, 0.8]);
      effects.chips(x, y + 0.4, z, 34, null, { size: 1.5, fast: 1.5 });
      effects.smoke(x, y + 0.5, z, 20, 2, { size: 2.1, up: 2.4, thick: 0.65 });
      effects.crack(x, y + 0.02, z, 1.9, '#ff8a3e', 1500);
      cam.knock(2.2);
      cam.freeze(110);
      effects.motes(x, y + 0.4, z, 30, [0.9, 0.8, 0.7]);
      effects.ring(x, y + 0.06, z, 2.9, 420, '#ff8a3e');
      surgeOnce(500, 0.5);
      await wait(260);
    },
    async crack({ prop }, state) {
      const thing = state.props.find((p) => p.id === prop), { x, z } = spot(thing.cell);
      effects.sparks(x, 0.9, z, 20, [2.6, 2.4, 2]);
      effects.dust(x, z, 18);
      props.set(thing);
      syncSigns(state);
      await wait(200);
    },
    async break({ cell }) {
      const { x, z } = spot(cell);
      jar(1.4);
      effects.dust(x, z, 34);
      effects.motes(x, 0.6, z, 26, [1.4, 1.3, 1.15]);
      await wait(420);
    },
    async smash({ unit, prop }, state) {
      const actor = actors.get(unit), { x, z } = spot(state.props.find((p) => p.id === prop).cell);
      actor.faceTo(x, z);
      await wait(120);
      await actor.strike(false);
      const p = chest(actor);
      blows.land(weigh({ kind: actor.kind, amount: 4 }), p, new Vector3(x, p.y, z));
    },
    /* The New Masters */
    async levy({ unit, by }) {
      const from = chest(actors.get(unit)), to = chest(actors.get(by));
      effects.motes(from.x, from.y, from.z, 10);
      await effects.bolt(from, to, '#ffd27a', 260);
      effects.motes(to.x, to.y, to.z, 10, [1.6, 1.8, 2.4]);
    },
    async doubt({ unit }) { const p = actors.get(unit).root.position; await effects.ring(p.x, p.y + 0.06, p.z, 1.6, 420, '#9fb4ff'); },
    async slip({ unit }, state) {
      const actor = actors.get(unit);
      syncSigns(state);
      actor.ring.visible = false;
      const { x, z } = spot(find(state, unit).cell), way = place.exits?.[0].points ?? place.wayOut;
      await actor.walk([[x, 0.1, z - 2.2]], { pace: 150 }).then(() => actor.walk(way.slice(1).map(([a, b]) => [a, 0.02, b]), { pace: 110 }).then(() => { actor.root.visible = false; }));
    },
    async doom({ unit, cell }, state) {
      const actor = actors.get(unit), { x, z } = spot(cell);
      actor.faceTo(x, z);
      syncSigns(state);
      await effects.ring(x, floorAt(cell) + 0.06, z, 2.6, 520, '#dfe6ff');
    },
    async belt({ unit, cell }, state) {
      const actor = actors.get(unit), { x, z } = spot(cell);
      if (find(state, unit).cell !== cell) actor.faceTo(x, z);
      await actor.strike(false);
      syncSigns(state);
      effects.dust(x, z, 18);
      effects.sparks(x, 0.8, z, 18, [3, 3.4, 4.6]);
      jar(0.8);
      await wait(260);
    },
    async noise({ cell, why }) {
      if (cell === null) { await wait(200); return; }
      const { x, z } = spot(cell);
      if (why === 'creak') effects.dust(x, z, 5);
      await effects.ring(x, 0.24, z, 2.2, 360, '#dfe6ff');
    },
    async find({ unit, cell }, state) {
      const { x, z } = spot(cell);
      actors.get(unit).faceTo(x, z);
      actors.get(unit).bounce(0.3);
      await wait(200);
      syncSigns(state);
      effects.motes(x, 0.8, z, 26);
      await effects.ring(x, 0.24, z, 1.8, 380);
    },
    async buckle({ unit, left }, state) {
      const actor = actors.get(unit), { x, z } = plough.root.position;
      actor.faceTo(x, z);
      await actor.strike(false);
      const p = chest(actor).lerp(new Vector3(x, 1.8, z), 0.5);
      effects.sparks(p.x, p.y, p.z, 20, [3, 2.4, 1.2]);
      plough.jolt(left ? 0.6 : 1.8, left ? 420 : 900);
      if (left) { await wait(260); return; }
      // The last one. Its white light goes out, and Boxer's comes on.
      engine.cold = false;
      syncSigns(state);
      jar(1.2);
      surgeOnce(1600, 0.7);
      effects.motes(x, 2.4, z, 60);
      await effects.ring(x, 0.3, z, 9, 900);
    },
    async bridge() { const p = plough.root.position; await effects.ring(p.x, 0.3, p.z, 6, 520, '#ff8a6b'); },
    async overtime({ unit }) { const p = actors.get(unit).root.position; actors.get(unit).bounce(0.2); await effects.ring(p.x, p.y + 0.06, p.z, 4, 460, '#cfe0ff'); },
    async mark({ unit }) { const p = actors.get(unit).root.position; await effects.ring(p.x, p.y + 0.06, p.z, 1.3, 380, '#ff6a4a'); },
    async hitch({ unit }) { const p = chest(actors.get(unit)); effects.sparks(p.x, p.y - 0.5, p.z, 16, [3, 3.4, 4.6]); await wait(220); },
    async store() {
      const p = lantern.swing.getWorldPosition(new Vector3());
      surgeOnce(1100, 0.8);
      effects.motes(p.x, p.y - 1.4, p.z, 44);
      await effects.ring(p.x, 0.3, p.z, 5, 620);
    },
    /* The last four missions */
    async hand({ unit, from, first }, state) {
      const giver = actors.get(from), taker = actors.get(unit), a = lantern.crook.getWorldPosition(new Vector3());
      giver.faceTo(taker.root.position.x, taker.root.position.z);
      taker.faceTo(giver.root.position.x, giver.root.position.z);
      const b = taker.root.position;
      scene.add(lantern.crook);
      await tween(420, (t) => lantern.crook.position.set(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + Math.sin(Math.PI * t) * 0.6, a.z + (b.z - a.z) * t));
      hangLantern(state);
      taker.bounce(0.25);
      effects.motes(b.x, 1.4, b.z, first ? 34 : 16);
      if (first) surgeOnce(700, 0.12);
      await effects.ring(b.x, b.y + 0.06, b.z, 1.6, 320, '#ffcf8a');
    },
    async post({ unit, cell }, state) {
      const { x, z } = spot(cell);
      actors.get(unit).faceTo(x, z);
      actors.get(unit).bounce(0.3);
      await wait(240);
      syncSigns(state);
      hangLantern(state);
      surgeOnce(1500, 0.3);
      effects.motes(x, 2.2, z, 50);
      effects.sparks(x, 2.5, z, 26, [5, 3, 1]);
      await effects.ring(x, 0.24, z, 8, 900, '#ffcf8a');
    },
    async knock({ cell, times }) {
      const { x, z } = spot(cell), boxer = actors.get('boxer');
      boxer.faceTo(x, z);
      for (let i = 0; i < 3; i++) {
        boxer.strike(false);
        await wait(330);
        effects.dust(x, z + 0.4, 7);
        jar(0.5);
        effects.ring(x, 0.24, z, 9 + times, 760, '#ffe2ad');
        await wait(230);
      }
    },
    async wind({ unit, cell }, state) {
      const { x, z } = spot(cell);
      actors.get(unit).faceTo(x, z);
      await actors.get(unit).strike(false);
      syncSigns(state);
      jar(0.5);
      effects.dust(spot(24).x, spot(24).z, 14);
      await effects.ring(x, 0.24, z, 2.2, 420);
    },
    async heave({ unit, strain, all }) {
      const actor = actors.get(unit), to = plough.point(0, 1.6, 0);
      actor.faceTo(to.x, to.z);
      effects.bolt(chest(actor), to, '#ffd27a', 260);
      await actor.strike(false);
      engine.strain = strain;
      plough.jolt(0.5, 420);
      const p = plough.point(0, 3.4, -0.4);
      effects.motes(p.x, p.y, p.z, 20);
      if (all) { surgeOnce(1200, 0.5); await effects.ring(to.x, 0.3, to.z, 8, 720); }
    },
    /** A main comes up out of the clay, and the light goes in the ground. */
    async clay({ strain }, state) {
      engine.strain = strain;
      const { x, z } = plough.root.position;
      state.props.forEach(props.set);
      jar(1.4);
      surgeOnce(1300, 0.6);
      effects.sparks(x, 0.6, z, 50, [5, 3.2, 1.2]);
      effects.motes(x, 0.4, z, 50);
      await effects.ring(x, 0.3, z, 11, 900, '#ffd27a');
    },
    async getup({ units }) {
      for (const id of units) { const p = actors.get(id).root.position; actors.get(id).bounce(0.4); effects.dust(p.x, p.z, 12); effects.ring(p.x, p.y + 0.06, p.z, 2.4, 460, '#dfe6ff'); }
      jar(0.7);
      await wait(520);
    },
    async page(event, state) { syncSigns(state); const { x, z } = spot(24); effects.motes(x, 1.3, z, 8, [1.5, 1.6, 2]); await wait(520); },
    async glass({ unit, cell }, state) {
      const { x, z } = spot(cell);
      actors.get(unit).faceTo(x, z);
      await actors.get(unit).strike(false);
      syncSigns(state);
      jar(0.9);
      effects.sparks(x, 1.4, z, 60, [3.2, 3.6, 4.6]);
      await wait(320);
    },
    async stake({ unit, cell }, state) {
      const { x, z } = spot(cell);
      actors.get(unit).faceTo(x, z);
      actors.get(unit).bounce(0.35);
      await wait(180);
      syncSigns(state);
      effects.dust(x, z, 16);
      effects.motes(x, floorAt(cell) + 0.4, z, 18, [1.6, 2.6, 2]);
      await wait(260);
    },
    async sunrise() { await wait(500); },
    async alarm(event, state) {
      const { x, z } = spot(24);
      everyone(state, 'humans', (actor) => actor.bounce(0.5));
      jar(0.8);
      syncSigns(state);
      effects.ring(x, 0.3, z, 13, 900, '#ffb347');
      await wait(700);
    },
    async job({ unit, job, cell }, state) {
      const { x, z } = spot(cell), y = floorAt(cell);
      actors.get(unit).faceTo(x, z);
      await actors.get(unit).strike(false);
      syncSigns(state);
      const [count, color] = { powder: [40, [1.1, 1.5, 2]], boiler: [36, [1.1, 1.1, 1.2]], plans: [18, [2.2, 2, 1.6]], urn: [30, [1.5, 1, 0.6]] }[job] ?? [20];
      effects.motes(x, y + 0.6, z, count, color);
      effects.dust(x, z, 8);
      await wait(420);
    },
    /** All the light in the mill goes into the harness, and the mill cracks. */
    async sluice({ unit, cell }, state) {
      const { x, z } = spot(cell), actor = actors.get(unit);
      actor.faceTo(x, z);
      await actor.strike(false);
      surgeOnce(2600, 1);
      effects.motes(x, 1.2, z, 60);
      await wait(500);
      const to = plough.point(0, 2.4, 0.6);
      for (let i = 0; i < 7; i++) wait(i * 90).then(() => effects.bolt(new Vector3(x, 2.6 - i * 0.25, z), to, '#ffd27a', 340).then(() => effects.sparks(to.x, to.y, to.z, 14)));
      await wait(700);
      jar(1.6);
      effects.sparks(x, 2, z, 50, [4, 3, 1.4]);
      effects.dust(x, z, 34);
      Object.assign(engine, { choked: state.machine.choked, strain: state.machine.strain });
      await effects.ring(x, 0.3, z, 17, 1100, '#ffd27a');
    },
    async ease({ strain }) { engine.strain = strain; const p = plough.point(0, 3.6, -0.4); effects.motes(p.x, p.y, p.z, 14); await wait(200); },
    async bill({ unit }) { const p = chest(actors.get(unit)); actors.get(unit).shake(); effects.sparks(p.x, p.y, p.z, 22, [2.4, 2.4, 3]); await wait(380); },
    async whistle({ unit }) { const p = actors.get(unit).root.position; actors.get(unit).bounce(0.25); await effects.ring(p.x, p.y + 0.1, p.z, 9, 700, '#dfe6ff'); },
    async beam({ unit }, state) {
      const actor = actors.get(unit), wagon = signs.get('timber').position;
      actor.faceTo(wagon.x, wagon.z);
      await actor.strike(false);
      syncSigns(state);
      effects.dust((actor.root.position.x + wagon.x) / 2, (actor.root.position.z + wagon.z) / 2, 24);
      jar(0.6);
      await wait(260);
    },
    async haul({ unit, hauls }, state) {
      actors.get(unit).bounce(0.16);
      await signs.haul(hauls, tween);
      syncSigns(state);
      const { x, z } = signs.get('cap').position;
      if (hauls === state.goal.hauls && state.over) { jar(1); effects.sparks(x, 4, z, 40); effects.motes(x, 1, z, 60); surgeOnce(2200, 1); await effects.ring(x, 0.4, z, 14, 1200); }
    },
    async dig({ unit, by, wheel, found }) {
      const actor = actors.get(unit), pit = signs.get('pit').position;
      if (wheel) { actor.face(-Math.PI / 2); tween(900, (t) => { place.turnWheel?.(t); actor.step(t * Math.PI * 6); }); } else { actor.faceTo(pit.x, pit.z); actor.strike(false); }
      await wait(320);
      effects.dust(pit.x, pit.z, by < 0 ? 22 : 12);
      effects.sparks(pit.x, 0.3, pit.z, by < 0 ? 0 : 12);
      if (found) { if (!calm.matches) shake = 1; effects.motes(pit.x, 0.1, pit.z, 46); await effects.ring(pit.x, 0.24, pit.z, 5, 620); }
      await wait(260);
    },
    async roused({ unit }) { actors.get(unit).bounce(0.45); await wait(420); },
    async call({ unit }) { const { x, z } = actors.get(unit).root.position; actors.get(unit).bounce(0.6); await effects.ring(x, 0.7, z, 6, 520, '#dfe6ff'); },
    async waver({ unit }) { await actors.get(unit).shake(); },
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
    async curdle({ unit, cell, units }) {
      const actor = actors.get(unit), { x, z } = spot(cell), y = floorAt(cell);
      actor.faceTo(x, z);
      await wait(110);
      await actor.strike(true);
      await effects.lob(chest(actor), new Vector3(x, y + 0.3, z), '#fff3d0', 620);
      if (!calm.matches) shake = 1;
      effects.motes(x, y + 0.2, z, 60, [2.4, 2.3, 1.9]);
      effects.ring(x, y + 0.06, z, 2.8, 520, '#fff3d0');
      for (const id of units) actors.get(id).flinch(x, z);
    },
    async panic({ from, reach = 2 }) { const { x, z } = spot(from); await effects.ring(x, floorAt(from) + 0.06, z, reach * 1.8, 380, '#9fb4ff'); },
    async down({ unit }, state) {
      if (state.lantern.carrier !== unit) hangLantern(state);
      const actor = actors.get(unit), { x, z } = actor.root.position;
      cam.shot({ x, z, y: 0.9, see: 7, tilt: 52, turn: x > 0 ? -14 : 14 }, { into: 420, hold: 420, out: 520 });
      actor.fall(() => { effects.smoke(x, 0.3, z, 9, 1.3); effects.chips(x, 0.3, z, 6); cam.knock(0.9); });
      await wait(860);
    },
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

  // The heroes' signature moves, in feats.js. They lie over the plays above, and use them for everything else.
  const feats = createFeats({ scene, tween, effects, cam, blows, actors, calm, hear, plays: { ...plays }, surge: surgeOnce, lantern: flameAt });
  Object.assign(plays, feats.plays);

  /* ---------- Playing back the Thunderplough ---------- */

  /** When its feet land in the arrival music, in milliseconds after the bell. */
  const FOOTFALLS = [6700, 8300, 10000, 10800, 11700, 12500];
  const jar = (size) => { if (!calm.matches) shake = size; };
  /** Everyone on the board jumps or shivers at once. `state` can already hold someone who is still to walk on. */
  const everyone = (state, side, what) => { for (const unit of active(state, side)) if (actors.has(unit.id)) what(actors.get(unit.id)); };
  const toss = (id, cell) => {
    const actor = actors.get(id), ours = actor.side === 'fold', high = ours ? 1.1 : 2.1,  from = actor.root.position.clone(), [x, y, z] = step(cell);
    const over = ours ? 0 : actor.phase % 2 ? 1 : -1; // Heroes jump clear. Men go head over heels.
    if (!ours) effects.flash(from.x, from.y + 1, from.z, 1.5, '#ffcf9a');
    effects.chips(from.x, from.y + 0.6, from.z, ours ? 3 : 8, { x: x - from.x, z: z - from.z });
    actor.ring.visible = false;
    return tween(560, (t) => {
      actor.root.position.set(from.x + (x - from.x) * t, from.y + (y - from.y) * t + Math.sin(Math.PI * t) * high, from.z + (z - from.z) * t);
      actor.lean.rotation.z = over * t * Math.PI * 2; // Right over, and down on his feet.
      actor.step(t * 14, 1.6);
    }).then(() => { actor.lean.rotation.z = 0; actor.step(0); actor.ring.visible = true; puff(x, z, 5); effects.dust(x, z, 6); if (!ours) return actor.shake(); });
  };
  const stomp = () => { const { x, z } = plough.root.position; for (const [dx, dz] of [[1.2, 1], [-1.2, 1], [1.2, -1.3], [-1.2, -1.3]]) { effects.dust(x + dx, z + dz, 5); effects.smoke(x + dx, 0.3, z + dz, 2, 0.9); } cam.knock(1.1, { x: 0.2, z: 1 }); };
  /** Low behind the machine, or beside it, going where it goes. */
  const alongside = (direction, { see = 9.5, tilt = 66 } = {}) => {
    const { x: ahead } = heading(direction);
    return () => { const { x, z } = plough.root.position; return { x: x + ahead * 1.6, y: 1.9, z: z - 0.8, turn: ahead * -22, tilt, see, fov: 32 }; };
  };
  /** Earth coming off the share. */
  const furrow = (direction, count = 3) => { const { x, z } = heading(direction), at = plough.root.position; effects.chips(at.x + x * 2.1, 0.5, at.z + z * 2.1, count, { x: x * 0.7 + (Math.random() - 0.5) * 2, z: z * 0.7 + (Math.random() - 0.5) * 2 }, { size: 1.9, fast: 1.25 }); };

  Object.assign(plays, {
    async bell(event, state) {
      unmark();
      tolled = clock;
      wait(3300).then(() => { const p = spot(COLS * (ROWS - 2) + 3); effects.ring(p.x, 0.35, p.z, 19, 1500, '#cfe0ff'); });
      everyone(state, undefined, (actor) => actor.bounce(0.3));
      const { x, z } = spot(COLS * (ROWS - 2) + 3);
      tween(2600, (t) => { surge = Math.sin(Math.PI * t) ** 0.5; }).then(() => { surge = 0; });
      for (const row of [2, 5, 8]) { const p = spot(COLS * row + 3); effects.motes(p.x, 0.3, p.z, 30, [1.6, 2.2, 3.2]); }
      jar(1.6);
      effects.ring(x, 0.35, z, 19, 1700, '#cfe0ff');
      await wait(900);
      effects.ring(x, 0.35, z, 19, 1500);
      await wait(900);
    },
    async harness({ unit }) {
      const actor = actors.get(unit), { x, z } = spot(COLS * (ROWS - 2) + 3);
      if (actor.root.visible) {
        actor.lean.rotation.z = 0; // He may have been lying down.
        await actor.walk([[x, 0.1, z + 2.5]], { pace: 150 });
      }
      actor.root.visible = false;
    },
    async grow({ cells }, state) {
      ground = [...state.terrain];
      place.lay(ground, cells);
      place.rise(0);
      const from = { ...now };
      frame();
      Object.assign(goal, VIEWS.board);
      jar(1);
      await tween(1100, (t) => {
        place.rise(t);
        if (view === 'board') for (const key of Object.keys(goal)) now[key] = from[key] + (goal[key] - from[key]) * t * t * (3 - 2 * t);
      });
    },
    async arrive({ cell, moved }, state) {
      const { x, z } = spot(cell);
      Object.assign(engine, { choked: false, strain: 0 });
      plough.snap(state);
      plough.root.position.z = z + 11;
      follow(cell);
      for (const { unit, to } of moved) toss(unit, to);
      const from = plough.root.position.z;
      // Down to the grass, to see it come.
      const glide = (to, ms) => { const start = { ...now }; return tween(ms, (t) => { const k = t * t * (3 - 2 * t); for (const key of Object.keys(now)) now[key] = start[key] + (to[key] - start[key]) * k; }); };
      const low = { ...VIEWS.arrival, x, z: z - 0.5, distance: VIEWS.arrival.distance * Math.max(1, 0.62 / (box.width / box.height)) };
      chase = null;
      pan.x = pan.z = 0;
      if (!calm.matches) { zoom = 1; Object.assign(now, low, { distance: low.distance * 1.25 }); glide(low, 5200); }
      await wait(Math.max(0, FOOTFALLS[0] - (clock - tolled) - 700));
      plough.step.value = 1;
      let before = FOOTFALLS[0] - 700;
      for (const [i, beat] of FOOTFALLS.entries()) {
        await tween(beat - before, (t) => {
          const paces = i + t * t * (3 - 2 * t);
          plough.root.position.z = from + ((z - from) * paces) / FOOTFALLS.length;
          plough.stride.value = paces * Math.PI;
          plough.sway.rotation.z = Math.sin(plough.stride.value) * 0.05;
        });
        stomp();
        before = beat;
      }
      plough.step.value = 0;
      plough.sway.rotation.z = 0;
      effects.ring(x, 0.3, z, 8, 700);
      const p = plough.point(0, 3, 1);
      effects.sparks(p.x, p.y, p.z, 40);
      jar(1.4);
      hangLantern(state);
      await wait(1000);
      if (!calm.matches) await glide(VIEWS.board, 1300);
    },
    async wave({ units, aside }, state) {
      for (const id of units) {
        const actor = enlist(find(state, id));
        actor.snap(find(state, id));
        const [x, y, z] = step(find(state, id).cell), side = aside || Math.abs(x) > 4.5 ? Math.sign(x) : 0;
        actor.root.position.set(x + side * 4, y, side ? z : z + (z > 4 ? 7 : -7)); // From the nearer end.
        actor.walk([[x, y, z]], { pace: 150 });
      }
      await wait(1000);
    },
    async lever({ lever, strain }) {
      engine.strain = strain;
      follow(null);
      const p = plough.point(0, 4.2, -0.6);
      effects.motes(p.x, p.y, p.z, lever === 'stand' ? 24 : 12, [1.1, 1.1, 1.2]);
      await wait(120);
    },
    async drive({ path, direction, broken, crushed, thrown, flat = [], trodden = [] }, state) {
      const left = [...thrown];
      follow(null);
      cam.shot(alongside(direction), { into: 620, hold: Infinity });
      await plough.faceNow(direction);
      const vent = plough.point(0, 4, -0.9);
      effects.smoke(vent.x, vent.y, vent.z, 14, 0.9, { color: [0.5, 0.48, 0.5], up: 3, size: 1.6, thick: 0.45 });
      await plough.brace();
      for (const cell of crushed) { const { x, z } = spot(cell); effects.dust(x, z, 14); dropBarricade(cell); }
      const reach = (cell, i) => {
        const under = new Set([...footprint(path[Math.min(i + 1, path.length - 1)]), ...footprint(cell)]);
        for (const thing of broken.filter((c) => under.has(c) && ground[c] !== 'open')) {
          const { x, z } = spot(thing);
          effects.sparks(x, 0.7, z, 16, [2.4, 1.8, 1.1]);
          effects.dust(x, z, 16);
          ground[thing] = 'open';
        }
        if (i) ground[path[i - 1]] = 'trench';
        place.lay(ground);
        for (const man of left.filter((m) => under.has(m.from))) { left.splice(left.indexOf(man), 1); toss(man.unit, man.to); }
      };
      reach(path[0], 0);
      let ploughed = 0;
      await plough.walk(path.slice(1), { pace: (i) => Math.max(340, 560 - i * 90), onStep: (cell, i) => { stomp(); reach(cell, i + 1); if (left.length < thrown.length) cam.freeze(50); },
        onMove: (t, i) => { if (i * 5 + t * 5 > ploughed) { ploughed++; furrow(direction); } } });
      hear('heavy');
      furrow(direction, 16);
      effects.smoke(plough.root.position.x, 0.4, plough.root.position.z, 14, 2.4, { size: 1.6 });
      cam.knock(1.9, heading(direction));
      plough.jolt(1.6, 520);
      for (const { unit, to } of left) toss(unit, to);
      for (const id of flat) { const thing = state.props.find((p) => p.id === id), { x, z } = spot(thing.cell); effects.dust(x, z, 18); props.set(thing); }
      trodden.forEach(props.lift);
      ground = [...state.terrain];
      place.lay(ground);
      hangLantern(state);
      await wait(420);
      cam.release(620);
    },
    async thresh({ direction, cells }) {
      cam.shot(alongside(direction, { see: 11, tilt: 54 }), { into: 420, hold: 520, out: 560 });
      await plough.faceNow(direction);
      await plough.brace(200);
      plough.jolt(1.8, 700);
      cam.knock(1.5, heading(direction));
      const from = plough.point(0, 1.6, 2.4);
      for (const [i, cell] of cells.entries()) {
        const { x, z } = spot(cell);
        effects.bolt(from, new Vector3(x, 0.5, z), '#ffb04a', 200 + i * 12).then(() => { effects.sparks(x, 0.4, z, 7, [4, 2, 0.6]); effects.chips(x, 0.3, z, 4, heading(direction)); effects.smoke(x, 0.3, z, 2, 1); });
      }
      await wait(420);
    },
    async toll() {
      const { x, z } = plough.root.position;
      plough.jolt(0.8, 900);
      cam.shot({ x, y: 2, z: z - 0.6, see: 11.5, tilt: 60, turn: 12, fov: 32 }, { into: 260, hold: 260, out: 760 });
      cam.knock(1.3);
      for (const [i, color] of ['#ffb347', '#ffe2ad', '#ffb347'].entries()) wait(i * 170).then(() => effects.ring(x, 0.4, z, 20, 1000, color));
      const p = plough.point(-0.7, 4, 0.4);
      effects.motes(p.x, p.y, p.z, 26);
      await wait(560);
    },
    async stand() {
      const { x, z } = plough.root.position;
      effects.ring(x, 0.3, z, 3.4, 520);
      await tween(420, (t) => { plough.sway.position.y = -0.22 * Math.sin(Math.PI * t); });
    },
    async chain({ unit }) {
      const actor = actors.get(unit), { x, z } = plough.root.position;
      actor.faceTo(x, z);
      await actor.strike(false);
      plough.hook(unit, actor);
      plough.jolt(0.8);
      const p = plough.chains.get(unit).shackle.position;
      plough.update(0, engine);
      effects.sparks(p.x, p.y, p.z, 16, [3, 3.4, 4.6]);
    },
    async unchain({ chain }) { const p = plough.unhook(chain); if (p) effects.sparks(p.x, p.y, p.z, 20, [3, 3.4, 4.6]); },
    async cut({ unit }) { const actor = actors.get(unit), { x, z } = plough.root.position; actor.faceTo(x, z); await wait(90); await actor.strike(false); },
    async batter({ by, cause }) {
      if (cause === 'strain') { const p = plough.point(0, 2.2, 1.4); effects.sparks(p.x, p.y, p.z, 34, [6, 2, 0.5]); plough.jolt(1.6, 700); await wait(500); return; }
      const actor = actors.get(by), to = plough.point(0, 1.3, 0), from = chest(actor), far = from.distanceTo(to) > 4.6;
      actor.faceTo(to.x, to.z);
      await wait(80);
      await actor.strike(far);
      if (far) await effects.bolt(from, to, '#e8ecff', 130);
      const hit = from.clone().lerp(to, Math.max(0.3, 1 - 1.5 / from.distanceTo(to)));
      effects.flash(hit.x, hit.y, hit.z, 1.2);
      effects.sparks(hit.x, hit.y, hit.z, 16);
      plough.jolt(0.9);
      cam.knock(0.8, { x: to.x - from.x, z: to.z - from.z });
      cam.freeze(45);
    },
    async choke(event, state) {
      Object.assign(engine, { choked: true, strain: state.machine.strain });
      const p = plough.point(0, 4, -0.8);
      effects.motes(p.x, p.y, p.z, 50, [0.5, 0.5, 0.55]);
      plough.jolt(2, 900);
      await wait(700);
    },
    async fire({ left }, state) {
      Object.assign(engine, { choked: state.machine.choked || left === 0, strain: state.machine.strain });
      if (left) return;
      const p = plough.point(0, 3, 0);
      effects.motes(p.x, p.y, p.z, 40, [0.6, 0.6, 0.7]);
      await wait(900);
    },
  });

  /** Plays one event. Resolves when the next one may start. */
  async function play(event, state) {
    look.setMood(state);
    for (const id of [event.unit, event.target, ...event.units ?? []]) gestures.stop(id);
    if (event.unit) follow(find(state, event.unit).cell);
    if (event.type !== 'hurt') await actors.get(event.unit)?.aloft; // Whoever is in the air comes down first.
    await plays[event.type]?.(event, state);
  }

  /* ---------- Camera ---------- */

  const goal = { ...VIEWS.title }, now = { ...VIEWS.title };
  let view = 'title', safe = null, box = { width: 1, height: 1 }, zoom = 1;
  const pan = { x: 0, z: 0 };
  let spare = 0;       // How far the picture can slide up and down before anyone zooms in, on a board too tall for the screen.
  let chase = null;    // Where it is sliding to, so that whoever is acting can be seen.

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

  /** Brings a hex into view on a tall board, or the machine when there is no hex. */
  function follow(cell) {
    if (!spare || zoom < 1) return;
    const z = cell === null ? plough.root.position.z : spot(cell).z;
    chase = limit(z - VIEWS.board.z, spare);
  }

  /**
   * Finds the closest camera that keeps the whole board inside the free part of the screen.
   * A tall board may stick out at the top and bottom, so the hexes stay big enough for a finger.
   */
  function frame() {
    if (!safe) return;
    camera.aspect = box.width / box.height;
    const ox = box.width / 2 - (safe.left + safe.width / 2), oy = box.height / 2 - (safe.top + safe.height / 2);
    camera.setViewOffset(box.width, box.height, ox, oy, box.width, box.height);
    const rows = ground.length ? ground.findLastIndex((kind) => kind !== 'dark') / COLS + 1 | 0 : ROWS;
    const top = spot(0).z, bottom = spot(COLS * (rows - 1)).z;
    const spec = { ...VIEWS.board, z: (top + bottom) / 2 + 0.15, ox, oy, tilt: safe.width > safe.height * 1.2 ? 44 : 32 };
    const edges = [];
    for (const cell of [0, COLS - 1, COLS * 4, COLS * 4 - 1, COLS * (rows - 1), COLS * rows - 1]) {
      const { x, z } = spot(cell);
      for (const side of [-0.95, 0.95]) { edges.push(new Vector3(x + side, 0.16, z + 0.9)); edges.push(new Vector3(x + side * 0.6, 2.9, z)); }
    }
    const closest = (points, inside) => {
      let near = 15, far = 160;
      for (let i = 0; i < 22; i++) {
        spec.distance = (near + far) / 2;
        aim(spec);
        const fits = points.every((p) => {
          const q = p.clone().project(camera);
          return inside(((q.x + 1) / 2) * box.width, ((1 - q.y) / 2) * box.height);
        });
        if (fits) far = spec.distance; else near = spec.distance;
      }
      return far;
    };
    const across = (x) => x >= safe.left && x <= safe.left + safe.width;
    const whole = closest(edges, (x, y) => across(x) && y >= safe.top && y <= safe.top + safe.height);
    // A tall board is let out only until its middle rows fill the width, or until two thirds of it shows.
    const wide = rows > 9 ? closest([-1, 1].map((side) => new Vector3(side * 6.9, 0.16, spec.z)), across) : whole;
    spec.distance = Math.min(whole, Math.max(wide, whole * 0.66));
    spare = (1 - spec.distance / whole) * ((bottom - top) / 2 + 2);
    chase = null;
    VIEWS.board = spec;
  }

  /** A camera of a scene's own: a function of the screen's shape and height. See ui/door.js. */
  let own = null, shots = 0;
  const ownView = () => own(box.width / box.height, box.height);

  const sceneFar = () => SCENE_FAR * Math.max(1, 0.6 / (box.width / box.height));
  /** On a wide screen the title comes closer, because its words take less of the height. */
  const titleView = () => ({ ...VIEWS.title, ...(box.width > box.height ? { y: 3.4, tilt: 97, distance: 11.5 } : { distance: VIEWS.title.distance * Math.max(1, 0.46 / (box.width / box.height)) }) });
  /** Far enough off, and low enough, that everyone in a scene stands above the words. */
  const sceneView = () => ({ ...VIEWS.scene, z: spot(COLS * 7 + 3).z, distance: sceneFar() * 1.15, oy: box.height * 0.2 });

  /** Behind whoever is walking, looking the way they go. `strolls` is their id. */
  let strolls = null;
  const walkView = () => ({ ...VIEWS.walk, z: strollAt(), distance: VIEWS.walk.distance * Math.max(1, 0.62 / (box.width / box.height)), oy: box.height * 0.12 });
  const strollAt = () => Math.max(-10, (actors.get(strolls)?.root.position.z ?? 0) - 2.4);

  function resize(size, free) {
    box = size;
    safe = free;
    frame();
    if (view === 'title') {
      Object.assign(goal, titleView());
      Object.assign(now, goal);
    } else if (['scene', 'walk', 'own'].includes(view)) {
      Object.assign(goal, view === 'walk' ? walkView() : view === 'own' ? ownView() : sceneView());
      Object.assign(now, goal);
    } else { Object.assign(goal, VIEWS.board); Object.assign(now, goal); }
  }

  async function setView(name, atOnce = false) {
    if (view === name) { if (atOnce) Object.assign(now, goal); return; }
    view = name;
    zoom = 1; pan.x = pan.z = 0;
    const from = { ...now };
    frame();
    const to = name === 'title' ? titleView() : name === 'scene' ? sceneView() : name === 'walk' ? walkView() : VIEWS.board;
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
    chase = null;
    pan.x = limit(pan.x - dx * perPixel, 7 * (1 - zoom) * 1.4);
    pan.z = limit(pan.z - (dy * perPixel) / Math.cos((now.tilt * Math.PI) / 180), 8 * (1 - zoom) * 1.4 + spare);
  }

  /* ---------- Where things are on the screen ---------- */

  const caster = new Raycaster(), floor = new Plane(new Vector3(0, 1, 0), -0.2);
  const toScreen = (p) => { const q = p.project(camera); return { x: ((q.x + 1) / 2) * box.width, y: ((1 - q.y) / 2) * box.height }; };

  /** The hex under a tap, and the unit whose body was tapped, which can be a different hex. */
  function pick(x, y, state) {
    caster.setFromCamera(new Vector2((x / box.width) * 2 - 1, 1 - (y / box.height) * 2), camera);
    const hit = caster.ray.intersectPlane(floor, new Vector3());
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

  const above = (id) => {
    if (id === 'machine') return toScreen(plough.point(0, 3.6, 0));
    const a = actors.get(id);
    if (!a?.root.visible) return { x: -999, y: -999 }; // Not on the board yet.
    return toScreen(a.root.position.clone().add(a.lean.position).setY(a.root.position.y + a.height + (a.crest ?? 0) + 0.2));
  };
  /** The words that sit on the board, and where they are on the screen. */
  const labels = () => signs.labels().map(({ sign, x, y, z }) => ({ ...toScreen(new Vector3(x, y, z)), text: sign.pins !== undefined ? `${sign.pins} pins` : sign.text, warn: sign.warn ?? sign.kind === 'winch' }));
  const cellPoint = (cell) => { const { x, z } = spot(cell); return toScreen(new Vector3(x, floorAt(cell), z)); };

  /* ---------- Drawing ---------- */

  const touch = matchMedia('(pointer: coarse)').matches;
  let quality = 1, frames = 0, size = '', cold = false, warmed = false;
  /** Moves everything on by `dt` milliseconds. */
  function advance(time, real) {
    clock += real;
    const dt = cam.pace(real); // A blow can hold everything still for a moment.
    for (const t of [...tweens]) {
      t.age += dt;
      const at = Math.min(1, t.age / t.ms);
      t.step(at);
      if (at === 1) { tweens.delete(t); t.done(); }
    }
    for (const actor of actors.values()) if (actor.root.visible) actor.update(acting.still(actor.id) ? 0 : time, dt);
    acting.update(dt);
    drawRings(actors.values());
    lantern.swing.rotation.z = Math.sin(time * 1.2) * 0.07;
    lantern.swing.rotation.x = Math.sin(time * 0.9 + 1) * 0.05;
    lantern.swing.getWorldPosition(look.skull.position);
    look.skull.position.y -= 0.9;
    look.skull.position.z += 0.5;
    if (plough?.root.visible) { plough.update(time, engine); look.furnace.position.copy(plough.point(0, 2.2, 3.6)); if (engine.cold) look.furnace.color.set('#b9cfff'); else look.furnace.color.copy(look.flame); }
    effects.update(dt);
    signs.update(time, dt);
    props.update(time);
    if (chase !== null) { pan.z += (chase - pan.z) * (1 - Math.exp(-dt / 160)); if (Math.abs(chase - pan.z) < 0.02) chase = null; }
    look.update(time, surge);
    place?.tick?.(dt, time);
    place?.life?.update(dt, [...actors.values()].filter((actor) => actor.root.visible).map((actor) => actor.root.position), view === 'board');
    for (const { ringPaint } of [looks.target, looks.power]) ringPaint.opacity = 0.75 + 0.25 * Math.sin(time * 5);

    if (view === 'walk') now.z = goal.z += (strollAt() - goal.z) * (1 - Math.exp(-dt / 700));
    const sway = !['board', 'walk', 'own'].includes(view) && !calm.matches ? Math.sin(time * 0.3) * (view === 'title' ? 2.5 : 5) : 0;
    let spec = { ...now, turn: now.turn + sway, x: now.x + pan.x, z: now.z + pan.z, distance: now.distance * (view === 'board' ? zoom : 1) };
    if (shake > 0.01) { spec.x += Math.sin(time * 90) * 0.09 * shake; spec.z += Math.cos(time * 77) * 0.07 * shake; shake *= Math.exp(-dt / 70); }
    spec = cam.apply(spec, real, box.width / box.height);
    aim(spec);
    scene.fog.density = Math.min(0.017, 0.33 / spec.distance) * look.finish.haze; // The board camera is far away, but the air should look the same.
    camera.setViewOffset(box.width, box.height, spec.ox, spec.oy, box.width, box.height);
  }

  function draw(time) {
    const ratio = pixelRatio(box.width, box.height, devicePixelRatio, touch) * quality;
    const w = Math.round(box.width * ratio), h = Math.round(box.height * ratio), key = `${w}x${h}`;
    if (key !== size) { size = key; renderer.setPixelRatio(1); renderer.setSize(w, h, false); look.resize(w, h); }
    // Shadows follow every second frame, and every fourth when all anyone does is breathe.
    if (!held && frames++ % (tweens.size ? 2 : 4) === 0) renderer.shadowMap.needsUpdate = true;
    if (cold) lantern.chill(look.skull, true);
    // Every rivet shows on whoever is large on the screen, and nobody else pays for it.
    const scale = box.height / (2 * Math.tan((camera.fov * Math.PI) / 360));
    setTall(box.height);
    for (const actor of actors.values()) actor.wardrobe?.look(scale / camera.position.distanceTo(actor.root.position) > (actor.wardrobe.close ?? 55) - (actor.wardrobe.near ? 10 : 0));
    if (plough?.root.visible) plough.look(scale / camera.position.distanceTo(plough.root.position) > (plough.near ? 70 : 80));
    if (!warmed) { warmed = true; const done = [effects.warm(), feats.warm()]; look.render(camera, time); done.forEach((away) => away()); }
    look.render(camera, time);
    if (cold) { lantern.chill(look.skull, false); cold = false; }
  }

  /** Moves to a camera of the scene's own in `ms`, or at once. `steady` keeps one speed, for a slow push in. A later move takes over from this one. */
  function lookThrough(spec, ms, steady = false) {
    const mine = ++shots;
    own = spec;
    view = 'own';
    zoom = 1; pan.x = pan.z = 0;
    const from = { ...now };
    Object.assign(goal, ownView());
    if (!ms || calm.matches) { Object.assign(now, goal); return wait(1); }
    return tween(ms, (t) => { if (mine !== shots || view !== 'own') return; const k = steady ? t : t * t * (3 - 2 * t); for (const key of Object.keys(goal)) now[key] = from[key] + (goal[key] - from[key]) * k; });
  }

  /** Filmed scenes. They can do more than an acted one: change the place under everyone's feet, open the sky, and take Boxer apart. */
  films = createFilms({
    scene, kit, textures, actors, acting, effects, cam, jar, tween, wait, hear, look: lookThrough, calm: () => calm.matches, surge: surgeOnce, lamp: look.furnace, blaze: (k) => { look.blaze = k; },
    get place() { return place; },
    /** Builds a place before it is needed, so that nothing waits for it later. */
    ready: (name) => look.getPlace(name),
    move(state, name) { const next = { ...state, place: name }; place = look.setPlace(next); return place; },
    still: (on) => { held = on; },
    /** Lets the light drift to where the place now wants it. */
    mood: () => look.setMood({}),
  });

  return {
    show, pose, play, labels, cam, blows, film: films.show,
    /** Whoever is talking gives a small hop. */
    speak: (id) => actors.get(id)?.bounce(0.14), mark, keep,
    look: lookThrough,
    acting, jar, gesture: gestures.make,
    get calm() { return calm.matches; },
    /** Where a point in the scene is on the screen. */
    screen: (x, y, z) => toScreen(new Vector3(x, y, z)),
    get cost() { return look.cost; },
    sit: (id, ms) => actors.get(id).sit(ms),
    put: (id, x, y, z) => actors.get(id).root.position.set(x, y, z),
    turnToPlayer: (id) => actors.get(id).face(0.1),
    /** For The Walk: whom the camera follows, someone going by [x, y, z] points, something to put round a neck, and the place itself. */
    /** For scenes about the machine: the actor itself, for wear(), pieces and kindle(). */
    actor: (id) => actors.get(id),
    stroll: (id) => { strolls = id; actors.get(id).arm.visible = false; },
    walk: (id, points, options) => actors.get(id).walk(points, options),
    wear: (id, thing) => { const actor = actors.get(id); actor.lean.add(thing); thing.visible = true; actor.bounce(0.1); },
    get scenery() { return place; },
    tween,
    /** For one frame, the skull burns cold white. */
    flicker: () => { cold = true; }, ready, pick, above, cellPoint, at: (cell) => { const { x, z } = spot(cell); return toScreen(new Vector3(x, floorAt(cell) + 1, z)); }, resize, setView, advance, draw, wait, pinch, drag, turnToFoes,
    get moving() { return tweens.size > 0 || effects.busy || cam.busy || chase !== null; },
    get quality() { return quality; },
    set quality(value) { quality = value; },
    face: (id, cell) => { const { x, z } = spot(cell); actors.get(id).faceTo(x, z); },
  };
}

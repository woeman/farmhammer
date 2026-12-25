// The people and animals on the board: how they stand, walk, swing, flinch, run and fall.
import { BoxGeometry, Color, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, RingGeometry, ShapeGeometry, Shape, TorusGeometry } from '../../vendor/three.js';
import { spot } from '../battle/hex.js';
import { floorAt, place } from './yard.js';
import { poseBoxer } from './boxer.js';
import { AUGMENTS, FULL, fleshOf } from './augments.js';
import { Livery } from './livery.js';
import { LIVERIES } from './liveries.js';
import { BOXER_FULL } from './regalia.js';
import { Wardrobe } from './wardrobe.js';

/** How far each one's legs swing, and how the striking arm moves: [wound up, landed]. Whoever carries something upright tips it forward; a hanging arm lifts. */
const STRIDE = { tallow: 0.28, marrow: 0.35, quill: 0.45, pockets: 0.4, clarion: 0.4, straw: 0, tallstraw: 0, tractor: 0, slate: 0.28, ram: 0.4, ox: 0.35, crier: 0.4, trustee: 0.35, latchkeeper: 0.45, treadmarrow: 0.35, damson: 0.28, director: 0.28, deacon: 0.4, tattle: 0.4 };
const REACH = { nettle: [-0.5, 0.75], hand: [-0.5, 0.8], foreman: [-1.5, -0.35], pockets: [0.5, -0.7], clarion: [0.4, -0.9], quill: [0, -0.3], marrow: [0.25, -0.55], thrale: [0.3, -1], straw: [-0.5, 0.8], tallstraw: [-0.5, 0.8],
  navvy: [0.25, -0.55], surveyor: [-0.2, 0.45], chainman: [0.6, -1.3], blaster: [0.3, -0.8], clerk: [0.2, -0.6], slate: [0.2, -0.7],
  ram: [0.4, -0.5], ox: [0.25, -0.7], trustee: [0.3, -0.9], latchkeeper: [0.5, -0.9], treadmarrow: [0.25, -0.55], augusta: [0.3, -0.9], director: [0.2, -0.7] };
const HEIGHT = { tallow: 2.15, nettle: 2.35, quill: 2.05, pockets: 1.8, clarion: 2.25, foreman: 2.35, gateman: 2.25, marrow: 2.6, thrale: 2.55, tallstraw: 2.95, navvy: 2.25, surveyor: 2.3, chainman: 2.35, clerk: 2.25, slate: 2.35, gilt: 2.3, hasp: 2.15, ram: 2.55, ox: 2.9, crier: 2, trustee: 2.4, latchkeeper: 2.15, treadmarrow: 2.6, damson: 2.4, calf: 1.5, tattle: 2, deacon: 2.55, augusta: 2.3, director: 2.35 };
/** Whose figure someone borrows. */
export const FIGURE = { latchkeeper: 'hasp', treadmarrow: 'marrow', tattle: 'crier', deacon: 'ram', augusta: 'gilt', director: 'slate' };
/** Where the lock on a Wintered animal's graft sits: [bone, x, y, z]. */
const LOCK = { ram: ['head', 0, 1.72, 0.27], ox: ['body', 0.02, 1.3, 0.44], crier: ['body', 0, 1.16, 0.36], latchkeeper: ['body', 0.02, 1.16, 0.3], treadmarrow: ['body', 0.02, 1.22, 0.46] };
/** Boxer grows with every stage. */
const BOXER_SIZE = [0.8, 0.82, 0.84, 0.86, 0.9, 0.96];
const COLD = '#cfe0ff', WARM = '#ffb04a';
/** Hired Hands wear what they have. */
const SHADES = ['#ffffff', '#c9d2e6', '#e8c9a0', '#b9c4a4'];
const TURN = Math.PI * 2;
const ease = (t) => t * t * (3 - 2 * t);
const arc = (t) => Math.sin(Math.PI * t);
const clamp = (t) => Math.min(1, Math.max(0, t));

/**
 * What a body does with each kind of blow. `ms` is how long it all takes, and `land` is when it lands, as a part of that.
 * `lunge` is how far the feet go, `lean` how far the body tips, `twist` how far it turns into the blow, and `coil` how much of each it draws back first.
 */
const BODY = {
  slam: { ms: 780, land: 0.55, lunge: 0.5, lean: 0.26, twist: 0, coil: 0.7 },
  swing: { ms: 600, land: 0.58, lunge: 0.72, lean: 0.26, twist: 0.5, coil: 0.8 },
  thrust: { ms: 580, land: 0.58, lunge: 0.8, lean: 0.2, twist: 0.16, coil: 0.65 },
  butt: { ms: 620, land: 0.58, lunge: 1.05, lean: 0.55, twist: 0, coil: 0.55 },
  jab: { ms: 520, land: 0.6, lunge: 0.85, lean: 0.34, twist: 0.7, coil: 0.8 },
  ram: { ms: 760, land: 0.6, lunge: 1, lean: 0, twist: 0, coil: 0.6 },
  gun: { ms: 540, land: 0.6, lunge: -0.24, lean: -0.2, twist: 0, coil: 0 },
};
/** How far into the blow the body is: drawn back to -1, through to 1 as it lands, held there a moment, then home to 0. */
function blowAt(t, land) {
  const back = land * 0.72, held = land + 0.12;
  if (t < back) return -Math.sin((Math.PI / 2) * (t / back));
  if (t < land) return -1 + 2 * ((t - back) / (land - back)) ** 1.6;
  return t < held ? 1 : 1 - ease((t - held) / (1 - held));
}

/** How people take fright: each does one of these before running, by their number, so a crowd doesn't all do the same. */
const FRIGHTS = ['leap', 'spin', 'sit', 'stare'];

/** Animals stand on a plain hexagon, humans on a ring of four notched pieces, so the sides differ by shape too. */
function base(side) {
  if (side === 'fold') return new RingGeometry(0.66, 0.78, 6, 1, Math.PI / 2);
  const pieces = [0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2 + 0.22, b = a + Math.PI / 2 - 0.44, shape = new Shape();
    shape.absarc(0, 0, 0.74, a, b, false);
    shape.lineTo(Math.cos((a + b) / 2) * 0.5, Math.sin((a + b) / 2) * 0.5);
    return shape;
  });
  return new ShapeGeometry(pieces, 6);
}

/** A small padlock, shut and burning white. `open` goes from 0 to 1: the hoop lifts off and the light turns amber. */
function makeLock() {
  const root = new Group(), light = new MeshStandardMaterial({ color: '#000', emissive: COLD, emissiveIntensity: 3.4 });
  const hoop = new Mesh(new TorusGeometry(0.075, 0.026, 5, 10, Math.PI).translate(0.075, 0, 0), light);
  hoop.position.set(-0.075, 0.08, 0);
  root.add(new Mesh(new BoxGeometry(0.24, 0.18, 0.09), light), hoop);
  return { root, open(k) { hoop.rotation.z = k * 0.9; hoop.position.y = 0.08 + k * 0.05; light.emissive.set(COLD).lerp(light.color.clone().set(WARM), k); } };
}

const MOST = 40;
/** Draws the marks under everyone's feet: one mesh for each side's ready ones, and one for those who have had their turn. */
export function createRings(scene) {
  const looks = [];
  for (const [side, color] of [['fold', '#ffb347'], ['humans', '#ff5a3c']]) {
    for (const ready of [true, false]) {
      const paint = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(ready ? 1.3 : 0.3), opacity: ready ? 0.95 : 0.6, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
      const mesh = Object.assign(new InstancedMesh(base(side), paint, MOST), { renderOrder: 2, frustumCulled: false, count: 0 });
      scene.add(mesh);
      looks.push({ fold: side === 'fold', ready, mesh });
    }
  }
  return (actors) => {
    for (const { mesh } of looks) mesh.count = 0;
    for (const actor of actors) {
      if (!actor.root.visible || !actor.ring.visible) continue;
      const { mesh } = looks.find((l) => l.fold === (actor.side === 'fold') && l.ready === actor.ready);
      if (mesh.count === MOST) continue;
      actor.ring.updateWorldMatrix(true, false);
      mesh.setMatrixAt(mesh.count++, actor.ring.matrixWorld);
    }
    for (const { mesh } of looks) { mesh.visible = mesh.count > 0; mesh.instanceMatrix.needsUpdate = true; }
  };
}

export class Actor {
  constructor(kit, unit, side, tween) {
    this.id = unit.id;
    this.kind = unit.kind;
    this.side = side;
    this.tween = tween;
    this.wheels = unit.kind === 'tractor'; // It rolls, so nothing about it hops or leans.
    this.phase = [...unit.id].reduce((n, c) => n + c.charCodeAt(0), 0);
    this.root = new Group();
    this.lean = new Group();
    this.lean.rotation.order = 'YXZ'; // So that leaning is always forwards, whichever way they face.
    this.bow = { x: 0, z: 0, nod: 0, look: 0 }; // Added to the body and head, on top of breathing.
    this.root.add(this.lean);
    if (unit.kind === 'boxer') {
      const holder = place(kit.model('boxer'), 3.5, 0, 0, 0);
      holder.position.y = 0;
      const { update, hammer, swing, wardrobe, wear, parts } = poseBoxer(holder, kit);
      this.wardrobe = wardrobe;
      this.full = BOXER_FULL;
      this.dress = (stage, options) => { wear(stage, options); holder.scale.setScalar(BOXER_SIZE[stage]); this.height = 3.57 * BOXER_SIZE[stage]; this.crest = stage < 3 ? 0 : 0.75; };
      this.grasp = swing;
      this.breathe = update;
      this.parts = parts; // His body and head, for scenes. The rest of him is not worked like the others.
      this.arm = hammer;
      this.lean.add(holder);
    } else {
      const { holder, bones, tool } = kit.figure(FIGURE[unit.kind] ?? unit.kind, ['hand', 'navvy', 'latchkeeper', 'ram'].includes(unit.kind) ? SHADES[this.phase % SHADES.length] : undefined);
      this.bones = bones;
      this.arm = tool ?? bones.arm.add(new Group()).children.at(-1); // Some hold on to what they carry.
      if (AUGMENTS[unit.kind]) {
        this.wardrobe = new Wardrobe(kit, unit.kind, holder, { parts: AUGMENTS[unit.kind], flesh: fleshOf(unit.kind) });
        this.full = FULL;
        this.dress = (stage, options) => { this.wardrobe.wear(stage, options); holder.scale.setScalar(1 + stage * 0.025); };
      } else if (LIVERIES[unit.kind]) {
        this.wardrobe = new Livery(kit, unit.kind, holder, tool);
        this.full = 1;
        this.dress = (stage) => this.wardrobe.wear(stage);
      }
      this.lean.add(holder);
      this.height = HEIGHT[unit.kind] ?? 2.15;
      if (LOCK[unit.kind]) this.wearLock(holder, LOCK[unit.kind]);
    }
    this.rest = { position: this.arm.position.clone(), rotation: this.arm.rotation.clone(), parent: this.arm.parent };
    this.ring = new Object3D(); // Only says where the mark on the ground is. `createRings` draws them.
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.035;
    this.root.add(this.ring);
    this.turn = this.wanted = side === 'fold' ? Math.PI * 0.72 : Math.PI * 0.1;
    this.glow(true);
    this.wear(unit.form);
  }

  wearLock(holder, [bone, x, y, z]) {
    this.lock = makeLock();
    this.lock.root.position.set(x, y, z);
    holder.add(this.lock.root);
    holder.updateMatrixWorld(true);
    this.bones[bone].attach(this.lock.root); // So it goes where the graft goes.
  }

  /** In a scene after the battle, nobody's graft has hold of them, and nobody has to wear the iron that came with it. */
  wideAwake() { this.awake = true; this.lock?.open(1); if (this.lock) this.wear(0); }

  /** Puts a hero at a stage, from 0, a farm animal, up. `pack` is whatever rides on their back, which comes off to sit or lie down. */
  wear(stage = this.full, { pack = true } = {}) {
    if (!this.wardrobe) return;
    this.form = Math.min(stage, this.full);
    this.dress(this.form, { pack });
  }

  /** What a hero is made of, for a scene that puts it on: [{ stage, name, mesh, bone }]. wear() joins it all up again. */
  get pieces() { return this.wardrobe?.pieces ?? []; }

  /** What a hero can move by itself, such as Quill's wings or Boxer's two spare arms, by name: bones that rest at no turn. */
  get joints() { return this.wardrobe?.joints ?? {}; }

  /** The light in their iron, from 0 to 1. A little over 1 is a flare. */
  kindle(k) { this.wardrobe?.kindle(k); }

  /** Puts everything back where the rules say it is, with no movement. */
  snap(unit) {
    this.lying = this.awake = false;
    this.aloft = null;
    this.lock?.open(0);
    this.arm.visible = true;
    for (const joint of Object.values(this.joints)) joint.rotation.set(0, 0, 0);
    this.wear(unit.form);
    this.root.visible = !unit.out;
    this.lean.rotation.set(0, 0, 0);
    this.lean.position.set(0, 0, 0);
    this.lean.scale.setScalar(1);
    Object.assign(this.bow, { x: 0, z: 0, nod: 0, look: 0 });
    if (this.bones) { this.bones.arm.rotation.x = 0; this.bones.body.rotation.y = 0; }
    this.grasp?.(0);
    this.pickUpTool();
    this.step(0);
    this.ring.visible = true;
    this.stand(unit.cell);
  }

  stand(cell) {
    const { x, z } = spot(cell);
    this.root.position.set(x, floorAt(cell), z);
  }

  glow(ready) {
    this.ready = ready;
  }

  /** Whoever is in the treadwheel faces the way it turns. */
  face(angle) { if (this.kind === 'treadmarrow') this.wanted = Math.PI / 2; else if (angle !== null) this.wanted = angle; }
  faceTo(x, z) { this.face(Math.atan2(x - this.root.position.x, z - this.root.position.z)); }

  update(time, dt) {
    const off = ((this.wanted - this.turn + Math.PI * 3) % TURN) - Math.PI;
    this.turn += off * (1 - Math.exp(-dt / 90));
    this.lean.rotation.y = this.turn;
    this.breathe?.(time + this.phase);
    if (this.kind === 'treadmarrow' && !this.awake) this.step(time * 2.6);
    if (this.bones) {
      const { body, head } = this.bones, t = time + this.phase, { bow } = this;
      body.rotation.x = Math.sin(t * 1.7) * 0.012 + bow.x;
      body.rotation.z = Math.sin(t * 0.8) * 0.014 + bow.z;
      body.scale.setScalar(1 + Math.sin(t * 1.7) * 0.006);
      if (this.wheels) { this.bones.hips.rotation.z = Math.sin(t * 23) * 0.006; return; } // The engine is running.
      // Under a cold graft nobody looks round. They all look straight ahead.
      if (this.lock && !this.awake) head.rotation.set(0.12, 0, 0); else head.rotation.set(Math.sin(t * 0.75) * 0.03, Math.sin(t * 0.43) * 0.18, 0);
      head.rotation.x += bow.nod;
      head.rotation.y += bow.look;
    }
  }

  /** Swings the legs. A whole turn is two steps. */
  step(angle, reach = 1) {
    if (!this.bones) return;
    const far = Math.sin(angle) * (STRIDE[this.kind] ?? 0.55) * reach;
    this.bones.legL.rotation.x = far;
    this.bones.legR.rotation.x = -far;
  }

  /** Walks through a list of [x, y, z] points. `reach` stretches the stride, `sway` rolls the body, and `onStep` hears each footfall. */
  async walk(points, { pace = 190, hop = 0.16, look = true, reach = 1, sway = 0, onStep = null } = {}) {
    for (const [i, [x, y, z]] of points.entries()) {
      const from = this.root.position.clone();
      const far = Math.hypot(x - from.x, z - from.z);
      if (far < 0.01) continue;
      if (look) this.faceTo(x, z);
      await this.tween((pace * far) / 1.73, (t) => {
        this.root.position.set(from.x + (x - from.x) * t, from.y + (y - from.y) * ease(t) + arc(t) * (this.wheels ? 0.03 : hop), from.z + (z - from.z) * t);
        this.lean.rotation.x = this.wheels ? 0 : arc(t) * 0.12;
        if (sway) this.lean.rotation.z = Math.sin(Math.PI * (i + t)) * sway;
        this.step(Math.PI * (i + t), reach);
      });
      onStep?.(x, z, i);
    }
    if (sway) this.lean.rotation.z = 0;
    this.step(0);
  }

  /**
   * Swings, butts, stabs or fires. Resolves at the moment it lands; the follow-through carries on.
   * `move` is one of BODY, and `power` makes all of it bigger. styleOf() in blows.js says which move is whose.
   * `onSwing` is told the milliseconds left before it lands, as the weapon starts to come through.
   */
  strike(far, { move = null, power = 1, onSwing = null } = {}) {
    const name = move ?? (['quill', 'fowler', 'marrow', 'treadmarrow'].includes(this.kind) ? 'gun' : this.kind === 'boxer' ? 'slam' : this.wheels ? 'ram' : 'swing');
    const { ms, land, lunge, lean, twist, coil } = BODY[name], gun = name === 'gun';
    const go = (far && !gun ? 0.2 : lunge) * Math.min(1.25, power);
    return new Promise((landed) => {
      let hit = false, swung = false;
      this.tween(ms, (t) => {
        const s = blowAt(t, land), k = s < 0 ? s * coil : s;
        // A gun does nothing on the way back: it kicks when it fires.
        const push = gun ? Math.max(0, s) * go : k * (s < 0 ? 0.42 : go);
        this.lean.position.set(Math.sin(this.turn) * push, s < 0 ? s * 0.07 * coil : 0, Math.cos(this.turn) * push);
        this.lean.rotation.x = gun ? Math.max(0, s) * lean : k * lean;
        const squash = s < 0 ? s * 0.05 * coil : 0;
        this.lean.scale.set(1 - squash * 0.6, 1 + squash, 1 - squash * 0.6);
        if (this.bones) {
          const [back, down] = REACH[this.kind] ?? [0, 0];
          this.bones.arm.rotation.x = (s < 0 ? -back * s * 1.35 : down * s * 1.1);
          this.bones.body.rotation.y = -k * twist;
          this.bow.x = name === 'butt' ? k * 0.45 : name === 'thrust' ? k * 0.16 : 0;
          this.bow.nod = name === 'butt' ? k * 0.5 : 0;
          if (!gun && !this.wheels) this.step(s * (Math.PI / 2), 1.3); // One foot goes in with the blow.
        }
        if (this.kind === 'boxer') this.overhead(s, t < land);
        else if (this.kind === 'gateman') this.arm.position.z = this.rest.position.z + k * 0.4;
        if (!swung && t >= land * 0.72) { swung = true; onSwing?.((land - t) * ms); }
        if (t >= land && !hit) { hit = true; landed(); }
      }).then(() => {
        this.pickUpTool();
        this.lean.position.set(0, 0, 0);
        this.lean.rotation.x = 0;
        this.lean.scale.setScalar(1);
        this.bow.x = this.bow.nod = 0;
        this.grasp?.(0);
        if (this.bones) { this.bones.arm.rotation.x = this.bones.body.rotation.y = 0; this.step(0); }
      });
    });
  }

  /** Boxer takes the hammer in both hands, back over his shoulder, and down. `s` goes from -1, right back, to 1, down on the ground. */
  overhead(s, coming) {
    const { position, rotation } = this.rest, up = coming ? clamp(-s) : 0, down = coming && s < 0 ? 0 : clamp(s);
    const early = coming && s < 0 ? up : 1, k = Math.max(up, down);
    // The foot of the shaft: by his side, up at his chest, then low in front of him.
    const at = (home, high, low) => (coming ? (s < 0 ? home + (high - home) * up : high + (low - high) * s) : home + (low - home) * down);
    this.arm.position.set(at(position.x, 0.1, 0.05), at(position.y, 2.05, 1.05), at(position.z, 0.85, 0.55));
    this.arm.rotation.set(at(rotation.x, -1.15, 1.72), at(rotation.y, 0, 0), at(rotation.z, 0, 0));
    this.grasp(coming ? early : k, coming && s < 0 ? -0.16 * up : 0.34 * down);
  }

  /** Takes a blow from the given place: thrown back, bent over it, then steady again. */
  flinch(fromX, fromZ, power = 1) {
    const angle = Math.atan2(this.root.position.x - fromX, this.root.position.z - fromZ);
    // Bend away from the blow, whichever way they were facing.
    const back = Math.cos(angle - this.turn), across = Math.sin(angle - this.turn), side = this.phase % 2 ? 1 : -1;
    return this.tween(420, (t) => {
      const k = t < 0.16 ? Math.sin((Math.PI / 2) * (t / 0.16)) : (1 - ease((t - 0.16) / 0.84)), sway = Math.sin(t * 17) * (1 - t) * 0.09 * power;
      this.lean.position.set(Math.sin(angle) * k * 0.34 * power, 0, Math.cos(angle) * k * 0.34 * power);
      if (this.wheels) { this.lean.rotation.z = sway; return; }
      this.lean.rotation.x = back * k * 0.3 * power;
      this.lean.rotation.z = -across * k * 0.3 * power + sway;
      this.lean.scale.y = 1 - k * 0.07 * power;
      this.bow.nod = k * 0.45 * power;
      this.bow.z = side * k * 0.16 * power;
      this.step(side * k * 1.2, 0.9);
    }).then(() => { this.lean.position.set(0, 0, 0); this.lean.rotation.x = this.lean.rotation.z = 0; this.lean.scale.setScalar(1); this.bow.nod = this.bow.z = 0; this.step(0); });
  }

  /**
   * Knocked clean off their feet: up, over backwards as many times as `spins`, and down on their feet again a little way off.
   * `aloft` is there until they land, so that whatever they do next waits for it.
   */
  launch(fromX, fromZ, { high = 1.4, spins = 1, far = 0.6, ms = 620, landed = () => {} } = {}) {
    const from = this.root.position.clone(), angle = Math.atan2(from.x - fromX, from.z - fromZ), middle = this.height * 0.45;
    const over = spins * TURN * (Math.cos(angle - this.turn) > 0 ? 1 : -1);
    this.ring.visible = false;
    return this.aloft = this.tween(ms, (t) => {
      const a = over * (1 - (1 - t) ** 1.6), ahead = -middle * Math.sin(a);
      this.root.position.set(from.x + Math.sin(angle) * far * t, from.y, from.z + Math.cos(angle) * far * t);
      this.lean.rotation.x = a;
      this.lean.position.set(Math.sin(this.turn) * ahead, arc(t ** 0.85) * high + middle * (1 - Math.cos(a)), Math.cos(this.turn) * ahead);
      if (this.bones) { this.bones.arm.rotation.x = -2.2 * arc(t); this.step(t * 15, 1.5); }
    }).then(() => {
      this.lean.rotation.x = 0;
      this.lean.position.set(0, 0, 0);
      if (this.bones) { this.bones.arm.rotation.x = 0; this.step(0); }
      landed(this.root.position);
      return this.tween(130, (t) => { this.lean.scale.y = 1 - arc(t) * 0.22; });
    }).then(() => { this.lean.scale.setScalar(1); this.aloft = null; });
  }

  shake() {
    return this.tween(380, (t) => { this.lean.position.x = Math.sin(t * 46) * 0.07 * (1 - t); });
  }

  bounce(high = 0.35) {
    if (this.lying) return Promise.resolve();
    return this.tween(420, (t) => { this.lean.position.y = arc(t) * high; });
  }

  /** What they were holding goes up in the air, comes down spinning, and bounces. */
  fling(scene, puff) {
    const { arm } = this;
    scene.attach(arm);
    const from = arm.position.clone(), tilt = arm.rotation.clone(), out = this.turn + 1.9, floor = 0.26;
    const fly = (ms, y0, high, far0, far1, spin0, spin1) => this.tween(ms, (t) => {
      const far = far0 + (far1 - far0) * t;
      arm.position.set(from.x + Math.sin(out) * far, y0 + (floor - y0) * t * t + arc(t) * high, from.z + Math.cos(out) * far);
      arm.rotation.set(tilt.x + spin0 + (spin1 - spin0) * t, tilt.y + (spin0 + (spin1 - spin0) * t) * 0.4, tilt.z);
    });
    fly(620, from.y, 1.5, 0, 0.9, 0, Math.PI * 2 + 0.9).then(() => { puff(arm.position.x, arm.position.z, 3); return fly(260, floor, 0.28, 0.9, 1.15, Math.PI * 2 + 0.9, Math.PI * 2 + 1.45); });
  }

  /** The moment before running. See FRIGHTS. */
  async fright(way, puff) {
    const { x, z } = this.root.position, { bones, bow } = this;
    const hands = (k) => { bones.arm.rotation.x = -2.5 * k; };
    if (way === 'sit') { // Knocked onto his backside, and up again in a scramble.
      await this.tween(230, (t) => { this.lean.rotation.x = -0.75 * ease(t); this.lean.position.y = arc(t) * 0.3 - 0.5 * ease(t); this.step(-1.5 * t, 2); hands(t); });
      puff(x, z, 5);
      await this.tween(240, (t) => { bow.look = Math.sin(t * 14) * 0.5; this.step(Math.PI / 2 + t * 9, 1.6); });
      await this.tween(170, (t) => { this.lean.rotation.x = -0.75 + 1.15 * ease(t); this.lean.position.y = -0.5 * (1 - ease(t)); });
    } else if (way === 'spin') { // Turned right round by it, and away.
      const from = this.turn;
      await this.tween(430, (t) => { this.turn = this.wanted = from + ease(t) * Math.PI * 3; this.lean.position.y = arc(t) * 0.35; this.lean.rotation.z = arc(t) * 0.3; hands(t); });
      puff(x, z, 4);
    } else if (way === 'stare') { // Looks at his empty hands. Looks up.
      await this.tween(300, (t) => { bow.nod = 0.5 * arc(t); bones.arm.rotation.x = -1 * ease(t); });
      await this.tween(240, (t) => { bow.nod = -0.3 * ease(t); this.lean.position.y = arc(t) * 0.55; this.lean.scale.y = 1 + arc(t) * 0.12; hands(0.4 + 0.6 * t); });
      puff(x, z, 4);
    } else { // Straight up, legs going before they touch the ground.
      await this.tween(400, (t) => { this.lean.position.y = arc(t) * 0.85; this.step(t * Math.PI * 5, 1.7); hands(ease(t)); this.lean.scale.y = 1 + arc(t) * 0.1; });
      puff(x, z, 6);
    }
    this.lean.position.set(0, 0, 0);
    this.lean.rotation.x = this.lean.rotation.z = bow.nod = 0;
    this.lean.scale.setScalar(1);
  }

  /** Lets go of the tool, takes fright and leaves by the given points, arms up, looking back. `puff(x, z, count)` raises dust. */
  async runAway(points, scene, wall = null, puff = () => {}) {
    this.ring.visible = false;
    this.fling(scene, puff);
    const calmly = wall !== null, turn = this.phase % FRIGHTS.length; // The Squire keeps what dignity he can.
    if (calmly) await this.tween(260, (t) => { this.lean.position.y = arc(t) * 0.5; });
    else await this.fright(FRIGHTS[turn], puff);
    const { bones, bow } = this, out = points.slice(0, wall ?? points.length);
    if (calmly) await this.walk(out, { pace: 135, hop: 0.24 });
    else {
      let going = true;
      // The arm waves and the head keeps turning to see who is coming, for as long as they run.
      const flail = () => this.tween(900, (t) => {
        if (!going) return;
        bones.arm.rotation.x = -2.5 + Math.sin(t * Math.PI * 8) * 0.45;
        bow.x = 0.16;
        bow.look = (turn % 2 ? 1 : -1) * Math.sin(Math.PI * clamp(t * 2.4 - 0.5)) * 1.25;
      }).then(() => { if (going) flail(); });
      flail();
      const run = { pace: 118, hop: 0.26, reach: 1.55, sway: 0.13, onStep: (x, z) => puff(x, z, 2) };
      // Now and then somebody trips over his own feet.
      const trips = this.phase % 3 === 1 && out.length > 3 ? 2 : 0;
      await this.walk(out.slice(0, trips), run);
      if (trips) {
        await this.tween(190, (t) => { this.lean.rotation.x = 1.25 * t * t; this.lean.position.y = arc(t) * 0.35; });
        puff(this.root.position.x, this.root.position.z, 7);
        await this.tween(170, (t) => { this.lean.position.y = arc(t) * 0.14; });
        await this.tween(210, (t) => { this.lean.rotation.x = 1.25 * (1 - ease(t)); this.step(t * 8, 1.5); });
      }
      await this.walk(out.slice(trips), run);
      going = false;
      bow.x = bow.look = 0;
    }
    if (wall !== null) {
      // The Squire stops to look back at his house, and bows his head to it.
      this.face(Math.PI * 1.15);
      await this.tween(1100, (t) => { this.bones.body.rotation.x = arc(t) * 0.5; this.bones.head.rotation.x = arc(t) * 0.35; });
      await this.walk(points.slice(wall), { pace: 150, hop: 0.24 });
    }
    this.root.visible = false;
  }

  /** The graft lets go: the lock opens, they shake themselves, look round, and walk home. Nobody vanishes. */
  async wakeUp(points, stay = false) {
    this.ring.visible = false;
    const from = this.lean.position.y;
    await this.tween(620, (t) => { this.lock?.open(ease(t)); this.lean.position.y = from - arc(t) * 0.12; this.lean.rotation.x = arc(t) * 0.16; });
    this.awake = true;
    await this.tween(520, (t) => { this.lean.rotation.z = Math.sin(t * 26) * 0.09 * (1 - t); });
    this.lean.rotation.z = 0;
    await this.tween(420, () => {});
    if (stay) return;
    await this.walk(points, { pace: 250, hop: 0.08 });
    this.root.visible = false;
  }

  /** A tractor lets off its steam, sags on its springs and is gone. Its driver runs for himself: see the stage. */
  async stop() {
    this.ring.visible = false;
    await this.tween(700, (t) => { this.lean.rotation.z = Math.sin(t * 40) * 0.05 * (1 - t); this.lean.position.y = -0.16 * ease(t); });
    await this.tween(900, () => {});
    await this.tween(500, (t) => { this.lean.scale.setScalar(Math.max(0.001, 1 - ease(t))); });
    this.root.visible = false;
  }

  /** Falls, and is gone from the board: the others carry them to the barn. */
  async fall(landed = () => {}) {
    this.ring.visible = false;
    const side = this.phase % 2 ? 1 : -1;
    // Down on one knee, tries to hold on, then over.
    await this.tween(260, (t) => { const k = ease(t); this.lean.position.y = -0.16 * k; this.lean.rotation.x = 0.24 * k; this.bow.nod = 0.4 * k; });
    await this.tween(170, (t) => { this.lean.rotation.z = Math.sin(t * Math.PI) * -0.07 * side; });
    await this.tween(300, (t) => { this.lean.rotation.z = side * 1.45 * t * t; this.lean.rotation.x = 0.24 * (1 - t); this.lean.position.y = -0.16 + 0.24 * t; });
    landed();
    await this.tween(190, (t) => { this.lean.rotation.z = side * (1.45 - arc(t) * 0.12); });
    await this.tween(560, () => {});
    await this.tween(500, (t) => { this.lean.scale.setScalar(Math.max(0.001, 1 - ease(t))); });
    this.root.visible = false;
  }

  /** Sits down on the edge of a step, for a scene that looks at their back. The step hides their legs. */
  sit(ms = 0) {
    this.arm.visible = this.ring.visible = false;
    this.wear(this.form, { pack: false });
    this.lying = true;
    const low = -this.height * 0.36;
    if (!ms) { this.lean.position.y = low; return Promise.resolve(); }
    return this.tween(ms, (t) => { this.lean.position.y = low * ease(t); });
  }

  /** Lies down on one side, for scenes. */
  lie() {
    this.lying = true;
    this.lean.rotation.z = 1.42;
    this.lean.position.set(1.3, 0.38, 0);
    this.arm.visible = false; // The hammer is put away.
    this.wear(this.form, { pack: false });
  }

  /** Straw has nothing to run away with, so it drops where it stood. */
  async heap() {
    this.ring.visible = false;
    await this.tween(420, (t) => { const k = ease(t); this.lean.scale.set(1 + k * 0.5, 1 - k * 0.86, 1 + k * 0.5); this.lean.rotation.z = k * 0.2; });
    await this.tween(500, () => {});
    await this.tween(300, (t) => { this.lean.scale.y = 0.14 * (1 - t) + 0.001; });
    this.root.visible = false;
  }

  /** Comes up out of the ground, or down from a height when `from` is above it. */
  rise(from = -2.2) {
    this.root.visible = true;
    return this.tween(620, (t) => { this.lean.position.y = from * (1 - ease(t)); });
  }

  pickUpTool() {
    const { position, rotation, parent } = this.rest;
    if (this.arm.parent !== parent) { parent.add(this.arm); this.arm.scale.setScalar(1); }
    this.arm.position.copy(position);
    this.arm.rotation.copy(rotation);
  }
}

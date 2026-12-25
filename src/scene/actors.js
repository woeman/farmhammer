// The people and animals on the board: how they stand, walk, swing, flinch, run and fall.
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, RingGeometry, ShapeGeometry, Shape, TorusGeometry } from '../../vendor/three.js';
import { spot } from '../battle/hex.js';
import { floorAt, place } from './yard.js';
import { poseBoxer } from './boxer.js';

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
const COLD = '#cfe0ff', WARM = '#ffb04a';
/** Hired Hands wear what they have. */
const SHADES = ['#ffffff', '#c9d2e6', '#e8c9a0', '#b9c4a4'];
const TURN = Math.PI * 2;
const ease = (t) => t * t * (3 - 2 * t);
const arc = (t) => Math.sin(Math.PI * t);
/** Rises to 1 slowly, then snaps through: wind up, strike, settle. */
const swing = (t) => (t < 0.45 ? -0.55 * ease(t / 0.45) : t < 0.62 ? -0.55 + 1.55 * ((t - 0.45) / 0.17) : 1 - ease((t - 0.62) / 0.38));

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
    this.root.add(this.lean);
    if (unit.kind === 'boxer') {
      const holder = place(kit.model('boxer'), 3.5, 0, 0, 0);
      holder.position.y = 0;
      const { update, hammer, parts } = poseBoxer(holder, kit);
      holder.scale.setScalar(0.84);
      this.breathe = update;
      this.parts = parts; // His body and head, for scenes. The rest of him is not worked like the others.
      this.arm = hammer;
      this.lean.add(holder);
      this.height = 3;
    } else {
      const { holder, bones, tool } = kit.figure(FIGURE[unit.kind] ?? unit.kind, ['hand', 'navvy', 'latchkeeper', 'ram'].includes(unit.kind) ? SHADES[this.phase % SHADES.length] : undefined);
      this.bones = bones;
      this.arm = tool ?? bones.arm.add(new Group()).children.at(-1); // Some hold on to what they carry.
      this.lean.add(holder);
      this.height = HEIGHT[unit.kind] ?? 2.15;
      if (LOCK[unit.kind]) this.wearLock(holder, LOCK[unit.kind]);
    }
    this.rest = { position: this.arm.position.clone(), rotation: this.arm.rotation.clone(), parent: this.arm.parent };
    this.ring = new Mesh(base(side), new MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }));
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.035;
    this.ring.renderOrder = 2;
    this.root.add(this.ring);
    this.turn = this.wanted = side === 'fold' ? Math.PI * 0.72 : Math.PI * 0.1;
    this.glow(true);
  }

  wearLock(holder, [bone, x, y, z]) {
    this.lock = makeLock();
    this.lock.root.position.set(x, y, z);
    holder.add(this.lock.root);
    holder.updateMatrixWorld(true);
    this.bones[bone].attach(this.lock.root); // So it goes where the graft goes.
  }

  /** In a scene after the battle, nobody's graft has hold of them. */
  wideAwake() { this.awake = true; this.lock?.open(1); }

  /** Puts everything back where the rules say it is, with no movement. */
  snap(unit) {
    this.lying = this.awake = false;
    this.lock?.open(0);
    this.arm.visible = true;
    this.root.visible = !unit.out;
    this.lean.rotation.set(0, 0, 0);
    this.lean.position.set(0, 0, 0);
    this.lean.scale.setScalar(1);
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
    this.ring.material.color.set(this.side === 'fold' ? '#ffb347' : '#ff5a3c').multiplyScalar(ready ? 1.3 : 0.3);
    this.ring.material.opacity = ready ? 0.95 : 0.6;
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
      const { body, head } = this.bones, t = time + this.phase;
      body.rotation.x = Math.sin(t * 1.7) * 0.012;
      body.rotation.z = Math.sin(t * 0.8) * 0.014;
      body.scale.setScalar(1 + Math.sin(t * 1.7) * 0.006);
      if (this.wheels) { this.bones.hips.rotation.z = Math.sin(t * 23) * 0.006; return; } // The engine is running.
      // Under a cold graft nobody looks round. They all look straight ahead.
      if (this.lock && !this.awake) head.rotation.set(0.12, 0, 0); else head.rotation.set(Math.sin(t * 0.75) * 0.03, Math.sin(t * 0.43) * 0.18, 0);
    }
  }

  /** Swings the legs. A whole turn is two steps. */
  step(angle) {
    if (!this.bones) return;
    const far = Math.sin(angle) * (STRIDE[this.kind] ?? 0.55);
    this.bones.legL.rotation.x = far;
    this.bones.legR.rotation.x = -far;
  }

  /** Walks through a list of [x, y, z] points. */
  async walk(points, { pace = 190, hop = 0.16, look = true } = {}) {
    for (const [i, [x, y, z]] of points.entries()) {
      const from = this.root.position.clone();
      const far = Math.hypot(x - from.x, z - from.z);
      if (far < 0.01) continue;
      if (look) this.faceTo(x, z);
      await this.tween((pace * far) / 1.73, (t) => {
        this.root.position.set(from.x + (x - from.x) * t, from.y + (y - from.y) * ease(t) + arc(t) * (this.wheels ? 0.03 : hop), from.z + (z - from.z) * t);
        this.lean.rotation.x = this.wheels ? 0 : arc(t) * 0.12;
        this.step(Math.PI * (i + t));
      });
    }
    this.step(0);
  }

  /** Swings, stabs or fires. Resolves at the moment it lands; the follow-through carries on. */
  strike(far) {
    const gun = ['quill', 'fowler', 'marrow', 'treadmarrow'].includes(this.kind);
    const shove = far ? (gun ? -0.14 : 0.16) : 0.55;
    return new Promise((landed) => {
      let hit = false;
      this.tween(gun ? 460 : 560, (t) => {
        const s = swing(t);
        const push = s * shove;
        this.lean.position.set(Math.sin(this.turn) * push, 0, Math.cos(this.turn) * push);
        this.lean.rotation.x = gun ? -Math.max(0, s) * 0.1 : s * 0.22;
        if (this.bones) {
          const [back, down] = REACH[this.kind] ?? [0, 0];
          this.bones.arm.rotation.x = s < 0 ? (back * s) / -0.55 : down * s;
          this.bones.body.rotation.y = gun ? 0 : s * 0.3;
        }
        if (this.kind === 'boxer') { this.arm.position.y = Math.max(0, -s) * 1.1 + Math.max(0, s) * 0.25; this.arm.rotation.x = this.rest.rotation.x + s * 0.95; }
        else if (this.kind === 'gateman') this.arm.position.z = this.rest.position.z + s * 0.32;
        if (t >= 0.6 && !hit) { hit = true; landed(); }
      }).then(() => { this.pickUpTool(); this.lean.position.set(0, 0, 0); this.lean.rotation.x = 0; if (this.bones) this.bones.arm.rotation.x = this.bones.body.rotation.y = 0; });
    });
  }

  flinch(fromX, fromZ, power = 1) {
    const angle = Math.atan2(this.root.position.x - fromX, this.root.position.z - fromZ);
    return this.tween(300, (t) => {
      const k = arc(Math.min(1, t * 1.05)) * 0.24 * power;
      this.lean.position.set(Math.sin(angle) * k, 0, Math.cos(angle) * k);
      this.lean.rotation.z = Math.sin(t * 22) * 0.1 * (1 - t) * power;
    });
  }

  shake() {
    return this.tween(380, (t) => { this.lean.position.x = Math.sin(t * 46) * 0.07 * (1 - t); });
  }

  bounce(high = 0.35) {
    if (this.lying) return Promise.resolve();
    return this.tween(420, (t) => { this.lean.position.y = arc(t) * high; });
  }

  /** Lets go of the tool, throws both hands up and leaves by the given points. */
  async runAway(points, scene, wall = null) {
    this.ring.visible = false;
    const { arm } = this;
    scene.attach(arm);
    const from = arm.position.clone(), tilt = arm.rotation.clone();
    this.tween(420, (t) => {
      arm.position.set(from.x + 0.35 * t, from.y + arc(t) * 0.5 - (from.y - 0.26) * t * t, from.z + 0.25 * t);
      arm.rotation.set(tilt.x + 1.45 * t, tilt.y + t, tilt.z + 0.3 * t);
    });
    await this.tween(260, (t) => { this.lean.position.y = arc(t) * 0.5; });
    await this.walk(points.slice(0, wall ?? points.length), { pace: 135, hop: 0.24 });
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
  async fall() {
    this.ring.visible = false;
    await this.tween(520, (t) => { this.lean.rotation.z = ease(t) * 1.45; this.lean.position.y = arc(t) * 0.2; });
    await this.tween(700, () => {});
    await this.tween(500, (t) => { this.lean.scale.setScalar(Math.max(0.001, 1 - ease(t))); });
    this.root.visible = false;
  }

  /** Sits down on the edge of a step, for a scene that looks at their back. The step hides their legs. */
  sit(ms = 0) {
    this.arm.visible = this.ring.visible = false;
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

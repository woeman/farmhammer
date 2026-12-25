// The Thunderplough in 3D: how it walks, ploughs, tolls and chokes, and the chains on its legs.
import { BoxGeometry, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Mesh, MeshStandardMaterial, TorusGeometry, Vector3, mergeGeometries } from '../../vendor/three.js';
import { spot } from '../battle/hex.js';
import { heading } from '../battle/machine.js';
import { pared } from './body.js';
import { ploughShape } from './cathedral.js';
import { COLD_FIRE, FIRE, relicOf } from './forge.js';
import { indexOf, lightShadow, thin } from './levels.js';
import { place } from './yard.js';

const HEIGHT = 4.5;
const TURN = Math.PI * 2;
const LINKS = 9;
const ease = (t) => t * t * (3 - 2 * t);
/** Where chains hook on, in the machine's own space. */
const LEGS = [[1.35, 0.7, 0.95], [-1.35, 0.7, 0.95], [1.35, 0.7, -1.6], [-1.35, 0.7, -1.6]];

export class Plough {
  constructor(kit, tween, effects) {
    this.tween = tween;
    this.effects = effects;
    this.root = new Group();
    this.sway = new Group();
    this.root.add(this.sway);
    const holder = place(kit.model('engine'), HEIGHT, 0, 0, 0);
    holder.position.y = 0;
    this.sway.add(holder);
    this.stride = { value: 0 }; // How far through a pace the legs are, in radians.
    this.step = { value: 0 };   // How big the paces are, from 0 to 1.
    holder.traverse((node) => { if (node.isMesh) { this.body = node; this.walkLegs(node); } });
    this.wearCathedral(kit, holder);
    this.glow = this.body.material.emissiveIntensity;
    this.warm = this.body.material.emissive.getHex();
    this.cold = false;
    this.heat = 0;
    this.turn = this.wanted = Math.PI;
    this.root.visible = false;
    this.chains = new Map();
    this.steel = new MeshStandardMaterial({ color: '#c3cbd8', roughness: 0.35, metalness: 0.7, emissive: '#5f6f9a', emissiveIntensity: 0.5 });
  }

  /** The iron it carries is drawn in the model's own units, so that the plates on its legs swing with them. */
  wearCathedral(kit, holder) {
    this.lit = { value: 1 };
    this.fire = { value: FIRE };
    holder.updateMatrixWorld(true);
    const into = new Matrix4().copy(this.body.matrixWorld).invert().multiply(holder.matrixWorld);
    const shapes = {}, unit = 1 / new Vector3().setFromMatrixScale(this.body.matrixWorld).x;
    this.shape = (near) => shapes[near] ??= lightShadow(ploughShape(near).clone().applyMatrix4(into), 0.3 * unit);
    // From across the field, both it and what it carries are simpler.
    const whole = this.body.geometry, plain = new BufferGeometry(), index = indexOf(whole, true);
    for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) { // The file squeezes its numbers, and has each point once.
      const from = whole.attributes[name];
      plain.setAttribute(name, new Float32BufferAttribute(Float32Array.from({ length: index.length * size }, (_, i) => from.getComponent(index[Math.floor(i / size)], i % size)), size));
    }
    const simple = lightShadow(pared(plain, 0.09 * unit), 0.3 * unit);
    this.hull = (near) => (near ? whole : simple);
    this.body.geometry = simple;
    this.iron = new Mesh(this.shape(false), relicOf(kit, this.lit, this.fire));
    this.iron.castShadow = this.iron.receiveShadow = true;
    this.iron.frustumCulled = false;
    this.walkLegs(this.iron);
    thin(this.iron);
    this.body.add(this.iron);
  }

  /** Every rivet for a camera that has come close. */
  look(near) {
    if (near === Boolean(this.near)) return;
    this.near = near;
    this.iron.geometry = this.shape(near);
    this.body.geometry = this.hull(near);
  }

  /** The model is one piece, so the legs swing in the vertex shader: opposite corners step together. */
  walkLegs(mesh) {
    const bend = `
      float low = smoothstep(0.05, -0.75, transformed.y) * step(0.24, abs(transformed.x)) * step(transformed.z, 0.6);
      float beat = stride + (transformed.x * (transformed.z + 0.12) > 0.0 ? 0.0 : 3.14159);
      transformed.z += sin(beat) * 0.2 * low * pace;
      transformed.y += max(0.0, cos(beat)) * 0.17 * low * pace;`;
    const { onBeforeCompile: before, customProgramCacheKey: key } = mesh.material, name = key.call(mesh.material);
    const add = (shader, renderer) => {
      before.call(mesh.material, shader, renderer);
      shader.uniforms.stride = this.stride;
      shader.uniforms.pace = this.step;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nuniform float stride, pace;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${bend}`);
    };
    mesh.material.onBeforeCompile = add;
    mesh.material.customProgramCacheKey = () => `plough ${name}`;
  }

  /** Puts it where the rules say, with no movement. */
  /** `taken` is { cell } when somebody else has it. */
  snap(state, taken = null) {
    const at = state.machine ?? taken;
    this.root.visible = Boolean(at);
    for (const id of [...this.chains.keys()]) this.unhook(id);
    this.step.value = 0;
    this.sway.position.set(0, 0, 0);
    this.sway.rotation.set(0, 0, 0);
    if (!at) return;
    const { x, z } = spot(at.cell);
    this.root.position.set(x, 0.16, z);
    this.face(at.direction);
    this.turn = this.wanted;
  }

  face(direction) {
    if (direction === null || direction === undefined) { this.wanted = Math.PI; return; }
    const { x, z } = heading(direction);
    this.wanted = Math.atan2(x, z);
  }

  faceNow(direction) {
    this.face(direction);
    const from = this.turn, off = ((this.wanted - from + Math.PI * 3) % TURN) - Math.PI;
    if (Math.abs(off) < 0.02) return Promise.resolve();
    this.step.value = 0.6;
    return this.tween(180 + 260 * Math.abs(off), (t) => { this.turn = from + off * ease(t); this.stride.value = t * 6; }).then(() => { this.step.value = 0; this.turn = this.wanted; });
  }

  update(time, { choked, strain, cold = false }) {
    if (cold !== this.cold) { this.cold = cold; this.body.material.emissive.set(cold ? '#b4ccff' : this.warm); this.fire.value = cold ? COLD_FIRE : FIRE; }
    this.sway.rotation.y = this.turn;
    this.sway.position.y = choked ? -0.12 : Math.sin(time * 1.6) * 0.025;
    const want = choked ? 0.12 : 0.8 + strain * 0.16;
    this.heat += (want - this.heat) * 0.08;
    this.body.material.emissiveIntensity = this.glow * this.heat * (cold ? 2.4 : 1) * (1 + 0.15 * Math.sin(time * (5 + strain)) * Math.sin(time * 2.3));
    this.lit.value = this.heat * (1 + 0.12 * Math.sin(time * 2.3));
    for (const chain of this.chains.values()) this.hang(chain);
  }

  /** Rocks back on its heels before it goes. */
  brace(ms = 320) {
    const back = new Vector3(-Math.sin(this.turn), 0, -Math.cos(this.turn));
    return this.tween(ms, (t) => { const k = ease(t); this.sway.position.set(back.x * 0.5 * k, 0, back.z * 0.5 * k); this.sway.rotation.order = 'YXZ'; this.sway.rotation.x = -0.09 * k; });
  }

  /** Walks from hex to hex. `pace` can be a function of how many it has done. `onStep` hears about each one as the machine reaches it, and `onMove` all the way. */
  async walk(cells, { pace = 520, onStep = () => {}, onMove = () => {} } = {}) {
    this.step.value = 1;
    const { x: heldX, z: heldZ } = this.sway.position;
    for (const [i, cell] of cells.entries()) {
      const from = this.root.position.clone(), { x, z } = spot(cell), beat = this.stride.value;
      await this.tween(typeof pace === 'function' ? pace(i) : pace, (t) => {
        this.root.position.x = from.x + (x - from.x) * t;
        this.root.position.z = from.z + (z - from.z) * t;
        this.stride.value = beat + t * Math.PI;
        this.sway.rotation.z = Math.sin(this.stride.value) * 0.035;
        this.sway.position.y = Math.abs(Math.sin(this.stride.value)) * 0.09;
        if (!i) { const k = Math.max(0, 1 - t * 2.5); this.sway.position.x = heldX * k; this.sway.position.z = heldZ * k; }
        this.sway.rotation.x = 0.07 * Math.min(1, i + t); // Leaning into it.
        onMove(t, i);
      });
      onStep(cell, i);
    }
    this.step.value = 0;
    this.sway.rotation.x = this.sway.rotation.z = 0;
    this.sway.position.x = this.sway.position.z = 0;
  }

  /** Rocks on its feet, for a lever or a hit. */
  jolt(size = 1, ms = 420) {
    return this.tween(ms, (t) => { this.sway.rotation.x = Math.sin(t * 20) * 0.045 * size * (1 - t); this.sway.rotation.z = Math.sin(t * 27) * 0.035 * size * (1 - t); });
  }

  /** A point on the machine, in the scene's space. */
  point(x, y, z) { return this.sway.localToWorld(new Vector3(x, y, z)); }

  /* ---------- Chains ---------- */

  hook(id, man) {
    if (this.chains.has(id)) return;
    const links = [];
    for (let i = 0; i < LINKS; i++) {
      const link = new TorusGeometry(0.13, 0.042, 5, 8).scale(1.5, 1, 1).rotateY(Math.PI / 2);
      links.push(link.rotateZ(i % 2 ? Math.PI / 2 : 0).translate(0, 0, (i + 0.5) / LINKS));
    }
    // Squash each link along the chain, so a chain one unit long can be stretched to fit.
    const mesh = new Mesh(mergeGeometries(links.map((g, i) => { const p = g.attributes.position, mid = (i + 0.5) / LINKS; for (let k = 0; k < p.count; k++) p.setZ(k, mid + (p.getZ(k) - mid) * 0.34); return g; })), this.steel);
    const shackle = new Mesh(new BoxGeometry(0.34, 0.3, 0.34), this.steel);
    mesh.frustumCulled = shackle.frustumCulled = false;
    this.root.parent.add(mesh, shackle);
    const at = man.root.position;
    const leg = LEGS.map((l) => this.point(...l)).map((p, i) => [Math.hypot(p.x - at.x, p.z - at.z), i]).sort((a, b) => a[0] - b[0])[0][1];
    this.chains.set(id, { mesh, shackle, man, leg });
  }

  hang({ mesh, shackle, man, leg }) {
    const from = this.point(...LEGS[leg]), to = man.root.position.clone().setY(man.root.position.y + 1.05);
    shackle.position.copy(from);
    mesh.position.copy(from);
    mesh.lookAt(to);
    mesh.scale.z = Math.max(0.2, from.distanceTo(to));
  }

  /** Takes a chain off and says where it was. */
  unhook(id) {
    const chain = this.chains.get(id);
    if (!chain) return null;
    this.chains.delete(id);
    for (const mesh of [chain.mesh, chain.shackle]) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    return chain.shackle.position.clone();
  }
}

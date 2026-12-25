// What lives round a battle and wants no part of it: a flock overhead, and farm animals that graze, wander, and run from whoever comes near.
// All the animals of a place are one shape and all its birds another, and the card moves them, so that together they cost two draws.
import { BufferGeometry, CircleGeometry, Color, Float32BufferAttribute, Group, Mesh, MeshBasicMaterial, ShaderMaterial, Vector4, mergeGeometries } from '../../vendor/three.js';
import { COLS, ROWS, allHexes, cellAt, hexAt } from '../battle/hex.js';
import { seeded } from '../battle/random.js';
import { terrainAt } from '../battle/rules.js';
import { joinLevels, thin } from './levels.js';
import { floorAt, shapeOf } from './yard.js';

/** How each animal goes about: its pace walking and running, how long its legs are, how far its head dips to eat, and how near it lets anyone come. */
const WAYS = {
  hen: { walk: 0.5, run: 3.4, legs: 0.16, dip: 0.55, shy: 1.7, small: true },
  rooster: { walk: 0.45, run: 3.2, legs: 0.2, dip: 0.4, shy: 1.6, small: true },
  goose: { walk: 0.45, run: 2.8, legs: 0.22, dip: 0.3, shy: 1.7, small: true },
  dog: { walk: 0.9, run: 4.4, legs: 0.45, dip: 0.12, shy: 1.9, small: true },
  sheep: { walk: 0.4, run: 2.7, legs: 0.42, dip: 0.3, shy: 2.6 },
  pig: { walk: 0.4, run: 2.6, legs: 0.3, dip: 0.2, shy: 2.4 },
  calf: { walk: 0.45, run: 3, legs: 0.45, dip: 0.25, shy: 2.6 },
  cow: { walk: 0.32, run: 2.1, legs: 0.7, dip: 0.3, shy: 2.8 },
};
/** How much light each coat needs to be seen at night. */
const COATS = { hen: 1.5, rooster: 2.2, goose: 0.62, dog: 1.7, sheep: 0.55, pig: 0.8, calf: 1.2, cow: 1.15 };
const FLOCKS = {
  rooks: { color: '#0b0c12', edge: '#8fa6d8', size: 0.5, flap: 7 },
  doves: { color: '#b9b4ac', edge: '#fff4dc', size: 0.4, flap: 10 },
  bats: { color: '#0c0809', edge: '#a0683c', size: 0.26, flap: 17 },
  gulls: { color: '#8f98a8', edge: '#e8f0ff', size: 0.56, flap: 4.5 },
};

/** The hex under a point, near enough, or null off the board. */
function cellUnder(x, z) {
  const row = Math.round(z / 1.5 + (ROWS - 1) / 2), col = Math.round(x / Math.sqrt(3) + (COLS - 1) / 2 - (row % 2 ? 0.25 : -0.25));
  return row >= 0 && row < ROWS && col >= 0 && col < COLS ? cellAt(col, row) : null;
}

/** Where animals keep to unless a place says otherwise: beyond the board, and this side of it. */
const around = () => { const edge = ROWS * 0.75 + 0.25; return [[-6, -edge - 2.2, 6, -edge - 0.6], [-5.4, edge + 0.7, 5.4, edge + 3]]; };

/**
 * `herd` lists who is there: ['sheep', 'sheep', 'hen'], up to sixteen. `keep` is where they keep to, as boxes on the ground [x0, z0, x1, z1]. The small ones also cross the edge of the board.
 * `birds` is { kind, count, perch: [[x, y, z]], over: [x, y, z, radius] }. Birds on a perch leave it when something loud happens, and come back.
 */
export function bringToLife(kit, { herd = [], keep = around(), birds = null, seed = 5 }) {
  let free = () => false;
  const root = new Group(), random = seeded(seed), between = (a, b) => a + random() * (b - a);
  const animals = herd.length ? new Herd(kit, root, herd, keep, between) : null, flock = birds ? new Flock(kit, root, birds, between) : null;
  return {
    root,
    /** Hears what the board looks like now. */
    know(state) { free = (cell) => ['open', 'rough'].includes(terrainAt(state, cell)); },
    /** `who` lists where everyone stands, as { x, z }. The animals only come out for a battle, not into anyone's talk. */
    update(dt, who, battle) { if (animals) { animals.group.visible = battle; if (battle) animals.update(dt / 1000, who, free); } flock?.update(dt / 1000); },
    startle(x, z) { animals?.startle(x, z); flock?.startle(); },
    settle() { animals?.settle(); },
  };
}

class Herd {
  group = new Group();

  constructor(kit, root, names, keep, between) {
    Object.assign(this, { keep, between });
    this.where = names.map(() => new Vector4()); this.how = names.map(() => new Vector4());
    const shapes = [], shadows = [], count = names.length;
    let material = null;
    this.all = names.map((name, i) => {
      const piece = kit.piece('herd', name), g = shapeOf(piece), way = WAYS[name], p = g.attributes.position, part = [];
      piece.traverse((node) => { if (node.isMesh) material = node.material; });
      const light = COATS[name], coat = new Float32Array(p.count * 3).fill(light);
      g.setAttribute('color', new Float32BufferAttribute(coat, 3));
      let long = 0, tall = 0, wide = 0;
      for (let k = 0; k < p.count; k++) { long = Math.max(long, Math.abs(p.getZ(k))); tall = Math.max(tall, p.getY(k)); wide = Math.max(wide, Math.abs(p.getX(k))); }
      // For each point: whose it is, how much its leg swings and which way, and how much it goes with the head.
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), leg = Math.max(0, 1 - y / (way.legs * 1.15)), pair = way.small && name !== 'dog' ? Math.sign(x) : Math.sign(x) * Math.sign(z + 0.02);
        const head = Math.min(1, Math.max(0, (z / long - 0.25) / 0.5)) * Math.min(1, Math.max(0, (y / tall - 0.35) / 0.3));
        part.push(i, leg * pair * way.legs * 0.75, head, way.dip);
      }
      g.setAttribute('part', new Float32BufferAttribute(part, 4));
      shapes.push(g);
      const under = new CircleGeometry(1, 12).rotateX(-Math.PI / 2).scale(wide * 1.25 + 0.05, 1, long * 1.05), whose = [];
      for (let k = 0; k < under.attributes.position.count; k++) whose.push(i, 0, k ? 0 : 1, 0);
      under.setAttribute('part', new Float32BufferAttribute(whose, 4));
      shadows.push(under);
      const size = between(0.88, 1.1);
      return { name, way, x: 0, z: 0, turn: between(0, 6.28), pace: 0, gait: between(0, 6), dip: 0, chew: i, eats: false, rest: between(0, 4), scare: 0, to: null, size };
    });
    this.settle();
    const uniforms = { where: { value: this.where }, how: { value: this.how } };
    const move = (shader, light) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 part; uniform vec4 where[${count}]; uniform vec4 how[${count}]; varying float under;
        vec3 turned(vec3 v, float a) { float c = cos(a), s = sin(a); return vec3(v.x * c + v.z * s, v.y, v.z * c - v.x * s); }`)
        .replace('#include <begin_vertex>', `int me = int(part.x + 0.5); vec4 here = where[me], going = how[me]; under = part.z; vec3 transformed = position;
          ${light ? `float swing = sin(going.x) * going.y; transformed.z += part.y * swing; transformed.y += abs(part.y) * max(0.0, cos(going.x) * sign(part.y)) * going.y * 0.5;
          transformed.y += abs(sin(going.x)) * 0.05 * going.y * (1.0 - min(1.0, abs(part.y) * 8.0));
          transformed.y -= part.z * part.w * going.z; transformed.z += part.z * part.w * going.z * 0.35;` : ''}
          transformed = turned(transformed * going.w, here.w) + here.xyz;`);
      if (light) shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = turned(normal, where[int(part.x + 0.5)].w);');
      else shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying float under;').replace('#include <opaque_fragment>', 'diffuseColor.a = 0.62 * smoothstep(0.0, 0.75, under);\n#include <opaque_fragment>');
    };
    const fur = Object.assign(material.clone(), { vertexColors: true }), dark = new MeshBasicMaterial({ color: '#04050a', transparent: true, depthWrite: false });
    fur.onBeforeCompile = (shader) => move(shader, true); fur.customProgramCacheKey = () => `herd ${count}`;
    dark.onBeforeCompile = (shader) => move(shader, false); dark.customProgramCacheKey = () => `herd below ${count}`;
    for (const [list, paint] of [[shapes, fur], [shadows, dark]]) {
      const joined = paint === fur ? joinLevels(mergeGeometries(list), list) : mergeGeometries(list), mesh = thin(new Mesh(joined, paint));
      joined.userData.own = true;
      mesh.frustumCulled = false; // The card moves them, so nothing here knows where they are.
      mesh.receiveShadow = paint === fur;
      this.group.add(mesh);
    }
    root.add(this.group);
  }

  /** Somewhere to go. The small ones may also cross the outermost hexes. */
  somewhere(one, free, who) {
    const { between, keep } = this;
    for (let i = 0; i < 12; i++) {
      let x, z;
      if (one.way.small && between(0, 1) < 0.45) {
        const rim = allHexes().filter(([c, r]) => (c === 0 || c === COLS - 1 || r === 0 || r === ROWS - 1) && free(cellAt(c, r))), [c, r] = rim[Math.floor(between(0, rim.length))] ?? [0, 0];
        ({ x, z } = hexAt(c, r));
      } else { const [x0, z0, x1, z1] = keep[Math.floor(between(0, keep.length))]; x = between(x0, x1); z = between(z0, z1); }
      if (who.every((o) => Math.hypot(o.x - x, o.z - z) > one.way.shy + 0.4) && this.all.every((o) => o === one || Math.hypot(o.x - x, o.z - z) > 1.7)) return { x, z };
    }
    return null;
  }

  settle() {
    const side = this.all.map((_, i) => this.keep[i % this.keep.length]);
    this.all.forEach((one, i) => {
      const [x0, z0, x1, z1] = side[i];
      for (let k = 0; k < 12; k++) { // Not on top of one another.
        one.x = this.between(x0, x1); one.z = this.between(z0, z1);
        if (this.all.slice(0, i).every((o) => Math.hypot(o.x - one.x, o.z - one.z) > 1.7)) break;
      }
      one.to = null; one.pace = one.scare = 0;
    });
  }

  startle(x, z) { for (const one of this.all) if (Math.hypot(one.x - x, one.z - z) < 6.5) { one.scare = Math.max(one.scare, this.between(0.8, 1.6)); one.from = { x, z }; } }

  update(dt, who, free) {
    const step = Math.min(dt, 0.05);
    this.all.forEach((one, i) => {
      const { way } = one, close = who.reduce((best, o) => { const d = Math.hypot(o.x - one.x, o.z - one.z); return d < best.d ? { d, o } : best; }, { d: 99 });
      if (close.d < way.shy) { one.scare = Math.max(one.scare, 1); one.from = close.o; }
      one.scare = Math.max(0, one.scare - step);
      if (one.scare > 0 && one.from) {
        // Away from whatever it was, but never far from home.
        const dx = one.x - one.from.x, dz = one.z - one.from.z, l = Math.hypot(dx, dz) || 1, [x0, z0, x1, z1] = this.keep.reduce((a, b) => (Math.abs((a[1] + a[3]) / 2 - one.z) < Math.abs((b[1] + b[3]) / 2 - one.z) ? a : b));
        const px = one.x + (dx / l) * 3.4, pz = one.z + (dz / l) * 3.4;
        one.to = { x: Math.min(x1, Math.max(x0, px)), z: Math.min(z1, Math.max(z0, pz)) };
        one.from = null; one.rest = 0;
      }
      if (!one.to && (one.rest -= step) < 0) { one.to = this.somewhere(one, free, who); one.rest = this.between(2.5, 9); one.eats = this.between(0, 1) < 0.65; }
      let want = 0;
      if (one.to) {
        const dx = one.to.x - one.x, dz = one.to.z - one.z, far = Math.hypot(dx, dz);
        if (far < 0.15) one.to = null;
        else {
          want = one.scare > 0 ? way.run : way.walk;
          const aim = Math.atan2(dx, dz), off = Math.atan2(Math.sin(aim - one.turn), Math.cos(aim - one.turn)), quick = one.scare > 0 ? 9 : 2.6;
          one.turn += Math.max(-quick * step, Math.min(quick * step, off));
          if (Math.abs(off) > 1.2) want *= 0.25;
        }
      }
      one.pace += (want - one.pace) * Math.min(1, step * 7);
      const nx = one.x + Math.sin(one.turn) * one.pace * step, nz = one.z + Math.cos(one.turn) * one.pace * step, there = cellUnder(nx, nz);
      // Whatever stands on a hex is in the way, unless they are too frightened to care.
      if (there !== null && there !== cellUnder(one.x, one.z) && !free(there) && one.scare <= 0) one.to = null;
      else { one.x = nx; one.z = nz; }
      one.gait += step * (one.pace / (way.legs * 0.9)) * 2.2;
      const eating = !one.to && one.eats ? 0.75 + 0.25 * Math.sin((one.chew += step * (way.small ? 9 : 3))) : 0;
      one.dip += (eating - one.dip) * Math.min(1, step * (way.small ? 9 : 3));
      this.where[i].set(one.x, this.height(one.x, one.z), one.z, one.turn);
      this.how[i].set(one.gait, Math.min(1, one.pace / way.walk), one.dip, one.size);
    });
  }

  height(x, z) { const cell = cellUnder(x, z); return cell === null ? 0.02 : floorAt(cell); }
}

/** Birds. Each is a body and two wings of a few triangles, and goes round and round at its own height, with its shadow on the ground below. */
class Flock {
  along = 0; fright = 0; aloft = 0; away = 0;

  constructor(kit, root, { kind = 'rooks', count = 12, perch = [], over = [0, 6.5, -4, 7] }, between) {
    const look = FLOCKS[kind], at = [], bird = [], wing = [], seat = [];
    for (let i = 0; i < count; i++) {
      const own = [between(0.55, 1.25), between(0, 6.283), between(-1.4, 1.6), between(0.8, 1.25)], rest = perch[i] ?? [0, -1, 0];
      for (const shade of [0, 1]) {
        const s = look.size * own[3] * 0.9, tri = (points, flaps) => points.forEach((p, k) => { at.push(...p.map((v) => v * s)); bird.push(...own); wing.push(flaps[k], shade); seat.push(...rest, perch[i] ? 1 : 0); });
        tri([[0, 0.02, 0.62], [-0.13, 0, 0], [0.13, 0, 0]], [0, 0, 0]); tri([[-0.13, 0, 0], [0, 0, -0.42], [0.13, 0, 0]], [0, 0, 0]);
        tri([[0, 0, -0.3], [-0.17, 0, -0.68], [0.17, 0, -0.68]], [0, 0, 0]);
        for (const m of [-1, 1]) {
          tri([[m * 0.08, 0, 0.26], [m * 0.08, 0, -0.24], [m * 0.62, 0, 0.2]], [0, 0, 0.6]); tri([[m * 0.08, 0, -0.24], [m * 0.6, 0, -0.24], [m * 0.62, 0, 0.2]], [0, 0.6, 0.6]);
          tri([[m * 0.62, 0, 0.2], [m * 0.6, 0, -0.24], [m * 1.24, 0, -0.16]], [0.6, 0.6, 1.5]);
        }
      }
    }
    const shape = new BufferGeometry();
    for (const [name, list, size] of [['position', at, 3], ['bird', bird, 4], ['wing', wing, 2], ['seat', seat, 4]]) shape.setAttribute(name, new Float32BufferAttribute(list, size));
    shape.userData.own = true;
    this.uniforms = { clock: kit.clock, along: { value: 0 }, fright: { value: 0 }, aloft: { value: 0 }, over: { value: new Vector4(...over) }, flap: { value: look.flap }, color: { value: new Color(look.color) }, edge: { value: new Color(look.edge) } };
    const mesh = new Mesh(shape, new ShaderMaterial({
      uniforms: this.uniforms, transparent: true, depthWrite: false, side: 2,
      vertexShader: `
        attribute vec4 bird, seat; attribute vec2 wing; uniform float clock, along, fright, aloft, flap; uniform vec4 over; varying float shade, lift;
        void main() {
          float a = bird.y + along * (0.8 + 0.4 * bird.w) / bird.x, r = over.w * bird.x;
          vec3 way = vec3(over.x + cos(a) * r, over.y + bird.z + sin(a * 2.0 + bird.y) * 0.7 + fright * 1.2, over.z + sin(a) * r * 0.62);
          float head = atan(-sin(a), cos(a) * 0.62), up = seat.w > 0.5 ? smoothstep(0.0, 1.0, clamp(aloft * 1.4 - fract(bird.y) * 0.4, 0.0, 1.0)) : 1.0;
          vec3 here = mix(seat.xyz, way, up);
          float beat = clock * flap * (0.9 + 0.3 * bird.w) + bird.y * 7.0, glide = smoothstep(0.1, 0.7, sin(clock * 0.6 + bird.y * 3.0)) * (1.0 - fright);
          float open = max(up, 0.0), h = sin(beat) * mix(0.85, 0.12, glide) * wing.x * ${look.size.toFixed(2)} * open;
          vec3 p = position; p.x *= mix(0.22, 1.0 - 0.12 * wing.x * abs(sin(beat)), open); p.y += h + (1.0 - open) * 0.1;
          float bank = 0.35 * up; p.y += p.x * bank;
          float c = cos(head), s = sin(head); p = vec3(p.x * c + p.z * s, p.y, p.z * c - p.x * s) + here;
          shade = wing.y; lift = h * 2.0 + 0.35 * wing.x;
          if (shade > 0.5) { p.xz += vec2(-0.45, -0.6) * (p.y - 0.2) * 0.6; p.y = 0.62; if (up < 0.05) p.y = -9.0; }
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: 'uniform vec3 color, edge; varying float shade, lift; void main() { gl_FragColor = shade > 0.5 ? vec4(0.0, 0.0, 0.02, 0.34) : vec4(color + edge * clamp(lift, 0.0, 1.0) * 0.4, 1.0); }',
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = 6;
    root.add(mesh);
  }

  startle() { this.fright = 1; this.away = 9; }

  update(dt) {
    const step = Math.min(dt, 0.05);
    this.away -= step;
    this.fright *= Math.exp(-step / 1.6);
    this.aloft += ((this.away > 0 ? 1 : 0) - this.aloft) * Math.min(1, step * (this.away > 0 ? 2.4 : 0.7));
    this.along += step * (0.42 + this.fright * 0.9);
    this.uniforms.along.value = this.along; this.uniforms.fright.value = this.fright; this.uniforms.aloft.value = this.aloft;
  }
}

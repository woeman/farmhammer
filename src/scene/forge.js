// Shapes for the gothic look: pointed arches, spires, organ pipes, chains, torn cloth and the Furrow Arch, the Fold's own emblem.
// A Forge joins everything it is given into one mesh with one material, however many metals are in it, so a richly made thing costs one draw.
import {
  BoxGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Euler, ExtrudeGeometry, Float32BufferAttribute, LatheGeometry, Matrix4, Mesh, MeshStandardMaterial,
  CatmullRomCurve3, Path, PlaneGeometry, Quaternion, Shape, ShapeGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3, mergeGeometries,
} from '../../vendor/three.js';

/** What things are made of: [colour, roughness, metalness, light it gives off, how much it stirs in the wind]. */
const METALS = {
  iron: ['#565c69', 0.42, 0.9, 0, 0], worn: ['#b4bac8', 0.25, 0.95, 0, 0], brass: ['#b0803a', 0.32, 0.95, 0, 0], soot: ['#15161b', 0.8, 0.4, 0, 0],
  wood: ['#6b4a2a', 0.85, 0, 0, 0], stone: ['#6d6a68', 0.9, 0, 0, 0], leather: ['#3a2418', 0.75, 0, 0, 0], bone: ['#d9cba8', 0.7, 0, 0, 0],
  cloth: ['#6e1712', 0.95, 0, 0, 1], gilt: ['#c08a3c', 0.5, 0.5, 0.05, 1], // Gilt is the emblem on cloth, so it moves with it.
  light: ['#1a0d04', 1, 0, 1, 0], ember: ['#1a0d04', 1, 0, 0.4, 0],
};

const at3 = (v) => (typeof v === 'number' ? new Vector3(v, v, v) : new Vector3(...v));

export class Forge {
  parts = [];
  #inside = null;

  /** Everything `draw` adds goes into this frame. See along(). */
  within(frame, draw) {
    const before = this.#inside;
    this.#inside = before ? before.clone().multiply(frame) : frame;
    draw(this);
    this.#inside = before;
    return this;
  }

  /** `worn` brightens the bevelled edges of a slab, where hands and weather have been. */
  add(metal, geometry, { at = [0, 0, 0], turn = [0, 0, 0], scale = 1, worn = false, color = null, wind = null, from = 0 } = {}) {
    const [own, rough, metalness, glow, stir] = METALS[metal];
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(), p = g.attributes.position, n = g.attributes.normal, count = p.count;
    const c = new Color(color ?? own), bright = new Color(METALS.worn[0]), colors = new Float32Array(count * 3), looks = new Float32Array(count * 4), uv = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const lean = Math.abs(n.getZ(i)), edge = worn && lean > 0.3 && lean < 0.95;
      (edge ? bright : c).toArray(colors, i * 3);
      // Cloth hangs still at the top, `from`, and moves more the lower it goes.
      looks.set([edge ? 0.3 : rough, edge ? 0.95 : metalness, glow, (wind ?? stir) * Math.max(0, from - p.getY(i))], i * 4);
    }
    g.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), at3(scale)));
    if (this.#inside) { g.applyMatrix4(this.#inside); if (this.#inside.determinant() < 0) flip(g); }
    for (let i = 0; i < count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      const [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
      uv[i * 2] = u * 1.3; uv[i * 2 + 1] = v * 1.3;
    }
    g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.setAttribute('looks', new Float32BufferAttribute(looks, 4));
    this.parts.push(g);
    return this;
  }

  /** The same thing on the left and on the right. */
  pair(metal, geometry, { at, turn = [0, 0, 0], ...rest }) {
    for (const s of [1, -1]) this.add(metal, geometry, { ...rest, at: [at[0] * s, at[1], at[2]], turn: [turn[0], turn[1] * s, turn[2] * s] });
    return this;
  }

  /** All of it as one shape. */
  shape() { return mergeGeometries(this.parts); }

  /** `about` is the point it hangs or turns from. */
  build(kit, about = [0, 0, 0], material = relic(kit)) {
    const mesh = new Mesh(this.shape().translate(-about[0], -about[1], -about[2]), material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    return mesh;
  }
}

/** A mirrored shape has its faces inside out, so this turns them back. */
function flip(g) {
  for (const a of Object.values(g.attributes)) for (let i = 0; i < a.count; i += 3) for (let k = 0; k < a.itemSize; k++) {
    const hold = a.getComponent(i + 1, k);
    a.setComponent(i + 1, k, a.getComponent(i + 2, k)); a.setComponent(i + 2, k, hold);
  }
}

const made = new WeakMap();
/** The one material of everything forged. Its numbers come from the shape itself. */
function relic(kit) {
  if (!made.has(kit)) made.set(kit, relicOf(kit));
  return made.get(kit);
}

/** What burns in the iron: the Fold's amber, and the cold blue of those who have never sat up with a lamb. */
export const FIRE = new Color(1, 0.44, 0.075), COLD_FIRE = new Color(0.3, 0.5, 1);

/** The same, for somebody whose light can be turned down: `lit.value` goes from 0, dark iron, to 1. `fire.value` is its colour. */
export function relicOf(kit, lit = { value: 1 }, fire = { value: FIRE }) {
  const material = new MeshStandardMaterial({ vertexColors: true, map: kit.textures.iron, bumpMap: kit.textures.plate, bumpScale: 1.5, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock: kit.clock, lit, fire });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 looks; varying vec4 vLooks; uniform float clock;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLooks = looks;
        transformed.z += looks.w * (0.10 * sin(clock * 1.7 + position.x * 5.0 - position.y * 4.0) + 0.05 * sin(clock * 2.9 + position.x * 9.0));
        transformed.x += looks.w * 0.05 * sin(clock * 1.3 - position.y * 3.0);`);
    // Metal is cut with fine panels and rivets, dirty in the grooves. Cloth, wood and stone are not.
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLooks; uniform float clock, lit; uniform vec3 fire;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat groove = texture2D(bumpMap, vBumpMapUv).r; diffuseColor.rgb *= mix(1.0, 0.42 + 0.72 * smoothstep(0.08, 0.7, groove), step(0.6, vLooks.y));')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLooks.x + (0.62 - groove) * 0.45 * step(0.6, vLooks.y);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLooks.y;')
      .replace('#include <normal_fragment_maps>', 'normal = perturbNormalArb(-vViewPosition, normal, dHdxy_fwd() * step(0.6, vLooks.y), faceDirection);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(1.1));') // Bright, but never brighter than the fires.
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fire * vLooks.z * lit * (4.6 + 0.7 * sin(clock * 5.3) * sin(clock * 2.1));');
  };
  material.customProgramCacheKey = () => 'relic';
  return material;
}

/* ---------- Shapes ---------- */

/** A pointed arch standing on y = 0, `wide` across and `high` to its point. */
export function lancet(wide, high, Kind = Shape) {
  const w = wide / 2, spring = Math.max(0, high - wide * 0.98), shape = new Kind();
  shape.moveTo(-w, 0);
  shape.lineTo(-w, spring);
  shape.quadraticCurveTo(-w, spring + (high - spring) * 0.62, 0, high);
  shape.quadraticCurveTo(w, spring + (high - spring) * 0.62, w, spring);
  shape.lineTo(w, 0);
  shape.lineTo(-w, 0);
  return shape;
}

/** A ploughshare, point down: `long` from its shoulders to its tip at y = 0. */
export function share(wide, long) {
  const w = wide / 2, shape = new Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(w * 0.35, long * 0.42, w, long * 0.74);
  shape.lineTo(w * 0.42, long * 0.82);
  shape.lineTo(w * 0.3, long);
  shape.lineTo(-w * 0.3, long);
  shape.lineTo(-w * 0.42, long * 0.82);
  shape.lineTo(-w, long * 0.74);
  shape.quadraticCurveTo(-w * 0.35, long * 0.42, 0, 0);
  return shape;
}

/** Cuts a shape out of a plate, centred on z = 0. */
export const slab = (shape, deep, bevel = 0.01, curve = 5) => new ExtrudeGeometry(shape, { depth: deep, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: curve }).translate(0, 0, -deep / 2);

/** A turned shape: `line` is [how far out, how high] from the bottom up. */
export const turned = (line, sides = 10) => new LatheGeometry(line.map(([r, y]) => new Vector2(r, y)), sides);
/** A plate bent back at its sides, like something beaten over a round thing. */
export function bent(shape, deep, bend, bevel = 0.008) {
  const g = slab(shape, deep, bevel, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - p.getX(i) ** 2 * bend);
  g.computeVertexNormals();
  return g;
}

/** A box with its front and back edges taken off, so the light has something to catch. */
export function block(wide, high, deep, bevel = 0.015) {
  const w = wide / 2 - bevel, h = high / 2 - bevel, shape = new Shape([[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new Vector2(x, y)));
  return slab(shape, deep - bevel * 2, bevel);
}

/** An arch with nothing in it: only its frame, `thick` wide. */
export function archFrame(wide, high, thick, deep, bevel = 0.01, curve = 5) {
  const shape = lancet(wide, high);
  shape.holes.push(new Path(lancet(wide - thick * 2, high - thick * 1.9).getPoints(curve).map((p) => new Vector2(p.x, p.y + thick * 0.4)).reverse()));
  return slab(shape, deep, bevel, curve);
}

/** A lit window: a dark frame, the light behind it, and bars. */
export function lightWindow(forge, wide, high, { at, turn = [0, 0, 0], frame = 'iron', deep = 0.04, bars = 1 }) {
  const place = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1));
  const put = (metal, geometry, options) => forge.add(metal, geometry.applyMatrix4(place), options);
  const t = wide * 0.13;
  put(frame, archFrame(wide, high, t, deep, 0, 3), {});
  put('light', new ShapeGeometry(lancet(wide - t, high - t), 3).translate(0, 0, -deep * 0.2), {});
  for (let i = 1; i <= bars; i++) put(frame, new BoxGeometry(t * 0.55, high * 0.8, deep).translate(-wide / 2 + (wide * i) / (bars + 1), high * 0.4, 0), {});
  put(frame, new BoxGeometry(wide * 0.9, t * 0.55, deep).translate(0, high * 0.45, 0), {});
}

/** A spire with a ball under its point. */
export function spire(forge, high, wide, { at, turn = [0, 0, 0], metal = 'iron', sides = 4, tip = 'brass' }) {
  const place = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1));
  const put = (m, geometry) => forge.add(m, geometry.applyMatrix4(place));
  put(metal, new CylinderGeometry(wide * 0.62, wide * 0.72, high * 0.09, sides).translate(0, high * 0.045, 0));
  put(metal, new ConeGeometry(wide * 0.5, high * 0.86, sides, 1).translate(0, high * 0.52, 0));
  if (tip) put(tip, new CylinderGeometry(wide * 0.16, wide * 0.16, high * 0.05, 4).translate(0, high * 0.74, 0));
}

/** An organ pipe that is also a chimney: a mouth low down with fire in it, and a flared top. */
export function pipe(forge, high, wide, { at, turn = [0, 0, 0], metal = 'brass', sides = 8 }) {
  const r = wide / 2, place = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1));
  const line = [[0.35, 0], [1, high * 0.14], [0.94, high * 0.9], [1.3, high], [0.8, high * 0.93]].map(([x, y]) => new Vector2(x * r, y));
  forge.add(metal, new LatheGeometry(line, sides).applyMatrix4(place));
  forge.add('ember', new CylinderGeometry(r * 0.8, r * 0.8, 0.004, sides).translate(0, high * 0.94, 0).applyMatrix4(place));
  forge.add('light', new ShapeGeometry(lancet(r * 0.8, high * 0.1), 3).translate(0, high * 0.17, r * 1.03).applyMatrix4(place));
}

/** A chain that sags between two points. */
export function chain(forge, a, b, { sag = 0.1, link = 0.03, metal = 'iron' } = {}) {
  const from = new Vector3(...a), to = new Vector3(...b), n = Math.max(3, Math.round((from.distanceTo(to) + sag) / (link * 2.1)));
  const on = (t) => from.clone().lerp(to, t).setY(from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * sag), up = new Vector3(1, 0, 0);
  for (let i = 0; i < n; i++) {
    const p = on((i + 0.5) / n), way = on((i + 1) / n).sub(on(i / n)).normalize();
    const turn = new Quaternion().setFromUnitVectors(up, way).multiply(new Quaternion().setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0));
    forge.add(metal, new TorusGeometry(link * 0.72, link * 0.26, 3, 5).scale(1.5, 1, 1).applyMatrix4(new Matrix4().compose(p, turn, new Vector3(1, 1, 1))));
  }
}

/** Cloth hanging from y = 0 with a torn hem. `fold` is how deep it is pleated. `random` gives numbers from 0 to 1. */
export function banner(forge, wide, long, { at, turn = [0, 0, 0], random, fold = 0.03, flare = 0.1, emblem = 0, color = null, torn = 0.22 }) {
  const across = 12, down = 7, g = new PlaneGeometry(wide, long, across, down).translate(0, -long / 2, 0), p = g.attributes.position;
  const hem = Array.from({ length: across + 1 }, (_, i) => (i % 2 ? 1 : 1 - torn) + random() * torn * 0.6);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / wide, t = -p.getY(i) / long, col = i % (across + 1);
    p.setXYZ(i, p.getX(i) * (1 + flare * t), p.getY(i) * (1 + (hem[col] - 1) * t ** 2), Math.sin(x * 13 + 0.6) * fold * (0.4 + t));
  }
  g.computeVertexNormals();
  const place = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1));
  const wind = (geometry, metal, options = {}) => {
    const moved = geometry.applyMatrix4(place);
    forge.add(metal, moved, { ...options, from: at[1], wind: Math.min(1, 0.8 / long) }); // However long it is, its hem stirs about as far.
  };
  wind(g, 'cloth', color ? { color } : {});
  if (emblem) furrowArch(emblem).forEach((shape) => wind(shape.translate(0, -long * 0.12 - emblem, fold * 1.5), 'gilt'));
}

/** The Fold's emblem, `high` tall, flat, standing on y = 0: a pointed arch with a ploughshare hanging in it. */
export function furrowArch(high) {
  const wide = high * 0.68, thick = high * 0.07, frame = lancet(wide, high);
  frame.holes.push(new Path(lancet(wide - thick * 2, high - thick * 2).getPoints(5).map((p) => new Vector2(p.x, p.y + thick * 0.5)).reverse()));
  return [new ShapeGeometry(frame, 5), new ShapeGeometry(share(wide * 0.52, high * 0.62), 4).translate(0, high * 0.14, 0)];
}

/** A frame at `from` whose Y runs `way` and whose Z leans to `front`, for building along a limb. */
export function along(from, way, front = [0, 0, 1]) {
  const y = new Vector3(...way).normalize(), x = new Vector3().crossVectors(y, new Vector3(...front)).normalize(), z = new Vector3().crossVectors(x, y);
  return new Matrix4().makeBasis(x, y, z).setPosition(...from);
}

/** A hose through some points, ribbed like the neck of a bellows unless `ribs` is off. */
export function cable(forge, points, thick, { metal = 'soot', steps = 12, sides = 5, ribs = true } = {}) {
  const g = new TubeGeometry(new CatmullRomCurve3(points.map((p) => new Vector3(...p))), steps, thick, sides), path = g.parameters.path, p = g.attributes.position, v = new Vector3();
  if (ribs) for (let i = 0; i <= steps; i++) if (i % 2) {
    const c = path.getPointAt(i / steps);
    for (let j = 0; j <= sides; j++) { const at = i * (sides + 1) + j; v.fromBufferAttribute(p, at).sub(c).multiplyScalar(0.72).add(c); p.setXYZ(at, v.x, v.y, v.z); }
  }
  forge.add(metal, g);
}

/** A ram: a dark barrel with collars and a bright rod, from a to b. `out` is how much of it is rod. */
export function piston(forge, a, b, thick, { out = 0.42, metal = 'iron', sides = 7 } = {}) {
  const from = new Vector3(...a), way = new Vector3(...b).sub(from), long = way.length(), body = long * (1 - out);
  forge.within(along(a, way.toArray(), Math.abs(way.z) > 0.9 * long ? [0, 1, 0] : [0, 0, 1]), () => {
    forge.add(metal, new CylinderGeometry(thick, thick, body, sides), { at: [0, body / 2, 0] });
    for (const y of [0.04, 0.96]) forge.add('brass', new CylinderGeometry(thick * 1.22, thick * 1.22, thick * 0.55, sides), { at: [0, body * y, 0] });
    forge.add('worn', new CylinderGeometry(thick * 0.5, thick * 0.5, long - body, sides - 1, 1, true), { at: [0, body + (long - body) / 2, 0] });
    forge.add(metal, new CylinderGeometry(thick * 0.85, thick * 0.85, thick * 1.5, sides), { at: [0, long, 0], turn: [Math.PI / 2, 0, 0] });
  });
}

/** A joint: a drum lying across the limb, with a lit eye in each end. */
export function drum(forge, wide, thick, { at, turn = [0, 0, Math.PI / 2], sides = 12 }) {
  forge.add('iron', new CylinderGeometry(thick, thick, wide, sides), { at, turn });
  forge.within(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1)), () => {
    for (const s of [-1, 1]) {
      forge.add('brass', new TorusGeometry(thick * 0.72, thick * 0.12, 4, sides), { at: [0, s * wide * 0.5, 0], turn: [Math.PI / 2, 0, 0] });
      forge.add('light', new CylinderGeometry(thick * 0.34, thick * 0.34, 0.006, 8), { at: [0, s * (wide * 0.5 + 0.004), 0] });
    }
    forge.add('worn', new CylinderGeometry(thick * 1.06, thick * 1.06, wide * 0.16, sides), {});
  });
}

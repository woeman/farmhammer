// What the other side wears. The farm's iron burns amber and grew on them. This was issued, and it burns cold.
// Each figure keeps its one draw: the iron is joined to the body, and the material tells the two apart point by point.
import { Color, DoubleSide, Float32BufferAttribute, Matrix4, mergeGeometries } from '../../vendor/three.js';
import { dressed, pared, readBody, tie } from './body.js';
import { COLD_FIRE, relicOf } from './forge.js';
import { lightShadow, thin } from './levels.js';
import { LIVERIES } from './liveries.js';

const shelves = new WeakMap(), cloths = new WeakMap(), irons = new WeakMap();
/** Smaller things than this are left out from far off: of the iron, of whoever is in it, and of their shadows. */
const COARSE = 0.06, SMOOTH = 0.045, SHADE = 0.11;

/** The body's own material, which draws whatever has `looks` as cold iron. See relicOf in forge.js for what the numbers mean. */
function mixed(kit, own) {
  if (cloths.has(own)) return cloths.get(own);
  const material = own.clone();
  Object.assign(material, { vertexColors: true, bumpMap: kit.textures.plate, bumpScale: 1.5, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { clock: kit.clock, fire: { value: COLD_FIRE }, plates: { value: kit.textures.iron } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 looks; varying vec4 vLooks; uniform float clock;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLooks = looks;
        transformed.z += looks.w * (0.10 * sin(clock * 1.7 + position.x * 5.0 - position.y * 4.0) + 0.05 * sin(clock * 2.9 + position.x * 9.0));`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLooks; uniform float clock; uniform vec3 fire; uniform sampler2D plates;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        bool forged = vLooks.x > 0.01;
        float hard = step(0.6, vLooks.y), groove = texture2D(bumpMap, vBumpMapUv).r;
        vec3 plate = texture2D(plates, vBumpMapUv).rgb * mix(1.0, 0.42 + 0.72 * smoothstep(0.08, 0.7, groove), hard);
        if (forged) diffuseColor.rgb = plate;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (forged) roughnessFactor = vLooks.x + (0.62 - groove) * 0.45 * hard;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (forged) metalnessFactor = vLooks.y;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 beaten = perturbNormalArb(-vViewPosition, nonPerturbedNormal, dHdxy_fwd() * hard, faceDirection);\nif (forged) normal = beaten;')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (forged) reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(1.1));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (forged) totalEmissiveRadiance = fire * vLooks.z * (4.2 + 0.5 * sin(clock * 3.1));');
  };
  material.customProgramCacheKey = () => 'livery';
  cloths.set(own, material);
  return material;
}

/** A shape with the numbers a forged one has: none of it is iron. */
function unforged(geometry, from) {
  const n = geometry.attributes.position.count, colors = new Float32Array(n * 3).fill(1), own = from.attributes.color, c = new Color();
  if (own) for (let i = 0; i < n; i++) c.fromBufferAttribute(own, i).toArray(colors, i * 3);
  return geometry.setAttribute('color', new Float32BufferAttribute(colors, 3)).setAttribute('looks', new Float32BufferAttribute(new Float32Array(n * 4), 4));
}

const numbered = (geometry) => geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));

/** Has the same ways of putting it on as a hero's wardrobe, with only two stages: 0 is whatever they came to work in, and 1 is all of it. */
export class Livery {
  stage = 0;
  near = false;
  /** There are more of them than of heroes, so they have to be larger on the screen to be drawn in full. See draw() in stage.js. */
  close = 80;
  joints = {};
  pieces = [];

  constructor(kit, kind, model, tool) {
    const body = readBody(model), skin = body.skins[0];
    if (!shelves.has(kit)) { shelves.set(kit, {}); irons.set(kit, relicOf(kit, undefined, { value: COLD_FIRE })); }
    const own = shelves.get(kit)[kind] ??= (() => {
      const { parts, tool: draw } = LIVERIES[kind](), number = Object.fromEntries(body.list.map((bone, i) => [bone.name, i]));
      const [flesh, slight] = [false, true].map((far) => unforged(body.geometryOf(skin, far), skin.geometry));
      const whole = (far) => lightShadow(mergeGeometries([far ? pared(slight.toNonIndexed(), SMOOTH) : flesh, ...parts.map(({ bone, forge }) => tie(far ? pared(forge.shape(), COARSE) : numbered(forge.shape()), number[bone]))]), SHADE);
      return { flesh: lightShadow(flesh.clone(), SHADE), near: null, far: whole(true), whole, tool: draw?.shape() };
    })();
    this.own = own;
    this.material = mixed(kit, skin.material);
    this.mesh = dressed(own.flesh, this.material, body.skeleton());
    skin.parent.add(this.mesh);
    skin.removeFromParent();
    if (own.tool && tool) this.#rearm(kit, tool);
  }

  /** What they carry, made again in iron. It hangs in the same place, so it can still be dropped. */
  #rearm(kit, tool) {
    const meshes = [];
    tool.traverse((node) => { if (node.isMesh) meshes.push(node); });
    const [first, ...rest] = meshes;
    if (!first) return;
    const plain = { geometry: first.geometry, material: first.material };
    const forged = { geometry: this.own.tool.clone().applyMatrix4(new Matrix4().copy(first.matrixWorld).invert()), material: irons.get(kit) };
    this.carry = (iron) => { Object.assign(first, iron ? forged : plain); for (const mesh of rest) mesh.visible = !iron; };
  }

  wear(stage) {
    this.stage = stage;
    this.carry?.(stage > 0);
    this.#show();
  }

  #show() {
    const { own } = this;
    if (this.stage === 0) this.mesh.geometry = own.flesh;
    else this.mesh.geometry = this.near ? own.near ??= own.whole(false) : own.far;
    thin(this.mesh);
  }

  look(near) {
    if (near === this.near) return;
    this.near = near;
    this.#show();
  }

  /** Their fire was lit in an office and stays as it is. */
  kindle() {}
}

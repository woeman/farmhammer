import {
  BackSide, BufferAttribute, Color, DirectionalLight, HemisphereLight, IcosahedronGeometry, Mesh, MeshLambertMaterial, PointLight, Scene,
} from '../../vendor/three.js';
import { Bloom, Pass, SRGB, makeTarget } from '../render/passes.js';
import { buildYard } from '../scene/yard.js';
import { seeded } from '../scene/textures.js';

// Glass colours for the plain surfaces, a few shades each.
const TINTS = {
  mud: ['#08282a', '#0a332c', '#0d2e27', '#07222e'], stone: null, wood: ['#8a3f16', '#a8521c', '#70300f'], hay: ['#f0a51e', '#ffc23d', '#d98a12'],
  iron: ['#26345c', '#31447a'], brass: ['#e0a02a'], water: ['#1f7fc4'], far: ['#11183f', '#1a2358', '#241a4d'], glow: ['#ffb53a'], moon: ['#ffc04d', '#ffd573', '#ffae33'],
};
const FLOOR = ['#24407c', '#2d5a8f', '#43347f', '#1f5f7a', '#5a3a86'];
const MARKS = { select: '#ffd15c', move: '#e8962a', danger: '#f02a22' };

/** Stained glass: every shape is flat coloured panes held in black lead. */
export function createGlass({ renderer, getModel }) {
  const scene = new Scene();
  scene.background = new Color('#04050c');
  const random = seeded(5);

  const glass = (options = {}, { glow = 0, jewel = false, far = false } = {}) => {
    const material = new MeshLambertMaterial({ vertexColors: true, ...options });
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec3 _lead; varying vec3 vCorner, vPlace; flat varying vec3 vLead;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          int corner = gl_VertexID % 3; vCorner = vec3(corner == 0, corner == 1, corner == 2); vLead = _lead; vPlace = position;`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCorner, vPlace; flat varying vec3 vLead;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          ${jewel ? `// Painted colours become coloured glass: richer, and never dull.
          float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          float peak = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
          vec3 hue = mix(vec3(grey), diffuseColor.rgb, 2.6) / max(peak, 0.02);
          vec3 cold = mix(vec3(0.03, 0.09, 0.42), vec3(0.10, 0.30, 0.80), smoothstep(0.02, 0.25, grey));
          float dull = 1.0 - smoothstep(0.16, 0.42, (peak - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b))) / max(peak, 0.02));
          diffuseColor.rgb = max(mix(hue, cold / 0.8, dull * (1.0 - smoothstep(0.3, 0.5, grey))), 0.0) * (0.08 + pow(peak, 0.8) * 0.8);` : ''}
          vec3 wave = vPlace * ${jewel ? '9.0' : far ? '0.05' : '1.6'};
          float streak = sin(wave.x + sin(wave.y * 0.7) * 2.0 + wave.z * 0.8) * 0.5 + 0.5;
          diffuseColor.rgb *= 0.86 + 0.28 * streak;`)
        .replace('#include <opaque_fragment>', `
          outgoingLight += diffuseColor.rgb * ${(0.3 + glow).toFixed(2)};
          float unit = length(vec2(length(dFdx(vViewPosition)), length(dFdy(vViewPosition)))) * 0.7;
          float want = clamp(${jewel ? '0.02' : '0.036'} / unit, 0.8, 6.0);
          vec3 edge = vCorner / max(fwidth(vCorner), 1e-5) + (1.0 - vLead) * 1e4;
          float line = min(edge.x, min(edge.y, edge.z));
          float leadHere = 1.0 - smoothstep(want - 0.7, want + 0.5, line);
          outgoingLight = mix(outgoingLight, vec3(0.006, 0.006, 0.01) + 0.03 * smoothstep(0.3, 0.0, abs(line / want - 0.35)), leadHere);
          #include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => `glass-${glow}-${jewel}-${far}`;
    return material;
  };

  const kit = {
    model: (name) => getModel(`${name}-panes`, () => glass({}, { jewel: true })),
    surface(kind, geometry) {
      addLead(geometry);
      if (kind === 'stone') tintPanes(geometry, null, random); else tintPanes(geometry, TINTS[kind], random);
      const mesh = new Mesh(geometry, glass({ fog: false }, { glow: { glow: 2.4, moon: 0.55, far: 0.5, water: 0.4 }[kind] ?? 0, far: ['far', 'moon', 'mud'].includes(kind) }));
      mesh.castShadow = !['mud', 'far', 'moon', 'glow', 'water'].includes(kind);
      mesh.receiveShadow = !['far', 'moon', 'glow'].includes(kind);
      return mesh;
    },
    mark(kind, source) {
      const geometry = addLead(source.toNonIndexed());
      tintPanes(geometry, [MARKS[kind]], random);
      return new Mesh(geometry, glass({ polygonOffset: true, polygonOffsetFactor: -2 }, { glow: 1.1 }));
    },
    sky() {
      const geometry = new IcosahedronGeometry(84, 4);
      geometry.computeVertexNormals();
      geometry.setAttribute('color', new BufferAttribute(new Float32Array(geometry.attributes.position.count * 3), 3));
      const p = geometry.attributes.position, c = geometry.attributes.color, shade = new Color();
      const lead = new Float32Array(p.count * 3).fill(1);
      geometry.setAttribute('_lead', new BufferAttribute(lead, 3));
      for (let i = 0; i < p.count; i += 3) {
        const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 252, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 252, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 252;
        const moon = Math.max(0, (x * -5 + y * 10.5 + z * -62) / 63.1);
        shade.set(['#0a1b5e', '#122a86', '#1b1a6b', '#0b3378', '#2a1766'][Math.floor(random() * 5)]).lerp(new Color('#d1482a'), Math.max(0, moon ** 14 * 0.75 - 0.05));
        shade.multiplyScalar(0.6 + random() * 0.7);
        for (let k = 0; k < 3; k++) shade.toArray(c.array, (i + k) * 3);
      }
      return new Mesh(geometry, glass({ side: BackSide, depthWrite: false }, { glow: 0.35, far: true }));
    },
  };

  const yard = buildYard(kit);
  scene.add(yard.root);
  const moon = new DirectionalLight('#e6ecff', 2.7);
  moon.position.set(9, 15, 11);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 14, bottom: -13, near: 1, far: 50 });
  moon.shadow.bias = -0.002;
  moon.shadow.normalBias = 0.05;
  const rim = new DirectionalLight('#ffb35c', 1.8);
  rim.position.set(-8, 9, -16);
  scene.add(moon, rim, new HemisphereLight('#93a4ff', '#5a3a6a', 1.5));
  for (const [at, power] of [[yard.lights.furnace, 16], [yard.lights.skull, 9], [yard.lights.shed, 24]]) {
    const light = new PointLight('#ffa040', power, 12, 1.7);
    light.position.copy(at);
    scene.add(light);
  }

  const picture = makeTarget({ samples: 4 });
  const bloom = new Bloom(0.7);
  const finish = new Pass({ map: null, glow: null }, `
    uniform sampler2D map, glow; ${SRGB}
    void main() {
      vec3 c = texture2D(map, vUv).rgb + texture2D(glow, vUv).rgb * 0.45;
      c = 1.0 - exp(-c * 1.35);
      float grey = dot(c, vec3(0.3, 0.59, 0.11));
      gl_FragColor = vec4(toSrgb(mix(vec3(grey), c, 1.18)), 1.0);
    }`);
  return {
    scene,
    update: yard.update,
    resize(w, h) { picture.setSize(w, h); bloom.resize(w, h); },
    render(camera) {
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);
      const glow = bloom.draw(renderer, picture);
      return (target) => finish.draw(renderer, target, { map: picture.texture, glow });
    },
  };
}

/** Marks which edges of a loose-triangle shape carry lead: all but those inside a flat face. */
function addLead(geometry) {
  const p = geometry.attributes.position, edges = new Map(), faces = p.count / 3;
  const name = (i) => `${Math.round(p.getX(i) * 200)},${Math.round(p.getY(i) * 200)},${Math.round(p.getZ(i) * 200)}`;
  const normals = [];
  for (let f = 0; f < faces; f++) {
    const [a, b, c] = [0, 1, 2].map((k) => [p.getX(f * 3 + k), p.getY(f * 3 + k), p.getZ(f * 3 + k)]);
    const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    normals.push(n.map((v) => v / l));
    for (let k = 0; k < 3; k++) {
      const key = [name(f * 3 + ((k + 1) % 3)), name(f * 3 + ((k + 2) % 3))].sort().join('|');
      (edges.get(key) ?? edges.set(key, []).get(key)).push([f, k]);
    }
  }
  const lead = new Float32Array(p.count * 3).fill(1);
  for (const list of edges.values()) {
    if (list.length !== 2) continue;
    const [[f, k], [g, m]] = list;
    if (normals[f].reduce((s, v, i) => s + v * normals[g][i], 0) < 0.985) continue;
    for (let i = 0; i < 3; i++) { lead[(f * 3 + i) * 3 + k] = 0; lead[(g * 3 + i) * 3 + m] = 0; }
  }
  return geometry.setAttribute('_lead', new BufferAttribute(lead, 3));
}

/** Gives each flat face one glass colour. Faces that share a plane and a neighbour stay the same colour. */
function tintPanes(geometry, tints, random) {
  const p = geometry.attributes.position, n = geometry.attributes.normal, seen = new Map();
  const colors = geometry.attributes.color ?? new BufferAttribute(new Float32Array(p.count * 3), 3);
  const source = geometry.attributes.color?.clone(), shade = new Color();
  for (let i = 0; i < p.count; i += 3) {
    const flatTop = Math.abs(n.getY(i)) > 0.9;
    const near = (get) => Math.round((get(i) + get(i + 1) + get(i + 2)) / 3 / (tints ? 1.1 : 0.9));
    const key = `${near((k) => p.getX(k))},${near((k) => p.getZ(k))},${flatTop}`;
    let pick = seen.get(key);
    if (pick === undefined) seen.set(key, pick = random());
    if (tints) shade.set(tints[Math.floor(pick * tints.length)]);
    else {
      // Stone keeps its own shade as the seed, so each slab or block is one colour.
      const own = source.getX(i) * 97.3 + source.getY(i) * 41.7;
      shade.set(FLOOR[Math.floor((own - Math.floor(own)) * FLOOR.length)]);
      if (!flatTop) shade.multiplyScalar(0.7);
    }
    for (let k = 0; k < 3; k++) shade.toArray(colors.array, (i + k) * 3);
  }
  geometry.setAttribute('color', colors);
}

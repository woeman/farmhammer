// The textured, lit version of the yard. Iron Cathedral, Pixel Uprising and Red Woodcut start from this.
import {
  AmbientLight, BackSide, BufferAttribute, BufferGeometry, Color, DirectionalLight, DynamicDrawUsage, HemisphereLight, Mesh, MeshStandardMaterial,
  PointLight, Points, PointsMaterial, Scene, ShaderMaterial,
} from '../../vendor/three.js';
import { buildYard } from '../scene/yard.js';
import { seeded } from '../scene/textures.js';

const SURFACES = {
  stone: { texture: 'stone', roughness: 0.86, bump: 2.2 },
  mud: { texture: 'mud', roughness: 0.72, bump: 2.4 },
  wood: { texture: 'wood', roughness: 0.82, bump: 1.6 },
  hay: { texture: 'hay', roughness: 0.95, bump: 3 },
  iron: { texture: 'iron', roughness: 0.46, metalness: 0.85, bump: 0.8 },
  brass: { texture: 'iron', roughness: 0.35, metalness: 0.9, bump: 0.4 },
  water: { roughness: 0.06, metalness: 0.3 },
};
const MARKS = { select: '#ffc163', move: '#c98a35', danger: '#d8321f' };

export function buildLitScene({ getModel, textures, settings }) {
  const s = { glow: 5, markGlow: 1.6, smoke: true, puffs: true, sky: ['#0c1222', '#26283f', '#5a3524'], adjust: (m) => m, ...settings };
  const scene = new Scene();
  const cache = {};
  const kit = {
    model: (name) => getModel(name, (base) => {
      const material = base.clone();
      material.emissiveIntensity = s.glow;
      if (name === 'boxer') material.color.setScalar(1.7); // His bay coat would sink into the night.
      return s.adjust(material, name);
    }),
    surface(kind, geometry) {
      const material = cache[kind] ??= (() => {
        if (kind === 'glow' || kind === 'moon') return s.adjust(new MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveIntensity: kind === 'moon' ? s.moonGlow : s.glow, emissiveMap: kind === 'moon' ? textures.moon : null, vertexColors: false, fog: kind !== 'moon' }), kind);
        if (kind === 'far') return s.adjust(new MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false, emissive: s.farGlow ?? '#000' }), kind);
        const look = SURFACES[kind];
        const map = look.texture ? textures[look.texture] : null;
        return s.adjust(new MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: look.bump ?? 0, roughness: look.roughness, metalness: look.metalness ?? 0, flatShading: kind === 'stone' }), kind);
      })();
      if (kind === 'glow' || kind === 'moon') material.emissive.fromBufferAttribute(geometry.attributes.color, 0);
      const mesh = new Mesh(geometry, material);
      mesh.castShadow = !['mud', 'water', 'far', 'moon', 'glow'].includes(kind);
      mesh.receiveShadow = !['far', 'moon', 'glow'].includes(kind);
      return mesh;
    },
    mark(kind, geometry) {
      const color = new Color(MARKS[kind]);
      return new Mesh(geometry, s.adjust(new MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: s.markGlow, polygonOffset: true, polygonOffsetFactor: -2 }), `mark-${kind}`));
    },
    sky(geometry) {
      const [top, middle, low] = s.sky.map((c) => new Color(c));
      const mesh = new Mesh(geometry, new ShaderMaterial({
        side: BackSide, depthWrite: false,
        uniforms: { top: { value: top }, middle: { value: middle }, low: { value: low }, cut: { value: s.flatSky ? 1 : 0 } },
        vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 dir; uniform vec3 top, middle, low; uniform float cut;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          void main() {
            vec3 d = normalize(dir);
            vec3 c = mix(mix(low, middle, smoothstep(-0.02, 0.16, d.y)), top, smoothstep(0.1, 0.55, d.y));
            float moon = max(0.0, dot(d, normalize(vec3(-5.0, 10.5, -62.0))));
            c += vec3(1.0, 0.55, 0.2) * (pow(moon, 90.0) * 0.2 + pow(moon, 10.0) * 0.05);
            vec3 grid = d * 110.0, cell = floor(grid);
            c += step(0.994, hash(cell)) * smoothstep(0.3, 0.05, distance(fract(grid), vec3(0.5))) * smoothstep(0.1, 0.35, d.y) * 0.7;
            gl_FragColor = vec4(cut > 0.5 ? vec3(0.0) : c, 1.0);
          }`,
      }));
      mesh.renderOrder = -10;
      mesh.userData.sky = true;
      return mesh;
    },
    smoke: s.smoke ? (root, at) => addSmoke(root, at, textures.puff, s) : undefined,
  };

  const yard = buildYard(kit);
  scene.add(yard.root);

  const l = { moon: 3.1, moonColor: '#a9bfff', rim: 1.6, sky: 0.7, warm: 26, ambient: 0, ...s.lights };
  const moon = new DirectionalLight(l.moonColor, l.moon);
  moon.position.set(9, 15, 11);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 14, bottom: -13, near: 1, far: 50 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.035;
  const rim = new DirectionalLight('#ffad5c', l.rim);
  rim.position.set(-8, 9, -16);
  scene.add(moon, rim, new HemisphereLight('#7d8fc4', '#4a3420', l.sky), new AmbientLight('#fff', l.ambient));
  const warm = (at, power, reach) => {
    const light = new PointLight('#ff9a3c', power, reach, 1.7);
    light.position.copy(at);
    scene.add(light);
    return light;
  };
  const flames = [
    warm(yard.lights.furnace, l.warm * 1.5, 13), warm(yard.lights.skull, l.warm * 0.3, 9), warm(yard.lights.shed, l.warm, 12),
    ...yard.lights.lamps.map((at) => warm(at, l.warm * 0.7, 9)),
  ].map((light) => ({ light, power: light.intensity }));

  return {
    scene,
    update(time) {
      yard.update(time);
      flames.forEach(({ light, power }, i) => { light.intensity = power * (1 + 0.12 * Math.sin(time * 7 + i * 2) * Math.sin(time * 3.1 + i)); });
    },
  };
}

/** Smoke from the organ pipes and embers from the furnace. */
function addSmoke(root, at, sprite, s) {
  const random = seeded(77);
  const cloud = (count, options) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage));
    const points = new Points(geometry, new PointsMaterial({ map: sprite, transparent: true, depthWrite: false, vertexColors: true, ...options }));
    points.frustumCulled = false;
    // Sizes assume a picture as tall as the page, so shrink them for smaller ones.
    const { size } = options;
    points.onBeforeRender = (renderer) => { points.material.size = (size * (renderer.getRenderTarget()?.height ?? 1)) / renderer.domElement.height; };
    root.add(points);
    return { geometry, seeds: Array.from({ length: count }, () => [random(), random(), random()]) };
  };
  const smoke = cloud(s.puffs ? 26 : 0, { size: s.smokeSize ?? 2.6 });
  const embers = cloud(34, { size: s.emberSize ?? 0.14 });
  return (time) => {
    smoke.seeds.forEach(([a, b, c], i) => {
      const life = (time * 0.09 + a) % 1;
      smoke.geometry.attributes.position.setXYZ(i, at.x + (b - 0.5) * 1.2 + life * 3.4, at.y + life * 6, at.z + (c - 0.5) - life * 2);
      const shade = 0.035 + 0.05 * (1 - life);
      smoke.geometry.attributes.color.setXYZW(i, shade * 1.25, shade, shade * 0.95, 0.5 * Math.sin(Math.PI * Math.min(1, life * 1.1)) ** 0.8);
    });
    embers.seeds.forEach(([a, b, c], i) => {
      const life = (time * (0.12 + b * 0.1) + a) % 1;
      embers.geometry.attributes.position.setXYZ(i, at.x + 1.8 + (c - 0.5) * 3 + Math.sin(time + a * 9) * 0.5, 0.8 + life * 7, at.z + 4.4 + (b - 0.5) * 3);
      embers.geometry.attributes.color.setXYZW(i, 6, 2.2, 0.5, 1 - life);
    });
    for (const { geometry } of [smoke, embers]) geometry.attributes.position.needsUpdate = geometry.attributes.color.needsUpdate = true;
  };
}

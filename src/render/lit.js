// Materials, lights and sky for the yard.
import { BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PointLight, Scene, ShaderMaterial, Vector3 } from '../../vendor/three.js';
import { buildPasture } from '../scene/pasture.js';
import { buildYard } from '../scene/yard.js';

/**
 * What each mission is played on, by its id. A builder returns { root, lights: { shed, lamps }, wayOut },
 * and can add `air` to change any part of AIR below.
 * It is called once, when the board already has the mission's size. If the ground can change in battle,
 * it also returns lay(terrain, added), rise(t) and reset(): see pasture.js.
 */
const SCENERY = { 'tool-yard': buildYard, 'the-bell': buildPasture };

/** The night everywhere unless a place says otherwise: colours from the top of the sky down, then each light as [colour, power]. */
const AIR = { sky: ['#0c1222', '#26283f', '#5a3524'], moon: ['#a9bfff', 3.3], rim: ['#ffad5c', 1.6], fill: ['#7d8fc4', '#4a3420', 1.1], fog: '#1b1d2c' };

const SURFACES = {
  stone: { texture: 'stone', roughness: 0.86, bump: 2.2 },
  mud: { texture: 'mud', roughness: 0.72, bump: 2.4 },
  wood: { texture: 'wood', roughness: 0.82, bump: 1.6 },
  hay: { texture: 'hay', roughness: 0.95, bump: 3 },
  iron: { texture: 'iron', roughness: 0.46, metalness: 0.85, bump: 0.8 },
  brass: { texture: 'iron', roughness: 0.35, metalness: 0.9, bump: 0.4 },
  water: { roughness: 0.06, metalness: 0.3 },
};

export function buildLitScene({ getModel, getFigure, textures, settings }) {
  const s = { glow: 5, ...settings };
  const skyColors = { top: { value: new Color() }, middle: { value: new Color() }, low: { value: new Color() } };
  const scene = new Scene();
  const cache = {};
  const kit = {
    figure: (name) => getFigure(name, (base) => kit.stuff(base.name)),
    model: (name) => getModel(name, (base) => {
      const material = base.clone();
      material.emissiveIntensity = s.glow;
      if (name === 'boxer') material.color.setScalar(1.7); // His bay coat would sink into the night.
      if (name === 'engine') material.color.setScalar(2.3); // So would black iron.
      return material;
    }),
    /** The shared material for a kind of surface. */
    stuff(kind) {
      return cache[kind] ??= (() => {
        if (kind === 'glow') return new MeshStandardMaterial({ color: '#000', emissive: '#ffb04a', emissiveIntensity: s.glow });
        if (kind === 'moon') return new MeshStandardMaterial({ color: '#000', emissive: '#ff9a3e', emissiveIntensity: s.moonGlow, emissiveMap: textures.moon, fog: false });
        if (kind === 'far') return new MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false });
        if (kind === 'soft') return new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, color: new Color().setScalar(1.15) });
        const look = SURFACES[kind], map = look.texture ? textures[look.texture] : null;
        return new MeshStandardMaterial({ vertexColors: true, map, bumpMap: map, bumpScale: look.bump ?? 0, roughness: look.roughness, metalness: look.metalness ?? 0, flatShading: kind === 'stone' });
      })();
    },
    surface(kind, geometry) {
      const mesh = new Mesh(geometry, kit.stuff(kind));
      mesh.castShadow = !['mud', 'water', 'far', 'moon', 'glow'].includes(kind);
      mesh.receiveShadow = !['far', 'moon', 'glow'].includes(kind);
      return mesh;
    },
    sky(geometry) {
      const mesh = new Mesh(geometry, new ShaderMaterial({
        side: BackSide, depthWrite: false,
        uniforms: skyColors,
        vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 dir; uniform vec3 top, middle, low;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          void main() {
            vec3 d = normalize(dir);
            vec3 c = mix(mix(low, middle, smoothstep(-0.02, 0.16, d.y)), top, smoothstep(0.1, 0.55, d.y));
            float moon = max(0.0, dot(d, normalize(vec3(-5.0, 10.5, -62.0))));
            c += vec3(1.0, 0.55, 0.2) * (pow(moon, 90.0) * 0.2 + pow(moon, 10.0) * 0.05);
            vec3 grid = d * 110.0, cell = floor(grid);
            c += step(0.994, hash(cell)) * smoothstep(0.3, 0.05, distance(fract(grid), vec3(0.5))) * smoothstep(0.1, 0.35, d.y) * 0.7;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }));
      mesh.renderOrder = -10;
      return mesh;
    },
  };

  const moon = new DirectionalLight();
  moon.position.set(9, 15, 11);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 14, bottom: -13, near: 1, far: 50 }); // Wide enough for 13 rows too.
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.035;
  const rim = new DirectionalLight();
  rim.position.set(-8, 9, -16);
  const fill = new HemisphereLight();
  scene.add(moon, rim, fill);
  const setAir = (air) => {
    const { sky, fog, ...lights } = { ...AIR, ...air };
    Object.values(skyColors).forEach(({ value }, i) => value.set(sky[i]));
    scene.fog.color.set(fog);
    for (const [light, [color, power]] of [[moon, lights.moon], [rim, lights.rim]]) { light.color.set(color); light.intensity = power; }
    fill.color.set(lights.fill[0]); fill.groundColor.set(lights.fill[1]); fill.intensity = lights.fill[2];
  };
  const warm = (at, power, reach) => {
    const light = new PointLight('#ff9a3c', power, reach, 1.7);
    light.position.copy(at);
    scene.add(light);
    return light;
  };
  const skull = warm(new Vector3(0, 2, 0), 7, 8);
  const shed = warm(new Vector3(), 26, 12), lamps = [warm(new Vector3(), 18, 9), warm(new Vector3(), 18, 9)];
  const places = {};
  let here = null;
  const flames = [skull, shed, ...lamps].map((light) => ({ light, power: light.intensity }));

  return {
    scene, kit, skull, furnace: shed,
    /** Shows the scenery for a mission, building it the first time. */
    setPlace(mission) {
      const place = places[mission] ??= SCENERY[mission](kit);
      if (place === here) return place;
      if (here) scene.remove(here.root);
      scene.add(place.root);
      here = place;
      setAir(place.air);
      shed.position.copy(place.lights.shed);
      lamps.forEach((lamp, i) => lamp.position.copy(place.lights.lamps[i]));
      return place;
    },
    /** `surge` brightens the skull while its power is used. */
    update(time, surge = 0) {
      flames.forEach(({ light, power }, i) => { light.intensity = power * (1 + 0.12 * Math.sin(time * 7 + i * 2) * Math.sin(time * 3.1 + i)) * (light === skull ? 1 + surge * 26 : 1); });
      skull.distance = 8 + surge * 16;
    },
  };
}

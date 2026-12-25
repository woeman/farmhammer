// Materials, lights and sky for the yard.
import { BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PointLight, Scene, ShaderMaterial, Vector3 } from '../../vendor/three.js';
import { NIGHT, PLACES } from '../scene/places/index.js';
import { setGround } from '../scene/yard.js';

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
  const scene = new Scene();
  const cache = {};
  const sky = { top: { value: new Color() }, middle: { value: new Color() }, low: { value: new Color() }, stars: { value: 1 } };
  const kit = {
    figure: (name) => getFigure(name, (base) => kit.stuff(base.name)),
    model: (name) => getModel(name, (base) => {
      const material = base.clone();
      material.emissiveIntensity = s.glow;
      if (name === 'boxer') material.color.setScalar(1.7); // His bay coat would sink into the night.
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
        uniforms: sky,
        vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 dir; uniform vec3 top, middle, low; uniform float stars;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          void main() {
            vec3 d = normalize(dir);
            vec3 c = mix(mix(low, middle, smoothstep(-0.02, 0.16, d.y)), top, smoothstep(0.1, 0.55, d.y));
            float moon = max(0.0, dot(d, normalize(vec3(-5.0, 10.5, -62.0))));
            c += vec3(1.0, 0.55, 0.2) * (pow(moon, 90.0) * 0.2 + pow(moon, 10.0) * 0.05);
            vec3 grid = d * 110.0, cell = floor(grid);
            c += step(0.994, hash(cell)) * smoothstep(0.3, 0.05, distance(fract(grid), vec3(0.5))) * smoothstep(0.1, 0.35, d.y) * 0.7 * stars;
            gl_FragColor = vec4(c, 1.0);
          }`,
      }));
      mesh.renderOrder = -10;
      return mesh;
    },
  };

  const moon = new DirectionalLight('#a9bfff', 3.3);
  moon.position.set(9, 15, 11);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -13, right: 13, top: 14, bottom: -13, near: 1, far: 50 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.035;
  const rim = new DirectionalLight('#ffad5c', 1.6);
  rim.position.set(-8, 9, -16);
  const fill = new HemisphereLight('#7d8fc4', '#4a3420', 1.1);
  scene.add(moon, rim, fill);
  const warm = (at, power, reach) => {
    const light = new PointLight('#ff9a3c', power, reach, 1.7);
    light.position.copy(at);
    scene.add(light);
    return light;
  };
  const skull = warm(new Vector3(0, 2, 0), 7, 8);
  const flames = [skull, ...[26, 18, 18].map((power, i) => warm(new Vector3(), power, i ? 9 : 12))].map((light) => ({ light, power: light.intensity }));

  /* The place the battle is in. Each is built the first time it is needed, and only one is kept. */
  let here = null, built = null, air = null, warmth = 0;
  const wanted = { to: 0 };

  function breathe() {
    const { warmer = null } = PLACES[here], mix = (key) => new Color(air[key]).lerp(new Color(warmer?.[key] ?? air[key]), warmth), blend = (key) => air[key] + ((warmer?.[key] ?? air[key]) - air[key]) * warmth;
    ['top', 'middle', 'low'].forEach((band, i) => sky[band].value.set(air.sky[i]).lerp(new Color((warmer?.sky ?? air.sky)[i]), warmth));
    sky.stars.value = blend('stars');
    moon.color.copy(mix('moon')); moon.intensity = blend('moonPower');
    rim.color.copy(mix('rim')); rim.intensity = blend('rimPower');
    fill.color.copy(mix('high')); fill.groundColor.copy(mix('low')); fill.intensity = blend('fill');
    scene.fog?.color.copy(mix('fog'));
  }

  /** Shows the place a battle happens in, and how far its light has changed. */
  function goTo(state) {
    setGround(state.terrain);
    const place = PLACES[state.mission];
    if (here !== state.mission) {
      if (built) {
        built.root.removeFromParent();
        // Surfaces and models are shared, so only this place's own shapes are thrown away.
        built.root.traverse((node) => { if (node.isMesh && node.geometry.userData.own) node.geometry.dispose(); });
      }
      here = state.mission;
      air = { ...NIGHT, ...place.air };
      built = place.build(kit);
      scene.add(built.root);
      [built.lights.shed, ...built.lights.lamps].forEach((at, i) => flames[i + 1].light.position.copy(at));
      warmth = place.warmth?.(state) ?? 0;
      breathe();
    }
    wanted.to = place.warmth?.(state) ?? 0;
  }
  return {
    scene, kit, skull, goTo,
    /** Sets the light to match a state at once. */
    settle() { warmth = wanted.to; breathe(); },
    /** `surge` brightens the skull while its power is used. */
    update(time, surge = 0) {
      flames.forEach(({ light, power }, i) => { light.intensity = power * (1 + 0.12 * Math.sin(time * 7 + i * 2) * Math.sin(time * 3.1 + i)) * (light === skull ? 1 + surge * 26 : 1); });
      skull.distance = 8 + surge * 16;
      if (Math.abs(wanted.to - warmth) > 0.002) { warmth += (wanted.to - warmth) * 0.03; breathe(); }
    },
  };
}

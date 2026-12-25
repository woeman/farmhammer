// Materials, lights and sky for the yard.
import { BackSide, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, PointLight, Scene, ShaderMaterial, Vector3 } from '../../vendor/three.js';
import { MISSIONS } from '../battle/missions.js';
import { buildBarn } from '../scene/places/barn.js';
import { buildCamp } from '../scene/places/camp.js';
import { buildCap } from '../scene/places/cap.js';
import { buildGateRoad } from '../scene/places/gateroad.js';
import { buildGarden } from '../scene/places/garden.js';
import { buildThreshingFloor } from '../scene/places/threshing.js';
import { buildField } from '../scene/places/field.js';
import { buildGate } from '../scene/places/gate.js';
import { buildHill } from '../scene/places/hill.js';
import { buildLane } from '../scene/places/lane.js';
import { buildFrost, buildLongestNight, buildMorningAfter } from '../scene/places/millhill.js';
import { buildFarmhouse } from '../scene/places/farmhouse.js';
import { buildLowRoad } from '../scene/places/lowroad.js';
import { buildAmberWood } from '../scene/places/amberwood.js';
import { buildDiningRoom } from '../scene/places/diningroom.js';
import { buildField as buildLastField, buildMorning } from '../scene/places/morning.js';
import { buildLastFurrow } from '../scene/places/lastfurrow.js';
import { buildOuterGate } from '../scene/places/outergate.js';
import { buildLowerYard } from '../scene/places/loweryard.js';
import { buildMillFloor } from '../scene/places/millfloor.js';
import { buildQuarry } from '../scene/places/quarry.js';
import { buildRoad } from '../scene/places/road.js';
import { buildNight } from '../scene/places/night.js';
import { buildPasture } from '../scene/pasture.js';
import { buildYard } from '../scene/yard.js';

/**
 * What each mission is played on, by its id, and places that only scenes use (a state's `place`). A builder returns { root, lights: { shed, lamps }, wayOut },
 * and can add `air` to change any part of AIR below, and `warmer` with `warmth(state)`, from 0 to 1, to let the light change during a battle.
 * `dress(state)` hears whenever something has happened, and `tick(dt, time)` keeps things moving, such as rain.
 * `lights.colors` is [shed, lamp, lamp], for lamps that aren't amber.
 * `exits` lists several ways out: [{ cell, points }]. It is called once, when the board already has the mission's size. If the ground can change in battle,
 * it also returns lay(terrain, added), rise(t) and reset(): see pasture.js.
 */
const SCENERY = { 'long-barn': buildBarn, 'falling-iron': buildField, 'tool-yard': buildYard, 'market-wagon': buildLane, gatehouse: buildGate, 'the-bell': buildPasture, 'threshing-floor': buildThreshingFloor, 'the-deed': buildGarden, 'barn-awake': (kit) => buildBarn(kit, { awake: true }),
  'stakes-in-the-hill': buildHill, 'chalk-quarry': buildQuarry, 'timber-road': buildRoad, 'the-cap': buildCap,
  'black-smoke': buildFrost, 'company-camp': buildCamp, 'ring-it-yourself': buildLongestNight, 'the-bill': buildMorningAfter, 'gate-road': buildGateRoad, 'gate-road-dawn': (kit) => buildGateRoad(kit, { thawed: true }), 'farmhouse-snow': (kit) => buildGarden(kit, { snow: true }),
  'the-lamp-round': buildLowerYard, 'the-treadwheel': buildMillFloor, 'the-count': buildFarmhouse, 'the-low-road': buildLowRoad,
  'the-amber-wood': buildAmberWood, 'the-open-gate': buildOuterGate, 'the-last-furrow': buildLastFurrow, 'the-farmhouse': buildDiningRoom, 'the-door': buildMorning, 'the-field': buildLastField };

/** The night everywhere unless a place says otherwise: colours from the top of the sky down, then each light as [colour, power]. */
const AIR = { sky: ['#0c1222', '#26283f', '#5a3524'], stars: 1, moon: ['#a9bfff', 3.3], rim: ['#ffad5c', 1.6], fill: ['#7d8fc4', '#4a3420', 1.1], fog: '#1b1d2c' };

const SURFACES = {
  stone: { texture: 'stone', roughness: 0.86, bump: 2.2 },
  mud: { texture: 'mud', roughness: 0.72, bump: 2.4 },
  snow: { bumps: 'mud', roughness: 0.94, bump: 0.7 }, // Smooth to look at, but not flat.
  wood: { texture: 'wood', roughness: 0.82, bump: 1.6 },
  hay: { texture: 'hay', roughness: 0.95, bump: 3 },
  iron: { texture: 'iron', roughness: 0.46, metalness: 0.85, bump: 0.8 },
  brass: { texture: 'iron', roughness: 0.35, metalness: 0.9, bump: 0.4 },
  water: { roughness: 0.06, metalness: 0.3 },
};

/** Materials the game makes itself. Anything else on a figure came with its model. */
const STUFF = new Set(['soft', 'wood', 'iron', 'brass', 'glow']);
/** How much each figure is lifted out of the night. The dark ones need more. */
const BRIGHT = { tallow: 1.35, nettle: 2.1, quill: 1.7, pockets: 2.3, clarion: 2.4, marrow: 1.9, tractor: 2.3, clerk: 2.4, slate: 1.8, surveyor: 1.9, ram: 1.5, ox: 1.9, crier: 2.4, trustee: 1.7, damson: 1.5, calf: 1.8 };
const brighter = (base, shade, power) => { const material = base.clone(); material.color.set(shade).multiplyScalar(power); return material; };

export function buildLitScene({ getModel, getFigure, getPiece, textures, settings }) {
  const s = { glow: 5, ...settings };
  const skyColors = { top: { value: new Color() }, middle: { value: new Color() }, low: { value: new Color() } };
  const stars = { value: 1 }, mixer = new Color();
  const scene = new Scene();
  const cache = {};
  const kit = {
    /** Someone from the cast. `shade` tints their clothes, so that a row of Hired Hands is not one man six times. */
    figure: (name, shade = '#ffffff') => getFigure(name, (base) => (STUFF.has(base.name) ? kit.stuff(base.name) : cache[`${name} ${base.name} ${shade}`] ??= brighter(base, shade, BRIGHT[name] ?? 2.1))),
    /** A piece of scenery or an animal from a file that holds several. */
    piece: (file, name) => getPiece(file, name, (base) => cache[`${file} ${name}`] ??= brighter(base, '#ffffff', file === 'props' ? 1.05 : 1.5)),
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
        if (kind === 'cold') return new MeshStandardMaterial({ color: '#000', emissive: '#cfe0ff', emissiveIntensity: s.glow * 0.7 }); // Light that somebody has kept.
        if (kind === 'moon') return new MeshStandardMaterial({ color: '#000', emissive: '#ff9a3e', emissiveIntensity: s.moonGlow, emissiveMap: textures.moon, fog: false });
        if (kind === 'far') return new MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false });
        if (kind === 'soft') return new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, color: new Color().setScalar(1.15) });
        const look = SURFACES[kind], map = look.texture ? textures[look.texture] : null, bumps = look.bumps ? textures[look.bumps] : map;
        return new MeshStandardMaterial({ vertexColors: true, map, bumpMap: bumps, bumpScale: look.bump ?? 0, roughness: look.roughness, metalness: look.metalness ?? 0, flatShading: kind === 'stone' });
      })();
    },
    surface(kind, geometry) {
      const mesh = new Mesh(geometry, kit.stuff(kind));
      mesh.castShadow = !['mud', 'snow', 'water', 'far', 'moon', 'glow', 'cold'].includes(kind);
      mesh.receiveShadow = !['far', 'moon', 'glow', 'cold'].includes(kind);
      return mesh;
    },
    sky(geometry) {
      const mesh = new Mesh(geometry, new ShaderMaterial({
        side: BackSide, depthWrite: false,
        uniforms: { ...skyColors, stars },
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
  const warm = (at, power, reach) => {
    const light = new PointLight('#ff9a3c', power, reach, 1.7);
    light.position.copy(at);
    scene.add(light);
    return light;
  };
  const skull = warm(new Vector3(0, 2, 0), 7, 8);
  const flame = new Color('#ff9a3c');
  const shed = warm(new Vector3(), 26, 12), lamps = [warm(new Vector3(), 18, 9), warm(new Vector3(), 18, 9)];
  const places = {};
  let here = null, warmth = 0, wanted = 0; // `warmth` goes from a place's own air, at 0, to its warmer air, at 1.
  const flames = [skull, shed, ...lamps].map((light) => ({ light, power: light.intensity }));

  /** Sets the light between a place's own air and its warmer air. */
  function breathe() {
    const from = { ...AIR, ...here.air }, to = { ...from, ...here.warmer };
    const tint = (color, a, b) => color.set(a).lerp(mixer.set(b), warmth), blend = (a, b) => a + (b - a) * warmth;
    Object.values(skyColors).forEach(({ value }, i) => tint(value, from.sky[i], to.sky[i]));
    stars.value = blend(from.stars, to.stars);
    for (const [light, key] of [[moon, 'moon'], [rim, 'rim']]) { tint(light.color, from[key][0], to[key][0]); light.intensity = blend(from[key][1], to[key][1]); }
    tint(fill.color, from.fill[0], to.fill[0]); tint(fill.groundColor, from.fill[1], to.fill[1]); fill.intensity = blend(from.fill[2], to.fill[2]);
    tint(scene.fog.color, from.fog, to.fog);
  }

  /** Lets go of a place for good, and of the shapes nothing else uses. */
  function forget(place) {
    place.root.traverse(({ geometry }) => { if (geometry?.userData.own) geometry.dispose(); });
    for (const [name, one] of Object.entries(places)) if (one === place) delete places[name];
  }

  return {
    scene, kit, skull, furnace: shed, flame,
    /** How much of its light the skull has left, from 0 to 1. */
    keep: 1,
    /** Shows the scenery for a state's mission, building it the first time, with its light as it should be by now. */
    setPlace(state) {
      const name = state.place ?? state.mission, place = places[name] ??= SCENERY[name]?.(kit) ?? buildNight(kit, MISSIONS[name]);
      if (here !== place) {
        if (here) scene.remove(here.root);
        if (here?.passing) forget(here); // No two hours on the rota share a place, so an old one is never wanted again.
        scene.add(place.root);
        here = place;
        shed.position.copy(place.lights.shed);
        lamps.forEach((lamp, i) => { lamp.position.copy(place.lights.lamps[i]); lamp.color.set(place.lights.colors?.[i + 1] ?? '#ff9a3c'); });
        flame.set(place.lights.colors?.[0] ?? '#ff9a3c');
        shed.color.copy(flame);
      }
      this.setMood(state);
      warmth = wanted;
      breathe();
      return place;
    },
    /** Lets the light drift to where a state wants it. */
    setMood(state) { wanted = here.warmth?.(state) ?? 0; here.dress?.(state); },
    /** `surge` brightens the skull while its power is used. */
    update(time, surge = 0) {
      flames.forEach(({ light, power }, i) => { light.intensity = power * (1 + 0.12 * Math.sin(time * 7 + i * 2) * Math.sin(time * 3.1 + i)) * (light === skull ? (1 + surge * 26) * this.keep : 1); });
      skull.distance = 8 + surge * 16;
      if (Math.abs(wanted - warmth) > 0.002) { warmth += (wanted - warmth) * 0.03; breathe(); }
    },
  };
}

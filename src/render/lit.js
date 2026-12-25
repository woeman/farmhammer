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
import { buildHome } from '../scene/places/home.js';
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
import { buildTitle } from '../scene/places/title.js';
import { buildYard } from '../scene/places/toolyard.js';
import { bringToLife } from '../scene/life.js';

/**
 * What each mission is played on, by its id, and places that only scenes use (a state's `place`). A builder returns { root, lights: { shed, lamps }, wayOut },
 * and can add `air` to change any part of AIR below, and `warmer` with `warmth(state)`, from 0 to 1, to let the light change during a battle.
 * `dress(state)` hears whenever something has happened, and `tick(dt, time)` keeps things moving, such as rain.
 * `lights.colors` is [shed, lamp, lamp], for lamps that aren't amber. `lights.sun` is where the moon or sun stands, [x, y, z]: low for long shadows.
 * `wild` says who lives there and has nothing to do with the fight: see `bringToLife` in life.js.
 * `exits` lists several ways out: [{ cell, points }]. It is called once, when the board already has the mission's size. If the ground can change in battle,
 * it also returns lay(terrain, added), rise(t) and reset(): see pasture.js.
 */
const SCENERY = { 'the-title': buildTitle, 'long-barn': buildBarn, 'falling-iron': buildField, 'tool-yard': buildYard, 'market-wagon': buildLane, gatehouse: buildGate, 'the-bell': buildPasture, 'threshing-floor': buildThreshingFloor, 'the-deed': buildGarden, 'barn-awake': (kit) => buildBarn(kit, { awake: true }),
  'stakes-in-the-hill': buildHill, 'chalk-quarry': buildQuarry, 'timber-road': buildRoad, 'the-cap': buildCap,
  'black-smoke': buildFrost, 'company-camp': buildCamp, 'ring-it-yourself': buildLongestNight, 'the-bill': buildMorningAfter, 'gate-road': buildGateRoad, 'gate-road-dawn': (kit) => buildGateRoad(kit, { thawed: true }), 'farmhouse-snow': (kit) => buildGarden(kit, { snow: true }),
  'the-lamp-round': buildLowerYard, 'the-treadwheel': buildMillFloor, 'the-count': buildFarmhouse, 'the-low-road': buildLowRoad,
  'the-amber-wood': buildAmberWood, 'the-open-gate': buildOuterGate, 'the-last-furrow': buildLastFurrow, 'the-farmhouse': buildDiningRoom, 'the-door': buildMorning, 'the-field': buildLastField,
  'home-dusk': (kit) => buildHome(kit), 'home-night': (kit) => buildHome(kit, { night: true }) };

/**
 * The night everywhere unless a place says otherwise: colours from the top of the sky down, then each light as [colour, power].
 * `clouds` covers the sky, and `rift` opens a crack of light in it. `finish` treats the whole picture: how thick the far air is, how bright, how much
 * contrast and colour, what colour the darkest parts lean to, and how far light spills.
 */
const AIR = { sky: ['#0c1222', '#26283f', '#5a3524'], stars: 1, moon: ['#a9bfff', 3.3], rim: ['#ffad5c', 1.6], fill: ['#7d8fc4', '#4a3420', 1.1], fog: '#1b1d2c', clouds: 0, rift: 0,
  finish: { haze: 1, light: 1.25, contrast: 1, color: 1, shade: '#000000', glow: 0.55 } };

/** Where the moon or sun stands unless a place says otherwise. */
const SUN = [9, 15, 11];

const SURFACES = {
  stone: { close: 'rock', roughness: 0.85, bright: 1.7 },
  mud: { close: 'mud', roughness: 0.85, bright: 2.6 },
  snow: { bumps: 'mud', roughness: 0.94, bump: 0.7 }, // Smooth to look at, but not flat.
  wood: { texture: 'wood', roughness: 0.82, bump: 1.6 },
  hay: { texture: 'hay', roughness: 0.95, bump: 3 },
  iron: { texture: 'iron', roughness: 0.46, metalness: 0.85, bump: 0.8 },
  brass: { texture: 'iron', roughness: 0.35, metalness: 0.9, bump: 0.4 },
  water: { roughness: 0.06, metalness: 0.3 },
  flags: { close: 'cobbles', roughness: 0.36 }, // A wet stone floor.
  rock: { close: 'rock', roughness: 0.5 }, // Wet stone, for looking at closely.
};

/** Files whose pieces all share one picture, and so one material. */
const SHARED = new Set(['relics', 'herd']);
/** Materials the game makes itself. Anything else on a figure came with its model. */
const STUFF = new Set(['soft', 'wood', 'iron', 'brass', 'glow']);
/** How much each figure is lifted out of the night. The dark ones need more. */
const BRIGHT = { tallow: 1.35, nettle: 2.1, quill: 1.7, pockets: 2.3, clarion: 2.4, marrow: 1.9, tractor: 2.3, clerk: 2.4, slate: 1.8, surveyor: 1.9, ram: 1.5, ox: 1.9, crier: 2.4, trustee: 1.7, damson: 1.5, calf: 1.8 };
const brighter = (base, shade, power) => { const material = base.clone(); material.color.set(shade).multiplyScalar(power); return material; };

/** A surface whose shape comes from a picture by tools/make-surfaces.mjs, where blue is height and not part of the lean. */
function closeUp(map, shape, { roughness, bright = 1 }) {
  const material = new MeshStandardMaterial({ vertexColors: true, map, normalMap: shape, roughness, color: new Color().setScalar(bright) });
  material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize(tbn * vec3((texture2D(normalMap, vNormalMapUv).rg - 0.5) * 2.2, 1.0));'); };
  return material;
}

export function buildLitScene({ getModel, getFigure, getPiece, has, textures, settings }) {
  const s = { glow: 5, ...settings };
  const skyColors = { top: { value: new Color() }, middle: { value: new Color() }, low: { value: new Color() } };
  const stars = { value: 1 }, warmthNow = { value: 0 }, moonNow = { value: new Color() }, clouds = { value: 0 }, rift = { value: 0 }, clock = { value: 0 }, finish = { ...AIR.finish, shade: new Color() }, mixer = new Color();
  const scene = new Scene();
  const cache = {};
  const kit = {
    textures, clock,
    /** For shaders that follow the light of a place as it changes: its sky, its moon or sun, the colour of its far air, and how far it is towards its warmer light. */
    heavens: { ...skyColors, moon: moonNow }, warmth: warmthNow, get haze() { return scene.fog.color; },
    /** Someone from the cast. `shade` tints their clothes, so that a row of Hired Hands is not one man six times. */
    figure: (name, shade = '#ffffff') => getFigure(name, (base) => (STUFF.has(base.name) ? kit.stuff(base.name) : cache[`${name} ${base.name} ${shade}`] ??= brighter(base, shade, BRIGHT[name] ?? 2.1))),
    /** A piece of scenery or an animal from a file that holds several. */
    piece: (file, name) => getPiece(file, name, (base) => cache[SHARED.has(file) ? file : `${file} ${name}`] ??= (() => {
      const material = brighter(base, '#ffffff', file === 'props' ? 1.05 : file === 'chapel' ? 0.62 : file === 'relics' ? 1 : 1.5);
      if (file === 'chapel') Object.assign(material, { roughness: 1, metalness: 0, metalnessMap: null, roughnessMap: null }); // Old stone. Any shine shows how few faces it has.
      if (file === 'relics') material.vertexColors = true; // See `relic` in yard.js.
      return material;
    })()),
    /** Whether a file of pieces has been fetched. */
    has,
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
        if (kind === 'ember') return new MeshStandardMaterial({ color: '#000', emissive: '#ff8a2e', emissiveIntensity: s.glow * 0.42, emissiveMap: textures.moon }); // A fire seen from outside.
        if (kind === 'cold') return new MeshStandardMaterial({ color: '#000', emissive: '#cfe0ff', emissiveIntensity: s.glow * 0.7 }); // Light that somebody has kept.
        if (kind === 'moon') return new MeshStandardMaterial({ color: '#000', emissive: '#ff9a3e', emissiveIntensity: s.moonGlow, emissiveMap: textures.moon, fog: false });
        if (kind === 'far') return new MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false });
        if (kind === 'soft') return new MeshStandardMaterial({ vertexColors: true, roughness: 0.88, color: new Color().setScalar(1.15) });
        const look = SURFACES[kind];
        if (look.close) return closeUp(textures[`${look.close}Color`], textures[`${look.close}Shape`], look);
        const map = look.texture ? textures[look.texture] : null, bumps = look.bumps ? textures[look.bumps] : map;
        return new MeshStandardMaterial({ vertexColors: true, map, bumpMap: bumps, bumpScale: look.bump ?? 0, roughness: look.roughness, metalness: look.metalness ?? 0, flatShading: kind === 'stone' });
      })();
    },
    surface(kind, geometry) {
      const mesh = new Mesh(geometry, kit.stuff(kind));
      mesh.castShadow = !['mud', 'snow', 'water', 'far', 'moon', 'glow', 'ember', 'cold'].includes(kind);
      mesh.receiveShadow = !['far', 'moon', 'glow', 'ember', 'cold'].includes(kind);
      return mesh;
    },
    sky(geometry) {
      const mesh = new Mesh(geometry, new ShaderMaterial({
        side: BackSide, depthWrite: false,
        uniforms: { ...skyColors, stars, clouds, rift, clock },
        vertexShader: 'varying vec3 dir; void main() { dir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `varying vec3 dir; uniform vec3 top, middle, low; uniform float stars, clouds, rift, clock;
          float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          float soft(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); return mix(mix(hash(i.xyx), hash((i + vec2(1.0, 0.0)).xyx), f.x), mix(hash((i + vec2(0.0, 1.0)).xyx), hash((i + 1.0).xyx), f.x), f.y); }
          float cloud(vec2 p) { float sum = 0.0, w = 0.5; for (int i = 0; i < 5; i++) { sum += soft(p) * w; p = p * 2.03 + 3.1; w *= 0.5; } return sum; }
          void main() {
            vec3 d = normalize(dir);
            vec3 c = mix(mix(low, middle, smoothstep(-0.02, 0.16, d.y)), top, smoothstep(0.1, 0.55, d.y));
            float moon = max(0.0, dot(d, normalize(vec3(-5.0, 10.5, -62.0))));
            c += vec3(1.0, 0.55, 0.2) * (pow(moon, 90.0) * 0.2 + pow(moon, 10.0) * 0.05);
            vec3 grid = d * 110.0, cell = floor(grid);
            c += step(0.994, hash(cell)) * smoothstep(0.3, 0.05, distance(fract(grid), vec3(0.5))) * smoothstep(0.1, 0.35, d.y) * 0.7 * stars;
            if (clouds > 0.0) {
              vec2 p = d.xz / (d.y + 0.22) * 1.5 + vec2(clock * 0.006, 0.0);
              float thick = cloud(p), edge = cloud(p + vec2(0.0, 0.16)), cover = smoothstep(0.38, 0.72, thick) * clouds * smoothstep(-0.02, 0.1, d.y);
              vec3 lit = mix(top * 0.7, middle * 1.5 + vec3(0.03, 0.04, 0.06), smoothstep(-0.02, 0.16, thick - edge));
              lit += vec3(1.0, 0.5, 0.18) * (pow(moon, 24.0) * 0.55 + pow(moon, 6.0) * 0.07) * (0.35 + smoothstep(-0.05, 0.14, thick - edge));
              c = mix(c, lit, cover);
              // A crack in the night, with something older behind it.
              float line = abs(p.x * 0.42 + p.y * 0.3 + 1.35 + (cloud(p * 1.7) - 0.5) * 1.5), high = smoothstep(0.14, 0.4, d.y);
              c += (vec3(1.0, 0.62, 0.22) * exp(-line * 26.0) * 1.7 + vec3(0.75, 0.3, 0.12) * exp(-line * 5.0) * 0.4) * rift * high * (0.8 + 0.2 * sin(clock * 0.7));
            }
            gl_FragColor = vec4(c, 1.0);
          }`,
      }));
      mesh.renderOrder = -10;
      return mesh;
    },
  };

  const moon = new DirectionalLight();
  moon.position.set(...SUN);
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
    clouds.value = blend(from.clouds, to.clouds); rift.value = blend(from.rift, to.rift);
    const a = { ...AIR.finish, ...from.finish }, b = { ...AIR.finish, ...to.finish };
    for (const key of Object.keys(a)) if (key === 'shade') tint(finish.shade, a.shade, b.shade); else finish[key] = blend(a[key], b[key]);
    for (const [light, key] of [[moon, 'moon'], [rim, 'rim']]) { tint(light.color, from[key][0], to[key][0]); light.intensity = blend(from[key][1], to[key][1]); }
    tint(fill.color, from.fill[0], to.fill[0]); tint(fill.groundColor, from.fill[1], to.fill[1]); fill.intensity = blend(from.fill[2], to.fill[2]);
    tint(scene.fog.color, from.fog, to.fog);
    warmthNow.value = warmth;
    moonNow.value.copy(moon.color).multiplyScalar(moon.intensity * 0.22);
  }

  /** Lets go of a place for good, and of the shapes nothing else uses. */
  function forget(place) {
    place.root.traverse(({ geometry }) => { if (geometry?.userData.own) geometry.dispose(); });
    for (const [name, one] of Object.entries(places)) if (one === place) delete places[name];
  }

  return {
    scene, kit, skull, furnace: shed, flame, finish,
    /** How much of its light the skull has left, from 0 to 1. */
    keep: 1,
    /** How much brighter than usual the light by the shed is. Films carry it about. */
    blaze: 1,
    /** A place by its name, built the first time. */
    getPlace(name) { return places[name] ??= SCENERY[name]?.(kit) ?? buildNight(kit, MISSIONS[name]); },
    /** Shows the scenery for a state's mission, building it the first time, with its light as it should be by now. */
    setPlace(state) {
      const place = this.getPlace(state.place ?? state.mission);
      this.blaze = 1;
      if (here !== place) {
        if (here) scene.remove(here.root);
        if (here?.passing) forget(here); // No two hours on the rota share a place, so an old one is never wanted again.
        scene.add(place.root);
        here = place;
        moon.position.set(...(place.lights.sun ?? SUN));
        shed.position.copy(place.lights.shed);
        lamps.forEach((lamp, i) => { lamp.position.copy(place.lights.lamps[i]); lamp.color.set(place.lights.colors?.[i + 1] ?? '#ff9a3c'); });
        flame.set(place.lights.colors?.[0] ?? '#ff9a3c');
        shed.color.copy(flame);
      }
      if (here.wild && !here.life && (kit.has('herd') || !here.wild.herd?.length)) { here.life = bringToLife(kit, here.wild); here.root.add(here.life.root); }
      here.life?.settle();
      this.setMood(state);
      warmth = wanted;
      breathe();
      return place;
    },
    /** Lets the light drift to where a state wants it. */
    setMood(state) { wanted = here.warmth?.(state) ?? 0; here.dress?.(state); here.life?.know(state); },
    /** `surge` brightens the skull while its power is used. */
    update(time, surge = 0) {
      clock.value = time;
      flames.forEach(({ light, power }, i) => { light.intensity = power * (1 + 0.12 * Math.sin(time * 7 + i * 2) * Math.sin(time * 3.1 + i)) * (light === skull ? (1 + surge * 26) * this.keep : light === shed ? this.blaze : 1); });
      skull.distance = 8 + surge * 16;
      if (Math.abs(wanted - warmth) > 0.002) { warmth += (wanted - warmth) * 0.03; breathe(); }
    },
  };
}

// The floor of any place, worked out for every pixel like the Tool Yard's in ground.js: grass, snow, boards, chalk, straw, setts or earth.
// It is one mesh with three coverings. `land` lies round the board, `tile` is on most hexes, and `other` is on the hexes and patches a place picks.
// It can also change during a battle, for the boards that grow or are ploughed up.
import { BufferGeometry, Color, DataTexture, Float32BufferAttribute, Mesh, MeshStandardMaterial, NearestFilter, Vector2, Vector3, Vector4 } from '../../vendor/three.js';
import { COLS, ROWS, colRow, spot } from '../battle/hex.js';
import { HEX_AT, LAMPS, MIDDLE, RINGS, THROWN, WIDE, WINDOWS, hexDepth, paint } from './ground.js';

/** The average colour of each picture, as tools/make-surfaces.mjs prints it. A covering's own colour takes its place. */
const MEAN = { cobbles: [0.109, 0.099, 0.082], mud: [0.109, 0.064, 0.029], rock: [0.386, 0.374, 0.325], grass: [0.231, 0.212, 0.108], planks: [0.278, 0.182, 0.094] };
const TALL = 16; // The most rows the board can have.
const HEIGHTS = { rough: -0.1, trench: -0.13 };
const TOP = 0.582; // Raised hexes.

/**
 * What a covering can be. `wide` is how far one picture stretches, `relief` how much it catches the light, `plain` how far its own marks are
 * smoothed away, `shine` how wet it looks, and `cut` how clearly each hex is its own piece, as slabs are and grass is not.
 */
const COVERINGS = {
  grass: { picture: 'grass', wide: 2.7, relief: 1.5, plain: 0, rough: 0.86, cut: 0, colors: ['#3d4a2a', '#5d6a3a'] },
  straw: { picture: 'grass', wide: 2.2, relief: 1.7, plain: 0, rough: 0.9, cut: 0, colors: ['#7a5a2c', '#a88446'] },
  earth: { picture: 'mud', wide: 3.1, relief: 1.7, plain: 0.1, rough: 0.8, cut: 0, colors: ['#3b2b1f', '#5a4431'] },
  slabs: { picture: 'rock', wide: 2.6, relief: 1.8, plain: 0, rough: 0.72, cut: 1, colors: ['#4a4a48', '#6b675c'] },
  setts: { picture: 'cobbles', wide: 4.2, relief: 1.5, plain: 0.2, rough: 0.7, cut: 0, colors: ['#45444a', '#5c574f'] },
  chalk: { picture: 'rock', wide: 3.4, relief: 2.2, plain: 0.1, rough: 0.95, cut: 0.8, colors: ['#a79f8d', '#cbc3b0'] },
  gravel: { picture: 'cobbles', wide: 1.5, relief: 1.2, plain: 0.35, rough: 0.92, cut: 0, colors: ['#857a66', '#a4987f'] },
  snow: { picture: 'mud', wide: 4.6, relief: 0.75, plain: 0.93, rough: 0.8, cut: 0, colors: ['#8f9db8', '#c3cede'] },
  planks: { picture: 'planks', wide: 4.4, relief: 1.6, plain: 0, rough: 0.6, cut: 0, colors: ['#5b4029', '#7a5a3a'] },
  carpet: { picture: 'mud', wide: 0.8, relief: 0.35, plain: 0.88, rough: 1, cut: 0, colors: ['#5a1f25', '#742a2e'] },
};

const SHAPE = /* glsl */`
  uniform sampler2D landColor, landShape, tileColor, tileShape, otherColor, otherShape, painted, cells, noise;
  uniform vec4 landHow, tileHow, otherHow; // Pictures to a unit, relief, plainness and roughness.
  uniform vec3 landLow, landHigh, tileLow, tileHigh, otherLow, otherHigh, landMean, tileMean, otherMean, cuts;
  uniform float clock, rainfall, rows, grown, warmth, wet, water, joint, dapple, glitter, furrows, veins, outside, frames, seal;
  uniform vec2 hole;
  uniform vec3 lampAt[${LAMPS}], lampColor, skyHigh, skyLow, moonColor, windowCold, windowWarm;
  uniform vec4 windowAt[${WINDOWS}]; // Its middle, where its light starts, its half width and how far it falls.
  varying vec3 ground;
  ${HEX_AT}
  ${RINGS}
  /** The sky, for puddles to hold. */
  vec3 skyIn(vec3 d) {
    vec2 p = d.xz / max(d.y, 0.12) * 0.42 + vec2(clock * 0.004, 0.0);
    float cloud = texture2D(noise, p).b * 0.6 + texture2D(noise, p * 2.3 + 0.4).b * 0.4;
    return mix(skyLow, skyHigh, smoothstep(0.0, 0.5, d.y)) + moonColor * (smoothstep(0.36, 0.62, cloud) * 0.3 + smoothstep(0.52, 0.66, cloud) * 0.4) * smoothstep(0.02, 0.3, d.y);
  }
  ${THROWN}
  /** The old seal in the floor: rings and pointed arches, like a church window laid flat. 1 on its lines. */
  float sealed(vec2 p) {
    float r = length(p), turn = atan(p.x, p.y) * 1.9098593, side = abs(fract(turn) - 0.5) * 2.0, line = 9.0;
    for (int i = 0; i < 3; i++) {
      float ring = 2.3 + float(i) * 2.55;
      line = min(line, min(abs(r - ring), abs(r - ring - 0.17)));
      line = min(line, abs(r - ring - 0.17 - 1.9 * sqrt(max(0.0, 1.0 - side * side * 0.96)) + 0.05) + step(ring + 2.4, r) * 9.0 + step(r, ring) * 9.0);
    }
    line = min(line, min(abs(r - 0.7), side * r * 0.26 + step(r, 0.7) * 9.0 + step(2.3, r) * 9.0));
    return smoothstep(0.055, 0.02, line);
  }
  vec3 tint(sampler2D picture, vec2 at, vec4 how, vec3 mean, vec3 low, vec3 high, float k) { return mix(texture2D(picture, at).rgb / mean, vec3(1.0), how.z) * mix(low, high, k); }`;

/**
 * Lays a floor. `cover(cell, kind, col, row)` says what a hex has on it: 'tile' (or nothing), 'other' or 'land'.
 * `land`, `tile` and `other` are each the name of a covering, or { is: name, ...anything to change }.
 * `places` lists what is painted from above, as in ground.js: `dark`, `water`, and `other`. `hole` is where a hex is missing, [x, z]. `fall` lets the ground drop away beyond a distance, for hilltops.
 * The rest are amounts from 0 to 1: how `wet` it is, how much `water` stands on it, how dark the `joint` between hexes is, how broken the light is (`dapple`),
 * how much it sparkles (`glitter`), ploughed ridges on `other` (`furrows`), light in trenches (`veins`), the iron frame riveted round each hex (`frames`), the great wheel of brass let into the floor (`seal`), and how bright the ground beyond the board is (`outside`).
 */
export function layFloor(kit, { terrain, land = 'earth', tile = 'grass', other = 'earth', cover = () => 'tile', places = {}, hole = null, lamps = [], windows = [], windowColors = ['#9fb8ff', '#ffc27a'], fall = null,
  wet = 0.3, water = 0, rainfall = 0, joint = 0.6, dapple = 0, glitter = 0, furrows = 0, veins = 0, outside = 0.8, frames = 0, seal = 0, lampColor = '#ff9a3c', base = 0.16 }) {
  const uniforms = {
    noise: { value: kit.textures.mudShape }, painted: { value: null }, cells: { value: null }, clock: kit.clock, warmth: kit.warmth, rows: { value: ROWS }, grown: { value: 1 }, hole: { value: new Vector2(...(hole ?? [0, -99])) }, cuts: { value: new Vector3() },
    skyHigh: kit.heavens.top, skyLow: kit.heavens.middle, moonColor: kit.heavens.moon, lampColor: { value: new Color(lampColor) },
    windowCold: { value: new Color(windowColors[0]) }, windowWarm: { value: new Color(windowColors[1]) },
    lampAt: { value: Array.from({ length: LAMPS }, (_, i) => lamps[i] ?? new Vector3(0, -99, 0)) }, windowAt: { value: Array.from({ length: WINDOWS }, (_, i) => (windows[i] ? new Vector4(...windows[i]) : new Vector4(0, -99, 1, 1))) },
  };
  // Everything beyond the board sinks into the dark, so that the fight is what is lit.
  outside *= 0.68;
  for (const [name, value] of Object.entries({ rainfall, wet, water, joint, dapple, glitter, furrows, veins, outside, frames, seal })) uniforms[name] = { value };
  Object.entries({ land, tile, other }).forEach(([slot, wanted], i) => {
    const { is, ...own } = typeof wanted === 'string' ? { is: wanted } : wanted, look = { ...COVERINGS[is], ...own };
    uniforms[`${slot}Color`] = { value: kit.textures[`${look.picture}Color`] };
    uniforms[`${slot}Shape`] = { value: kit.textures[`${look.picture}Shape`] };
    uniforms[`${slot}How`] = { value: new Vector4(1 / look.wide, look.relief, look.plain, look.rough) };
    uniforms[`${slot}Mean`] = { value: new Vector3(...MEAN[look.picture]) };
    uniforms[`${slot}Low`] = { value: new Color(look.colors[0]) };
    uniforms[`${slot}High`] = { value: new Color(look.colors[1]) };
    uniforms.cuts.value.setComponent(i, look.cut);
  });

  const material = new MeshStandardMaterial({ roughness: 1, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const swap = (stage, part, code) => { shader[stage] = shader[stage].replace(`#include <${part}>`, code); };
    swap('vertexShader', 'common', '#include <common>\nvarying vec3 ground;');
    swap('vertexShader', 'begin_vertex', '#include <begin_vertex>\nground = position;');
    swap('fragmentShader', 'common', `#include <common>\n${SHAPE}`);
    swap('fragmentShader', 'color_fragment', /* glsl */`
      vec3 plan = texture2D(painted, (ground.xz - vec2(${MIDDLE.map((v) => v.toFixed(1))})) / ${WIDE.toFixed(1)} + 0.5).rgb;
      float broad = texture2D(noise, ground.xz / 13.0).b, patchy = texture2D(noise, ground.xz / 5.3 + 0.3).b;
      vec2 cell; vec4 hex = hexAt(ground.xz, rows, cell);
      if (distance(ground.xz, hole) < 0.86) discard;
      vec4 one = hex.w > 0.0 ? texture2D(cells, (cell + 0.5) / vec2(${COLS.toFixed(1)}, ${TALL.toFixed(1)})) : vec4(0.0);
      // A hex that has only just joined the board comes up out of the land.
      float onHex = one.r > 0.9 ? 1.0 : one.r > 0.1 ? smoothstep(patchy * 0.8, patchy * 0.8 + 0.2, grown) : 0.0, rim = hex.z * step(0.05, onHex);
      float isOther = max(step(0.9, one.g), smoothstep(0.42, 0.58, plan.b + (patchy - 0.5) * 0.7) * (1.0 - onHex)), isTile = onHex * step(one.g, 0.6) * step(0.4, one.g) * (1.0 - isOther);
      float isLand = max(0.0, 1.0 - isOther - isTile), cut = dot(cuts, vec3(isLand * onHex, isTile, isOther * onHex));
      vec2 shift = hex.w * vec2(7.3, 3.1);
      vec2 landUv = ground.xz * landHow.x + shift * cuts.x * onHex, tileUv = ground.xz * tileHow.x + shift * cuts.y, otherUv = ground.xz * otherHow.x + shift * cuts.z * onHex;
      vec3 landIs = texture2D(landShape, landUv).rgb, tileIs = texture2D(tileShape, tileUv).rgb, otherIs = texture2D(otherShape, otherUv).rgb;
      // Neighbours on the board differ a little, and so do patches of open ground.
      float vary = clamp(mix(broad * 1.6 - 0.3, hex.w * 0.75 + patchy * 0.5 - 0.15, onHex), 0.0, 1.0);
      vec3 tone = tint(landColor, landUv, landHow, landMean, landLow, landHigh, vary) * isLand + tint(tileColor, tileUv, tileHow, tileMean, tileLow, tileHigh, vary) * isTile + tint(otherColor, otherUv, otherHow, otherMean, otherLow, otherHigh, vary) * isOther;
      vec4 how = landHow * isLand + tileHow * isTile + otherHow * isOther;
      vec3 bumps = landIs * isLand + tileIs * isTile + otherIs * isOther;
      float ridge = furrows * isOther, wave = ground.x * 10.5 + sin(ground.z * 1.3) * 0.35;
      float height = mix(bumps.b, sin(wave) * 0.5 + 0.5, ridge * 0.75);
      float trench = one.a * onHex;
      // The joint round each hex: a clean cut between slabs, a trodden line in grass.
      float ragged = (bumps.b - 0.5) * mix(0.13, 0.05, cut);
      float groove = smoothstep(0.9, 0.965, rim + ragged) * onHex * joint;
      float level = plan.g * 1.1 * step(ground.y, 0.4) + water * 1.3 + (broad - 0.5) * 0.9 - 0.42 + groove * 0.2 * water - ridge * 0.05;
      float pool = smoothstep(0.0, 0.1, level - height * 0.62) * step(0.001, max(water, plan.g)) * (1.0 - trench);
      tone *= 0.78 + broad * 0.44;
      tone *= mix(1.0, 0.55 + height * 0.75, ridge);
      tone *= mix(outside, 1.0, max(onHex, smoothstep(9.0, 7.0, abs(ground.x)) * smoothstep(11.0, 8.0, abs(ground.z)) * 0.4));
      tone *= 1.0 - groove * mix(0.55, 0.8, cut);
      tone *= 1.0 - trench * smoothstep(1.0, 0.2, rim) * 0.72;
      // Black iron riveted round each hex, and brass let into the floor.
      vec2 middle = vec2((cell.x - 3.0 + (mod(cell.y, 2.0) > 0.5 ? 0.25 : -0.25)) * 1.7320508, (cell.y - (rows - 1.0) / 2.0) * 1.5), off = ground.xz - middle;
      float a = atan(off.x, off.y), corner = a - floor(a / 1.0471976 + 0.5) * 1.0471976, rivet = smoothstep(0.05, 0.03, distance(vec2(sin(corner), cos(corner)) * length(off), vec2(0.0, 0.9)));
      float iron = frames * onHex * (1.0 - groove) * (1.0 - trench) * smoothstep(0.835, 0.85, rim) * (1.0 - smoothstep(0.4, 0.75, bumps.b) * 0.25), brass = seal * sealed(ground.xz) * (1.0 - iron) * (1.0 - groove * 0.7) * smoothstep(0.25, 0.42, patchy + bumps.b * 0.35);
      tone = mix(tone, vec3(0.03, 0.032, 0.04) + vec3(0.09, 0.045, 0.02) * smoothstep(0.45, 0.6, patchy) + vec3(0.12) * rivet, iron);
      tone = mix(tone, vec3(0.34, 0.2, 0.07), brass * 0.8);
      float damp = clamp(wet + level * 0.5 * wet, 0.0, 1.0);
      diffuseColor.rgb = tone * mix(1.0, 0.6, damp) * mix(1.0, 0.3, pool);`);
    swap('fragmentShader', 'roughnessmap_fragment', 'float roughnessFactor = mix(mix(how.w, 0.42, damp) + groove * 0.2, 0.09, pool);\nroughnessFactor = mix(roughnessFactor, 0.4, max(iron, brass));');
    swap('fragmentShader', 'normal_fragment_maps', /* glsl */`
      vec2 lean = (bumps.rg - 0.5) * how.y;
      lean.x -= cos(wave) * ridge * 0.75;
      lean += hex.xy * smoothstep(0.8, 0.93, rim) * (1.0 - groove) * onHex * mix(0.35, 0.85, cut) * joint;
      lean -= hex.xy * trench * smoothstep(0.35, 0.8, rim) * 1.2;
      lean *= 1.0 - pool;
      lean = mix(lean, hex.xy * (smoothstep(0.92, 0.96, rim) - smoothstep(0.86, 0.835, rim)) * 0.7, iron);
      vec3 up = normalize(vec3(lean.x, 1.0, lean.y) + vec3(rings(ground.xz), 0.0).xzy * pool);
      normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);`);
    swap('fragmentShader', 'emissivemap_fragment', /* glsl */`
      float windowLight = 0.0;
      for (int i = 0; i < ${WINDOWS}; i++) windowLight += thrown(ground.xz, windowAt[i]);
      totalEmissiveRadiance += (diffuseColor.rgb + 0.012) * mix(windowCold, windowWarm, warmth) * windowLight * 5.0 * (0.55 + 0.45 * up.z + 0.4 * height);
      totalEmissiveRadiance += lampColor * brass * 0.34 * (0.6 + 0.4 * sin(clock * 0.6 - length(ground.xz) * 0.9));
      // Light that was under the ground, once something has let it out.
      float seam = trench * smoothstep(0.75, 0.0, rim) * smoothstep(0.62, 0.3, patchy * 0.5 + bumps.b * 0.5);
      totalEmissiveRadiance += lampColor * seam * veins * (3.2 + sin(clock * 1.7 + hex.w * 9.0));`);
    swap('fragmentShader', 'opaque_fragment', /* glsl */`
      vec3 look = normalize(ground - cameraPosition), back = reflect(look, normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.35)));
      back.y = abs(back.y);
      float glance = 0.42 + 0.58 * pow(1.0 - max(0.0, -look.y), 3.0);
      vec3 held = skyIn(back);
      for (int i = 0; i < ${LAMPS}; i++) {
        vec3 to = lampAt[i] - ground; float along = max(0.0, dot(to, back)), miss = length(to - back * along);
        held += lampColor * (exp(-miss * miss * 9.0) * 5.0 + exp(-miss * 2.2) * 0.5) * step(0.01, along);
      }
      plan.r = max(plan.r, step(0.5, ground.y)); // Nothing up there is in the shade.
      // Light that comes through leaves, or between clouds.
      float through = texture2D(noise, ground.xz / 8.5 + vec2(clock * 0.006, clock * 0.003)).b * 0.6 + texture2D(noise, ground.xz / 3.4 - clock * 0.004).b * 0.4;
      outgoingLight *= mix(1.0, 0.42 + smoothstep(0.38, 0.62, through) * 1.35, dapple);
      outgoingLight = outgoingLight * mix(0.2, 1.0, plan.r) + held * glance * (pool + (1.0 - pool) * damp * 0.05) * mix(0.45, 1.0, plan.r);
      // Frost and new snow: grains that flash as the view moves.
      vec2 grain = floor(ground.xz * 34.0); float own = fract(sin(dot(grain, vec2(41.3, 289.1))) * 9517.3);
      outgoingLight += moonColor * step(0.972, own) * smoothstep(0.75, 1.0, sin(own * 900.0 + dot(look, vec3(37.0, 11.0, 23.0)) + clock * 0.5)) * glitter * (1.0 - pool) * plan.r * smoothstep(0.42, 0.1, distance(fract(ground.xz * 34.0), vec2(0.5)));
      #include <opaque_fragment>`);
  };

  const mesh = new Mesh(new BufferGeometry(), material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  let fresh = null; // Hexes that have just joined the board.
  const floor = {
    mesh,
    /** Lays it again for changed ground. `added` holds hexes that `rise` will bring up. */
    lay(ground, added = null) {
      if (added) fresh = new Set(added);
      uniforms.rows.value = ROWS;
      mesh.geometry.dispose();
      mesh.geometry = sheet(ground, base, fall);
      for (const key of ['painted', 'cells']) uniforms[key].value?.dispose();
      uniforms.painted.value = paint(marks(ground, places));
      uniforms.cells.value = record(ground, cover, fresh);
    },
    rise(t) { uniforms.grown.value = t; },
    reset() { fresh = null; uniforms.grown.value = 1; },
  };
  floor.lay(terrain);
  return floor;
}

/** One dot for each hex: is it on the board, what covers it, and is it a trench. */
function record(terrain, cover, fresh) {
  const data = new Uint8Array(COLS * TALL * 4);
  terrain.forEach((kind, cell) => {
    if (kind === 'dark') return;
    const on = cover(cell, kind, ...colRow(cell)) || 'tile';
    data.set([fresh?.has(cell) ? 128 : 255, { land: 0, tile: 128, other: 255 }[on], 0, kind === 'trench' ? 255 : 0], cell * 4);
  });
  const texture = new DataTexture(data, COLS, TALL);
  texture.minFilter = texture.magFilter = NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Shade under everything that stands on the board, added to what the place asks for. */
function marks(terrain, { dark = [], water = [], other = [] }) {
  const shade = [...dark];
  terrain.forEach((kind, cell) => {
    const { x, z } = spot(cell);
    if (['bale', 'wall', 'cart', 'trough'].includes(kind)) shade.push([x, z + 0.05, 1.05, 0.98, 0.6]);
    if (kind === 'step') shade.push([x, z + 0.75, 1.1, 0.5, 0.45]);
  });
  return { dark: shade, water, mud: other };
}

function sheet(terrain, base, fall) {
  const at = [], up = [], index = [], N = 50, SPAN = 40;
  // Close together near the board, far apart beyond it.
  const spread = (i) => { const t = (i / N) * 2 - 1; return (t * 0.55 + t ** 3 * 0.45) * SPAN; };
  const low = terrain.flatMap((kind, cell) => (HEIGHTS[kind] ? [{ ...spot(cell), y: base + HEIGHTS[kind] }] : []));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = spread(i), z = spread(j) - 2, depth = Math.abs(x) < 9 && Math.abs(z) < 13 ? hexDepth(x, z) : 9;
    let y = depth < 1.02 ? base : Math.max(-0.02, base - (depth - 1.02) * 0.11) + Math.sin(x * 1.7 + z) * Math.sin(z * 1.3 - x * 0.4) * Math.min(0.03, (depth - 1) * 0.03);
    for (const c of low) { const d = Math.hypot(x - c.x, z - c.z); if (d < 0.95) y = base + (c.y - base) * Math.min(1, (0.95 - d) * 3); }
    if (fall) { const far = Math.hypot(x, z / (fall.deep ?? 1)) - fall.from; if (far > 0) y -= Math.min(fall.most ?? 5, far * far * 0.035 + far * 0.08); }
    at.push(x, y, z); up.push(0, 1, 0);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  terrain.forEach((kind, cell) => {
    if (kind !== 'step') return;
    const { x, z } = spot(cell), first = at.length / 3;
    at.push(x, TOP, z); up.push(0, 1, 0);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; at.push(x + Math.sin(a) * 0.975, TOP, z + Math.cos(a) * 0.975); up.push(0, 1, 0); index.push(first, first + 1 + k, first + 1 + ((k + 1) % 6)); }
  });
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  shape.setAttribute('normal', new Float32BufferAttribute(up, 3));
  shape.setIndex(index);
  return shape;
}

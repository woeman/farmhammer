// A wet yard floor, worked out for every pixel: cobbles running into mud, worn slabs for the hexes, puddles that hold the sky and the lamps,
// rings where rain lands, and window light thrown across the ground. One mesh, so it is one thing to draw.
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Mesh, MeshStandardMaterial, Vector3, Vector4 } from '../../vendor/three.js';
import { COLS, ROWS, spot } from '../battle/hex.js';

/** The square of ground that `paint` covers: its middle, and its width. */
export const MIDDLE = [0, 1], WIDE = 34;
export const LAMPS = 6, WINDOWS = 5;

/**
 * Paints where things are, seen from above. Red is how open the ground is to the sky, green is standing water, blue is mud.
 * dark, water and mud each take [x, z, half width, half depth, strength].
 */
export function paint({ dark = [], water = [], mud = [] }) {
  const size = 512, canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f00';
  ctx.fillRect(0, 0, size, size);
  const blob = ([x, z, w, d, strength = 1], blend, [r, g, b], hard) => {
    ctx.save();
    ctx.globalCompositeOperation = blend;
    ctx.translate(((x - MIDDLE[0]) / WIDE + 0.5) * size, ((z - MIDDLE[1]) / WIDE + 0.5) * size);
    ctx.scale((w / WIDE) * size, (d / WIDE) * size);
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1), at = (k) => (blend === 'multiply' ? `rgb(${255 - (255 - r) * k},${255 - (255 - g) * k},${255 - (255 - b) * k})` : `rgb(${r * k},${g * k},${b * k})`);
    fade.addColorStop(0, at(strength));
    fade.addColorStop(hard, at(strength));
    fade.addColorStop(1, at(0));
    ctx.fillStyle = fade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  };
  for (const one of dark) blob(one, 'multiply', [0, 255, 255], 0.45);
  for (const one of water) blob(one, 'lighter', [0, 255, 0], 0.3);
  for (const one of mud) blob(one, 'lighter', [0, 0, 255], 0.5);
  const texture = new CanvasTexture(canvas);
  texture.flipY = false;
  return texture;
}

/** How far a point is into its hex: 0 in the middle, 1 at the edge, more than 1 off the board. */
export function hexDepth(x, z) {
  let best = 9;
  for (let cell = 0; cell < COLS * ROWS; cell++) {
    const c = spot(cell), dx = Math.abs(x - c.x), dz = Math.abs(z - c.z);
    best = Math.min(best, Math.max(dx, dx * 0.5 + dz * 0.866) / 0.866);
  }
  return best;
}

const HEX_AT = /* glsl */`
  // Where a point sits in its hex: which way the nearest side is, how near (1 is the edge), and a number of the hex's own. No hex has w = 0.
  vec4 hexAt(vec2 p, float rows, out vec2 cell) {
    float row = p.y / 1.5 + (rows - 1.0) / 2.0, best = 1e3; vec2 off = vec2(0.0); cell = vec2(-1.0);
    for (int i = 0; i < 2; i++) {
      float r = floor(row) + float(i), shift = mod(r, 2.0) > 0.5 ? 0.25 : -0.25, c = floor(p.x / 1.7320508 + 3.0 - shift + 0.5);
      vec2 d = p - vec2((c - 3.0 + shift) * 1.7320508, (r - (rows - 1.0) / 2.0) * 1.5);
      if (dot(d, d) < best) { best = dot(d, d); off = d; cell = vec2(c, r); }
    }
    if (cell.x < 0.0 || cell.x > ${(COLS - 1).toFixed(1)} || cell.y < 0.0 || cell.y > rows - 1.0) return vec4(0.0);
    vec2 a = abs(off); float slant = a.x * 0.5 + a.y * 0.8660254;
    vec2 way = a.x > slant ? vec2(sign(off.x), 0.0) : vec2(0.5, 0.8660254) * sign(off);
    return vec4(way, max(a.x, slant) / 0.8660254, 0.05 + 0.95 * fract(sin(dot(cell, vec2(12.99, 78.23))) * 43758.5));
  }`;
const RINGS = /* glsl */`
  // The lean of the water where drops land.
  vec2 rings(vec2 p) {
    vec2 lean = vec2(0.0);
    for (int i = 0; i < 2; i++) {
      vec2 q = p * (1.5 + float(i) * 0.6) + float(i) * 7.3, cell = floor(q);
      float own = fract(sin(dot(cell, vec2(41.3, 289.1))) * 9517.3), age = fract(clock * 0.8 + own);
      vec2 d = fract(q) - 0.5 - (vec2(own, fract(own * 57.0)) - 0.5) * 0.4;
      float far = length(d) + 1e-4, wave = sin((far - age * 0.42) * 62.0) * smoothstep(0.07, 0.0, abs(far - age * 0.42)) * (1.0 - age);
      lean += d / far * wave;
    }
    return lean * 0.22 * rainfall;
  }`;
const THROWN = /* glsl */`
  /** The shape a pointed window throws: 1 in its light. */
  float thrown(vec2 p, vec4 w) {
    float v = (p.y - w.y) / w.w; if (v < 0.0 || v > 1.0) return 0.0;
    float u = abs(p.x - w.x * (1.0 + v * 0.12)) / (w.z * (1.0 + v * 0.55)), soft = 0.05 + v * 0.14;
    float side = v < 0.62 ? 1.0 : sqrt(max(0.0, 1.0 - pow((v - 0.62) / 0.38, 1.6)));
    float light = 1.0 - smoothstep(side - soft, side + soft, u);
    light *= smoothstep(0.03, 0.05 + soft, u) * smoothstep(0.0, 0.03 + soft * 0.4, abs(fract(v * 3.2) - 0.5) - 0.01 + (v > 0.62 ? 1.0 : 0.0));
    return light * (1.0 - v * 0.55) * smoothstep(0.0, 0.05, v);
  }`;
export { HEX_AT, RINGS, THROWN };

const SHAPE = /* glsl */`
  uniform sampler2D stoneColor, stoneShape, mudColor, mudShape, slabColor, slabShape, painted;
  uniform float clock, rainfall;
  uniform vec3 lampAt[${LAMPS}], lampColor, skyHigh, skyLow, moonColor;
  uniform vec4 windowAt[${WINDOWS}]; // Its middle, where its light starts, its half width and how far it falls.
  varying vec3 ground;

  ${HEX_AT}
  ${RINGS}
  /** Moonlit cloud, for puddles to hold. */
  vec3 skyIn(vec3 d) {
    vec2 p = d.xz / max(d.y, 0.12) * 0.42 + vec2(clock * 0.004, 0.0);
    float cloud = texture2D(mudShape, p).b * 0.6 + texture2D(mudShape, p * 2.3 + 0.4).b * 0.4;
    float lit = smoothstep(0.36, 0.62, cloud), moon = max(0.0, dot(d, normalize(vec3(-5.0, 10.5, -62.0))));
    return mix(skyLow, skyHigh, smoothstep(0.0, 0.5, d.y)) + moonColor * (lit * lit * 0.8 + smoothstep(0.52, 0.66, cloud) * 1.1) * smoothstep(0.02, 0.3, d.y) + lampColor * (pow(moon, 220.0) * 1.4 + pow(moon, 14.0) * 0.12);
  }
  ${THROWN}`;

/**
 * The floor of a place. `terrain` says which hexes sink or rise, `floor` how high a hex is.
 * `lamps` are the lights that puddles show, up to ${LAMPS}. `windows` are [x, z, half width, reach], up to ${WINDOWS}.
 * `pools` are discs of the same water higher up, such as in a trough: [x, y, z, half width, half depth]. Paint water under them too.
 */
export function wetGround({ surfaces, terrain, floor, base, lamps, windows, pools = [], places, clock, colors }) {
  const at = [], corner = [], index = [], N = 46, SPAN = 40;
  // Close together near the board, far apart beyond it.
  const spread = (i) => { const t = (i / N) * 2 - 1; return (t * 0.55 + t ** 3 * 0.45) * SPAN; };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = spread(i), z = spread(j) - 2, depth = hexDepth(x, z);
    let y = depth < 1.02 ? base : Math.max(-0.02, base - (depth - 1.02) * 0.11) + Math.sin(x * 1.7 + z) * Math.sin(z * 1.3 - x * 0.4) * Math.min(0.03, (depth - 1) * 0.03);
    terrain.forEach((kind, cell) => { if (kind === 'rough') { const c = spot(cell), d = Math.hypot(x - c.x, z - c.z); if (d < 0.95) y = base + (floor(cell) - 0.03 - base) * Math.min(1, (0.95 - d) * 3); } });
    at.push(x, y, z);
    corner.push(0, 1, 0);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
  // The tops of raised hexes are the same floor, higher up.
  terrain.forEach((kind, cell) => {
    if (kind !== 'step') return;
    const { x, z } = spot(cell), first = at.length / 3;
    at.push(x, 0.582, z); corner.push(0, 1, 0);
    for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; at.push(x + Math.sin(a) * 0.975, 0.582, z + Math.cos(a) * 0.975); corner.push(0, 1, 0); index.push(first, first + 1 + k, first + 1 + ((k + 1) % 6)); }
  });
  for (const [x, y, z, w, d] of pools) {
    const first = at.length / 3, sides = 20;
    at.push(x, y, z); corner.push(0, 1, 0);
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; at.push(x + Math.sin(a) * w, y, z + Math.cos(a) * d); corner.push(0, 1, 0); index.push(first, first + 1 + k, first + 1 + ((k + 1) % sides)); }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  shape.setAttribute('normal', new Float32BufferAttribute(corner, 3));
  shape.setIndex(index);

  const fill = (list, most, make, none) => Array.from({ length: most }, (_, i) => (list[i] ? make(list[i]) : none));
  const uniforms = {
    stoneColor: { value: surfaces.cobblesColor }, stoneShape: { value: surfaces.cobblesShape }, mudColor: { value: surfaces.mudColor }, mudShape: { value: surfaces.mudShape }, slabColor: { value: surfaces.rockColor }, slabShape: { value: surfaces.rockShape },
    painted: { value: paint(places) }, clock, rainfall: { value: 1 },
    lampAt: { value: fill(lamps, LAMPS, (v) => v, new Vector3(0, -99, 0)) }, lampColor: { value: colors.lamp }, skyHigh: { value: colors.high }, skyLow: { value: colors.low }, moonColor: { value: colors.moon },
    windowAt: { value: fill(windows, WINDOWS, (v) => new Vector4(...v), new Vector4(0, -99, 1, 1)) },
  };
  const material = new MeshStandardMaterial({ roughness: 1, metalness: 0 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const swap = (stage, part, code) => { shader[stage] = shader[stage].replace(`#include <${part}>`, code); };
    swap('vertexShader', 'common', '#include <common>\nvarying vec3 ground;');
    swap('vertexShader', 'begin_vertex', '#include <begin_vertex>\nground = position;');
    swap('fragmentShader', 'common', `#include <common>\n${SHAPE}`);
    swap('fragmentShader', 'color_fragment', /* glsl */`
      vec2 spotUv = ground.xz / 4.2;
      vec3 plan = texture2D(painted, (ground.xz - vec2(${MIDDLE.map((v) => v.toFixed(1))})) / ${WIDE.toFixed(1)} + 0.5).rgb;
      vec3 stoneIs = texture2D(stoneShape, spotUv).rgb, mudIs = texture2D(mudShape, ground.xz / 3.1).rgb;
      float broad = texture2D(mudShape, ground.xz / 13.0).b;
      vec2 cell; vec4 hex = hexAt(ground.xz, ${ROWS.toFixed(1)}, cell);
      float onHex = step(0.001, hex.w), rim = hex.z * onHex;
      // Mud works in between the stones first, then over them.
      float muddy = smoothstep(0.35, 0.75, plan.b * 1.15 + (mudIs.b - 0.5) * 0.5 - (stoneIs.b - 0.5) * 0.45);
      // Each hex is one worn slab, cut from its own part of the picture, with a wet joint round it.
      vec2 slabUv = ground.xz / 2.6 + hex.w * vec2(7.3, 3.1);
      vec3 slabIs = texture2D(slabShape, slabUv).rgb;
      float groove = smoothstep(0.925, 0.965, rim + (slabIs.b - 0.5) * 0.05), slab = onHex * (1.0 - groove) * (1.0 - muddy);
      float height = mix(mix(stoneIs.b * 0.8, 0.2 + slabIs.b * 0.5, slab), mudIs.b * 0.6, muddy);
      float level = plan.g * 1.1 + (broad - 0.5) * 0.9 - 0.22 + groove * 0.3;
      float pool = smoothstep(0.0, 0.1, level - height * 0.62);
      vec3 tone = mix(texture2D(stoneColor, spotUv).rgb * vec3(0.42, 0.52, 0.52), texture2D(slabColor, slabUv).rgb * mix(vec3(0.22, 0.29, 0.31), vec3(0.34, 0.36, 0.30), hex.w), slab);
      tone = mix(tone, texture2D(mudColor, ground.xz / 3.1).rgb * 0.7, muddy);
      tone *= 0.72 + broad * 0.56;
      tone *= 1.0 - groove * 0.78;
      float damp = clamp(0.55 + level * 0.8, 0.35, 1.0);
      diffuseColor.rgb = tone * mix(1.0, 0.55, damp) * mix(1.0, 0.3, pool);`);
    swap('fragmentShader', 'roughnessmap_fragment', 'float roughnessFactor = mix(mix(0.85, 0.42, damp) + groove * 0.2, 0.09, pool);');
    swap('fragmentShader', 'normal_fragment_maps', /* glsl */`
      vec2 lean = mix(mix((stoneIs.rg - 0.5) * 1.5, (slabIs.rg - 0.5) * 1.7, slab), (mudIs.rg - 0.5) * 1.6, muddy) * (1.0 - pool);
      lean += hex.xy * smoothstep(0.84, 0.93, rim) * (1.0 - groove) * 0.9 * (1.0 - pool);
      vec3 up = normalize(vec3(lean.x, 1.0, lean.y) + vec3(rings(ground.xz), 0.0).xzy * pool);
      normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);`);
    swap('fragmentShader', 'emissivemap_fragment', /* glsl */`
      float windowLight = 0.0;
      for (int i = 0; i < ${WINDOWS}; i++) windowLight += thrown(ground.xz, windowAt[i]);
      totalEmissiveRadiance += (diffuseColor.rgb + 0.012) * lampColor * windowLight * 6.0 * (0.55 + 0.45 * up.z + 0.4 * height);`);
    swap('fragmentShader', 'opaque_fragment', /* glsl */`
      vec3 look = normalize(ground - cameraPosition), back = reflect(look, normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.35)));
      back.y = abs(back.y);
      float glance = 0.42 + 0.58 * pow(1.0 - max(0.0, -look.y), 3.0);
      vec3 held = skyIn(back);
      for (int i = 0; i < ${LAMPS}; i++) {
        vec3 to = lampAt[i] - ground; float along = max(0.0, dot(to, back)), miss = length(to - back * along);
        held += lampColor * (exp(-miss * miss * 9.0) * 5.0 + exp(-miss * 2.2) * 0.5) * step(0.01, along);
      }
      plan.r = max(plan.r, step(0.6, ground.y)); // Nothing up there is in the shade.
      outgoingLight = outgoingLight * mix(0.16, 1.0, plan.r) + held * glance * (pool + (1.0 - pool) * damp * 0.05 * (1.0 - muddy)) * mix(0.45, 1.0, plan.r);
      #include <opaque_fragment>`);
  };
  const mesh = new Mesh(shape, material);
  mesh.receiveShadow = true;
  return mesh;
}

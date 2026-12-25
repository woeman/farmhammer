// Air you can see: rain, mist, fire, embers and shafts of light. Each is one thing to draw, and moves by itself from `clock`, a shared uniform in seconds.
import { AdditiveBlending, BufferGeometry, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, PlaneGeometry, Points, ShaderMaterial, Vector3 } from '../../vendor/three.js';

const LAMPS = 6;
const lampList = (lamps) => ({ value: Array.from({ length: LAMPS }, (_, i) => lamps[i] ?? new Vector3(0, -99, 0)) });
const NEAR_LAMPS = `uniform vec3 lampAt[${LAMPS}];
  float nearLamps(vec3 p, float reach) { float sum = 0.0; for (int i = 0; i < ${LAMPS}; i++) sum += exp(-distance(p, lampAt[i]) * reach); return sum; }`;

function air(shape, uniforms, vertexShader, fragmentShader, extra = {}) {
  const mesh = new Mesh(shape, new ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, ...extra }));
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return mesh;
}

/** A quad for each entry of `seeds`, four numbers each. */
function swarm(seeds) {
  const shape = new InstancedBufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  shape.setIndex([0, 1, 2, 0, 2, 3]);
  shape.setAttribute('seed', new InstancedBufferAttribute(new Float32Array(seeds.flat()), 4));
  shape.instanceCount = seeds.length;
  return shape;
}

/** Rain over a box that is `wide` across and `deep` from front to back. Drops catch the colour of any lamp they pass. */
export function rain({ clock, lamps, lampColor, between, count = 420, wide = 26, deep = 32, high = 10, middle = 1 }) {
  const seeds = Array.from({ length: count }, () => [between(-0.5, 0.5) * wide, between(-0.5, 0.5) * deep + middle, between(0, 1), between(0.75, 1.25)]);
  return air(swarm(seeds), { clock, lampAt: lampList(lamps), lampColor: { value: lampColor } }, `
    attribute vec4 seed; uniform float clock; varying float fade; varying float warm; ${NEAR_LAMPS}
    void main() {
      vec3 fall = normalize(vec3(-0.13, -1.0, 0.05)), p = vec3(seed.x, fract(seed.z - clock * 1.5 * seed.w) * ${high.toFixed(1)}, seed.y);
      p.x += p.y * 0.13;
      warm = nearLamps(p, 1.1);
      vec3 across = normalize(cross(fall, cameraPosition - p));
      fade = 1.0 - position.y;
      p += across * position.x * 0.011 - fall * position.y * 0.62 * seed.w;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`, `
    uniform vec3 lampColor; varying float fade; varying float warm;
    void main() { gl_FragColor = vec4((vec3(0.42, 0.55, 0.8) * 0.36 + lampColor * warm * 1.5) * fade, 1.0); }`);
}

/** Mist lying in sheets. It thins out over the middle, where the fighting is. */
export function mist({ clock, lamps, lampColor, texture, color, heights = [0.42, 0.95], strength = 0.8 }) {
  const seeds = heights.map((y, i) => [y, i * 0.37, 1 - i * 0.25, 0]);
  return air(swarm(seeds), { clock, lampAt: lampList(lamps), lampColor: { value: lampColor }, noise: { value: texture }, color: { value: color }, strength: { value: strength } }, `
    attribute vec4 seed; varying vec3 at; varying vec2 own;
    void main() { at = vec3(position.x * 24.0, seed.x, position.y * 50.0 - 28.0); own = seed.yz; gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0); }`, `
    uniform sampler2D noise; uniform vec3 color, lampColor; uniform float clock, strength; varying vec3 at; varying vec2 own; ${NEAR_LAMPS}
    void main() {
      float a = texture2D(noise, at.xz / 19.0 + own.x + vec2(clock * 0.006, clock * 0.002)).b, b = texture2D(noise, at.xz / 8.0 - own.x + vec2(-clock * 0.009, clock * 0.004)).b;
      float thick = smoothstep(0.36, 0.78, a * 0.62 + b * 0.38), edge = smoothstep(4.0, 9.5, max(abs(at.x), abs(at.z) * 0.86));
      thick *= mix(0.16, 1.0, edge) * own.y * (1.0 - smoothstep(16.0, 24.0, max(abs(at.x), -at.z)));
      gl_FragColor = vec4(color + lampColor * nearLamps(at, 0.62) * 0.55, thick * strength);
    }`, { blending: 1 });
}

/** Fire at each of `places`: [x, y, z, size]. */
export function flames({ clock, places, texture }) {
  return air(swarm(places), { clock, noise: { value: texture } }, `
    attribute vec4 seed; varying vec2 at; varying float own;
    void main() {
      vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), lift = normalize(vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]) + vec3(0.0, 0.9, 0.0));
      at = vec2(position.x, position.y); own = seed.x;
      gl_Position = projectionMatrix * viewMatrix * vec4(seed.xyz + (right * position.x * 0.62 + lift * (position.y * 1.75 - 0.22)) * seed.w, 1.0);
    }`, `
    uniform sampler2D noise; uniform float clock; varying vec2 at; varying float own;
    void main() {
      float lick = texture2D(noise, vec2(at.x * 0.16 + own, at.y * 0.2 - clock * 0.42)).b, fine = texture2D(noise, vec2(at.x * 0.4 - own, at.y * 0.42 - clock * 0.8)).b;
      float x = at.x + (lick - 0.45) * at.y * 1.9, body = 0.62 * sqrt(max(0.0, 1.0 - at.y)) * smoothstep(-0.08, 0.16, at.y);
      float heat = smoothstep(0.0, 0.5, body - abs(x) + (fine - 0.5) * 0.5 * at.y) * (1.0 - at.y * 0.6);
      gl_FragColor = vec4(mix(vec3(1.6, 0.22, 0.03), vec3(6.0, 3.1, 0.9), smoothstep(0.25, 0.9, heat)) * heat, 1.0);
    }`);
}

/** Sparks that drift up from `from`: [x, y, z]. */
export function embers({ clock, from, between, count = 80 }) {
  const shape = new BufferGeometry(), at = [], own = [];
  for (let i = 0; i < count; i++) { const [x, y, z] = from[i % from.length]; at.push(x + between(-0.25, 0.25), y, z + between(-0.25, 0.25)); own.push(between(0, 1), between(0.6, 1.4), between(-1, 1)); }
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  shape.setAttribute('own', new Float32BufferAttribute(own, 3));
  const points = new Points(shape, new ShaderMaterial({
    uniforms: { clock }, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `attribute vec3 own; uniform float clock; varying float left;
      void main() {
        float age = fract(own.x + clock * 0.13 * own.y); left = (1.0 - age) * smoothstep(0.0, 0.06, age);
        vec3 p = position + vec3(own.z * age * 3.2 + sin(clock * 1.7 + own.x * 40.0) * 0.28 * age, age * 5.4 * own.y, sin(clock * 1.3 + own.x * 70.0) * 0.5 * age);
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        gl_PointSize = max(1.5, 0.03 * projectionMatrix[1][1] * 900.0 / gl_Position.w);
      }`,
    fragmentShader: 'varying float left; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(5.0, 1.9, 0.45) * left * smoothstep(1.0, 0.2, d), 1.0); }',
  }));
  points.frustumCulled = false;
  points.renderOrder = 3;
  return points;
}

/** Light standing in the air between a window and the ground. Each is [x, bottom, top, z, half width, reach]. */
export function shafts({ clock, windows, color, texture, strength = 0.2 }) {
  const at = [], uv = [], index = [];
  for (const [x, low, high, z, half, reach] of windows) for (let i = 0; i < 3; i++) {
    const y = low + (high - low) * ((i + 0.5) / 3), first = at.length / 3, spread = 1.5, end = reach * (0.35 + 0.55 * ((i + 0.5) / 3));
    at.push(x - half, y, z, x + half, y, z, x * 1.1 + half * spread, 0.2, z + end, x * 1.1 - half * spread, 0.2, z + end);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  shape.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  shape.setIndex(index);
  return air(shape, { clock, color: { value: color }, noise: { value: texture }, strength: { value: strength } }, 'varying vec2 at; varying vec3 p; void main() { at = uv; p = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }', `
    uniform vec3 color; uniform sampler2D noise; uniform float clock, strength; varying vec2 at; varying vec3 p;
    void main() {
      float dust = 0.45 + texture2D(noise, vec2(p.x * 0.14, p.z * 0.05 - clock * 0.012)).b * 1.1;
      gl_FragColor = vec4(color * strength * dust * smoothstep(0.0, 0.3, at.x) * smoothstep(1.0, 0.7, at.x) * pow(1.0 - at.y, 1.3), 1.0);
    }`);
}

/** Round soft light at each of `places`: [x, y, z, size]. */
export function halos({ places, color, strength = 0.35 }) {
  return air(swarm(places), { color: { value: color }, strength: { value: strength } }, `
    attribute vec4 seed; varying vec2 at;
    void main() { at = vec2(position.x, position.y * 2.0 - 1.0); vec4 p = viewMatrix * vec4(seed.xyz, 1.0); p.xy += at * seed.w; p.z += 0.6; gl_Position = projectionMatrix * p; }`, `
    uniform vec3 color; uniform float strength; varying vec2 at;
    void main() { float k = max(0.0, 1.0 - length(at)); gl_FragColor = vec4(color * strength * (k * k * 0.7 + pow(k, 6.0)), 1.0); }`);
}

/**
 * Small things adrift over the board: dust in the sun, seeds, petals, falling leaves or snow. Each falls `speed` units a second, or rises if that is less than 0.
 * `glow` makes them give light rather than catch it. `flat` ones flutter, as petals and leaves do. `wind` is [x, z], in units a second.
 */
export function drift({ clock, between, colors, count = 160, size = 0.03, speed = 0.12, wind = [0.15, 0.05], sway = 0.35, wide = 20, deep = 26, high = 7, middle = 0, glow = false, flat = false, strength = 0.8 }) {
  const seeds = Array.from({ length: count }, () => [between(-0.5, 0.5), between(-0.5, 0.5), between(0, 1), between(0.6, 1.4)]);
  const shape = swarm(seeds), tones = seeds.flatMap(() => colors[Math.floor(between(0, colors.length))].toArray());
  shape.setAttribute('tone', new InstancedBufferAttribute(new Float32Array(tones), 3));
  return air(shape, { clock, strength: { value: strength } }, `
    attribute vec4 seed; attribute vec3 tone; uniform float clock; varying vec2 at; varying vec3 hue; varying float fade;
    void main() {
      float t = clock + seed.z * 50.0, y = fract(seed.z - clock * ${(speed / high).toFixed(4)} * seed.w);
      vec3 p = vec3((fract(seed.x + clock * ${(wind[0] / wide).toFixed(4)} * seed.w) - 0.5) * ${wide.toFixed(1)}, y * ${high.toFixed(1)} + 0.1, (fract(seed.y + clock * ${(wind[1] / deep).toFixed(4)} * seed.w) - 0.5) * ${deep.toFixed(1)} + ${middle.toFixed(1)});
      p.x += sin(t * 0.9 * seed.w + seed.y * 30.0) * ${sway.toFixed(2)}; p.z += cos(t * 0.7 * seed.w + seed.x * 30.0) * ${sway.toFixed(2)};
      at = vec2(position.x, position.y * 2.0 - 1.0); hue = tone;
      fade = smoothstep(0.0, 0.08, y) * smoothstep(1.0, 0.85, y) * ${glow ? '(0.45 + 0.55 * sin(t * 2.3 * seed.w))' : '1.0'};
      vec2 turn = at * ${size.toFixed(3)} * seed.w;
      ${flat ? 'float spin = t * 2.1 * seed.w; turn = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * vec2(turn.x * 1.5, turn.y * cos(t * 3.0 + seed.x * 9.0)); hue *= 0.7 + 0.5 * abs(cos(t * 3.0 + seed.x * 9.0));' : ''}
      vec4 v = viewMatrix * vec4(p, 1.0); v.xy += turn;
      gl_Position = projectionMatrix * v;
    }`, `
    uniform float strength; varying vec2 at; varying vec3 hue; varying float fade;
    void main() { float k = ${flat ? 'step(length(at * vec2(1.0, 1.0 + at.x * 0.5)), 0.95)' : 'smoothstep(1.0, 0.25, length(at))'}; gl_FragColor = vec4(hue, k * fade * strength); }`, glow ? {} : { blending: 1 });
}

/** Long beams of sun, or moon, across the whole place. Each is [x, z where it lands, width]. They all come from `from`, a direction, and `color` can change. */
export function rays({ clock, places, from = [-0.55, 0.62, -0.55], long = 16, color, texture, strength = 0.12 }) {
  const seeds = places.map(([x, z, wide], i) => [x, z, wide, i * 0.37]);
  return air(swarm(seeds), { clock, color: { value: color }, noise: { value: texture }, strength: { value: strength }, from: { value: new Vector3(...from).normalize() } }, `
    attribute vec4 seed; uniform vec3 from; varying vec2 at; varying float own;
    void main() {
      vec3 foot = vec3(seed.x, 0.1, seed.y), p = foot + from * position.y * ${long.toFixed(1)}, across = normalize(cross(from, cameraPosition - p));
      at = position.xy; own = seed.w;
      gl_Position = projectionMatrix * viewMatrix * vec4(p + across * position.x * seed.z * (1.0 - position.y * 0.35), 1.0);
    }`, `
    uniform vec3 color; uniform sampler2D noise; uniform float clock, strength; varying vec2 at; varying float own;
    void main() {
      float bands = texture2D(noise, vec2(at.x * 0.13 + own + clock * 0.004, own * 3.0)).b, dust = 0.6 + texture2D(noise, vec2(at.x * 0.2 + own, at.y * 0.5 - clock * 0.01)).b * 0.8;
      gl_FragColor = vec4(color * strength * dust * smoothstep(0.3, 0.68, bands) * 1.6 * smoothstep(1.0, 0.35, abs(at.x)) * smoothstep(0.0, 0.12, at.y) * smoothstep(1.0, 0.45, at.y), 1.0);
    }`);
}

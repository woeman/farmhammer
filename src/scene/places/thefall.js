// What came open over the top field: a crack in the sky in the shape of a church door, iron gates one inside another, the Fallow behind them,
// iron coming down like rain, and the reliquary that it left for Boxer. Films put these up and take them away: see films/fall.js.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, ConeGeometry, CylinderGeometry, Float32BufferAttribute, Group, Mesh, NormalBlending, PlaneGeometry,
  RingGeometry, ShaderMaterial, ShapeGeometry, TorusGeometry, Vector3,
} from '../../../vendor/three.js';
import { Forge, archFrame, block, chain, lancet, lightWindow, pipe, relicOf, share, slab, spire } from '../forge.js';

/** Where the middle of the gate stands, how wide half of it is, and where its sides begin to lean in. The harvest moon behind it is where a battle has its own. */
const X = -5, FOOT = 1, HALF = 15, SPRING = 20, FAR = -67;

/** The hole itself. `open` is how far it has torn, from 0 to 1: first a thread of light from the top down, then a door. */
function rent(kit) {
  const open = { value: 0 }, power = { value: 1 };
  const mesh = new Mesh(new PlaneGeometry(150, 110).translate(0, 50, 0), new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: NormalBlending, uniforms: { open, power, clock: kit.clock, noise: { value: kit.textures.mudShape } },
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`
      varying vec2 at; uniform float open, power, clock; uniform sampler2D noise;
      const float HALF = ${HALF.toFixed(1)}, SPRING = ${SPRING.toFixed(1)};
      float grain(vec2 p) { return texture2D(noise, p).b * 0.6 + texture2D(noise, p * 2.7 + 0.37).b * 0.4; }
      /** How far outside a pointed arch a point is. */
      float arch(vec2 p, float w) {
        float side = abs(p.x) - w, bow = length(vec2(abs(p.x) + w * 0.9, p.y - SPRING)) - w * 1.9;
        return p.y > SPRING ? bow : side;
      }
      void main() {
        vec2 p = at;
        float thread = smoothstep(0.0, 0.3, open), wide = smoothstep(0.26, 1.0, open), w = 0.12 + HALF * wide * wide * (3.0 - 2.0 * wide);
        // While it is only a thread it is as tall as the sky, and runs down like a crack in glass.
        float top = SPRING + w * 1.68, foot = mix(62.0, -2.0, thread);
        float ragged = (grain(vec2(p.y * 0.02, p.x * 0.013 + clock * 0.006)) - 0.5) * mix(5.0, 3.0, wide) + (grain(p * 0.06) - 0.5) * 1.4;
        float d = mix(abs(p.x + ragged * 1.2) - 0.14, arch(p, w) + ragged * 0.6, smoothstep(0.0, 0.25, wide));
        d = max(d, foot - p.y);
        float inside = smoothstep(0.35, -0.35, d);
        // The Fallow: a field with no far side, resting, under a harvest moon.
        float line = 8.6, up = p.y - line;
        vec2 moon = p - vec2(0.0, 12.5 - ${FOOT.toFixed(1)});
        float disc = smoothstep(9.3, 9.0, length(moon)), glow = exp(-max(0.0, length(moon) - 9.0) * 0.16);
        vec3 sky = mix(vec3(0.42, 0.17, 0.04), vec3(0.09, 0.02, 0.015), smoothstep(0.0, 30.0, up)) + vec3(0.7, 0.33, 0.08) * glow * 0.42;
        sky += vec3(0.20, 0.08, 0.02) * smoothstep(0.42, 0.7, grain(vec2(p.x * 0.012 + clock * 0.004, up * 0.05))) * smoothstep(0.0, 9.0, up);
        sky = mix(sky, vec3(1.5, 0.82, 0.28) * (0.45 + 0.95 * grain(moon * 0.03)), disc);
        float deep = 1.0 / max(0.25, -up), row = sin(p.x * deep * 9.0) * 0.5 + 0.5;
        vec3 field = mix(vec3(0.05, 0.02, 0.006), vec3(0.62, 0.29, 0.07), row * (0.35 + 0.65 * grain(vec2(p.x * deep * 0.3, deep * 2.0 - clock * 0.01)))) * (0.5 + 0.9 * smoothstep(9.0, 0.0, -up)) + vec3(0.8, 0.42, 0.12) * exp(up * 0.9) * 0.6;
        vec3 there = up > 0.0 ? sky : field;
        // Light in long blades, turning slowly, from the moon out past the edges.
        float a = atan(moon.x, moon.y + 2.0), blades = pow(grain(vec2(a * 0.42 + clock * 0.0035, 0.2)), 3.0) * 3.4 + pow(grain(vec2(a * 1.1 - clock * 0.005, 0.7)), 4.0) * 2.6;
        float out_ = max(0.0, d);
        vec3 spill = vec3(1.0, 0.5, 0.14) * (exp(-out_ * 1.5) * 1.7 + exp(-out_ * 0.13) * (0.10 + 0.5 * blades * wide) + exp(-out_ * 0.05) * 0.05 * wide);
        spill *= smoothstep(-2.0, 7.0, p.y - foot * 0.9) * smoothstep(75.0, 45.0, length(p - vec2(0.0, 25.0)));
        float rim = exp(-abs(d) * 1.9) * 2.0;
        vec3 c = mix(spill, there * (0.55 + 0.45 * wide) + vec3(1.0, 0.7, 0.35) * rim, inside);
        float cover = max(inside, clamp(max(spill.r, spill.g), 0.0, 1.0) * 0.9);
        gl_FragColor = vec4(c * power, cover * smoothstep(0.0, 0.015, open));
      }`,
  }));
  mesh.position.set(X, FOOT, FAR);
  mesh.renderOrder = -6;
  mesh.frustumCulled = false;
  return { mesh, open, power };
}

/** One iron gate, `w` across half of it: a frame with teeth like ploughshares, lit slits up its sides, spires on its shoulders and chains across it. */
function gate(kit, w, { teeth = 7, pipes = 0, thick = 2 } = {}) {
  const f = new Forge(), high = SPRING + w * 1.72, curve = (t) => { // Along the inside of one side, from the ground to the point.
    const y = t * high; if (y < SPRING) return [w, y];
    const k = (y - SPRING) / (high - SPRING); return [w * (1 - k * k * 0.72 - k * 0.28), y];
  };
  f.add('iron', archFrame((w + thick) * 2, high + thick * 1.6, thick, 1.6, 0.18, 12), { worn: true });
  f.add('soot', archFrame((w + thick * 1.5) * 2, high + thick * 2.6, thick * 0.55, 2.6, 0.1, 12), { at: [0, 0, -0.9] });
  f.add('light', archFrame((w + thick * 0.62) * 2, high + thick * 0.98, 0.16, 1.9, 0, 12), {});
  for (let i = 1; i <= teeth; i++) for (const s of [-1, 1]) {
    const [x, y] = curve(i / (teeth + 0.6)), lean = y > SPRING ? Math.min(1.25, (y - SPRING) / (high - SPRING) * 1.5) : 0, long = 2.4 + (i % 2) * 1.3;
    f.add('iron', slab(share(1.5, long), 0.34, 0.1), { at: [s * (x - long * 0.72 * Math.cos(lean)), y - long * 0.72 * Math.sin(lean), 0.3], turn: [0, 0, -s * (Math.PI / 2 - lean)], worn: true });
  }
  for (const s of [-1, 1]) {
    for (let y = 3; y < SPRING; y += 4.2) lightWindow(f, 0.8, 2.7, { at: [s * (w + thick * 0.5), y, 0.98], deep: 0.24, frame: 'soot' });
    for (const [o, tall] of [[1.7, 1.32], [3, 0.98], [4.1, 0.7]]) {
      f.add('soot', block(1.15, high * tall * 0.62, 1.7, 0.12), { at: [s * (w + thick + o - 0.6), high * tall * 0.31, -1.2] });
      spire(f, high * tall * 0.34, 1.7, { at: [s * (w + thick + o - 0.6), high * tall * 0.61, -1.2] });
      f.add('light', new BoxGeometry(0.2, high * tall * 0.2, 0.1), { at: [s * (w + thick + o - 0.6), high * tall * 0.4, -0.3] });
    }
    // Flying buttresses, out and down to the hills.
    f.add('iron', new TorusGeometry(9, 0.5, 5, 12, 1.25).rotateZ(0.32).scale(s, 1.25, 1), { at: [s * (w + thick - 5.4), 5, -1.6] });
    for (let i = 0; i < pipes; i++) pipe(f, high * (0.7 - i * 0.08), 1.15, { at: [s * (w + thick + 5.4 + i * 1.35), 0, -1.4], metal: 'brass' });
    chain(f, [s * w * 0.62, SPRING + w * 0.92, 0.6], [s * (w - 0.4), SPRING * 0.62, 0.8], { sag: 3.2, link: 0.42 });
  }
  // Its keystone: the Furrow Arch, with the share hanging.
  f.add('iron', slab(share(3.2, 7), 0.6, 0.2), { at: [0, high - 6.6, 0.6], worn: true });
  f.add('light', new BoxGeometry(0.14, 4.6, 0.1), { at: [0, high - 2.8, 1.3] });
  spire(f, high * 0.26, 2.6, { at: [0, high + thick * 1.2, 0] });
  const mesh = f.build(kit);
  mesh.material = relicOf(kit);
  mesh.material.fog = false;
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}

/** Iron falling, a long way off and nearer: every one a burning head and a tail, and a bloom of light where it lands. All one draw. */
function hail(kit, count = 70) {
  const at = [], seed = [], index = [], rate = { value: 0 };
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI, far = 13 + Math.random() * 44, own = [Math.cos(a) * far * 1.1 - 2, -Math.sin(a) * far + 2, Math.random(), Math.random()];
    for (const kind of [0, 1]) { // A streak, and a bloom.
      const first = at.length / 3;
      for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(x, y, kind); seed.push(...own); }
      index.push(first, first + 1, first + 2, first, first + 2, first + 3);
    }
  }
  const shape = new BufferGeometry().setIndex(index);
  shape.setAttribute('position', new Float32BufferAttribute(at, 3));
  shape.setAttribute('seed', new Float32BufferAttribute(seed, 4));
  const mesh = new Mesh(shape, new ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: AdditiveBlending, uniforms: { clock: kit.clock, rate },
    vertexShader: /* glsl */`
      attribute vec4 seed; uniform float clock, rate; varying vec3 p; varying float hot;
      void main() {
        p = position;
        float t = fract(clock * (0.16 + seed.w * 0.12) + seed.z), on = step(fract(seed.w * 7.31 + seed.z * 3.7), rate);
        vec3 land = vec3(seed.x, 0.2, seed.y), way = normalize(vec3((seed.w - 0.5) * 0.5 - 0.2, 1.0, -0.62)), here;
        float fall = min(1.0, t / 0.42), after = clamp((t - 0.42) / 0.3, 0.0, 1.0), near = 1.0 - smoothstep(10.0, 55.0, length(seed.xy));
        if (position.z < 0.5) {
          float up = (1.0 - fall * fall) * 62.0, tail = 7.0 + 9.0 * fall;
          here = land + way * (up + position.y * tail);
          vec3 across = normalize(cross(way, cameraPosition - here));
          here += across * position.x * (0.16 + near * 0.16) * (1.0 - position.y * 0.8);
          hot = step(t, 0.42) * on;
          gl_Position = projectionMatrix * viewMatrix * vec4(here, 1.0);
        } else {
          vec4 v = viewMatrix * vec4(land, 1.0);
          v.xy += vec2(position.x, (position.y - 0.3) * 1.5) * (1.5 + 5.0 * sqrt(after));
          hot = step(0.42, t) * (1.0 - after) * (1.0 - after) * on;
          gl_Position = projectionMatrix * v;
        }
      }`,
    fragmentShader: /* glsl */`
      varying vec3 p; varying float hot;
      void main() {
        if (hot <= 0.0) discard;
        float k = p.z < 0.5 ? pow(1.0 - p.y, 2.2) * (1.0 - p.x * p.x) * 3.2 : pow(max(0.0, 1.0 - length(vec2(p.x, (p.y - 0.3) * 1.5))), 2.0) * 1.8;
        gl_FragColor = vec4(mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.82, 0.5), clamp(k * 0.5, 0.0, 1.0)) * k * hot, 1.0);
      }`,
  }));
  mesh.frustumCulled = false;
  return { mesh, rate };
}

/** Everything in the sky. `open(k)` tears it, `frame(i, k)` brings gate i forward into its place, and `hail(k)` is how much is falling. */
export function buildRent(kit) {
  const root = new Group(), hole = rent(kit), falling = hail(kit);
  const frames = [gate(kit, HALF + 0.6, { teeth: 9 }), gate(kit, HALF + 7.5, { teeth: 7, thick: 2.6, pipes: 3 })];
  frames.forEach((mesh, i) => { mesh.position.set(X, FOOT - 3, FAR + 4 + i * 5); mesh.visible = false; mesh.renderOrder = -4; root.add(mesh); });
  root.add(hole.mesh, falling.mesh);
  return {
    root,
    count: frames.length,
    get isOpen() { return hole.open.value > 0.9; },
    open(k) { hole.open.value = k; },
    power(k) { hole.power.value = k; },
    frame(i, k) { const mesh = frames[i], back = 1 - (1 - k) ** 3; mesh.visible = k > 0; mesh.position.y = FOOT - 3 - (1 - back) * 34; mesh.position.z = FAR + 4 + i * 5 - (1 - back) * 9; },
    hail(k) { falling.rate.value = k; },
    dispose() { root.traverse(({ geometry, material }) => { geometry?.dispose(); material?.dispose(); }); },
  };
}

/** The reliquary: six iron ploughshares closed over something, point up. `open(k)` folds them down like petals. `lift` is where its gift hangs. */
export function buildReliquary(kit) {
  const root = new Group(), base = new Forge(), petals = [], N = 6, HIGH = 4.6;
  base.add('soot', new CylinderGeometry(1.25, 1.7, 0.5, 6), { at: [0, 0.2, 0] });
  base.add('iron', new CylinderGeometry(1.12, 1.32, 0.4, 6), { at: [0, 0.55, 0] });
  base.add('light', new CylinderGeometry(0.86, 0.86, 0.06, 6), { at: [0, 0.77, 0] });
  base.add('brass', new TorusGeometry(1.0, 0.06, 5, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6), { at: [0, 0.78, 0] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6, x = Math.sin(a), z = Math.cos(a);
    spire(base, 1.5, 0.3, { at: [x * 1.45, 0.3, z * 1.45] });
    lightWindow(base, 0.42, 0.34, { at: [Math.sin(a + Math.PI / 6) * 1.34, 0.18, Math.cos(a + Math.PI / 6) * 1.34], turn: [-0.3, a + Math.PI / 6, 0], deep: 0.05, bars: 1 });
    chain(base, [x * 1.2, 0.7, z * 1.2], [x * 2.6, 0.05, z * 2.6], { sag: 0.15, link: 0.07 });
  }
  root.add(base.build(kit));
  const leaf = new Forge();
  // A share stands on its shoulders here, with its point in the air. The inner face is the lit one, and is towards -z.
  leaf.add('iron', slab(share(1.42, HIGH), 0.12, 0.05).rotateZ(Math.PI), { at: [0, HIGH, 0], worn: true });
  leaf.add('soot', slab(share(0.98, HIGH * 0.8), 0.1, 0.03).rotateZ(Math.PI), { at: [0, HIGH * 0.86, 0.09] });
  leaf.add('brass', new BoxGeometry(0.05, HIGH * 0.74, 0.05), { at: [0, HIGH * 0.47, 0.17] });
  for (const y of [0.24, 0.42, 0.58]) leaf.add('brass', new BoxGeometry(0.9 * (1 - y * 0.62), 0.05, 0.05), { at: [0, HIGH * y, 0.16] });
  leaf.add('light', new ShapeGeometry(lancet(0.5, HIGH * 0.5), 4), { at: [0, HIGH * 0.2, -0.13], turn: [0, Math.PI, 0] });
  leaf.add('light', new BoxGeometry(0.045, HIGH * 0.24, 0.03), { at: [0.2, HIGH * 0.33, 0.16] });
  leaf.add('light', new BoxGeometry(0.045, HIGH * 0.24, 0.03), { at: [-0.2, HIGH * 0.33, 0.16] });
  leaf.pair('iron', slab(share(0.34, 0.95), 0.07, 0.02), { at: [0.62, HIGH * 0.17, 0.02], turn: [0, 0, 2.5], worn: true });
  const one = leaf.build(kit);
  for (let i = 0; i < N; i++) {
    const hinge = new Group(), swing = new Group(), mesh = i ? new Mesh(one.geometry, one.material) : one;
    mesh.castShadow = mesh.receiveShadow = true;
    hinge.rotation.y = (i / N) * Math.PI * 2;
    swing.position.set(0, 0.7, 0.98);
    swing.add(mesh); hinge.add(swing); root.add(hinge);
    petals.push(swing);
  }
  const beam = new Mesh(new CylinderGeometry(0.62, 0.92, 16, 20, 1, true).translate(0, 8.6, 0), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2, fog: false, uniforms: { clock: kit.clock, k: { value: 0 }, noise: { value: kit.textures.mudShape } },
    vertexShader: 'varying vec3 n, e; varying vec2 at; void main() { at = uv; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; e = -p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n, e; varying vec2 at; uniform float clock, k; uniform sampler2D noise; void main() { float face = abs(dot(normalize(n), normalize(e))), d = 0.5 + texture2D(noise, vec2(at.x * 2.0, at.y * 0.8 - clock * 0.12)).b; gl_FragColor = vec4(vec3(1.0, 0.56, 0.18) * pow(face, 2.0) * d * pow(1.0 - at.y, 1.6) * k * 0.3, 1.0); }',
  }));
  beam.renderOrder = 3;
  root.add(beam);
  return {
    root, lift: new Vector3(0, 2.7, 0),
    /** How far petal i is open, from 0 to 1. Without `i`, all of them. */
    open(k, i = null) { petals.forEach((swing, n) => { if (i === null || i === n) swing.rotation.x = -0.215 + k * (1.42 + (n % 2) * 0.16); }); },
    shine(k) { beam.material.uniforms.k.value = k; beam.visible = k > 0; },
    dispose() { root.traverse(({ geometry }) => geometry?.dispose()); beam.material.dispose(); },
  };
}

/** Where something landed: cracks that stay hot, under a ring of thrown earth. */
export function buildCrater(kit) {
  const root = new Group(), rim = new Forge();
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + (i % 3) * 0.1, r = 2.9 + (i % 4) * 0.28, k = 0.45 + ((i * 7) % 5) * 0.13; rim.add('stone', new ConeGeometry(0.62 * k, 1.0 * k, 5), { at: [Math.sin(a) * r, 0.14, Math.cos(a) * r], turn: [Math.cos(a) * 0.75, i, -Math.sin(a) * 0.75], color: i % 2 ? '#3a2a20' : '#4a3628' }); }
  root.add(rim.build(kit));
  const scorch = new Mesh(new RingGeometry(0.2, 4.4, 40, 1).rotateX(-Math.PI / 2), new ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: { clock: kit.clock, heat: { value: 1 }, noise: { value: kit.textures.mudShape } },
    vertexShader: 'varying vec2 at; void main() { at = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 at; uniform float clock, heat; uniform sampler2D noise;
      void main() { float r = length(at), a = atan(at.x, at.y), n = texture2D(noise, at * 0.16).b, m = texture2D(noise, at * 0.5 + 0.3).b;
        float ray = abs(fract(a * 1.75 + (n - 0.5) * 1.6) - 0.5) * r, vein = smoothstep(0.075 * (1.0 - r / 4.6), 0.0, ray - 0.012) * smoothstep(4.3, 1.2, r + m), burnt = smoothstep(4.4, 1.0, r + (m - 0.5) * 2.0);
        gl_FragColor = vec4(vec3(1.0, 0.45, 0.1) * vein * heat * (3.0 + sin(clock * 2.0 + r * 3.0)), max(burnt * 0.72, vein)); }`,
  }));
  scorch.position.y = 0.19;
  scorch.renderOrder = 1;
  root.add(scorch);
  return { root, heat(k) { scorch.material.uniforms.heat.value = k; }, dispose() { root.traverse(({ geometry }) => geometry?.dispose()); scorch.material.dispose(); } };
}

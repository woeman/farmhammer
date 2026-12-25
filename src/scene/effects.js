// Sparks, bolts of light, rings, smoke, splinters and embers. Everything is short-lived, and each kind is drawn in one call.
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, Color, CylinderGeometry, DodecahedronGeometry, DoubleSide, DynamicDrawUsage, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PlaneGeometry, Points, PointsMaterial, RingGeometry, SphereGeometry, Sprite, SpriteMaterial } from '../../vendor/three.js';

const MAX = 260, MOST_SMOKE = 90, MOST_CHIPS = 110, MOST_FIRE = 130, MOST_GOUTS = 28, TRAIL = 72;
/** What flies off when something is hit: mud, wood and stone. */
const CHIPS = ['#5b4a3a', '#8a6a44', '#6a6872', '#3f3530', '#a08458'];

/** A star with uneven points, for the instant something lands. */
function star() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 62);
  for (const [at, power] of [[0, 1], [0.25, 0.9], [0.6, 0.35], [1, 0]]) fade.addColorStop(at, `rgba(255,255,255,${power})`);
  ctx.fillStyle = fade;
  ctx.beginPath();
  for (let i = 0; i < 20; i++) { const r = i % 2 ? 13 : [62, 40, 54, 34, 60][(i / 2) % 5], a = (i / 20) * Math.PI * 2; ctx.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  ctx.fill();
  return new CanvasTexture(canvas);
}

const canvasOf = (width, height, draw) => { const canvas = Object.assign(document.createElement('canvas'), { width, height }); draw(canvas.getContext('2d'), width, height); return new CanvasTexture(canvas); };

/** A tongue of fire: narrow at the foot, licking to a point, hollow in the middle. */
const tongue = () => canvasOf(64, 160, (c, w, h) => {
  for (const [wide, tall, power] of [[1, 1, 0.3], [0.74, 0.84, 0.45], [0.46, 0.62, 0.9]]) {
    const fill = c.createLinearGradient(0, h, 0, h - h * tall);
    fill.addColorStop(0, `rgba(255,255,255,${power})`); fill.addColorStop(0.45, `rgba(255,214,170,${power * 0.8})`); fill.addColorStop(1, 'rgba(255,150,90,0)');
    const r = (w / 2) * wide * 0.94, top = h - h * tall * 0.98;
    c.fillStyle = fill;
    c.beginPath(); c.moveTo(w / 2 - r * 0.5, h);
    c.bezierCurveTo(w / 2 - r * 1.3, h * 0.72, w / 2 - r * 0.5, h * 0.5, w / 2 + r * 0.12, top);
    c.bezierCurveTo(w / 2 + r * 0.3, h * 0.45, w / 2 + r * 1.35, h * 0.7, w / 2 + r * 0.5, h);
    c.fill();
  }
});
/** Lines rushing out from the middle, for the instant of a great blow. */
const rays = () => canvasOf(512, 512, (c) => {
  c.translate(256, 256);
  for (let i = 0; i < 74; i++) {
    const a = (i / 74) * Math.PI * 2 + Math.sin(i * 7.3) * 0.05, near = 92 + ((i * 53) % 90), wide = 0.008 + ((i * 29) % 10) * 0.0022;
    const fill = c.createRadialGradient(0, 0, near, 0, 0, 254);
    fill.addColorStop(0, 'rgba(255,255,255,0)'); fill.addColorStop(0.35, 'rgba(255,255,255,.85)'); fill.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = fill;
    c.beginPath(); c.moveTo(Math.cos(a) * near, Math.sin(a) * near); c.lineTo(Math.cos(a - wide) * 254, Math.sin(a - wide) * 254); c.lineTo(Math.cos(a + wide) * 254, Math.sin(a + wide) * 254); c.fill();
  }
});
/** One clean cut: a long thin eye of light. */
const cut = () => canvasOf(256, 64, (c) => {
  for (const [high, power] of [[30, 0.16], [15, 0.4], [6, 1]]) { c.fillStyle = `rgba(255,255,255,${power})`; c.beginPath(); c.moveTo(2, 32); c.quadraticCurveTo(150, 32 - high * 2, 254, 32); c.quadraticCurveTo(150, 32 + high * 0.7, 2, 32); c.fill(); }
});

/** The streak a weapon leaves, brightest at its front. `down` goes over the shoulder, `across` goes round the body. Forward is +z. */
function streak(way) {
  const [from, to, inner, outer] = way === 'down' ? [2.2, 0.05, 2, 2.6] : [-1.9, 1.1, 1.05, 1.6], N = 22;
  const at = [], tint = [], index = [];
  for (let i = 0; i <= N; i++) {
    const k = i / N, a = from + (to - from) * k, thin = outer - (outer - inner) * k ** 0.7;
    for (const r of [thin, outer]) { at.push(...(way === 'down' ? [0, Math.sin(a) * r, Math.cos(a) * r] : [Math.sin(a) * r, a * -0.18, Math.cos(a) * r])); tint.push(1, 1, 1, r === outer ? k * k : k * k * 0.25); }
    if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
  }
  const geometry = new BufferGeometry().setIndex(index);
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(tint), 4));
  return geometry;
}

/** Cracks running out from a blow to the ground: thin jagged darts, flat on the floor. */
function cracks() {
  const at = [];
  for (let i = 0; i < 13; i++) {
    let a = (i / 13) * Math.PI * 2 + Math.random() * 0.4, x = 0, z = 0, wide = 0.034;
    const steps = 2 + (i % 3);
    for (let s = 0; s < steps; s++) {
      a += (Math.random() - 0.5) * 0.9;
      const far = 0.16 + Math.random() * 0.2, nx = x + Math.cos(a) * far, nz = z + Math.sin(a) * far, end = s === steps - 1 ? 0 : wide * 0.65;
      const px = -Math.sin(a), pz = Math.cos(a), p = (u, v, w) => [u + px * w, 0, v + pz * w];
      at.push(...p(x, z, wide), ...p(nx, nz, end), ...p(x, z, -wide), ...p(x, z, -wide), ...p(nx, nz, end), ...p(nx, nz, -end));
      [x, z, wide] = [nx, nz, end];
    }
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(at), 3));
}

export function createEffects(scene, sprite, tween) {
  const geometry = new BufferGeometry();
  const at = new BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(DynamicDrawUsage);
  const tint = new BufferAttribute(new Float32Array(MAX * 4), 4).setUsage(DynamicDrawUsage);
  geometry.setAttribute('position', at);
  geometry.setAttribute('color', tint);
  const points = new Points(geometry, new PointsMaterial({ map: sprite, size: 0.34, transparent: true, depthWrite: false, vertexColors: true, blending: AdditiveBlending }));
  points.frustumCulled = false;
  scene.add(points);
  const live = [];
  const spray = (count, make) => {
    for (let i = 0; i < count; i++) {
      if (live.length >= MAX) live.shift();
      live.push({ age: 0, ...make(i) });
    }
  };
  const passing = new Group();
  scene.add(passing);
  const any = (a, b) => a + Math.random() * (b - a);

  /* Smoke and dust that hides what is behind it, swelling as it thins. */
  const cloud = new BufferGeometry(), smokes = [];
  const smokeAt = new BufferAttribute(new Float32Array(MOST_SMOKE * 3), 3).setUsage(DynamicDrawUsage), smokeTint = new BufferAttribute(new Float32Array(MOST_SMOKE * 4), 4).setUsage(DynamicDrawUsage), smokeSize = new BufferAttribute(new Float32Array(MOST_SMOKE), 1).setUsage(DynamicDrawUsage);
  cloud.setAttribute('position', smokeAt); cloud.setAttribute('color', smokeTint); cloud.setAttribute('swell', smokeSize);
  const haze = new PointsMaterial({ map: sprite, size: 1, transparent: true, depthWrite: false, vertexColors: true });
  haze.onBeforeCompile = (shader) => { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float swell;').replace('gl_PointSize = size;', 'gl_PointSize = size * swell;'); };
  const smoke = new Points(cloud, haze);
  smoke.frustumCulled = false;
  scene.add(smoke);

  /* Bits of mud, wood and stone that fly, bounce and lie still. */
  const chips = new InstancedMesh(new DodecahedronGeometry(1, 0), new MeshStandardMaterial({ roughness: 0.9 }), MOST_CHIPS), bits = [], dummy = new Object3D();
  chips.frustumCulled = false;
  chips.count = 0;
  for (let i = 0; i < MOST_CHIPS; i++) chips.setColorAt(i, new Color('#fff')); // So that they have colours from the first frame.
  scene.add(chips);
  const starry = star(), streaks = {};

  /* Fire that burns itself out: white, then its own colour, then ember. */
  const blaze = new BufferGeometry(), flames = [];
  const fireAt = new BufferAttribute(new Float32Array(MOST_FIRE * 3), 3).setUsage(DynamicDrawUsage), fireTint = new BufferAttribute(new Float32Array(MOST_FIRE * 4), 4).setUsage(DynamicDrawUsage), fireSize = new BufferAttribute(new Float32Array(MOST_FIRE), 1).setUsage(DynamicDrawUsage);
  blaze.setAttribute('position', fireAt); blaze.setAttribute('color', fireTint); blaze.setAttribute('swell', fireSize);
  const burning = new PointsMaterial({ map: sprite, size: 1, transparent: true, depthWrite: false, vertexColors: true, blending: AdditiveBlending });
  burning.onBeforeCompile = haze.onBeforeCompile;
  const fires = new Points(blaze, burning);
  fires.frustumCulled = false;
  scene.add(fires);
  function burn(s) {
    for (let i = flames.length - 1; i >= 0; i--) {
      const p = flames[i];
      p.age += s;
      if (p.age > p.life) { flames.splice(i, 1); continue; }
      const slow = Math.exp(-s * 2.6);
      p.vx *= slow; p.vz *= slow;
      p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s;
    }
    flames.forEach((p, i) => {
      const k = p.age / p.life, hot = Math.max(0, 1 - k * 3.4), low = Math.min(1, k * 1.5), [r, g, b] = p.color;
      fireAt.setXYZ(i, p.x, p.y, p.z);
      fireTint.setXYZW(i, r + hot * 1.6, g * (1 - low * 0.72) + hot * 1.3, b * (1 - low * 0.8) + hot * 0.9, 0.62 * Math.min(1, k * 9) * (1 - k) ** 1.2);
      fireSize.setX(i, p.size * (0.55 + 0.75 * Math.sin(Math.PI * Math.min(1, k * 1.15 + 0.15))));
    });
    blaze.setDrawRange(0, flames.length);
    fires.visible = flames.length > 0;
    fireAt.needsUpdate = fireTint.needsUpdate = fireSize.needsUpdate = true;
  }

  /* Tongues of fire that burst out of the ground. */
  const gouts = new InstancedMesh(new PlaneGeometry(1, 1).translate(0, 0.5, 0), new MeshBasicMaterial({ map: tongue(), transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }), MOST_GOUTS), jets = [];
  gouts.frustumCulled = false;
  gouts.count = 0;
  for (let i = 0; i < MOST_GOUTS; i++) gouts.setColorAt(i, new Color('#fff'));
  scene.add(gouts);
  const paint = new Color();
  function erupt(s) {
    for (let i = jets.length - 1; i >= 0; i--) if ((jets[i].age += s) > jets[i].life) jets.splice(i, 1);
    jets.forEach((p, i) => {
      const k = Math.max(0, p.age) / p.life, up = p.age < 0 ? 0 : 1 - (1 - Math.min(1, k * 3.6)) ** 3;
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(-0.2, 0, p.tip + Math.sin(p.age * 26 + i) * 0.05);
      dummy.scale.set(p.wide * (1 - 0.55 * k) + 0.001, p.high * up * (1 + 0.18 * k) + 0.001, 1);
      dummy.updateMatrix();
      gouts.setMatrixAt(i, dummy.matrix);
      gouts.setColorAt(i, paint.copy(p.color).multiplyScalar(k > 0.3 ? ((1 - k) / 0.7) ** 1.6 : 1));
    });
    gouts.count = jets.length;
    gouts.visible = jets.length > 0;
    gouts.instanceMatrix.needsUpdate = gouts.instanceColor.needsUpdate = true;
  }

  /* What a weapon leaves behind it in the air, wherever it really goes. */
  const trails = new Set();
  const trailPaint = (color) => new MeshBasicMaterial({ color, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending });
  function trailMesh(color) {
    const shape = new BufferGeometry(), index = [];
    for (let i = 1; i < TRAIL; i++) for (const s of [0, 1]) { const a = i * 3 - 3 + s, b = i * 3 + s; index.push(a, a + 1, b, b, a + 1, b + 1); }
    shape.setIndex(index);
    shape.setAttribute('position', new BufferAttribute(new Float32Array(TRAIL * 9), 3).setUsage(DynamicDrawUsage));
    shape.setAttribute('color', new BufferAttribute(new Float32Array(TRAIL * 12), 4).setUsage(DynamicDrawUsage));
    const mesh = new Mesh(shape, trailPaint(color));
    mesh.frustumCulled = false;
    return mesh;
  }
  function follow(s) {
    for (const one of trails) {
      for (const row of one.rows) row.age += s;
      while (one.rows.length && one.rows[0].age > one.life) one.rows.shift();
      if (one.over && !one.rows.length) { trails.delete(one); passing.remove(one.mesh); one.mesh.geometry.dispose(); one.mesh.material.dispose(); continue; }
      const { position, color } = one.mesh.geometry.attributes;
      one.rows.forEach(({ base, tip, age }, i) => {
        const k = 1 - age / one.life;
        // Brightest a little inside its edge, and clear at both sides.
        [[0, 0], [0.74, k ** 1.8 * 0.9], [1, 0]].forEach(([far, power], j) => {
          position.setXYZ(i * 3 + j, base.x + (tip.x - base.x) * far, base.y + (tip.y - base.y) * far, base.z + (tip.z - base.z) * far);
          color.setXYZW(i * 3 + j, 1, 0.35 + 0.65 * k, 0.25 + 0.75 * k, power * Math.min(1, i / 6, (one.rows.length - 1 - i) / 1.5));
        });
      });
      one.mesh.geometry.setDrawRange(0, Math.max(0, one.rows.length - 1) * 12);
      position.needsUpdate = color.needsUpdate = true;
    }
  }
  /** Pale colours are turned down, or everything they touch goes white. */
  const soften = (color, k) => { const c = new Color(color); return c.multiplyScalar(k * (1 - 0.6 * Math.min(1, c.b * 1.6))); };
  const lines = rays(), slice = cut();
  /** An open drum, bright at the foot and clear at the top, for a wall of force. */
  const drum = new CylinderGeometry(1, 0.94, 1, 40, 1, true).translate(0, 0.5, 0);
  drum.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: drum.attributes.position.count }, (_, i) => [1, 1, 1, drum.attributes.position.getY(i) > 0.5 ? 0 : 0.85]).flat()), 4));
  /** Shows something for `ms`, then throws it away. */
  const brief = (thing, ms, step, geometry = true) => {
    passing.add(thing);
    step(0);
    return tween(ms, step).then(() => { passing.remove(thing); if (geometry) thing.geometry.dispose(); thing.material.dispose(); });
  };
  points.visible = smoke.visible = chips.visible = fires.visible = gouts.visible = false;
  /** Things nobody can see that use every kind of paint here. */
  const primer = () => { const mesh = (geometry, more) => new Mesh(geometry, new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, ...more }));
    return [new Sprite(new SpriteMaterial({ map: starry, transparent: true, opacity: 0, depthWrite: false })), mesh(streak('across'), { vertexColors: true, side: DoubleSide }), mesh(cracks(), { side: DoubleSide, polygonOffset: true }), mesh(drum.clone(), { vertexColors: true, side: DoubleSide, blending: AdditiveBlending })]; };

  function drift(s) {
    for (let i = smokes.length - 1; i >= 0; i--) {
      const p = smokes[i];
      p.age += s;
      if (p.age > p.life) { smokes.splice(i, 1); continue; }
      const slow = Math.exp(-s * 3.2);
      p.vx *= slow; p.vz *= slow; p.vy *= slow;
      p.x += p.vx * s; p.y += (p.vy + 0.25) * s; p.z += p.vz * s;
    }
    smokes.forEach((p, i) => {
      const k = p.age / p.life;
      smokeAt.setXYZ(i, p.x, p.y, p.z);
      smokeTint.setXYZW(i, ...p.color, p.thick * Math.min(1, k * 8) * (1 - k) ** 1.4);
      smokeSize.setX(i, p.size * (0.5 + 1.3 * Math.sqrt(k)));
    });
    cloud.setDrawRange(0, smokes.length);
    smoke.visible = smokes.length > 0;
    smokeAt.needsUpdate = smokeTint.needsUpdate = smokeSize.needsUpdate = true;
  }

  function tumble(s) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      p.age += s;
      if (p.age > p.life) { bits.splice(i, 1); continue; }
      p.vy -= 15 * s;
      p.x += p.vx * s; p.y += p.vy * s; p.z += p.vz * s;
      if (p.y < 0.2 + p.size * 0.6) { p.y = 0.2 + p.size * 0.6; p.vy *= -0.38; p.vx *= 0.55; p.vz *= 0.55; p.spin *= 0.5; }
      p.turn += p.spin * s;
    }
    bits.forEach((p, i) => {
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(p.turn, p.turn * 0.7, i);
      dummy.scale.set(1, 0.55, 0.7).multiplyScalar(p.size * Math.min(1, (p.life - p.age) * 4));
      dummy.updateMatrix();
      chips.setMatrixAt(i, dummy.matrix);
      chips.setColorAt(i, p.color);
    });
    chips.count = bits.length;
    chips.visible = bits.length > 0;
    chips.instanceMatrix.needsUpdate = chips.instanceColor.needsUpdate = true;
  }

  return {
    get busy() { return live.length + smokes.length + bits.length + flames.length + jets.length + trails.size > 0; },
    clear() { passing.clear(); trails.clear(); live.length = smokes.length = bits.length = flames.length = jets.length = 0; },
    /** Shows one of everything for a frame, so that a phone prepares its shaders now and not in the middle of the first blow. Call what it returns to hide them. */
    warm() {
      const all = primer();
      for (const thing of all) { thing.frustumCulled = false; scene.add(thing); }
      points.visible = smoke.visible = chips.visible = fires.visible = gouts.visible = true;
      geometry.setDrawRange(0, 0); cloud.setDrawRange(0, 0); blaze.setDrawRange(0, 0);
      return () => { for (const thing of all) { scene.remove(thing); thing.material.dispose(); if (thing.isMesh) thing.geometry.dispose(); } points.visible = smoke.visible = chips.visible = fires.visible = gouts.visible = false; };
    },
    update(dt) {
      const s = dt / 1000;
      for (let i = live.length - 1; i >= 0; i--) {
        const p = live[i];
        p.age += s;
        if (p.age > p.life) { live.splice(i, 1); continue; }
        p.vy -= p.weight * s;
        p.x += p.vx * s; p.y = Math.max(0.2, p.y + p.vy * s); p.z += p.vz * s;
      }
      live.forEach((p, i) => {
        at.setXYZ(i, p.x, p.y, p.z);
        tint.setXYZW(i, ...p.color, (1 - p.age / p.life) ** 0.7);
      });
      if (smokes.length || smoke.visible) drift(s);
      if (bits.length || chips.visible) tumble(s);
      if (flames.length || fires.visible) burn(s);
      if (jets.length || gouts.visible) erupt(s);
      if (trails.size) follow(s);
      points.visible = live.length > 0;
      geometry.setDrawRange(0, live.length);
      at.needsUpdate = tint.needsUpdate = true;
    },
    sparks(x, y, z, count = 18, color = [5, 2.2, 0.6]) {
      spray(count, () => { const a = any(0, 6.3), v = any(1, 4.6); return { x, y, z, vx: Math.cos(a) * v, vy: any(0.5, 4.5), vz: Math.sin(a) * v, weight: 11, life: any(0.25, 0.6), color }; });
    },
    motes(x, y, z, count = 16, color = [3.4, 1.9, 0.6]) {
      spray(count, () => { const a = any(0, 6.3), r = any(0.2, 0.8); return { x: x + Math.cos(a) * r, y: y + any(0, 0.6), z: z + Math.sin(a) * r, vx: 0, vy: any(0.9, 2.2), vz: 0, weight: -0.4, life: any(0.6, 1.2), color }; });
    },
    dust(x, z, count = 8) {
      spray(count, () => { const a = any(0, 6.3); return { x, y: 0.25, z, vx: Math.cos(a) * 0.9, vy: any(0.2, 0.7), vz: Math.sin(a) * 0.9, weight: 0.6, life: any(0.3, 0.6), color: [0.16, 0.13, 0.1] }; });
    },
    /** Dust or steam with some body to it. `wide` is how fast it spreads. */
    smoke(x, y, z, count = 6, wide = 1, { color = [0.2, 0.17, 0.15], up = 0.5, size = 1.1, thick = 0.5 } = {}) {
      for (let i = 0; i < count; i++) {
        if (smokes.length >= MOST_SMOKE) smokes.shift();
        const a = any(0, 6.3), v = any(0.6, 2.2) * wide;
        smokes.push({ age: 0, x, y, z, vx: Math.cos(a) * v, vy: any(0.2, 1) * up, vz: Math.sin(a) * v, life: any(0.5, 1), size: any(0.7, 1.3) * size, thick, color });
      }
    },
    /** Splinters and clods, thrown mostly `along` { x, z }. */
    chips(x, y, z, count = 8, along = null, { size = 1, fast = 1, colors = CHIPS } = {}) {
      const long = along ? Math.hypot(along.x, along.z) || 1 : 1;
      for (let i = 0; i < count; i++) {
        if (bits.length >= MOST_CHIPS) bits.shift();
        const a = any(0, 6.3), v = any(0.4, 2.2) * fast, on = along ? any(0.8, 3.6) * fast : 0;
        bits.push({ age: 0, x, y, z, vx: Math.cos(a) * v + (on * (along?.x ?? 0)) / long, vy: any(1.6, 5.4) * fast, vz: Math.sin(a) * v + (on * (along?.z ?? 0)) / long,
          size: any(0.045, 0.13) * size, turn: any(0, 6), spin: any(-14, 14), life: any(0.7, 1.4), color: new Color(colors[Math.floor(Math.random() * colors.length)]) });
      }
    },
    /** The instant of contact: a jagged star of light, gone almost at once. */
    flash(x, y, z, size = 1.5, color = '#ffe2ad', ms = 75) {
      const one = new Sprite(new SpriteMaterial({ map: starry, color: new Color(color).multiplyScalar(3.2), transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, rotation: any(0, 6.3) }));
      one.position.set(x, y, z);
      return brief(one, ms, (t) => { one.scale.setScalar(size * (0.95 + 0.35 * Math.sqrt(t))); one.material.opacity = 1 - t * t; }, false);
    },
    /** The streak behind a weapon. `turn` is the way whoever swings it is facing. */
    streak(x, y, z, turn, way = 'across', color = '#ffe2ad', ms = 190) {
      const shape = streaks[way] ??= streak(way), all = shape.index.count;
      const one = new Mesh(shape.clone(), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(1.5), vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }));
      one.position.set(x, y, z);
      one.rotation.y = turn;
      return brief(one, ms, (t) => { const head = Math.min(1, t * 2.4), tail = Math.max(0, t * 1.5 - 0.5) ** 2; const a = Math.floor((all / 6) * tail) * 6; one.geometry.setDrawRange(a, Math.max(0, Math.ceil((all / 6) * head) * 6 - a)); one.material.opacity = 0.85 * (1 - t ** 3); });
    },
    /** Glowing cracks in the ground that cool and close. */
    crack(x, y, z, size = 1.4, color = '#ffb04a', ms = 1100) {
      const hot = new Color(color).multiplyScalar(1.9), cool = new Color('#120c0a');
      const one = new Mesh(cracks(), new MeshBasicMaterial({ color: hot.clone(), transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 }));
      one.position.set(x, y, z);
      one.renderOrder = 2;
      return brief(one, ms, (t) => { one.scale.setScalar(size * (0.35 + 0.65 * Math.min(1, t * 9))); one.material.color.copy(hot).lerp(cool, Math.min(1, t * 2.6)); one.material.opacity = Math.min(0.9, (1 - t) * 1.8); });
    },
    /** A ring that spreads over the ground. */
    ring(x, y, z, reach, ms, color = '#ffb347') {
      const mesh = new Mesh(new RingGeometry(0.86, 1, 48), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(2), transparent: true, depthWrite: false, blending: AdditiveBlending }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      passing.add(mesh);
      return tween(ms, (t) => { mesh.scale.setScalar(0.2 + reach * (1 - (1 - t) ** 2)); mesh.material.opacity = 1 - t; })
        .then(() => { passing.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
    },
    /** Fire with some body to it. `wide` is how fast it spreads, and `up` how fast it climbs. */
    fire(x, y, z, count = 8, { wide = 0.5, up = 1.6, size = 0.9, life = 0.5, color = [2.6, 1.1, 0.3], loose = 0.18 } = {}) {
      for (let i = 0; i < count; i++) {
        if (flames.length >= MOST_FIRE) flames.shift();
        const a = any(0, 6.3), v = any(0.2, 1) * wide;
        flames.push({ age: 0, x: x + any(-loose, loose), y: y + any(-loose, loose), z: z + any(-loose, loose), vx: Math.cos(a) * v, vy: any(0.5, 1) * up, vz: Math.sin(a) * v, life: any(0.6, 1.2) * life, size: any(0.6, 1.2) * size, color });
      }
    },
    /** A tongue of fire bursts out of the ground, `after` milliseconds from now. */
    gout(x, y, z, { high = 2.4, wide = 1, color = '#ffb04a', ms = 520, tip = 0, after = 0, k = 1.7 } = {}) {
      if (jets.length >= MOST_GOUTS) jets.shift();
      jets.push({ age: -after / 1000, life: ms / 1000, x, y, z, high, wide, tip, color: soften(color, k) });
    },
    /** Light drawn in to a point, before something is let go. `at` is asked again for each spark. */
    gather(x, y, z, count = 14, color = [4, 2.2, 0.7], far = 1.5) {
      spray(count, () => { const a = any(0, 6.3), b = any(-0.6, 1.3), r = any(0.6, 1) * far, life = any(0.18, 0.36), dx = Math.cos(a) * Math.cos(b) * r, dy = Math.sin(b) * r, dz = Math.sin(a) * Math.cos(b) * r; return { x: x + dx, y: y + dy, z: z + dz, vx: -dx / life, vy: -dy / life, vz: -dz / life, weight: 0, life, color }; });
    },
    /**
     * A ribbon of light behind something that moves. Call `add(base, tip)` with two points on the weapon every frame, and `end()` when it stops.
     * It smooths the way between frames, so a fast swing is still a curve on a slow phone.
     */
    trail(color = '#ffb04a', ms = 240, k = 1.8) {
      const one = { rows: [], life: ms / 1000, over: false, mesh: trailMesh(soften(color, k * 1.3)), last: [] };
      passing.add(one.mesh);
      trails.add(one);
      const smooth = (points, t) => new CatmullRomCurve3(points, false, 'centripetal').getPoint(t);
      return {
        add(base, tip) {
          one.last.push([base.clone(), tip.clone()]);
          if (one.last.length > 3) one.last.shift();
          const { last } = one, n = last.length;
          if (n < 2 || last[n - 1][1].distanceTo(last[n - 2][1]) < 0.01) { if (n < 2) one.rows.push({ base: base.clone(), tip: tip.clone(), age: 0 }); else last.pop(); return; }
          const steps = 5, from = n === 3 ? 0.5 : 0;
          for (let i = 1; i <= steps; i++) {
            const t = from + (1 - from) * (i / steps), age = Math.max(0, (one.rows.at(-1)?.age ?? 0) * (1 - i / steps));
            one.rows.push({ base: smooth(last.map((p) => p[0]), t), tip: smooth(last.map((p) => p[1]), t), age });
          }
          while (one.rows.length > TRAIL) one.rows.shift();
        },
        end() { one.over = true; },
      };
    },
    /** A wall of force going out along the ground. */
    wave(x, y, z, reach = 3, ms = 420, color = '#ffb04a', high = 1) {
      const one = new Mesh(drum, new MeshBasicMaterial({ color: soften(color, 1.6), vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending }));
      one.position.set(x, y, z);
      return brief(one, ms, (t) => { const k = 1 - (1 - t) ** 2.6; one.scale.set(0.2 + reach * k, high * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.3 + 0.1))) + 0.001, 0.2 + reach * k); one.material.opacity = (1 - t) ** 1.3; }, false);
    },
    /** Lines rushing out from a great blow, there and gone. */
    rays(x, y, z, size = 7, color = '#ffe8c0', ms = 170) {
      const one = new Sprite(new SpriteMaterial({ map: lines, color: new Color(color).multiplyScalar(0.9), transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, rotation: any(0, 6.3) }));
      one.position.set(x, y, z);
      return brief(one, ms, (t) => { one.scale.setScalar(size * (0.75 + 0.5 * t)); one.material.opacity = (1 - t) ** 1.4; }, false);
    },
    /** One clean cut across the picture. `angle` is on the screen, in radians. */
    slash(x, y, z, angle = 0.6, long = 2.6, color = '#ffe2ad', ms = 200) {
      const one = new Sprite(new SpriteMaterial({ map: slice, color: new Color(color).multiplyScalar(3), transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending, rotation: angle }));
      one.position.set(x, y, z);
      return brief(one, ms, (t) => { const k = 1 - (1 - Math.min(1, t * 3.4)) ** 3; one.scale.set(long * (0.25 + 0.75 * k), long * 0.24 * (1 - t * 0.85), 1); one.material.opacity = 1 - t ** 2.5; }, false);
    },
    /** A solid line of light between two points, that thins and goes. */
    beam(from, to, color, wide = 0.12, ms = 220) {
      const one = new Mesh(new CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(3.4), transparent: true, depthWrite: false, blending: AdditiveBlending }));
      one.position.lerpVectors(from, to, 0.5);
      one.lookAt(to);
      const long = from.distanceTo(to);
      return brief(one, ms, (t) => { const w = wide * (1 - t) ** 1.5 + 0.001; one.scale.set(w, w, long); one.material.opacity = 1 - t * t; });
    },
    /** Something heavy goes up and comes down. */
    lob(from, to, color, ms = 480) {
      const mesh = new Mesh(new SphereGeometry(0.2, 10, 8), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(2.4) }));
      const high = 1.6 + from.distanceTo(to) * 0.3;
      passing.add(mesh);
      return tween(ms, (t) => { mesh.position.lerpVectors(from, to, t); mesh.position.y += Math.sin(Math.PI * t) * high; }).then(() => { passing.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
    },
    /** Something small flies from one place to another. */
    bolt(from, to, color, ms = 150) {
      const mesh = new Mesh(new SphereGeometry(0.09, 8, 6), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(5) }));
      mesh.scale.z = 9;
      mesh.position.copy(from);
      mesh.lookAt(to);
      passing.add(mesh);
      return tween(ms, (t) => mesh.position.lerpVectors(from, to, t)).then(() => { passing.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
    },
  };
}

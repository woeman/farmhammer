// Sparks, bolts of light, rings and embers. Everything is short-lived and drawn in one or two calls.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, DynamicDrawUsage, Group, Mesh, MeshBasicMaterial, Points, PointsMaterial, RingGeometry, SphereGeometry } from '../../vendor/three.js';

const MAX = 260;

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

  return {
    get busy() { return live.length > 0; },
    clear() { passing.clear(); live.length = 0; },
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
    /** A ring that spreads over the ground. */
    ring(x, y, z, reach, ms, color = '#ffb347') {
      const mesh = new Mesh(new RingGeometry(0.86, 1, 48), new MeshBasicMaterial({ color: new Color(color).multiplyScalar(2), transparent: true, depthWrite: false, blending: AdditiveBlending }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, y, z);
      passing.add(mesh);
      return tween(ms, (t) => { mesh.scale.setScalar(0.2 + reach * (1 - (1 - t) ** 2)); mesh.material.opacity = 1 - t; })
        .then(() => { passing.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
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
      mesh.scale.z = 4;
      mesh.position.copy(from);
      mesh.lookAt(to);
      passing.add(mesh);
      return tween(ms, (t) => mesh.position.lerpVectors(from, to, t)).then(() => { passing.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); });
    },
  };
}

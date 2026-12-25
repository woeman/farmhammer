// Grass, ivy and fallen leaves, joined into one shape that leans in the wind.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial } from '../../vendor/three.js';

const paints = new WeakMap(); // One for each clock, however many places there are.

export class Plants {
  at = []; lit = []; color = []; bend = [];

  triangle(points, normal, colors, bends) {
    points.forEach((p, i) => { this.at.push(...p); this.lit.push(...normal); this.color.push(...new Color(colors[i]).toArray()); this.bend.push(bends[i]); });
  }

  /** A clump of blades. */
  tuft(between, x, y, z, { count = 8, tall = 0.42, spread = 0.2, root = '#1d2a16', tip = '#7f9150' } = {}) {
    for (let i = 0; i < count; i++) {
      const a = between(0, 6.283), r = between(0, spread), h = tall * between(0.5, 1.1), lean = between(0.1, 0.5) * h, w = between(0.018, 0.034), turn = between(0, 6.283);
      const bx = x + Math.cos(a) * r, bz = z + Math.sin(a) * r;
      this.triangle([[bx - Math.cos(turn) * w, y, bz - Math.sin(turn) * w], [bx + Math.cos(turn) * w, y, bz + Math.sin(turn) * w], [bx + Math.cos(a) * lean, y + h, bz + Math.sin(a) * lean]], [Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4], [root, root, tip], [0, 0, h]);
    }
  }

  /** Leaves over a patch of wall. `out` is the way the wall faces: [x, z]. */
  ivy(between, x, y, z, out, { count = 60, wide = 1, high = 1, tones = ['#2f4a26', '#456a2e', '#5f7a35', '#7a4a26'] } = {}) {
    for (let i = 0; i < count; i++) {
      const t = between(-1, 1), up = between(0, 1) ** 1.3 * high * (1 - Math.abs(t) * 0.5), s = between(0.07, 0.15), a = between(-0.7, 0.7), d = between(0.02, 0.14);
      const cx = x - out[1] * t * wide + out[0] * d, cz = z + out[0] * t * wide + out[1] * d, cy = y + up, rx = -out[1] * Math.cos(a) * s, rz = out[0] * Math.cos(a) * s;
      const tone = tones[Math.floor(between(0, tones.length))], n = [out[0] * 0.8 + between(-0.4, 0.4), 0.5, out[1] * 0.8 + between(-0.4, 0.4)];
      this.triangle([[cx - rx, cy, cz - rz], [cx + out[0] * 0.05, cy - s * 1.5, cz + out[1] * 0.05], [cx + rx, cy + Math.sin(a) * s, cz + rz]], n, [tone, tone, tone], [0.05, 0.1, 0.05]);
    }
  }

  /** A leaf lying on the ground. */
  leaf(between, x, y, z, tone) {
    const s = between(0.05, 0.1), a = between(0, 6.283), p = (k, r) => [x + Math.cos(a + k) * s * r, y + between(0.004, 0.03), z + Math.sin(a + k) * s * r];
    const points = [p(0, 1.5), p(1.5, 0.7), p(3.14, 1.2), p(4.7, 0.7)];
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) this.triangle([points[i], points[j], points[k]], [0, 1, 0], [tone, tone, tone], [0, 0, 0]);
  }

  /** Leaves over a round shape, such as a bush: `size` is its half width, half height and half depth. Those on top are paler. */
  clump(between, x, y, z, size, { count = 40, leaf = 0.16, low = ['#2a3b24', '#35492a', '#40552f'], high = ['#56693a', '#667844', '#4a5e34'] } = {}) {
    for (let i = 0; i < count; i++) {
      const a = between(0, 6.283), up = between(-0.35, 1), round = Math.sqrt(1 - up * up), n = [Math.cos(a) * round, up, Math.sin(a) * round];
      const s = leaf * between(0.7, 1.3), t = between(0, 6.283), c = [x + n[0] * size[0], y + n[1] * size[1], z + n[2] * size[2]];
      // Two directions along the surface, turned by any amount, with the tip lifted off it.
      const side = [-Math.sin(a), 0, Math.cos(a)], over = [-n[0] * n[1], round * round + 0.05, -n[2] * n[1]];
      const p = (k, r, lift) => c.map((v, m) => v + (side[m] * Math.cos(t + k) + over[m] * Math.sin(t + k)) * s * r + n[m] * lift * s);
      const list = up > 0.35 ? high : low, tone = list[Math.floor(between(0, list.length))];
      this.triangle([p(0, 1.5, 0.7), p(2.3, 0.9, -0.1), p(4, 0.9, 0.1)], [n[0] * 0.8, n[1] * 0.8 + 0.4, n[2] * 0.8], [tone, tone, tone], [0.05, 0.02, 0.02]);
    }
  }

  build(clock) {
    const shape = new BufferGeometry();
    for (const [name, list, size] of [['position', this.at, 3], ['normal', this.lit, 3], ['color', this.color, 3], ['bend', this.bend, 1]]) shape.setAttribute(name, new Float32BufferAttribute(list, size));
    shape.userData.own = true;
    if (!paints.has(clock)) paints.set(clock, paint(clock));
    const mesh = new Mesh(shape, paints.get(clock));
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** What leaves are made of. They lean with the wind. */
function paint(clock) {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    // Light falls on a leaf the same from either side.
    shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;');
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float bend; uniform float clock;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat gust = sin(clock * 1.6 + position.x * 0.7 + position.z * 0.4) + 0.5 * sin(clock * 3.7 + position.x * 2.1);\ntransformed.x -= bend * (0.12 + 0.14 * gust); transformed.z += bend * 0.06 * gust;');
  };
  return material;
}

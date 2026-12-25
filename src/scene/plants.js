// Grass, ivy and fallen leaves, joined into one shape that leans in the wind.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial } from '../../vendor/three.js';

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

  build(clock) {
    const shape = new BufferGeometry();
    for (const [name, list, size] of [['position', this.at, 3], ['normal', this.lit, 3], ['color', this.color, 3], ['bend', this.bend, 1]]) shape.setAttribute(name, new Float32BufferAttribute(list, size));
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: DoubleSide });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.clock = clock;
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float bend; uniform float clock;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat gust = sin(clock * 1.6 + position.x * 0.7 + position.z * 0.4) + 0.5 * sin(clock * 3.7 + position.x * 2.1);\ntransformed.x -= bend * (0.12 + 0.14 * gust); transformed.z += bend * 0.06 * gust;');
    };
    const mesh = new Mesh(shape, material);
    mesh.receiveShadow = true;
    return mesh;
  }
}

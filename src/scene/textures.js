// Small surface textures, drawn once at start-up so there is nothing to download, and the close-up ones that are worth fetching.
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, TextureLoader } from '../../vendor/three.js';
import { seeded } from '../battle/random.js';

/** Tiling cloud noise. `stretch` pulls it out along one axis, for wood grain and straw. */
function noise(size, seed, cells, stretch = 1) {
  const random = seeded(seed);
  const out = new Float32Array(size * size);
  let weight = 0.5;
  for (let octave = 0; octave < 5; octave++, weight *= 0.55) {
    const nx = cells * 2 ** octave * stretch, ny = cells * 2 ** octave;
    const grid = Float32Array.from({ length: nx * ny }, random);
    for (let y = 0; y < size; y++) {
      const gy = (y / size) * ny, y0 = Math.floor(gy), fy = (gy - y0) ** 2 * (3 - 2 * (gy - y0));
      for (let x = 0; x < size; x++) {
        const gx = (x / size) * nx, x0 = Math.floor(gx), fx = (gx - x0) ** 2 * (3 - 2 * (gx - x0));
        const at = (i, j) => grid[(j % ny) * nx + (i % nx)];
        const top = at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx;
        const bottom = at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx;
        out[y * size + x] += (top * (1 - fy) + bottom * fy) * weight;
      }
    }
  }
  return out;
}

/** A light grey texture that tints whatever colour it is multiplied with. */
function surface(seed, cells, stretch, low, high) {
  const size = 256, values = noise(size, seed, cells, stretch);
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  values.forEach((v, i) => {
    const t = Math.min(1, Math.max(0, (v - 0.25) / 0.65));
    const shade = 255 * (low + (high - low) * t);
    image.data.set([shade, shade, shade, 255], i * 4);
  });
  ctx.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function puff() {
  const size = 64, canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

export const makeTextures = () => ({
  stone: surface(3, 5, 1, 0.45, 1),
  mud: surface(8, 4, 1, 0.3, 1),
  wood: surface(5, 3, 8, 0.4, 1),
  hay: surface(6, 6, 6, 0.45, 1),
  iron: surface(9, 6, 1, 0.55, 1),
  moon: surface(14, 2, 1, 0.62, 1),
  puff: puff(),
});

/** The close-up surfaces, from tools/make-surfaces.mjs: { cobblesColor, cobblesShape, ... }. */
export async function loadSurfaces() {
  const loader = new TextureLoader(), out = {};
  await Promise.all(['cobbles', 'mud', 'rock', 'grass', 'planks'].flatMap((name) => ['Color', 'Shape'].map(async (kind) => {
    const texture = await loader.loadAsync(`assets/surfaces/${name}-${kind.toLowerCase()}.webp`);
    texture.wrapS = texture.wrapT = RepeatWrapping;
    texture.flipY = false;
    texture.anisotropy = 4;
    if (kind === 'Color') texture.colorSpace = SRGBColorSpace;
    out[name + kind] = texture;
  })));
  return out;
}

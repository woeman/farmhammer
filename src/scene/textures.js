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

/** Machined iron, as heights: panels of several sizes with grooves between them, rivets at their corners, and pointed arches cut into some. */
function plates(seed) {
  const size = 512, random = seeded(seed), canvas = Object.assign(document.createElement('canvas'), { width: size, height: size }), ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b4b4b4';
  ctx.fillRect(0, 0, size, size);
  const panel = (x, y, w, h) => {
    if (w > 64 && h > 64 && (w > 200 || h > 200 || random() < 0.62)) {
      const cut = 0.34 + Math.floor(random() * 3) * 0.16, across = w > h * 1.2 || (w > h * 0.8 && random() < 0.5);
      if (across) { panel(x, y, w * cut, h); panel(x + w * cut, y, w * (1 - cut), h); } else { panel(x, y, w, h * cut); panel(x, y + h * cut, w, h * (1 - cut)); }
      return;
    }
    const level = 150 + random() * 60, grey = (v) => `rgb(${v},${v},${v})`;
    ctx.fillStyle = grey(level); ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = grey(28); ctx.lineWidth = 5; ctx.strokeRect(x, y, w, h);
    ctx.strokeStyle = grey(235); ctx.lineWidth = 1.5; ctx.strokeRect(x + 5, y + 5, w - 10, h - 10);
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const cx = x + 13 + i * (w - 26), cy = y + 13 + j * (h - 26), dot = ctx.createRadialGradient(cx, cy, 0, cx, cy, 5);
      dot.addColorStop(0, '#fff'); dot.addColorStop(0.7, grey(215)); dot.addColorStop(1, grey(70));
      ctx.fillStyle = dot; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
    }
    const kind = random(), m = 22;
    if (w < 60 || h < 60) return;
    if (kind < 0.42) { // A row of blind arches.
      const n = Math.max(1, Math.round((w - 2 * m) / 26)), step = (w - 2 * m) / n;
      ctx.strokeStyle = grey(40); ctx.lineWidth = 3.5;
      for (let i = 0; i < n; i++) { const l = x + m + i * step + 3, r = l + step - 6; ctx.beginPath(); ctx.moveTo(l, y + h - m); ctx.lineTo(l, y + m + step); ctx.quadraticCurveTo(l, y + m + step * 0.4, (l + r) / 2, y + m); ctx.quadraticCurveTo(r, y + m + step * 0.4, r, y + m + step); ctx.lineTo(r, y + h - m); ctx.closePath(); ctx.stroke(); }
    } else if (kind < 0.72) { // Vents.
      ctx.fillStyle = grey(30);
      for (let v = y + m; v < y + h - m; v += 11) ctx.fillRect(x + m, v, w - 2 * m, 5);
    }
  };
  panel(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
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
  plate: plates(21),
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

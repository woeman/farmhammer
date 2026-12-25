// Shrinks free community models so a browser can load them, and records their size in the catalogue.
// Each one ends up standing on y = 0, centred, facing +Z, with a longest side of about 1.9.
//
// Not needed to run the game. To use it:
//   npm install --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node tools/prepare-community-models.mjs <folder with raw .glb files> [names...]
// The raw files are named after the keys in assets/models/community/catalogue.json.
import { existsSync } from 'node:fs';
import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { center, clearNodeTransform, compactPrimitive, dedup, prune, quantize, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const BUDGET = {
  character: { triangles: 20000, color: 1024, detail: 512 },
  animal: { triangles: 12000, color: 1024, detail: 512 },
  building: { triangles: 16000, color: 1024, detail: 1024 },
  machine: { triangles: 20000, color: 1024, detail: 1024 },
  prop: { triangles: 4000, color: 512, detail: 512 },
  gear: { triangles: 4000, color: 512, detail: 512 },
};
const UV = 8; // How much a moved texture counts against a merge.
const OUT = 'assets/models/community';

const [rawDir, ...only] = process.argv.slice(2);
if (!rawDir) throw new Error('Pass the folder that holds the raw .glb files.');
const catalogue = JSON.parse(await readFile(`${OUT}/catalogue.json`, 'utf8'));
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await MeshoptSimplifier.ready;

const triangles = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
  .reduce((sum, p) => sum + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);

for (const name of only.length ? only : Object.keys(catalogue)) {
  const entry = catalogue[name];
  const budget = BUDGET[entry.kind];
  const doc = await io.read(path.join(rawDir, `${name}.glb`));

  // three.js works tangents out for itself, and they stop points from merging.
  for (const prim of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) prim.setAttribute('TANGENT', null);
  await doc.transform(weld());
  if (entry.patchy) for (const prim of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) await fillGaps(prim);
  for (const prim of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) shrink(prim, entry.budget ?? budget.triangles);

  const half = (entry.turn * Math.PI) / 360;
  for (const node of doc.getRoot().listNodes().filter((n) => n.getMesh())) {
    node.setRotation([0, Math.sin(half), 0, Math.cos(half)]);
    clearNodeTransform(node);
  }
  await doc.transform(
    center({ pivot: 'below' }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(baseColor|emissive)/, resize: [budget.color, budget.color], quality: 80 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(normal|metallicRoughness)/, resize: [budget.detail, budget.detail], quality: 75 }),
    dedup(), prune(), quantize(),
  );
  const file = `${OUT}/${name}.glb`;
  await io.write(file, doc);
  console.log(JSON.stringify({ name, triangles: Math.round(triangles(doc)), kilobytes: Math.round((await stat(file)).size / 1024) }));
}

for (const [name, entry] of Object.entries(catalogue)) {
  const file = `${OUT}/${name}.glb`;
  if (!existsSync(file)) continue;
  entry.triangles = Math.round(triangles(await io.read(file)));
  entry.kilobytes = Math.round((await stat(file)).size / 1024);
}
await writeFile(`${OUT}/catalogue.json`, `${JSON.stringify(catalogue, null, 2)}\n`);

/**
 * Merges triangles down to about `target`, moving the texture as little as it can.
 * Models cut into thousands of texture patches may also merge across patch edges.
 */
function shrink(prim, target) {
  const position = prim.getAttribute('POSITION'), uv = prim.getAttribute('TEXCOORD_0'), normal = prim.getAttribute('NORMAL');
  const count = position.getCount();
  const points = new Float32Array(count * 3), extra = new Float32Array(count * 5), v = [];
  for (let i = 0; i < count; i++) {
    points.set(position.getElement(i, v).slice(0, 3), i * 3);
    extra.set(uv.getElement(i, v).slice(0, 2), i * 5);
    extra.set(normal.getElement(i, v).slice(0, 3), i * 5 + 2);
  }
  let indices = new Uint32Array(prim.getIndices().getArray());
  for (const [error, flags] of [[0.02, []], [0.05, ['Prune', 'Permissive']], [0.3, ['Prune', 'Permissive']]]) {
    if (indices.length / 3 < target * 1.1) break;
    [indices] = MeshoptSimplifier.simplifyWithAttributes(indices, points, 3, extra, 5, [UV, UV, 0.3, 0.3, 0.3], null, target * 3, error, flags);
  }
  prim.getIndices().setArray(indices);
  compactPrimitive(prim);
}

/**
 * For models cut into thousands of texture patches (marked `patchy` in the catalogue).
 * Spreads colour from the texture patches into the empty space between them,
 * so a merged triangle that strays over an edge still finds something sensible.
 */
async function fillGaps(prim) {
  const material = prim.getMaterial();
  material.setNormalTexture(null); // Bump detail from the wrong patch shows up as dark shards.
  for (const texture of [material.getBaseColorTexture(), material.getMetallicRoughnessTexture()]) {
    if (texture) await fillTexture(prim, texture);
  }
}

async function fillTexture(prim, texture) {
  const size = 2048;
  const image = await sharp(Buffer.from(texture.getImage())).resize(size, size, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  let level = new Float32Array(size * size * 4); // red, green, blue, and how much of the pixel is in use
  const uv = prim.getAttribute('TEXCOORD_0'), index = prim.getIndices().getArray(), v = [];
  const at = (i) => { uv.getElement(i, v); return [v[0] * size, v[1] * size]; };
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]), at(index[t + 1]), at(index[t + 2])];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const [x0, x1] = [Math.min(a[0], b[0], c[0]), Math.max(a[0], b[0], c[0])], [y0, y1] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])];
    if (!area) continue;
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(size - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(size - 1, x1); x++) {
      const [px, py] = [x + 0.5, y + 0.5];
      const side = (p, q) => ((q[0] - p[0]) * (py - p[1]) - (q[1] - p[1]) * (px - p[0])) / area;
      if (side(a, b) < 0 || side(b, c) < 0 || side(c, a) < 0) continue;
      const o = y * size + x;
      for (let k = 0; k < 3; k++) level[o * 4 + k] = image[o * 3 + k];
      level[o * 4 + 3] = 1;
    }
  }
  // Average down to one pixel, then fill each empty pixel from the coarser picture on the way back up.
  const levels = [level];
  for (let n = size / 2; n >= 1; n /= 2) {
    const next = new Float32Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const o = (y * n + x) * 4;
      let used = 0;
      for (const s of [0, 1, n * 2, n * 2 + 1]) {
        const i = (y * n * 4 + x * 2 + s) * 4;
        if (level[i + 3]) { used++; for (let k = 0; k < 3; k++) next[o + k] += level[i + k]; }
      }
      if (used) { for (let k = 0; k < 3; k++) next[o + k] /= used; next[o + 3] = 1; }
    }
    levels.push(level = next);
  }
  for (let l = levels.length - 2; l >= 0; l--) {
    const n = size >> l;
    for (let i = 0; i < n * n; i++) if (!levels[l][i * 4 + 3]) {
      const from = ((Math.floor(i / n) >> 1) * (n / 2) + ((i % n) >> 1)) * 4;
      for (let k = 0; k < 3; k++) levels[l][i * 4 + k] = levels[l + 1][from + k];
    }
  }
  const out = Buffer.alloc(size * size * 3);
  for (let i = 0; i < size * size; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = levels[0][i * 4 + k];
  texture.setImage(new Uint8Array(await sharp(out, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer())).setMimeType('image/png');
}

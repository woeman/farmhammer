// Turns raw generated models into the two files the game loads for each one:
//   <name>.glb        rigged where needed, with compressed textures and a glow map
//   <name>-panes.glb  the same shape cut into flat coloured panes, for the glass style
//
// Not needed to run the game. To use it:
//   npm install --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node tools/prepare-models.mjs <folder with raw .glb files>
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, simplifyPrimitive, textureCompress, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

const MODELS = {
  boxer: { raw: 'm_boxer.glb', color: 2048, detail: 1024, panes: 210, paneTriangles: 7000, rig: true },
  engine: { raw: 'm_engine.glb', color: 2048, detail: 1024, panes: 620, paneTriangles: 11000 },
  shed: { raw: 'm_barn.glb', color: 1024, detail: 1024, panes: 230, paneTriangles: 5000 },
  skull: { raw: 'm_skull.glb', color: 1024, detail: 512, panes: 170, paneTriangles: 5000 },
};

// Boxer stands in an A-pose facing +Z. His graft arm is on +X.
const BONES = [
  { name: 'hips', parent: null, at: [0, -0.1, 0] },
  { name: 'chest', parent: 'hips', at: [0, 0.1, 0] },
  { name: 'head', parent: 'chest', at: [0, 0.48, 0] },
  { name: 'graftArm', parent: 'chest', at: [0.25, 0.37, null] },
  { name: 'graftForearm', parent: 'graftArm', at: [0.41, 0.13, null] },
  { name: 'graftFingers', parent: 'graftForearm', at: [0.625, -0.095, null] },
  { name: 'arm', parent: 'chest', at: [-0.25, 0.37, null] },
  { name: 'forearm', parent: 'arm', at: [-0.41, 0.13, null] },
  { name: 'fingers', parent: 'forearm', at: [-0.625, -0.095, null] },
];

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(...a);
const unit = (a) => { const l = len(a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const ramp = (lo, hi, v) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };

await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const rawDir = process.argv[2];
if (!rawDir) throw new Error('Pass the folder that holds the raw .glb files.');
const only = process.argv.slice(3);

await Promise.all(Object.entries(MODELS).filter(([name]) => !only.length || only.includes(name)).map(async ([name, spec]) => {
  const source = path.join(rawDir, spec.raw);

  const full = await io.read(source);
  if (spec.rig) rig(full);
  await addGlow(full);
  await full.transform(
    textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(baseColor|emissive)/, resize: [spec.color, spec.color], quality: 82 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(normal|metallicRoughness)/, resize: [spec.detail, spec.detail], quality: 80 }),
    dedup(), prune({ keepLeaves: true }), quantize(),
  );
  await io.write(`assets/models/${name}.glb`, full);

  const panes = await io.read(source);
  await cutPanes(panes, spec);
  if (spec.rig) rig(panes);
  await panes.transform(prune({ keepLeaves: true, keepAttributes: true }), quantize({ quantizeColor: 8, quantizeGeneric: 8 }));
  await io.write(`assets/models/${name}-panes.glb`, panes);
  console.log(name, 'done');
}));

/** Adds a small skeleton, weighted by where each point sits along the arms and neck. */
function rig(doc) {
  const node = doc.getRoot().listNodes().find((n) => n.getMesh());
  const prim = node.getMesh().listPrimitives()[0];
  const pos = prim.getAttribute('POSITION');
  const count = pos.getCount();
  const p = [0, 0, 0];

  const at = {};
  for (const bone of BONES) {
    const c = [...bone.at];
    if (c[2] === null) {
      let sum = 0, n = 0;
      for (let i = 0; i < count; i++) {
        pos.getElement(i, p);
        if (Math.hypot(p[0] - c[0], p[1] - c[1]) < 0.06) { sum += p[2]; n++; }
      }
      c[2] = n ? sum / n : 0;
    }
    at[bone.name] = c;
  }

  const joints = new Uint8Array(count * 4), weights = new Float32Array(count * 4);
  const index = Object.fromEntries(BONES.map((b, i) => [b.name, i]));
  const along = (from, to) => dot(sub(p, at[from]), unit(sub(at[to], at[from])));
  for (let i = 0; i < count; i++) {
    pos.getElement(i, p);
    const [armBone, foreBone, fingerBone] = p[0] > 0 ? ['graftArm', 'graftForearm', 'graftFingers'] : ['arm', 'forearm', 'fingers'];
    // Only points out to the side belong to an arm, and lower down they must be further out.
    const low = ramp(0.26, 0.1, p[1]);
    const outside = ramp(0.16 + low * 0.11, 0.25 + low * 0.07, Math.abs(p[0]));
    const arm = p[1] > 0.52 ? 0 : outside * ramp(-0.06, 0.07, along(armBone, foreBone));
    const fore = arm * ramp(-0.05, 0.05, along(foreBone, fingerBone));
    const finger = fore * ramp(-0.015, 0.03, along(foreBone, fingerBone) - len(sub(at[fingerBone], at[foreBone])));
    const body = 1 - arm;
    const head = body * ramp(0.46, 0.62, p[1]) * ramp(0.24, 0.17, Math.abs(p[0]));
    const chest = (body - head) * ramp(-0.12, 0.2, p[1]);
    const parts = [
      [index.hips, body - head - chest], [index.chest, chest], [index.head, head],
      [index[armBone], arm - fore], [index[foreBone], fore - finger], [index[fingerBone], finger],
    ].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = parts.reduce((s, [, w]) => s + w, 0);
    parts.forEach(([j, w], k) => { joints[i * 4 + k] = w > 0 ? j : 0; weights[i * 4 + k] = w / total; });
  }

  const buffer = doc.getRoot().listBuffers()[0];
  prim.setAttribute('JOINTS_0', doc.createAccessor().setType('VEC4').setArray(joints).setBuffer(buffer));
  prim.setAttribute('WEIGHTS_0', doc.createAccessor().setType('VEC4').setArray(weights).setBuffer(buffer));

  const skin = doc.createSkin('boxer');
  const nodes = {};
  const inverse = new Float32Array(BONES.length * 16);
  BONES.forEach((bone, i) => {
    const local = bone.parent ? sub(at[bone.name], at[bone.parent]) : at[bone.name];
    const joint = nodes[bone.name] = doc.createNode(bone.name).setTranslation(local);
    if (bone.parent) nodes[bone.parent].addChild(joint);
    skin.addJoint(joint);
    inverse.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...at[bone.name].map((v) => -v), 1], i * 16);
  });
  skin.setInverseBindMatrices(doc.createAccessor().setType('MAT4').setArray(inverse).setBuffer(buffer));
  skin.setSkeleton(nodes.hips);
  node.setSkin(skin);
  doc.getRoot().listScenes()[0].addChild(nodes.hips);
}

/** Bright, saturated amber in the colour texture is harvestlight, so it glows. */
async function addGlow(doc) {
  const material = doc.getRoot().listMaterials()[0];
  const size = 512;
  const { data } = await sharp(Buffer.from(material.getBaseColorTexture().getImage())).resize(size, size).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const glow = ramp(165, 225, r) * ramp(0.52, 0.75, (r - b) / (r || 1)) * ramp(0.2, 0.35, g / (r || 1));
    out[i] = r * glow; out[i + 1] = g * glow; out[i + 2] = b * glow;
  }
  const image = await sharp(out, { raw: { width: size, height: size, channels: 3 } }).png().toBuffer();
  material.setEmissiveTexture(doc.createTexture('glow').setImage(new Uint8Array(image)).setMimeType('image/png')).setEmissiveFactor([1, 1, 1]);
}

/** Groups neighbouring faces into flat panes, and marks the edges that carry lead. */
async function cutPanes(doc, spec) {
  const material = doc.getRoot().listMaterials()[0];
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const { data: texels, info } = await sharp(Buffer.from(material.getBaseColorTexture().getImage())).resize(512, 512).blur(1.2).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  weldPrimitive(prim);
  simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: spec.paneTriangles / (prim.getIndices().getCount() / 3), error: 0.02 });

  const pos = prim.getAttribute('POSITION'), uv = prim.getAttribute('TEXCOORD_0'), idx = prim.getIndices().getArray();
  const faces = [], byEdge = new Map();
  const key = (v) => v.map((n) => Math.round(n * 5000)).join();
  for (let i = 0; i < idx.length; i += 3) {
    const corners = [0, 1, 2].map((k) => pos.getElement(idx[i + k], []));
    const normal = cross(sub(corners[1], corners[0]), sub(corners[2], corners[0]));
    const area = len(normal) / 2;
    if (area < 1e-9) continue;
    const color = [0, 0, 0];
    const uvs = [0, 1, 2].map((k) => uv.getElement(idx[i + k], []));
    for (const [a, b, c] of [[1 / 3, 1 / 3, 1 / 3], [0.7, 0.15, 0.15], [0.15, 0.7, 0.15], [0.15, 0.15, 0.7]]) {
      const x = Math.min(511, Math.max(0, Math.floor((uvs[0][0] * a + uvs[1][0] * b + uvs[2][0] * c) * 512)));
      const y = Math.min(511, Math.max(0, Math.floor((uvs[0][1] * a + uvs[1][1] * b + uvs[2][1] * c) * 512)));
      for (let k = 0; k < 3; k++) color[k] += texels[(y * info.width + x) * 3 + k] / 255 / 4;
    }
    const face = { corners, normal: unit(normal), area, color, near: [], center: [0, 1, 2].map((k) => (corners[0][k] + corners[1][k] + corners[2][k]) / 3), pane: -1 };
    const names = corners.map(key);
    face.edges = [0, 1, 2].map((k) => [names[(k + 1) % 3], names[(k + 2) % 3]].sort().join('|')); // edge k faces corner k
    for (const e of face.edges) (byEdge.get(e) ?? byEdge.set(e, []).get(e)).push(faces.length);
    faces.push(face);
  }
  faces.forEach((f, i) => f.edges.forEach((e, k) => { f.near[k] = byEdge.get(e).filter((j) => j !== i); }));

  // Lloyd's algorithm over the surface: grow panes from seeds, move each seed to its pane's middle, repeat.
  const total = faces.reduce((s, f) => s + f.area, 0);
  const reach = Math.sqrt(total / spec.panes);
  let seeds = [], run = 0;
  for (let i = 0; i < faces.length; i++) { run += faces[i].area; if (run > total / spec.panes) { seeds.push(i); run = 0; } }
  let panes = [];
  for (let round = 0; round < 9; round++) {
    panes = seeds.map((s) => ({ normal: faces[s].normal, color: faces[s].color, center: faces[s].center }));
    faces.forEach((f) => { f.pane = -1; });
    const queue = new Heap();
    seeds.forEach((s, i) => queue.push(0, [s, i]));
    const grow = () => {
      for (let item; (item = queue.pop());) {
        const [i, paneId] = item;
        if (faces[i].pane >= 0) continue;
        faces[i].pane = paneId;
        const pane = panes[paneId];
        for (const j of faces[i].near.flat()) {
          const f = faces[j];
          if (f.pane >= 0) continue;
          queue.push(len(sub(f.center, pane.center)) / reach + 1.6 * (1 - dot(f.normal, pane.normal)) + 2.6 * len(sub(f.color, pane.color)), [j, paneId]);
        }
      }
    };
    grow();
    // Loose parts that no seed reached get a pane of their own.
    faces.forEach((f, i) => { if (f.pane < 0) { seeds.push(i); panes.push({ normal: f.normal, color: f.color, center: f.center }); queue.push(0, [i, panes.length - 1]); grow(); } });
    const sums = panes.map(() => ({ area: 0, normal: [0, 0, 0], color: [0, 0, 0], center: [0, 0, 0] }));
    for (const f of faces) {
      const s = sums[f.pane]; s.area += f.area;
      for (let k = 0; k < 3; k++) { s.normal[k] += f.normal[k] * f.area; s.color[k] += f.color[k] * f.area; s.center[k] += f.center[k] * f.area; }
    }
    panes = sums.map((s) => ({ normal: unit(s.normal), color: s.color.map((v) => v / s.area), center: s.center.map((v) => v / s.area) }));
    const best = panes.map(() => [Infinity, 0]);
    faces.forEach((f, i) => { const d = len(sub(f.center, panes[f.pane].center)); if (d < best[f.pane][0]) best[f.pane] = [d, i]; });
    seeds = best.map(([, i]) => i);
  }

  const n = faces.length * 3;
  const out = { POSITION: new Float32Array(n * 3), NORMAL: new Float32Array(n * 3), COLOR_0: new Float32Array(n * 3), _LEAD: new Float32Array(n * 3) };
  faces.forEach((f, i) => {
    const lead = f.near.map((list) => (list.some((j) => faces[j].pane === f.pane) ? 0 : 1));
    // Panes keep one shade across their face, except where they wrap round a corner.
    const normal = unit(panes[f.pane].normal.map((v, k) => v * 1.5 + f.normal[k]));
    for (let c = 0; c < 3; c++) {
      out.POSITION.set(f.corners[c], (i * 3 + c) * 3); out.NORMAL.set(normal, (i * 3 + c) * 3);
      out.COLOR_0.set(panes[f.pane].color, (i * 3 + c) * 3); out._LEAD.set(lead, (i * 3 + c) * 3);
    }
  });
  for (const name of prim.listSemantics()) prim.setAttribute(name, null);
  prim.setIndices(null);
  const buffer = doc.getRoot().listBuffers()[0];
  for (const [name, array] of Object.entries(out)) prim.setAttribute(name, doc.createAccessor().setType('VEC3').setArray(array).setBuffer(buffer));
  prim.setMaterial(null);
}

function Heap() {
  const items = [];
  this.push = (cost, value) => {
    let i = items.push([cost, value]) - 1;
    for (let up; i > 0 && items[(up = (i - 1) >> 1)][0] > items[i][0]; i = up) [items[up], items[i]] = [items[i], items[up]];
  };
  this.pop = () => {
    if (!items.length) return undefined;
    const [, value] = items[0], last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let i = 0; ;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < items.length && items[l][0] < items[m][0]) m = l;
        if (r < items.length && items[r][0] < items[m][0]) m = r;
        if (m === i) break;
        [items[m], items[i]] = [items[i], items[m]]; i = m;
      }
    }
    return value;
  };
}

// Turns raw generated models into the file the game loads for each one:
//   <name>.glb        rigged where needed, with compressed textures and a glow map
//
// Not needed to run the game. To use it:
//   npm install --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
//   node tools/prepare-models.mjs <folder with raw .glb files>
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import { squeeze } from './squeeze-models.mjs';

const MODELS = {
  boxer: { raw: 'm_boxer.glb', color: 1536, detail: 1024, rig: true },
  engine: { raw: 'm_engine.glb', color: 1536, detail: 1024 },
  shed: { raw: 'm_barn.glb', color: 1024, detail: 1024 },
  skull: { raw: 'm_skull.glb', color: 1024, detail: 512 },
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
const ramp = (lo, hi, v) => { const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo))); return t * t * (3 - 2 * t); };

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
    textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(baseColor|emissive)/, resize: [spec.color, spec.color], quality: 78 }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', slots: /^(normal|metallicRoughness)/, resize: [spec.detail, spec.detail], quality: 64 }),
    dedup(), prune({ keepLeaves: true }),
  );
  await io.write(`assets/models/${name}.glb`, full);
  await squeeze(`assets/models/${name}.glb`);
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

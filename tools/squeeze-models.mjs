// Makes the models the game loads quicker to download and to draw: whole-number positions, meshopt compression, and like parts joined.
// Run it on any new model before adding it to the game. Running it twice does no harm.
//
// Not needed to run the game. To use it:
//   npm install --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
//   node tools/squeeze-models.mjs [files...]
// With no files it does every model the game loads.
import { readdir, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, joinPrimitives, prune, quantize, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { addLevels, dropLevels } from './far-shapes.mjs';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

/** Joins the parts of a mesh that are made of the same stuff, such as the links of a chain, so each is one thing to draw. */
function join(doc) {
  for (const mesh of doc.getRoot().listMeshes()) {
    const alike = new Map();
    for (const prim of mesh.listPrimitives()) {
      const kind = [prim.getMaterial()?.getName(), ...prim.listSemantics().sort().map((s) => `${s} ${prim.getAttribute(s).getType()} ${prim.getAttribute(s).getComponentType()}`)].join();
      alike.set(kind, [...(alike.get(kind) ?? []), prim]);
    }
    for (const prims of alike.values()) {
      if (prims.length < 2) continue;
      const joined = joinPrimitives(prims);
      for (const prim of prims) mesh.removePrimitive(prim);
      mesh.addPrimitive(joined);
    }
  }
}

/** Squeezes one file in place. */
export async function squeeze(file) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const doc = await io.read(file), root = doc.getRoot();
  dropLevels(doc); // They are made afresh below.
  // Whole-number positions need their own scale and place. The game moves these nodes by name, so
  // that goes on a child of its own and the named node keeps the place it had.
  for (const node of root.listNodes()) {
    if (!node.getMesh() || node.getSkin() || !node.getName()) continue;
    node.addChild(doc.createNode().setMesh(node.getMesh())).setMesh(null);
  }
  await doc.transform(
    dedup(),
    join,
    reorder({ encoder: MeshoptEncoder, target: 'size' }),
    quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8, quantizeWeight: 8 }),
    prune({ keepLeaves: true, keepAttributes: true }),
  );
  await addLevels(doc);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(file, doc);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const list = async (folder) => (await readdir(folder)).filter((f) => f.endsWith('.glb')).map((f) => `${folder}/${f}`);
  const files = process.argv.length > 2 ? process.argv.slice(2) : [...await list('assets/models'), ...await list('assets/models/cast')];
  for (const file of files) {
    const was = (await stat(file)).size, sent = gzipSync(await readFile(file)).length;
    await squeeze(file);
    console.log(`${file}: ${Math.round(was / 1024)} KB to ${Math.round((await stat(file)).size / 1024)} KB, sent as ${Math.round(sent / 1024)} KB, now ${Math.round(gzipSync(await readFile(file)).length / 1024)} KB`);
  }
}

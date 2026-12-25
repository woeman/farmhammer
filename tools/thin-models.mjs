// Takes triangles out of a model that is heavier than it looks, such as the war machine, and squeezes it again.
// Look at it close up in the game afterwards. Each run takes more away, so start from the last committed file.
//
// Not needed to run the game. To use it, install what tools/squeeze-models.mjs needs, then:
//   node tools/thin-models.mjs <file> <part to keep, such as 0.6> [how far a surface may move, 0.01 unless given]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { squeeze } from './squeeze-models.mjs';

const [file, ratio, error = 0.01] = process.argv.slice(2);
if (!file || !(ratio > 0 && ratio < 1)) throw new Error('Say which file, and how much of it to keep: node tools/thin-models.mjs assets/models/engine.glb 0.6');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(file);
const count = () => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + p.getIndices().getCount() / 3, 0), before = count();
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Number(ratio), error: Number(error) }));
console.log(`${file}: ${before} triangles, now ${count()}`);
await io.write(file, doc);
await squeeze(file);

// Gives every model two lighter versions of itself: one for the board, where a figure is a finger's width tall, and one for its shadow.
// All three use the same points. The file only lists more triangles: the full shape's first, then the far one's, then the shadow's.
// `extras.levels` on each part says how many numbers belong to each, and src/scene/levels.js picks one each time it is drawn.
//
// squeeze() in tools/squeeze-models.mjs does this for every model, so there is nothing to run here.
import { MeshoptSimplifier } from 'meshoptimizer';

const FAR = 0.55, SHADE = 0.2;

/** Takes the lighter versions away again. */
export function dropLevels(doc) {
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const { levels, ...rest } = prim.getExtras();
      if (!levels) continue;
      prim.setIndices(prim.getIndices().clone().setArray(prim.getIndices().getArray().slice(0, levels[0]))).setExtras(rest);
    }
  }
}

/** Adds them. Do this last: anything that sorts or joins triangles would mix them up. */
export async function addLevels(doc) {
  await MeshoptSimplifier.ready;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const index = prim.getIndices();
      if (!index || index.getCount() < 1200) continue;
      const list = new Uint32Array(index.getArray()), count = prim.getAttribute('POSITION').getCount();
      const numbers = (name, size) => { const a = prim.getAttribute(name), out = new Float32Array(count * size), v = []; if (a) for (let i = 0; i < count; i++) { a.getElement(i, v); for (let k = 0; k < size; k++) out[i * size + k] = v[k]; } return out; };
      const at = numbers('POSITION', 3), uv = numbers('TEXCOORD_0', 2), normal = numbers('NORMAL', 3), extra = new Float32Array(count * 5);
      for (let i = 0; i < count; i++) { extra.set(uv.subarray(i * 2, i * 2 + 2), i * 5); extra.set(normal.subarray(i * 3, i * 3 + 3), i * 5 + 2); }
      const cut = (share) => Math.floor((list.length * share) / 3) * 3;
      let [far] = MeshoptSimplifier.simplifyWithAttributes(list, at, 3, extra, 5, [2, 2, 0.3, 0.3, 0.3], null, cut(FAR), 0.02);
      // Where the seams of its skin are in the way, they may close.
      if (far.length > cut(FAR) * 1.1) [far] = MeshoptSimplifier.simplifyWithAttributes(far, at, 3, extra, 5, [1, 1, 0.2, 0.2, 0.2], null, cut(FAR), 0.04, ['Permissive']);
      const [shade] = MeshoptSimplifier.simplify(far, at, 3, cut(SHADE), 0.04, ['Prune', 'Permissive']);
      const all = new (count > 65535 ? Uint32Array : Uint16Array)(list.length + far.length + shade.length);
      all.set(list); all.set(far, list.length); all.set(shade, list.length + far.length);
      prim.setIndices(index.clone().setArray(all)).setExtras({ ...prim.getExtras(), levels: [list.length, far.length, shade.length] });
    }
  }
}

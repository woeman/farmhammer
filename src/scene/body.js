// A hero's own body, taken apart so that iron can take its place: which triangles belong to which bones, mirrored limbs, and shapes hung on a skeleton.
import { Bone, BufferGeometry, Float32BufferAttribute, Group, Matrix4, Skeleton, SkinnedMesh, Uint16BufferAttribute, Vector3, mergeGeometries } from '../../vendor/three.js';
import { indexOf } from './levels.js';

/**
 * Reads a rigged model as it stands at rest, before anybody has posed it. `bones` is every bone by name and `at` is where each one is, in the
 * model's own units. `geometry` is its skin in the same units, so that shapes of ours can be measured against it.
 */
export function readBody(model) {
  model.updateMatrixWorld(true);
  const skin = [];
  model.traverse((node) => { if (node.isSkinnedMesh) skin.push(node); });
  const own = skin[0], home = new Matrix4().copy(model.matrixWorld).invert(), list = [...own.skeleton.bones];
  const bones = Object.fromEntries(list.map((bone) => [bone.name, bone]));
  const rest = list.map((bone) => new Matrix4().multiplyMatrices(home, bone.matrixWorld));
  const at = Object.fromEntries(list.map((bone, i) => [bone.name, new Vector3().setFromMatrixPosition(rest[i])]));
  /** One more joint, for something of ours that he can move: at a point, turning with the bone it hangs on. */
  const joint = (name, parent, point) => {
    const bone = new Bone(), here = rest[list.indexOf(bones[parent])];
    const lie = new Group(); // Holds the turn that lines it up with the model, whichever way its parent lies, which leaves the joint's own at nothing.
    bone.name = name;
    here.clone().invert().multiply(new Matrix4().makeTranslation(...point)).decompose(lie.position, lie.quaternion, lie.scale);
    lie.add(bone);
    bones[parent].add(lie);
    list.push(bone); rest.push(new Matrix4().makeTranslation(...point)); bones[name] = bone; at[name] = new Vector3(...point);
    return bone;
  };
  return { skins: skin, list, bones, at, joint, skeleton: () => new Skeleton(list, rest.map((m) => m.clone().invert())), geometryOf: (mesh, far) => plain(mesh, rest, far) };
}

/** A skinned shape with its points where they are at rest and ordinary numbers in every attribute. */
function plain(mesh, rest, far) {
  const from = mesh.geometry, n = from.attributes.position.count, out = new BufferGeometry(), v = new Vector3(), m = new Matrix4();
  const position = new Float32Array(n * 3), normal = new Float32Array(n * 3), uv = new Float32Array(n * 2), joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4);
  const lay = mesh.skeleton.boneInverses.map((home, i) => m.clone().multiplyMatrices(rest[i], home)); // Undoes the way the file squeezes its numbers.
  const { position: p, normal: nn, uv: u, skinIndex: j, skinWeight: w } = from.attributes;
  for (let i = 0; i < n; i++) {
    let most = 0;
    for (let k = 0; k < 4; k++) { joints[i * 4 + k] = j.getComponent(i, k); weights[i * 4 + k] = w.getComponent(i, k); if (weights[i * 4 + k] > weights[i * 4 + most]) most = k; }
    v.fromBufferAttribute(p, i).applyMatrix4(lay[joints[i * 4 + most]]).toArray(position, i * 3);
    v.fromBufferAttribute(nn, i).normalize().toArray(normal, i * 3);
    uv[i * 2] = u.getX(i); uv[i * 2 + 1] = u.getY(i);
  }
  out.setAttribute('position', new Float32BufferAttribute(position, 3)).setAttribute('normal', new Float32BufferAttribute(normal, 3)).setAttribute('uv', new Float32BufferAttribute(uv, 2));
  out.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4)).setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
  return out.setIndex([...indexOf(from, far)]);
}

/** Keeps the triangles that `test` says yes to. It is given the middle of each one and how much of it each bone holds, from 0 to 1. */
export function keep(geometry, test) {
  const { index, attributes: { position: p, skinIndex: j, skinWeight: w } } = geometry, out = geometry.clone(), middle = new Vector3(), held = new Float32Array(32), left = [];
  for (let t = 0; t < index.count; t += 3) {
    middle.set(0, 0, 0); held.fill(0);
    for (let c = 0; c < 3; c++) {
      const i = index.getX(t + c);
      middle.x += p.getX(i) / 3; middle.y += p.getY(i) / 3; middle.z += p.getZ(i) / 3;
      for (let k = 0; k < 4; k++) held[j.getComponent(i, k)] += w.getComponent(i, k) / 3;
    }
    if (test(middle, held)) left.push(index.getX(t), index.getX(t + 1), index.getX(t + 2));
  }
  return out.setIndex(left);
}

/** The same shape on the other side of the body. `swap` gives the bone that takes each one's place, by number. */
export function mirrored(geometry, swap) {
  const out = geometry.clone(), { position: p, normal: n, skinIndex: j } = out.attributes, turned = [];
  for (let i = 0; i < p.count; i++) {
    p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i));
    for (let k = 0; k < 4; k++) { const from = j.getComponent(i, k); j.setComponent(i, k, swap[from] ?? from); }
  }
  for (let t = 0; t < out.index.count; t += 3) turned.push(out.index.getX(t), out.index.getX(t + 2), out.index.getX(t + 1));
  return out.setIndex(turned);
}

/** Drops the points nobody uses any more, and joins the shapes into one. */
export function joined(shapes) {
  const whole = shapes.length > 1 ? mergeGeometries(shapes) : shapes[0], seen = new Map(), order = [];
  const index = Array.from(whole.index.array, (i) => { if (!seen.has(i)) { seen.set(i, order.length); order.push(i); } return seen.get(i); });
  const out = new BufferGeometry();
  for (const [name, a] of Object.entries(whole.attributes)) {
    const array = new a.array.constructor(order.length * a.itemSize);
    order.forEach((from, to) => { for (let k = 0; k < a.itemSize; k++) array[to * a.itemSize + k] = a.array[from * a.itemSize + k]; });
    out.setAttribute(name, new a.constructor(array, a.itemSize));
  }
  return out.setIndex(index);
}

/** Ties every point of a shape to one bone, so that shapes on many bones can be a single mesh. */
export function tie(geometry, bone) {
  const n = geometry.attributes.position.count, joints = new Uint16Array(n * 4), weights = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { joints[i * 4] = bone; weights[i * 4] = 1; }
  return geometry.setAttribute('skinIndex', new Uint16BufferAttribute(joints, 4)).setAttribute('skinWeight', new Float32BufferAttribute(weights, 4));
}

/** A shape on a skeleton, in the model's own units. */
export function dressed(geometry, material, skeleton) {
  const mesh = new SkinnedMesh(geometry, material);
  mesh.bind(skeleton, new Matrix4());
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * The same shape for seeing from across a field: points closer together than `size` become one, and whatever had no more to it than that goes.
 * Every triangle that is left keeps its own shading and colour. For shapes with no index.
 */
export function pared(geometry, size) {
  const { position: p, normal: n } = geometry.attributes, cells = new Map(), spot = new Int32Array(p.count), sums = [], left = [];
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.round(p.getX(i) / size)} ${Math.round(p.getY(i) / size)} ${Math.round(p.getZ(i) / size)}`;
    if (!cells.has(key)) { cells.set(key, sums.length); sums.push([0, 0, 0, 0]); }
    const sum = sums[spot[i] = cells.get(key)];
    sum[0] += p.getX(i); sum[1] += p.getY(i); sum[2] += p.getZ(i); sum[3]++;
  }
  const seen = new Set();
  for (let i = 0; i < p.count; i += 3) {
    const [a, b, c] = [spot[i], spot[i + 1], spot[i + 2]];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join(' ') + (n.getZ(i) + n.getY(i) * 0.9 + n.getX(i) * 0.8 > 0 ? '+' : '-');
    if (seen.has(key)) continue;
    seen.add(key);
    left.push(i, i + 1, i + 2);
  }
  const out = new BufferGeometry();
  for (const [name, a] of Object.entries(geometry.attributes)) {
    const array = new a.array.constructor(left.length * a.itemSize);
    left.forEach((from, to) => { for (let k = 0; k < a.itemSize; k++) array[to * a.itemSize + k] = a.array[from * a.itemSize + k]; });
    if (name === 'position') left.forEach((from, to) => { const [x, y, z, count] = sums[spot[from]]; array[to * 3] = x / count; array[to * 3 + 1] = y / count; array[to * 3 + 2] = z / count; });
    out.setAttribute(name, new a.constructor(array, a.itemSize, a.normalized));
  }
  return out;
}

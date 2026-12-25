// Models that get lighter when they are small on the screen, and cast lighter shadows. tools/far-shapes.mjs puts the three versions in the files.
import { Vector3 } from '../../vendor/three.js';

/** Someone this many pixels tall for each unit, or fewer, is drawn from the lighter version. A phone's board is about 36, and scenes are over 60. */
const SMALL = 56;
let tall = 844; // How tall the picture is, in the page's own pixels.
export const setTall = (height) => { tall = height; };

const at = new Vector3();
const FULL = 0, FAR = 1, SHADE = 2;
function choose(geometry, level) {
  const { levels } = geometry.userData;
  if (!levels) return;
  const pick = levels[level] ? level : FULL;
  geometry.setDrawRange(pick === FULL ? 0 : pick === FAR ? levels[0] : levels[0] + levels[1], levels[pick]);
}

/** The triangles of the full shape, for anything that builds on it, or of the lighter one. */
export function indexOf({ index: { array }, userData: { levels } }, far = false) {
  if (!levels) return array;
  return far && levels[FAR] ? array.slice(levels[0], levels[0] + levels[FAR]) : array.slice(0, levels[0]);
}

/** Has a mesh pick its version each time it is drawn. Copies need it too, because three.js doesn't copy it. */
export function thin(mesh) {
  if (!mesh.isMesh || !mesh.geometry.userData.levels) return mesh;
  choose(mesh.geometry, FULL);
  mesh.onBeforeRender = (renderer, scene, camera, geometry) => {
    const away = at.setFromMatrixPosition(mesh.matrixWorld).distanceTo(camera.position);
    choose(geometry, (camera.projectionMatrix.elements[5] * tall) / 2 / away < SMALL ? FAR : FULL);
  };
  mesh.onBeforeShadow = (renderer, object, camera, light, geometry) => choose(geometry, SHADE);
  mesh.onAfterShadow = (renderer, object, camera, light, geometry) => choose(geometry, FULL);
  return mesh;
}

/**
 * Gives a shape that was put together in the game a lighter one for its shadow: points closer together than `size` count as one.
 * Up close and on the board it stays as it is.
 */
export function lightShadow(geometry, size) {
  if (geometry.userData.levels) return geometry;
  const p = geometry.attributes.position, cells = new Map(), stands = new Uint32Array(p.count), seen = new Set(), shade = [];
  for (let i = 0; i < p.count; i++) {
    const key = `${Math.round(p.getX(i) / size)} ${Math.round(p.getY(i) / size)} ${Math.round(p.getZ(i) / size)}`;
    if (!cells.has(key)) cells.set(key, i);
    stands[i] = cells.get(key);
  }
  const full = geometry.index ? Array.from(geometry.index.array) : Array.from({ length: p.count }, (_, i) => i);
  for (let t = 0; t < full.length; t += 3) {
    const [a, b, c] = [stands[full[t]], stands[full[t + 1]], stands[full[t + 2]]];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((x, y) => x - y).join(' ');
    if (!seen.has(key)) { seen.add(key); shade.push(a, b, c); }
  }
  if (!shade.length) return geometry;
  geometry.setIndex(full.concat(shade));
  geometry.userData.levels = [full.length, 0, shade.length];
  return geometry;
}

/** Joins shapes as mergeGeometries does, and keeps their versions apart. */
export function joinLevels(joined, shapes) {
  const parts = [[], [], []];
  let first = 0;
  for (const shape of shapes) {
    const { levels = [shape.index.count, 0, 0] } = shape.userData, { array } = shape.index;
    for (const level of [FULL, FAR, SHADE]) {
      const from = !levels[level] ? 0 : level === FULL ? 0 : level === FAR ? levels[0] : levels[0] + levels[1], count = levels[level] || levels[0];
      for (let i = from; i < from + count; i++) parts[level].push(array[i] + first);
    }
    first += shape.attributes.position.count;
  }
  joined.setIndex(parts.flat());
  joined.userData.levels = parts.map((list) => list.length);
  return joined;
}

// The camera while the game plays itself: low and close, going from whoever is acting to whoever is next, and never quite still.
// It says where the camera rests. The blows and signatures still take it for a moment of their own: see scene/camerawork.js.
import { spot } from '../battle/hex.js';
import { sideOn } from '../scene/camerawork.js';

const RAD = Math.PI / 180;
/** Someone standing on a hex, as the two points that must be on the screen: [x, y, z]. */
export const standing = (cell, tall = 2.5) => { const { x, z } = spot(cell); return [[x, 0.1, z], [x, tall, z]]; };

/**
 * The closest camera that has all of `points` on the screen. `margin` is how much of the half screen they may fill,
 * and `see` the least that has to fit across the narrow side, in metres.
 */
export function fit(points, { turn = 0, tilt = 71, fov = 34, margin = 0.76, see = 7, low = -0.05 } = {}, aspect = 16 / 9) {
  const a = turn * RAD, narrow = aspect < 1, b = Math.min(tilt, narrow ? 54 : 90) * RAD, slope = Math.tan((fov * RAD) / 2);
  const back = [Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)], right = [Math.cos(a), 0, -Math.sin(a)];
  const up = [back[1] * right[2] - back[2] * right[1], back[2] * right[0] - back[0] * right[2], back[0] * right[1] - back[1] * right[0]];
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], span = (list) => [Math.min(...list), Math.max(...list)];
  let at = [0, 1, 2].map((i) => { const [low1, high] = span(points.map((p) => p[i])); return (low1 + high) / 2; });
  const least = see / (2 * slope * Math.min(1, aspect));
  let distance = least;
  for (let i = 0; i < 4; i++) {
    const seen = points.map((p) => { const v = p.map((n, k) => n - at[k]); return { x: dot(v, right), y: dot(v, up), near: dot(v, back) }; });
    distance = Math.max(least, ...seen.flatMap(({ x, y, near }) => [Math.abs(x) / (slope * aspect * margin) + near, Math.abs(y) / (slope * margin) + near]));
    // Slide until what is seen sits in the middle of the picture.
    const [x0, x1] = span(seen.map(({ x, near }) => x / (distance - near))), [y0, y1] = span(seen.map(({ y, near }) => y / (distance - near)));
    at = at.map((n, k) => n + right[k] * ((x0 + x1) / 2) * distance + up[k] * ((y0 + y1) / 2) * distance);
  }
  return { x: at[0], y: at[1], z: at[2], turn, tilt: b / RAD, fov, distance, ox: 0, low };
}

/** What stands on the board and could hide somebody: how much of them each kind covers. */
const COVERS = { wall: 1, cart: 1, bale: 0.5, trough: 0.2 };

/** `field()` is the board as it stands: { terrain, people }, where people are the cells somebody is on. */
export function createEye({ stage, clock, field }) {
  /** The side to look from, as near `want` degrees as can be with nothing in front of the hexes that matter. */
  function clear(cells, want) {
    const { terrain, people } = field(), things = [...terrain.flatMap((kind, cell) => (COVERS[kind] ? [[cell, COVERS[kind]]] : [])), ...people.filter((c) => !cells.includes(c)).map((c) => [c, 0.6])].map(([cell, much]) => ({ ...spot(cell), much }));
    let best = want, least = Infinity;
    for (let turn = -30; turn <= 30; turn += 5) {
      const dx = Math.sin(turn * RAD), dz = Math.cos(turn * RAD);
      const hidden = cells.map(spot).reduce((sum, s) => sum + things.reduce((n, t) => { const x = t.x - s.x, z = t.z - s.z, near = x * dx + z * dz, off = Math.abs(x * dz - z * dx); return n + (near > 0.4 && near < 3.6 && off < 1.05 ? t.much * (1 - near / 5) : 0); }, 0), 0);
      const cost = hidden + Math.abs(turn - want) * 0.012;
      if (cost < least) { least = cost; best = turn; }
    }
    return best;
  }
  let way = 1, mine = 0, last = null;
  /** Goes to a view in `ms`, then drifts for as long as nobody asks for another. */
  function go(points, how = {}, ms = 900, { drift = 5, push = 0.07, lasts = 15000 } = {}) {
    const now = ++mine, view = (more, near) => (aspect, height) => { const v = fit(points, { ...how, turn: (how.turn ?? 0) + more }, aspect); return { ...v, distance: v.distance * near, oy: height * v.low }; };
    way = -way;
    last = { points, how, at: clock.now };
    stage.look(view(0, 1), ms);
    stage.pinch(0.9999); // So that the board camera's habit of sliding after people is left out of it.
    if (stage.calm) return;
    clock.wait(ms).then(() => { if (now === mine) { stage.look(view(way * drift, 1 - push), lasts, true); stage.pinch(0.9999); } });
  }
  return {
    go,
    /** Lets go, before a scene that has a camera of its own. */
    rest() { mine++; last = null; },
    /** Two sides of something, seen from beside it. */
    between(a, b, more = [], how = {}, ms) {
      const p = spot(a), q = spot(b), turn = clear([...new Set([a, b])], a === b ? way * 12 : sideOn(p, q, 26));
      go([...standing(a), ...standing(b), ...more.flatMap((c) => standing(c))], { turn, ...how }, ms);
    },
    /** Whether somebody on this hex would be well inside the picture as it is. */
    holds(cells, room = 0.8) {
      const w = innerWidth, h = innerHeight;
      return Boolean(last) && cells.every((c) => { const { x, y } = stage.at(c); return Math.abs(x / w - 0.5) * 2 < room && Math.abs(y / h - 0.5) * 2 < room; });
    },
    get age() { return last ? clock.now - last.at : Infinity; },
  };
}

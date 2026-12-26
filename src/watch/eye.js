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

/** How tall and how wide things on the board are, for the ones that could hide somebody. */
const SIZES = { wall: [2.3, 0.9], cart: [1.9, 0.9], bale: [1.2, 0.75], trough: [0.8, 0.8], stone: [1.4, 0.8], leg: [2.6, 0.6], mill: [4.4, 1.3], main: [1.6, 0.8], person: [2.3, 0.5], machine: [6, 2] };
/** Things a place builds in the middle of its board, that the rules know nothing about. */
const BUILT = { 'the-cap': [31, 5, 1.2] };

/** `field()` is the battle as it stands. */
export function createEye({ stage, clock, field }) {
  /** The side and the height to look from, as near what is wanted as can be with nothing in front of the hexes that matter. */
  function clear(cells, want, tilt) {
    const { mission, terrain, props = [], units, machine } = field(), things = [];
    const add = (cell, [tall, wide]) => things.push({ ...spot(cell), tall, wide });
    terrain.forEach((kind, cell) => { if (SIZES[kind]) add(cell, SIZES[kind]); });
    for (const p of props) if (p.hp > 0) add(p.cell, SIZES[p.kind] ?? SIZES.stone);
    for (const u of units) if (!u.out && !u.aboard && !cells.includes(u.cell)) add(u.cell, SIZES.person);
    if (machine && !cells.includes(machine.cell)) add(machine.cell, SIZES.machine);
    if (BUILT[mission]) add(BUILT[mission][0], BUILT[mission].slice(1));
    let best = { turn: want, tilt }, least = Infinity;
    for (const down of [0, 8, 16, 24, 34, 42]) for (let turn = -35; turn <= 35; turn += 5) {
      const dx = Math.sin(turn * RAD), dz = Math.cos(turn * RAD), rise = Math.tan((90 - tilt + down) * RAD);
      let hidden = 0;
      for (const s of cells.map(spot)) for (const t of things) {
        const x = t.x - s.x, z = t.z - s.z, near = x * dx + z * dz - t.wide * 0.5, off = Math.abs(x * dz - z * dx);
        if (near > 0.1 && off < t.wide + 0.35) hidden += Math.min(1, Math.max(0, (t.tall - 0.5 - near * rise) / 1.7));
      }
      const cost = hidden + Math.abs(turn - want) * 0.008 + down * 0.012;
      if (cost < least - 1e-6) { least = cost; best = { turn, tilt: tilt - down }; }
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
    /** Holds still, so that whatever is happening can move the camera itself. */
    yield() { mine++; last = null; stage.look((aspect, height) => ({ ...fit([[-4, 0, 6], [4, 4, 8]], {}, aspect), oy: height * -0.05 }), 0); },
    /** Two sides of something, seen from beside it. */
    between(a, b, more = [], how = {}, ms) {
      const p = spot(a), q = spot(b), { turn, tilt } = clear([...new Set([a, b])], how.turn ?? (a === b ? way * 12 : sideOn(p, q, 26)), how.tilt ?? 71);
      go([...standing(a), ...standing(b), ...more.flatMap((c) => standing(c))], { ...how, turn, tilt }, ms);
    },
    /** Everyone on these hexes. */
    all(cells, how = {}, ms = 900, drift = {}) { go(cells.flatMap((c) => standing(c, how.tall ?? 2.5)), { ...how, ...clear(cells, how.turn ?? 0, how.tilt ?? 71) }, ms, drift); },
    /** Whether somebody on this hex would be well inside the picture as it is. */
    holds(cells, room = 0.8) {
      const w = innerWidth, h = innerHeight;
      return Boolean(last) && cells.every((c) => { const { x, y } = stage.at(c); return Math.abs(x / w - 0.5) * 2 < room && Math.abs(y / h - 0.5) * 2 < room; });
    },
    get age() { return last ? clock.now - last.at : Infinity; },
  };
}

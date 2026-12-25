// How each kind of blow looks, sounds and moves the camera. Nothing here changes what a blow does: the rules have already decided that.
//
//   const blow = weigh({ kind: 'boxer', amount: 6, heavy: false, ends: true, last: false });
//   blows.follow(blow, from, to);          the camera goes to watch, as the arm goes back
//   blows.land(blow, from, to);            the moment it lands: flash, splinters, dust, a jolt and a beat of stillness
//
// To give one hero's move a look of its own, start from STYLES.slam or another and change what differs:
//   blows.land({ ...weigh({ ... }), color: '#9fffcf', debris: 30 }, from, to)
import { Vector3 } from '../../vendor/three.js';
import { sideOn } from './camerawork.js';

/**
 * `move` is what the attacker's body does: see BODY in actors.js. `sound` is heard as it lands, and `early` is how long before that it must start.
 * `arc` is the streak the weapon leaves. `color` lights the flash, `debris` is how many bits fly, and `ground` marks where it hits the floor.
 */
export const STYLES = {
  slam: { move: 'slam', sound: 'heavy', early: 130, arc: 'down', color: '#ffb04a', debris: 16, ground: true, weight: 1.5 },
  swing: { move: 'swing', sound: 'hit', arc: 'across', color: '#ffe2ad', debris: 5, weight: 0.8 },
  thrust: { move: 'thrust', sound: 'hit', color: '#ffe2ad', debris: 4, weight: 0.8 },
  butt: { move: 'butt', sound: 'hit', color: '#ffe2ad', debris: 9, weight: 1.05 },
  jab: { move: 'jab', sound: 'hit', arc: 'across', color: '#ffd27a', debris: 4, weight: 0.7 },
  ram: { move: 'ram', sound: 'heavy', early: 130, color: '#ffcf9a', debris: 14, ground: true, weight: 1.4 },
  gun: { move: 'gun', sound: 'shot', shot: 'bolt', color: '#ffd9b0', debris: 5, weight: 0.8 },
  lob: { move: 'gun', sound: 'shot', shot: 'lob', color: '#fff3d0', debris: 8, weight: 1 },
  throw: { move: 'swing', sound: 'hit', shot: 'bolt', color: '#ffd9b0', debris: 4, weight: 0.7 },
};
const NEAR = { boxer: 'slam', nettle: 'butt', ram: 'butt', ox: 'butt', gateman: 'thrust', pockets: 'jab', latchkeeper: 'jab', tractor: 'ram' };
const FAR = { quill: 'gun', fowler: 'gun', marrow: 'lob', treadmarrow: 'lob' };
const COLORS = { quill: '#ffb04a', tallow: '#ffd27a', fowler: '#e8ecff', crier: '#dfe6ff', trustee: '#dfe6ff', latchkeeper: '#dfe6ff', ox: '#dfe6ff', ram: '#dfe6ff' };

export const styleOf = (kind, far) => STYLES[FAR[kind] ?? (far ? 'throw' : NEAR[kind] ?? 'swing')];

/**
 * Works out how big a moment a blow is. `ends` when it drives somebody off or brings them down, `last` when it settles the battle,
 * and `ours` when a hero strikes it: the camera stays back for the other side's everyday blows, or their turn would be all swooping about.
 */
export function weigh({ kind, far = false, amount = 3, heavy = false, ends = false, last = false, ours = false }) {
  const style = styleOf(kind, far);
  const weight = Math.min(2.2, style.weight * (heavy ? 1.5 : 1) * (0.8 + 0.05 * amount) + (ends ? 0.35 : 0) + (last ? 0.3 : 0));
  const size = last ? 'last' : ends ? 'ends' : weight > 1.3 ? 'big' : ours ? 'ours' : 'plain';
  return { ...style, color: COLORS[kind] ?? style.color, weight, size, big: !['plain', 'ours'].includes(size),
    freeze: Math.round(30 + 48 * weight + (last ? 50 : 0)), debris: Math.round(style.debris * (0.6 + weight * 0.6)) };
}

/** How the camera watches each size of moment. `see` is in metres. */
const SHOTS = {
  ours: { see: 9.6, tilt: 41, most: 14, into: 330, hold: 300, out: 420 },
  big: { see: 8.6, tilt: 45, most: 26, into: 330, hold: 330, out: 460 },
  ends: { see: 7, tilt: 48, most: 38, into: 340, hold: 900, out: 520 },
  last: { see: 5.8, tilt: 55, most: 42, into: 380, hold: 2100, out: 700 },
};

export function createBlows({ effects, cam, hear }) {
  const middle = new Vector3();
  return {
    /** Moves in on a big blow. `subject` returns whom to keep in the picture afterwards, for the last blow of a battle. */
    follow(blow, from, to, subject = null) {
      const spec = SHOTS[blow.size];
      if (!spec) return;
      const apart = from.distanceTo(to), turn = sideOn(from, to, spec.most);
      middle.copy(from).lerp(to, 0.6);
      const at = { x: middle.x, z: middle.z };
      cam.shot(() => {
        const who = blow.landed && subject?.();
        if (who) { at.x += (who.x - at.x) * 0.06; at.z += (who.z - at.z) * 0.06; }
        return { x: at.x, y: 1, z: at.z, see: Math.max(spec.see, apart * 1.25 + 3), turn, tilt: spec.tilt };
      }, spec);
    },

    /** The moment of contact. `from` and `to` are chest-high points. */
    land(blow, from, to) {
      const { weight, color } = blow, along = { x: to.x - from.x, z: to.z - from.z };
      const long = Math.hypot(along.x, along.z) || 1, x = to.x - (along.x / long) * 0.35, z = to.z - (along.z / long) * 0.35;
      blow.landed = true;
      effects.flash(x, to.y, z, 0.7 + weight * 0.45, color);
      effects.sparks(x, to.y, z, Math.round(8 + weight * 12));
      effects.chips(x, to.y * 0.8, z, blow.debris, along);
      if (blow.ground) { effects.crack(to.x, 0.21, to.z, 0.9 + weight * 0.5, color); effects.smoke(to.x, 0.3, to.z, Math.round(5 + weight * 4), 1.6); }
      else effects.smoke(to.x, 0.3, to.z, Math.round(2 + weight * 2), 0.8);
      cam.knock(weight, along);
      cam.freeze(blow.freeze);
      if (!blow.big) cam.pulse(0.02 + weight * 0.02);
      if (blow.size === 'ends') cam.slow(0.45, 300);
      if (blow.size === 'last') { cam.slow(0.25, 900); hear('crash'); }
    },
  };
}

// The camera's part in a fight: shots that move in on something, knocks, and time that stops or slows for a blow.
// It only bends the picture for a moment. Where the camera belongs is still decided in stage.js.
//
//   cam.shot({ x, y, z, see: 7, turn, tilt }, { into: 300, hold: 500, out: 450 })   goes there, stays, and comes back
//   cam.shot(() => ({ ... }), { hold: Infinity })                                    follows something until cam.release()
//   cam.knock(1, { x, z })      a jolt along a direction; 1 is a solid hit
//   cam.pulse(0.05)             a quick push in and out
//   cam.freeze(80)              everything holds still for 80 ms, which is what makes a hit feel heavy
//   cam.slow(0.3, 700)          slow motion that runs back up to speed
//
// People who ask their device for less movement get none of it.
const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, k) => a + (b - a) * k;
const KEYS = ['x', 'y', 'z', 'turn', 'tilt', 'distance', 'fov'];
const blend = (from, to, k) => ({ ...to, ...Object.fromEntries(KEYS.map((key) => [key, mix(from[key], to[key], k)])) });
const RAD = Math.PI / 180;

/** The angle, in degrees, that shows a line from `a` to `b` most side on, without going round behind the scenery. */
export function sideOn(a, b, most = 30) {
  const along = Math.atan2(b.x - a.x, b.z - a.z) / RAD;
  const near = [along - 90, along + 90].map((d) => ((d + 540) % 360) - 180).sort((p, q) => Math.abs(p) - Math.abs(q))[0];
  return Math.max(-most, Math.min(most, near));
}

export function createCamerawork({ calm }) {
  let shot = null, last = null;                 // The shot being shown, and the picture it left on the screen.
  let knock = 0, way = { x: 0, z: 1 }, beat = 0, push = 0;
  let still = 0, drag = null;                   // Time: how long it stands still, and { rate, ms, left } while it is slow.

  /** Fills in a shot. `see` is how many metres fit across the narrow side of the screen. */
  const full = (view, base, aspect) => {
    const spec = { ...base, turn: 0, tilt: 56, fov: 28, y: 1.1, ...(typeof view === 'function' ? view() : view) };
    if (spec.see) spec.distance = spec.see / (2 * Math.tan((spec.fov * RAD) / 2) * Math.min(1, aspect));
    return { ...spec, ox: base.ox, oy: base.oy };
  };

  return {
    get busy() { return Boolean(shot) || knock > 0.01 || push > 0.001 || still > 0 || Boolean(drag); },
    clear() { shot = last = drag = null; knock = push = still = 0; },

    shot(view, { into = 320, hold = 450, out = 480 } = {}) {
      if (calm.matches) return;
      shot = { view, into, hold, out, age: 0, from: shot ? last : null, leaving: false };
    },
    /** Ends a shot early, or one that was to hold until told. */
    release(out = 480) { if (shot && !shot.leaving) shot = { ...shot, out, age: 0, from: last, leaving: true }; },
    knock(size = 1, along = null) {
      if (calm.matches) return;
      const long = along ? Math.hypot(along.x, along.z) || 1 : 1;
      if (size >= knock) { way = along ? { x: along.x / long, z: along.z / long } : { x: 0.5, z: 0.86 }; beat = 0; }
      knock = Math.max(knock, size);
    },
    pulse(size) { if (!calm.matches) push = Math.max(push, size); },
    freeze(ms) { if (!calm.matches) still = Math.max(still, ms); },
    slow(rate, ms) { if (!calm.matches) drag = { rate, ms, left: ms }; },

    /** How much time passes in the scene while `dt` passes in the world. */
    pace(dt) {
      const held = Math.min(still, dt);
      still -= held;
      const rest = dt - held;
      if (!drag || !rest) return rest;
      const rate = mix(1, drag.rate, Math.min(1, drag.left / (drag.ms * 0.4)));
      drag.left -= rest;
      if (drag.left <= 0) drag = null;
      return rest * rate;
    },

    /** Bends the usual picture, `base`, for this frame. */
    apply(base, dt, aspect) {
      let spec = base;
      if (shot) {
        shot.age += dt;
        if (!shot.leaving && shot.age > shot.into + shot.hold) shot = { ...shot, age: 0, from: last, leaving: true };
        if (shot.leaving) {
          const k = ease(Math.min(1, shot.age / shot.out));
          spec = shot.from ? blend(shot.from, base, k) : base;
          if (k === 1) shot = null;
        } else spec = blend(shot.from ?? base, full(shot.view, base, aspect), ease(Math.min(1, shot.age / shot.into)));
      }
      last = shot ? { ...spec } : null;
      if (push > 0.001) { spec = { ...spec, distance: spec.distance * (1 - push) }; push *= Math.exp(-dt / 110); } else push = 0;
      if (knock > 0.01) {
        // First away along the blow, then a couple of swings either side. Measured against the picture, so it looks the same near and far.
        beat += dt;
        const far = knock * 0.013 * spec.distance * Math.tan((spec.fov * RAD) / 2) * 2, swing = Math.cos(beat / 21);
        spec = { ...spec, x: spec.x - way.x * far * swing, z: spec.z - way.z * far * swing, y: spec.y + far * 0.5 * Math.sin(beat / 15) };
        knock *= Math.exp(-dt / 85);
      } else knock = 0;
      return spec;
    },
  };
}

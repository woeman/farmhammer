// What the farmers do with themselves while they shout. A gesture only adds to how somebody stands, and stops at once when something happens to them.
const { sin, abs, PI } = Math;
const ease = (t) => t * t * (3 - 2 * t);

/**
 * Each is given the seconds since it began, and answers with any of these. Left out means as they were.
 *   arm    the arm: -1.3 points ahead, -2.6 is straight up
 *   bend   forwards at the waist, or back if it is less than 0.   side: over to one side
 *   nod, look   the head, down and round
 *   twist  the shoulders.   roll: all of them, side to side.   up: off the ground.   feet: how far through a step.   round: turned away
 */
export const GESTURES = {
  shake: (s) => ({ arm: -2.2 + sin(s * 15) * 0.34, bend: 0.14, nod: 0.08 + abs(sin(s * 7.5)) * 0.1, twist: sin(s * 7.5) * 0.1 }),
  point: (s) => ({ arm: -1.4 + sin(s * 9) * 0.13, bend: 0.16 + sin(s * 9) * 0.05, twist: -0.22, look: 0.12 }),
  beckon: (s) => ({ arm: -1.55 + sin(s * 8) * 0.5, bend: -0.1, nod: -0.14 + sin(s * 8) * 0.1, roll: sin(s * 4) * 0.05 }),
  shoo: (s) => ({ arm: -0.85 - abs(sin(s * 6)) * 0.75, bend: 0.12, nod: -0.05, twist: sin(s * 6) * 0.12 }),
  moon: (s) => ({ round: PI, arm: -0.4, bend: 1, roll: s > 0.35 ? sin(s * 14) * 0.14 : 0, look: 0.5, nod: -0.3 }),
  laugh: (s) => ({ arm: -0.55, bend: -0.2 + sin(s * 12) * 0.05, nod: -0.28 + sin(s * 12) * 0.08, up: abs(sin(s * 12)) * 0.06, side: sin(s * 3) * 0.08 }),
  stamp: (s) => ({ arm: -0.5 + sin(s * 11) * 0.3, bend: 0.12, up: abs(sin(s * 11)) * 0.1, feet: s * 11, nod: 0.15 }),
  bow: (s) => { const down = s < 1.5 ? sin((PI * s) / 1.5) : 0; return { arm: -0.3 - down * 0.9, bend: down * 0.85, nod: down * 0.35, twist: down * 0.35 }; },
  thump: (s) => ({ arm: -1 + sin(s * 13) * 0.4, bend: -0.16, nod: -0.16, twist: sin(s * 13) * 0.06, up: abs(sin(s * 6.5)) * 0.04 }),
  flap: (s) => ({ arm: -0.75 + sin(s * 18) * 0.65, bend: 0.3, nod: sin(s * 9) * 0.28, up: abs(sin(s * 9)) * 0.1, feet: s * 9, look: sin(s * 4.5) * 0.4 }),
  brandish: (s) => ({ arm: -2.65 + sin(s * 10) * 0.28, bend: -0.1, twist: sin(s * 5) * 0.2, up: abs(sin(s * 7)) * 0.13, nod: -0.12 }),
  hop: (s) => ({ arm: -0.7, bend: 0.3, nod: 0.25, up: abs(sin(s * 8)) * 0.17, feet: 1.2, side: 0.1, look: sin(s * 5) * 0.2 }),
  shrug: (s) => ({ arm: -0.6 - sin(s * 2.6) * 0.18, bend: -0.05, side: sin(s * 2.6) * 0.1, look: sin(s * 3.4) * 0.38, nod: 0.06 }),
};

/** People are small on a phone, so what the whole body does is made bigger, and bigger still for those whose hands are full. */
const LARGE = 1.8, HANDS_FULL = { gateman: 1.5, fowler: 1.5 };
/** Whoever holds a fork upright tips it at you, where the others would lift an arm. */
const FORK = { hand: -0.38 };

export function createGestures({ actors, tween, calm }) {
  const now = new Map(); // Who is in the middle of one: { from }, the way they faced before it.

  function wear(actor, from, { arm = 0, bend = 0, side = 0, nod = 0, look = 0, twist = 0, roll = 0, up = 0, feet = 0, round = 0 }, k) {
    const more = LARGE * (HANDS_FULL[actor.kind] ?? 1);
    actor.bones.arm.rotation.x = arm * k * (FORK[actor.kind] ?? 1);
    actor.bones.body.rotation.y = twist * k * more;
    Object.assign(actor.bow, { x: bend * k * (abs(bend) < 0.4 ? more * 0.8 : 1), z: side * k * more, nod: nod * k, look: look * k * 1.4 });
    actor.lean.rotation.z = roll * k * more;
    actor.lean.position.y = up * k * more;
    actor.step(feet, k);
    if (round) actor.wanted = from + (k > 0.5 ? round : 0);
  }
  /** Stands somebody as they were, at once. */
  function stop(id) {
    const mine = now.get(id);
    if (!mine) return;
    now.delete(id);
    if (!mine.begun) return;
    wear(actors.get(id), mine.from, {}, 0);
    actors.get(id).wanted = mine.from;
  }
  return {
    /** Does one for `ms`, after `delay`: somebody who has just been hit has to find their feet first. */
    async make(id, how, ms = 1800, delay = 0) {
      const actor = actors.get(id), pose = GESTURES[how];
      if (!pose || !actor?.bones || actor.wheels || calm.matches) return;
      stop(id);
      const mine = { from: actor.wanted };
      now.set(id, mine);
      if (delay) await tween(delay, () => {});
      if (now.get(id) !== mine) return;
      mine.begun = true;
      tween(ms, (t) => {
        if (now.get(id) !== mine) return;
        const at = (t * ms) / 1000, left = (ms / 1000) * (1 - t);
        wear(actor, mine.from, pose(at), ease(Math.min(1, at / 0.22, left / 0.28)));
        if (t >= 1) stop(id);
      });
    },
    stop,
    /** Forgets them all, once everyone has been stood up afresh. */
    clear() { now.clear(); },
  };
}

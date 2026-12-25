// Filmed scenes: the few moments when the camera, the sky and the figures all move together. An acted scene hands over to one with a beat
// { film: name, ...options }, and carries on when it is over. See ui/play.js.
//
// A film is a list of shots, made by a function of the world and its options. Every part of a shot is optional:
//
//   ms      how long it lasts
//   view    where the camera is: { at: [x, y, z], see, tall, turn, tilt, fov, from }. At least `see` metres fit across the screen and `tall` metres down it
//           (as many as `see`, unless told), and `from` is whatever is different when the shot begins, and `eased` starts and stops the move gently. Without a view, the camera stays.
//   still   true when nobody near moves much: shadows stay as they were, which halves the drawing
//   say     words at the foot of the screen. `card` is [name, line] for the big ones
//   start   called as the shot begins
//   step    called with 0 to 1 all the way through
//   cues    [[milliseconds, what to do], ...]. None are called once the player has tapped to go on
//   end     puts everything where the shot leaves it. It is always called, even for a shot nobody saw, so that a film can be tapped through or skipped
import { dusk } from './dusk.js';
import { fall } from './fall.js';
import { graft } from './graft.js';

export const FILMS = { dusk, fall, graft };

/** The camera for a view, on a screen of any shape. */
export const lens = ({ at, see = 8, tall = see, turn = 0, tilt = 84, fov = 36, low = 0 }) => (aspect, height) => ({
  x: at[0], y: at[1], z: at[2], turn, tilt, fov, ox: 0, oy: height * low, distance: Math.max(see / aspect, tall) / (2 * Math.tan((fov * Math.PI) / 360)),
});

/** `world` is what stage.js lends: see `film` there. */
export function createFilms(world) {
  const left = []; // What films leave standing for the scene that follows.
  Object.assign(world, { kept: {}, keep(thing) { world.scene.add(thing.root); left.push(thing); } });

  /** Shows a film. `screen` is what the page can do: say(text), card(name, line), shade(colour, how much, ms) and music(level). Tapped() resolves when the player wants the next shot. */
  async function show(name, options, screen, { tapped, skipped }) {
    const film = FILMS[name](Object.assign(Object.create(world), { screen, calm: world.calm() }), options);
    for (const shot of film.shots) {
      if (!skipped()) await run(shot, screen, tapped);
      shot.end?.();
    }
    screen.say(''); screen.card(null); screen.shade('#000', 0, skipped() ? 0 : 300);
    film.done?.();
  }

  async function run({ ms, view, still = false, say, card, start, step, cues = [] }, screen, tapped) {
    let live = true;
    const left = [...cues].sort((a, b) => a[0] - b[0]);
    if (say !== undefined) screen.say(say);
    if (card !== undefined) screen.card(card);
    if (view) {
      const { from, eased, ...to } = view;
      if (from && !world.calm()) { world.look(lens({ ...to, ...from }), 0); world.look(lens(to), ms, !eased); } else world.look(lens(to), 0);
    }
    start?.();
    world.still(still);
    const over = world.tween(ms, (t) => {
      if (!live) return;
      while (left.length && left[0][0] <= t * ms) left.shift()[1]();
      step?.(t);
    });
    await Promise.race([over, tapped()]);
    live = false;
    world.still(false);
  }

  return {
    show,
    /** Takes down everything that films left. The next thing on the stage calls it. */
    clear() { for (const thing of left.splice(0)) { thing.root.removeFromParent(); thing.dispose(); } world.kept.gift?.drop(); world.kept = {}; },
  };
}

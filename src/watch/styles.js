// What the game shows when it plays itself: a few whole programmes, each a list of chapters. watch.js plays them.
//
// A chapter is one of these. Every one of them stands by itself, so the channel can deal them in any order.
//   { kind: 'title' }                      the cathedral. `ms` is how long
//   { kind: 'scene', mission, scene }      a film, or an acted scene, in the scenery of `scene.place` or of the mission. See scene/films and ui/play.js
//   { kind: 'battle', mission, ... }       a battle, joined in the round `from`, by a player like `player` in player.js. The same `seed` always plays the same battle
// `name` is what is said over the first picture: [name, when]. `title` is for the channel only.
import { ROSTER } from '../battle/roster.js';
import { GRAFTS } from '../battle/grafts.js';
import { TEMPERS } from '../battle/tempers.js';
import { dealHour, twistsAt } from '../battle/night.js';
import { MISSIONS } from '../battle/missions.js';
import { TWISTS } from '../battle/twists.js';
import { missionOf } from '../campaign/missions.js';
import { FALLING_IRON_INTRO, SIMPLE_FARM } from '../missions/intros-1.js';

/** Everybody's first temper, or everybody's second. */
const tempers = (n) => Object.fromEntries(Object.entries(TEMPERS).map(([hero, two]) => [hero, Object.keys(two)[n]]));

const steady = { care: 0.6, slip: 2, flair: 7, ring: 3 };
const battle = (mission, more) => { const { name, when } = missionOf(mission); return { kind: 'battle', mission, name: [name, when], tempers: tempers(0), player: steady, ...more }; };

/** Somebody puts the iron on, with nobody saying anything about it. `where` is whose scenery it is. */
const change = (hero, form, where, friends = []) => ({
  kind: 'scene', mission: where, title: `${ROSTER[hero].name} changes`,
  scene: {
    bare: true, holds: null, last: null, forms: { [hero]: form - 1 },
    cast: [[hero, 3, 7], ...friends.map((f, i) => [f, i ? 4 : 2, 7])],
    stand: { [hero]: [0.4, 4, 0.25], ...Object.fromEntries(friends.map((f, i) => [f, i ? [3.1, 3.6, -0.6] : [-2.3, 3.2, 0.6]])) },
    beats: [
      { shot: { on: [hero, ...friends], turn: -14, tilt: 86, wide: 2.2, ms: 2600, from: { wide: 6, turn: 16, tilt: 82 } }, wait: 2300 },
      { film: 'graft', id: hero, form, aside: Object.fromEntries(friends.map((f, i) => [f, i ? [3.8, 2.4, -0.8] : [-3, 2.4, 0.8]])), back: true },
    ],
  },
});

/** The night the sky came open: a graveside, then the two films, and none of the talk. */
const sky = { ...FALLING_IRON_INTRO, last: null, beats: [{ ...FALLING_IRON_INTRO.beats[0], title: undefined }, ...FALLING_IRON_INTRO.beats.filter((b) => b.film)] };

const TITLE = { kind: 'title', title: 'Farmhammer' }, GOODNIGHT = { ...TITLE, ms: 11000 };
/** A squad that has found everything there is to find. */
const all = Object.keys(GRAFTS);

/** Everything is a reason for a signature, and nobody minds being hit back. */
const loud = { care: 0.2, slip: 4, flair: 14, ring: 3, pace: 0.8 };
const loudly = (mission, more) => battle(mission, { player: loud, grafts: all, ...more });

/** An hour from the Night Rota: a map nobody drew, in weather nobody ordered. */
const night = (key, hour, more) => {
  const id = dealHour(key, hour), { name } = MISSIONS[id], [first] = twistsAt(key, hour).filter((t) => TWISTS[t].weather);
  return { kind: 'battle', mission: id, name: [name, TWISTS[first]?.name ?? ''], grafts: all, night: { boons: [], hurt: {} }, player: loud, ...more };
};

export const STYLES = {
  // The long one: the whole story, from a plain farm to the last door on it, played with care.
  war: { seconds: 1460, chapters: [
    TITLE,
    { kind: 'scene', mission: 'long-barn', title: 'Before the iron', scene: SIMPLE_FARM },
    { kind: 'scene', mission: 'falling-iron', title: 'The night the sky came open', scene: sky },
    battle('falling-iron', { from: 3, seed: 1 }),
    battle('tool-yard', { from: 2, seed: 1 }),
    battle('market-wagon', { from: 2, seed: 2, heroes: ['boxer', 'nettle', 'quill'] }),
    change('boxer', 2, 'gatehouse', ['quill', 'tallow']),
    battle('gatehouse', { from: 6, seed: 5, heroes: ['tallow', 'boxer', 'pockets'] }),
    battle('the-bell', { from: 2, seed: 1 }),
    battle('the-deed', { from: 2, seed: 5, heroes: ['tallow', 'quill', 'marrow', 'pockets'] }),
    change('boxer', 3, 'stakes-in-the-hill', ['quill', 'tallow']),
    battle('the-cap', { from: 3, seed: 1, tempers: tempers(1), heroes: ['boxer', 'quill', 'tallow', 'nettle'] }),
    battle('ring-it-yourself', { from: 3, seed: 2, heroes: ['quill', 'tallow', 'nettle', 'clarion'] }),
    battle('the-treadwheel', { from: 1, seed: 2 }),
    change('boxer', 5, 'the-amber-wood', ['quill', 'tallow']),
    battle('the-amber-wood', { from: 5, seed: 2, heroes: ['quill', 'nettle', 'pockets', 'marrow'] }),
    battle('the-last-furrow', { from: 3, seed: 1, heroes: ['boxer', 'tallow', 'nettle', 'marrow'] }),
    battle('the-farmhouse', { from: 1, seed: 1, heroes: ['tallow', 'boxer', 'nettle', 'marrow'] }),
    GOODNIGHT,
  ] },

  // Showing off: every graft, every signature, no thought for tomorrow.
  loud: { seconds: 477, chapters: [
    TITLE,
    loudly('chalk-quarry', { from: 5, seed: 1, heroes: ['boxer', 'quill', 'nettle', 'marrow'] }),
    loudly('timber-road', { from: 4, seed: 1 }),
    loudly('stakes-in-the-hill', { from: 2, seed: 3, heroes: ['quill', 'tallow', 'nettle', 'marrow'] }),
    loudly('the-lamp-round', { from: 2, seed: 1, player: steady, grafts: undefined, tempers: tempers(1), heroes: ['tallow', 'nettle', 'pockets', 'marrow'] }),
    GOODNIGHT,
  ] },

  // What the iron does to people. No battle at all, only the films and who they turn into.
  iron: { seconds: 264, chapters: [
    TITLE,
    { kind: 'scene', mission: 'falling-iron', title: 'The night the sky came open', scene: sky },
    change('tallow', 4, 'the-lamp-round', ['nettle', 'quill']),
    change('nettle', 4, 'the-deed', ['tallow', 'quill']),
    change('quill', 4, 'the-amber-wood', ['tallow', 'pockets']),
    change('clarion', 4, 'ring-it-yourself', ['pockets', 'nettle']),
    change('marrow', 4, 'threshing-floor', ['nettle', 'pockets']),
    change('boxer', 5, 'the-open-gate', ['tallow', 'quill']),
    GOODNIGHT,
  ] },

  // The Thunderplough, three times over.
  plough: { seconds: 513, chapters: [
    TITLE,
    change('boxer', 4, 'black-smoke', ['nettle', 'tallow']),
    battle('black-smoke', { from: 3, seed: 1, tempers: tempers(1), heroes: ['boxer', 'tallow', 'nettle', 'pockets'] }),
    battle('the-low-road', { from: 2, seed: 1, heroes: ['tallow', 'nettle', 'pockets', 'marrow'] }),
    battle('the-last-furrow', { from: 3, seed: 2, heroes: ['boxer', 'nettle', 'quill', 'clarion'] }),
    GOODNIGHT,
  ] },

  // The Night Rota: fields nobody drew, in fog, rain, sparks and snow.
  rota: { seconds: 432, chapters: [
    TITLE,
    night('x2', 5, { from: 3, seed: 2, heroes: ['nettle', 'quill', 'clarion', 'marrow'], tempers: tempers(0) }),
    night('x16', 6, { from: 4, seed: 16, heroes: ['nettle', 'quill', 'pockets', 'marrow'], tempers: tempers(1) }),
    night('x10', 6, { from: 6, seed: 10, heroes: ['boxer', 'tallow', 'nettle', 'quill'], tempers: tempers(1) }),
    night('x8', 4, { from: 3, seed: 8, heroes: ['nettle', 'quill', 'clarion', 'marrow'], tempers: tempers(0) }),
    GOODNIGHT,
  ] },
};

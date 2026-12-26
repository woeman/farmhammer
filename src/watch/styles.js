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
import { dealHour } from '../battle/night.js';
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

const TITLE = { kind: 'title', title: 'Farmhammer' };
const EVERY = Object.keys(GRAFTS);

export const STYLES = {
  // The long one: the whole story, from a plain farm to the last door on it.
  war: { seconds: 1700, chapters: [
    TITLE,
    { kind: 'scene', mission: 'long-barn', title: 'Before the iron', scene: SIMPLE_FARM },
    { kind: 'scene', mission: 'falling-iron', title: 'The night the sky came open', scene: sky },
    battle('falling-iron', { from: 3, seed: 1 }),
    battle('tool-yard', { from: 2, seed: 1 }),
    battle('market-wagon', { from: 2, seed: 2, heroes: ['boxer', 'nettle', 'quill'] }),
    change('boxer', 2, 'gatehouse', ['quill', 'tallow']),
    battle('gatehouse', { from: 6, seed: 5, heroes: ['tallow', 'boxer', 'pockets'] }),
    battle('the-bell', { from: 3, seed: 1 }),
    battle('the-amber-wood', { from: 5, seed: 2, heroes: ['quill', 'nettle', 'pockets', 'marrow'] }),
    battle('the-farmhouse', { from: 1, seed: 1, heroes: ['tallow', 'boxer', 'nettle', 'marrow'] }),
    { ...TITLE, ms: 12000 },
  ] },
};
void EVERY; void dealHour;

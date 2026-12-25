// The grafts the squad finds. Each comes from the first win of one mission and changes one hero's sheet.
import { ROSTER } from './roster.js';
import { temper } from './tempers.js';

const { nettle, tallow, marrow, pockets, quill } = ROSTER;
/**
 * By mission: { name, hero, slot, text, fit, swap }. `fit` lies over the hero's entry in roster.js, and its
 * `signature` only needs the parts that change. `swap` changes a few words of the signature's text, for a hero
 * with two grafts on one signature: [what it says, what it says now].
 */
export const GRAFTS = {
  'falling-iron': { name: 'Lambing Lamp', hero: 'tallow', slot: 'heart', text: 'Warm Light recovers 5 Grit, up from 4.', fit: { warms: 5 }, swap: ['4 Grit', '5 Grit'] },
  'tool-yard': { name: 'Drover\'s Knee', hero: 'nettle', slot: 'limb', text: 'Nettle\'s Stride is 5, up from 4.', fit: { stride: 5 } },
  'market-wagon': { name: 'Hinge Wrist', hero: 'boxer', slot: 'limb', text: 'Boxer\'s hits ignore 1 Guard.', fit: { pries: 1 } },
  gatehouse: { name: 'Weathercock Eye', hero: 'quill', slot: 'sense', text: 'Quill\'s Reach is 5, up from 4.', fit: { reach: 5 } },
  'threshing-floor': { name: 'Cellar Ear', hero: 'pockets', slot: 'sense', text: 'Shots at Pockets from more than 1 hex away do 1 less.', fit: { hears: 1 } },
  'the-bell': { name: 'Bell Throat', hero: 'clarion', slot: 'heart', text: 'First Light reaches 4 hexes, up from 3.', fit: { carries: 4 }, swap: ['within 3 hexes', 'within 4 hexes'] },
  'the-deed': { name: 'Banked Furnace', hero: 'boxer', slot: 'heart', text: 'Lean on Me costs 1 Light, down from 2.', fit: { signature: { cost: 1 } } },
  'stakes-in-the-hill': { name: 'Shepherd\'s Glass', hero: 'tallow', slot: 'sense', text: 'Tallow\'s Reach is 3, up from 2.', fit: { reach: 3 } },
  'chalk-quarry': { name: 'Quarry Shoes', hero: 'marrow', slot: 'limb', text: 'Marrow\'s Stride is 3, up from 2.', fit: { stride: 3 } },
  'timber-road': { name: 'Carter\'s Bell', hero: 'nettle', slot: 'heart', text: 'Headlong pushes 3 hexes, up from 2.', fit: { shove: 3, signature: { ...nettle.signature, text: nettle.signature.text.replace('push 2 hexes', 'push 3 hexes') } } },
  'the-cap': { name: 'Gale Spurs', hero: 'clarion', slot: 'limb', text: 'Clarion\'s Stride is 5, up from 4.', fit: { stride: 5 } },
  'black-smoke': { name: 'Blinkers', hero: 'boxer', slot: 'sense', text: 'The first hit on Boxer each round does 2 less.', fit: { blinkers: true } },
  'company-camp': { name: 'Burglar\'s Wrist', hero: 'pockets', slot: 'limb', text: 'Pockets has 5 Power, up from 4.', fit: { power: 5 } },
  'ring-it-yourself': { name: 'Long Crook', hero: 'tallow', slot: 'limb', text: 'Warm Light reaches 3 hexes, up from 2.', fit: { warmth: 3, signature: { ...tallow.signature, text: tallow.signature.text.replace('within 2 hexes', 'within 3 hexes') } } },
  'the-lamp-round': { name: 'Lamplighter\'s Eye', hero: 'nettle', slot: 'sense', text: 'Once each round, an enemy who wakes or runs next to Nettle gives 1 more Light.', fit: { lamplighter: true } },
  'the-treadwheel': { name: 'Quiet Heart', hero: 'marrow', slot: 'heart', text: 'Curdle costs 2 Light, down from 3.', fit: { signature: { ...marrow.signature, cost: 2 } } },
  'the-count': { name: 'Honest Weight', hero: 'pockets', slot: 'heart', text: 'Cut the Braces costs 1 Light, down from 2.', fit: { signature: { ...pockets.signature, cost: 1 } } },
  'the-low-road': { name: 'Long Road Boots', hero: 'quill', slot: 'limb', text: 'Quill\'s Stride is 4, up from 3.', fit: { stride: 4 } },
  'the-amber-wood': { name: 'Passed Flame', hero: 'quill', slot: 'heart', text: 'Barricade also gives 2 Grit to allies next to it.', fit: { warms: 2, signature: { ...quill.signature, text: `${quill.signature.text} Allies next to it recover 2 Grit.` } } },
  'the-open-gate': { name: 'True Hour', hero: 'clarion', slot: 'sense', text: 'Cover does nothing against Clarion.', fit: { sharp: true } },
  'the-last-furrow': { name: 'Listening Post', hero: 'marrow', slot: 'sense', text: 'Marrow can hit someone right next to her.', fit: { near: 1, trait: ['Lob', 'Walls do not stop her shots, and she can hit someone right next to her.'] } },
};

/** What each hero wears: hero -> fit. `worn` is a mission's own changes, such as Boxer starting tired. `tempers` is hero -> the temper chosen for them. */
export function fitsFrom(won = [], worn = {}, tempers = {}) {
  const fits = structuredClone(worn);
  const found = won.map((id) => GRAFTS[id]).filter(Boolean);
  const lay = (hero, fit) => {
    const { signature } = { ...ROSTER[hero], ...fits[hero] };
    fits[hero] = { ...fits[hero], ...fit, ...(fit.signature && { signature: { ...signature, ...fit.signature } }) };
  };
  for (const { hero, fit } of found) lay(hero, fit);
  // Words last, so that it doesn't matter which graft was found first.
  for (const { hero, swap } of found) if (swap) lay(hero, { signature: { text: (fits[hero].signature ?? ROSTER[hero].signature).text.replace(...swap) } });
  return temper(fits, tempers, temperable(won));
}

/** The heroes who can have a temper, out of the missions won: everyone who wears a graft, in the order they got their first. */
export const temperable = (won = []) => [...new Set(won.map((id) => GRAFTS[id]?.hero).filter(Boolean))];

/** The grafts a hero wears, out of the missions won: [{ name, slot, text, ... }]. */
export const wornBy = (hero, won = []) => won.map((id) => GRAFTS[id]).filter((graft) => graft?.hero === hero);

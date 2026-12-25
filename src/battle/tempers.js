// Tempers: two ways a hero's signature can go. A hero can take one once they wear their first graft, and the player
// can change it between battles. Nobody has to choose: without one, the signature works as it always did.
import { ROSTER } from './roster.js';

/**
 * hero -> temper -> { name, text, play, fit, says }. `text` is the rule and `play` is what it is good for.
 * `fit` lies over the hero's sheet like a graft's, and rules.js reads it. `says` rewrites the signature's own words
 * where they would no longer be true. Otherwise `text` is added to the end of them.
 */
export const TEMPERS = {
  boxer: {
    barn: { name: 'Wide as a Barn', text: 'Lean on Me covers allies within 2 hexes.', play: 'Lets the squad spread out.', fit: { covers: 2 }, says: (text) => text.replace('allies next to him get', 'allies within 2 hexes get') },
    push: { name: 'Push Back', text: 'Anyone who hits a covered hero from the next hex loses 2 Nerve.', play: 'Makes the enemy pay for coming close.', fit: { pushesBack: 2 } },
  },
  tallow: {
    passed: { name: 'Pass It On', text: 'The next hurt ally within 2 hexes recovers 2 Grit as well.', play: 'Keeps a bruised squad on its feet.', fit: { passes: 2 } },
    glare: { name: 'Too Bright to Look At', text: 'Enemies next to whoever she warms lose 2 Nerve. Guard does not help.', play: 'Turns a surrounded friend into a weapon.', fit: { glares: 2 } },
  },
  nettle: {
    skittles: { name: 'Skittles', text: 'If she knocks one enemy into another, the other loses 3 Nerve.', play: 'Breaks up a crowd.', fit: { skittles: 3 } },
    back: { name: 'There and Back', text: 'After the hit she leaps back to where she began.', play: 'Hits hard and is gone before they can answer.', fit: { springs: true } },
  },
  quill: {
    rivets: { name: 'Loose Rivets', text: 'Every enemy next to it loses 2 Nerve as it goes up. Guard does not help.', play: 'A wall that bites.', fit: { rivets: 2 } },
    fence: { name: 'Long Fence', text: 'A second one goes up beside it, on the side nearer the enemy.', play: 'Shuts a whole road.', fit: { fences: 3 }, says: (text) => `${text.replace('Two can stand', 'Three can stand')} A second one goes up beside it, on the side nearer the enemy.` },
  },
  pockets: {
    trousers: { name: 'Trousers Down', text: 'Whoever he cuts hits for 2 less on their next turn, with one hand busy.', play: 'Takes the sting out of their worst.', fit: { trousers: true } },
    fingers: { name: 'Light Fingers', text: 'If the cut makes them leave, the squad gains 2 more Light.', play: 'Save it for the last blow, and it pays for itself.', fit: { fingers: 2 } },
  },
  clarion: {
    chorus: { name: 'Everybody Up', text: 'Allies in reach recover 2 Grit as well.', play: 'Best in the middle of everything.', fit: { chorus: 2 } },
    note: { name: 'One Long Note', text: 'First Light is aimed at one enemy up to 5 hexes away, who loses 4 Nerve.', play: 'Picks off whoever holds the others together.', fit: { note: 4, signature: { pick: 'foe' } }, says: (text) => `One enemy within ${text.includes('4 hexes') ? 6 : 5} hexes loses 4 Nerve. Guard does not help.` },
  },
  marrow: {
    solid: { name: 'Set Solid', text: 'Nobody caught in it can walk at all on their next turn.', play: 'Stops a charge where it stands.', fit: { solid: true }, says: (text) => text.replace(/Humans caught in it.*/, 'Nobody caught in it can walk on their next turn.') },
    splash: { name: 'Big Splash', text: 'Everyone around the middle is thrown 1 hex outwards. Whoever has no room loses 1 more Nerve.', play: 'Clears a space, and breaks up a huddle.', fit: { splashes: true } },
  },
};

/** The temper a hero has, or null: { id, name, text, ... }. `found` says whether they wear a graft yet. */
export const temperOf = (hero, tempers = {}) => (TEMPERS[hero]?.[tempers?.[hero]] ? { id: tempers[hero], ...TEMPERS[hero][tempers[hero]] } : null);

/** Lays each hero's temper over the fits they already have. Heroes in `ready` are the ones who can have one. */
export function temper(fits, tempers, ready) {
  for (const hero of ready) {
    const chosen = temperOf(hero, tempers);
    if (!chosen) continue;
    const { signature } = { ...ROSTER[hero], ...fits[hero] }, { text } = signature;
    fits[hero] = { ...fits[hero], ...chosen.fit, temper: chosen.id, signature: { ...signature, ...chosen.fit.signature, text: chosen.says?.(text) ?? `${text} ${chosen.text}` } };
  }
  return fits;
}

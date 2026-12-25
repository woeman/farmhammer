// Everyone who fights. Numbers follow docs/game-bible.md.
// `hp` is Grit for animals and Nerve for humans.
export const ROSTER = {
  boxer: {
    side: 'fold', name: 'Boxer', role: 'Carthorse, front line', hp: 14, power: 5, guard: 2, stride: 3, reach: 1,
    trait: ['Planted', 'Cannot be pushed.'],
    signature: { id: 'lean', name: 'Lean on Me', cost: 2, pick: 'self', text: 'Boxer and allies next to him get +2 Guard until your next turn.' },
  },
  tallow: {
    side: 'fold', name: 'Tallow', role: 'Ewe, keeper of the lantern', hp: 9, power: 3, guard: 1, stride: 3, reach: 2,
    trait: ['Keeper', '+1 Light each round while she carries the skull lantern.'],
    signature: { id: 'warm', name: 'Warm Light', cost: 2, pick: 'ally', text: 'Tallow or an ally within 2 hexes recovers 4 Grit.' },
  },
  nettle: {
    side: 'fold', name: 'Nettle', role: 'Goat, charger', hp: 9, power: 5, guard: 1, stride: 4, reach: 1,
    trait: ['Surefooted', 'Rough ground does not slow her.'],
    signature: { id: 'headlong', name: 'Headlong', cost: 2, pick: 'foe', text: 'Charge up to 4 hexes in a straight line, hit, and push 2 hexes. +2 damage if something blocks the push.' },
  },
  quill: {
    side: 'fold', name: 'Quill', role: 'Goose, rivet gunner', hp: 8, power: 4, guard: 0, stride: 3, reach: 4,
    trait: ['Steady', '+1 Power if she has not moved this round.'],
    signature: { id: 'barricade', name: 'Barricade', cost: 2, pick: 'cell', text: 'Build cover on an empty hex within 3. Two can stand at once.' },
  },
  pockets: {
    side: 'fold', name: 'Pockets', role: 'Rat, saboteur', hp: 7, power: 4, guard: 0, stride: 5, reach: 1,
    trait: ['Underfoot', 'He can move through enemies.'],
    signature: { id: 'braces', name: 'Cut the Braces', cost: 2, pick: 'foe', text: 'Hit someone next to him. They have no Guard until your next turn ends.' },
  },
  clarion: {
    side: 'fold', name: 'Clarion', role: 'Rooster, voice of the morning', hp: 8, power: 3, guard: 1, stride: 4, reach: 3,
    trait: ['Loud', 'When he breaks a human, Panic reaches 1 hex further.'],
    signature: { id: 'dawn', name: 'First Light', cost: 3, pick: 'self', text: 'Every human within 3 hexes loses 2 Nerve. Guard does not help.' },
  },
  marrow: {
    side: 'fold', name: 'Marrow', role: 'Cow, artillery', hp: 12, power: 4, guard: 1, stride: 2, reach: 5, near: 2, lobs: true,
    trait: ['Lob', 'Walls do not stop her shots. She cannot hit anyone right next to her.'],
    signature: { id: 'curdle', name: 'Curdle', cost: 3, pick: 'cell', text: 'Hits a hex and all six around it. Humans caught in it have 2 less Stride on their next turn.' },
  },
  // Animals who don't fight. They only stand in scenes.
  gilt: { side: 'fold', story: true, name: 'Augusta Gilt', role: 'Sow, keeper of the figures', hp: 1, power: 0, guard: 0, stride: 3, reach: 1 },
  hasp: { side: 'fold', story: true, name: 'Hasp', role: 'Ferret, senior Latchkeeper', hp: 1, power: 0, guard: 0, stride: 3, reach: 1 },
  hand: { side: 'humans', name: 'Hired Hand', role: 'Paid by the day', hp: 6, power: 4, guard: 0, stride: 3, reach: 1 },
  gateman: { side: 'humans', name: 'Gateman', role: 'Hides behind a hurdle', hp: 9, power: 4, guard: 2, stride: 2, reach: 1, trait: ['Hurdle', 'High Guard. Surround him, or push him into something.'] },
  fowler: { side: 'humans', name: 'Fowler', role: 'Fires rock salt', hp: 5, power: 4, guard: 0, stride: 2, reach: 4, trait: ['Long gun', 'Shoots from 4 hexes away.'] },
  foreman: { side: 'humans', name: 'Foreman', role: 'Keeps the others in line', hp: 8, power: 4, guard: 1, stride: 3, reach: 2, trait: ['Stand your ground!', 'He and humans next to him ignore Panic.'] },
  thrale: { side: 'humans', name: 'Squire Thrale', role: 'Owns it all, on paper', hp: 20, power: 6, guard: 2, stride: 3, reach: 2, trait: ['To me!', 'The first time he drops below 10 Nerve, two Hired Hands come to help.'] },
  // The Improvement Company, from campaign 2. A `machine` has a boiler where people have Nerve: nothing frightens it.
  surveyor: { side: 'humans', name: 'Surveyor', role: 'Measures the farm', hp: 5, power: 3, guard: 0, stride: 3, reach: 3, marks: true, trait: ['Marked', 'Whoever he hits takes 1 more from every other human this turn.'] },
  navvy: { side: 'humans', name: 'Navvy', role: 'Digs for the Company', hp: 7, power: 4, guard: 1, stride: 3, reach: 1 },
  chainman: { side: 'humans', name: 'Chainman', role: 'Carries the measuring chain', hp: 8, power: 3, guard: 1, stride: 2, reach: 2, hitches: true, trait: ['Hitched', 'Whoever he hits has 2 less Stride next turn.'] },
  blaster: { side: 'humans', name: 'Blaster', role: 'Has a box of charges', hp: 5, power: 2, guard: 0, stride: 3, reach: 1, lays: true, trait: ['Charges', 'He sets one down instead of hitting. It goes off at the start of the next enemy turn.'] },
  clerk: { side: 'humans', name: 'Clerk', role: 'Approves the overtime', hp: 6, power: 3, guard: 0, stride: 3, reach: 2, overtime: true, trait: ['Overtime', 'Each enemy turn, other humans within 2 hexes recover 1 Nerve.'] },
  tractor: { side: 'humans', machine: true, name: 'Steam tractor', role: 'Has a boiler, not Nerve', hp: 14, power: 5, guard: 2, stride: 2, reach: 1, trait: ['Machine', 'Panic does nothing to it and it cannot be pushed. Cut the Braces works.'] },
  slate: { side: 'humans', name: 'Director Slate', role: 'Adds up what everything costs', hp: 20, power: 5, guard: 1, stride: 3, reach: 3, unmoved: true, trait: ['Costs, not fear', 'Panic does nothing to her. Each tractor that stops takes 4 off her Nerve.'] },
  // Figures in Old Major's dream. Nobody is in there, so nobody can panic.
  straw: { side: 'humans', hollow: true, name: 'Straw figure', role: 'Straw, and nothing else', hp: 5, power: 3, guard: 0, stride: 2, reach: 1 },
  tallstraw: { side: 'humans', hollow: true, name: 'Tall straw figure', role: 'In a landlord\'s hat', hp: 8, power: 4, guard: 1, stride: 2, reach: 1, trait: ['Stuffed', 'Guard takes 1 off each hit.'] },
};

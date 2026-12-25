// Everyone who fights in the first battle. Numbers follow docs/game-bible.md.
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
  hand: { side: 'humans', name: 'Hired Hand', role: 'Paid by the day', hp: 6, power: 4, guard: 0, stride: 3, reach: 1 },
  gateman: { side: 'humans', name: 'Gateman', role: 'Hides behind a hurdle', hp: 9, power: 4, guard: 2, stride: 2, reach: 1, trait: ['Hurdle', 'High Guard. Surround him, or push him into something.'] },
  fowler: { side: 'humans', name: 'Fowler', role: 'Fires rock salt', hp: 5, power: 4, guard: 0, stride: 2, reach: 4, trait: ['Long gun', 'Shoots from 4 hexes away.'] },
  foreman: { side: 'humans', name: 'Foreman', role: 'Keeps the others in line', hp: 8, power: 4, guard: 1, stride: 3, reach: 2, trait: ['Stand your ground!', 'He and humans next to him ignore Panic.'] },
};

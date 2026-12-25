// The end of the whole story, after the last battle: the road, The Door, and the doorstep. The design is docs/campaign-3/8-the-farmhouse.md.
// The Door has no enemies, no Light, and no numbers but one. ui/door.js plays it.
import { spot } from '../battle/hex.js';
import { seeded } from '../battle/random.js';

export const THE_ROAD = {
  place: 'gate-road-dawn', cast: ['quill', 'gilt', 'slate'], stand: [[3, 7], [2, 7], [5, 6]], wear: ['gilt', 'scarf', 'puts it on'],
  scene: [
    'The road, at the first grey light. Two figures in good coats are walking away from the farm, down the same road, on opposite sides of it.',
    'Quill catches up with one of them at the gate. She has a scarf in her hands.',
    ['Quill', 'It\'s cold out there. I mean it.'],
    'Gilt puts it on. It is her own scarf. She can\'t say anything at all.',
  ],
};

/** Who comes to pull out each pin, whichever one is tapped. */
export const PINS = [
  ['pockets', [['Pockets', 'One pin. I\'m not even keeping it. Somebody write that down.']]],
  ['hasp', [['Hasp', 'May I? Thank you. I\'ve always wondered what they looked like from this side.']]],
  ['quill', [['Quill', 'It\'s a good door. It\'ll make a very good table.']]],
  ['boxer', [['Boxer', 'Mind your feet.']]],
];

/** Once it is off. `eat` is when Nettle gets to the curtains. */
export const INSIDE = [
  'The door comes off. Behind it is only a house, with the sun going into it for the first time in a hundred years. Two calves run in at once and start jumping on a sofa.',
  ['Nettle', '(mouth full) I\'ve waited since AUTUMN for these curtains.'],
  'An empty bucket stands on the step. Nobody has asked for a vote. They are doing it anyway, one nail each. Tattle watches them go in, and his lips are moving.',
  ['Tattle', 'Seventy-one nails. Seventy-one of us.'],
  ['Tattle', 'I counted us first.'],
];

export const ALL = 71;
/** Those who know which number they are, or have something to say about it: { number, name, line }. */
export const SAY = {
  clarion: { number: 1, name: 'Clarion', line: 'Number one. From the loft. I was listening.' },
  deacon: { number: 11, name: 'Deacon', line: 'Eleven. Amen.' },
  quill: { number: 19, name: 'Quill', line: 'I\'m nineteen. I don\'t mind where you start, but I\'m nineteen.' },
  thimble: { number: 62, name: 'Thimble', line: 'I don\'t belong to anybody\'s farm. Put me down as sixty-two.' },
  damson: { name: 'Damson', line: 'I\'ve not been counted since I was a foal. Do it again.' },
  marrow: { name: 'Marrow', line: 'Here.' },
  boxer: { number: ALL, name: 'Boxer', line: 'Am I in it?' },
};

/** The ones who stand on the board: [kind, col, row]. */
export const YARD = [['tallow', 3, 4], ['boxer', 1, 1], ['clarion', 5, 1], ['quill', 4, 2], ['nettle', 1, 2], ['pockets', 0, 3], ['marrow', 5, 4], ['damson', 1, 5], ['deacon', 6, 2], ['hasp', 4, 0], ['tattle', 6, 5], ['calf', 5, 6]];

/** Everybody else, sitting and standing about the yard with room to be tapped. The way to the door is left clear. */
export const CROWD = (() => {
  const random = seeded(71), taken = YARD.map(([, col, row]) => ({ ...spot(row * 7 + col), room: 0.95 })), list = [];
  const herd = [['pony', 3, 0.95], ['calf', 5, 0.85], ['sheep', 11, 0.8], ['pig', 7, 0.75], ['dog', 4, 0.7], ['goose', 10, 0.55], ['hen', ALL - YARD.length - 40, 0.45]];
  for (const [kind, count, room] of herd) for (let i = 0; i < count; i++) for (let tries = 0; tries < 900; tries++) {
    const x = -6.1 + random() * 12.2, z = -5.4 + random() * 13, tight = tries < 450 ? 1 : 0.8;
    if ((Math.abs(x - spot(3).x) < 1.1 && z < -2.6) || taken.some((t) => Math.hypot(t.x - x, t.z - z) < (t.room + room) * 0.72 * tight)) continue;
    taken.push({ x, z, room });
    list.push({ id: kind === 'pony' && !i ? 'thimble' : `${kind}${i}`, kind, x, z, turn: (random() - 0.5) * 2.4, size: kind === 'pony' && !i ? 0.92 : 0.9 + random() * 0.18 });
    break;
  }
  return list;
})();

export const COUNTED = [
  ['Tallow', 'You\'re in it. You\'re seventy-one. I saved you for last.'],
  'She stands there with one lamp left over. She looks down the road. Then she walks to the gatepost and hangs it there.',
];
export const ON_THE_ROAD = [
  ['Tallow', 'And one on the road.'],
  ['Nettle', 'You\'re leaving a light on for HER?'],
  ['Tallow', 'I\'m not leaving it on for anybody. I count who there is.'],
];

/** The doorstep. `glow` is how much light is left in the skull while each part is told, from 1 down to nothing. */
export const DOORSTEP = [
  { glow: 0.5, say: [
    'The skull is on the doorstep, in its lantern. The light in it has been going down so slowly that nobody noticed. Boxer sits down next to it.',
    ['Boxer', 'Major? It\'s done, I think. We took the door off.'],
  ] },
  { glow: 0.12, say: [
    'The amber sinks to a spark. Tallow comes and sits on the other side. She knows this silence. She has heard it before.',
    ['Boxer', 'Major?'],
    ['Tallow', 'Let him be, Boxer. He\'s finished his story.'],
  ] },
  { glow: 0, say: [
    'The spark goes out. It is just an old boar\'s skull with a broken tusk, warm from the sun.',
    'They sit there. The gate is open. The furrows run through the gap where the wall came down, and on across the next field, and the next. Over it all, very pale in the morning, there is a harvest moon.',
    'Boxer looks at it for a long time.',
    ['Boxer', 'There\'s no wall. No hedge.'],
    ['Tallow', 'No. It fell down in the snow.'],
    ['Boxer', 'He said there was a field. I thought it was somewhere else.'],
    'He puts his hand flat on the ground.',
    ['Boxer', 'It\'s warm.'],
  ] },
];

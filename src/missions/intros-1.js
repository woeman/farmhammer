// The acted openings of campaign 1, except The Tool Yard's, which is with its mission. How to write one is explained in ui/play.js.
// Every battlefield is finished to the north and bare to the south, so people stand facing the player and the camera stays on that side.
const all = (ids, what) => Object.fromEntries(ids.map((id) => [id, what]));
const FOUR = ['boxer', 'tallow', 'nettle', 'quill'];
const cast = (...kinds) => kinds.map((kind, i) => [kind, 1 + (i % 5), 7 + Math.floor(i / 5)]);

/** The farm as it was, before any of this. It is all film: see scene/films/dusk.js. */
export const SIMPLE_FARM = {
  place: 'home-dusk', bare: true, holds: null, last: null,
  cast: cast(...FOUR, 'hand', 'hand', 'hand'),
  stand: { boxer: [-1.2, -8, 0], tallow: [3.6, -0.2, 0.9], nettle: [2.7, 6.2, 0.4], quill: [4, 6.6, -0.6], hand1: [-1, -13, 0], hand2: [0, -13.8, 0], hand3: [1.3, -13, 0] },
  beats: [{ film: 'dusk' }],
};

/** Old Major tells his last story, to a barn that will not let him. He is where the camera is. */
export const LONG_BARN_INTRO = {
  place: 'barn-awake', bare: true, holds: null,
  cast: cast(...FOUR),
  voices: { major: { name: 'Old Major', side: 'fold', at: [0, 0.9, 9.5], low: true } },
  stand: { boxer: [0.85, 2.8, 0], nettle: [-1.9, 4.3, 0.2], tallow: [-0.55, 4.3, 0], quill: [2.2, 4.5, -0.2] },
  beats: [
    { title: 'The long barn, late. Rain on the roof.', shot: { on: FOUR, wide: 2.6, tilt: 88, ms: 5200, from: { wide: 8, tilt: 84, up: 1.7 } }, pose: { boxer: 'duck' }, looks: all(FOUR, 'major'), music: 0.6, wait: 3400 },
    { who: 'major', say: 'Come in where you can hear. I\'ve one story left, and not much wind to tell it.', how: 'soft' },
    { shot: { on: ['boxer'], tilt: 94, wide: 1.9 }, pose: { boxer: 'tower' }, does: { boxer: 'bump' }, sound: 'step', wait: 900 },
    { who: 'boxer', say: 'Sorry. That was the beam.', how: 'soft', to: 'major', pose: { boxer: 'duck' } },
    { who: 'nettle', say: 'That was your *head.*', to: 'boxer', shot: { on: ['nettle', 'tallow'], turn: -18, wide: 1.5 } },
    { who: 'boxer', say: 'Sorry, beam.', how: 'soft', to: [0.5, 5, 2.4], shot: { on: ['boxer'], tilt: 94, wide: 1.9 } },
    { who: 'major', say: 'I was born in this barn. So was the debt on it. Only one of us was ever fed properly.', shot: { on: FOUR, wide: 1.8, tilt: 90 } },
    { who: 'nettle', say: 'Is this the story?', to: 'major', shot: { on: ['nettle', 'tallow'], turn: -18, wide: 1.5 }, does: { nettle: 'loom' } },
    { who: 'major', say: 'This is me getting *comfortable,* Nettle.' },
    { who: 'quill', say: 'How long is it? Approximately?', to: 'major', shot: { on: ['quill'], turn: 20, wide: 1.9 }, pose: { quill: 'proud' } },
    { who: 'major', say: 'Longer every time somebody asks.', does: { quill: 'sag' } },
    { who: 'tallow', say: 'Hush, all of you. Sixty-two under one roof, and nobody talking. Let me enjoy it.', to: 'nettle', shot: { on: ['nettle', 'tallow'], turn: 14, wide: 1.5 } },
    { who: 'nettle', say: 'I\'m not talking! Who\'s talking? *Quill\'s* the one who–', to: 'tallow', cut: true },
    { who: 'tallow', say: '*Sixty-two.*', to: 'nettle', does: { nettle: 'recoil' } },
    { who: 'major', say: 'Last night I got up and walked out, and there was no wall. No hedge. No far side.', how: 'soft', music: 0.25, shot: { on: FOUR, wide: 1.6, tilt: 92, ms: 9000, from: { wide: 3.4, turn: -26 } } },
    { who: 'major', say: 'Just a field, resting, under a harvest moon. Nobody had asked it for anything in years.', how: 'soft' },
    { who: 'nettle', say: 'What was there to *eat?*', how: 'whisper', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -14, wide: 1.5 } },
    { who: 'tallow', say: '*Nettle.*', how: 'whisper', does: { tallow: 'no' } },
    { who: 'nettle', say: 'It\'s a *field!* It\'s a fair question!', how: 'whisper', does: { nettle: 'shrug' } },
    { who: 'major', say: 'And it was *listening.*', how: 'soft', music: 0, shot: { on: FOUR, wide: 1.5, tilt: 94 }, looks: all(FOUR, 'major') },
    { still: true, wait: 1700, sound: 'turn' },
    { who: 'quill', say: 'What did it *say?*', how: 'whisper', still: false, to: 'major', shot: { on: ['quill'], turn: 20, wide: 1.9 }, pose: { quill: 'easy' } },
    { who: 'major', say: 'Not a word. That\'s how I knew it wasn\'t selling something.', does: { nettle: 'laugh', tallow: 'nod' }, shot: { on: ['nettle', 'tallow'], turn: -14, wide: 1.6 } },
    { who: 'boxer', say: 'Where is it?', to: 'major', shot: { on: ['boxer'], tilt: 96, wide: 1.8 }, pose: { boxer: 'easy' }, wait: 500 },
    { who: 'major', say: 'There\'s my lad. Right at the back, where he thought nobody would see him.', how: 'soft', shot: { on: FOUR, wide: 1.7, tilt: 90 }, looks: all(['nettle', 'tallow', 'quill'], 'boxer'), music: 0.5 },
    { who: 'major', say: 'Shut your eyes, Boxer. Walk until you can\'t smell the rain.', how: 'soft' },
    { who: 'boxer', say: 'I can smell something else.', how: 'whisper', to: 'nettle', shot: { on: ['boxer'], tilt: 94, wide: 1.8 } },
    { who: 'nettle', say: 'That\'s *Quill.*', how: 'whisper', to: 'boxer', shot: { on: ['nettle', 'quill'], wide: 1.4 } },
    { who: 'quill', say: 'I BEG YOUR *PARDON?*', how: 'shout', to: 'nettle', does: { quill: 'honk', nettle: 'fright', tallow: 'fright' } },
    { who: 'major', say: 'Keep walking, lad. *Quickly.*', how: 'soft', shot: { on: ['boxer'], tilt: 96, wide: 1.4, ms: 6000, from: { wide: 3.4 } }, looks: { boxer: 'ahead' }, pose: { boxer: 'mourn' }, music: 1 },
  ],
};

/** The reliquary, once it is open. See scene/films/fall.js. */
const IRON = [-3.2, 2.6, -2.2];
/** A funeral where nobody knows what to say, until something interrupts it. */
export const FALLING_IRON_INTRO = {
  place: 'home-night', forms: { boxer: 0 }, bare: true, holds: null,
  cast: cast(...FOUR, 'gilt'),
  stand: { boxer: [-1.5, 3.5, 0.3], tallow: [0, 3.9, 0], nettle: [1.35, 3.8, -0.15], quill: [2.6, 4.3, -0.4], gilt: [-3.1, 4.3, 0.5] },
  beats: [
    { title: 'Dusk, the top field. They have come to bury Old Major.', shot: { on: ['boxer', 'tallow', 'nettle'], wide: 2, tilt: 88, ms: 6000, from: { wide: 8, tilt: 84, up: 1.7 } }, pose: all([...FOUR, 'gilt'], 'mourn'), looks: all([...FOUR, 'gilt'], [0, 0, 6.6]), music: 0.35, wait: 4200 },
    { who: 'tallow', say: 'Somebody should say something.', how: 'whisper', to: 'nettle', shot: { on: ['tallow', 'nettle'], turn: 16, wide: 1.5 } },
    { who: 'nettle', say: '*You* say something.', how: 'whisper', to: 'tallow' },
    { who: 'tallow', say: 'I\'m *counting.*', how: 'whisper' },
    { who: 'quill', say: 'He weighed three hundred and four pounds.', to: [0, 0, 6.6], shot: { on: ['quill'], turn: 14, wide: 1.9 }, pose: { quill: 'proud' }, wait: 700 },
    { who: 'nettle', say: 'That\'s your *speech?*', how: 'whisper', to: 'quill', shot: { on: ['nettle', 'quill'], turn: 10, wide: 1.4 } },
    { who: 'quill', say: 'I had more. It has gone. I liked him very much.', how: 'soft', to: [0, 0, 6.6], pose: { quill: 'mourn' }, wait: 400 },
    { who: 'nettle', say: 'He sat on my dinner once. For a *day.*', to: [0, 0, 6.6], shot: { on: ['nettle'], turn: 10, wide: 1.8 } },
    { who: 'nettle', say: 'I\'d let him do it again.', how: 'soft', to: [0, 0, 6.6], pose: { nettle: 'slump' }, wait: 500 },
    { who: 'gilt', say: 'He was the oldest of us, and he never once told us what to do. I found it *very* annoying.', to: [0, 0, 6.6], shot: { on: ['gilt'], turn: -16, tilt: 90, wide: 2 }, pose: { gilt: 'easy' } },
    { who: 'gilt', say: 'I\'d give a year\'s dinners to be annoyed by him tomorrow.', how: 'soft', to: [0, 0, 6.6], wait: 500 },
    { who: 'boxer', say: 'I dug it square. He liked things square.', how: 'soft', to: 'tallow', shot: { on: ['boxer', 'tallow'], turn: -12, tilt: 90, wide: 1.5 } },
    { who: 'tallow', say: 'It\'s a lovely hole, Boxer.', how: 'soft', to: 'boxer', wait: 500 },
    { note: 'Under the earth, a light comes on. Boxer lifts out the skull. Amber burns in its eyes.', shot: { on: ['boxer', 'tallow'], tilt: 94, wide: 1.6, ms: 6000, from: { wide: 4 } }, looks: all([...FOUR, 'gilt'], [-0.8, 0.8, 5.4]), pose: all([...FOUR, 'gilt'], 'easy'), does: { nettle: 'recoil' }, sound: 'dream', music: 0, wait: 4800 },
    { who: 'nettle', say: 'Is he... is that *him?*', how: 'whisper', to: [-0.8, 0.8, 5.4], shot: { on: ['tallow', 'nettle'], turn: 16, wide: 1.5 } },
    { who: 'tallow', say: 'No. That\'s a lamp somebody left on for us.', how: 'soft', to: [-0.8, 0.8, 5.4], wait: 400 },
    { who: 'nettle', say: 'Well, if you can *hear* us, Major! Send us a sign! A *small* one will–', to: [0.5, 12, 0], cut: true, shot: { on: ['nettle'], turn: 8, tilt: 96, wide: 2 }, pose: { nettle: 'tower' } },
    { film: 'fall' },
    { who: 'nettle', say: 'I SAID *SMALL!*', how: 'shout', to: [0.5, 12, 0], shot: { on: ['nettle'], turn: 8, tilt: 94, wide: 2.1 }, does: { nettle: 'stamp' }, music: 0.4 },
    { who: 'quill', say: 'It is approximately the length of your arm, Boxer.', to: 'boxer', shot: { on: ['quill'], turn: 14, wide: 1.9 }, looks: { quill: IRON } },
    { who: 'quill', say: 'It is *exactly* the length of your arm.', how: 'soft', to: 'boxer', does: { quill: 'gulp' } },
    { who: 'boxer', say: 'Does it want something?', to: 'tallow', shot: { on: ['boxer', 'tallow'], turn: -12, tilt: 90, wide: 1.5 } },
    { who: 'tallow', say: 'I don\'t know. It doesn\'t say.', to: 'boxer' },
    { who: 'boxer', say: 'Well. It came all this way.', does: { boxer: 'nod' }, wait: 300 },
    { who: 'nettle', say: 'You can\'t just put *on* things that fall out of the–', to: 'boxer', cut: true, shot: { on: ['nettle'], turn: 10, wide: 1.8 }, does: { nettle: 'loom' } },
    { who: 'boxer', say: 'It\'s warm.', to: 'nettle', looks: { boxer: IRON }, shot: { on: ['boxer'], tilt: 94, wide: 1.7 }, wait: 500 },
    { film: 'graft', id: 'boxer', form: 1, aside: { gilt: [-4.3, 4, 1], tallow: [3.3, 2.7, -0.8], nettle: [4.5, 3.3, -0.9], quill: [5.6, 4.2, -1] } },
    { who: 'tallow', say: 'More of it\'s coming down. And there are lights in the lane.', to: 'boxer', shot: { on: ['boxer', 'tallow'], turn: -12, wide: 1.6 }, looks: { tallow: [3, 3, -6] } },
    { who: 'boxer', say: 'How many?', to: 'tallow' },
    { who: 'tallow', say: 'Fewer than us. More than two.', to: 'boxer' },
    { who: 'nettle', say: 'That\'s *three.*', to: 'tallow', shot: { on: ['tallow', 'nettle'], turn: 16, wide: 1.5 } },
    { who: 'tallow', say: 'Then it\'s three. They\'ll want whatever falls. So we get to it *first.*', to: 'boxer', does: { tallow: 'nod' } },
  ],
};

const WAGON = [0, 1.6, -5];
/** A very short plan. The wagon is behind them all the way through. */
export const MARKET_WAGON_INTRO = {
  holds: [4, 4],
  cast: cast(...FOUR),
  stand: { boxer: [-0.4, 2.9, 0], tallow: [0.95, 3.4, -0.2], nettle: [-1.8, 3.7, 0.3], quill: [2.3, 3.4, -0.3] },
  beats: [
    { title: 'Sunrise, the sunken lane. Boxer has run all night.', shot: { on: FOUR, wide: 1.8, tilt: 84, ms: 5000, from: { wide: 8, tilt: 84, up: 1.7 } }, pose: { nettle: 'slump', tallow: 'slump', quill: 'proud', boxer: 'easy' }, looks: all(FOUR, 'ahead'), music: 0.7, wait: 3400 },
    { who: 'nettle', say: 'Never. Again. My legs have gone. They\'ve gone *home.*', to: 'boxer', shot: { on: ['nettle', 'boxer'], turn: -14, wide: 1.4 }, does: { nettle: 'sag' } },
    { who: 'boxer', say: 'It was only nine miles.', to: 'nettle' },
    { who: 'quill', say: 'Eleven point two.', to: 'nettle', shot: { on: ['quill', 'tallow'], turn: -8, wide: 1.5 } },
    { who: 'nettle', say: 'You didn\'t even *run!* He *carried* you!', to: 'quill', shot: { on: ['nettle', 'boxer'], turn: -14, wide: 1.4 }, does: { nettle: 'point' } },
    { who: 'quill', say: 'I was carried at *considerable* speed.', to: 'nettle', shot: { on: ['quill'], turn: -10, wide: 1.9 } },
    { who: 'boxer', say: 'You\'re very light.', to: 'quill', how: 'soft', shot: { on: ['boxer'], tilt: 92, wide: 1.8 } },
    { who: 'quill', say: 'Thank you.', how: 'soft', to: 'boxer', shot: { on: ['quill'], turn: -10, wide: 1.9 } },
    { shot: { on: FOUR, wide: 1.9, tilt: 80 }, sound: 'chain', turns: all(FOUR, Math.PI), looks: all(FOUR, WAGON), signs: all(FOUR, '!'), pose: all(FOUR, 'duck'), music: 0.3, wait: 1500 },
    { who: 'tallow', say: 'Seven of ours in there. The hens from the end stall. Both calves. Old Bramble.', how: 'whisper', to: WAGON, shot: { on: ['tallow', [0, -4, 2.2]], turn: -10, tilt: 80, wide: 1.8 } },
    { who: 'nettle', say: 'Bramble owes me a *turnip.*', how: 'whisper', to: 'tallow', looks: { tallow: WAGON }, shot: { on: ['nettle', 'boxer'], turn: -24, wide: 1.5 }, turns: { nettle: 1.2, boxer: 0.4 }, pose: { nettle: 'easy', boxer: 'easy' } },
    { who: 'nettle', say: 'What does Thrale even *get* for them?', to: 'quill', turns: { quill: -0.5, tallow: 0, nettle: 0.4 }, pose: { quill: 'easy', tallow: 'easy' } },
    { who: 'quill', say: 'Going by last year\'s prices? Slightly less than he owes for the wagon.', how: 'soft', to: 'nettle', shot: { on: ['quill', 'tallow'], turn: -8, wide: 1.5 }, wait: 500 },
    { who: 'nettle', say: 'I\'m going to bite him.', to: 'tallow', shot: { on: ['nettle'], turn: -14, wide: 1.8 }, pose: { nettle: 'proud' } },
    { who: 'tallow', say: 'There\'s a queue, love.', how: 'soft', to: 'nettle', shot: { on: ['tallow'], turn: 8, wide: 1.8 } },
    { who: 'boxer', say: 'I\'ll stand in the road.', to: 'tallow', shot: { on: ['boxer'], tilt: 95, wide: 1.8 }, turns: { boxer: 0 }, wait: 700 },
    { who: 'nettle', say: 'That\'s the plan? *Stand in the road?*', to: 'boxer', shot: { on: ['nettle', 'boxer'], turn: -14, wide: 1.4 }, does: { nettle: 'loom' } },
    { who: 'boxer', say: 'It\'s a narrow road.', to: 'nettle', does: { boxer: 'shrug' }, wait: 300 },
    { who: 'quill', say: 'I could draw a *diagram–*', to: 'tallow', cut: true, shot: { on: ['quill', 'tallow'], turn: -8, wide: 1.5 }, does: { quill: 'hop' } },
    { who: 'tallow', say: '*No.*', to: 'quill', looks: { quill: 'nettle' } },
    { who: 'nettle', say: 'I\'m not even hungry.', how: 'soft', to: 'quill', shot: { on: ['nettle'], turn: -14, wide: 1.8 }, does: { nettle: 'shifty' }, pose: { nettle: 'easy' } },
    { who: 'nettle', say: 'And when it *hits* you?', to: 'boxer', shot: { on: ['nettle', 'boxer'], turn: -14, wide: 1.4 } },
    { who: 'boxer', say: 'It\'ll stop.', to: 'nettle', wait: 500 },
    { who: 'quill', say: 'The wheels are held on by eight pins. I mention it because I *hate* that wagon.', to: 'boxer', shot: { on: ['quill'], turn: -10, tilt: 90, wide: 1.9 }, pose: { quill: 'proud' } },
    { who: 'tallow', say: 'Boxer in front. The rest of us, pins. We\'re bringing home *seven.*', to: 'boxer', shot: { on: FOUR, wide: 1.5, tilt: 93, ms: 5000, from: { wide: 3, turn: 20 } }, pose: all(FOUR, 'tower'), music: 1 },
  ],
};

const ROAD = [0, 2, -9], LOFT = [4.5, 7, 2];
/** Nineteen men, and a rat who has eaten the evidence. */
export const GATEHOUSE_INTRO = {
  cast: cast('boxer', 'tallow', 'pockets', 'quill'), bare: true, holds: [0, 6],
  voices: { clarion: { name: 'A voice in the loft', side: 'fold', at: LOFT } },
  stand: { boxer: [-0.3, 1.9, 0], tallow: [-2.8, 5.9, 0.3], pockets: [0.75, 5.9, 0], quill: [2.1, 5.9, -0.3] },
  beats: [
    { title: 'The Gatehouse, that night. The gate is a wagon now.', shot: { on: ['tallow', 'pockets', 'quill'], wide: 1.7, tilt: 84, ms: 5600, from: { wide: 8, tilt: 84, up: 1.7 } }, looks: all(['boxer', 'tallow', 'pockets', 'quill'], ROAD), turns: { tallow: 2.7, pockets: 3.1, quill: -2.7 }, music: 0.6, wait: 3800 },
    { who: 'quill', say: 'Nineteen of them. He has hired from *two* villages.', to: 'tallow', turns: { tallow: 0.4, pockets: 0, quill: -0.4 }, shot: { on: ['quill'], turn: 14, tilt: 90, wide: 1.9 }, sound: 'run' },
    { who: 'pockets', say: 'On credit. I\'ve seen his books.', to: 'quill', shot: { on: ['pockets', 'quill'], turn: 8, wide: 1.3 } },
    { who: 'pockets', say: 'I\'ve been *in* his books. They\'re delicious. And very sad.', to: 'quill', does: { pockets: 'nod' } },
    { who: 'quill', say: 'You *ate* his accounts?', to: 'pockets', does: { quill: 'recoil' } },
    { who: 'pockets', say: 'Only the interest.', to: 'quill', does: { pockets: 'shrug' }, wait: 400 },
    { who: 'boxer', say: 'I\'ve parked the wagon.', to: 'tallow', shot: { on: ['boxer'], turn: 14, tilt: 90, wide: 2 }, pose: { boxer: 'proud' } },
    { who: 'tallow', say: 'You\'ve parked it in the *gate,* love.', to: 'boxer', shot: { on: ['tallow'], turn: -10, wide: 1.9 } },
    { who: 'boxer', say: 'There wasn\'t a gate. Now there is.', to: 'tallow', shot: { on: ['boxer'], turn: 14, tilt: 90, wide: 2 }, wait: 300 },
    { who: 'pockets', say: 'Speaking as a businessman? We\'re going to lose.', to: 'tallow', shot: { on: ['tallow', 'pockets'], turn: -8, wide: 1.4 }, pose: { boxer: 'easy' } },
    { who: 'tallow', say: 'What do they do when the sun comes up?', to: 'pockets', how: 'soft' },
    { who: 'pockets', say: 'Go home. They\'re paid by the *night.* Nobody does mornings for Thrale. I\'ve tasted the rates.', to: 'tallow' },
    { who: 'tallow', say: 'Then we don\'t have to beat them.', to: 'pockets', shot: { on: ['tallow'], turn: -10, tilt: 92, wide: 1.7 }, music: 0.3 },
    { who: 'tallow', say: 'We only have to *be* here.', to: 'boxer', how: 'soft', wait: 500 },
    { who: 'boxer', say: 'I\'m good at that.', how: 'soft', to: 'tallow', shot: { on: ['boxer'], turn: 14, tilt: 92, wide: 1.8 }, does: { boxer: 'nod' }, wait: 600 },
    { who: 'quill', say: 'Seven rounds until dawn. And *nobody* touches that winch. It opens everything.', to: 'pockets', shot: { on: ['pockets', 'quill'], turn: 8, wide: 1.4 }, does: { quill: 'point' }, music: 0.7 },
    { who: 'pockets', say: 'I wasn\'t *touching* it. I was valuing it.', to: 'quill', does: { pockets: 'shifty' } },
    { who: 'clarion', say: 'About the sunrise.', how: 'soft', shot: { on: ['tallow', 'pockets', 'quill'], wide: 1.5, tilt: 90 }, does: all(['tallow', 'pockets', 'quill'], 'fright'), signs: all(['tallow', 'pockets', 'quill'], '?'), music: 0.2 },
    { who: 'pockets', say: 'Who said that?', how: 'whisper', to: 'clarion' },
    { who: 'clarion', say: 'Nobody! An *owl!*' },
    { who: 'quill', say: 'Owls do not say "an owl."', to: 'clarion', shot: { on: ['quill'], turn: 14, tilt: 92, wide: 1.9 }, pose: { quill: 'proud' }, wait: 300 },
    { who: 'clarion', say: '... There is something you should know. About the sunrise.', how: 'soft' },
    { who: 'tallow', say: 'It *is* coming?', to: 'clarion', shot: { on: ['tallow', 'pockets'], turn: -8, wide: 1.4 } },
    { who: 'clarion', say: 'Oh, yes! Yes. *Broadly.*' },
    { who: 'pockets', say: 'BROADLY?', how: 'shout', to: 'clarion', shot: { on: ['pockets'], tilt: 94, wide: 1.9 }, does: { pockets: 'hop' }, music: 1 },
  ],
};

const SPOT = [0, 0, 1.6], SIX = ['boxer', 'tallow', 'quill', 'nettle', 'pockets', 'marrow'];
/** Everybody is a little afraid of Marrow, and she has heard something. */
export const THRESHING_INTRO = {
  cast: cast(...SIX), bare: true, holds: [2, 3],
  stand: { marrow: [-2.7, 1.4, 0.7], boxer: [0.3, 3.2, -0.4], tallow: [1.55, 3.7, -0.4], quill: [2.75, 4, -0.5], nettle: [-3, 4.6, 0.3], pockets: [-1.8, 4.9, 0.1] },
  beats: [
    { title: 'The threshing barn. Marrow is still walking.', shot: { on: ['marrow', 'boxer'], wide: 1.8, tilt: 88, ms: 5600, from: { wide: 8, tilt: 84, up: 1.7 } }, pose: { marrow: 'trudge' }, looks: { ...all(SIX, 'marrow'), marrow: 'ahead' }, music: 0.4, wait: 3800 },
    { who: 'boxer', say: 'You can get down now, Marrow. We\'ve taken the farm. Most of it.', to: 'marrow', looks: { marrow: 'ahead' } },
    { who: 'marrow', say: 'I heard.', to: 'marrow', shot: { on: ['marrow'], turn: 42, tilt: 94, wide: 2 }, wait: 1300 },
    { who: 'nettle', say: 'Is she all *right?*', how: 'whisper', to: 'pockets', shot: { on: ['pockets', 'nettle'], turn: -12, wide: 1.4 } },
    { who: 'pockets', say: '*You* ask her.', how: 'whisper', to: 'nettle' },
    { who: 'nettle', say: 'I once charged a *train.* I\'m not asking her.', how: 'whisper', to: 'pockets', does: { nettle: 'no' } },
    { who: 'tallow', say: 'Marrow, love? Why are you still going round?', to: 'marrow', shot: { on: ['tallow', 'quill'], turn: -8, wide: 1.5 } },
    { who: 'marrow', say: 'Listening.', to: 'marrow', shot: { on: ['marrow'], turn: 42, tilt: 94, wide: 1.8 }, music: 0 },
    { shot: { on: ['boxer', 'tallow', 'quill'], turn: -6, wide: 1.7 }, looks: { quill: SPOT, tallow: 'marrow', boxer: SPOT }, does: { quill: 'tilt', tallow: 'tilt', boxer: 'tilt' }, wait: 2000 },
    { who: 'quill', say: 'To *what?*', how: 'whisper', to: 'marrow', looks: { marrow: 'ahead' } },
    { who: 'marrow', say: 'You. Breathing. It\'s very loud.', to: 'quill', shot: { on: ['marrow'], turn: 42, tilt: 94, wide: 1.7 } },
    { shot: { on: ['quill'], turn: -10, wide: 1.8 }, pose: { quill: 'proud' }, does: { quill: 'gulp' }, looks: { quill: 'ahead' }, wait: 1500 },
    { who: 'marrow', say: 'Eleven years I\'ve gone round this floor. Every step sounds like *wood.*', to: 'boxer', shot: { on: ['marrow'], turn: 38, tilt: 92, wide: 1.6, ms: 7000, from: { wide: 3, turn: 52 } } },
    { who: 'marrow', say: 'Except *that* one.', how: 'soft', to: SPOT, pose: { marrow: 'easy' }, then: { marrow: 'stamp' }, wait: 200 },
    { shot: { on: SIX, wide: 1.4, tilt: 80 }, sound: 'toll', looks: all(SIX, SPOT), does: all(['boxer', 'tallow', 'quill', 'nettle', 'pockets'], 'shiver'), signs: all(['boxer', 'tallow', 'quill', 'nettle', 'pockets'], '!'), still: true, wait: 2800 },
    { who: 'quill', say: 'That is a bell. That is a *bell,* and approximately four hundred tons of something *else.*', still: false, to: SPOT, shot: { on: ['quill'], turn: -10, tilt: 90, wide: 1.9 }, pose: { quill: 'easy' }, does: { quill: 'hop' }, music: 0.4 },
    { who: 'nettle', say: 'You\'ve known for *ELEVEN YEARS?*', how: 'shout', to: 'marrow', shot: { on: ['nettle'], turn: -12, wide: 2.2 }, does: { nettle: 'loom' } },
    { who: 'marrow', say: 'Nobody asked.', to: 'nettle', shot: { on: ['marrow'], turn: 42, tilt: 95, wide: 1.7 }, wait: 700 },
    { who: 'boxer', say: 'It\'s harness.', how: 'soft', to: SPOT, shot: { on: ['boxer', 'tallow'], turn: -6, tilt: 90, wide: 1.5 }, looks: { tallow: 'boxer' }, music: 0.2 },
    { who: 'tallow', say: 'How can you tell?', how: 'soft', to: 'boxer' },
    { who: 'boxer', say: 'I don\'t know. My shoulders can.', how: 'soft', to: SPOT, shot: { on: ['boxer'], tilt: 96, wide: 1.6 }, wait: 1000 },
    { who: 'pockets', say: 'Sorry to spoil it. There\'s a hole in that wall with an *ear* in it.', to: 'tallow', shot: { on: ['pockets', 'nettle'], turn: -12, wide: 1.4 }, does: { pockets: 'point' }, music: 0.7 },
    { shot: { on: SIX, wide: 1.4, tilt: 84 }, looks: all(SIX, [6, 1.5, 0]), still: true, sound: 'run', wait: 1300 },
    { who: 'pockets', say: '*Had* an ear in it.', still: false, to: 'nettle', shot: { on: ['pockets', 'nettle'], turn: -12, wide: 1.4 } },
    { who: 'tallow', say: 'Then they\'re *all* coming. Dig, and don\'t let them fill it in!', to: 'boxer', shot: { on: ['boxer', 'tallow', 'quill'], turn: -6, tilt: 90, wide: 1.6 }, pose: { boxer: 'tower' }, music: 1 },
    { who: 'marrow', say: 'Start without me. I haven\'t finished my *walk.*', to: 'tallow', shot: { on: ['marrow'], turn: 42, tilt: 95, wide: 1.8 }, pose: { marrow: 'trudge' }, looks: { marrow: 'ahead' } },
  ],
};

const HEDGE = [0, 2, -16], HOST = ['boxer', 'tallow', 'nettle', 'quill', 'clarion', 'pockets'];
/** The night before the biggest battle, with a speech nobody wants. */
export const BELL_INTRO = {
  holds: [4, 6],
  cast: cast(...HOST),
  stand: { boxer: [-0.9, 3.4, 0.1], tallow: [0.6, 3.9, -0.1], nettle: [2, 4, -0.3], quill: [3.2, 4.6, -0.5], clarion: [-2.4, 4.2, 0.3], pockets: [-3.9, 4.6, 0.5] },
  beats: [
    { title: 'The long pasture. The whole far hedge is lanterns.', shot: { on: HOST, wide: 2, tilt: 82, ms: 6500, from: { wide: 8, tilt: 84, up: 1.7 } }, turns: all(HOST, Math.PI), looks: all(HOST, HEDGE), music: 0.5, wait: 4600 },
    { who: 'clarion', say: 'BEHOLD! A *sea* of lanterns!', how: 'shout', to: HEDGE, shot: { on: ['clarion'], turn: -10, tilt: 96, wide: 2.3 }, turns: { ...all(HOST, 0), clarion: 0.2 }, pose: { clarion: 'tower' }, looks: { clarion: [0, 6, 9] } },
    { who: 'clarion', say: 'A *tide* of iron! A... how many is it?', to: 'quill', looks: { clarion: 'quill' }, pose: { clarion: 'easy' } },
    { who: 'quill', say: 'Twenty-eight.', to: 'clarion', shot: { on: ['nettle', 'quill'], turn: 14, wide: 1.4 } },
    { who: 'clarion', say: 'I would like to make it *fewer.*', how: 'soft', to: 'pockets', shot: { on: ['pockets', 'clarion'], turn: -14, wide: 1.4 }, does: { clarion: 'gulp' } },
    { who: 'pockets', say: 'He\'s sold the silver to pay them. He\'s sold the *chairs.* He\'s standing up to eat.', to: 'clarion' },
    { who: 'nettle', say: 'Good. I hope it\'s *soup.*', to: 'pockets', shot: { on: ['nettle', 'quill'], turn: 14, wide: 1.4 }, does: { nettle: 'laugh' } },
    { who: 'tallow', say: 'Boxer. You went down to it again last night.', how: 'soft', to: 'boxer', shot: { on: ['boxer', 'tallow'], turn: 4, tilt: 92, wide: 1.5 }, music: 0.15 },
    { who: 'boxer', say: 'I tried the harness.', how: 'soft', to: 'tallow', wait: 500 },
    { who: 'tallow', say: 'And?', how: 'soft' },
    { who: 'boxer', say: 'It fits.', how: 'soft', to: [0, 0.4, 8], shot: { on: ['boxer'], tilt: 97, wide: 1.7 }, wait: 1200 },
    { who: 'tallow', say: 'You should have *said.*', how: 'soft', to: 'boxer', shot: { on: ['boxer', 'tallow'], turn: 4, tilt: 92, wide: 1.5 } },
    { who: 'boxer', say: 'You were counting. You\'d got to sixty. I didn\'t want to spoil it.', how: 'soft', to: 'tallow', wait: 900 },
    { who: 'nettle', say: 'Are you two being *sad?* There are twenty-eight men over there!', to: 'boxer', shot: { on: ['nettle'], turn: 10, wide: 1.9 }, does: { nettle: 'loom' }, music: 0.6 },
    { who: 'clarion', say: 'Perhaps a *speech.* I have one prepared. It begins with my childh–', to: 'boxer', cut: true, shot: { on: ['pockets', 'clarion'], turn: -14, wide: 1.4 }, does: { clarion: 'hop' } },
    { who: 'nettle', say: 'NO!', how: 'shout', to: 'clarion', does: { clarion: 'fright', pockets: 'no' } },
    { who: 'nettle', say: 'Stand close. Hit whatever\'s nearest. Nobody goes home in a cart. *There.* Speech.', to: 'clarion', shot: { on: ['nettle', 'quill'], turn: 14, tilt: 90, wide: 1.4 }, pose: { nettle: 'proud' } },
    { who: 'clarion', say: '... That was actually quite good.', how: 'soft', to: 'nettle', shot: { on: ['pockets', 'clarion'], turn: -14, wide: 1.4 }, does: { pockets: 'nod' }, wait: 300 },
    { who: 'quill', say: 'And if it isn\'t *enough?*', how: 'soft', to: 'boxer', shot: { on: ['quill'], turn: 14, wide: 1.8 } },
    { who: 'boxer', say: 'Then we hold on a bit longer.', to: 'quill', shot: { on: HOST, wide: 1.3, tilt: 95, ms: 6000, from: { wide: 3.4, turn: -24 } }, pose: all(HOST, 'tower'), sound: 'stomp', music: 1 },
  ],
};

/** Boxer has been told to rest. */
export const DEED_PROLOGUE = {
  place: 'barn-awake', bare: true, holds: [4, 5],
  cast: cast('boxer', 'tallow'),
  stand: { boxer: [-0.7, 4.2, 0.2], tallow: [0.9, 4.7, -0.5] },
  beats: [
    { title: 'The barn, the morning after.', shot: { on: ['boxer', 'tallow'], tilt: 86, wide: 1.6, ms: 5200, from: { wide: 7, tilt: 84, up: 1.7 } }, pose: { boxer: 'rest' }, looks: { boxer: 'tallow', tallow: 'boxer' }, music: 0.4, wait: 3400 },
    { who: 'boxer', say: 'I\'ll be up in a minute.', how: 'soft', to: 'tallow', does: { boxer: 'shiver' } },
    { who: 'tallow', say: 'You\'ll be up on *Thursday.*', to: 'boxer' },
    { who: 'boxer', say: 'What\'s today?', how: 'soft' },
    { who: 'tallow', say: 'Friday.', wait: 600 },
    { who: 'boxer', say: 'Who\'ll stand at the front?', how: 'soft', to: 'tallow', shot: { on: ['boxer'], turn: -10, wide: 1.7 } },
    { who: 'tallow', say: 'We\'ll take turns. It turns out there\'s a *lot* of front. We never noticed.', how: 'soft', to: 'boxer', shot: { on: ['tallow'], turn: 12, wide: 1.8 }, wait: 700 },
    { who: 'boxer', say: 'I could stand *near* it.', to: 'tallow', shot: { on: ['boxer', 'tallow'], wide: 1.5 }, pose: { boxer: 'easy' } },
    { shot: { on: ['boxer', 'tallow'], wide: 1.5 }, pose: { boxer: 'rest' }, does: { boxer: 'sag' }, sound: 'heavy', wait: 1100 },
    { who: 'tallow', say: 'You could *lie* near it. You\'re doing that beautifully.', how: 'soft', to: 'boxer' },
    { who: 'boxer', say: 'Tallow? Don\'t be hard on him. He\'ll be frightened.', how: 'soft', to: 'tallow', shot: { on: ['boxer'], turn: -10, tilt: 92, wide: 1.5 }, music: 0.15, wait: 1200 },
  ],
};

const YARD = ['tallow', 'nettle', 'quill', 'marrow'];
/** A man owns everything, including the noises. */
export const DEED_INTRO = {
  bare: true, holds: [5, 5],
  cast: [['tallow', 3, 7], ['nettle', 2, 7], ['quill', 4, 7], ['marrow', 1, 7], ['thrale', 3, 1]],
  stand: { thrale1: [0, -3.3, 0], tallow: [0.3, 4.1, 0], nettle: [-1, 3.7, 0.2], quill: [1.6, 4.3, -0.3], marrow: [-2.5, 4.5, 0.4] },
  beats: [
    { title: 'The farmhouse. The last door on the farm.', shot: { on: ['thrale1'], tilt: 86, wide: 3, ms: 5600, from: { wide: 8, tilt: 84, up: 1.7 } }, turns: all(YARD, Math.PI), looks: { ...all(YARD, 'thrale1'), thrale1: 'nettle' }, music: 0.6, wait: 3600 },
    { who: 'thrale1', say: 'NOT ONE STEP FURTHER!', how: 'shout', to: 'nettle', does: { thrale1: 'point' }, shot: { on: ['thrale1'], tilt: 92, wide: 2.4 } },
    { who: 'thrale1', say: 'I have it in *writing!*', to: 'nettle', pose: { thrale1: 'proud' } },
    { shot: { on: ['nettle'], turn: -10, tilt: 92, wide: 1.8 }, turns: { nettle: 0.2, tallow: 0, quill: -0.3, marrow: 0.4 }, looks: { nettle: 'tallow' }, does: { nettle: 'stamp' }, sound: 'step', wait: 1100 },
    { who: 'thrale1', say: 'That was a *step!* I saw that!', to: 'nettle', shot: { on: ['thrale1'], tilt: 90, wide: 2 }, does: { thrale1: 'hop' } },
    { who: 'nettle', say: 'What, *this* one?', to: 'thrale1', shot: { on: ['nettle', 'tallow'], turn: -10, wide: 1.5 }, then: { nettle: 'stamp' }, wait: 400 },
    { who: 'thrale1', say: 'Stop it! I own that *path!* I own those *hooves!* I own the *noise* they make!', to: 'nettle', shot: { on: ['thrale1'], tilt: 90, wide: 1.8 }, does: { thrale1: 'shiver' } },
    { who: 'marrow', say: 'Moo.', to: 'marrow', shot: { on: ['marrow'], turn: -12, tilt: 95, wide: 1.8 }, wait: 900, music: 0.2 },
    { who: 'thrale1', say: 'And *THAT!*', how: 'shout', to: 'marrow', shot: { on: ['thrale1'], tilt: 90, wide: 2.2 }, does: { thrale1: 'hop' }, music: 0.6 },
    { who: 'quill', say: 'I should like to see the paperwork.', to: 'thrale1', shot: { on: ['quill'], turn: 12, wide: 1.9 }, pose: { quill: 'proud' } },
    { who: 'tallow', say: 'We were asked not to be hard on you. Boxer asked.', to: 'thrale1', shot: { on: ['tallow'], tilt: 92, wide: 1.8 }, music: 0.2 },
    { who: 'thrale1', say: 'Boxer? Which one\'s *Boxer?*', to: 'tallow', shot: { on: ['thrale1'], tilt: 90, wide: 1.8 }, does: { thrale1: 'tilt' }, wait: 300 },
    { shot: { on: YARD, wide: 1.5, tilt: 90 }, looks: { nettle: 'tallow', quill: 'tallow', marrow: 'tallow', tallow: 'thrale1' }, still: true, music: 0, wait: 1700 },
    { who: 'tallow', say: 'He carried your coal for nine winters. You never learned his *name.*', how: 'soft', still: false, to: 'thrale1', shot: { on: ['tallow'], tilt: 94, wide: 1.5 }, wait: 800 },
    { who: 'nettle', say: '*Now* can I be hard on him?', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -10, wide: 1.5 } },
    { who: 'tallow', say: 'Yes, love. Off that porch, and off this *farm.*', to: 'nettle', shot: { on: YARD, wide: 1.4, tilt: 95, ms: 5000, from: { wide: 3, turn: 22 } }, pose: all(YARD, 'tower'), does: { marrow: 'stamp' }, sound: 'heavy', music: 1 },
  ],
};

// The acted openings of campaign 2. How to write one is explained in ui/play.js.
// Every battlefield is finished to the north and bare to the south, so people stand facing the player and the camera stays on that side.
const all = (ids, what) => Object.fromEntries(ids.map((id) => [id, what]));
const cast = (...kinds) => kinds.map((kind, i) => [kind, 1 + (i % 5), 7 + Math.floor(i / 5)]);

const DARK = ['boxer', 'tallow', 'nettle', 'quill'];
/** The farm is saving light, by sitting in the dark and walking into each other. */
export const STAKES_PROLOGUE = {
  place: 'barn-awake', bare: true, holds: [5, 4],
  cast: cast(...DARK),
  stand: { boxer: [1.1, 3.6, -0.1], tallow: [-0.4, 4.2, 0], nettle: [-1.8, 4.1, 0.3], quill: [2.5, 4.5, -0.3] },
  beats: [
    { title: 'The long barn, three weeks on. Half the lamps are out.', shot: { on: DARK, wide: 1.8, tilt: 87, ms: 5600, from: { wide: 8, tilt: 84, up: 1.7 } }, pose: { boxer: 'duck', tallow: 'slump', nettle: 'easy' }, looks: all(DARK, 'ahead'), music: 0.4, wait: 3600 },
    { who: 'nettle', say: 'Who\'s *that?*', how: 'whisper', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -14, wide: 1.5 } },
    { who: 'tallow', say: 'It\'s me, Nettle.', to: 'nettle' },
    { who: 'nettle', say: 'Who\'s that *breathing?*', how: 'whisper', to: 'boxer' },
    { who: 'boxer', say: 'Sorry.', how: 'soft', to: 'nettle', shot: { on: ['boxer'], turn: -8, tilt: 92, wide: 1.8 } },
    { who: 'tallow', say: 'We\'re *saving* it. We sit in the dark, and we save.', to: 'nettle', shot: { on: ['nettle', 'tallow'], turn: -14, wide: 1.5 } },
    { who: 'nettle', say: 'I\'ve been saving since *Tuesday.* I\'ve saved my shin into every bucket we own.', to: 'tallow', does: { nettle: 'stamp' } },
    { shot: { on: ['quill'], turn: 12, wide: 1.9 }, sound: 'chain', does: { quill: 'shiver' }, looks: all(DARK, 'quill'), wait: 900 },
    { shot: { on: ['quill'], turn: 12, wide: 1.6 }, still: true, music: 0, pose: { quill: 'slump' }, wait: 1300 },
    { who: 'quill', say: 'My arm has stopped four times tonight. I tap it, and it starts.', still: false, to: 'tallow', does: { quill: 'nod' }, sound: 'step', music: 0.3 },
    { who: 'nettle', say: 'What if you tap it and it *doesn\'t?*', to: 'quill', shot: { on: ['nettle', 'tallow'], turn: -14, wide: 1.5 } },
    { who: 'quill', say: 'I have been tapping *harder.*', how: 'soft', to: 'nettle', shot: { on: ['quill'], turn: 12, wide: 1.9 }, wait: 500 },
    { who: 'quill', say: 'Saving doesn\'t make any more of it. I have checked. We are running *down.*', to: 'tallow', pose: { quill: 'easy' } },
    { who: 'boxer', say: 'The lantern was brighter up the hill. When I walked it round.', to: 'quill', shot: { on: ['boxer', 'quill'], wide: 1.5, tilt: 90 } },
    { who: 'quill', say: 'Brighter by how *much?*', to: 'boxer', does: { quill: 'hop' } },
    { who: 'boxer', say: 'I could see my feet.', to: 'quill', wait: 400 },
    { who: 'quill', say: 'You can\'t see them *now?*', to: 'boxer' },
    { who: 'boxer', say: 'I\'ve been guessing.', how: 'soft', to: 'quill', shot: { on: ['boxer'], turn: -8, tilt: 94, wide: 1.8 } },
    { who: 'nettle', say: 'That was my *TAIL!*', how: 'shout', to: 'boxer', shot: { on: ['nettle', 'tallow'], turn: -14, wide: 1.6 }, does: { nettle: 'fright' }, sound: 'step' },
    { who: 'boxer', say: 'I guessed wrong.', how: 'soft', to: 'nettle', shot: { on: ['boxer'], turn: -8, tilt: 94, wide: 1.8 }, pose: { boxer: 'mourn' } },
    { who: 'quill', say: 'Boots. *Everyone.* We are going up that hill.', to: 'tallow', shot: { on: DARK, wide: 1.6, tilt: 92, ms: 4500, from: { wide: 3 } }, pose: { quill: 'tower', boxer: 'easy', tallow: 'easy' }, music: 0.9 },
  ],
};

const HILL = ['quill', 'tallow', 'nettle'];
/** The politest man in the world is stealing the hill. */
export const STAKES_INTRO = {
  bare: true, holds: [1, 5],
  cast: [['quill', 4, 7], ['tallow', 3, 7], ['nettle', 2, 7], ['surveyor', 3, 1]],
  stand: { quill: [1.5, 4.5, -0.25], tallow: [0.1, 4.7, 0], nettle: [-1.4, 4.2, 0.3], surveyor1: [0.4, -1.6, 0] },
  beats: [
    { title: 'The top of the hill, before dawn.', shot: { on: HILL, wide: 1.8, tilt: 86, ms: 6000, from: { wide: 9, tilt: 84, up: 1.8 } }, looks: all(HILL, [0, 6, -6]), music: 0.7, wait: 4000 },
    { who: 'quill', say: 'It\'s *twice* as bright. The light comes down here. It must do it every night.', how: 'soft', to: 'tallow', shot: { on: ['quill', 'tallow'], turn: 10, tilt: 92, wide: 1.5 }, looks: { quill: [0, 6, -6] } },
    { who: 'tallow', say: 'Three weeks in the dark. And it was up *here,* with nobody to catch it.', how: 'soft', to: 'quill', wait: 500 },
    { who: 'quill', say: 'I could *build* something to catch it. Something tall, with arms, that goes–', to: 'tallow', cut: true, does: { quill: 'hop' }, music: 0.9 },
    { who: 'surveyor1', say: 'I *say!* Would you mind awfully not standing on the line?', to: 'nettle', shot: { on: ['surveyor1'], tilt: 88, wide: 2.6 }, turns: all(HILL, Math.PI), looks: all(HILL, 'surveyor1'), music: 0.2 },
    { shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.6 }, turns: { nettle: 0.3, tallow: 0, quill: -0.25 }, looks: { nettle: [-1.4, 0, 5], tallow: [-1.4, 0, 5] }, wait: 900 },
    { who: 'nettle', say: 'What *line?*', to: 'surveyor1' },
    { who: 'surveyor1', say: 'It\'s under your left hoof. No, my fault entirely. It\'s a *new* line.', to: 'nettle', shot: { on: ['surveyor1'], tilt: 88, wide: 2 }, does: { surveyor1: 'point' } },
    { who: 'nettle', say: 'Whose is it?', to: 'surveyor1', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 } },
    { who: 'surveyor1', say: 'The Company\'s. So is the hill, by breakfast. I *am* sorry. Is that your scarf? *Lovely* scarf.', to: 'quill', shot: { on: ['surveyor1'], tilt: 88, wide: 1.8 }, pose: { surveyor1: 'proud' } },
    { who: 'nettle', say: 'I don\'t know how to *fight* this one.', how: 'whisper', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.4 } },
    { who: 'tallow', say: 'Same as the others, love. But say *excuse me.*', how: 'whisper', to: 'nettle' },
    { who: 'surveyor1', say: 'Six stakes, you see. When the sun can see all six, it\'s ours. It\'s terribly *clever.*', to: 'quill', shot: { on: ['surveyor1'], tilt: 88, wide: 2.6 } },
    { who: 'quill', say: 'And if there were *five?*', to: 'surveyor1', shot: { on: ['quill'], turn: 10, wide: 1.9 }, does: { quill: 'tilt' } },
    { who: 'surveyor1', say: 'Oh, then we\'d have to start all over ag– *oh dear.*', to: 'quill', shot: { on: ['surveyor1'], tilt: 88, wide: 1.8 }, does: { surveyor1: 'recoil' }, wait: 500 },
    { who: 'nettle', say: '*Excuse me.*', to: 'surveyor1', shot: { on: ['nettle'], turn: -12, tilt: 94, wide: 1.8 }, does: { nettle: 'stamp' }, sound: 'heavy' },
    { who: 'quill', say: 'All six, before sunrise. I need this hill. I\'ve just thought of something *enormous.*', to: 'tallow', shot: { on: HILL, wide: 1.6, tilt: 94, ms: 5000, from: { wide: 3.4, turn: 20 } }, pose: all(HILL, 'tower'), turns: { surveyor1: 0 }, music: 1 },
  ],
};

const PIT = ['boxer', 'tallow', 'quill', 'nettle'], RIM = [2.6, 5.2, -5];
/** Boxer has been awake for four nights, and says so with his eyes shut. */
export const QUARRY_INTRO = {
  bare: true, holds: [3, 4],
  cast: cast(...PIT),
  voices: { blaster: { name: 'A man on the rim', side: 'humans', at: RIM } },
  stand: { boxer: [-0.4, 4.4, 0], tallow: [1.15, 4.7, -0.3], quill: [2.6, 4.9, -0.4], nettle: [-1.9, 4.8, 0.4] },
  beats: [
    { title: 'The chalk quarry. Every stack is perfectly square.', shot: { on: PIT, wide: 1.7, tilt: 86, ms: 5800, from: { wide: 8, tilt: 82, up: 1.7 } }, pose: { boxer: 'tower' }, looks: { tallow: 'boxer', quill: 'boxer', nettle: 'boxer', boxer: 'ahead' }, music: 0.6, wait: 3800 },
    { who: 'tallow', say: 'Have you been stood there all night? *Again?*', to: 'boxer', shot: { on: ['boxer', 'tallow'], turn: 8, tilt: 90, wide: 1.5 } },
    { who: 'boxer', say: 'No.', to: 'tallow' },
    { who: 'nettle', say: 'There\'s a *cobweb* on you.', to: 'boxer', shot: { on: ['nettle', 'boxer'], turn: -10, wide: 1.4 } },
    { who: 'boxer', say: 'It\'s new.', how: 'soft', to: 'nettle' },
    { who: 'nettle', say: 'It\'s got a *spider!*', to: 'boxer', does: { nettle: 'loom' } },
    { who: 'tallow', say: 'That\'s four nights. I counted.', to: 'boxer', shot: { on: ['boxer', 'tallow'], turn: 8, tilt: 90, wide: 1.5 } },
    { who: 'boxer', say: 'They sleep better if somebody\'s standing up.', how: 'soft', to: 'tallow', pose: { boxer: 'easy' }, wait: 700 },
    { who: 'tallow', say: 'And who stands up for *you?*', how: 'soft', to: 'boxer', music: 0.3, wait: 700 },
    { who: 'boxer', say: 'That\'s a good question. I\'ll just have a think about...', how: 'soft', to: 'tallow', shot: { on: ['boxer'], tilt: 93, wide: 1.8 }, then: { boxer: 'sag' }, wait: 300 },
    { shot: { on: ['boxer'], tilt: 93, wide: 1.6 }, pose: { boxer: 'mourn' }, looks: all(PIT, 'boxer'), music: 0, wait: 2000 },
    { who: 'nettle', say: 'Has he... is he *asleep?*', how: 'whisper', to: 'quill', shot: { on: PIT, wide: 1.6, tilt: 88 } },
    { who: 'boxer', say: 'No.', how: 'soft', to: 'nettle' },
    { who: 'quill', say: 'His *eyes* are shut.', how: 'whisper', to: 'nettle', shot: { on: ['quill'], turn: 12, wide: 1.9 } },
    { who: 'boxer', say: 'I\'m resting them. One at a time.', how: 'soft', to: 'quill', shot: { on: ['boxer'], tilt: 93, wide: 1.7 } },
    { who: 'boxer', say: 'Is the stone straight?', how: 'soft', to: 'quill' },
    { who: 'quill', say: 'To within half a millimetre. It\'s the best stone I ever saw. Go to *bed,* Boxer.', how: 'soft', to: 'boxer', shot: { on: ['quill'], turn: 12, wide: 1.8 } },
    { who: 'tallow', say: 'Shh. Nobody make a sound. Let him have one quiet *minute–*', how: 'whisper', to: 'nettle', cut: true, shot: { on: PIT, wide: 1.6, tilt: 88 } },
    { who: 'blaster', say: 'MORNING ALL! QUARRY\'S SHUTTING! *MIND YOUR HEADS!*', how: 'shout', shot: { on: PIT, wide: 3, tilt: 80 }, does: all(PIT, 'fright'), looks: all(PIT, RIM), signs: all(PIT, '!'), sound: 'heavy', music: 0.6 },
    { who: 'boxer', say: 'I\'m *up.*', to: 'tallow', shot: { on: ['boxer'], tilt: 95, wide: 1.8 }, pose: { boxer: 'tower' }, does: { boxer: 'stamp' } },
    { who: 'nettle', say: 'He\'s got a box. It says *DANGER.* He\'s *whistling.*', to: 'quill', shot: { on: ['nettle', 'boxer'], turn: -10, wide: 1.5 }, looks: { nettle: RIM } },
    { who: 'quill', say: 'He is going to blow up my *stacks!* They\'re *SQUARE!*', how: 'shout', to: 'blaster', shot: { on: ['quill'], turn: 12, wide: 2 }, does: { quill: 'honk' } },
    { who: 'tallow', say: 'If you see a fuse, *pull* it. If you can\'t reach it, run. Keep one stack standing.', to: 'nettle', shot: { on: ['boxer', 'tallow'], turn: 8, tilt: 90, wide: 1.5 } },
    { who: 'boxer', say: 'And then bed.', to: 'tallow', shot: { on: PIT, wide: 1.5, tilt: 94, ms: 4500, from: { wide: 3, turn: -20 } }, pose: all(PIT, 'tower'), music: 1 },
  ],
};

const LOAD = ['nettle', 'pockets', 'boxer', 'quill'], PONY = [0, 2.6, 3], UPROAD = [0, 2, -7];
/** Eight pins went into the wagon. Pockets has nine. */
export const TIMBER_INTRO = {
  holds: [6, 5],
  cast: cast(...LOAD),
  voices: { thimble: { name: 'Thimble', side: 'fold', at: PONY } },
  stand: { boxer: [2.75, 5.9, -0.4], pockets: [-1.15, 6.3, 0.2], nettle: [-2.6, 6, 0.4], quill: [1.35, 6.3, -0.2] },
  beats: [
    { title: 'The timber road, in the rain. Six beams for a mill.', shot: { on: LOAD, wide: 1.7, tilt: 85, ms: 5800, from: { wide: 8, tilt: 82, up: 1.8 } }, looks: all(LOAD, PONY), music: 0.6, wait: 3800 },
    { who: 'thimble', say: 'I want it known that I *hate* this wagon.', to: 'boxer', shot: { on: [[0.2, 1.6, 2.2]], turn: 62, tilt: 86, wide: 3.4 } },
    { who: 'boxer', say: 'You asked to pull it.', to: 'thimble' },
    { who: 'thimble', say: 'I want that known as *well.*' },
    { who: 'thimble', say: 'It took my mother to market. Today it\'s taking a windmill home. I wanted to be the one.', how: 'soft', music: 0.2, wait: 900 },
    { who: 'nettle', say: 'It still says MARKET on the side.', how: 'whisper', to: 'pockets', shot: { on: ['nettle', 'pockets'], turn: -10, wide: 1.4 }, music: 0.4 },
    { who: 'quill', say: 'I painted over that. It says *MILL.*', to: 'nettle', shot: { on: ['quill'], turn: 6, wide: 1.9 } },
    { who: 'nettle', say: 'It says *MILLKET.*', to: 'quill', shot: { on: ['nettle', 'pockets'], turn: -10, wide: 1.4 }, does: { nettle: 'laugh' } },
    { who: 'quill', say: 'It was *raining.*', to: 'nettle', shot: { on: ['quill'], turn: 6, wide: 1.9 }, does: { quill: 'sag' } },
    { who: 'pockets', say: 'Well, *I* put the wheels back on. All eight pins. I gave them all back. It hurt.', to: 'boxer', shot: { on: ['pockets'], tilt: 92, wide: 1.8 }, pose: { pockets: 'proud' } },
    { who: 'boxer', say: 'That was good of you.', to: 'pockets', shot: { on: ['quill', 'boxer'], turn: 6, wide: 1.6 } },
    { who: 'pockets', say: 'It was. Only, I\'ve still got *one.*', how: 'soft', to: 'boxer', shot: { on: ['pockets'], tilt: 92, wide: 1.8 }, does: { pockets: 'shifty' }, wait: 300 },
    { shot: { on: LOAD, wide: 1.6, tilt: 87 }, still: true, looks: all(['nettle', 'boxer', 'quill'], 'pockets'), music: 0, wait: 1500 },
    { who: 'thimble', say: 'You\'ve got one *WHAT?*', how: 'shout', still: false, does: { pockets: 'fright' }, to: 'pockets' },
    { who: 'quill', say: 'Which wheel. *Pockets.* Which *wheel.*', to: 'pockets', shot: { on: ['pockets', 'quill'], wide: 1.4 }, does: { quill: 'loom' } },
    { who: 'pockets', say: 'It might be a *spare!* Things have spares! I\'ve got four spare *spoons!*', to: 'quill', does: { pockets: 'recoil' } },
    { who: 'nettle', say: 'Shh! What\'s that *thumping?*', how: 'whisper', to: 'pockets', shot: { on: LOAD, wide: 2, tilt: 84 }, looks: all(LOAD, UPROAD), sound: 'heavy', music: 0.2, wait: 500 },
    { who: 'pockets', say: 'That\'s not the *wheel.* I\'d just like that noted.', how: 'whisper', to: 'nettle', shot: { on: ['nettle', 'pockets'], turn: -10, wide: 1.4 }, sound: 'heavy' },
    { who: 'quill', say: 'It\'s steam. They\'ve brought an *engine* up our road.', to: 'boxer', shot: { on: ['quill', 'boxer'], turn: 6, wide: 1.6 }, sound: 'heavy' },
    { who: 'quill', say: 'I need two beams. I would very much *like* six.', to: 'boxer' },
    { who: 'boxer', say: 'Then we\'ll walk beside her. All the way.', to: 'thimble', shot: { on: ['boxer'], tilt: 94, wide: 1.8 }, pose: { boxer: 'tower' } },
    { who: 'thimble', say: 'Clear me a road, and don\'t let them touch my *wood.* I can\'t believe I said that.', to: 'boxer', shot: { on: LOAD, wide: 1.6, tilt: 92, ms: 5000, from: { wide: 3.4, turn: -18 } }, pose: all(LOAD, 'tower'), music: 1 },
  ],
};

const HAUL = ['quill', 'tallow', 'nettle'];
/** Boxer cannot let go of the rope, and a ferret cannot be heard arriving. */
export const CAP_INTRO = {
  holds: [1, 5],
  cast: [['boxer', 3, 6], ['quill', 4, 7], ['tallow', 2, 7], ['nettle', 1, 7], ['hasp', 5, 7]],
  stand: { boxer: [0, 3.3, 0], quill: [1.45, 4.3, -0.4], tallow: [-1.45, 4.3, 0.4], nettle: [-2.8, 4.7, 0.5], hasp: [8, 5.5, 0] },
  beats: [
    { title: 'A windy night on the hill. The mill has no hat yet.', shot: { on: ['tallow', 'boxer', 'quill'], wide: 2, tilt: 88, ms: 6000, from: { wide: 9, tilt: 84, up: 2 } }, pose: { boxer: 'tower' }, looks: { boxer: 'ahead', ...all(HAUL, [0, 4, 0]) }, sound: 'chain', music: 0.7, wait: 4000 },
    { who: 'quill', say: 'Ten good pulls, and it\'s *on.* Is it too heavy?', to: 'boxer', shot: { on: ['boxer', 'quill'], turn: 8, tilt: 90, wide: 1.5 } },
    { who: 'boxer', say: 'No. It\'s nice. I know what it\'s for.', to: 'quill', wait: 400 },
    { who: 'nettle', say: 'What if your nose itches?', to: 'boxer', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 } },
    { who: 'boxer', say: 'It didn\'t.', to: 'nettle', shot: { on: ['boxer'], tilt: 94, wide: 1.8 }, wait: 700 },
    { who: 'boxer', say: 'It does now.', how: 'soft', to: 'nettle', does: { boxer: 'shiver' } },
    { who: 'tallow', say: '*Nettle.*', to: 'nettle', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, does: { nettle: 'shrug' } },
    { who: 'quill', say: 'I drew this in the dirt with one *toe,* Boxer. And you just picked it up.', how: 'soft', to: 'boxer', shot: { on: ['boxer', 'quill'], turn: 8, tilt: 90, wide: 1.5 }, music: 0.3 },
    { who: 'quill', say: 'You always know what things are for. It\'s the best thing about you.', how: 'soft', wait: 400 },
    { who: 'boxer', say: 'I thought it was my *height.*', how: 'soft', to: 'quill', wait: 700 },
    { who: 'tallow', say: 'Lanterns on the slope! They\'ve come up in the *dark,* the sneaking little *weasels–*', to: 'quill', cut: true, shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.7 }, looks: all(HAUL, [5, 1, 7]), signs: all(HAUL, '!'), walk: { hasp: [[2.7, 5]] } },
    { who: 'hasp', say: '*Ferrets,* madam. Weasels are a different family.', to: 'tallow', shot: { on: ['quill', 'hasp'], turn: 14, wide: 1.5 }, looks: all(['boxer', ...HAUL], 'hasp'), does: { quill: 'fright' }, music: 0 },
    { who: 'nettle', say: 'How long have you *been* there?', to: 'hasp', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, does: { nettle: 'recoil' } },
    { who: 'hasp', say: 'Since the nose, sir.', to: 'nettle', shot: { on: ['hasp'], turn: 14, wide: 1.8 }, wait: 700 },
    { who: 'nettle', say: 'I\'m a *she.*', to: 'hasp', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, does: { nettle: 'stamp' } },
    { who: 'hasp', say: 'Eleven men, madam. A box marked *Danger.* I believe they mean to cut the mill\'s legs off.', to: 'quill', shot: { on: ['quill', 'hasp'], turn: 14, wide: 1.5 }, music: 0.4 },
    { who: 'quill', say: 'Its *legs!* Boxer, let it down! We\'ll have to...', to: 'boxer', shot: { on: ['boxer', 'quill'], turn: 8, tilt: 90, wide: 1.6 }, does: { quill: 'honk' } },
    { who: 'boxer', say: 'If I let it down, it\'ll break.', to: 'quill', shot: { on: ['boxer'], tilt: 95, wide: 1.8 }, wait: 500 },
    { who: 'boxer', say: 'You go. I\'ll be here.', how: 'soft', to: 'quill', shot: { on: ['boxer'], tilt: 95, wide: 1.4, ms: 5000, from: { wide: 2.4 } }, music: 0.1, wait: 900 },
    { who: 'tallow', say: 'He can\'t *move,* so nobody gets near him. And mind those *legs.*', to: 'nettle', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, music: 0.7 },
    { who: 'boxer', say: 'Nettle? It\'s the left side.', to: 'nettle', shot: { on: ['boxer'], tilt: 94, wide: 1.8 }, wait: 300 },
    { who: 'nettle', say: '*After,* Boxer!', to: 'boxer', shot: { on: ['tallow', 'boxer', 'quill'], wide: 2, tilt: 93, ms: 4500, from: { wide: 4, turn: 20 } }, pose: all(HAUL, 'tower'), turns: { boxer: 0, tallow: 0, quill: 0 }, music: 1 },
  ],
};

const WALL = ['clarion', 'nettle', 'tallow', 'boxer', 'quill', 'gilt'], SMOKE = [0, 3, -14];
/** Nobody wants to be the one to mention the bell, so everybody talks about kettles. */
export const SMOKE_INTRO = {
  bare: true, holds: [0, 6],
  cast: cast(...WALL),
  stand: { boxer: [0.55, 5, 0], tallow: [-0.85, 5.4, 0.2], quill: [1.95, 5.6, -0.3], gilt: [3.3, 5.6, -0.5], nettle: [-2.2, 5.9, 0.3], clarion: [-3.6, 6, 0.5] },
  beats: [
    { title: 'Dawn, in hard frost. Four straight lines of smoke.', shot: { on: ['nettle', 'tallow', 'boxer', 'quill'], wide: 2, tilt: 90, ms: 7000, from: { wide: 8, tilt: 86, up: 2 } }, looks: all(WALL, SMOKE), turns: { nettle: 2.7, tallow: 3.1, boxer: 3.1, quill: -2.8, clarion: 2.6, gilt: -2.6 }, sound: 'stomp', music: 0.5, wait: 2600 },
    { shot: { on: ['tallow', 'boxer', 'quill'], wide: 2, tilt: 92 }, sound: 'stomp', wait: 1500 },
    { who: 'clarion', say: 'They\'re in *STEP.* I didn\'t know you could teach a kettle to march.', to: 'nettle', shot: { on: ['clarion', 'nettle'], turn: -14, wide: 1.5 }, turns: { clarion: 0.5, nettle: 0.3 }, does: { clarion: 'recoil' } },
    { who: 'nettle', say: 'It\'s four *kettles.* We\'ve done a kettle. We did one last week.', to: 'clarion' },
    { who: 'quill', say: 'Each one is the weight of the barn. They\'ll go through the mill and not *notice.*', to: 'nettle', shot: { on: ['quill', 'gilt'], turn: 12, wide: 1.5 }, turns: { quill: -0.3, gilt: -0.5 }, sound: 'stomp' },
    { who: 'nettle', say: 'Four *big* kettles.', how: 'soft', to: 'quill', shot: { on: ['clarion', 'nettle'], turn: -14, wide: 1.5 }, does: { nettle: 'gulp' } },
    { who: 'clarion', say: 'I could shout at them.', to: 'tallow', pose: { clarion: 'proud' } },
    { who: 'quill', say: 'They haven\'t any *ears.*', to: 'clarion', shot: { on: ['quill', 'gilt'], turn: 12, wide: 1.5 } },
    { who: 'clarion', say: 'That\'s never stopped *Nettle.*', to: 'quill', shot: { on: ['clarion', 'nettle'], turn: -14, wide: 1.5 }, looks: { nettle: 'clarion' }, wait: 400 },
    { who: 'gilt', say: 'Then somebody ought to say it. This is what the *bell* is for.', how: 'soft', to: 'tallow', shot: { on: ['gilt'], turn: 14, tilt: 90, wide: 1.9 }, music: 0.1 },
    { shot: { on: ['nettle', 'tallow', 'boxer', 'quill'], wide: 1.7, tilt: 89 }, still: true, turns: { tallow: 0.2, boxer: 3.1 }, looks: all(WALL.filter((id) => id !== 'boxer'), 'boxer'), sound: 'stomp', wait: 2000 },
    { who: 'tallow', say: 'Boxer. You don\'t *have* to.', how: 'soft', still: false, to: 'boxer', shot: { on: ['tallow', 'boxer'], turn: -6, wide: 1.5 } },
    { who: 'boxer', say: 'It\'s all right. I\'ve been down to see it.', to: 'tallow', turns: { boxer: 0 }, wait: 300 },
    { who: 'boxer', say: 'It knows my name now.', how: 'soft', to: 'tallow', shot: { on: ['boxer'], tilt: 95, wide: 1.6 }, wait: 1200 },
    { who: 'nettle', say: 'That is *not* as comforting as you think it is.', to: 'boxer', shot: { on: ['clarion', 'nettle'], turn: -14, wide: 1.5 }, music: 0.3 },
    { who: 'boxer', say: 'I told it yours, too.', to: 'nettle', shot: { on: ['boxer'], tilt: 94, wide: 1.8 }, wait: 300 },
    { who: 'nettle', say: '*WHY?*', how: 'shout', to: 'boxer', shot: { on: ['clarion', 'nettle'], turn: -14, wide: 1.6 }, does: { nettle: 'fright' } },
    { who: 'boxer', say: 'It asked who my friends were.', how: 'soft', to: 'nettle', shot: { on: ['boxer', 'quill'], turn: 4, wide: 1.6 }, wait: 700 },
    { who: 'quill', say: 'They can\'t be frightened. So we *break* them, or we slow them until it rings.', to: 'tallow', shot: { on: ['quill', 'gilt'], turn: 12, wide: 1.5 }, sound: 'stomp' },
    { who: 'tallow', say: 'We\'ll make it a *short* one, then. Get him home for his dinner.', to: 'boxer', shot: { on: ['nettle', 'tallow', 'boxer', 'quill'], wide: 1.7, tilt: 95, ms: 5000, from: { wide: 3.6 } }, turns: all(WALL, 0), pose: all(WALL, 'tower'), sound: 'stomp', music: 1 },
  ],
};

const DITCH = ['nettle', 'tallow', 'pockets', 'hasp'], CAMP = [0, 1.5, -3];
/** Four of them have to be quiet, and one of them is Nettle. */
export const CAMP_INTRO = {
  bare: true, holds: [0, 5],
  cast: [['pockets', 3, 7], ['tallow', 2, 7], ['nettle', 1, 7], ['hasp', 5, 7]],
  stand: { pockets: [0.55, 4.7, 0], tallow: [-0.75, 5.1, 0.1], nettle: [-2.05, 5.2, 0.4], hasp: [1.75, 4.9, -0.3] },
  beats: [
    { title: 'A ditch by the Company\'s camp. Nobody makes a sound.', shot: { on: DITCH, wide: 1.7, tilt: 85, ms: 6000, from: { wide: 8, tilt: 83, up: 1.8 } }, pose: all(DITCH, 'sneak'), looks: { nettle: CAMP, tallow: CAMP, pockets: CAMP, hasp: 'pockets' }, music: 0.4, wait: 3800 },
    { who: 'pockets', say: 'Two locks, four lamps, and a tea urn. Lovely. Just the *three* of us, then.', how: 'whisper', to: 'tallow', shot: { on: ['tallow', 'pockets'], wide: 1.4 } },
    { who: 'hasp', say: 'Good evening.', how: 'whisper', to: 'pockets', shot: { on: ['pockets', 'hasp'], turn: 10, wide: 1.5 }, does: { pockets: 'fright' }, signs: { pockets: '!' }, music: 0 },
    { who: 'nettle', say: 'How does he *DO* that?', how: 'shout', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, does: { nettle: 'recoil' } },
    { shot: { on: DITCH, wide: 1.6, tilt: 88 }, still: true, pose: all(DITCH, 'duck'), looks: all(DITCH, CAMP), wait: 1700 },
    { who: 'tallow', say: 'That was a *shout,* love.', how: 'whisper', still: false, to: 'nettle', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, pose: all(DITCH, 'sneak') },
    { who: 'nettle', say: 'That was my *whisper!*', how: 'shout', to: 'tallow', does: { nettle: 'stamp' } },
    { who: 'hasp', say: 'Miss Gilt thought you might like some company. In case of *doors.*', how: 'whisper', to: 'pockets', shot: { on: ['pockets', 'hasp'], turn: 10, wide: 1.5 }, music: 0.3 },
    { who: 'pockets', say: 'I have never needed help with a door in my *life.*', how: 'whisper', to: 'hasp', pose: { pockets: 'proud' } },
    { who: 'hasp', say: 'No, sir. I expect that\'s why she thought of it.', how: 'whisper', to: 'pockets', wait: 500 },
    { who: 'pockets', say: 'What does *that* mean?', how: 'whisper', to: 'tallow', shot: { on: ['tallow', 'pockets'], wide: 1.4 }, does: { pockets: 'shifty' } },
    { who: 'tallow', say: 'Eyes front. Powder, boiler, plans, tea. Four things, then *out.* Nobody plays the hero.', how: 'whisper', to: 'nettle', pose: { pockets: 'sneak' } },
    { who: 'nettle', say: 'What if there\'s a *really good* opportunity to play the hero?', how: 'whisper', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, does: { nettle: 'loom' } },
    { who: 'tallow', say: '*Nettle.*', how: 'whisper', to: 'nettle' },
    { who: 'nettle', say: 'I\'m only asking what the *size* of it would have to be.', how: 'whisper', to: 'tallow' },
    { who: 'tallow', say: 'Boxer\'s lying on his side in that barn. He can\'t lift his *head.*', how: 'soft', to: 'nettle', shot: { on: ['tallow'], turn: -6, wide: 1.7 }, music: 0.1, wait: 500 },
    { who: 'tallow', say: 'So we\'ll do it the small way. Tonight, small is what he *needs.*', how: 'soft', to: 'nettle', wait: 700 },
    { who: 'nettle', say: 'I can do small.', how: 'whisper', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.4 }, pose: { nettle: 'duck' }, wait: 400 },
    { who: 'hasp', say: 'Mind the lamps. Walk through one if you must. Never *stop* in one.', how: 'whisper', to: 'nettle', shot: { on: ['pockets', 'hasp'], turn: 10, wide: 1.5 }, music: 0.4 },
    { who: 'pockets', say: 'I was *about* to say that.', how: 'whisper', to: 'hasp', does: { pockets: 'sag' } },
    { who: 'nettle', say: 'Can we steal the *urn?*', how: 'whisper', to: 'pockets', shot: { on: DITCH, wide: 1.6, tilt: 90 } },
    { who: 'pockets', say: 'Nettle, my old love, we can do something *much worse* to it.', how: 'whisper', to: 'nettle', shot: { on: ['pockets'], tilt: 94, wide: 1.6, ms: 4500, from: { wide: 3.2 } }, pose: { pockets: 'proud' }, music: 1 },
  ],
};

const STEPS = ['nettle', 'tallow', 'quill', 'pockets', 'clarion'], BARN = [-5, 1, 9], TREES = [0, 1, -9];
/** They stole a hundred men's tea. */
export const RING_INTRO = {
  bare: true, holds: [1, 8],
  cast: cast(...STEPS),
  stand: { nettle: [-2.7, 4.5, 0.5], tallow: [-1.35, 4.7, 0.2], quill: [0, 4.4, 0], pockets: [1.3, 4.8, -0.2], clarion: [2.6, 4.5, -0.4] },
  beats: [
    { title: 'The longest night. Lanterns are coming out of the trees.', shot: { on: ['tallow', 'quill', 'pockets'], wide: 2, tilt: 88, ms: 6500, from: { wide: 9, tilt: 85, up: 2 } }, looks: all(STEPS, TREES), turns: { nettle: 2.7, tallow: 3, pockets: -2.9, clarion: -2.7 }, pose: { quill: 'bent' }, music: 0.6, wait: 4300 },
    { who: 'clarion', say: 'I got to two hundred. Then I ran out of *numbers.*', to: 'pockets', shot: { on: ['pockets', 'clarion'], turn: 12, wide: 1.5 }, turns: { pockets: -0.2, clarion: -0.4 } },
    { who: 'pockets', say: 'Good news! Their powder\'s damp, their boilers wobble, and they\'ve had no tea for a *week.*', to: 'clarion', pose: { pockets: 'proud' } },
    { who: 'clarion', say: 'So they\'re *weaker?*', to: 'pockets', does: { clarion: 'hop' } },
    { who: 'pockets', say: 'So they\'re *FURIOUS.*', to: 'clarion', does: { pockets: 'sag' }, wait: 400 },
    { who: 'nettle', say: 'What did you *do* to that urn?', to: 'pockets', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, turns: { nettle: 0.5, tallow: 0.2 } },
    { who: 'pockets', say: 'Soap.', how: 'soft', to: 'nettle', looks: { pockets: 'ahead' }, shot: { on: ['pockets'], turn: 4, tilt: 92, wide: 1.8 }, wait: 500 },
    { who: 'tallow', say: 'A *week* of it?', to: 'pockets', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 } },
    { who: 'pockets', say: 'They\'re very *loyal* to that urn.', to: 'tallow', shot: { on: ['pockets', 'clarion'], turn: 12, wide: 1.5 }, does: { pockets: 'shrug' } },
    { who: 'nettle', say: 'Do we wake him?', how: 'soft', to: 'tallow', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 }, music: 0.1, wait: 600 },
    { note: 'They all look back at the barn. Boxer is asleep in the doorway, with a hen on him.', shot: { on: STEPS, wide: 1.5, tilt: 90, ms: 6000, from: { wide: 3 } }, looks: all(STEPS, BARN), turns: all(STEPS, -0.5), pose: { quill: 'easy' }, wait: 4600 },
    { who: 'tallow', say: 'Not yet. Every minute he sleeps is a minute he *keeps.*', how: 'soft', to: 'nettle', shot: { on: ['tallow'], turn: -8, wide: 1.7 }, looks: { tallow: BARN }, wait: 700 },
    { who: 'clarion', say: 'Whose hen is it?', how: 'whisper', to: 'pockets', shot: { on: ['pockets', 'clarion'], turn: 12, wide: 1.5 } },
    { who: 'pockets', say: 'Nobody\'s *asked* her.', how: 'whisper', to: 'clarion' },
    { who: 'quill', say: 'I ran the bell rope up here. We decide this time. Not that *thing.*', to: 'tallow', shot: { on: ['quill'], tilt: 92, wide: 1.8 }, pose: { quill: 'proud' }, sound: 'chain', music: 0.5 },
    { who: 'nettle', say: 'And who gets to pull it?', to: 'quill', shot: { on: ['nettle', 'tallow'], turn: -12, wide: 1.5 } },
    { who: 'quill', say: 'Whoever can *bear* to.', how: 'soft', to: 'nettle', shot: { on: ['quill'], tilt: 92, wide: 1.6 }, wait: 900 },
    { who: 'tallow', say: 'Then we hold. As long as we can.', to: 'quill', shot: { on: STEPS, wide: 1.6, tilt: 92, ms: 5000, from: { wide: 3.4, turn: -18 } }, turns: all(STEPS, 0), looks: all(['nettle', 'quill', 'pockets', 'clarion'], 'tallow'), music: 0.8, wait: 500 },
    { who: 'tallow', say: 'And then a bit *longer.*', to: 'nettle', shot: { on: ['tallow'], tilt: 95, wide: 1.6 }, pose: all(STEPS, 'tower'), music: 1 },
  ],
};

const MORNING = ['quill', 'tallow', 'nettle'];
/** Director Slate has costed the war, and would like it paid. */
export const BILL_INTRO = {
  bare: true, holds: [6, 3],
  cast: [['quill', 3, 7], ['tallow', 4, 7], ['nettle', 5, 7], ['slate', 3, 1]],
  stand: { quill: [1.1, 6, 0], tallow: [2.35, 5.9, -0.2], nettle: [3.6, 5.6, -0.4], slate1: [9, -2.6, 0] },
  beats: [
    { title: 'Morning, and thin sun. The mill is still standing. Mostly.', shot: { on: MORNING, wide: 2.2, tilt: 87, ms: 6200, from: { wide: 9, tilt: 84, up: 1.9 } }, pose: { quill: 'bent', tallow: 'slump', nettle: 'slump' }, looks: { quill: 'ahead', tallow: 'quill', nettle: 'quill' }, music: 0.4, wait: 4000 },
    { who: 'tallow', say: 'Come away and eat something.', how: 'soft', to: 'quill', shot: { on: ['quill', 'tallow'], turn: 8, wide: 1.5 } },
    { who: 'quill', say: 'I can\'t. I\'m holding the glue.', to: 'tallow' },
    { who: 'tallow', say: 'Well, put it *down.*', to: 'quill' },
    { who: 'quill', say: 'I *can\'t.*', how: 'soft', to: 'tallow', wait: 500 },
    { who: 'nettle', say: 'On *purpose?*', to: 'quill', shot: { on: ['tallow', 'nettle'], turn: 14, wide: 1.5 }, does: { nettle: 'loom' } },
    { who: 'quill', say: 'Not at *first.*', how: 'soft', to: 'nettle', shot: { on: ['quill'], turn: 6, wide: 1.8 } },
    { who: 'quill', say: 'It\'ll turn. It\'ll turn *crooked,* but it\'ll turn. I only need the morning–', to: 'tallow', cut: true, does: { quill: 'hop' }, walk: { slate1: [[1.2, -2.6]] }, music: 0.7 },
    { who: 'slate1', say: 'Then I *am* sorry to interrupt.', to: 'quill', shot: { on: ['slate1'], tilt: 88, wide: 2.2, ms: 4000, from: { wide: 3 } }, turns: { tallow: Math.PI, nettle: Math.PI, quill: 2.6 }, looks: all(MORNING, 'slate1'), pose: all(MORNING, 'easy'), music: 0, wait: 600 },
    { who: 'slate1', say: 'Eight tractors. Two hundred and nine hats. One tea urn. I\'ve brought the *bill.*', to: 'tallow', turns: { slate1: 0 }, shot: { on: ['slate1'], tilt: 90, wide: 1.9 }, music: 0.3 },
    { who: 'nettle', say: 'You *attacked* us!', to: 'slate1', shot: { on: ['tallow', 'nettle'], turn: 14, wide: 1.5 }, turns: { tallow: -0.2, nettle: -0.4, quill: 0 }, does: { nettle: 'stamp' } },
    { who: 'slate1', say: 'Yes. That\'s page *two.*', to: 'nettle', shot: { on: ['slate1'], tilt: 90, wide: 1.9 }, does: { slate1: 'nod' } },
    { who: 'nettle', say: 'What do *I* cost?', to: 'slate1', shot: { on: ['tallow', 'nettle'], turn: 14, wide: 1.5 }, pose: { nettle: 'proud' } },
    { who: 'slate1', say: 'Nettle, goat. Eleven hats, one fence, and a *trombone.*', to: 'nettle', shot: { on: ['slate1'], tilt: 90, wide: 1.9 } },
    { who: 'tallow', say: 'A *trombone?*', to: 'nettle', shot: { on: ['tallow', 'nettle'], turn: 14, wide: 1.5 }, does: { nettle: 'shifty' } },
    { who: 'nettle', say: 'It was *looking* at me.', how: 'soft', to: 'tallow' },
    { who: 'slate1', say: 'Or I can take the mill, and we\'ll call it settled. I\'m told it\'s cracked. I\'m not fussy.', to: 'quill', shot: { on: ['slate1'], tilt: 90, wide: 1.7 }, wait: 300 },
    { shot: { on: ['quill'], turn: 6, tilt: 92, wide: 1.6 }, still: true, looks: { quill: 'slate1', tallow: 'quill', nettle: 'quill' }, music: 0, wait: 1500 },
    { who: 'quill', say: 'It cracked at four this morning. *Told by whom?*', how: 'soft', still: false, to: 'slate1', wait: 500 },
    { who: 'slate1', say: 'Oh, one hears things. *Shall* we?', to: 'quill', shot: { on: ['slate1'], tilt: 92, wide: 1.6 }, does: { slate1: 'tilt' }, sound: 'heavy', music: 0.5 },
    { who: 'tallow', say: 'She doesn\'t scare. But she can *count.* So let\'s cost her more than it\'s worth.', to: 'nettle', shot: { on: ['tallow', 'nettle'], turn: 14, wide: 1.5 } },
    { who: 'nettle', say: 'I\'ll get my *trombone.*', to: 'tallow', does: { nettle: 'hop' } },
    { who: 'quill', say: 'Could somebody please *unstick* me first?', to: 'tallow', shot: { on: MORNING, wide: 1.8, tilt: 92, ms: 4800, from: { wide: 3.6, turn: 18 } }, pose: { tallow: 'tower', nettle: 'tower', quill: 'proud' }, music: 1 },
  ],
};

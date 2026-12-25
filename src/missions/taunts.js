// What the farmers shout during a battle, voice by voice. Every voice has an accent of its own, and nobody says a line twice in a battle.
//
//   when   turn: as their turn starts.  hit: they landed one.  hurt: they took one and are still there.  idle: the player is taking a while.  flee: off they go.
//   how    what they do as they say it. See src/scene/gestures.js.
//
// The recordings are cut by tools/make-voices.mjs, which knows each line by the same voice and id.
export const TAUNTS = {
  yorkshire: [
    { id: 'gravy', when: 'turn', how: 'point', say: 'Right! Who\'s first, and who\'s gravy?' },
    { id: 'bap', when: 'turn', how: 'thump', say: 'I\'ve \'ad tougher than thee in a bap!' },
    { id: 'field', when: 'turn', how: 'brandish', say: 'Get back in that field! Tha\'s not clocked off!' },
    { id: 'oats', when: 'hit', how: 'point', say: '\'Ave that! An\' it\'s comin\' out o\' thi oats!' },
    { id: 'graft', when: 'hit', how: 'brandish', say: 'Now THAT\'S what I call graft!' },
    { id: 'nan', when: 'hurt', how: 'shake', say: 'Is that it? Me nan \'its \'arder, an\' she\'s a vicar!' },
    { id: 'book', when: 'hurt', how: 'hop', say: 'Ow! Right! That\'s goin\' in t\'accident book!' },
    { id: 'hour', when: 'idle', how: 'shrug', say: 'Tek thi time, love! I\'m paid by th\' hour!' },
    { id: 'supervise', when: 'flee', say: 'I\'m not runnin\'! I\'m supervisin\' from over theer!' },
  ],
  dales: [
    { id: 'shut', when: 'turn', how: 'shrug', say: 'Tha can\'t come in. It\'s shut.' },
    { id: 'job', when: 'turn', how: 'thump', say: 'I\'ve one job. It\'s this gate. I\'m right good at it.' },
    { id: 'nil', when: 'hit', how: 'laugh', say: 'Gate, one. Livestock, nil.' },
    { id: 'paint', when: 'hurt', how: 'shake', say: '\'Ey! Mind t\'paintwork!' },
    { id: 'hurdle', when: 'hurt', how: 'shrug', say: 'That\'s a good \'urdle, is that. Leave it be.' },
    { id: 'stand', when: 'idle', how: 'shrug', say: 'I can stand \'ere all day. I \'ave done.' },
    { id: 'open', when: 'flee', say: 'It\'s open! It\'s open! Shut it after thee!' },
  ],
  cornish: [
    { id: 'still', when: 'turn', how: 'point', say: 'Stand still, my lover! You\'m puttin\' me off!' },
    { id: 'pasty', when: 'turn', how: 'laugh', say: 'I\'ve \'ad bigger\'n you off me pasty!' },
    { id: 'proper', when: 'hit', how: 'brandish', say: 'Proper job! Salted an\' all!' },
    { id: 'jam', when: 'hit', how: 'point', say: 'Jam first! Then cream! Then YOU!' },
    { id: 'seagulls', when: 'hurt', how: 'shake', say: 'Geddon! You\'m worse than they seagulls!' },
    { id: 'mind', when: 'hurt', how: 'hop', say: 'Mind me pasty!' },
    { id: 'dreckly', when: 'idle', how: 'shrug', say: 'I\'ll do \'ee dreckly! Don\'t \'ee rush me!' },
    { id: 'home', when: 'flee', say: 'I\'m off \'ome to Cornwall! Where \'tis civilised!' },
  ],
  scouse: [
    { id: 'chip', when: 'turn', how: 'beckon', say: 'Come \'ead, then! I\'ve fought bigger than you for a chip!' },
    { id: 'fours', when: 'turn', how: 'point', say: 'Ay! Get back on all fours, yer showin\' off!' },
    { id: 'mam', when: 'hit', how: 'brandish', say: 'Get in! Did yer see that? Did me mam see that?' },
    { id: 'coat', when: 'hurt', how: 'shake', say: 'Ay! This is me good coat!' },
    { id: 'itch', when: 'hurt', how: 'moon', say: 'Is right! Do the other side, it\'s got an itch!' },
    { id: 'livestock', when: 'idle', how: 'laugh', say: 'Boss, this. Gettin\' paid to watch livestock think.' },
    { id: 'butties', when: 'flee', say: 'Ta-ra! I was only \'ere for the butties!' },
  ],
  geordie: [
    { id: 'breakfasts', when: 'turn', how: 'thump', say: 'Howay, man! I\'ve had scarier breakfasts!' },
    { id: 'bedtime', when: 'turn', how: 'shoo', say: 'Gan hyem, man! It\'s past ya bedtime!' },
    { id: 'news', when: 'hit', how: 'bow', say: 'Whey aye! Did ye see that? Put that in the parish news!' },
    { id: 'spade', when: 'hurt', how: 'hop', say: 'Ow, man! That\'s me spade arm!' },
    { id: 'hen', when: 'hurt', how: 'flap', say: 'Haddaway! Ye hit like a wet hen!' },
    { id: 'tea', when: 'idle', how: 'beckon', say: 'Any time ye like, pet! Me tea\'s gannin\' cold!' },
    { id: 'engines', when: 'flee', say: 'They\'ve got engines in, man! ENGINES!' },
  ],
  cockney: [
    { id: 'pound', when: 'turn', how: 'beckon', say: 'Come on, then! Two for a pound, the lot o\' ya!' },
    { id: 'open', when: 'turn', how: 'point', say: 'Oi! \'Oo left the farm open?' },
    { id: 'refunds', when: 'hit', how: 'bow', say: '\'Ave some o\' that! No refunds!' },
    { id: 'whiskers', when: 'hurt', how: 'shake', say: 'Oi oi! Mind the whiskers!' },
    { id: 'pigeon', when: 'hurt', how: 'flap', say: 'That all ya got? I\'ve \'ad worse off a pigeon!' },
    { id: 'bus', when: 'idle', how: 'stamp', say: 'Any day now, sunshine! I\'ve got a bus to miss!' },
    { id: 'guv', when: 'flee', say: 'I\'m off, guv! I was never \'ere! You never saw me!' },
  ],
  scots: [
    { id: 'numpties', when: 'turn', how: 'moon', say: 'C\'mon, then, ya big hairy numpties!' },
    { id: 'haggis', when: 'turn', how: 'thump', say: 'Ah\'ve wrestled haggis wilder than youse!' },
    { id: 'sideways', when: 'hit', how: 'point', say: 'Aye! That\'s fer lookin\' at me sideways!' },
    { id: 'knee', when: 'hurt', how: 'hop', say: 'Och! Ye\'ve dunted ma good knee!' },
    { id: 'weather', when: 'hurt', how: 'laugh', say: 'Is that a punch, or is it the weather?' },
    { id: 'rain', when: 'idle', how: 'stamp', say: 'Take yer time! It\'s only rainin\' on ME!' },
    { id: 'mammy', when: 'flee', say: 'Nope! Nope! Ah\'m away hame tae ma mammy!' },
  ],
  welsh: [
    { id: 'hiding', when: 'turn', how: 'beckon', say: 'Come by \'ere, now, an\' get your \'iding, lovely!' },
    { id: 'hairy', when: 'turn', how: 'laugh', say: 'There\'s \'airy you are, for a soldier!' },
    { id: 'note', when: 'hit', how: 'bow', say: 'Oh, there\'s lovely! Did you \'ear the note on that?' },
    { id: 'singing', when: 'hurt', how: 'hop', say: 'Ach! Not the singin\' side!' },
    { id: 'mam', when: 'hurt', how: 'shake', say: 'I\'ll tell your mam, I will! I know your mam!' },
    { id: 'tidy', when: 'idle', how: 'shrug', say: 'Now in a minute, is it? Tidy. I\'ll wait.' },
    { id: 'choir', when: 'flee', say: 'Ta-ra, now! I\'ve left a choir in the oven!' },
  ],
  brummie: [
    { id: 'over', when: 'turn', how: 'shrug', say: 'Roight. Let\'s gerrit over with, bab.' },
    { id: 'break', when: 'turn', how: 'shoo', say: 'Goo on, gerrof! It\'s moi break in a minute!' },
    { id: 'one', when: 'hit', how: 'laugh', say: 'Oh, I did one! I never do one!' },
    { id: 'typical', when: 'hurt', how: 'shrug', say: 'Typical. That\'s just typical, that is.' },
    { id: 'ironed', when: 'hurt', how: 'stamp', say: 'Ow! I only ironed this Tuesday!' },
    { id: 'postman', when: 'idle', how: 'shrug', say: 'I could\'ve been a postman. Me mom said.' },
    { id: 'tara', when: 'flee', say: 'Tara a bit! I ay stoppin\'! I AY STOPPIN\'!' },
  ],
};

/** Who always talks the same way. */
export const VOICES = { foreman: 'yorkshire', gateman: 'dales', fowler: 'cornish' };
/** Hired Hands come from all over, so these are dealt out afresh for each battle, and none is used twice until all have been. */
export const HANDS = ['scouse', 'geordie', 'cockney', 'scots', 'welsh', 'brummie'];

/** Gives everyone who can talk a voice, as { unit id: voice }. Anyone in `dealt` keeps the one they have. */
export function dealVoices(units, dealt = {}, random = Math.random) {
  const out = {};
  let pack = [];
  for (const unit of units) {
    if (VOICES[unit.kind]) out[unit.id] = VOICES[unit.kind];
    else if (unit.kind === 'hand') {
      if (!pack.length) pack = HANDS.filter((voice) => !Object.values(dealt).includes(voice));
      if (!pack.length) pack = [...HANDS];
      out[unit.id] = HANDS.includes(dealt[unit.id]) ? dealt[unit.id] : pack.splice(Math.floor(random() * pack.length), 1)[0];
    }
  }
  return out;
}

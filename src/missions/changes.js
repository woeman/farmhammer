// Who changes, and before which mission. Each of these is a short scene of its own, ahead of the mission's story: a few words, the iron going on, and what
// somebody has to say about it. The stage is the one that battle/forms.js first shows in that mission. How a scene is written is explained in ui/play.js.

/** Two friends stand by `hero`, who gives something up and gets something worse. */
function change(hero, form, [left, right], title, before, after) {
  const close = hero === 'boxer' ? 2.7 : 2.3, aside = { [left]: [-2.6, 2.9, 0.8], [right]: [3.4, 2.8, -0.8] }, middle = { on: [hero, right], turn: -8, tilt: 88, wide: 1.7 };
  const say = ([who, say, more]) => ({ who, say, to: who === hero ? right : hero, ...more });
  return {
    bare: true, holds: null, last: null, forms: { [hero]: form - 1 },
    cast: [[hero, 3, 7], [left, 2, 7], [right, 4, 7]],
    stand: { [hero]: [0.4, 4, 0.25], [left]: [-1.6, 3.6, 0.6], [right]: [close, 4.1, -0.5] },
    beats: [
      ...before.map((line, i) => ({ ...say(line), ...(i === 0 && { title, shot: middle }) })),
      { film: 'graft', id: hero, form, aside, back: true },
      ...after.map((line, i) => ({ ...say(line), ...(i === 0 && { shot: { ...middle, wide: 1.5 } }), ...(i === after.length - 1 && { wait: 700 }) })),
    ],
  };
}

export const CHANGES = {
  'tool-yard': change('tallow', 1, ['nettle', 'boxer'], 'By the well. Something small fell there.', [
    ['boxer', 'It\'s only a lamp. It isn\'t even lit.'],
    ['tallow', 'Then it\'s *cold.* You don\'t leave a lamp out in the cold.'],
  ], [
    ['tallow', 'Oh. I can see everybody.'],
    ['nettle', 'Good. Is there any supper?', { to: 'tallow' }],
  ]),
  'market-wagon': change('nettle', 1, ['boxer', 'quill'], 'Behind the shed. Two legs are leaning on the wall.', [
    ['quill', 'Your knees are finished. I have been telling you since March.'],
    ['nettle', 'Then I\'ll have *those* ones.'],
  ], [
    ['quill', 'Walk to the gate and back. *Gently.*'],
    ['nettle', 'What gate?', { wait: 900 }],
  ]),
  gatehouse: change('boxer', 2, ['quill', 'tallow'], 'The yard. Nobody can lift it but him.', [
    ['quill', 'It goes in your chest. There\'s something in there already.'],
    ['boxer', 'There\'s room.', { to: 'quill' }],
  ], [
    ['tallow', 'Does it hurt?', { how: 'soft' }],
    ['boxer', 'No. It\'s been cold in there since Major.', { how: 'soft' }],
  ]),
  'threshing-floor': change('quill', 1, ['tallow', 'nettle'], 'The gatehouse roof. The weathercock has come down.', [
    ['nettle', 'You\'ve got two eyes. What\'s wrong with them?'],
    ['quill', 'They *estimate.*'],
  ], [
    ['quill', 'Nettle, you have eleven fleas.'],
    ['quill', 'Ten. One of them is leaving.', { wait: 900 }],
  ]),
  'the-bell': change('pockets', 1, ['boxer', 'tallow'], 'The cellar steps. It has been humming all day.', [
    ['pockets', 'I\'m not having that in my ear. What does it cost?'],
    ['tallow', 'Nothing.'],
    ['pockets', 'I\'ll have it in *both.*'],
  ], [
    ['pockets', 'There\'s a man in the lane, counting his wages.', { how: 'whisper' }],
    ['pockets', 'He\'s been *robbed.* It wasn\'t even me.', { how: 'whisper' }],
  ]),
  'the-deed': change('clarion', 1, ['tallow', 'nettle'], 'The bell tower. A piece of the bell is still warm.', [
    ['clarion', 'They\'ll hear me in the *next valley!*'],
    ['nettle', 'They\'ve written to us about that.'],
  ], [
    ['clarion', 'Good morning.', { how: 'whisper' }],
    ['nettle', '*WHAT?*', { how: 'shout', wait: 900 }],
  ]),
  'stakes-in-the-hill': change('boxer', 3, ['quill', 'tallow'], 'The hill. It took all of them to roll it up here.', [
    ['quill', 'You\'d be carrying a *church,* Boxer.', { to: 'boxer' }],
    ['boxer', 'Who\'s in it?', { to: 'quill' }],
    ['tallow', 'Nobody, yet.'],
    ['boxer', 'Then it isn\'t heavy.'],
  ], [
    ['tallow', 'You could stand behind that.', { how: 'soft' }],
    ['boxer', 'That\'s what it\'s for.'],
  ]),
  'timber-road': change('marrow', 1, ['nettle', 'quill'], 'The chalk quarry. Four shoes, and it took a crane to lift them.', [
    ['quill', 'They were made to break rocks.'],
    ['marrow', 'So was I.'],
  ], [
    ['nettle', 'I felt that in my *teeth.*'],
    ['marrow', 'I haven\'t moved yet.', { to: 'nettle', wait: 900 }],
  ]),
  'company-camp': change('boxer', 4, ['nettle', 'tallow'], 'After the frost. He found this one himself.', [
    ['tallow', 'You don\'t have to put on *everything* that falls.'],
    ['boxer', 'They keep aiming at you. I\'d like to see it coming.'],
  ], [
    ['boxer', 'You look tired, Tallow.', { how: 'soft' }],
    ['tallow', 'You can see that now?'],
    ['boxer', 'I could before.', { how: 'soft' }],
  ]),
  'the-amber-wood': change('boxer', 5, ['quill', 'tallow'], 'The edge of the wood. The last of what fell.', [
    ['quill', 'There isn\'t any more after this.', { to: 'boxer' }],
    ['boxer', 'Is there enough of *me* to put it on?'],
    ['tallow', 'There is.', { how: 'soft' }],
  ], [
    ['tallow', 'Boxer?', { how: 'whisper', wait: 1400 }],
    ['boxer', 'Still here.', { how: 'soft' }],
  ]),
};

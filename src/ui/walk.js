// The Walk: the last thing the player does in campaign 2. There is nobody to fight and nothing to count.
// Quill goes down the farm road, one hex at a time, past everyone she knows. The design is docs/campaign-2/8-the-bill.md.
import { COLS, cellAt, spot } from '../battle/hex.js';

const START = 8, MIDDLE = 3;
/** Who stands where at the start: [kind, col, row]. Hasp walks behind her, with a second Latchkeeper. */
const CAST = [['quill', 3, START], ['hasp', 2, START], ['marrow', 3, 7], ['nettle', 2, 6], ['pockets', 4, 5], ['clarion', 2, 4], ['tallow', 4, 3], ['gilt', 2, 2]];
/** What happens on the way, by the row she has come to. A line is as in story.js. */
const ROAD = {
  8: { who: 'hasp', say: [['Hasp', 'After you, miss. There\'s no hurry at all.']] },
  7: { who: 'marrow', before: true, say: [
    'Marrow is standing in the road, and doesn\'t move.',
    ['Quill', 'It\'s all right, Marrow.'],
    ['Marrow', 'It isn\'t.'],
  ] },
  6: { who: 'nettle', say: [['Nettle', 'I voted to stay. I\'d have voted twice if I\'d had the nails.']] },
  5: { who: 'pockets', say: [['Pockets', 'You owe me nothing. I\'ve crossed it out. Look. That\'s the whole page.']] },
  4: { who: 'clarion', say: ['Clarion opens his beak to crow, and can\'t.'] },
  3: { who: 'tallow', say: [['Tallow', 'I\'m still counting you. Every night. You can\'t stop me. You\'re number nineteen.']] },
  2: { who: 'gilt', scarf: true, say: ['Gilt has a scarf. She puts it round Quill\'s neck, and gets it straight.', ['Augusta Gilt', 'It\'s cold out there. I mean it. I wish it had gone the other way.']] },
  1: { spanner: true, say: ['Quill puts her spanner down on the gatepost.'] },
  0: { say: [['Quill', 'It\'ll want oil on Thursdays. Somebody tell them it\'ll want oil.']] },
};
const LAST = [
  'The gate shuts behind her, gently. It is freshly painted. It is snowing.',
  'She stands for a moment, and then walks away down the road towards the trees.',
];
export const WALK = { place: 'gate-road', cast: CAST, road: ROAD, last: LAST };

/**
 * Plays The Walk on a stage that is already showing it. `say(scene, options)` plays lines and answers 'done', 'skipped' or false when the
 * game has moved on, and `still()` says whether it has. Resolves true at the end, or when it is skipped.
 */
export function createWalk({ stage, sound, say, still }) {
  const quill = 'quill', at = (row) => spot(cellAt(MIDDLE, row));
  let row = START, step = null, skipped = false;
  document.querySelector('#walk-skip').onclick = () => { skipped = true; sound.play('tap'); step?.(); };

  /** Hasp stays the same polite distance behind. */
  const follow = (to) => { const { x, z } = at(to); stage.walk('hasp', [[x - 1.5, 0.16, z + 2]], { pace: 330 }); };
  const hello = async (stop) => {
    if (stop.who) stage.face(stop.who, cellAt(MIDDLE, row));
    if (stop.scarf) stage.wear(quill, stage.scenery.scarf);
    if (stop.spanner) { stage.scenery.spanner.visible = true; sound.play('build'); }
    const answer = await say(stop.say);
    document.body.dataset.screen = 'watch'; // Nothing on the screen but the road.
    if (answer === 'skipped') skipped = true;
    return answer;
  };
  /** Waits, for as long as it takes, until the player taps the way ahead. */
  const tapped = () => new Promise((done) => {
    document.body.dataset.screen = 'walk';
    stage.mark([[cellAt(MIDDLE, row - 1), 'power']]);
    step = done;
  }).then(() => { step = null; stage.mark([]); document.body.dataset.screen = 'watch'; });

  async function play() {
    await hello(ROAD[START]);
    while (row > 0 && still() && !skipped) {
      await tapped();
      if (!still() || skipped) break;
      const stop = ROAD[row - 1];
      if (stop.before) {
        // She can't get by until Marrow lets her.
        stage.face(stop.who, cellAt(MIDDLE, row));
        await hello(stop);
        if (!still() || skipped) break;
        const { x, z } = spot(cellAt(4, row - 1));
        await stage.walk(stop.who, [[x + 0.7, 0.19, z]], { pace: 420 });
        stage.face(stop.who, cellAt(MIDDLE, row - 1));
      }
      row--;
      sound.play('step');
      const { x, z } = at(row);
      follow(row);
      await stage.walk(quill, [[x, 0.16, z]], { pace: 420 });
      if (!still()) break;
      await stage.wait(stop.before ? 200 : 500);
      if (still() && !stop.before) await hello(stop);
    }
    if (still() && !skipped) {
      const { away, swing } = stage.scenery, [first, ...rest] = away.map(([x, z]) => [x, 0, z]);
      document.body.dataset.screen = 'watch';
      await stage.walk(quill, [first], { pace: 420 });
      if (still()) { await stage.tween(1500, (t) => swing(t * t * (3 - 2 * t))); sound.play('build'); }
      if (still()) {
        const line = say(LAST.slice(0, 1));
        if ((await line) !== 'skipped' && still()) { stage.walk(quill, rest, { pace: 520 }); await say(LAST.slice(1)); }
      }
    }
    return still();
  }
  return {
    play,
    /** Where the player tapped. Anywhere that is not behind her will do. */
    tap(cell) { if (step && (cell === null || cell < COLS * (row + 1))) step(); },
    stop() { step?.(); },
  };
}

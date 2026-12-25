// Picks who shouts what, and when, so that the farmers are never quiet for long and never all talk at once.
import { active, hooks, sideOf } from '../battle/rules.js';
import { TAUNTS, dealVoices } from '../missions/taunts.js';
import { VOICE_CUTS } from './voice-list.js';

/** How likely each moment is to be shouted about. */
const CHANCE = { turn: 0.9, hit: 0.55, hurt: 0.5, idle: 1 };
const REST = 2000;                 // Quiet between two shouts, in milliseconds. Nobody running away waits for it.
const PATIENCE = [9000, 17000];    // How long the player can think before somebody remarks on it, the first time and after that.
const CROWD = 2200;                // When several run at once, only one is heard in this long.
const REMARKS = 2;                 // And how often in one turn.

/**
 * `say(id, line, ms)` shows the words over somebody. `talking()` is whether the story has something to say, which always comes first.
 * `clock` moves on with the game, so shouts keep their distance in tests too.
 */
export function createTaunter({ sound, say, gesture, talking, random = Math.random }) {
  let voices = {}, used = new Set(), clock = 0, free = 0, last = null, striker = null, waited = 0, remarks = 0, fled = -Infinity;

  function shout(id, when) {
    const voice = voices[id];
    const lines = TAUNTS[voice]?.filter((line) => line.when === when && !used.has(`${voice} ${line.id}`)) ?? [];
    if (!lines.length) return 0;
    const line = lines[Math.floor(random() * lines.length)], cut = VOICE_CUTS[voice][line.id], ms = cut[1] * 1000;
    used.add(`${voice} ${line.id}`);
    last = id;
    free = clock + ms + REST;
    sound.say(voice, cut);
    say(id, line.say, ms + 350);
    if (line.how) gesture(id, line.how, ms + 200, when === 'hit' || when === 'hurt' ? 400 : 0);
    return ms;
  }
  /** Lets one of them shout, if it is a good moment. The one who spoke last lets somebody else go first. */
  function perhaps(ids, when) {
    if (clock < free || talking() || random() > CHANCE[when]) return 0;
    const able = ids.filter((id) => TAUNTS[voices[id]]?.some((line) => line.when === when && !used.has(`${voices[id]} ${line.id}`)));
    const others = able.filter((id) => id !== last), from = others.length ? others : able;
    return from.length ? shout(from[Math.floor(random() * from.length)], when) : 0;
  }
  /** Nobody shouts across a camp that is asleep. */
  const allowed = (state) => !state.scene && !state.over && !hooks(state).quiet?.(state);
  function meet(state, dealt = voices) {
    voices = { ...voices, ...dealVoices(state.units.filter((u) => !u.out), dealt, random) };
    sound.learn([...new Set(Object.values(voices))]);
    return voices;
  }
  const theirs = (state) => active(state, 'humans').map((u) => u.id);

  return {
    /** Starts a battle. `dealt` is who had which voice, if it is being carried on. Answers with who has which now. */
    begin(state, dealt) {
      voices = {};
      used = new Set();
      striker = last = null;
      clock = free = waited = remarks = 0;
      fled = -Infinity;
      return meet(state, dealt ?? {});
    },
    /** Gives a voice to anyone who has turned up since. */
    meet,
    /** As their turn starts. `first` is whoever is about to move. Answers with how long to give them, in milliseconds. */
    open(state, first) {
      waited = remarks = 0;
      return allowed(state) && perhaps(theirs(state).filter((id) => id !== first), 'turn') ? 900 : 0;
    },
    /** Something has just been played back. */
    hear(event, state) {
      if (event.type === 'strike') striker = event.unit;
      if (event.type !== 'hurt' || event.cause !== 'strike' || !allowed(state)) return;
      const unit = state.units.find((u) => u.id === event.unit);
      if (sideOf(unit) === 'fold') perhaps([striker], 'hit');
      else if (!unit.out && event.hp > 0) perhaps([event.unit], 'hurt');
    },
    /** Somebody is running away, which can't wait, unless somebody else has only just shouted the same way. Says whether they did. */
    flee(unit) {
      if (talking() || clock - fled < CROWD || !shout(unit.id, 'flee')) return false;
      fled = clock;
      return true;
    },
    /** Time goes by. `waiting` is whether the player has the turn and is doing nothing with it. */
    tick(ms, state, waiting) {
      clock += ms;
      waited = waiting ? waited + ms : 0;
      if (waited < PATIENCE[Math.min(1, remarks)] || remarks >= REMARKS || !allowed(state)) return;
      waited = 0;
      if (perhaps(theirs(state), 'idle')) remarks++;
    },
    hush() { sound.hushVoices(); },
  };
}

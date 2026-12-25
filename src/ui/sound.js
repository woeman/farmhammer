// Plays the music and sound effects made by tools/make-audio.mjs.
//
//   sound.music('battle')      changes the music: title, battle, thunderplough, walk, victory, defeat, or null for silence.
//   sound.play('hit')          plays one effect. The names are in audio-list.js.
//   sound.voice('quill', 'shout')  one word from somebody: see voice.js. sound.munch() is a mouthful, and sound.dip(0.1) turns the music down for a while.
//   sound.learn(['scouse'])    fetches the farmers' voices a battle needs, and forgets the others. sound.say('scouse', [start, length]) plays one line.
//   sound.screen('title')      picks the music that goes with a screen. hud.screen() calls it.
//
// Browsers only allow sound after a tap. Music asked for before that starts with the first tap anywhere.
// Any button with data-sound="all" or data-sound="music" becomes a switch, and the choice is remembered.
import { AUDIO } from './audio-list.js';
import { munch, utter } from './voice.js';

const SCREEN_MUSIC = { title: 'title', map: 'title', battle: 'battle' };
const ENDINGS = { won: 'victory', lost: 'defeat' };
const LEADS = { thunderplough: 'arrival' };        // Played once, before the loop.
const HUSH = { dream: 2.5, toll: 2.5 };            // The music steps back this many seconds for these.
const VARIED = ['step', 'hit', 'shot', 'stomp', 'whoosh'];   // Heard often, so never quite the same twice.
const MUSIC_LEVEL = 1, EFFECTS_LEVEL = 0.8, FADE = 1.2;
const VOICE_LEVEL = 1.15, UNDER = 0.42;            // The music steps back this far while somebody shouts.

let ctx = null, musicBus = null, effectsBus = null, effects = null;
let learnt = new Map(), saying = null;            // The voices this battle needs, each { ready }, and the line being said.
let wanted = null, leadIn = true, current = null, loading = null, turn = 0;

const store = {
  get: (key) => { try { return JSON.parse(localStorage.getItem(`farmhammer-${key}`)) ?? true; } catch { return true; } },
  set: (key, value) => { try { localStorage.setItem(`farmhammer-${key}`, JSON.stringify(value)); } catch { /* Private windows may refuse. */ } },
};
let on = store.get('sound'), musicOn = store.get('music');

const files = new Map();
function file(name) {
  if (!files.has(name)) {
    const loading = fetch(`assets/audio/${name}.mp3`).then((answer) => { if (!answer.ok) throw new Error(`${name}: ${answer.status}`); return answer.arrayBuffer(); });
    loading.catch(() => files.delete(name));   // Try again next time.
    files.set(name, loading);
  }
  return files.get(name);
}
// Decoding empties the buffer it is given, so hand it a copy.
const decode = async (name) => ctx.decodeAudioData((await file(name)).slice(0));

function fade(track, seconds) {
  const now = ctx.currentTime;
  track.gain.gain.cancelScheduledValues(now);
  track.gain.gain.setTargetAtTime(0, now, seconds / 4);
  for (const source of track.sources) source.stop(now + seconds);
}
function strike(buffer, gain, at, loop) {
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  if (loop) { source.loop = true; [source.loopStart, source.loopEnd] = loop; }
  source.connect(gain);
  source.start(at, loop ? loop[0] : 0);
  return source;
}

/** Starts the wanted music, if it can be heard and isn't playing yet. */
async function begin() {
  if (!wanted || current || loading === wanted || !on || ctx?.state !== 'running') return;
  const name = wanted, { loop } = AUDIO.tracks[name];
  if (loop && !musicOn) return;
  const mine = ++turn;
  loading = name;
  const lead = leadIn && LEADS[name];
  try {
    const [main, first] = await Promise.all([decode(name), lead && decode(lead)]);
    if (mine !== turn || name !== wanted || !on || (loop && !musicOn)) return;
    const gain = ctx.createGain(), now = ctx.currentTime + 0.03;
    // The endings are part of the battle's own sounds, so they play even with the music off.
    gain.connect(loop ? musicBus : effectsBus);
    const sources = [];
    if (first) sources.push(strike(first, gain, now));
    sources.push(strike(main, gain, first ? now + AUDIO.tracks[lead].length : now, loop));
    current = { gain, sources };
    leadIn = false;                             // Coming back from silence, skip the arrival.
    if (!loop) sources[0].onended = () => { if (wanted === name) { wanted = null; current = null; } };
  } catch (error) { console.warn('Music could not start.', error); }
  finally { if (mine === turn) loading = null; }
}
function silence(seconds = FADE) {
  turn++;
  loading = null;
  if (current) fade(current, seconds);
  current = null;
}

/** Gets the voices ready to be heard, as soon as there is anything to hear them with. */
function readVoices() {
  if (!ctx || !on) return;
  for (const [name, voice] of learnt) voice.asked ??= decode(`voices/${name}`).then((buffer) => { voice.ready = buffer; }, () => { voice.asked = null; });
}

/** Sound runs only while it is switched on and the game is in view. */
function settle() {
  if (!ctx) return;
  if (on && !document.hidden) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); else begin(); }
  else if (ctx.state === 'running') ctx.suspend().catch(() => {});
}

function showSwitches() {
  for (const button of document.querySelectorAll('[data-sound]')) {
    const all = button.dataset.sound === 'all', lit = all ? on : musicOn, label = `${all ? 'Sound' : 'Music'}: ${lit ? 'on' : 'off'}`;
    if (button.querySelector('svg')) button.setAttribute('aria-label', label);
    else button.textContent = label;
    button.dataset.lit = lit;
  }
}

export const sound = {
  get on() { return on; },
  set on(value) { on = value; store.set('sound', on); showSwitches(); settle(); },
  get musicOn() { return musicOn; },
  set musicOn(value) {
    musicOn = value;
    store.set('music', musicOn);
    showSwitches();
    if (musicOn) begin(); else if (wanted && AUDIO.tracks[wanted].loop) silence(0.4);
  },

  /** Call from a tap. Taps anywhere on the page already do. */
  wake() {
    if (!ctx) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      ctx = new Context();
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = 0.002; limit.release.value = 0.15;
      limit.connect(ctx.destination);
      [musicBus, effectsBus] = [MUSIC_LEVEL, EFFECTS_LEVEL].map((level) => { const bus = ctx.createGain(); bus.gain.value = level; bus.connect(limit); return bus; });
      ctx.addEventListener('statechange', begin);
    }
    if (!effects) {
      effects = decode('effects');
      effects.then((buffer) => { effects.ready = buffer; }, () => { effects = null; });
    }
    readVoices();
    settle();
  },

  /** `rate` below 1 plays it lower and slower, for something bigger. */
  play(name, { rate = 1 } = {}) {
    if (ENDINGS[name]) return sound.music(ENDINGS[name]);
    const cut = AUDIO.effects[name];
    if (!cut || !effects?.ready || !on || ctx.state !== 'running') return;
    const source = ctx.createBufferSource();
    source.buffer = effects.ready;
    source.playbackRate.value = rate * (VARIED.includes(name) ? 0.94 + Math.random() * 0.12 : 1);
    source.connect(effectsBus);
    source.start(0, ...cut);
    if (HUSH[name]) {
      const now = ctx.currentTime;
      musicBus.gain.cancelScheduledValues(now);
      musicBus.gain.setTargetAtTime(MUSIC_LEVEL * 0.4, now, 0.08);
      musicBus.gain.setTargetAtTime(MUSIC_LEVEL, now + HUSH[name], 0.6);
    }
  },

  learn(names) {
    learnt = new Map(names.map((name) => [name, learnt.get(name) ?? {}]));
    if (on) for (const name of names) file(`voices/${name}`).catch(() => {});
    readVoices();
  },
  /** One recorded line. Whoever was talking stops. Says nothing if the voice hasn't arrived yet: the words are on the screen anyway. */
  say(name, [start, length]) {
    const buffer = learnt.get(name)?.ready;
    sound.hushVoices();
    if (!buffer || !on || ctx?.state !== 'running') return;
    const source = ctx.createBufferSource(), gain = ctx.createGain(), now = ctx.currentTime;
    source.buffer = buffer;
    gain.gain.value = VOICE_LEVEL;
    source.connect(gain).connect(effectsBus);
    source.start(0, start, length);
    saying = { source, gain };
    musicBus.gain.cancelScheduledValues(now);
    musicBus.gain.setTargetAtTime(MUSIC_LEVEL * UNDER, now, 0.08);
    musicBus.gain.setTargetAtTime(MUSIC_LEVEL, now + length, 0.35);
  },
  hushVoices() {
    if (!saying) return;
    saying.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    saying.source.stop(ctx.currentTime + 0.15);
    saying = null;
  },

  /** One word in somebody's own voice. */
  voice(kind, how, options) { if (on && ctx?.state === 'running') utter(ctx, effectsBus, kind, how, options); },
  munch() { if (on && ctx?.state === 'running') munch(ctx, effectsBus); },
  /** How loud the music is under a scene, from 0 to 1. */
  dip(level = 1, quick = 0.3) {
    if (!ctx) return;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(MUSIC_LEVEL * level, ctx.currentTime, quick);
  },

  /** `arrive: false` goes straight to the war machine's loop, for a battle picked up half way. */
  music(name, { arrive = true } = {}) {
    if (name === wanted) return;
    if (name && !AUDIO.tracks[name]) { console.warn(`No music called ${name}`); return; }
    silence(name && !AUDIO.tracks[name].loop ? 0.5 : FADE);
    wanted = name;
    leadIn = arrive;
    if (on && name && (musicOn || !AUDIO.tracks[name].loop)) file(name).catch(() => {});
    if (name === 'battle' && on) for (const ending of Object.values(ENDINGS)) file(ending).catch(() => {});
    begin();
  },

  /** The end screen keeps whatever ending is playing. */
  screen(name) { if (SCREEN_MUSIC[name]) sound.music(SCREEN_MUSIC[name]); },
};

if (globalThis.document) {
  showSwitches();
  document.addEventListener('click', (event) => {
    const which = event.target.closest?.('[data-sound]')?.dataset.sound;
    if (which === 'all') sound.on = !on;
    else if (which === 'music') sound.musicOn = !musicOn;
  });
  // iPhones count the end of a touch as a tap, not the start. A phone call can also stop the sound, so keep listening.
  for (const type of ['pointerup', 'click', 'keydown']) document.addEventListener(type, () => sound.wake(), { capture: true, passive: true });
  document.addEventListener('visibilitychange', settle);
}

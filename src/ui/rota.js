// The Night Rota's page, and what happens between one hour and the next. The battles come from battle/night.js.
import { wornBy } from '../battle/grafts.js';
import { MISSIONS } from '../battle/missions.js';
import { ALL_GRAFTS, BOONS, dateOf, dealHour, farmAt, keyOf, nightOf, offered, twistsAt } from '../battle/night.js';
import { ROSTER } from '../battle/roster.js';
import { TWISTS } from '../battle/twists.js';
import { carriesOn, goOn, hourOver, restoreRota, shape, streak, take, week } from '../campaign/rota.js';
import { choose } from './choice.js';

const $ = (selector) => document.querySelector(selector);
const el = (name, props = {}, ...children) => { const node = Object.assign(document.createElement(name), props); node.append(...children.filter(Boolean)); return node; };
const hours = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;
const day = (date, how) => date.toLocaleDateString('en-GB', how);
const nightName = (key) => { const date = dateOf(key); return date ? day(date, { weekday: 'long', day: 'numeric', month: 'long' }) : 'Any other night'; };

/** What the end of a watch says, by how long it was. */
const VERDICTS = [
  [0, 'Relieved early', 'The rota says you were on. The rota is being kind.'],
  [1, 'A start', 'The kettle hadn\'t even boiled.'],
  [3, 'A decent watch', 'Somebody has saved you the warm end of the barn.'],
  [5, 'A long night', 'You saw off something very big in the dark, and then more of them came.'],
  [8, 'Nearly morning', 'The hens are talking about it. The hens are never impressed.'],
  [11, 'The whole night', 'There is nobody left to tell you to go to bed.'],
];

/**
 * `pick(squad, wears)` lets the player choose heroes, `begin(id, heroes)` starts an hour and `resume(battle, heroes)` carries one on.
 * `farmStarted()` says whether the player has won anything in the story yet.
 */
export function createRota({ saved, sound, screen, version, pick, begin, resume, farmStarted }) {
  let rota = restoreRota(saved.get('rota')), unsure = null, visit = 0, atBarn = false;
  const save = () => saved.set('rota', rota);
  const press = (text, className, onClick, small = '') => { const b = el('button', { className, textContent: text }, small && el('small', { textContent: small })); b.addEventListener('click', () => { sound.wake(); sound.play('tap'); onClick(); }); return b; };
  const row = (label, value) => el('div', {}, el('dt', { textContent: label }), el('dd', { textContent: value }));
  const twistText = (id) => el('p', { className: 'twist' }, el('b', { textContent: `${TWISTS[id].name}.` }), ` ${TWISTS[id].text}`);

  function open() {
    visit++;
    unsure = null;
    atBarn = false;
    $('#to-map').textContent = 'To the farm map';
    draw();
    screen('rota');
    $('#rota-page').scrollTop = 0;
  }

  function draw() {
    const today = new Date(), key = keyOf(today), { run } = rota, mine = run?.key === key, night = nightOf(key), first = MISSIONS[dealHour(key, 1)];
    const held = rota.nights[key], inARow = streak(rota, today);
    const go = (to, text, main) => press(unsure === to ? `Give up hour ${run.hour}?` : text, main ? 'main' : '', () => { if (run && unsure !== to) { unsure = to; return draw(); } start(to === 'any' ? `x${Math.floor(Math.random() * 1e6)}` : to); });
    const onward = run && press('Carry on', 'main', carryOn, `Hour ${run.hour}${run.choosing ? ', from the barn' : ''}`);
    $('#rota-page').replaceChildren(...[
      run && !mine && el('section', { className: 'still' }, el('p', { className: 'when', textContent: nightName(run.key) }), el('p', { textContent: `Your squad is still out there, in hour ${run.hour}.` }), el('div', { className: 'row' }, onward)),
      el('section', {},
        el('p', { className: 'when', textContent: `Tonight, ${nightName(key)}` }), el('h2', { textContent: TWISTS[night.twists[0]].name }),
        el('p', { className: 'twist', textContent: TWISTS[night.twists[0]].text }),
        el('dl', {}, row('First up', `${first.name}. ${first.ask}`), row('Night off', `${ROSTER[night.off].name}. ${night.why}`), held !== undefined && row('Best tonight', `${hours(held)} held`)),
        el('div', { className: 'row' }, go(key, mine || held !== undefined ? 'Start tonight again' : 'Go on watch', !run), mine && onward)),
      el('section', {},
        el('h2', { textContent: inARow > 1 ? `${inARow} nights in a row` : 'This week' }),
        el('ol', { className: 'week' }, ...week(rota, today).map(({ date, held: n, key: k }) => el('li', { className: `${n ? 'held' : ''} ${k === key ? 'now' : ''}` }, el('b', { textContent: n ?? '' }), el('span', { textContent: k === key ? 'Tonight' : day(date, { weekday: 'short' }) })))),
        el('p', { className: 'note', textContent: rota.best ? `The number is hours held. Your longest watch is ${hours(rota.best)}.` : 'Hold one hour to mark a night.' })),
      el('section', {}, el('h2', { textContent: 'Any other night' }), el('p', { textContent: 'A night from no calendar in particular, and a different one every time. It doesn\'t count towards the week.' }), el('div', { className: 'row' }, go('any', 'Deal me a night', false))),
      el('section', { className: 'how' }, el('h2', { textContent: 'How it works' }), el('ul', {}, ...[
        'Each hour is a battle on a new map. Hold it, and a harder one follows, until your squad falls.',
        'Wounds stay with you. Between hours everyone rests a little, and you choose something from the barn.',
        'Tonight\'s twist lasts all night. Another joins it in hours 4, 8 and 12, and somebody big turns up every fifth hour.',
        'Everybody playing today gets the same night, and wears every graft on the farm.',
      ].map((textContent) => el('li', { textContent }))), !farmStarted() && el('p', { className: 'note', textContent: 'New here? Begin the Rebellion first. It teaches you the rules, and this doesn\'t.' })),
    ].filter(Boolean));
  }

  async function start(key) {
    const now = visit, id = dealHour(key, 1);
    const heroes = await pick({ ...MISSIONS[id].squad, back: 'Back to the rota' }, (hero) => wornBy(hero, ALL_GRAFTS));
    if (now !== visit) return;
    if (!heroes) return open();
    rota = goOn(rota, key, heroes);
    saved.set('night-battle', null);
    save();
    begin(id, heroes);
  }

  function carryOn() {
    const { run } = rota;
    if (run.choosing) return barn(null);
    const battle = carriesOn(run, saved.get('night-battle'), version);
    if (battle) resume(battle, run.squad); else begin(dealHour(run.key, run.hour), run.squad);
  }

  /** The squad comes in, and takes one of two things. `end` is the battle just won, if it is still to hand. */
  async function barn(end) {
    const now = ++visit, { run } = rota, held = run.hour - 1, next = MISSIONS[dealHour(run.key, run.hour)];
    const fresh = twistsAt(run.key, run.hour).filter((t) => !twistsAt(run.key, held).includes(t));
    const news = [`Next: ${next.name}. ${next.ask}.`, ...fresh.map((t) => `New twist: ${TWISTS[t].name}. ${TWISTS[t].text}`), end && `After a rest: ${shape(run, end).map(([name, hp, most]) => `${name} ${hp} of ${most}`).join(', ')}.`].filter(Boolean).join(' ');
    screen('choice');
    atBarn = true;
    const boon = await choose({
      ask: `Hour ${held} held. What do you want from the barn?`, small: news, settle: 'Take', back: 'Stop for now',
      options: offered(run.key, run.hour, run.boons).map((id) => ({ id, name: BOONS[id].name, who: BOONS[id].who, line: BOONS[id].line, effects: [BOONS[id].effect] })),
    }, sound);
    if (now !== visit) return;
    atBarn = false;
    rota = take(rota, boon);
    save();
    begin(next.id, run.squad);
  }

  /** The end of a watch, on the same screen that ends a battle. */
  function relieved() {
    const { key, held, sent } = rota.last, [, title, text] = VERDICTS.findLast(([least]) => held >= least);
    $('#end-title').textContent = title;
    $('#end-text').textContent = text;
    $('#end-graft').hidden = true;
    $('#end-facts').replaceChildren(...[[held === 1 ? 'hour held' : 'hours held', held], ['sent home', sent], ['longest watch', rota.best]].map(([label, value]) => row(label, String(value))));
    $('#end-share').hidden = held === 0;
    $('#end-share').textContent = 'Tell somebody';
    $('#end-share').onclick = () => tell(key, held, sent);
    $('#again').textContent = 'Try that night again';
    $('#to-map').textContent = 'Back to the rota';
    $('#again').classList.add('main');
    $('#to-map').classList.remove('main');
    screen('end');
  }

  async function tell(key, held, sent) {
    const text = `Farmhammer, the Night Rota\n${dateOf(key) ? nightName(key) : 'Some night or other'}: ${TWISTS[nightOf(key).twists[0]].name}\nHeld ${hours(held)} and sent ${sent} home.`, url = location.origin + location.pathname;
    const copy = async () => { await navigator.clipboard.writeText(`${text}\n${url}`); $('#end-share').textContent = 'Copied. Paste it to somebody'; };
    try {
      if (!navigator.share) return await copy();
      try { await navigator.share({ text, url }); } catch (error) { if (error?.name !== 'AbortError') await copy(); } // Some pages may copy but not share.
    } catch { $('#end-share').textContent = 'This browser won\'t let me share it'; }
  }

  return {
    open,
    /** Whether the choice on the screen is the barn's, and not a campaign's. */
    get atBarn() { return atBarn; },
    /** What the squad brings to an hour. */
    farm: () => farmAt(rota.run),
    /** Writes down how an hour ended, at once, in case the player leaves before seeing it. */
    record(end, won) { rota = hourOver(rota, end, won); save(); },
    /** Then shows what comes next. */
    next(end, won) { if (won) barn(end); else relieved(); },
    again() { $('#to-map').textContent = 'To the farm map'; visit++; start(rota.last.key); },
    /** The title's button. */
    get label() { return rota.run ? `The Night Rota: hour ${rota.run.hour}` : 'The Night Rota'; },
  };
}

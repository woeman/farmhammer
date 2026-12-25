// The campaign maps: each land in miniature, a seal on each mission, and a card for the chosen one.
// The name at the top opens the list of campaigns.
import { CAMPAIGNS, campaignOf } from '../campaign/missions.js';
import { GRAFTS, fitsFrom } from '../battle/grafts.js';
import { ROSTER } from '../battle/roster.js';
import { drawSigil } from '../scene/sigils.js';
import { temperOf } from '../battle/tempers.js';
import { askTempers, campaignStatus, choosePlan, chooseTemper, farmFor, finished, graftsFound, graftsUntold, heroesReady, heroesUnasked, nextUp, recordWin, restore, startOver, statusOf, tellGrafts } from '../campaign/progress.js';

const $ = (selector) => document.querySelector(selector);
const SPREAD = 48; // How far amber light reaches round a mission that is won, in hundredths of the map's width.
const WORD = { won: 'Won', open: 'Ready to play', locked: 'Locked', coming: 'Coming soon' };

function el(name, props = {}, ...children) {
  const node = Object.assign(document.createElement(name), props);
  node.append(...children.filter(Boolean));
  return node;
}

/** `screen(name)` changes screens. `onPlay(id, resume)` starts a battle. `unfinished()` gives the id of a battle that was left half done, or null. `onForget(campaign)` is told when a campaign is started again. `askTemper(hero, now)` shows the temper screen and resolves with a temper's id, null for none, or undefined if nothing was changed. */
export function createCampaign({ saved, sound, calm, screen, onPlay, onForget, unfinished, askTemper }) {
  let progress = restore(saved.get('campaign'));
  let chosen = null, spreading = 0;
  let campaign = null, missions = [];
  const find = (id) => missions.find((m) => m.id === id);
  const scroller = $('#map-scroll'), won = $('#map-won'), seals = new Map();

  const save = () => saved.set('campaign', progress);

  /** Puts one campaign's land and seals on the map. */
  function lay(next) {
    if (campaign === next) return;
    campaign = next;
    ({ missions } = campaign);
    chosen = null;
    $('#map-name').textContent = campaign.name;
    $('#map-held').src = campaign.land.held;
    won.src = campaign.land.won;
    seals.clear();
    $('#map-seals').replaceChildren(...missions.map((mission, i) => {
      const seal = el('button', { className: 'seal' }, el('span', { className: 'disc' }, el('b', { textContent: i + 1 })), el('span', { className: 'name', textContent: mission.name }));
      seal.style.left = `${mission.pin[0]}%`;
      seal.style.top = `${mission.pin[1]}%`;
      seal.addEventListener('click', (event) => { event.stopPropagation(); sound.wake(); sound.play('tap'); choose(mission.id, true); });
      seals.set(mission.id, seal);
      return el('li', {}, seal);
    }));
  }

  /** Shows a campaign's map, and remembers it for next time. */
  function turnTo(next, fresh = null) {
    lay(next);
    if (progress.at !== next.id) { progress = { ...progress, at: next.id }; save(); }
    cancelAnimationFrame(spreading);
    $('#map-count').textContent = `${missions.filter((m) => progress.won[m.id]).length} of ${missions.length} won`;
    const grown = campaign.grows?.findLast(([id]) => progress.won[id]);
    $('#map-grows').hidden = !grown;
    if (grown) $('#map-grows').src = grown[1];
    $('#map-grows').classList.toggle('new', grown?.[0] === fresh);
    if (fresh) spread(fresh); else light();
    const half = unfinished();
    choose(fresh ?? (find(half) ? half : nextUp(progress, missions)), false);
  }

  /* ---------- The list of campaigns ---------- */

  let unsure = null; // The campaign whose fresh start was tapped once.
  function list() {
    const press = (text, className, onClick) => { const b = el('button', { textContent: text, className }); b.addEventListener('click', () => { sound.wake(); sound.play('tap'); onClick(); }); return b; };
    const go = (c) => { $('#campaigns').close(); turnTo(c); };
    $('#campaign-list').replaceChildren(...CAMPAIGNS.map((c, i) => {
      const status = campaignStatus(progress, c), count = c.missions.filter((m) => progress.won[m.id]).length;
      const note = { open: `${count} of ${c.missions.length} won`, locked: `Finish ${CAMPAIGNS[i - 1]?.name} to open it, or skip ahead without its grafts.`, coming: 'Still being built.' }[status];
      return el('section', { className: status }, el('h3', { textContent: `${i + 1}. ${c.name}` }), el('p', { textContent: c.about }), el('p', { className: 'note', textContent: note }),
        status !== 'coming' && el('div', { className: 'row' },
          status === 'open' && count > 0 && press(unsure === c.id ? 'Forget wins and grafts?' : 'Start it again', '', () => {
            if (unsure !== c.id) { unsure = c.id; return list(); }
            progress = startOver(progress, c); unsure = null; save(); onForget(c); go(c);
          }),
          status === 'open' ? press(c === campaign ? 'On the map now' : 'Go there', 'main', () => go(c)) : press('Skip ahead', '', () => { progress = { ...progress, ahead: [...progress.ahead, c.id] }; go(c); save(); })));
    }));
  }
  $('#map-name').addEventListener('click', () => { sound.wake(); sound.play('tap'); unsure = null; list(); $('#campaigns').showModal(); });
  $('#campaigns-close').addEventListener('click', () => $('#campaigns').close());

  /* ---------- The grafts the squad has found ---------- */

  /** Lists every graft by who wears it. `untold` are the ones to point out. */
  function showGrafts(untold = [], unasked = []) {
    const found = graftsFound(progress), ready = heroesReady(progress), heroes = [...new Set(found.map((id) => GRAFTS[id].hero))];
    $('#grafts-text').textContent = !untold.length && unasked.length ? 'Every hero who wears a graft can now take a temper: one of two ways for their signature to go. Change it whenever you like between battles.'
      : untold.length ? `The battles you have won left ${untold.length === 1 ? 'a graft' : `${untold.length} grafts`} behind. The squad wears ${untold.length === 1 ? 'it' : 'them'} from now on.`
      : found.length ? 'Won in battle, and worn in every battle after it.' : 'None yet. The first ones fall in Falling Iron, and winning a battle after that brings another.';
    $('#graft-list').replaceChildren(...heroes.map((hero) => el('section', {}, el('h3', { textContent: ROSTER[hero].name }), el('ul', {}, ...found.filter((id) => GRAFTS[id].hero === hero).map((id) => {
      const { name, slot, text } = GRAFTS[id];
      return el('li', {}, el('b', { textContent: name }), el('i', { textContent: untold.includes(id) ? `New, ${slot}` : slot }), el('span', { textContent: text }));
    })), ready.includes(hero) && temperRow(hero))));
    $('#grafts').showModal();
    $('#grafts').scrollTop = 0;
  }
  /** A hero's temper, or that they haven't got one, with a way to change it. */
  function temperRow(hero) {
    const temper = temperOf(hero, progress.tempers), sign = el('canvas', { width: 116, height: 116 }), change = el('button', { textContent: temper ? 'Change' : 'Choose' });
    drawSigil(sign.getContext('2d'), hero, 58, 58, 57);
    sign.setAttribute('aria-hidden', 'true');
    change.setAttribute('aria-label', `${temper ? 'Change' : 'Choose'} ${ROSTER[hero].name}'s temper`);
    change.addEventListener('click', () => { const { scrollTop } = $('#grafts'); sound.wake(); sound.play('tap'); $('#grafts').close(); pickTemper(hero, () => { showGrafts(); $('#grafts').scrollTop = scrollTop; }); });
    return el('div', { className: temper ? 'temper' : 'temper none' }, sign, el('p', {}, el('b', { textContent: temper ? `Temper: ${temper.name}` : 'No temper yet' }), temper ? temper.text : `Two ways for ${ROSTER[hero].signature.name} to go.`), change);
  }

  /** Asks about one hero's temper, then comes back to the map. */
  async function pickTemper(hero, then = () => {}) {
    progress = askTempers(progress, [hero]);
    save();
    const id = await askTemper(hero, progress.tempers[hero] ?? null, fitsFrom(graftsFound(progress))[hero]);
    if (id !== undefined) { progress = chooseTemper(progress, hero, id); save(); }
    screen('map');
    if (chosen) show(chosen, false);
    then();
  }

  $('#open-grafts').addEventListener('click', () => { sound.wake(); sound.play('tap'); showGrafts(); });
  $('#grafts-close').addEventListener('click', () => $('#grafts').close());

  /** Tells a player who won battles before there were grafts what those wins brought. */
  function tellUntold(fresh) {
    const untold = graftsUntold(progress), unasked = heroesUnasked(progress);
    // One hero who has just earned a temper is asked at once. A whole squad of them can be seen to from the list.
    if (!untold.length && unasked.length === 1) return void pickTemper(unasked[0], () => { if (fresh) spread(fresh); });
    if (!untold.length && !unasked.length) return;
    progress = askTempers(progress, unasked);
    progress = tellGrafts(progress, untold);
    save();
    showGrafts(untold, unasked);
  }

  /** Lights the land round every mission that is won. `growing` is one whose light is still spreading. */
  function light(growing = null, amount = 1) {
    const pools = Object.keys(progress.won).map(find).filter(Boolean).map(({ id, pin: [x, y] }) => {
      const reach = SPREAD * (id === growing ? amount : 1);
      return `radial-gradient(circle ${Math.max(0.1, reach).toFixed(1)}cqw at ${x}% ${y - 2}%, #000 45%, #0000 100%)`;
    });
    won.hidden = !pools.length;
    won.style.maskImage = won.style.webkitMaskImage = pools.join(',');
  }

  function spread(id) {
    cancelAnimationFrame(spreading);
    if (calm.matches) return light();
    let start = null;
    const step = (now) => {
      start ??= now;
      const t = Math.min(1, (now - start - 350) / 2000);
      light(id, t <= 0 ? 0 : 1 - (1 - t) ** 3);
      if (t < 1) spreading = requestAnimationFrame(step);
    };
    light(id, 0);
    spreading = requestAnimationFrame(step);
  }

  function card(mission) {
    const status = statusOf(progress, mission.id), result = progress.won[mission.id], half = unfinished() === mission.id;
    const row = (label, value) => el('div', {}, el('dt', { textContent: label }), el('dd', { textContent: value }));
    const n = missions.indexOf(mission), graft = GRAFTS[mission.id];
    const before = missions.slice(0, n).find((m) => statusOf(progress, m.id) === 'open');
    const note = {
      won: result?.rounds ? `Won in ${result.rounds} ${result.rounds === 1 ? 'round' : 'rounds'}, with ${result.standing} ${result.standing === 1 ? 'hero' : 'heroes'} standing at best.` : 'Won.',
      open: '', locked: `Win ${before?.name ?? 'the battle before it'} first.`, coming: 'This battle is still being built.',
    }[status];
    const button = (text, main, resume) => {
      const b = el('button', { textContent: text, className: main ? 'main' : '' });
      b.addEventListener('click', () => { sound.wake(); onPlay(mission.id, resume); });
      return b;
    };
    const kept = mission.keeps && progress.farm[mission.keeps[0]] !== null && row('Saved', `${progress.farm[mission.keeps[0]]} of ${mission.keeps[1]} ${mission.keeps[2]}`);
    // The last win of a campaign points on to the next one.
    const next = CAMPAIGNS[CAMPAIGNS.indexOf(campaign) + 1], onward = next && status === 'won' && finished(progress, campaign) && campaignStatus(progress, next) === 'open' && !next.missions.some((m) => progress.won[m.id]);
    // Any other win points on to the next battle, so nobody has to hunt for its seal.
    const ahead = status === 'won' && find(nextUp(progress, missions)), after = ahead && statusOf(progress, ahead.id) === 'open' && ahead;
    const playable = status === 'won' || status === 'open';
    $('#mission').replaceChildren(...[
      el('p', { className: 'when', textContent: `${n + 1}. ${mission.when}` }),
      el('h2', { textContent: mission.name }),
      el('p', { className: 'about', textContent: mission.about }),
      el('dl', {}, row('Goal', mission.goal), row('Squad', mission.squad), row(result?.extra ? 'Extra goal, done' : 'Extra goal', mission.extra), graft && row(result ? 'Graft, found' : 'Graft', `${graft.name}, for ${ROSTER[graft.hero].name}`), kept),
      note && el('p', { className: `note ${status}`, textContent: note }),
      (playable || half) && el('div', { className: 'row' },
        playable && half && button('Start again', false, false),
        half ? button('Carry on', true, true) : button(status === 'won' ? 'Play again' : 'To battle', !onward && !after, false),
        after && goTo(after), onward && onwardTo(next)),
    ].filter(Boolean));
    $('#mission').dataset.status = status;
  }

  function goTo(mission) {
    const b = el('button', { textContent: `Next: ${mission.name}`, className: 'main' });
    b.addEventListener('click', () => { sound.wake(); sound.play('tap'); choose(mission.id, true); });
    return b;
  }

  function onwardTo(next) {
    const b = el('button', { textContent: `On to ${next.name}`, className: 'main' });
    b.addEventListener('click', () => { sound.wake(); sound.play('tap'); turnTo(next); });
    return b;
  }

  function choose(id, smooth) {
    chosen = id;
    for (const [key, seal] of seals) {
      const status = statusOf(progress, key), mission = find(key);
      seal.className = `seal ${status}${key === id ? ' chosen' : ''}`;
      seal.setAttribute('aria-label', `${missions.indexOf(mission) + 1}. ${mission.name}. ${WORD[status]}`);
      seal.setAttribute('aria-pressed', String(key === id));
    }
    $('#mission').hidden = !id;
    if (!id) return;
    card(find(id));
    show(id, smooth);
  }

  /** Scrolls so the seal sits in the middle of the part the card leaves free. */
  function show(id, smooth) {
    const land = $('#land').getBoundingClientRect(), sheet = $('#mission').getBoundingClientRect(), view = scroller.getBoundingClientRect();
    const beside = sheet.left > view.left + view.width / 3;
    const free = beside ? view.height : sheet.top - view.top;
    scroller.scrollTo({ top: $('#land').offsetTop + (land.height * find(id).pin[1]) / 100 - free * 0.62, behavior: smooth && !calm.matches ? 'smooth' : 'instant' });
  }

  $('#land').addEventListener('click', () => choose(null));
  addEventListener('resize', () => { if (chosen && document.body.dataset.screen === 'map') show(chosen); });
  addEventListener('keydown', (event) => { if (event.key === 'Escape' && document.body.dataset.screen === 'map') choose(null); });

  return {
    /** Shows the map. Pass a mission that was just won to watch the light spread there. */
    open(fresh = null) {
      screen('map');
      const half = unfinished();
      turnTo(campaignOf(fresh ?? half) ?? CAMPAIGNS.find((c) => c.id === progress.at), fresh);
      tellUntold(fresh);
    },
    /** Records a win, and says whether it was the first one here. */
    win(id, result) {
      const first = !progress.won[id];
      progress = recordWin(progress, id, result);
      if (first && GRAFTS[id]) progress = tellGrafts(progress, [id]); // The end of the battle says what it is.
      save();
      navigator.storage?.persist?.().catch(() => {}); // Asks the phone not to clear the save when space runs low.
      return first;
    },
    /** What the farm brings to a mission, for createBattle. */
    farm: (id) => farmFor(progress, id),
    /** The tempers the player has chosen: hero -> temper. */
    get tempers() { return progress.tempers; },
    /** Whether the farm still has to choose what the mill's light is for. */
    get undecided() { return !progress.farm.plan; },
    decide(plan) { progress = choosePlan(progress, plan); save(); },
    get started() { return Object.keys(progress.won).length > 0; },
  };
}

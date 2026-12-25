// The campaign map: the farm in miniature, a seal on each mission, and a card for the chosen one.
import { CAMPAIGN } from '../campaign/missions.js';
import { nextUp, recordWin, restore, statusOf } from '../campaign/progress.js';

const $ = (selector) => document.querySelector(selector);
const SPREAD = 48; // How far amber light reaches round a mission that is won, in hundredths of the map's width.
const WORD = { won: 'Won', open: 'Ready to play', locked: 'Locked', coming: 'Coming soon' };

function el(name, props = {}, ...children) {
  const node = Object.assign(document.createElement(name), props);
  node.append(...children.filter(Boolean));
  return node;
}

/** `screen(name)` changes screens. `onPlay(id, resume)` starts a battle. `unfinished()` gives the id of a battle that was left half done, or null. */
export function createCampaign({ saved, sound, calm, screen, onPlay, unfinished }) {
  let progress = restore(saved.get('campaign'));
  let chosen = null, spreading = 0;
  const { missions } = CAMPAIGN, find = (id) => missions.find((m) => m.id === id);
  const scroller = $('#map-scroll'), won = $('#map-won'), seals = new Map();

  $('#map-name').textContent = CAMPAIGN.name;
  missions.forEach((mission, i) => {
    const seal = el('button', { className: 'seal' }, el('span', { className: 'disc' }, el('b', { textContent: i + 1 })), el('span', { className: 'name', textContent: mission.name }));
    seal.style.left = `${mission.pin[0]}%`;
    seal.style.top = `${mission.pin[1]}%`;
    seal.addEventListener('click', (event) => { event.stopPropagation(); sound.wake(); sound.play('tap'); choose(mission.id, true); });
    $('#map-seals').append(el('li', {}, seal));
    seals.set(mission.id, seal);
  });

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
    const n = missions.indexOf(mission);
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
    const playable = status === 'won' || status === 'open';
    $('#mission').replaceChildren(...[
      el('p', { className: 'when', textContent: `${n + 1}. ${mission.when}` }),
      el('h2', { textContent: mission.name }),
      el('p', { className: 'about', textContent: mission.about }),
      el('dl', {}, row('Goal', mission.goal), row('Squad', mission.squad), row(result?.extra ? 'Extra goal, done' : 'Extra goal', mission.extra)),
      note && el('p', { className: `note ${status}`, textContent: note }),
      (playable || half) && el('div', { className: 'row' },
        playable && half && button('Start again', false, false),
        half ? button('Carry on', true, true) : button(status === 'won' ? 'Play again' : 'To battle', true, false)),
    ].filter(Boolean));
    $('#mission').dataset.status = status;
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
      cancelAnimationFrame(spreading);
      screen('map');
      const count = Object.keys(progress.won).filter(find).length;
      $('#map-count').textContent = `${count} of ${missions.length} won`;
      if (fresh) spread(fresh); else light();
      choose(fresh ?? unfinished() ?? nextUp(progress), false);
    },
    /** Records a win, and says whether it was the first one here. */
    win(id, result) {
      const first = !progress.won[id];
      progress = recordWin(progress, id, result);
      saved.set('campaign', progress);
      navigator.storage?.persist?.().catch(() => {}); // Asks the phone not to clear the save when space runs low.
      return first;
    },
    get started() { return Object.keys(progress.won).length > 0; },
  };
}

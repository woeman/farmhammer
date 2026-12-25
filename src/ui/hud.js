// The flat parts of the screen: tags over heads, the Light, the order card and its buttons.
import { sound } from './sound.js';
import { LEVERS, STRAIN_CHOKE, STRAIN_SAFE, driver } from '../battle/machine.js';
import { MISSIONS } from '../battle/missions.js';
import { LIGHT_MAX, active, sheet, sideOf } from '../battle/rules.js';

const $ = (selector) => document.querySelector(selector);

/** Makes an element. Text is always set as text. */
function el(name, props = {}, ...children) {
  const node = document.createElement(name);
  for (const [key, value] of Object.entries(props)) {
    if (key in node) node[key] = value; else node.setAttribute(key, value);
  }
  node.append(...children.filter((c) => c !== null));
  return node;
}

export const healthWord = (unit) => (sideOf(unit) === 'fold' ? 'Grit' : 'Nerve');

export function createHud() {
  const tags = new Map();
  const layer = $('#tags');

  /** Where the words now in the air are, so that new ones find a gap. */
  const shouts = [];

  function tagFor(unit) {
    if (!tags.has(unit.id)) {
      const number = el('span', { className: 'n' }), full = el('i'), loss = el('u'), note = el('span', { className: 'note' });
      const node = el('div', { className: `tag ${sideOf(unit)}` }, note, number, el('div', { className: 'bar' }, full, loss));
      layer.append(node);
      tags.set(unit.id, { node, number, full, loss, note });
    }
    return tags.get(unit.id);
  }

  return {
    screen(name) { document.body.dataset.screen = name; sound.screen(name); },

    /** Sets the number and bar on one unit's tag. `after` shows what a hit would leave. */
    tag(unit, { hp = unit.hp, after = hp, note = '', out = unit.out } = {}) {
      const { node, number, full, loss, note: label } = tagFor(unit), most = sheet(unit).hp;
      node.hidden = out;
      number.textContent = hp;
      full.style.width = `${(100 * Math.min(hp, after)) / most}%`;
      loss.style.left = `${(100 * Math.min(hp, after)) / most}%`;
      loss.style.width = `${(100 * Math.abs(hp - after)) / most}%`;
      label.textContent = note;
      node.classList.toggle('braced', unit.braced);
    },
    hideTag(id) { tags.get(id).node.hidden = true; },
    place(state, above) {
      for (const unit of active(state)) {
        const { x, y } = above(unit.id), tag = tags.get(unit.id);
        if (tag) tag.node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    },
    float({ x, y }, text, { color = '', words = false } = {}) {
      const half = words ? text.length * 4.4 + 8 : 14;
      const inside = Math.min(innerWidth - half - 4, Math.max(half + 4, x));
      const node = el('div', { className: `float${words ? ' words' : ''}` }, el('b', {}, text));
      // Words keep clear of the bars at the top and of each other, even when a whole crowd shouts at once.
      let down = y;
      if (words) {
        down = Math.max(y, document.body.hasAttribute('data-machine') ? 118 : 74);
        for (let i = 0; i < shouts.length; i++) if (Math.abs(shouts[i].y - down) < 27 && Math.abs(shouts[i].x - inside) < shouts[i].half + half) { down = shouts[i].y + 27; i = -1; }
        const shout = { x: inside, y: down, half };
        shouts.push(shout);
        setTimeout(() => shouts.splice(shouts.indexOf(shout), 1), 1850);
      }
      node.style.transform = `translate(${inside}px, ${down}px)`;
      if (color) node.style.color = color;
      layer.append(node);
      setTimeout(() => node.remove(), words ? 1850 : 950);
    },

    top(state, spend = 0) {
      $('#round').textContent = `Round ${state.round}`;
      const pips = Array.from({ length: LIGHT_MAX }, (_, i) => el('i', { className: i < state.light - spend ? 'lit' : i < state.light ? 'spent' : '' }));
      $('#light').replaceChildren(el('span', {}, 'Light'), ...pips);
      $('#light').setAttribute('aria-label', `${state.light} of ${LIGHT_MAX} Light`);
    },

    async banner(text, wait) {
      $('#banner').textContent = text;
      $('#banner').classList.add('on');
      await wait(850);
      $('#banner').classList.remove('on');
      await wait(150);
    },

    /** Takes down a banner and any words left over from an earlier battle. */
    clear() {
      $('#banner').classList.remove('on');
      for (const node of layer.querySelectorAll('.float')) node.remove();
      for (const { node } of tags.values()) node.hidden = true;
    },

    /** Boxer's Grit, the Strain and the fire, while the Thunderplough is up. `after` is the state a lever would leave. */
    engine(state, after = null) {
      document.body.toggleAttribute('data-machine', Boolean(state.machine));
      if (!state.machine) return;
      const { strain, fire, choked } = state.machine, boxer = driver(state), most = sheet(boxer).hp;
      const next = after?.machine.strain ?? strain, high = Math.max(strain, next);
      const pip = (i) => el('i', { className: [i < Math.min(strain, next) ? 'on' : i < high ? 'change' : '', i >= STRAIN_SAFE ? 'hot' : ''].join(' ') });
      const grit = el('i');
      grit.style.width = `${(100 * boxer.hp) / most}%`;
      $('#engine').className = next > STRAIN_CHOKE ? 'over' : next > STRAIN_SAFE ? 'hot' : '';
      $('#engine').replaceChildren(
        el('div', { className: 'grit' }, el('span', {}, 'Boxer ', el('b', {}, String(boxer.hp))), el('div', { className: 'bar' }, grit)),
        el('div', { className: 'strain' }, el('span', {}, 'Strain ', el('b', {}, choked ? 'choked' : String(next))), el('div', { className: 'pips' }, ...Array.from({ length: Math.max(STRAIN_CHOKE, high) }, (_, i) => pip(i)))),
        el('div', { className: 'fire' }, el('span', {}, 'Fire ', el('b', {}, `${fire} ${fire === 1 ? 'round' : 'rounds'}`)), el('div', { className: 'pips' }, ...Array.from({ length: state.bell.fire }, (_, i) => el('i', { className: i < fire ? 'on' : '' })))),
      );
    },

    /** The row of levers: { lever: { off, pulled, onClick } }, or nothing to take it away. */
    levers(list = null) {
      $('#levers').replaceChildren(...Object.entries(list ?? {}).map(([id, { off, pulled, onClick }]) => {
        const { name, strain } = LEVERS[id];
        const button = el('button', { className: pulled ? 'pulled' : '', 'aria-disabled': String(Boolean(off)) }, name, el('small', {}, pulled ? 'Pulled' : `Strain ${strain > 0 ? '+' : '−'}${Math.abs(strain)}`));
        button.addEventListener('click', onClick);
        return button;
      }));
    },

    /* The order card */
    hint(text) { $('#card').replaceChildren(el('p', { className: 'hint' }, text)); },
    unit(unit, extra = '') {
      const s = sheet(unit), stat = (label, value) => el('span', {}, `${label} `, el('b', {}, String(value)));
      const about = s.trait ? el('p', { className: 'sum' }, el('b', {}, `${s.trait[0]}: `), s.trait[1]) : null;
      $('#card').replaceChildren(
        el('div', { className: 'head' }, el('h2', {}, s.name), el('span', { className: 'role' }, s.role)),
        el('div', { className: 'stats' }, stat(healthWord(unit), unit.hp), stat('Power', s.power), stat('Guard', s.guard), stat('Stride', s.stride), stat('Reach', s.reach)),
        extra ? el('p', { className: 'sum' }, extra) : about,
      );
    },
    /** A forecast: one strong line, then the reasons. */
    forecast(strong, result, ...lines) {
      $('#card').replaceChildren(el('p', { className: 'big' }, `${strong} `, el('em', {}, result)), ...lines.filter(Boolean).map((line) => el('p', { className: 'sum' }, line)));
    },
    /** [{ text, small, onClick, main, off, narrow }] */
    buttons(list) {
      $('#buttons').replaceChildren(...list.filter(Boolean).map(({ text, small, onClick, main, off, narrow }) => {
        const button = el('button', { className: `${main ? 'main' : ''} ${narrow ? 'narrow' : ''}`, 'aria-disabled': String(Boolean(off)) }, text, small ? el('small', {}, small) : null);
        button.addEventListener('click', onClick);
        return button;
      }));
    },

    end(state) {
      const heroes = active(state, 'fold').length, won = state.over === 'won';
      const { ending } = MISSIONS[state.mission];
      const [title, text] = (!won && ending.why?.[state.why]) || ending[state.over];
      $('#end-title').textContent = title;
      $('#end-text').textContent = text;
      const facts = [['rounds', state.round], ['humans driven off', state.units.filter((u) => sideOf(u) === 'humans' && u.out).length], state.machine ? ['Grit left in Boxer', driver(state).hp] : ['heroes standing', heroes]];
      $('#end-facts').replaceChildren(...facts.map(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, String(value)))));
    },
  };
}

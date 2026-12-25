// The flat parts of the screen: tags over heads, the Light, the order card and its buttons.
import { LEVERS, STRAIN_CHOKE, STRAIN_SAFE, driver } from '../battle/machine.js';
import { active, guardOf, hooks, sheet, showsLight, sideOf, strideOf } from '../battle/rules.js';
import { wornBy } from '../battle/grafts.js';
import { temperOf } from '../battle/tempers.js';
import { ROSTER } from '../battle/roster.js';
import { sound } from './sound.js';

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

export const healthWord = (unit) => (sheet(unit).hollow ? 'Straw' : sheet(unit).machine ? 'Boiler' : sheet(unit).wintered ? 'Hold' : sideOf(unit) === 'fold' ? 'Grit' : 'Nerve');

export function createHud() {
  const tags = new Map();
  const layer = $('#tags'), signs = [];
  let named = () => false; // Whose name the mission keeps over their head.
  const tips = [...$('#menu ul').children]; // For missions that bring no help of their own.

  /** Where the words now in the air are, so that new ones find a gap. */
  const shouts = [];

  function tagFor(unit) {
    if (!tags.has(unit.id)) {
      const number = el('span', { className: 'n' }), full = el('i'), loss = el('u'), note = el('span', { className: 'note' }), badge = el('span', { className: 'badge' });
      const node = el('div', { className: `tag ${sideOf(unit)}${sheet(unit).wintered ? ' wintered' : ''}` }, note, number, el('div', { className: 'bar' }, full, loss), badge);
      layer.append(node);
      tags.set(unit.id, { node, number, full, loss, note, badge });
    }
    return tags.get(unit.id);
  }

  return {
    screen(name) { document.body.dataset.screen = name; sound.screen(name); },

    /** Sets the number and bar on one unit's tag. `after` shows what a hit would leave. */
    tag(unit, { hp = unit.hp, after = hp, note = '', out = unit.out, marked = unit.marked, hitched = unit.hitched, doubt = unit.doubt } = {}) {
      const { node, number, full, loss, note: label, badge } = tagFor(unit), most = sheet(unit).hp;
      node.hidden = out;
      number.textContent = hp;
      full.style.width = `${(100 * Math.min(hp, after)) / most}%`;
      loss.style.left = `${(100 * Math.min(hp, after)) / most}%`;
      loss.style.width = `${(100 * Math.abs(hp - after)) / most}%`;
      label.textContent = note;
      if (named(unit)) node.dataset.name = sheet(unit).name.split(' ').at(-1); else delete node.dataset.name;
      badge.textContent = [marked && 'Marked', hitched && (hitched === 'slow' ? 'Slowed' : 'Chained'), doubt && 'Doubting', unit.stuck && 'Stuck', unit.fumbles && 'One-handed'].filter(Boolean).join(' ');
      node.classList.toggle('braced', unit.braced);
    },
    hideTag(id) { const tag = tags.get(id); if (tag) tag.node.hidden = true; },
    place(state, above) {
      for (const unit of active(state)) {
        const { x, y } = above(unit.id), tag = tags.get(unit.id);
        if (tag) tag.node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
      }
    },
    float({ x, y }, text, { color = '', words = false, size = 0, taunt = 0 } = {}) {
      const lasts = taunt || (words ? 1850 : 950); // A taunt stays up for as long as it takes to say, in milliseconds.
      const half = words ? Math.min(text.length * 4.4, 112) + 10 : 14;
      const inside = Math.min(innerWidth - half - 4, Math.max(half + 4, x));
      const node = el('div', { className: `float${words ? ' words' : ''}${taunt ? ' taunt' : ''}` }, el('b', {}, text));
      // Words keep clear of the bars at the top and of each other, even when a whole crowd shouts at once.
      // The gap checked is a little under the 27 they move by, or rounding can leave two of them stuck pushing apart for ever.
      let down = taunt ? y - 24 : y; // The one shouting keeps their number in sight.
      if (words) {
        down = Math.max(down, document.body.hasAttribute('data-machine') ? 134 : 74);
        for (let i = 0; i < shouts.length; i++) if (Math.abs(shouts[i].y - down) < 26.5 && Math.abs(shouts[i].x - inside) < shouts[i].half + half) { down = shouts[i].y + 27; i = -1; }
        const shout = { x: inside, y: down, half };
        shouts.push(shout);
        setTimeout(() => shouts.splice(shouts.indexOf(shout), 1), lasts);
      }
      node.style.transform = `translate(${inside}px, ${down}px)`;
      if (color) node.style.color = color;
      if (size) { node.classList.add('blow'); node.style.fontSize = `${Math.min(48, 26 + size * 2.5)}px`; } // A harder blow gets a bigger number.
      layer.append(node);
      if (taunt) node.style.animationDuration = `${lasts}ms`;
      setTimeout(() => node.remove(), lasts);
    },

    top(state, spend = 0) {
      const most = Math.max(state.lightMost, state.light);
      $('#round').textContent = `Round ${state.round}`;
      $('#goal').textContent = hooks(state).goalText?.(state) ?? '';
      $('#goal').classList.toggle('late', Boolean(hooks(state).urgent?.(state)));
      const pips = Array.from({ length: most }, (_, i) => el('i', { className: i < state.light - spend ? 'lit' : i < state.light ? 'spent' : '' }));
      $('#light').hidden = !showsLight(state);
      $('#light').replaceChildren(el('span', {}, 'Light'), ...pips);
      $('#light').setAttribute('aria-label', `${state.light} of ${most} Light`);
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

    /** Sets the menu and the board's name for a mission. */
    setting({ words = {}, light, rules }, name) {
      named = rules?.named ?? (() => false);
      $('#menu-title').textContent = name ?? '';
      const more = [light === null ? null : ['Red triangles', 'mark hexes where somebody could hit your hero next turn. A solid one means they could bring your hero down.'], ['Hold a finger', 'on anyone to see their details and the hexes they threaten. Pinch to zoom.']].filter(Boolean);
      $('#menu ul').replaceChildren(...(words.help ? [...words.help, ...more].map(([strong, text]) => el('li', {}, el('b', {}, strong), ` ${text}`)) : tips));
      $('#view').setAttribute('aria-label', `${words.place ?? name}, a hex board. Tap a hero, then tap where to go or whom to hit.`);
    },

    /** Words that sit on hexes: [{ x, y, text, warn, tap }]. `tap` makes it a finger-post beside what to tap next, on its 'left' or 'right'. */
    signs(list) {
      while (signs.length < list.length) signs.push(layer.insertBefore(el('div', { className: 'sign' }, el('b')), layer.firstChild));
      signs.forEach((node, i) => {
        node.hidden = !list[i];
        if (!list[i]) return;
        node.style.transform = `translate(${list[i].x.toFixed(1)}px, ${list[i].y.toFixed(1)}px)`;
        if (node.firstChild.textContent !== list[i].text) node.firstChild.textContent = list[i].text;
        node.classList.toggle('warn', Boolean(list[i].warn));
        if (list[i].tap) node.dataset.tap = list[i].tap; else delete node.dataset.tap;
      });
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
    unit(unit, extra = '', state = null) {
      const s = sheet(unit), stat = (label, value) => el('span', {}, `${label} `, el('b', {}, String(value)));
      const about = s.trait ? el('p', { className: 'sum' }, el('b', {}, `${s.trait[0]}: `), s.trait[1]) : null;
      const grafts = extra ? [] : wornBy(unit.kind, state?.farm?.grafts), temper = !extra && s.temper && temperOf(unit.kind, { [unit.kind]: s.temper });
      $('#card').replaceChildren(
        el('div', { className: 'head' }, el('h2', {}, s.name), el('span', { className: 'role' }, s.role)),
        el('div', { className: 'stats' }, stat(healthWord(unit), unit.hp), stat('Power', s.power), stat('Guard', guardOf(unit)), stat('Stride', state ? strideOf(state, unit) : s.stride), stat('Reach', s.near ? `${s.near} to ${s.reach}` : s.reach)),
        extra ? el('p', { className: 'sum' }, extra) : about,
        ...(grafts.length ? [el('p', { className: 'sum' }, el('b', {}, 'Wears: '), grafts.map((g) => g.name).join(', '))] : []),
        ...(temper ? [el('p', { className: 'sum' }, el('b', {}, 'Temper: '), temper.name)] : []),
      );
    },
    /** A forecast: one strong line, then the reasons. */
    forecast(strong, result, ...lines) {
      $('#card').replaceChildren(el('p', { className: 'big' }, `${strong} `, el('em', {}, result)), ...lines.filter(Boolean).map((line) => el('p', { className: 'sum' }, line)));
    },
    /** A word being explained. `light` makes the lamps at the top glow. Call it with nothing when it is over. */
    lesson(now = null) {
      document.body.toggleAttribute('data-lesson', Boolean(now));
      $('#light').classList.toggle('look', Boolean(now?.light));
      if (now) $('#card').replaceChildren(el('div', { className: 'lesson' }, el('h2', {}, now.title), el('p', {}, now.text)));
    },
    /** [{ text, small, onClick, main, off, narrow }] */
    buttons(list) {
      $('#buttons').replaceChildren(...list.filter(Boolean).map(({ text, small, onClick, main, off, narrow }) => {
        const button = el('button', { className: `${main ? 'main' : ''} ${narrow ? 'narrow' : ''}`, 'aria-disabled': String(Boolean(off)) }, text, small ? el('small', {}, small) : null);
        button.addEventListener('click', onClick);
        return button;
      }));
    },

    /** `graft` is one the squad found by winning here for the first time. */
    end(state, words = {}, graft = null) {
      $('#end-graft').hidden = !graft;
      if (graft) $('#end-graft').replaceChildren(el('b', {}, `New graft for ${ROSTER[graft.hero].name}: ${graft.name}`), ` ${graft.text}`);
      const heroes = active(state, 'fold').length, won = state.over === 'won';
      const [title, text] = won ? words.won ?? ['It is ours', ''] : words.lost?.[state.why] ?? words.lost?.[''] ?? ['Back to the barn', 'The squad is bruised, not beaten. Try again.'];
      $('#end-title').textContent = title;
      $('#end-text').textContent = text;
      const gone = state.units.filter((u) => sideOf(u) === 'humans' && !sheet(u).hollow && u.out), left = gone.filter((u) => !sheet(u).wintered).length, awake = gone.length - left;
      const men = gone.every((u) => sheet(u).wintered || sheet(u).animal);
      const facts = [[state.round === 1 ? 'round' : 'rounds', state.round], !gone.length || state.units.some((u) => sheet(u).hollow) ? null : awake ? ['woken', awake] : ['humans driven off', left], awake && left ? [men ? 'Trustees sent off' : 'humans driven off', left] : null, state.machine ? ['Grit left in Boxer', driver(state).hp] : [heroes === 1 ? 'hero standing' : 'heroes standing', heroes]].filter(Boolean);
      $('#end-facts').replaceChildren(...facts.map(([label, value]) => el('div', {}, el('dt', {}, label), el('dd', {}, String(value)))));
    },
  };
}

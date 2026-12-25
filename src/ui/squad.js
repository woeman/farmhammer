// Choosing who goes, for the missions that let you.
import { ROSTER } from '../battle/roster.js';

const $ = (selector) => document.querySelector(selector);

/** `absent` is [kind, why], for a hero who has to stay behind. `wears(kind)` gives the grafts a hero has, and `temper(kind)` their temper or null. Resolves with the heroes picked, fixed ones first, or null if the player went back. */
export function pickSquad({ fixed, choose, from, suggest, note = '', absent = null, back = 'Back to the map' }, sound, wears = () => [], temper = () => null) {
  const picked = new Set(suggest);
  const list = $('#pick-list'), go = $('#pick-go');
  document.body.dataset.screen = 'pick';
  $('#pick-back').textContent = back;
  const row = (kind, always) => {
    const { name, role, signature } = ROSTER[kind], button = document.createElement('button'), small = document.createElement('small');
    small.textContent = always ? 'Always goes on this one' : `${role}. ${signature.name}${temper(kind) ? `, ${temper(kind).name}` : ''}`;
    button.append(document.createElement('i'), name, small);
    const grafts = wears(kind);
    if (grafts.length) button.append(Object.assign(document.createElement('small'), { className: 'wears', textContent: `Wears ${grafts.map((g) => g.name).join(', ')}` }));
    if (always) button.setAttribute('aria-disabled', 'true');
    button.addEventListener('click', () => {
      if (always) return;
      sound.play('tap');
      if (picked.has(kind)) picked.delete(kind);
      else { if (picked.size === choose) picked.delete([...picked][0]); picked.add(kind); }
      show();
    });
    return { kind, always, button };
  };
  const rows = [...fixed.map((kind) => row(kind, true)), ...from.map((kind) => row(kind, false))];
  list.replaceChildren(...rows.map((r) => r.button));
  if (absent) {
    // Someone the player will look for, and why they are not here.
    const [kind, why] = absent, gap = document.createElement('p'), small = document.createElement('small');
    gap.className = 'absent';
    small.textContent = why;
    gap.append(document.createElement('i'), ROSTER[kind].name, small);
    list.prepend(gap);
  }
  function show() {
    for (const { kind, always, button } of rows) button.setAttribute('aria-pressed', String(always || picked.has(kind)));
    const left = choose - picked.size;
    $('#pick-text').textContent = `${left ? `Choose ${left} more.` : `Choose ${choose}. Tapping another swaps them in.`} ${note}`;
    go.setAttribute('aria-disabled', String(left > 0));
  }
  show();
  return new Promise((done) => {
    go.onclick = () => { if (picked.size === choose) { sound.play('tap'); done([...fixed, ...picked]); } };
    $('#pick-back').onclick = () => { sound.play('tap'); done(null); };
  });
}

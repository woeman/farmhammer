// Choosing a hero's temper: two lancet windows, and the one that is picked is lit from behind.
import { ROSTER } from '../battle/roster.js';
import { TEMPERS } from '../battle/tempers.js';
import { SIGILS, drawSigil } from '../scene/sigils.js';

const $ = (selector) => document.querySelector(selector);
const el = (name, props, ...children) => { const node = Object.assign(document.createElement(name), props); node.append(...children); return node; };

/** A lancet window with the hero's sign for its rose, and panes below it. The second of a pair has its glass the other way round. */
function glass(hero, second) {
  const w = 320, h = 520, canvas = el('canvas', { width: w, height: h }), c = canvas.getContext('2d'), { hue, glass: [a, b] } = SIGILS[hero], [one, two] = second ? [b, a] : [a, b];
  canvas.setAttribute('aria-hidden', 'true');
  const back = c.createRadialGradient(w / 2, 175, 20, w / 2, 190, 290);
  back.addColorStop(0, hue); back.addColorStop(0.45, one); back.addColorStop(1, '#0b0709');
  c.fillStyle = back;
  c.fillRect(0, 0, w, h);
  // Leaded panes, long and pointed, fanning up from the sill.
  c.strokeStyle = '#0b0709'; c.lineWidth = 5; c.lineJoin = 'round';
  for (let i = -4; i <= 4; i++) {
    const x = w / 2 + i * 36;
    c.beginPath(); c.moveTo(x - 18, h); c.lineTo(x - 18, 330 - Math.abs(i) * 6); c.quadraticCurveTo(x - 15, 292 - Math.abs(i) * 6, x, 270 - Math.abs(i) * 6); c.quadraticCurveTo(x + 15, 292 - Math.abs(i) * 6, x + 18, 330 - Math.abs(i) * 6); c.lineTo(x + 18, h); c.closePath();
    c.fillStyle = i % 2 ? `${two}cc` : `${hue}66`; c.fill(); c.stroke();
  }
  for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; c.beginPath(); c.moveTo(w / 2 + Math.cos(t) * 130, 170 + Math.sin(t) * 130); c.lineTo(w / 2 + Math.cos(t) * 330, 170 + Math.sin(t) * 330); c.lineWidth = 4; c.stroke(); }
  drawSigil(c, hero, w / 2, 172, 132);
  return canvas;
}

/** Makes the screen. What it returns asks about one hero, and resolves with a temper's id, null to go without, or undefined if nothing was changed. */
export const createTemperScreen = ({ sound, screen }) => (hero, now, fit = {}) => new Promise((done) => {
  const { name } = ROSTER[hero], signature = { ...ROSTER[hero].signature, ...fit?.signature }, two = Object.entries(TEMPERS[hero]), go = $('#temper-go'), leave = $('#temper-back');
  let picked = now;
  $('#temper').style.setProperty('--hue', SIGILS[hero].hue);
  $('#temper-title').textContent = `What is ${name} made of?`;
  $('#temper-text').replaceChildren(el('b', { textContent: `${signature.name}. ` }), signature.text);
  const cards = two.map(([id, temper], i) => {
    const card = el('button', { className: 'window' }, glass(hero, i === 1), el('b', { textContent: temper.name }), el('span', { textContent: temper.text }), el('small', { textContent: temper.play }));
    card.addEventListener('click', () => { sound.play(picked === id ? 'tap' : 'brace'); picked = picked === id ? null : id; show(); });
    return { id, card };
  });
  $('#temper-list').replaceChildren(...cards.map((c) => c.card));
  function show() {
    for (const { id, card } of cards) card.setAttribute('aria-pressed', String(id === picked));
    go.setAttribute('aria-disabled', String(picked === now));
    go.textContent = picked ? (picked === now ? 'As it is now' : `Temper ${name}`) : now ? 'Go without' : 'Choose one';
  }
  leave.textContent = now ? 'Back' : 'Not yet';
  show();
  screen('temper');
  $('#temper').scrollTop = 0;
  go.onclick = () => { if (picked === now) return; sound.play(picked ? 'bulwark' : 'tap'); done(picked); };
  leave.onclick = () => { sound.play('tap'); done(undefined); };
});

// A choice the whole farm makes once, such as what the mill's light is for.
const $ = (selector) => document.querySelector(selector);
const el = (name, props, ...children) => { const node = Object.assign(document.createElement(name), props); node.append(...children); return node; };

/** Shows a mission's `choice` and resolves with the id of the option taken. The first tap picks one up, and the second button settles it. `settle` and `back` are what the buttons say. */
export function choose({ ask, small, options, settle = 'Drop the nail', back = 'Decide later' }, sound) {
  const go = $('#choice-go');
  let picked = null;
  $('#choice-back').textContent = back;
  $('#choice-ask').textContent = ask;
  $('#choice-small').textContent = small;
  const cards = options.map(({ id, name, who, line, effects }) => {
    const card = el('button', { className: 'option' }, el('b', { textContent: name }), el('span', { className: 'who', textContent: who }), el('span', { textContent: line }), ...effects.map((text) => el('small', { textContent: text })));
    card.addEventListener('click', () => { sound.play('tap'); picked = id; show(); });
    return { id, card };
  });
  function show() {
    for (const { id, card } of cards) card.setAttribute('aria-pressed', String(id === picked));
    go.setAttribute('aria-disabled', String(!picked));
    go.textContent = picked ? `${settle}: ${options.find((o) => o.id === picked).name.toLowerCase()}` : 'Choose one';
  }
  $('#choice-list').replaceChildren(...cards.map((c) => c.card));
  show();
  return new Promise((done) => { go.onclick = () => { if (picked) { sound.play('build'); done(picked); } }; });
}

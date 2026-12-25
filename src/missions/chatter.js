// Short lines anyone might say in any battle. One is picked at random, and never twice in a battle.
export const RUNNING = {
  hand: ['I\'m paid by the day, and the day\'s over!', 'That goose has a rivet gun. That goose has a RIVET GUN.', 'You can keep the boots!', 'My sister said take the post office job. I\'m taking it!', 'I\'m not paid for this!', 'It looked at me!', 'They\'re walking on two legs!', 'My mother was right!'],
  gateman: ['Hurdle\'s all yours!', 'I only do gates!', 'Tell the Squire I quit!'],
  fowler: ['Out of salt! Out of patience! Out of here!', 'Keep your shilling!'],
  foreman: ['That\'s it. Fall back. I\'ll post you my notice, Squire.'],
};
export const PANICKING = ['Where\'s he going? Should we be going?', 'I\'ll just see that he gets home safe!'];
export const DOWN = {
  boxer: 'Set me down a minute. Only a minute.', tallow: 'Somebody take the lantern. Somebody count.', nettle: 'I\'m not hurt. I\'m lying down angrily.',
  quill: 'Structural failure. Mine.', pockets: 'Put it on my account.', clarion: 'And so... he falls. Did everybody see?', marrow: 'I\'ll be in the barn.',
};

/** Which of a mission's lines this event sets off. Each is said once, and only by someone who is there. */
export function cues(lines, event, state, { said, names, present }) {
  const unit = event.unit && state.units.find((u) => u.id === event.unit);
  const out = [];
  lines.forEach((line, i) => {
    if (said.has(i) || !line.on(event, state, unit)) return;
    let [who, text] = line.say;
    // A hero who isn't in this battle stays quiet, unless the line explains a rule. Then someone else says it.
    if (names.has(who) && !present.has(who)) { if (!line.teaches || !present.size) return; [who] = present; }
    said.add(i);
    out.push([who, text]);
  });
  return out;
}

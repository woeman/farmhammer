// The name of a signature, thrown across the top of the board as it is used, and what the hero has to say about it.
const CRIES = {
  boxer: ['Behind me. All of you.', 'I\'ve held up barns.', 'Lean. That\'s what I\'m for.', 'Go on, then. Hit the big one.'],
  tallow: ['Hold still. This is the good light.', 'Nobody goes out tonight.', 'There. Now you\'re only mostly hurt.', 'By horn and by lamplight, get UP.'],
  nettle: ['I SAID MOVE!', 'This is going to be your problem!', 'I didn\'t come here to go ROUND things!', 'Mind your ribs!'],
  quill: ['To code. My code.', 'Three rivets. It will outlive us.', 'Stand there. It\'s load-bearing.', 'I measured it while you were shouting.'],
  pockets: ['Behind you. No, the other behind you.', 'You weren\'t using these.', 'Snip.', 'I\'ll give them back. That\'s a lie.'],
  clarion: ['BEHOLD! It is MORNING because I SAY SO!', 'Everybody look at me! Now regret it!', 'I have been holding this note since Tuesday!', 'Rise! Or fall! I\'m not fussy!'],
  marrow: ['It\'s gone off. So has my patience.', 'Bucket.', 'Four stomachs, one opinion.', 'Heads up. Or don\'t.'],
};
/** One of a hero's cries. `fresh` picks a line that hasn't been used in this battle, or gives nothing. */
export const cry = (hero, fresh) => fresh(CRIES[hero]) ?? '';

let shown = 0;
export async function plate({ signature }, line, wait) {
  const node = document.querySelector('#feat'), mine = ++shown;
  node.querySelector('b').textContent = signature.name;
  node.querySelector('span').textContent = line;
  node.querySelector('span').hidden = !line;
  node.classList.remove('on');
  void node.offsetWidth; // So that it starts again if the last one is still leaving.
  node.classList.add('on');
  await wait(1500);
  if (mine === shown) node.classList.remove('on');
}

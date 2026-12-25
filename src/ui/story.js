// The spoken parts: full scenes before and after a battle, and short lines during one.
// A scene is a list. A string is what we see; a pair is [who speaks, what they say].
const $ = (selector) => document.querySelector(selector);
const HUMANS = new Set(['Hired Hand', 'Gateman', 'Fowler', 'Foreman', 'Foreman Ruddock', 'Squire Thrale', 'Surveyor', 'Navvy', 'Chainman', 'Blaster', 'Clerk', 'Tractor driver', 'Director Slate']);
/** Long enough to read twice. */
const readTime = (text) => 1500 + text.length * 55;

export function createStory({ sound }) {
  const box = $('#story'), who = $('#story-who'), line = $('#story-line'), count = $('#story-count');
  const bubble = $('#speech'), queue = [];
  let next = null, skip = null, showing = null;

  $('#story').addEventListener('click', () => next?.());
  $('#story-skip').addEventListener('click', (event) => { event.stopPropagation(); skip?.(); });
  addEventListener('keydown', (event) => {
    if (document.body.dataset.screen !== 'story' || event.target.closest?.('button')) return;
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); next?.(); }
    if (event.key === 'Escape') skip?.();
  });

  function hush() {
    clearTimeout(showing);
    showing = null;
    queue.length = 0;
    bubble.hidden = true;
  }

  function speakNext() {
    clearTimeout(showing);
    showing = null;
    const said = queue.shift();
    bubble.hidden = !said;
    if (!said) return;
    const [name, text] = said;
    bubble.classList.toggle('humans', HUMANS.has(name));
    bubble.replaceChildren(Object.assign(document.createElement('b'), { textContent: name }), ` ${text}`);
    bubble.style.animation = 'none';
    void bubble.offsetWidth; // Restarts the little slide in.
    bubble.style.animation = '';
    showing = setTimeout(speakNext, readTime(text) / (queue.length > 1 ? 1.4 : 1));
  }
  bubble.addEventListener('click', speakNext);

  return {
    /** Plays a scene, one tap at a time. Resolves true at the end, or false if it was put down half way. */
    async scene(scene, { onLine = () => {}, last = 'Begin', small = '' } = {}) {
      hush();
      document.body.dataset.screen = 'story';
      let going = true, finished = true;
      for (const [i, entry] of scene.entries()) {
        const [name, text] = Array.isArray(entry) ? entry : ['', entry];
        who.textContent = name;
        line.textContent = text;
        box.classList.toggle('seen', !name);
        box.classList.toggle('humans', HUMANS.has(name));
        count.textContent = i === scene.length - 1 ? last : 'Tap to go on';
        $('#story-small').textContent = small;
        onLine(name, text);
        await new Promise((done) => {
          next = () => { sound.play('tap'); done(); };
          skip = () => { going = false; sound.play('tap'); done(); };
          this.stop = () => { going = finished = false; done(); };
        });
        if (!going) break;
      }
      next = skip = null;
      this.stop = () => {};
      return finished;
    },
    /** Puts down a scene that is playing. */
    stop() {},
    /** Says something over the battle without stopping it. */
    line(name, text) { queue.push([name, text]); if (!showing) speakNext(); },
    hush,
  };
}

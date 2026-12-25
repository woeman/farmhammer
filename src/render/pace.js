// Keeps battles smooth: watches how long moving frames take, and draws fewer pixels when a phone falls behind.
const BEST = 1, WORST = 0.4, STEP = 0.15;
const SLOW = 36;    // Milliseconds. An iPhone saving its battery holds every page at 33, and fewer pixels would not help it.
const LOOK = 24;    // How many moving frames to judge by,
const SOON = 1000;  // or fewer, once they have taken this many milliseconds between them.
const FEWEST = 8;
/** Tablets have so many pixels that a full-size picture would crawl. A phone's is under this. */
const MOST_PIXELS = 2.4e6;

/** `saved` has get and set, and remembers how this device got on last time. */
export function createPace(saved) {
  // Start one step better than last time, in case something else was slowing it down.
  let quality = Math.min(BEST, (saved.get('quality') ?? BEST) + STEP), times = [], spent = 0;
  return {
    get quality() { return quality; },
    /** Takes the length of one moving frame. True when the picture should shrink. */
    frame(ms) {
      times.push(ms);
      spent += ms;
      if (times.length < LOOK && (spent < SOON || times.length < FEWEST)) return false;
      // The middle one, so that a single hitch while something loads costs nothing.
      const middle = times.sort((a, b) => a - b)[times.length >> 1];
      times = [];
      spent = 0;
      const before = quality;
      if (middle > SLOW) quality = Math.max(WORST, quality - STEP * (middle > SLOW * 2 ? 2 : 1));
      if (saved.get('quality') !== quality) saved.set('quality', quality); // Also when it kept up, so it can climb back over a few visits.
      return quality !== before;
    },
  };
}

/** How many pixels to draw for each point of the screen. */
export function pixelRatio(width, height, screen, touch) {
  const most = touch ? Math.sqrt(MOST_PIXELS / (width * height)) : Infinity;
  return Math.min(screen, 2, Math.max(1, most));
}

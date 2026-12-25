// Keeps battles smooth: watches how long moving frames take, and draws fewer pixels when a phone falls behind.
const BEST = 1, WORST = 0.4, STEP = 0.15;
const SLOW = 30;    // Milliseconds. Slower than this looks jerky.
const LOOK = 24;    // How many frames to judge by.
/** Tablets have so many pixels that a full-size picture would crawl. A phone's is under this. */
const MOST_PIXELS = 2.4e6;

/** `saved` has get and set, and remembers how this device got on last time. */
export function createPace(saved) {
  // Start one step better than last time, in case something else was slowing it down.
  let quality = Math.min(BEST, (saved.get('quality') ?? BEST) + STEP), times = [];
  return {
    get quality() { return quality; },
    /** Takes the length of one moving frame. True when the picture should shrink. */
    frame(ms) {
      times.push(ms);
      if (times.length < LOOK) return false;
      // The middle one, so that a single hitch while something loads costs nothing.
      const middle = times.sort((a, b) => a - b)[LOOK / 2];
      times = [];
      if (middle <= SLOW || quality <= WORST) return false;
      quality = Math.max(WORST, quality - STEP);
      saved.set('quality', quality);
      return true;
    },
    /** Nothing is moving, so frames are being skipped on purpose. */
    rest() { times = []; },
  };
}

/** How many pixels to draw for each point of the screen. */
export function pixelRatio(width, height, screen, touch) {
  const most = touch ? Math.sqrt(MOST_PIXELS / (width * height)) : Infinity;
  return Math.min(screen, 2, Math.max(1, most));
}

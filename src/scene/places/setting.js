// Puts a place together: what stands in it, the floor under that, and the air over it. Each place says how it wants them to look.
import { Color, Vector3 } from '../../../vendor/three.js';
import { layFloor } from '../floors.js';
import { drift, embers, flames, halos, mist, rain, rays, shafts } from '../weather.js';

const AMBER = '#ff9a3c', COLD = '#b9cfff';
/** Things that drift, by name. See `drift` in weather.js. */
const ADRIFT = {
  dust: { colors: ['#ffe2b0', '#ffd08a'], count: 130, size: 0.022, speed: 0.05, wind: [0.1, 0.03], strength: 0.75 },
  pollen: { colors: ['#fff0c8', '#ffe0a0'], count: 110, size: 0.03, speed: -0.03, wind: [0.35, 0.08], strength: 0.8 },
  seeds: { colors: ['#e8e4d8', '#cfd6e4'], count: 90, size: 0.035, speed: 0.06, wind: [1.3, 0.3], sway: 0.6, strength: 0.7 },
  petals: { colors: ['#f4c9c4', '#fbe9dc', '#e79a98'], count: 60, size: 0.055, speed: 0.4, wind: [0.5, 0.2], sway: 0.6, flat: true, strength: 1 },
  leaves: { colors: ['#b5682a', '#c98a34', '#8a4a20', '#d9a546'], count: 60, size: 0.075, speed: 0.55, wind: [0.4, 0.15], sway: 0.8, flat: true, strength: 1 },
  ash: { colors: ['#4a4644', '#6a6460'], count: 80, size: 0.03, speed: 0.22, wind: [0.4, 0.1], sway: 0.5, strength: 0.7 },
  fireflies: { colors: ['#ffd25a', '#d8f06a'], count: 46, size: 0.07, speed: -0.02, wind: [0.08, 0.05], sway: 1.1, high: 2.6, glow: true, strength: 1.6 },
  light: { colors: ['#dfe9ff', '#ffffff'], count: 70, size: 0.045, speed: -0.25, wind: [0.05, 0.02], glow: true, strength: 1.2 },
  gold: { colors: ['#ffb350', '#ffd690'], count: 90, size: 0.045, speed: -0.28, wind: [0.08, 0], glow: true, strength: 1.3 },
  snow: { colors: ['#f2f6ff'], count: 420, size: 0.042, speed: 0.95, wind: [0.45, 0.15], sway: 0.4, wide: 24, deep: 34, high: 12, strength: 0.9 },
};

/**
 * Finishes a place and adds it all to `root`. Returns its floor.
 * `floor` goes to `layFloor`. The rest is the air, and any of it can be left out: `mist` (its strength), `rain` (how many drops), `drift` (names from ADRIFT,
 * or { is: name, ...changes }), `rays` and `shafts` (see weather.js), and `halos` or `cold` for lights beyond the lamps and fires of the pile: [x, y, z, size].
 */
export function setUp(kit, root, pile, between, { floor, mist: thick = 0, mistColor = null, rain: drops = 0, drift: adrift = [], rays: beams = null, shafts: shining = null, halos: more = [], cold = [], glow = 0.24, deep = 0 }) {
  const { clock, textures } = kit, amber = new Color(AMBER), texture = textures.mudShape;
  const fires = pile.fires.map((at) => new Vector3(...at)), lamps = [...fires, ...pile.lamps.map((at) => new Vector3(...at))].slice(0, 6);
  const first = root.children.length;
  pile.join('stone', 'rock', 1.5); pile.join('brass', 'iron', 1.6); pile.join('snow', 'soft', 0.8);
  pile.build(kit, root);
  for (const one of root.children.slice(first)) one.traverse((node) => { node.frustumCulled = true; }); // None of it moves, so what is off the screen need not be drawn.
  const ground = layFloor(kit, { lamps, ...floor });
  root.add(ground.mesh);
  const lit = [...fires.map(({ x, y, z }) => [x, y, z, 2.3]), ...pile.lamps.map(([x, y, z]) => [x, y, z, 1.7]), ...more];
  if (lit.length) root.add(halos({ places: lit, color: amber, strength: glow }));
  if (cold.length) root.add(halos({ places: cold, color: new Color(COLD), strength: glow }));
  if (fires.length) root.add(flames({ clock, places: pile.fires.map(([x, y, z, size = 0.62]) => [x, y - 0.3, z, size]), texture }), embers({ clock, from: pile.fires, between }));
  if (thick) root.add(mist({ clock, lamps, lampColor: amber, texture, color: mistColor ? new Color(mistColor) : kit.haze, strength: thick }));
  if (drops) root.add(rain({ clock, lamps, lampColor: amber, between, count: drops }));
  for (const one of adrift) {
    const { is, ...own } = typeof one === 'string' ? { is: one } : one, look = { ...ADRIFT[is], ...own };
    root.add(drift({ clock, between, ...look, deep: (look.deep ?? 26) + deep, middle: deep / 6, colors: look.colors.map((tone) => new Color(tone)) }));
  }
  if (beams) root.add(rays({ clock, texture, ...beams, color: beams.color ? new Color(beams.color) : kit.heavens.moon.value }));
  if (shining) root.add(shafts({ clock, texture, ...shining, color: new Color(shining.color) }));
  return ground;
}

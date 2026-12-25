// The top field before any iron came: a small farm, the far hills, and nothing that burns except the sun and one window.
// It has none of the shapes in gothic.js. That is the point of it. Only scenes use it: at dusk on the last ordinary evening, and by night for the funeral.
import { BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, Group, IcosahedronGeometry, Shape, SphereGeometry, Vector3 } from '../../../vendor/three.js';
import { COLS } from '../../battle/hex.js';
import { seeded } from '../../battle/random.js';
import { Pile } from '../yard.js';
import { hedge, pickFrom, stones, tufts, wall } from './pieces.js';
import { setUp } from './setting.js';

const DUSK = {
  sky: ['#24346a', '#e58a4c', '#ffd08a'], stars: 0.25, moon: ['#ffb56a', 5.2], rim: ['#ff9a52', 2.6], fill: ['#8f8fc0', '#6a4a2a', 1.5], fog: '#c98352', clouds: 0.55, rift: 0,
  finish: { haze: 0.75, light: 1.22, contrast: 1.12, color: 1.14, shade: '#120a14', glow: 0.7 },
};
const NIGHT = {
  sky: ['#070b18', '#1a2340', '#39324a'], stars: 1.6, moon: ['#a9bfff', 3.1], rim: ['#8ea6e0', 1.1], fill: ['#6a7cb4', '#2c2620', 1], fog: '#161b2c', clouds: 0.35, rift: 0,
  finish: { haze: 1, light: 1.3, contrast: 1.12, color: 0.96, shade: '#02040a', glow: 0.55 },
};
/** The same night with the sky open: everything is lit from behind, by a harvest that isn't ours. */
const TORN = {
  sky: ['#08070f', '#2c1614', '#6a3018'], stars: 0.3, moon: ['#8f9cd0', 1.5], rim: ['#ff9a3c', 5.5], fill: ['#5a4a5c', '#1c0f0a', 0.6], fog: '#2a130d', clouds: 1, rift: 0,
  finish: { haze: 1.15, light: 1.3, contrast: 1.22, color: 1.06, shade: '#04030a', glow: 0.7 },
};

/** Hills in strips of field, a stand of elms, a windmill, a village church no bigger than it should be. */
function far(kit, between, night) {
  const pile = new Pile(), holder = new Group(), put = (shape, color, at, turn, scale) => pile.add('far', shape, color, { at, turn, scale });
  const tones = night ? ['#1a2030', '#202738', '#171c2a'] : ['#8a6a3a', '#a07c40', '#6f7440', '#7c6a3c', '#58663c'];
  const ridge = (z, base, rise, step, dim) => {
    for (let x = -96; x < 96; x += step) {
      const y = (v) => base + Math.sin(v * 0.05 + z) * rise + Math.sin(v * 0.13 + z * 2) * rise * 0.3, shape = new Shape();
      shape.moveTo(x, -6); shape.lineTo(x, y(x)); shape.lineTo(x + step * 0.5, y(x + step * 0.5)); shape.lineTo(x + step + 0.1, y(x + step)); shape.lineTo(x + step + 0.1, -6);
      put(new ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false }), night ? tones[Math.abs(Math.round(x)) % 3] : dim ?? pickFrom(tones, between), [0, 0, z]);
    }
  };
  ridge(-64, 5.2, 1.6, 12, '#7d6a78'); ridge(-54, 3.4, 1.3, 7); ridge(-44, 1.6, 0.9, 5);
  const dark = night ? '#0d111b' : '#3b3a2c';
  for (let i = 0; i < 26; i++) {
    const x = between(-48, 48), h = between(1.6, 3.6), y = 1.9 + Math.sin(x * 0.05 - 44) * 0.9;
    if (Math.abs(x - 15) < 4 || Math.abs(x + 5) < 7) continue; // The mill and the sun have the sky to themselves.
    put(new IcosahedronGeometry(h * 0.5, 1), dark, [x, y + h * 0.55, -43], [0, i, 0], [1.15, 1, 0.6]);
    put(new CylinderGeometry(0.1, 0.16, h * 0.5, 5), dark, [x, y + h * 0.12, -43]);
  }
  const wood = night ? '#141926' : '#5a4a3c';
  put(new CylinderGeometry(1.1, 1.9, 6.5, 8), wood, [15, 4.4, -44]);
  put(new ConeGeometry(1.35, 1.6, 8), dark, [15, 8.4, -44]);
  for (let k = 0; k < 4; k++) { const a = 0.4 + (k * Math.PI) / 2; put(new BoxGeometry(4.6, 0.18, 0.1), dark, [15 + Math.cos(a) * 2.3, 7.4 + Math.sin(a) * 2.3, -42.4], [0, 0, a]); put(new BoxGeometry(3.3, 0.8, 0.06), wood, [15 + Math.cos(a) * 2.8 - Math.sin(a) * 0.45, 7.4 + Math.sin(a) * 2.8 + Math.cos(a) * 0.45, -42.5], [0, 0, a]); }
  put(new BoxGeometry(1.6, 3.2, 1), dark, [-27, 4.2, -47]); put(new ConeGeometry(1, 2.2, 4), dark, [-27, 6.9, -47], [0, Math.PI / 4, 0]); put(new BoxGeometry(4, 1.7, 1), dark, [-24.4, 3.6, -47]);
  // The sun as it goes, or a small plain moon.
  if (night) pile.add('far', new CircleGeometry(1.6, 32), '#cfd8ee', { at: [17, 31, -66] });
  else pile.add('moon', new CircleGeometry(7.5, 48), '#ff9a3e', { at: [-5, 9.5, -70] });
  pile.build(kit, holder);
  return [holder, kit.sky(new SphereGeometry(85, 32, 20))];
}

export function buildHome(kit, { night = false } = {}) {
  const root = new Group(), pile = new Pile(), random = seeded(27), between = (a, b) => a + random() * (b - a);
  const grass = night ? ['#4a5a48', '#55604a'] : ['#7c7a3a', '#8f8440', '#6a7038'], wheat = night ? '#6a6a5c' : '#d9a648';
  // Ploughed on the left, as far as he has got. Stubble on the right.
  for (let i = 0; i < 90; i++) { const x = between(2.6, 7.2), z = between(-9, 9); tufts(pile, between, x, z, { count: 3, color: wheat, tall: 0.3, spread: 0.5 }); }
  for (let i = 0; i < 90; i++) { const side = i % 2 ? 1 : -1; tufts(pile, between, side * between(7.4, 13), between(-13, 11), { count: 3, y: 0, tall: 0.5, color: pickFrom(grass, between) }); }
  // A strip of standing wheat across the back, with the light coming through it.
  for (let i = 0; i < 190; i++) tufts(pile, between, between(-15, 15), between(-17.5, -13), { count: 3, y: 0, tall: 1.05, color: wheat, spread: 0.4 });
  hedge(pile, between, -8.4, -11.4, -2.4, -11.6, { high: 1.15 }); hedge(pile, between, 2.4, -11.6, 8.6, -11.4, { high: 1.15 });
  wall(pile, between, -8.6, -10.6, -8.6, 7, 0.95, { posts: false, thick: 0.55 });
  for (let z = -10; z < 8; z += 2.05) pile.put('fence', 8.7, 0, z, Math.PI / 2 + between(-0.03, 0.03));
  for (const x of [-2.1, 2.1]) pile.add('wood', new BoxGeometry(0.26, 1.7, 0.26), '#6d5130', { at: [x, 0.85, -11.5] });
  for (const y of [0.35, 0.75, 1.15]) pile.add('wood', new BoxGeometry(3.8, 0.13, 0.08), '#80603a', { at: [-0.2, y, -11], turn: [0, 0.22, 0] }); // A gate that has never shut.
  // The farm itself: one barn, one light, a heap of hay.
  pile.put('barn', -12.5, 0, -17, 0.55, 1.05).put('hay', 6.4, 0, -7.6, 0.5).put('hay', 7.3, 0, -6.4, 1.4, 0.9).put('cart', 7, 0, -2.5, 0.4).put('trough', -7.4, 0.02, 3.4, Math.PI / 2);
  pile.put('tree', -9.8, 0, -6.4, 0.4, 0.9).put('tree', 11.6, 0, -12, 2.2, 1.15).put('tree', -13, 0, 3, 4, 0.8);
  for (const [x, y, z] of [[-9.95, 2, -13.6]]) pile.add('glow', new BoxGeometry(0.42, 0.55, 0.1), '#ffb04a', { at: [x, y, z], turn: [0, 0.55, 0] });
  stones(pile, between, -7.3, -8.6, { count: 5, size: [0.16, 0.34] });
  // Where they will bury him. By night the hole is dug, and square.
  if (night) {
    pile.add('mud', new BoxGeometry(2.4, 0.3, 1.5), '#4a3626', { at: [2.2, 0.12, 9.6] });
    pile.add('mud', new IcosahedronGeometry(0.9, 1), '#4a3626', { at: [-2.3, 0.2, 8.8], scale: [1.3, 0.55, 0.8] });
  }
  setUp(kit, root, pile, between, {
    floor: {
      terrain: Array(COLS * 9).fill('open'), land: { is: 'grass', colors: night ? ['#1d2a22', '#33422c'] : ['#4c5426', '#7d7436'] }, tile: { is: 'straw', colors: night ? ['#3a3a30', '#55503c'] : ['#8a682f', '#b88c46'] }, other: { is: 'earth', colors: ['#3a271b', '#5f4430'] },
      cover: (cell) => (cell % COLS < 5 ? 'other' : 'tile'), furrows: 1, joint: 0, frames: 0, wet: night ? 0.5 : 0.12, water: 0, outside: 1.1,
      places: { other: [[-3, -9, 5, 4, 1], [-3, 8.5, 5, 4, 1], [-1, 0, 5, 12, 1]], dark: [[-9.4, 0, 1.2, 9, 0.5]] },
    },
    mist: night ? 0.8 : 0.28, mistColor: night ? null : '#e0a066', drift: night ? ['fireflies'] : [{ is: 'pollen', colors: ['#ffe2a0', '#ffc86a'], count: 150 }, { is: 'seeds', count: 40 }],
    ...(!night && { rays: { places: [[-4, -6, 2.4], [1, -9, 3], [5, -3, 2]], from: [-0.1, 0.35, -0.9], long: 18, color: '#ffb060', strength: 0.1 } }),
  });
  const scenery = far(kit, between, night);
  root.add(...scenery);
  const place = {
    root,
    lights: { shed: new Vector3(-9.4, 2.2, -12.6), lamps: [new Vector3(-6, 1.4, -13), new Vector3(9, 1, -9)], sun: night ? [9, 15, 11] : [-7, 6.5, -15] },
    wayOut: [[0, -11], [0, -20], [0, -40]],
    air: night ? NIGHT : DUSK,
    /** How far the sky has come open, 0 or 1. The light follows it. See films/fall.js. */
    torn: 0,
    warmth: () => place.torn,
    reset() { place.torn = 0; },
  };
  if (night) place.warmer = TORN;
  return place;
}

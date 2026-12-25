// What the cold places share: the colours of frost and snow, and the mill on Harrow Hill.
import { BoxGeometry, Group } from '../../../vendor/three.js';
import { Pile } from '../yard.js';

/** Ground colours for pasture.js, by how cold it is. */
export const FROST = { tuft: '#b9c6bf', step: '#858e81', dry: ['#c2bfa8', '#d8d9cc'], earth: ['#5a4131', '#7d6552'] };
export const SNOW = { tuft: '#a9a88c', step: '#a4adbb', dry: ['#8d8566', '#a89f7c'], earth: ['#5d4230', '#8d7a6a'], cap: '#c3cbd6' };

/** Quill's mill, standing at x, z. `crack()` opens it from top to bottom, and `turn` moves the sails. */
export function makeMill(kit, x, z, { size = 1, turn = 0 } = {}) {
  const root = new Group(), sails = kit.piece('mill', 'sails'), split = new Group(), pile = new Pile();
  root.add(kit.piece('mill', 'mill'), sails, split);
  // The crack: the last of the light, showing through.
  let px = 0.1, py = 2.95;
  for (const [cx, cy] of [[-0.1, 2.6], [0.14, 2.25], [-0.04, 1.9], [0.2, 1.5], [0.06, 1.15], [0.24, 0.75], [0.12, 0.35]]) {
    const long = Math.hypot(cx - px, cy - py), lean = Math.atan2(cy - py, cx - px);
    // It is proud of the wall, and further out at the foot, where the stone spreads.
    pile.add('glow', new BoxGeometry(long + 0.04, 0.07, 0.05), '#ffb04a', { at: [(px + cx) / 2, (py + cy) / 2, 0.86 + Math.max(0, 1.3 - py) * 0.14], turn: [0, 0, lean] });
    [px, py] = [cx, cy];
  }
  pile.build(kit, split);
  split.visible = false;
  root.scale.setScalar(size);
  root.position.set(x, 0.1, z);
  root.rotation.y = turn;
  const rest = sails.rotation.z;
  return {
    root,
    crack(open) { split.visible = open; },
    /** Turns the sails to an angle, in radians from where they rest. */
    turn(angle) { sails.rotation.z = rest - angle; },
    /** Leans it over as it is broken, from 0 to 1. */
    lean(k) { root.rotation.z = k * 0.16; root.position.y = 0.1 - k * 0.25; },
  };
}

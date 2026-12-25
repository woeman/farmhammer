// What lies behind the squad in a scene that looks back at them: the farm at night, with a light left on in the long barn.
// The battlefields are only finished on the far side, because a battle never turns round.
import { BoxGeometry, ConeGeometry, ExtrudeGeometry, Group, Shape } from '../../vendor/three.js';
import { seeded } from '../battle/random.js';
import { Pile } from './yard.js';

export function buildHomeward(kit) {
  const near = new Pile(), far = new Pile(), root = new Group(), random = seeded(31), between = (a, b) => a + random() * (b - a);
  const hill = (z, base, rise, color) => {
    const shape = new Shape();
    shape.moveTo(-80, -6);
    for (let x = -80; x <= 80; x += 4) shape.lineTo(x, base + Math.sin(x * 0.06 + z) * rise + between(0, rise * 0.4));
    shape.lineTo(80, -6);
    far.add('far', new ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false }), color, { at: [0, 0, z] });
  };
  hill(52, 7, 2.2, '#23263a');
  hill(42, 3.6, 1.5, '#191b28');
  for (let i = 0; i < 26; i++) {
    const x = between(-40, 40), h = between(3, 6.5);
    far.add('far', new ConeGeometry(between(0.9, 1.7), h, 5), '#12131b', { at: [x, 2.4 + h / 2, 38 + between(-2, 2)] });
  }
  near.put('barn', -5.5, 0, 22, Math.PI - 0.25, 1);
  near.put('tree', 6.5, 0, 17, 0.6, 1.25).put('tree', 14, 0, 24, 2.4, 1.5).put('tree', -16, 0, 19, 4, 1.3);
  for (const [x, y] of [[-6.9, 2], [-4.2, 2], [-5.6, 5.1]]) near.add('glow', new BoxGeometry(0.5, 0.8, 0.12), '#ffb04a', { at: [x, y, 17.4] });
  for (let x = -10.2; x <= 10.3; x += 2.05) near.put('fence', x, 0, 11.4 + Math.sin(x) * 0.12, Math.sin(x * 3) * 0.05);
  near.build(kit, root);
  far.build(kit, root);
  return root;
}

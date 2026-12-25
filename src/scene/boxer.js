// Puts Boxer in a waiting stance with a hand on his hammer, and keeps him breathing.
import { BoxGeometry, Color, CylinderGeometry, Float32BufferAttribute, Quaternion, Vector3, Group } from '../../vendor/three.js';

const v = (x, y, z) => new Vector3(x, y, z).normalize();

export function poseBoxer(holder, kit) {
  const model = holder.userData.model;
  const bone = (name) => model.getObjectByName(name);
  const rest = {};
  for (const side of [['graftArm', 'graftForearm', 'graftFingers'], ['arm', 'forearm', 'fingers']]) {
    rest[side[0]] = bone(side[1]).position.clone().normalize();
    rest[side[1]] = bone(side[2]).position.clone().normalize();
    rest[side[2]] = rest[side[1]];
  }
  const PALM = new Vector3(0, 0, 1);

  /** Points a bone the given way, rolled about its own length, whatever its parent is doing. */
  const aim = (name, direction, roll, parentTurn) => {
    const turn = new Quaternion().setFromUnitVectors(rest[name], direction)
      .multiply(new Quaternion().setFromAxisAngle(rest[name], roll));
    bone(name).quaternion.copy(parentTurn.clone().invert().multiply(turn));
    return turn;
  };
  const curl = (name, amount) => bone(name).quaternion.setFromAxisAngle(new Vector3().crossVectors(rest[name], PALM).normalize(), amount);

  const none = new Quaternion();
  const upper = aim('graftArm', v(0.66, -0.74, 0.14), 0, none);
  aim('graftForearm', v(0.5, 0.16, 0.85), -1.35, upper);
  curl('graftFingers', 1.25);
  const other = aim('arm', v(-0.34, -0.93, -0.02), 0.5, none);
  aim('forearm', v(-0.16, -0.93, 0.3), 0.75, other);
  curl('fingers', 0.55);

  // Find where the graft hand ended up, and stand the hammer in it.
  holder.updateMatrixWorld(true);
  const grip = bone('graftFingers').getWorldPosition(new Vector3());
  holder.worldToLocal(grip);
  const hammer = makeHammer(kit);
  hammer.position.set(grip.x - 0.06, 0, grip.z + 0.1);
  hammer.rotation.set(0.02, 0.35, -0.05);
  holder.add(hammer);

  const chest = bone('chest'), head = bone('head');
  const graftRest = bone('graftArm').quaternion.clone(), armRest = bone('arm').quaternion.clone();
  const sway = new Quaternion(), X = new Vector3(1, 0, 0);

  /* Both hands on the hammer, for a swing. The arms are worked out from where the hammer is. */
  const inside = (point) => holder.worldToLocal(point);
  const spotOf = (name) => inside(bone(name).getWorldPosition(new Vector3()));
  const ARMS = [['graftArm', 'graftForearm', 'graftFingers', 1.45, v(1, -0.5, -0.5)], ['arm', 'forearm', 'fingers', 0.85, v(-1, -0.5, -0.3)]].map(([top, low, hand, grip, out]) => ({
    top, low, grip, out, long: spotOf(top).distanceTo(spotOf(low)), short: spotOf(low).distanceTo(spotOf(hand)), lowRest: bone(low).quaternion.clone(),
  }));
  const reach = new Vector3(), side = new Vector3(), elbow = new Vector3(), free = [new Quaternion(), new Quaternion()];
  let grasp = 0, bend = 0;
  function holdOn() {
    holder.updateMatrixWorld(true);
    for (const { top, low, grip, out, long, short, lowRest } of ARMS) {
      const shoulder = spotOf(top);
      reach.set(0, grip, 0).applyMatrix4(hammer.matrix).sub(shoulder);
      const far = Math.min(reach.length(), (long + short) * 0.995), along = reach.normalize();
      const cos = Math.min(1, Math.max(-1, (long * long + far * far - short * short) / (2 * long * far)));
      side.copy(out).addScaledVector(along, -out.dot(along)).normalize();
      elbow.copy(along).multiplyScalar(cos).addScaledVector(side, Math.sqrt(1 - cos * cos)).normalize();
      free[0].copy(bone(top).quaternion);
      const turned = aim(top, elbow.clone(), 0, chest.quaternion);
      aim(low, along.clone().multiplyScalar(far).addScaledVector(elbow, -long).normalize(), 0, turned);
      free[1].copy(bone(top).quaternion);
      bone(top).quaternion.copy(free[0]).slerp(free[1], grasp);
      free[1].copy(bone(low).quaternion);
      bone(low).quaternion.copy(lowRest).slerp(free[1], grasp);
    }
  }
  /** `k` is how firmly both hands have the hammer, from 0 to 1, and `stoop` bends his chest forward. */
  const swing = (k, stoop = 0) => {
    if (grasp && !k) for (const { low, lowRest } of ARMS) bone(low).quaternion.copy(lowRest);
    grasp = k; bend = stoop;
  };

  const update = (time) => {
    const breath = Math.sin(time * 1.5);
    chest.rotation.x = breath * 0.014 + bend;
    chest.scale.setScalar(1 + breath * 0.006);
    head.rotation.set(0.05 + Math.sin(time * 0.75) * 0.035, Math.sin(time * 0.43) * 0.16, 0);
    // The graft arm cancels the breathing, so the hand stays on the hammer.
    bone('graftArm').quaternion.copy(sway.setFromAxisAngle(X, -breath * 0.014)).multiply(graftRest);
    bone('arm').quaternion.copy(sway.setFromAxisAngle(X, Math.sin(time * 1.5 - 0.6) * 0.03)).multiply(armRest);
    if (grasp) holdOn();
  };
  return { update, hammer, swing, parts: { body: chest, head } };
}

function makeHammer(kit) {
  const hammer = new Group();
  const part = (surface, geometry, color, y, turn = 0) => {
    const g = geometry.toNonIndexed();
    if (turn) g.rotateZ(turn);
    g.translate(0, y, 0);
    hammer.add(kit.surface(surface, tint(g, color)));
  };
  part('wood', new CylinderGeometry(0.055, 0.07, 3.3, 8), '#8a6236', 1.65);
  part('iron', new CylinderGeometry(0.1, 0.1, 0.16, 8), '#4a4d54', 0.08);
  part('iron', new CylinderGeometry(0.25, 0.25, 0.6, 8), '#4a4d54', 3.1, Math.PI / 2);
  part('iron', new CylinderGeometry(0.3, 0.27, 0.2, 8), '#5b5f67', 3.1, Math.PI / 2);
  for (const side of [-1, 1]) {
    hammer.add(offset(kit.surface('iron', tint(new CylinderGeometry(0.3, 0.3, 0.17, 8).toNonIndexed().rotateZ(Math.PI / 2), '#5b5f67')), side * 0.37, 3.1));
    hammer.add(offset(kit.surface('glow', tint(new CylinderGeometry(0.262, 0.262, 0.045, 8).toNonIndexed().rotateZ(Math.PI / 2), '#ffb04a')), side * 0.185, 3.1));
  }
  part('brass', new BoxGeometry(0.16, 0.18, 0.16), '#b98a3e', 3.4);
  return hammer;
}

const offset = (mesh, x, y) => { mesh.position.set(x, y, 0); return mesh; };

function tint(geometry, hex) {
  const color = new Color(hex), colors = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
  return geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

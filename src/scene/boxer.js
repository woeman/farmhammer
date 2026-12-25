// Boxer: his body at each stage of the machine, a waiting stance with a hand on his hammer, and his breathing.
import { Group, Quaternion, Vector3 } from '../../vendor/three.js';
import { joined, keep, mirrored } from './body.js';
import { boxerHammer, boxerMaul, boxerParts } from './regalia.js';
import { Wardrobe } from './wardrobe.js';

const v = (x, y, z) => new Vector3(x, y, z).normalize();

const GRAFT = ['graftArm', 'graftForearm', 'graftFingers'], OWN = ['arm', 'forearm', 'fingers'];

/**
 * The model came with an iron arm. Its shoulder and all below it go: at stage 0 he has his own arm there, copied from the other side, and after that
 * whatever is forged for him. From stage 4 his legs go too, below the thigh.
 */
function flesh(skin, bone) {
  const held = (by, names) => names.reduce((sum, name) => sum + by[bone(name)], 0);
  const arm = (m, by, side, names) => held(by, names) > 0.45 || (m.x * side > 0.17 && m.y < 0.5 && m.y > -0.1);
  const none = keep(skin, (m, by) => !arm(m, by, 1, GRAFT));
  const other = mirrored(keep(skin, (m, by) => arm({ x: m.x - 0.012, y: m.y }, by, -1, OWN)), Object.fromEntries(OWN.map((name, i) => [bone(name), bone(GRAFT[i])])));
  const shapes = [joined([none, other]), joined([none]), joined([keep(none, (m) => m.y > -0.56)])];
  return (stage) => shapes[stage === 0 ? 0 : stage < 4 ? 1 : 2];
}

export function poseBoxer(holder, kit) {
  const model = holder.userData.model;
  const wardrobe = new Wardrobe(kit, 'boxer', model, { parts: boxerParts, flesh, dark: true, coarse: 0.065 }); // Before he moves: it is measured as he stands.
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
  const hammer = new Group(), maul = boxerMaul(kit), church = boxerHammer(kit);
  hammer.add(maul, church);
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
  const wear = (stage, options) => { wardrobe.wear(stage, options); maul.visible = stage < 2; church.visible = stage >= 2; };
  return { update, hammer, swing, wardrobe, wear, parts: { body: chest, head } };
}

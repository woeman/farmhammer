// What a hero is made of at each stage, from a farm animal at 0 to whatever the machine has made of them.
// In a battle all the iron is one shape on the hero's own bones, so it costs one draw. For a scene it can be had in pieces, to put on one at a time.
import { Mesh, mergeGeometries } from '../../vendor/three.js';
import { dressed, pared, readBody, tie } from './body.js';
import { relicOf } from './forge.js';
import { lightShadow, thin } from './levels.js';

const store = new WeakMap();
/** Shapes are made once for each kind of hero, and shared. */
function shelf(kit, kind) {
  if (!store.has(kit)) store.set(kit, {});
  return store.get(kit)[kind] ??= {};
}

export class Wardrobe {
  stage = 0;
  near = false;
  pack = true;
  #pieces = null;
  /** What can be moved by itself, such as a wing: a bone for each, by the name of its part, that rests at no turn at all. */
  joints = {};

  /**
   * `parts()` gives [{ stage, name, bone, pack, joint, forge }]. One with a `joint`, a point, turns about it by itself. `flesh(skin, bone)` gives what is left of the animal at each stage, as (stage) => shape.
   * `dark` is for a model with lights of its own, which are out until the first iron goes on.
   * `coarse` is how small a thing has to be to be left out from far off.
   */
  constructor(kit, kind, model, { parts, flesh, dark = false, coarse = 0.045 }) {
    const body = readBody(model), own = shelf(kit, kind);
    this.body = body;
    this.lit = { value: 1 };
    this.dark = dark;
    this.coarse = coarse;
    this.material = relicOf(kit, this.lit);
    own.parts ??= parts().map(({ forge, ...rest }) => ({ ...rest, bone: rest.joint ? rest.name : rest.bone, on: rest.bone, shape: forge.shape() }));
    for (const { name, on, joint } of own.parts) if (joint) this.joints[name] = body.joint(name, on, joint);
    this.number = Object.fromEntries(body.list.map((bone, i) => [bone.name, i]));
    this.own = own;
    // What is left of the animal, as it is up close and from across the field.
    own.flesh ??= flesh?.(body.geometryOf(body.skins[0]), (name) => this.number[name]);
    own.fleshFar ??= flesh?.(body.geometryOf(body.skins[0], true), (name) => this.number[name]);
    own.iron ??= {};
    const skeleton = body.skeleton();
    if (own.flesh) {
      const skin = body.skins[0];
      this.flesh = dressed(own.flesh(0), skin.material, skeleton);
      this.shine = skin.material.emissiveIntensity;
      skin.parent.add(this.flesh);
      skin.removeFromParent();
    }
    this.iron = dressed(own.parts[0].shape, this.material, skeleton);
    model.add(this.iron);
  }

  /** Everything up to a stage, joined. Without the `pack`, it is what somebody can lie down in. */
  #shape(stage, pack, near) {
    return this.own.iron[`${stage} ${pack} ${near}`] ??= (() => {
      if (!near) this.own.far ??= this.own.parts.map((part) => ({ ...part, shape: pared(part.shape, this.coarse) }));
      const on = (near ? this.own.parts : this.own.far).filter((part) => part.stage <= stage && (pack || !part.pack));
      return on.length ? lightShadow(mergeGeometries(on.map((part) => tie(part.shape.clone(), this.number[part.bone]))), this.coarse * 3) : null;
    })();
  }

  wear(stage, { pack = true } = {}) {
    this.stage = stage;
    for (const { mesh } of this.#pieces ?? []) mesh.removeFromParent();
    this.#pieces = null;
    this.pack = pack;
    this.#show();
    this.kindle(1);
  }

  #show() {
    const shape = this.#shape(this.stage, this.pack, this.near);
    this.iron.visible = Boolean(shape);
    if (shape) { this.iron.geometry = shape; thin(this.iron); }
    this.#skin();
  }

  #skin() {
    if (this.flesh) { this.flesh.geometry = lightShadow((this.near ? this.own.flesh : this.own.fleshFar)(this.stage), this.coarse * 2); thin(this.flesh); }
  }

  /** Every rivet for a camera that has come close, and a simpler shape from across the field. */
  look(near) {
    if (near === this.near) return;
    this.near = near;
    if (this.#pieces) this.#skin(); else this.#show();
  }

  /** The light in the iron, from 0, dead, to 1. */
  kindle(k) {
    this.lit.value = k;
    if (this.flesh && this.dark) this.flesh.material.emissiveIntensity = this.stage === 0 ? 0 : this.shine * k;
  }

  /** Every part there is, each a mesh on its bone that turns about the joint: [{ stage, name, mesh, bone }]. Those not reached yet are hidden. */
  get pieces() {
    if (!this.#pieces) {
      this.iron.visible = false;
      this.#pieces = this.own.parts.map(({ stage, name, bone, shape }) => {
        const joint = this.body.bones[bone], at = this.body.at[bone], mesh = new Mesh(shape.clone().translate(-at.x, -at.y, -at.z), this.material);
        mesh.castShadow = mesh.receiveShadow = true;
        mesh.frustumCulled = false;
        mesh.visible = stage <= this.stage;
        joint.add(mesh);
        return { stage, name, mesh, bone: joint };
      });
    }
    return this.#pieces;
  }
}

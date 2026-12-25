// Acting, for scenes: where people look, how they hold themselves, and what they do while somebody talks.
// It works on top of whatever Actor does, so any figure can play any part. What a scene asks for is in ui/play.js.
import { CanvasTexture, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, Vector3 } from '../../vendor/three.js';
import { buildHomeward } from './homeward.js';

const TURN = Math.PI * 2, ZERO = { hx: 0, hy: 0, hz: 0, bx: 0, by: 0, bz: 0, arm: 0, x: 0, y: 0, z: 0, lx: 0, lz: 0, tall: 0 };
const arc = (t) => Math.sin(Math.PI * t), ease = (t) => t * t * (3 - 2 * t), limit = (v, most) => Math.min(most, Math.max(-most, v));
/** Up quickly, held, and down again. */
const held = (t, up = 0.15, down = 0.75) => (t < up ? ease(t / up) : t > down ? 1 - ease((t - down) / (1 - down)) : 1);

/**
 * How somebody can hold themselves until told otherwise. h is the head, b the body, l the whole figure leaning; x tips forward, y turns, z tips
 * sideways. `tall` stretches or squashes, and x, y, z on their own move the figure.
 */
export const POSES = {
  easy: {},
  duck: { tall: -0.17, bx: 0.06, hx: -0.05 },
  tower: { tall: 0.05, hx: -0.16, bx: -0.08 },
  slump: { bx: 0.16, hx: 0.3, tall: -0.03 },
  proud: { bx: -0.1, hx: -0.14, tall: 0.03 },
  sneak: { tall: -0.1, lx: 0.12, hx: -0.08 },
  bent: { bx: 0.3, hx: 0.12 }, // Over some work.
  mourn: { bx: 0.1, hx: 0.42 },
  rest: { tall: -0.24, bx: 0.3, hx: 0.24 }, // As good as lying down.
  trudge: { bx: 0.1, hx: 0.12 }, // Walking and getting nowhere. The legs go too.
};
/** What somebody can do once: [milliseconds, how it looks from 0 to 1]. */
export const DEEDS = {
  nod: [620, (t) => ({ hx: Math.sin(t * TURN * 1.5) ** 2 * 0.3 * (1 - t * 0.4) })],
  no: [780, (t) => ({ hy: Math.sin(t * TURN * 2) * 0.45 * (1 - t) })],
  hop: [380, (t) => ({ y: arc(t) * 0.3, tall: arc(t) * 0.06 })],
  fright: [620, (t) => ({ y: arc(Math.min(1, t * 1.8)) * 0.75, tall: arc(Math.min(1, t * 1.6)) * 0.2, hx: -arc(t) * 0.3, arm: -arc(t) * 0.5 })],
  recoil: [760, (t) => ({ lx: -held(t, 0.12, 0.5) * 0.24, z: -held(t, 0.12, 0.5) * 0.18, hx: -held(t, 0.12, 0.5) * 0.16 })],
  loom: [1500, (t) => ({ lx: held(t) * 0.24, z: held(t) * 0.24, hx: held(t) * 0.1 })],
  shrug: [900, (t) => ({ tall: held(t, 0.2, 0.55) * 0.07, hz: held(t, 0.2, 0.55) * 0.3, arm: -held(t, 0.2, 0.55) * 0.3 })],
  tilt: [1500, (t) => ({ hz: held(t, 0.2, 0.7) * 0.42 })],
  peek: [1500, (t) => ({ lz: held(t, 0.25, 0.7) * 0.2, x: -held(t, 0.25, 0.7) * 0.3, hy: held(t, 0.25, 0.7) * 0.3 })],
  shifty: [1300, (t) => ({ hy: (t < 0.5 ? held(t * 2) : -held(t * 2 - 1)) * 0.75 })],
  sag: [1300, (t) => ({ tall: -held(t, 0.35, 0.55) * 0.12, bx: held(t, 0.35, 0.55) * 0.2, hx: held(t, 0.35, 0.55) * 0.25 })],
  shiver: [700, (t) => ({ x: Math.sin(t * 70) * 0.035 * (1 - t), hz: Math.sin(t * 60) * 0.06 * (1 - t) })],
  stamp: [620, (t) => ({ y: arc(Math.min(1, t * 2)) * 0.22, tall: t > 0.5 ? -arc((t - 0.5) * 2) * 0.14 : 0, lz: arc(Math.min(1, t * 2)) * 0.09 })],
  point: [1300, (t) => ({ arm: -held(t, 0.15, 0.7) * 1.25, bx: held(t, 0.15, 0.7) * 0.06 })],
  chew: [2100, (t) => ({ hx: Math.abs(Math.sin(t * TURN * 5)) * 0.13, hz: Math.sin(t * TURN * 5) * 0.07, tall: Math.abs(Math.sin(t * TURN * 5)) * 0.015 })],
  gulp: [700, (t) => ({ hx: t < 0.45 ? -ease(t / 0.45) * 0.35 : -0.35 * (1 - ease((t - 0.45) / 0.55)), tall: arc(t) * 0.05 })],
  honk: [1250, (t) => ({ tall: t < 0.14 ? -ease(t / 0.14) * 0.16 : held((t - 0.14) / 0.86, 0.08, 0.7) * 0.3, hx: -held(t, 0.2, 0.75) * 0.22, x: t > 0.2 && t < 0.8 ? Math.sin(t * 160) * 0.03 : 0, arm: -held(t, 0.2, 0.75) * 0.7 })],
  laugh: [1100, (t) => ({ hx: -held(t) * 0.26, tall: Math.abs(Math.sin(t * TURN * 3)) * 0.05 * held(t), bx: -held(t) * 0.08 })],
  bump: [700, (t) => ({ hx: arc(Math.min(1, t * 2.2)) * 0.45, tall: -arc(Math.min(1, t * 2.2)) * 0.13 })], // A head and a beam.
  whet: [1500, (t) => ({ arm: Math.sin(t * TURN * 3) * 0.28, bx: Math.sin(t * TURN * 3) * 0.05 })], // An edge against a stone.
};

export function createActing({ actors, scene, kit, effects, tween }) {
  const cast = new Map(); // Everyone who is acting, by id.
  let paper = null, homeward = null, clock = 0;

  const part = (id) => {
    if (!cast.has(id)) cast.set(id, { deeds: new Set(), pose: 'easy', from: { ...ZERO }, set: 1, eye: 0, dip: 0, beat: 0, looks: null, still: false, off: { ...ZERO } });
    return cast.get(id);
  };
  /** The top of somebody's head, near enough. */
  const face = (id) => { const { root, height } = actors.get(id); return new Vector3(root.position.x, root.position.y + height * 0.84, root.position.z); };

  function update(dt) {
    clock += dt;
    for (const [id, p] of cast) {
      const actor = actors.get(id), { body, head } = actor.parts ?? actor.bones;
      const off = p.off, goal = POSES[p.pose];
      if (p.pose === 'trudge') actor.step(clock * 0.0034, 0.8);
      p.set = Math.min(1, p.set + dt / 420);
      for (const key in ZERO) off[key] = p.from[key] + ((goal[key] ?? 0) - p.from[key]) * ease(p.set);
      p.held = { ...off };
      for (const deed of p.deeds) for (const [key, v] of Object.entries(deed.now)) off[key] += v;
      // The head goes to whoever is worth looking at, and only as far as a neck will.
      let yaw = 0, dip = 0;
      if (p.looks) {
        const at = Array.isArray(p.looks) ? new Vector3(...p.looks) : face(p.looks), own = face(id);
        const across = Math.hypot(at.x - own.x, at.z - own.z);
        yaw = limit(((Math.atan2(at.x - own.x, at.z - own.z) - actor.turn + Math.PI * 5) % TURN) - Math.PI, 1);
        dip = limit(Math.atan2(own.y - at.y, across) * 0.7, 0.4);
      }
      if (!p.still) {
        const k = 1 - Math.exp(-dt / 110);
        p.eye += (yaw - p.eye) * k;
        p.dip += (dip - p.dip) * k;
      }
      p.beat *= Math.exp(-dt / 85); // Each word gives the head a small push.
      head.rotation.x += off.hx + p.dip - p.beat * 0.13;
      head.rotation.y += off.hy + p.eye;
      head.rotation.z += off.hz;
      body.rotation.x += off.bx;
      body.rotation.y = off.by + p.eye * 0.18;
      body.rotation.z += off.bz;
      if (actor.bones) actor.bones.arm.rotation.x = off.arm;
      const s = Math.sin(actor.turn), c = Math.cos(actor.turn), high = 1 + off.tall + p.beat * 0.02;
      actor.lean.position.set(off.x * c + off.z * s, off.y, -off.x * s + off.z * c);
      if (!p.walks) actor.lean.rotation.x = 0;
      actor.lean.rotation.order = 'YXZ'; // So that forward is always the way they face.
      if (!p.walks) actor.lean.rotation.x = off.lx;
      actor.lean.rotation.z = off.lz;
      actor.lean.scale.set(1 - (high - 1) * 0.45, high, 1 - (high - 1) * 0.45);
    }
  }

  /** Quill's plan: a chalk drawing nobody else can read. */
  function drawPlan() {
    const canvas = Object.assign(document.createElement('canvas'), { width: 512, height: 384 }), pen = canvas.getContext('2d');
    pen.fillStyle = '#ead9b0'; pen.fillRect(0, 0, 512, 384);
    pen.strokeStyle = '#c9b27f'; pen.lineWidth = 3;
    for (const x of [128, 256, 384]) { pen.beginPath(); pen.moveTo(x, 0); pen.lineTo(x, 384); pen.stroke(); }
    Object.assign(pen, { strokeStyle: '#3b2a1c', lineWidth: 7, lineJoin: 'round', lineCap: 'round' });
    const line = (...points) => { pen.beginPath(); points.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y))); pen.stroke(); };
    line([350, 130], [350, 50], [405, 18], [460, 50], [460, 130], [350, 130]); line([392, 130], [392, 88], [420, 88], [420, 130]); // The shed.
    pen.beginPath(); pen.arc(235, 170, 34, 0, 7); pen.stroke(); pen.beginPath(); pen.arc(235, 170, 20, 0, 7); pen.stroke(); // The well.
    for (const [x, y] of [[150, 50], [215, 70], [285, 45], [300, 105], [130, 110]]) { line([x - 11, y - 11], [x + 11, y + 11]); line([x + 11, y - 11], [x - 11, y + 11]); }
    pen.strokeStyle = '#a3301d';
    line([60, 330], [150, 300], [180, 220], [290, 235], [335, 160]); line([303, 168], [336, 158], [340, 194]);
    line([70, 268], [84, 236], [98, 270], [112, 232], [120, 274], [94, 292], [78, 262], [124, 254]); line([84, 236], [70, 218]); line([112, 232], [128, 214]); // Nettle.
    pen.strokeStyle = '#3b2a1c'; pen.lineWidth = 4;
    for (const [x, y, w] of [[380, 210, 90], [380, 232, 66], [380, 254, 80], [210, 330, 120], [210, 350, 84]]) line([x, y], [x + w, y - 3]);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    const holder = new Group(), sheet = new Mesh(new PlaneGeometry(1.25, 0.94, 8, 1), new MeshStandardMaterial({ map, side: DoubleSide, roughness: 0.95, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.16 }));
    const bend = sheet.geometry.attributes.position;
    for (let i = 0; i < bend.count; i++) bend.setZ(i, Math.cos(bend.getX(i) * 2.6) * 0.13);
    sheet.geometry.computeVertexNormals();
    sheet.castShadow = true;
    holder.add(sheet);
    return holder;
  }

  const bin = (sheet) => { if (!sheet) return; sheet.removeFromParent(); const [{ geometry, material }] = sheet.children; geometry.dispose(); material.map.dispose(); material.dispose(); };

  return {
    update,
    /** Whether somebody holds quite still, without even breathing. */
    still: (id) => cast.get(id)?.still ?? false,
    /** Everybody named takes a part. The rings under them go, and they stand where the scene says: { id: [x, z, facing] }. `farm` puts the farm behind them. */
    enter(places, farm = false) {
      cast.clear();
      if (farm) scene.add(homeward ??= buildHomeward(kit));
      for (const [id, [x, z, facing]] of Object.entries(places)) {
        const actor = actors.get(id);
        part(id);
        actor.root.position.set(x, 0.16, z);
        actor.turn = actor.wanted = facing;
        actor.ring.visible = false;
      }
    },
    /** Puts everyone's figure back as it was. */
    leave() {
      for (const id of cast.keys()) { const { lean, bones } = actors.get(id); lean.rotation.order = 'XYZ'; lean.scale.setScalar(1); if (bones) bones.arm.rotation.x = 0; }
      cast.clear();
      homeward?.removeFromParent();
      bin(paper);
      paper = null;
    },
    where: (id) => { const { root, height, turn } = actors.get(id); return { x: root.position.x, z: root.position.z, height, turn }; },
    pose(id, name) { const p = part(id); if (p.pose === name) return; p.from = { ...(p.held ?? ZERO) }; if (p.pose === 'trudge') actors.get(id).step(0); p.pose = name; p.set = 0; },
    /** Does something once. */
    async deed(id, name) {
      const [ms, now] = DEEDS[name], p = part(id), deed = { now: now(0) };
      p.deeds.add(deed);
      await tween(ms, (t) => { deed.now = now(t); });
      p.deeds.delete(deed);
    },
    /** Looks at somebody, or at a point [x, y, z]. Nobody at all looks straight ahead. */
    look(id, at) { part(id).looks = at === id ? null : at; },
    face(id, angle) { actors.get(id).wanted = angle; },
    freeze(id, on) { part(id).still = on; },
    word(id) { if (cast.has(id)) part(id).beat = 1; },
    async walk(id, points, pace) { const p = part(id); p.walks = true; await actors.get(id).walk(points.map(([x, z]) => [x, 0.16, z]), { pace, hop: 0.1 }); p.walks = false; },

    /** Something comes down out of the sky next to somebody. */
    async fall(id) {
      const { x, z, turn } = this.where(id), at = new Vector3(x - Math.cos(turn) * 1.5, 0.3, z + 0.5);
      await effects.bolt(at.clone().add(new Vector3(5, 17, -9)), at, '#ffd27a', 260);
      effects.flash(at.x, 1, at.z, 5, '#ffb04a', 140);
      effects.sparks(at.x, 0.6, at.z, 60, [6, 2.8, 0.8]);
      effects.chips(at.x, 0.4, at.z, 26, null, { size: 1.5, fast: 1.4 });
      effects.smoke(at.x, 0.5, at.z, 16, 1.8, { size: 1.9, up: 2 });
      effects.ring(at.x, 0.24, at.z, 6, 620, '#ffb04a');
    },
    /** The plan comes out, in front of whoever drew it. */
    async unroll(id) {
      const { x, z, height, turn } = this.where(id);
      paper = drawPlan();
      paper.position.set(x + Math.sin(turn) * 0.62, height * 0.52, z + Math.cos(turn) * 0.62);
      paper.rotation.set(-0.5, turn, 0, 'YXZ');
      scene.add(paper);
      await tween(320, (t) => { paper.scale.set(0.05 + 0.95 * ease(t), 1, 1); });
    },
    /** It goes to somebody's mouth, and then it goes. */
    async eat(id) {
      const eaten = paper, from = eaten.position.clone(), { turn } = this.where(id), to = face(id).add(new Vector3(Math.sin(turn) * 0.45, -0.22, Math.cos(turn) * 0.45));
      await tween(260, (t) => { eaten.position.lerpVectors(from, to, ease(t)); eaten.scale.setScalar(1 - 0.35 * ease(t)); });
      for (let bite = 1; bite <= 4; bite++) {
        effects.motes(to.x, to.y - 0.3, to.z, 5, [0.9, 0.8, 0.55]);
        await tween(190, (t) => { eaten.scale.setScalar(0.65 * (1 - (bite - 1 + t) / 4) + 0.001); eaten.rotation.z = Math.sin(t * TURN) * 0.2; });
      }
      bin(eaten);
      if (paper === eaten) paper = null;
    },
  };
}

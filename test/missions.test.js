import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { AUDIO } from '../src/ui/audio-list.js';
import { COLS, around, cellAt } from '../src/battle/hex.js';
import { MISSIONS } from '../src/battle/missions.js';
import { STAGES } from '../src/battle/forms.js';
import { ROSTER } from '../src/battle/roster.js';
import { act, active, canDream, createBattle, find, hooks, jobFor, showsLight } from '../src/battle/rules.js';
import { CHANGES } from '../src/missions/changes.js';
import { CAMPAIGNS } from '../src/campaign/missions.js';
import { playBattle } from '../tools/autoplay.js';

const built = Object.entries(MISSIONS).filter(([id]) => CAMPAIGNS.some((c) => c.missions.some((m) => m.id === id && m.built)));
const heroNames = new Set(Object.values(ROSTER).filter((r) => r.side === 'fold').map((r) => r.name));
/** A battle with these units, [kind, column, row], and nobody else. */
const stage = (id, ...units) => createBattle(id, units);
const end = (state) => act(state, { type: 'end' }).state;
/** The rest of the round, with every human standing still. */
function pass(state) {
  let next = state.turn === 'fold' ? end(state) : state;
  while (next.turn === 'humans' && !next.over) {
    const man = active(next, 'humans').find((u) => !u.acted);
    next = act(next, man ? { type: 'wait', unit: man.id } : { type: 'end' }).state;
  }
  return next;
}

test('every built mission has a battle, on a whole board, with everyone on their own free hex', () => {
  for (const { id } of CAMPAIGNS.flatMap((c) => c.missions).filter((m) => m.built)) {
    const mission = MISSIONS[id];
    assert.ok(mission, `${id} has a battle`);
    assert.equal(mission.terrain.length % COLS, 0, id);
    const free = (units) => {
      const cells = units.map(([, col, row]) => cellAt(col, row));
      assert.equal(new Set(cells).size, cells.length, `${id}: two people on one hex`);
      for (const cell of cells) assert.ok(['open', 'rough', 'step'].includes(mission.terrain[cell]), `${id}: hex ${cell} is ${mission.terrain[cell]}`);
    };
    free(mission.start);
    for (const { units } of mission.waves ?? []) free(units);
  }
});

test('the story only names people who exist, and every ending has words', () => {
  for (const [id, { words }] of built) {
    if (!words) continue;
    for (const kind of [...(words.cast ?? []), ...(words.castAfter ?? [])]) assert.ok(ROSTER[kind], `${id}: ${kind}`);
    // A scene may depend on how the battle went and on what the farm chose.
    const told = (scene) => (typeof scene === 'function' ? ['share', 'store'].flatMap((plan) => [{}, { alarm: 2, sluice: true }].flatMap((goal) => scene({ goal, farm: { plan }, burned: 2 }))) : scene ?? []);
    const good = (line) => (typeof line === 'string' ? line.length : Array.isArray(line) ? line.length === 2 && line.every((part) => part.length) : line.choose.length && line.options.length === 2);
    const elsewhere = [words.prologue, words.epilogue].flat().filter((part) => part?.scene);
    for (const { cast } of elsewhere) for (const kind of cast) assert.ok(ROSTER[kind], `${id}: ${kind}`);
    for (const scene of [words.before?.beats ? [] : words.before, words.after, ...elsewhere.map((part) => part.scene)]) for (const line of told(scene)) assert.ok(good(line), `${id}: ${JSON.stringify(line)}`);
    assert.equal(words.won.length, 2, id);
    for (const line of words.lines) if (line.teaches) assert.ok(heroNames.has(line.say[0]), `${id}: only a hero's line can pass to another hero`);
  }
});

test('everything an acted scene asks for exists, and its lines fit in a balloon', () => {
  const names = (source, list) => new Set([...source.match(new RegExp(`${list} = \\{([\\s\\S]*?)\\n\\};`))[1].matchAll(/^  (\w+): [[{]/gm)].map((m) => m[1]));
  const source = readFileSync(new URL('../src/scene/acting.js', import.meta.url), 'utf8'), poses = names(source, 'POSES'), deeds = names(source, 'DEEDS');
  let acted = 0;
  for (const [id, scene] of built.flatMap(([id, { words, before }]) => [[id, words?.before ?? before], [`${id}, prologue`, words?.prologue], [`${id}, change`, CHANGES[id]]])) {
    if (!scene?.beats) continue;
    acted++;
    const count = {}, here = new Set(scene.cast.map(([kind]) => { count[kind] = (count[kind] ?? 0) + 1; return ROSTER[kind].side === 'fold' ? kind : `${kind}${count[kind]}`; }));
    assert.deepEqual(new Set(Object.keys(scene.stand)), here, id);
    Object.keys(scene.voices ?? {}).forEach((voice) => here.add(voice));
    for (const b of scene.beats) {
      const at = `${id}: ${JSON.stringify(b)}`;
      if (b.film) {
        assert.ok(existsSync(new URL(`../src/scene/films/${b.film}.js`, import.meta.url)), at);
        for (const who of [b.id, ...Object.keys(b.aside ?? {})]) if (who) assert.ok(here.has(who), `${at} ${who}`);
        if (b.form) assert.ok(STAGES[b.id]?.[b.form - 1], at);
        continue;
      }
      if (b.say) assert.ok(b.who && b.say.length <= 100, at); else assert.ok(b.wait > 0, at);
      if (b.how) assert.ok(['shout', 'whisper', 'soft'].includes(b.how), at);
      for (const who of [b.who, b.to, ...(b.shot?.on ?? []), b.prop?.[1], ...['pose', 'does', 'then', 'looks', 'turns', 'signs', 'walk'].flatMap((part) => Object.keys(b[part] ?? {}))]) if (typeof who === 'string') assert.ok(here.has(who), `${at} ${who}`);
      for (const name of Object.values(b.pose ?? {})) assert.ok(poses.has(name), `${at} ${name}`);
      for (const name of [...Object.values(b.does ?? {}), ...Object.values(b.then ?? {})]) assert.ok(deeds.has(name), `${at} ${name}`);
      if (b.sound) assert.ok(AUDIO.effects[b.sound], at);
    }
    assert.ok(!scene.beats.at(-1).cut, `${id}: nobody is left to talk over the last line`);
  }
  assert.ok(acted > 0);
});

test('the Long Barn cannot be lost, and moves on a step at a time', () => {
  let state = createBattle('long-barn');
  state = act(state, { type: 'move', unit: 'boxer', to: cellAt(3, 6) }).state;
  assert.equal(state.goal.step, 1);
  assert.equal(active(state, 'humans').length, 1);
  assert.equal(find(state, 'boxer').moved, false, 'each step starts fresh');
  for (let seed = 1; seed <= 6; seed++) assert.equal(playBattle(seed, { mission: 'long-barn', care: 0, slip: 22 }).result, 'won');
});

test('the Long Barn teaches Nerve, then Panic, then Light', () => {
  const { rules } = MISSIONS['long-barn'], at = (step, row) => { const state = createBattle('long-barn'); state.goal.step = step; find(state, 'boxer').cell = cellAt(3, row); return state; };
  const hit = (state) => { const target = active(state, 'humans').reduce((a, b) => (b.hp > a.hp ? b : a)); find(state, 'boxer').cell = around(target.cell).find((c) => state.terrain[c] === 'open' && !state.units.some((u) => !u.out && u.cell === c)); return act(state, { type: 'attack', unit: 'boxer', target: target.id }); };
  for (const row of [1, 7]) {
    // The last straw figure falls, and a man with 5 Nerve gets up at the far end.
    let state = at(3, row);
    state = act(state, { type: 'wait', unit: 'boxer' }).state;
    assert.equal(rules.lesson(state).title, 'Nerve');
    assert.deepEqual([state.light, showsLight(state)], [0, false], 'no Light is shown yet');
    state = hit(state).state;
    assert.equal(rules.lesson(state).title, 'Panic');
    assert.equal(active(state, 'humans').length, 3);
    const { state: after, events } = hit(state);
    assert.equal(events.filter((e) => e.type === 'run').length, 3, 'one hit sends all three home');
    assert.equal(rules.lesson(after).title, 'Light');
    assert.deepEqual([after.light, showsLight(after), after.lantern.carrier, canDream(after)], [2, true, 'tallow', false]);
    assert.deepEqual(rules.point(after, { chosen: 'tallow', aiming: false, plan: null }), { signature: true });
    const healed = act(after, { type: 'signature', unit: 'tallow', cell: find(after, 'boxer').cell }).state;
    assert.equal(healed.goal.step, after.goal.step + 1);
    assert.equal(rules.lesson(healed), null);
    assert.equal(active(healed, 'humans').length, 3);
  }
});

test('only the lessons can be skipped', () => {
  assert.equal(act(createBattle('long-barn'), { type: 'skip' }).state.over, 'won');
  assert.throws(() => act(createBattle('falling-iron'), { type: 'skip' }));
});

test('Falling Iron: ending a move on a graft takes it, and three win', () => {
  let state = stage('falling-iron', ['boxer', 1, 6], ['hand', 6, 0]);
  state = act(state, { type: 'move', unit: 'boxer', to: cellAt(1, 5) }).state;
  assert.equal(state.goal.found, 1);
  assert.equal(state.over, null);
  state.goal.found = 2;
  Object.assign(state.goal.grafts[1], { is: 'down', cell: cellAt(1, 4) });
  state.units[0].moved = false;
  assert.equal(act(state, { type: 'move', unit: 'boxer', to: cellAt(1, 4) }).state.over, 'won');
});

test('Falling Iron: a man drops his graft when he runs, and gets away with it from the top edge', () => {
  const held = (row) => { const state = stage('falling-iron', ['boxer', 1, row + 1], ['hand', 1, row]); Object.assign(state.goal.grafts[0], { is: 'held', by: active(state, 'humans')[0].id }); return state; };
  const caught = held(4), man = active(caught, 'humans')[0];
  man.hp = 1;
  const after = act(caught, { type: 'attack', unit: 'boxer', target: man.id }).state;
  assert.deepEqual([after.goal.grafts[0].is, after.goal.grafts[0].cell], ['down', cellAt(1, 4)]);
  const gone = end(held(0));
  assert.deepEqual([gone.over, gone.why], ['lost', 'graft']);
});

test('Market Wagon: it rolls a hex a round, stops for a hero in the road, and falls apart at the last pin', () => {
  const free = stage('market-wagon', ['boxer', 3, 8], ['hand', 0, 5]);
  assert.equal(end(free).goal.at, 1);
  const blocked = stage('market-wagon', ['boxer', 3, 2], ['hand', 0, 5]);
  assert.equal(end(blocked).goal.at, 0);
  assert.equal(jobFor(blocked, find(blocked, 'boxer')).off, undefined);
  blocked.goal.pins = 1;
  assert.equal(act(blocked, { type: 'use', unit: 'boxer' }).state.over, 'won');
  const crowded = stage('market-wagon', ['boxer', 3, 2], ['hand', 3, 3]);
  assert.equal(jobFor(crowded, find(crowded, 'boxer')).off, true, 'not with a man beside him');
  assert.throws(() => act(crowded, { type: 'use', unit: 'boxer' }));
});

test('Market Wagon: it is lost at the bottom of the lane', () => {
  let state = stage('market-wagon', ['boxer', 0, 1], ['hand', 6, 7]);
  for (let round = 0; round < 12 && !state.over; round++) state = pass(state);
  assert.deepEqual([state.over, state.why], ['lost', 'wagon']);
});

test('Gatehouse: a man needs a whole turn at the winch, and dawn wins', () => {
  const state = stage('gatehouse', ['boxer', 0, 8], ['hand', 3, 7]);
  let next = end(state);
  next = act(next, { type: 'move', unit: active(next, 'humans')[0].id, to: cellAt(3, 8) }).state;
  assert.equal(next.over, null);
  assert.equal(next.goal.winchTouched, true);
  assert.equal(hooks(next).urgent(next), true);
  next = pass(next); // The squad gets a round to move him.
  assert.deepEqual([next.over, next.turn], [null, 'fold']);
  next = pass(next);
  assert.deepEqual([next.over, next.why], ['lost', 'winch']);

  let quiet = stage('gatehouse', ['boxer', 0, 8], ['hand', 6, 0]);
  quiet.round = 7;
  quiet = pass(quiet);
  assert.equal(quiet.over, 'won');
});

test('Clarion joins the gatehouse in round 2, and Pockets the wagon', () => {
  assert.ok(find(pass(stage('gatehouse', ['boxer', 0, 8], ['hand', 6, 0])), 'clarion'));
  assert.ok(find(pass(stage('market-wagon', ['boxer', 0, 1], ['hand', 6, 7])), 'pockets'));
});

test('Threshing Floor: heroes dig 1, Marrow on her wheel digs 2, and it is won at 12', () => {
  const state = stage('threshing-floor', ['boxer', 2, 4], ['marrow', 0, 4], ['tallow', 6, 7], ['hand', 6, 0]);
  assert.equal(jobFor(state, find(state, 'tallow')), null);
  let next = act(state, { type: 'use', unit: 'boxer' }).state;
  assert.equal(next.goal.dug, 1);
  next = act(next, { type: 'use', unit: 'marrow' }).state;
  assert.equal(next.goal.dug, 3);
  assert.equal(next.goal.slipped, false);
  state.goal.dug = 10;
  assert.equal(act(state, { type: 'use', unit: 'marrow' }).state.over, 'won');
});

test('Threshing Floor: a man beside the pit shovels earth back, but not while he has somebody to hit', () => {
  const alone = stage('threshing-floor', ['boxer', 6, 8], ['hand', 2, 4]), busy = stage('threshing-floor', ['boxer', 1, 4], ['hand', 2, 4]);
  assert.equal(jobFor(alone, active(alone, 'humans')[0]), null, 'there is nothing to put back yet');
  alone.goal.dug = busy.goal.dug = 3;
  assert.equal(jobFor(busy, active(busy, 'humans')[0]), null);
  const after = act(end(alone), { type: 'use', unit: active(alone, 'humans')[0].id }).state;
  assert.deepEqual([after.goal.dug, after.goal.slipped], [2, true]);
});

test('Threshing Floor: Marrow comes down in round 2, unless she is there already', () => {
  const next = pass(stage('threshing-floor', ['boxer', 2, 4], ['hand', 6, 0]));
  assert.equal(next.units.filter((u) => u.kind === 'marrow').length, 1);
  assert.equal(pass(pass(next)).units.filter((u) => u.kind === 'marrow').length, 1);
});

/** The Deed, with Nettle beside a Squire who has this much Nerve left. */
function porch(hp, ...others) {
  const state = stage('the-deed', ['nettle', 3, 2], ['thrale', 3, 1], ...others);
  find(state, 'thrale1').hp = hp;
  return state;
}
const hitThrale = (state) => act(state, { type: 'attack', unit: 'nettle', target: 'thrale1' });

test('The Deed: Thrale keeps to his porch until he is hurt', () => {
  const state = end(stage('the-deed', ['tallow', 3, 8], ['thrale', 3, 1]));
  assert.deepEqual(hooks(state).order(state, find(state, 'thrale1')), { type: 'wait', unit: 'thrale1' });
  const hurt = hitThrale(porch(20)).state;
  assert.equal(hurt.goal.roused, true);
  assert.equal(hooks(hurt).order(hurt, find(hurt, 'thrale1')), null);
});

test('The Deed: below 10 Nerve he calls two men, once, and they wait a turn', () => {
  const { state } = hitThrale(porch(11));
  assert.equal(state.units.filter((u) => u.kind === 'hand').length, 2);
  const humans = end(state);
  assert.ok(humans.units.filter((u) => u.kind === 'hand').every((u) => u.acted));
  const later = pass(humans);
  later.units[0].acted = false;
  find(later, 'thrale1').cell = cellAt(3, 1);
  find(later, 'nettle').cell = cellAt(3, 2);
  assert.equal(hitThrale(later).state.units.filter((u) => u.kind === 'hand').length, 2);
});

test('The Deed: when he runs it is won, and the men still with him go too', () => {
  const { state } = hitThrale(porch(1, ['gateman', 6, 8]));
  assert.deepEqual([state.over, state.goal.withMen, active(state, 'humans').length], ['won', true, 0]);
  assert.equal(hitThrale(porch(1)).state.goal.withMen, false);
});

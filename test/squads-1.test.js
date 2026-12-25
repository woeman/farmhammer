// Whether every squad a player can pick has a chance. The campaigns have a file each, so that they run side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MISSIONS, startWith } from '../src/battle/missions.js';
import { CAMPAIGN } from '../src/campaign/missions.js';
import { hopeless, squadsFor } from '../tools/autoplay.js';

for (const { id } of CAMPAIGN.missions.filter((m) => MISSIONS[m.id]?.squad)) test(`every squad a player can pick can win ${id}`, () => {
  for (const heroes of squadsFor(id)) assert.equal(startWith(id, heroes).length, MISSIONS[id].start.length);
  assert.deepEqual(hopeless(id), []);
});

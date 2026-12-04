import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { normalizeConfig } from '../src/config.js';
import { resetScheduleCache } from '../src/collectes.js';
import { resetFiredEvents } from '../src/devices/collectes.js';
import { SAMPLE } from './fixtures.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ postal_code: 'H2Y1C6', civic_number: '275' });

test('refresh_collections publishes the states and returns the declared outputs', async (t) => {
  resetScheduleCache();
  resetFiredEvents();
  t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const gladys = createFakeGladys();
  const out = await SCENE_ACTIONS.refresh_collections(gladys, { fields: {}, config });
  const declared = manifest.scene_actions[0].outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(out).sort(), [...declared].sort());
  assert.equal(typeof out.next_days, 'number');
  assert.ok(gladys.fake.states.length > 0, 'states published');
  assert.equal(gladys.fake.sceneEvents.length, 0, 'a scene action never fires a trigger');
  resetScheduleCache();
});

test('refresh_collections fails without an address', async () => {
  await assert.rejects(
    SCENE_ACTIONS.refresh_collections(createFakeGladys(), {
      fields: {},
      config: normalizeConfig(),
    }),
    /No address/,
  );
});

test('scene event data only carries keys the triggers declare', async (t) => {
  resetScheduleCache();
  resetFiredEvents();
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-02T17:00:00Z') });
  t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const gladys = createFakeGladys();
  const { collectionSchedule } = await import('../src/devices/collectes.js');
  await collectionSchedule.fireTriggers(gladys, await collectionSchedule.onPoll(gladys, config));
  assert.ok(gladys.fake.sceneEvents.length > 0);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((tr) => tr.key === key);
    const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
    for (const [name, value] of Object.entries(data)) {
      assert.ok(declared.includes(name), `data.${name} is not declared`);
      assert.notEqual(typeof value, 'object');
    }
  }
  resetScheduleCache();
});

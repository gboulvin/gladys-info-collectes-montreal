import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import { resetFiredEvents } from '../src/devices/collectes.js';
import { resetScheduleCache } from '../src/collectes.js';
import { normalizeConfig, hasAddress } from '../src/config.js';
import { SAMPLE } from './fixtures.js';

const config = normalizeConfig({ postal_code: 'h2y 1c6', civic_number: ' 275 ' });

test('normalizeConfig cleans the address and defaults the interval', () => {
  assert.equal(config.postal_code, 'H2Y1C6');
  assert.equal(config.civic_number, '275');
  assert.equal(config.poll_frequency, 3600);
  assert.equal(hasAddress(config), true);
  assert.equal(hasAddress(normalizeConfig()), false);
});

test('Gladys accepts the discovery payload, features carry every NOT NULL column', async () => {
  const gladys = createFakeGladys();
  const devices = buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
  for (const feature of devices.flatMap((d) => d.features)) {
    for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[key], undefined, `${feature.external_id} lacks ${key}`);
    }
  }
});

test('the poll publishes the days left and fires today/tomorrow once', async (t) => {
  resetScheduleCache();
  resetFiredEvents();
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-02T17:00:00Z') });
  t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const gladys = createFakeGladys();
  const [device] = buildDiscoveredDevices(gladys, config);
  const poll = createPoller();
  assert.equal(await poll(gladys, device, config), true);
  const states = Object.fromEntries(
    gladys.fake.states.map((s) => [s.device_feature_external_id.split(':').pop(), s.state]),
  );
  assert.equal(states['food-waste'], 1);
  assert.equal(states.waste, 5);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  assert.equal(gladys.fake.sceneEvents[0].key, 'collection_tomorrow');
  assert.equal(gladys.fake.sceneEvents[0].data.type, 'food-waste');
  assert.equal(gladys.fake.sceneEvents[0].data.date, '2026-12-03');

  // Not due: skipped. Forced re-poll of the same day: no second event.
  assert.equal(await poll(gladys, device, config), false);
  const blueprint = findBlueprintByDevice(gladys, device);
  const schedule = await blueprint.onPoll(gladys, config);
  await blueprint.fireTriggers(gladys, schedule);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  resetScheduleCache();
});

test('without an address the poll does nothing', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const gladys = createFakeGladys();
  const [blueprint] = DEVICE_BLUEPRINTS;
  assert.equal(await blueprint.onPoll(gladys, normalizeConfig()), null);
  assert.equal(fetchMock.mock.callCount(), 0);
});

test('the test_address action reports the address found', async (t) => {
  resetScheduleCache();
  t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const gladys = createFakeGladys();
  const message = await DEVICE_BLUEPRINTS[0].actions.test_address(gladys, { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(message[lang], /275 rue Notre-Dame E/);
  }
  resetScheduleCache();
});

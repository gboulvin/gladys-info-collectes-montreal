import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { NEXT_COLLECTIONS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { resetScheduleCache } from '../src/collectes.js';
import { SAMPLE } from './fixtures.js';

const widget = WIDGETS[NEXT_COLLECTIONS_WIDGET];
const config = normalizeConfig({ postal_code: 'H2Y1C6', civic_number: '275' });
const get = (gladys, cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'fr', units: 'metric', config: cfg });

test('the widget content is valid and lists the weekly collections', async (t) => {
  resetScheduleCache();
  t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const content = await get(createFakeGladys());
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.equal(status.items.length, 4);
  resetScheduleCache();
});

test('the widget explains a missing address and a service outage', async (t) => {
  assert.deepEqual(validateWidgetContent(await get(createFakeGladys(), normalizeConfig())), []);
  resetScheduleCache();
  t.mock.method(globalThis, 'fetch', async () => {
    throw new Error('offline');
  });
  const content = await get(createFakeGladys());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button re-reads the schedule, unknown actions fail', async (t) => {
  resetScheduleCache();
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const gladys = createFakeGladys();
  const toast = await widget.action(gladys, { actionKey: 'refresh', params: {}, config });
  assert.ok(toast.en);
  assert.equal(fetchMock.mock.callCount(), 1);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
  resetScheduleCache();
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.ok(gladys.fake.widgetRefreshes.some((r) => (r.key ?? r) === NEXT_COLLECTIONS_WIDGET));
});

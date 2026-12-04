import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSchedule,
  getSchedule,
  montrealToday,
  normalizePostalCode,
  parseWeekday,
  resetScheduleCache,
} from '../src/collectes.js';
import { SAMPLE } from './fixtures.js';

// Wednesday 2026-12-02, noon in Montréal.
const WEDNESDAY = new Date('2026-12-02T17:00:00Z');

test('parseWeekday reads the weekly day and ignores seasonal texts', () => {
  assert.equal(parseWeekday(SAMPLE.collections[0].message), 2);
  assert.equal(parseWeekday(SAMPLE.collections[4].message), 1);
  assert.equal(parseWeekday(SAMPLE.collections[2].message), null);
  assert.equal(parseWeekday(undefined), null);
});

test('montrealToday uses the Montréal calendar date, not UTC', () => {
  // 02:00 UTC on the 3rd is still the evening of the 2nd in Montréal.
  assert.equal(
    montrealToday(new Date('2026-12-03T02:00:00Z')).toISOString(),
    '2026-12-02T00:00:00.000Z',
  );
});

test('buildSchedule computes the days left, sorted, skipping seasonal types', () => {
  const { entries, address } = buildSchedule(SAMPLE, WEDNESDAY);
  assert.equal(address, '275 rue Notre-Dame E');
  assert.deepEqual(
    entries.map((e) => [e.type, e.days, e.date]),
    [
      ['food-waste', 1, '2026-12-03'],
      ['recycling', 6, '2026-12-08'],
      ['waste', 5, '2026-12-07'],
      ['bulky-items', 5, '2026-12-07'],
    ].sort((a, b) => a[1] - b[1]),
  );
  assert.ok(!entries.some((e) => e.type === 'green-waste'));
});

test('a collection on the current day is 0 days away', () => {
  const tuesday = new Date('2026-12-01T17:00:00Z');
  const recycling = buildSchedule(SAMPLE, tuesday).entries.find((e) => e.type === 'recycling');
  assert.equal(recycling.days, 0);
});

test('normalizePostalCode strips spaces and upper-cases', () => {
  assert.equal(normalizePostalCode(' h2y 1c6 '), 'H2Y1C6');
});

test('getSchedule caches the answer and refetches when forced', async (t) => {
  resetScheduleCache();
  const fetchMock = t.mock.method(globalThis, 'fetch', async () => Response.json(SAMPLE));
  const config = { postal_code: 'H2Y1C6', civic_number: '275' };
  await getSchedule(config, { now: WEDNESDAY });
  await getSchedule(config, { now: WEDNESDAY });
  assert.equal(fetchMock.mock.callCount(), 1, 'second read served from cache');
  await getSchedule(config, { now: WEDNESDAY, force: true });
  assert.equal(fetchMock.mock.callCount(), 2);
  const url = fetchMock.mock.calls[0].arguments[0];
  assert.equal(url.searchParams.get('postalCode'), 'H2Y1C6');
  assert.equal(url.searchParams.get('civicNumber'), '275');
  resetScheduleCache();
});

test('an unknown address is a readable error', async (t) => {
  resetScheduleCache();
  t.mock.method(globalThis, 'fetch', async () => new Response('{"errors":[]}', { status: 404 }));
  await assert.rejects(getSchedule({ postal_code: 'X', civic_number: '1' }), /Address not found/);
});

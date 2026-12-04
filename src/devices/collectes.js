// -----------------------------------------------------------------------------
// Device: the COLLECTION SCHEDULE of the configured address.
//
// One device, one read-only "days until the next collection" sensor per weekly
// collection (waste, recycling, food waste, bulky items). The states come from
// the city's service by polling; every upcoming collection also fires a scene
// trigger (`collection_today` / `collection_tomorrow`).
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { hasAddress } from '../config.js';
import { WEEKLY_TYPES, TYPE_LABELS, WEEKDAY_NAMES, getSchedule } from '../collectes.js';

const DEVICE_TYPE = 'collection-schedule';
const logger = createLogger({ name: DEVICE_TYPE });

// One integration serves one address: the device id is stable while the user
// edits the address, so history, scenes and dashboards survive a move.
const PLATFORM_DEVICE_ID = 'address';

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const COLLECTION_TODAY_TRIGGER = 'collection_today';
export const COLLECTION_TOMORROW_TRIGGER = 'collection_tomorrow';
const TRIGGER_BY_DAYS = { 0: COLLECTION_TODAY_TRIGGER, 1: COLLECTION_TOMORROW_TRIGGER };

// An event already fired for a given type and collection date is not fired
// again (the poll runs every hour). Lost on restart: at worst one repeat.
const firedEvents = new Set();

export const collectionSchedule = {
  key: DEVICE_TYPE,

  sceneTriggers: [COLLECTION_TODAY_TRIGGER, COLLECTION_TOMORROW_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Info-collectes Montréal',
      external_id: ids.device,
      should_poll: true,
      // Gladys polls once a minute at most: the user's own interval is applied
      // by the poll dispatcher (createPoller in ./index.js).
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: WEEKLY_TYPES.map((type) => ({
        name: `${TYPE_LABELS[type].en} (days until collection)`,
        external_id: ids.feature(type),
        category: DEVICE_FEATURE_CATEGORIES.DURATION,
        type: DEVICE_FEATURE_TYPES.DURATION.INTEGER,
        unit: DEVICE_FEATURE_UNITS.DAYS,
        min: 0,
        max: 7,
        read_only: true,
        has_feedback: false,
        keep_history: true,
      })),
    };
  },

  // Manifest actions (buttons of the Configuration screen).
  actions: {
    async test_address(gladys, { config }) {
      if (!hasAddress(config)) {
        throw new Error('Fill in the postal code and the civic number first.');
      }
      const schedule = await getSchedule(config, { force: true });
      return {
        en: `Address found: ${schedule.address} (${schedule.entries.length} weekly collections).`,
        fr: `Adresse trouvée : ${schedule.address} (${schedule.entries.length} collectes hebdomadaires).`,
        de: `Adresse gefunden: ${schedule.address} (${schedule.entries.length} wöchentliche Abholungen).`,
        es: `Dirección encontrada: ${schedule.address} (${schedule.entries.length} recogidas semanales).`,
      };
    },
  },

  async onPoll(gladys, config, { force = false } = {}) {
    if (!hasAddress(config)) {
      logger.warn('No address configured yet: nothing to poll.');
      return null;
    }
    const schedule = await getSchedule(config, { force });
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    await gladys.publishStates(
      schedule.entries.map((entry) => ({
        device_feature_external_id: ids.feature(entry.type),
        state: entry.days,
      })),
    );
    return schedule;
  },

  /**
   * Fire the scene triggers of the collections happening today or tomorrow.
   * Called by the poll only, never by a scene action (a scene bound to the
   * trigger would loop through the integration).
   */
  async fireTriggers(gladys, schedule) {
    for (const entry of schedule.entries) {
      const trigger = TRIGGER_BY_DAYS[entry.days];
      const dedupeKey = `${trigger}|${entry.type}|${entry.date}`;
      if (!trigger || firedEvents.has(dedupeKey)) {
        continue;
      }
      firedEvents.add(dedupeKey);
      await gladys.publishSceneEvent(trigger, {
        type: entry.type,
        label: TYPE_LABELS[entry.type].en,
        date: entry.date,
        weekday: WEEKDAY_NAMES.en[entry.weekday],
      });
    }
  },
};

/** Forget the fired events (tests). */
export function resetFiredEvents() {
  firedEvents.clear();
}

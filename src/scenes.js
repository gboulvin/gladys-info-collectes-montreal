// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), handled by key; index.js registers
// each with `gladys.onSceneAction`. The scene TRIGGERS are fired by the device
// (src/devices/collectes.js), never from here: a scene bound to a trigger
// would loop through the integration.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { hasAddress } from './config.js';
import { collectionSchedule } from './devices/collectes.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Re-read the schedule now (instead of waiting for the next poll), publish
  // the states, and hand the next collection to the following actions.
  async refresh_collections(gladys, { config }) {
    logger.info('Scene action refresh_collections');
    if (!hasAddress(config)) {
      throw new Error('No address configured.');
    }
    const schedule = await collectionSchedule.onPoll(gladys, config, { force: true });
    const next = schedule?.entries[0];
    return {
      next_type: next?.type ?? '',
      next_date: next?.date ?? '',
      next_days: next?.days ?? -1,
      count: schedule?.entries.length ?? 0,
    };
  },
};

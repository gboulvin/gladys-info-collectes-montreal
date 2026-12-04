// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. This module provides defaults and normalizes the received
// object, so the rest of the code never has to deal with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  postal_code: '',
  civic_number: '',
  // Seconds between two reads of the city's service. Gladys polls at most once
  // a minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 3600,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    postal_code: String(raw.postal_code ?? DEFAULT_CONFIG.postal_code)
      .replace(/\s+/g, '')
      .toUpperCase(),
    civic_number: String(raw.civic_number ?? DEFAULT_CONFIG.civic_number).trim(),
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
  };
}

/** True when the address fields are filled in. */
export function hasAddress(config) {
  return config.postal_code !== '' && config.civic_number !== '';
}

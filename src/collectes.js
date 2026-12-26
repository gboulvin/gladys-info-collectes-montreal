// -----------------------------------------------------------------------------
// Driver for the public Info-collectes service of the Ville de Montréal.
//
// The montreal.ca "Info-collectes" page is backed by a JSON endpoint that
// answers, for a postal code and a civic number, the collections of that
// address (type, title, and an HTML message in French). No account, no key.
// It is an undocumented endpoint: everything it returns is treated as
// untrusted and parsed defensively.
//
// Only the weekly collections state their day in a parsable way
// ("Jour de collecte : Mardi"); the seasonal ones (green waste) describe
// date ranges in free text and are only listed, not computed.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';

const logger = createLogger({ name: 'collectes' });

export const API_URL = 'https://montreal.ca/info-recherche/api/info-collectes';
const TIME_ZONE = 'America/Toronto';

// Collection types with a weekly day, as named by the API. Feature keys and
// scene trigger options are built from them: they are forever.
export const WEEKLY_TYPES = ['waste', 'recycling', 'food-waste', 'bulky-items'];

// Index = JS getUTCDay() (0 = Sunday).
const WEEKDAYS_FR = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
export const WEEKDAY_NAMES = {
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  fr: ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'],
  de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
  es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
};

export const TYPE_LABELS = {
  waste: { en: 'Household waste', fr: 'Ordures ménagères', de: 'Hausmüll', es: 'Basura doméstica' },
  recycling: { en: 'Recycling', fr: 'Matières recyclables', de: 'Recycling', es: 'Reciclaje' },
  'food-waste': {
    en: 'Food waste',
    fr: 'Résidus alimentaires',
    de: 'Lebensmittelabfälle',
    es: 'Residuos de alimentos',
  },
  'bulky-items': {
    en: 'Bulky items and CRD',
    fr: 'Encombrants et CRD',
    de: 'Sperrmüll und Bauschutt',
    es: 'Voluminosos y escombros',
  },
};

/**
 * Normalize a Canadian postal code ("h2y 1c6" -> "H2Y1C6").
 * @param {unknown} value
 */
export function normalizePostalCode(value) {
  return String(value ?? '')
    .replace(/\s+/g, '')
    .toUpperCase();
}

/**
 * Ask the service for the collections of an address.
 * @param {{ postal_code: string, civic_number: string }} config
 * @returns {Promise<{ address: string, collections: Array<{ type: string, title: string, message: string }> }>}
 */
export async function fetchCollections({ postal_code: postalCode, civic_number: civicNumber }) {
  const url = new URL(API_URL);
  url.searchParams.set('postalCode', normalizePostalCode(postalCode));
  url.searchParams.set('civicNumber', String(civicNumber ?? '').trim());
  // Never log the address: it is personal data.
  logger.debug('Info-collectes request');

  const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (response.status === 404) {
    throw new Error('Address not found: check the postal code and the civic number.');
  }
  if (!response.ok) {
    throw new Error(`Info-collectes HTTP ${response.status}`);
  }
  const body = await response.json();
  if (!body || !Array.isArray(body.collections)) {
    throw new Error('Unexpected Info-collectes response.');
  }
  return { address: String(body.address ?? ''), collections: body.collections };
}

function stripHtml(html) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extract the weekday (0 = Sunday) of a weekly collection message, or null.
 * @param {string} message HTML message of the API
 */
export function parseWeekday(message) {
  const text = stripHtml(message).toLowerCase();
  const match = text.match(/jour de collecte\s*:\s*([a-zéû]+)/);
  if (!match) {
    return null;
  }
  const index = WEEKDAYS_FR.indexOf(match[1]);
  return index === -1 ? null : index;
}

// Built once: each Intl.DateTimeFormat holds native memory the GC does not
// see, so creating one per call makes the container grow until it is killed.
const DAY_FORMAT = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Today's calendar date in Montréal, as a UTC-midnight Date (so that day
 * arithmetic ignores daylight saving time).
 * @param {Date} [now]
 */
export function montrealToday(now = new Date()) {
  const parts = DAY_FORMAT.format(now);
  return new Date(`${parts}T00:00:00Z`);
}

/**
 * Turn the API answer into the weekly schedule: for every weekly type with a
 * parsable day, the weekday, the next date and the days left (0 = today).
 * @param {{ address: string, collections: Array<{ type: string, message: string }> }} data
 * @param {Date} [now]
 */
export function buildSchedule(data, now = new Date()) {
  const today = montrealToday(now);
  const entries = [];
  for (const type of WEEKLY_TYPES) {
    const collection = data.collections.find((c) => c.type === type);
    const weekday = collection ? parseWeekday(collection.message) : null;
    if (weekday === null) {
      continue;
    }
    const days = (weekday - today.getUTCDay() + 7) % 7;
    const date = new Date(today.getTime() + days * 86_400_000);
    entries.push({ type, weekday, days, date: date.toISOString().slice(0, 10) });
  }
  entries.sort((a, b) => a.days - b.days);
  return { address: data.address, fetchedAt: now.getTime(), entries };
}

// Last schedule, shared by the poll, the scene action and the widget so that
// a dashboard refresh does not hit the city's server every time.
const CACHE_TTL_MS = 10 * 60_000;
let cache = null;

/**
 * Current schedule of the configured address, from cache when fresh.
 * @param {{ postal_code: string, civic_number: string }} config
 * @param {{ force?: boolean, now?: Date }} [options]
 */
export async function getSchedule(config, { force = false, now = new Date() } = {}) {
  const key = `${normalizePostalCode(config.postal_code)}|${String(config.civic_number).trim()}`;
  if (!force && cache && cache.key === key && now.getTime() - cache.fetchedAt < CACHE_TTL_MS) {
    // Days left depend on today's date: recompute from the cached answer.
    return buildSchedule(cache.data, now);
  }
  const data = await fetchCollections(config);
  cache = { key, data, fetchedAt: now.getTime() };
  return buildSchedule(data, now);
}

/** Forget the cached schedule (config change, tests). */
export function resetScheduleCache() {
  cache = null;
}

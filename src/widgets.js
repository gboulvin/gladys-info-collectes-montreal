// -----------------------------------------------------------------------------
// Dashboard widget: the next collections of the address, with a refresh button.
// Declarative content (see the SDK README): the core renders it.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { hasAddress } from './config.js';
import { TYPE_LABELS, WEEKDAY_NAMES, getSchedule } from './collectes.js';
import { collectionSchedule } from './devices/collectes.js';

const logger = createLogger({ name: 'widgets' });

export const NEXT_COLLECTIONS_WIDGET = 'next_collections';
const ACTIONS = { REFRESH: 'refresh' };

const LANGS = ['en', 'fr', 'de', 'es'];

// `{ en, fr, de, es }` object from a per-language builder.
const localized = (build) => Object.fromEntries(LANGS.map((lang) => [lang, build(lang)]));

const DAYS_LEFT = {
  en: (d) => (d === 0 ? 'today' : d === 1 ? 'tomorrow' : `in ${d} days`),
  fr: (d) => (d === 0 ? "aujourd'hui" : d === 1 ? 'demain' : `dans ${d} jours`),
  de: (d) => (d === 0 ? 'heute' : d === 1 ? 'morgen' : `in ${d} Tagen`),
  es: (d) => (d === 0 ? 'hoy' : d === 1 ? 'mañana' : `en ${d} días`),
};

function colorFor(days) {
  if (days === 0) return WIDGET_COLORS.WARNING;
  if (days === 1) return WIDGET_COLORS.INFO;
  return WIDGET_COLORS.NEUTRAL;
}

const message = (text) => ({
  ttl_seconds: 300,
  components: [{ type: 'text', text: localized((lang) => text[lang]) }],
});

export const WIDGETS = {
  [NEXT_COLLECTIONS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${NEXT_COLLECTIONS_WIDGET}`);
      if (!hasAddress(config)) {
        return message({
          en: 'Set your postal code and civic number in the integration settings.',
          fr: "Renseignez votre code postal et numéro civique dans les réglages de l'intégration.",
          de: 'Geben Sie Postleitzahl und Hausnummer in den Einstellungen der Integration ein.',
          es: 'Indique su código postal y número cívico en los ajustes de la integración.',
        });
      }
      let schedule;
      try {
        schedule = await getSchedule(config);
      } catch (err) {
        logger.warn('Widget: schedule unavailable', err.message);
        return message({
          en: 'The collection schedule is unavailable right now.',
          fr: "L'horaire des collectes est indisponible pour le moment.",
          de: 'Der Abfuhrplan ist derzeit nicht verfügbar.',
          es: 'El calendario de recogidas no está disponible ahora.',
        });
      }
      return {
        ttl_seconds: 600,
        components: [
          {
            type: 'status',
            items: schedule.entries.map((entry) => ({
              label: TYPE_LABELS[entry.type],
              icon: 'trash-2',
              value: localized(
                (lang) => `${WEEKDAY_NAMES[lang][entry.weekday]} · ${DAYS_LEFT[lang](entry.days)}`,
              ),
              color: colorFor(entry.days),
            })),
          },
          {
            type: 'button',
            label: { en: 'Refresh', fr: 'Actualiser', de: 'Aktualisieren', es: 'Actualizar' },
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${NEXT_COLLECTIONS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.REFRESH) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      await collectionSchedule.onPoll(gladys, config, { force: true });
      return {
        en: 'Schedule updated.',
        fr: 'Horaire mis à jour.',
        de: 'Plan aktualisiert.',
        es: 'Calendario actualizado.',
      };
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}

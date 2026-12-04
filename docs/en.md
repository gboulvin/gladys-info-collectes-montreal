# Info-collectes Montréal

Collection days of household waste, recycling, food waste and bulky items in Montréal, read from the public Info-collectes service of the Ville de Montréal.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Info-collectes Montréal** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and fill in:

- **Postal code** and **Civic number** of an address in Montréal (e.g. `H2Y 1C6`, `275`);
- **Refresh interval**: how often the schedule is read (10 minutes minimum, one hour by default).

Use the **Test the address** button to check that the service knows the address. Access is cloud only (montreal.ca): no account, no API key. Only addresses in Montréal work.

## Usage

The integration creates one device, _Info-collectes Montréal_, with one sensor per weekly collection (household waste, recycling, food waste, bulky items and CRD). Each sensor gives the **number of days until the next collection** (0 = today).

Limits: only collections with a weekly day are computed. The seasonal green waste collection is listed by the city as free text (date ranges) and is not exposed. A sector with a different rhythm than weekly is not detected.

## Scenes and dashboards

**Triggers**

- _Collection today_ and _Collection tomorrow_: fired once per collection, with a filter on the collection type. Variables: `type`, `label`, `date`, `weekday`. Typical use: notify the evening before to put the bins out.

**Action**

- _Refresh the collections_: reads the schedule now and returns `next_type`, `next_date`, `next_days` and `count`.

**Widget**

- _Next collections_: the weekday and days left for each collection (orange today, blue tomorrow), with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-info-collectes-montreal/issues).

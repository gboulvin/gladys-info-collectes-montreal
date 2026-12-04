# Info-collectes Montréal

Abfuhrtage für Hausmüll, Recycling, Bioabfall und Sperrmüll in Montréal, gelesen vom öffentlichen Dienst Info-collectes der Stadt Montréal.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Info-collectes Montréal** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und geben Sie an:

- **Postleitzahl** und **Hausnummer** einer Adresse in Montréal (z. B. `H2Y 1C6`, `275`);
- **Aktualisierungsintervall**: wie oft der Plan gelesen wird (mindestens 10 Minuten, standardmäßig eine Stunde).

Mit der Taste **Adresse testen** prüfen Sie, ob der Dienst die Adresse kennt. Der Zugriff erfolgt nur über die Cloud (montreal.ca): kein Konto, kein API-Schlüssel. Nur Adressen in Montréal funktionieren.

## Verwendung

Die Integration erstellt ein Gerät, _Info-collectes Montréal_, mit einem Sensor pro wöchentlicher Abholung (Hausmüll, Recycling, Bioabfall, Sperrmüll und Bauschutt). Jeder Sensor liefert die **Anzahl der Tage bis zur nächsten Abholung** (0 = heute).

Einschränkungen: Nur Abholungen mit festem Wochentag werden berechnet. Die saisonale Grünabfallabholung beschreibt die Stadt als Freitext (Zeiträume); sie wird nicht angezeigt. Ein anderer Rhythmus als wöchentlich wird nicht erkannt.

## Szenen und Dashboards

**Auslöser**

- _Abholung heute_ und _Abholung morgen_: einmal pro Abholung ausgelöst, mit Filter auf die Abholungsart. Variablen: `type`, `label`, `date`, `weekday`. Typisch: am Vorabend benachrichtigen, um die Tonnen rauszustellen.

**Aktion**

- _Abfuhrtermine aktualisieren_: liest den Plan sofort und gibt `next_type`, `next_date`, `next_days` und `count` zurück.

**Widget**

- _Nächste Abholungen_: Wochentag und verbleibende Tage jeder Abholung (orange heute, blau morgen), mit Aktualisieren-Taste.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-info-collectes-montreal/issues).

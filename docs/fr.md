# Info-collectes Montréal

Jours de collecte des ordures ménagères, du recyclage, des résidus alimentaires et des encombrants à Montréal, lus depuis le service public Info-collectes de la Ville de Montréal.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le magasin d'intégrations externes.
2. Cherchez **Info-collectes Montréal** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- le **Code postal** et le **Numéro civique** d'une adresse à Montréal (ex. `H2Y 1C6`, `275`) ;
- l'**Intervalle de rafraîchissement** : fréquence de lecture de l'horaire (10 minutes minimum, une heure par défaut).

Le bouton **Tester l'adresse** vérifie que le service connaît l'adresse. L'accès se fait uniquement par le cloud (montreal.ca) : pas de compte, pas de clé d'API. Seules les adresses de Montréal fonctionnent.

## Utilisation

L'intégration crée un appareil, _Info-collectes Montréal_, avec un capteur par collecte hebdomadaire (ordures ménagères, recyclage, résidus alimentaires, encombrants et CRD). Chaque capteur donne le **nombre de jours avant la prochaine collecte** (0 = aujourd'hui).

Limites : seules les collectes à jour hebdomadaire sont calculées. La collecte saisonnière des résidus verts est décrite en texte libre (plages de dates) par la Ville et n'est pas exposée. Un secteur dont le rythme n'est pas hebdomadaire n'est pas détecté.

## Scènes et tableaux de bord

**Déclencheurs**

- _Collecte aujourd'hui_ et _Collecte demain_ : émis une fois par collecte, avec un filtre sur le type de collecte. Variables : `type`, `label`, `date`, `weekday`. Usage typique : être prévenu la veille pour sortir les bacs.

**Action**

- _Actualiser les collectes_ : lit l'horaire maintenant et renvoie `next_type`, `next_date`, `next_days` et `count`.

**Widget**

- _Prochaines collectes_ : le jour de la semaine et les jours restants de chaque collecte (orange aujourd'hui, bleu demain), avec un bouton d'actualisation.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-info-collectes-montreal/issues).

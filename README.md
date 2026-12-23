# Page de test Web Viewer, version 0.2.0 (23/12/2026)

But : vérifier qu'une page publiée depuis un dépôt GitHub privé par Azure Static Web Apps s'affiche dans un Web Viewer Board, lit un CSV et reçoit la sélection de l'écran. Ce n'est pas une frame métier. Toutes les données sont fictives.

## Fichiers

- `src/index.html`, `src/style.css`, `src/app.js` : la page.
- `src/adapter.js` : l'accès aux données. C'est le seul fichier à remplacer quand les données viendront d'une Azure Function.
- `src/data/ventes.csv` : 132 lignes fictives.
- `src/staticwebapp.config.json` : type des CSV et cache. Aucun en-tête `X-Frame-Options`, `frame-ancestors` ou `frame-src`, car le Web Viewer ne les supporte pas (https://help.board.com/docs/create-a-webviewer-object).

## Données

Grain : marché, mois, scénario. Séparateur `;`, UTF-8.

| Colonne | Contenu |
|---|---|
| market_code, market_label | FR, DE, IT, ES et leur libellé |
| month | AAAAMM, de 202601 à 202612 |
| scenario_code, scenario_label | ACT (Réel, jusqu'à 202609), BUD (Budget), FC (Prévision) |
| currency | EUR |
| sales_amount | Ventes, en euros |

## Paramètres d'URL

`?market=FR&month=202609&scenario=ACT`. Chacun est facultatif et accepte un ou plusieurs membres séparés par une virgule, avec ou sans espace, comme Board les envoie : `?market=FR, DE&month=202609&scenario=ACT`. Pour le marché et le scénario, la page accepte le code ou le libellé.

| Valeur reçue | Comportement |
|---|---|
| `FR, DE` | Données des deux marchés |
| `All` | Tous les membres du fichier |
| `FR, XX` | Données de FR, et XX signalé en rouge |
| `XX` ou valeur vide | Aucune donnée |
| `12/84` | Aucune donnée : Board a envoyé un nombre de membres et non leurs codes |

Ce filtre ne protège pas les données : toute personne qui a l'URL du site peut télécharger le CSV complet.

## Mise en ligne

1. Créer un dépôt GitHub privé et y déposer le dossier `src` et ce fichier.
2. Créer la Static Web Apps : source GitHub, branche `main`, Build Presets « Custom », App location `./src`, Output location `./src`, Api location vide (https://learn.microsoft.com/en-us/azure/static-web-apps/get-started-portal).
3. Si la publication échoue pendant le build : dans le fichier créé sous `.github/workflows/`, mettre `skip_app_build: true` et `output_location: ''` (https://learn.microsoft.com/en-us/azure/static-web-apps/build-configuration).

## Tests à faire

| Test | Résultat attendu |
|---|---|
| Ouvrir l'URL dans le navigateur | « Page ouverte seule », « Réussie, 132 lignes » |
| Ouvrir l'URL avec `?market=FR&month=202609&scenario=ACT` | 1 ligne, 1 180 000 |
| Mettre cette URL dans un Web Viewer | « Page intégrée dans un autre écran », 1 ligne |
| Construire l'URL avec la sélection Board, puis changer de marché | La page suit la sélection et affiche la valeur reçue |

## Tests exécutés le 23/12/2026 (version 0.1.0)

En local, avec Chromium sans interface, hors d'Azure et hors de Board : sans paramètre, avec codes, avec libellés, marché inconnu, marché vide, mois sans données, texte HTML dans l'URL, page dans l'iframe d'un autre site, CSV absent. Les 9 cas donnent le résultat attendu.

Non testé : publication Azure, Web Viewer Board, valeurs réellement envoyées par les Substitution Formulas.

## Tests exécutés le 23/12/2026 (version 0.2.0)

En local, avec Chromium sans interface : 13 URL, dont `FR, DE`, plusieurs mois et scénarios, `All`, `FR, XX`, valeur vide, `12/84`, `@Market` et du texte HTML. Les 13 cas donnent le résultat attendu.

Non testé : la version 0.2.0 dans le Web Viewer Board, et les valeurs que Board envoie réellement pour `All` et au-delà de 10 membres.

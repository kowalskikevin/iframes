# Board Framy multi-frame sur GitHub Pages (23/12/2026)

Huit frames HTML affichées dans les Web Viewers de la capsule Board, qui lisent un seul dossier de données. Toutes les données sont fictives. Ce dossier est indépendant de la page de test `src/`.

## Versions

| Version | Contenu |
|---|---|
| `0.28.1` | Version d'origine, déposée sans modification |
| `0.28.2` | Version utilisée par Board : lit une sélection de plusieurs membres et fonctionne sans jeton |

Les deux versions lisent les mêmes données, dans `data/`.

## Adresses

`https://kowalskikevin.github.io/iframes/multiframe_01/frames/<frame>/app/0.28.2/index.html?lang=fr`

| Frame | Écrans (`screen=`) |
|---|---|
| geography | map, countries, sites |
| finance | pnl, trend, entities |
| operations | overview, stock, sales |
| store-3d | view, shelves, sales |
| plant-3d | view, lines, stock |
| warehouse-3d | view, racks, docks |
| transport-3d | network, shipments, load |
| esg | overview, sites, transport |

## Paramètres

Tous facultatifs : `lang` (fr, en), `screen`, `month` (AAAAMM), `scenario` (ACT, BUD, FC), `compare` (BUD, PY, none), `period` (M, YTD), `currency` (EUR, LC, pour Finance), `perimeter` (Niveau:membres, avec Region, Country, City, LegalEntity, SiteType ou Site), `site`, `shipment`.

| Valeur envoyée par Board | Comportement de la 0.28.2 |
|---|---|
| `perimeter=Country:FR, DE` | Périmètre limité aux deux pays |
| `perimeter=Country:All` | Tout le périmètre |
| `perimeter=Country:FR, XX` | FR, et un message pour XX |
| Aucun membre reconnu, ou un ratio comme `12/24` | Tout le périmètre, avec un message |
| Plusieurs mois | Le dernier mois clos de la sélection, avec un message |
| Plusieurs scénarios | ACT s'il est présent, sinon le premier, avec un message |
| Plusieurs sites | Le premier site autorisé s'ouvre |

Le code ou le libellé d'un membre est accepté.

## Données

Les CSV de `data/` sont figés : mois de 202501 à 202612, clos jusqu'à 202609. GitHub Pages ne permet pas l'écriture, donc Rafraîchir relit les fichiers publiés et Extraire CSV télécharge le fichier dans le navigateur.

Le site est public : ne jamais y déposer de données réelles, ni de jeton ou de mot de passe.

## Licences

three.js r188 (MIT) dans les 4 frames 3D. Fond de carte Natural Earth 1:50m, via world-atlas, dans Géographie et Transports.

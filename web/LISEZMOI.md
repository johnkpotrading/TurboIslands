
## Nouveautés v9 – réglages faciles à modifier (dans index.html)

| Ce que vous voulez changer | Cherchez (Ctrl+F) | Exemple |
|---|---|---|
| Position / hauteur / taille de l'arène Knockout | `const KOA=` | `R:92` = rayon de la plateforme, `hole:17` = rayon du trou, `y:320` = altitude |
| XP nécessaire par niveau | `const XPNEED=` | `150+lv*35` (plus grand = plus difficile) |
| Ordre des cadeaux par niveau | `const TRACK=` | `['trl',1]` = traînée n°1 |
| Niveau requis pour chaque île secrète | `SKYLV=` | `[2,3,4,5,6,8,10,12,14,16,18,20,25]` |
| Cadeaux exclusifs des îles secrètes | `const SECRET_GIFT=` | `{12:['whl',10], ...}` |
| Quêtes (nom, nombre d'objets, XP, cadeau) | `const QUESTS=` | `cnt:8, xp:300` |
| Couleurs de traînée de boost | `const TRAILS=` | `['Or','#ffcc22']` |

## Nouveautés v10 – refonte graphique

Le jeu (modes, commandes, physique, carte, quêtes, cadeaux) est identique à la v9. Seul l'affichage a été entièrement refait.
Le code graphique est rangé dans le dossier `gfx/`, un fichier par sujet :

| Fichier | Ce qu'il dessine |
|---|---|
| `gfx/core.js` | Lumière du soleil, brume, couleurs « cinéma », ciel |
| `gfx/bake.js` | Ombres et lumière précalculées au chargement |
| `gfx/terrain.js`, `gfx/water.js` | Sol, montagnes, plages, océan et lacs |
| `gfx/nature.js` | Arbres, rochers, buissons, fleurs, herbe |
| `gfx/roads.js`, `gfx/city.js` | Routes, ronds-points, villes |
| `gfx/stadium.js`, `gfx/fx.js` | Stades, public, bornes de turbo, drapeaux |
| `gfx/castle.js`, `gfx/isles.js` | Château, village, îles flottantes, portails, arène Knockout, pont |
| `gfx/cars.js`, `gfx/ball.js` | Voitures et ballons |
| `gfx/items.js`, `gfx/fete.js` | Objets de quête, gadgets, décorations de toit, célébrations de but |

### Réglages faciles à modifier (tout en haut de `gfx/core.js`)

| Ce que vous voulez changer | Ligne | Exemple |
|---|---|---|
| Force du soleil | `soleil:3.35` | plus grand = plus de contraste soleil / ombre |
| Couleur du soleil | `couleurSoleil:'#ffe3bf'` | `'#ffd09a'` = coucher de soleil |
| Clarté des ombres | `ambiance:1.32` | plus grand = ombres plus claires |
| Luminosité générale | `exposition:1.0` | `1.15` = image plus lumineuse |
| Contraste | `contraste:1.07` | `1.0` = image plus douce |
| Couleurs plus ou moins vives | `saturation:1.10` | `1.25` = très coloré |
| Brume au loin | `brume:.00017` | `0` = aucune brume |

Dans le menu Réglages du jeu : **Fluide** (tablettes et téléphones), **Équilibré** (halos lumineux), **Beau** (ordinateur).

## Nouveautés v12 – deux nouvelles cartes, amis, équipe, tournois

| Fichier | Ce qu'il contient |
|---|---|
| `cartes/liste.js` | Les 3 cartes : nom, image, texte et liste des stades (affichés dans le menu) |
| `cartes/espace*.js` | La carte **L'Espace** : 4 mondes, 4 cités, 8 stades, routes de lumière, passages secrets |
| `cartes/ville*.js` | La carte **Méga City** : rues, immeubles, fleuve, ponts, tunnels, parc, 8 stades |
| `cartes/commun.js` | Ce que les deux nouvelles cartes partagent (ponts, tunnels, immeubles, collisions) |
| `jeu/amis.js` | Liste d'amis, équipe, invitations, petits mots tout prêts |
| `jeu/equipe.js` | Les 6 missions d'équipe |
| `jeu/tournoi.js` | Les tournois à 4 ou 8 places |
| `jeu/pages.js` | Les pages Amis, Mon équipe, Missions d'équipe et Tournoi |

La carte **Les Îles** n'a pas changé (une seule flèche de vitesse ajoutée dans la montée du Stade des Cimes, que l'on n'arrivait plus à gravir).
Une seule carte est chargée à la fois : en changer recharge le jeu, la progression est gardée.

### Réglages faciles à modifier

| Ce que vous voulez changer | Où | Cherchez (Ctrl+F) | Exemple |
|---|---|---|---|
| Distance de vol dans l'Espace | `cartes/espace.js` | `vol:32` | `vol:60` = environ 60 m |
| Nom ou mode de jeu d'un stade | `cartes/espace.js` ou `cartes/ville.js`, **et** `cartes/liste.js` | `n:'Fusée Titan',m:'standard'` | `m:'hockey'` (changez-le dans les deux fichiers) |
| Missions d'équipe : objectif, temps, pièces, XP | `jeu/equipe.js` | `export const MEQ=` | `o:14,t:300,p:170,x:150` = 14 étoiles, 300 secondes, 170 pièces, 150 XP |
| Petits mots à envoyer aux amis | `jeu/amis.js` | `export const MOTS=` | ajoutez `,'🎉 Bravo !'` |
| Emblèmes et couleurs d'équipe | `jeu/amis.js` | `export const EMBLEMES=` | ajoutez `,'🦖'` |
| Noms des équipes de l'ordinateur en tournoi | `jeu/tournoi.js` | `const NOMS=` | `['Comète','☄️']` |

### Jouer en ligne

* Chaque joueur choisit un **pseudo différent** dans Profil. Les autres voient le pseudo, l'avatar, le niveau et la voiture ; la photo, le prénom et le nom restent sur l'appareil.
* Les deux joueurs doivent avoir le jeu ouvert et internet en même temps pour s'ajouter ou s'inviter.
* La mise en relation passe par le service public gratuit PeerJS (`0.peerjs.com`). S'il est en panne, le jeu marche quand même, sans la partie en ligne.
* Tournoi : l'organisateur garde le jeu ouvert jusqu'à la fin, c'est son appareil qui tient le tableau.


## Nouveautés v11 – menu, boutique, missions, grands stades, Knockout

| Fichier | Ce qu'il contient |
|---|---|
| `jeu/menu.js`, `jeu/menu.css` | Le menu : accueil, jouer, boutique, garage, missions, profil, paramètres |
| `jeu/catalogue.js` | **Tous les objets** (nom, rareté, prix, couleurs) et ceux offerts au départ (`DEPART`) |
| `jeu/missions.js` | Missions du jour, de la semaine, et carrière |
| `jeu/dessins.js` | Dessins des stickers, bannières et avatars |
| `jeu/deco.js` | Nouvelles décorations de toit |
| `jeu/ambiance.js` | Sons du public et sifflet |

### Réglages faciles à modifier

| Ce que vous voulez changer | Où | Cherchez (Ctrl+F) | Exemple |
|---|---|---|---|
| Pièces au tout début | `index.html` | `{pieces:600,b2:3,b3:1}` | `pieces:2000` |
| Pièces gagnées par match | `index.html` | `pcs=(win?110:45)+myGoals*25` | 110 = victoire, 45 = défaite, 25 = par but |
| Prix des objets selon la rareté | `jeu/catalogue.js` | `export const RAR=` | `['Rare','#3b95ff',800]` = 800 pièces |
| Mode de jeu de chaque stade | `index.html` | `{n:'Stade des Cèdres',m:'doubles'` | `m:'hockey'` |
| Vitesse de recharge du boost en Knockout | `index.html` | `?6.5:2` | plus grand = plus rapide |
| Durée des boosts ×2 et ×3 | `index.html` | `t:k===3?3.6:5` | secondes |
| Objectifs des missions du jour | `jeu/missions.js` | `const DEF=` | `['but','Marque {n} buts',2,14,120]` = 2 par jour, 14 par semaine, 120 pièces |

Les objets avec un prix en € sont visibles mais **pas achetables** : le bouton affiche « Bientôt ».


## Nouveautés v9 – réglages faciles à modifier (dans index.html)

| Ce que vous voulez changer | Cherchez (Ctrl+F) | Exemple |
|---|---|---|
| Position / hauteur / taille de l'arène Knockout | `const KOA=` | `R:92` = rayon de la plateforme, `hole:17` = rayon du trou, `y:320` = altitude |
| XP nécessaire par niveau | `const XPNEED=` | `150+lv*35` (plus grand = plus difficile) |
| Ordre des cadeaux par niveau | `const TRACK=` | `['trl',1]` = traînée n°1 |
| Niveau requis pour chaque île secrète | `SKYLV=` | `[2,3,4,5,6,8,10,12,14,16,18,20,25]` |
| Cadeaux exclusifs des îles secrètes | `const SECRET_GIFT=` | `{12:['whl',10], ...}` |
| Quêtes (nom, nombre d'objets, XP, cadeau) | `const QUESTS=` | `cnt:8, xp:300` |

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
| `gfx/arenes.js`, `gfx/public.js`, `gfx/stadium.js`, `gfx/fx.js` | Stades ouverts et salles fermées, public, bornes de turbo, drapeaux |
| `gfx/ko.js` | Les 4 arènes Knockout |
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

Dans Paramètres → Vidéo : **Fluide** (tablettes et téléphones), **Équilibré** (halos lumineux), **Beau** (ordinateur).

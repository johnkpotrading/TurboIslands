# Turbo Islands — le projet complet

Foot en voiture en monde ouvert, jouable seul contre le bot ou à deux en ligne.
Ce dossier contient **tout le jeu**, prêt à être mis en ligne comme site web et transformé en application Android.

```
turbo-canyon-projet/
├── web/                       ← LE JEU (c'est ce dossier qu'on modifie)
│   ├── index.html             ← tout le code du jeu (graphismes, physique, menus)
│   ├── net.js                 ← le multijoueur en ligne (hors claude.ai)
│   ├── assets/                ← voiture 3D, textures, ciel HDR
│   ├── vendor/                ← bibliothèques (three.js, PeerJS, polices) — ne pas toucher
│   ├── icons/                 ← icônes de l'application
│   ├── manifest.webmanifest   ← nom, couleurs, icônes de l'appli installable
│   └── sw.js                  ← cache hors-ligne du site
├── android/                   ← projet Android (généré, peu de raisons d'y toucher)
├── .github/workflows/         ← construction automatique de l'APK et du site sur GitHub
├── capacitor.config.json      ← nom et identifiant de l'application Android
└── package.json
```

---

## 1. Jouer sur l'ordinateur

Le jeu doit être servi par un petit serveur web (un double-clic sur `index.html` ne suffit pas : le navigateur bloque le chargement de la voiture 3D).

- **Avec Node.js installé** : ouvrez un terminal dans le dossier du projet puis tapez `npm run site`, et allez sur http://localhost:8080
- **Avec Python** : dans le dossier `web`, tapez `python -m http.server 8080`
- **Avec VS Code** : installez l'extension « Live Server », clic droit sur `web/index.html` → *Open with Live Server*.

---

## 2. Mettre le site en ligne

### Méthode la plus simple (2 minutes, sans rien installer)
1. Allez sur **https://app.netlify.com/drop**
2. Glissez-déposez le **dossier `web`** dans la page.
3. Netlify donne une adresse du type `https://xxxx.netlify.app` : c'est votre site. Créez un compte gratuit pour le garder en ligne et choisir un nom.

Pour mettre à jour : dans Netlify, onglet *Deploys*, re-glissez le dossier `web`.

### Avec GitHub (le site ET l'APK se construisent tout seuls)
Voir la section 3, méthode A : le même envoi met le site sur `https://VOTRE-NOM.github.io/turbo-islands/`.

> À chaque nouvelle version mise en ligne, changez `VERSION` en haut de `web/sw.js`
> (ex. `turbo-islands-2`), sinon les téléphones gardent l'ancienne version en cache.

---

## 3. Obtenir l'application Android (.apk)

### Méthode A — GitHub construit l'APK pour vous (recommandée, gratuite)
1. Créez un compte sur https://github.com puis un nouveau dépôt nommé `turbo-islands` (bouton **New**).
2. Sur la page du dépôt : **Add file → Upload files**, glissez **tout le contenu** du dossier `turbo-canyon-projet`
   (y compris le dossier caché `.github` : sur Mac, `Cmd+Maj+.` pour l'afficher ; sur Windows, *Affichage → Éléments masqués*),
   puis **Commit changes**.
   *(Plus confortable : l'application gratuite **GitHub Desktop**, qui envoie tout le dossier d'un coup.)*
3. Dans le dépôt : **Settings → Pages → Source : GitHub Actions** (pour le site).
4. Onglet **Actions** : la construction « Construire le jeu » démarre (5 à 8 minutes).
5. Quand c'est vert : page d'accueil du dépôt → **Releases** à droite → téléchargez **TurboIslands.apk** directement depuis le téléphone.
6. Sur le téléphone : ouvrez le fichier, autorisez « Installer des applis inconnues » pour le navigateur quand Android le demande, puis **Installer**.

Ensuite, chaque modification envoyée sur GitHub refabrique automatiquement un nouvel APK et met à jour le site.
Les nouvelles versions s'installent par-dessus l'ancienne.

### Méthode B — PWABuilder (si le site est déjà en ligne)
1. Allez sur **https://www.pwabuilder.com**, collez l'adresse de votre site, *Start*.
2. **Package for stores → Android → Generate**, téléchargez le zip : il contient un APK installable.
   (Cette appli affiche le site en ligne : il faut Internet pour la lancer la première fois.)

### Méthode C — Android Studio (sur votre ordinateur)
1. Installez Node.js et Android Studio.
2. Dans le dossier du projet : `npm install` puis `npx cap sync android` puis `npx cap open android`.
3. Dans Android Studio : **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
   On peut aussi brancher le téléphone en USB et appuyer sur ▶ pour l'installer directement.

> L'APK contient tout le jeu : il démarre même sans Internet (en solo).
> Le mode en ligne à deux demande Internet. Cet APK est fait pour vous et votre famille :
> pour le Google Play Store, il faudra une clé de signature personnelle (je peux vous guider le moment venu).

---

## 4. Jouer à deux en ligne

Chaque joueur ouvre le jeu (site ou appli), tape **le même « Code de la partie »** dans le menu (ex. `famille`), puis JOUER.
Le premier arrivé sert de relais ; s'il quitte, un autre prend le relais automatiquement.
On se retrouve dans le monde ; le match démarre quand vous entrez dans le même stade.

La connexion passe par le service gratuit PeerJS (WebRTC, de téléphone à téléphone). Certains réseaux d'entreprise ou
d'école bloquent ce type de connexion ; en 4G/5G ou sur une box classique, ça fonctionne.

---

## 5. Modifier le jeu vous-même

Tout se passe dans **`web/index.html`**. Ouvrez-le avec un éditeur de code (VS Code, gratuit) et utilisez
**Ctrl+F** pour trouver les repères ci-dessous (les titres de section sont écrits `/* ---------- titre ---------- */`).
Après chaque changement : enregistrez, rechargez la page, testez. Gardez une copie du fichier avant les gros changements.

| Je veux changer… | Cherchez | Ce qu'on peut modifier |
|---|---|---|
| Couleurs des voitures | `const PAINTS=` | La liste de couleurs (`'#ff6a13'` = orange…) |
| Taille du terrain, des buts, des murs | `constantes du monde` | `L` = demi-longueur du terrain, `W` = demi-largeur, `GW`/`GH` = largeur/hauteur des buts, `WALLH` = hauteur des murs, `BR` = taille du ballon |
| Gravité | `G_CAR=` / `G_BALL=` | Plus petit = on vole plus longtemps |
| Accélération et vitesse | `function carStep` | `th*24` = accélération, `s<32` = vitesse max sans turbo |
| Emplacement des stades | `const STADIUMS=` | Coordonnées `x`, `z` de chacun des 10 stades |
| Les lacs | `const LAKES=` | Position, rayon `r`, hauteur de l'eau `y` |
| La ville | `const TOWN=` | Position et taille de Turbo City |
| Les loopings | `const LOOPS=` | `[numéro de route, position sur la route 0→1]` |
| Les gadgets | `const GADGETS=` | Noms et `GCD` = temps de recharge en secondes |
| Le bot | `function botInput` | Son comportement en match |
| Le ciel, la lumière, le brouillard | `rendu` | `FogExp2` = densité de la brume |
| Les textes du menu | `menu` et le HTML tout en haut du fichier | Titres, boutons |

**Astuces**
- Si l'écran reste noir après une modification, ouvrez la console du navigateur (**F12** → *Console*) : l'erreur et le numéro de ligne s'y affichent.
- Pour mettre à jour l'appli Android après vos changements : renvoyez les fichiers sur GitHub (méthode A), ou refaites `npx cap sync android` puis *Build APK* (méthode C).
- Vous pouvez toujours me renvoyer `index.html` modifié avec ce que vous voulez ajouter : je repars de votre version.

---

## Crédits et licences
- Moteur 3D : three.js (licence MIT) — `web/vendor/three/LICENSE`
- Multijoueur : PeerJS (licence MIT)
- Polices : Russo One et Exo 2 (SIL Open Font License)
- Application Android : Capacitor (licence MIT)
- Les crédits du modèle de voiture et des textures sont affichés en bas du menu du jeu.

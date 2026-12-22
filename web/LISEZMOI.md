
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

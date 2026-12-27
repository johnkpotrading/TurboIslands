/* ==========================================================================
   CATALOGUE — tous les objets du jeu (voitures, peintures, stickers, roues, ballons,
   stades, boosts, klaxons, décorations, explosions de but, avatars, bannières, titres).
   Les premiers numéros de chaque famille sont ceux des anciennes versions : la
   progression des joueurs est conservée. On ajoute toujours les nouveautés À LA FIN.
   ========================================================================== */
/* raretés : nom, couleur, prix de base en pièces */
export const RAR=[['Commun','#9fb0c4',150],['Peu commun','#45d06f',350],['Rare','#3b95ff',800],['Épique','#b45cff',1900],['Légendaire','#ffb52a',4500],['Unique','#ff4470',0]];
const EUR=['0,99 €','1,99 €','2,99 €','4,99 €','6,99 €','9,99 €'];
/* petit tirage régulier (toujours le même résultat) */
export const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

/* ---------- voitures : 12 carrosseries, 5 éditions ---------- */
export const CORPS=['Rallye','Buggy','Bolide','Monster','Mini','Muscle','Formule','Tank','Fusée','Baroudeur','Lame','Fourgon'];
const EDI=[['',0],['GT',1],['Nuit',2],['Or 24 carats',4],['Cosmos',5]];
const car=CORPS.map((n,b)=>({n,b,ed:0,r:[0,0,2,2,1,1,3,2,4,2,3,1][b]}));
for(const ed of [1,2,3,4])CORPS.forEach((n,b)=>car.push({n:n+' '+EDI[ed][0],b,ed,r:ed===4||(ed===3&&b%3===2)?5:Math.min(4,[0,2,3,4][ed]+(b%4===2?1:0))}));

/* ---------- peintures : finition, couleur A, couleur B ---------- */
export const FINI=['Brillant','Métallisé','Mat','Nacré','Chrome','Néon','Carbone','Galaxie','Lave','Arc-en-ciel','Glace','Velours'];
const pnt=[['Orange feu','#ff6a13'],['Bleu azur','#1d7dff'],['Rouge course','#e8203a'],['Vert pomme','#9be22d'],['Violet','#8a3cff'],['Blanc crème','#f4f1ea'],['Jaune soleil','#ffcc00'],['Turquoise','#16c7b5']].map(([n,a])=>({n,f:0,a,b:a,r:0}));
for(const [n,a] of [['Noir piano','#0b0c10'],['Gris orage','#5b6573'],['Rose bonbon','#ff5fa8'],['Bleu nuit','#0c2a6e'],['Vert forêt','#0f5a33'],['Bordeaux','#6d0f22'],['Chocolat','#4b2a18'],['Sable','#cdb083'],['Lavande','#b79cff'],['Corail','#ff6f5e'],['Menthe','#7be8c0'],['Citron vert','#cbff3a']])pnt.push({n,f:0,a,b:a,r:0});
for(const [n,a] of [['Argent','#c3cad3'],['Bronze','#a8672f'],['Cuivre','#d06b3a'],['Acier bleu','#4f86c4'],['Rubis','#c1102f'],['Émeraude','#0d9b58'],['Saphir','#1547d6'],['Améthyste','#7a2ed0'],['Champagne','#e3c48f'],['Titane','#7d858e'],['Fuchsia','#e01c8c'],['Pétrole','#0c6b7a'],['Olive','#6d7a24'],['Orange brûlé','#d8560a']])pnt.push({n:n+' métallisé',f:1,a,b:a,r:1});
for(const [n,a] of [['Noir','#15161a'],['Gris béton','#80858c'],['Rouge','#b81826'],['Bleu','#1c4fb8'],['Vert militaire','#48542c'],['Jaune','#e3b310'],['Blanc','#e6e6e4'],['Violet','#5c2fa8'],['Rose','#e0709c'],['Turquoise','#1c9c94'],['Orange','#e2641a'],['Désert','#b99a68']])pnt.push({n:n+' mat',f:2,a,b:a,r:1});
for(const [n,a,b] of [['Caméléon','#1fd08a','#7a2ee6'],['Coucher de soleil','#ff8a1e','#e01c8c'],['Sirène','#18d0e0','#2a4bff'],['Aurore','#5cff9a','#3a6bff'],['Flamme bleue','#2a6bff','#ff4a2a'],['Rose des sables','#ffb38a','#c04ad0'],['Scarabée','#0fa060','#c89a10'],['Toxine','#c8ff1e','#0aa04a'],['Prune dorée','#6a1a8c','#ffb52a'],['Glacier','#dff6ff','#3a8cff'],['Dragon rouge','#ff2a1a','#5a0a30'],['Paon','#0a8c9c','#5a2ad8']])pnt.push({n:n+' nacré',f:3,a,b,r:2});
for(const [n,a] of [['Chrome miroir','#eef2f6'],['Chrome or','#ffc23a'],['Chrome rose','#ff9ab8'],['Chrome bleu','#5aa8ff'],['Chrome vert','#5ae08a'],['Chrome noir','#3a3f48'],['Chrome rouge','#ff4a4a'],['Chrome violet','#b07aff']])pnt.push({n,f:4,a,b:a,r:3});
for(const [n,a,b] of [['Néon cyan','#0a1018','#19e6ff'],['Néon magenta','#12081a','#ff2ad0'],['Néon vert','#08120a','#5dff2a'],['Néon orange','#140a06','#ff7a1a'],['Néon violet','#0c0818','#9a4cff'],['Néon jaune','#12100a','#ffe22a'],['Néon rouge','#140608','#ff2a3a'],['Néon blanc','#0c0e12','#dff2ff']])pnt.push({n,f:5,a,b,r:3});
for(const [n,f,a,b,r] of [['Carbone brut',6,'#1a1c20','#3a3f46',2],['Carbone rouge',6,'#5a0a12','#a01828',3],['Carbone bleu',6,'#0a1e4a','#1c4aa0',3],['Carbone or',6,'#5a3c0a','#c89a30',4],['Glace vive',10,'#bfeaff','#3aa8ff',3],['Cristal rose',10,'#ffd0ee','#ff5ac8',4],['Velours rouge',11,'#7a0a1c','#ff5a6a',2],['Velours bleu',11,'#0a1c6a','#5a8cff',2],['Velours vert',11,'#0a4a24','#5affa0',2],
  ['Galaxie violette',7,'#2a0a5a','#ff4ad8',5],['Galaxie bleue',7,'#04123a','#3ad8ff',4],['Galaxie dorée',7,'#2a1604','#ffb52a',5],['Nébuleuse verte',7,'#04241a','#4affa0',4],['Lave en fusion',8,'#160a08','#ff5a0a',4],['Lave bleue',8,'#060a16','#2a9aff',5],['Lave toxique',8,'#08120a','#7aff1a',4],['Lave royale',8,'#10061a','#c84aff',5],['Arc-en-ciel vivant',9,'#ff3030','#3030ff',5],['Arc-en-ciel pastel',9,'#ffc0c0','#c0c0ff',4],['Soleil pulsar',8,'#2a1000','#ffd23a',5]])pnt.push({n,f,a,b,r});

/* ---------- stickers : 14 autocollants + 22 habillages complets x 6 palettes ---------- */
const STK0=['Aucun','Flammes','Éclair','Damier','Étoiles','Numéro 7','Cœurs','Smiley','Tigre','Galaxie','Arc-en-ciel','Pirate','Camouflage','Trésor'];
export const MOTIFS=['Brasier','Vagues','Zébrures','Léopard','Circuit','Ruche','Foudre','Origami','Confettis','Damier fondu','Tribal','Écailles','Peinture fraîche','Pixels','Comètes','Tourbillon','Rayons','Bulles','Toile','Ailes','Montagnes','Bandes de course'];
export const PALS=[['feu','#ff2a10','#ff9a1a','#ffe23a'],['océan','#0a3cff','#18b4ff','#c8f6ff'],['toxique','#0a7a2a','#5dff2a','#e6ff7a'],['néon','#ff2ad0','#7a2aff','#2af0ff'],['doré','#8a5200','#ffb52a','#fff2b8'],['fantôme','#23262c','#8a94a2','#ffffff']];
const stk=STK0.map((n,i)=>({n,r:[0,0,0,0,0,0,1,1,1,2,2,2,1,3][i]}));
MOTIFS.forEach((m,k)=>PALS.forEach(([p],q)=>stk.push({n:m+' '+p,m:k,q,r:q===4?(k%5===1?5:4):q===3?3:q===5?2:(k+q)%3===0?2:1})));

/* ---------- roues : 10 jantes x 8 finitions (+ les 11 d'origine) ---------- */
const WH0=[['Standard','#c4c9d1','#2aa8ff'],['Chrome','#f4f6fa','#ffffff'],['Or','#ffcc3a','#ffb000'],['Néon rose','#ff6ad5','#ff2aa8'],['Feu','#ff5a1a','#ff2a00'],['Noir mat','#2a2a2e','#444444'],['Vert acide','#8dff3a','#4dff00'],['Glace','#bff4ff','#6fe3ff'],['Lave','#3a1208','#ff4a00'],['Galaxie','#3a1b8a','#c84bff'],['Diamant','#e8fbff','#9ffcff']];
export const JANTES=['Origine','Étoile','Turbine','Mille rayons','Blindée','Fleur','Trident','Shuriken','Engrenage','Tornade','Couronne'];
const FJ=[['acier','#aab2bc','#2aa8ff',.95,.24,1],['noire','#17181b','#ff3a2a',.3,.55,1],['blanche','#eceff2','#19e6ff',.1,.35,1],['chrome','#f6f8fb','#ffffff',1,.05,2],['cuivre','#d07a45','#ffb060',1,.22,2],['néon','#15171c','#5dff2a',.4,.4,3],['or','#ffc53a','#fff0b0',1,.12,4],['arc-en-ciel','#2a2d34','rainbow',.6,.3,4]];
const whl=WH0.map(([n,co,l],i)=>({n,g:0,co,l,k:i===5?[.2,.7]:[.95,.2],r:[0,1,3,2,2,1,2,2,2,3,4][i]}));
JANTES.slice(1).forEach((j,g)=>FJ.forEach(([f,co,l,m,ro,r],q)=>whl.push({n:j+' '+f,g:g+1,co,l,k:[m,ro],r:q>=6&&g%4===2?5:Math.min(4,r+(g>6&&r<3?1:0))})));

/* ---------- décorations de toit ---------- */
const TOP0=['Aucun','Couronne','Cornes','Drapeau','Hélice','Licorne','Oreilles de chat','Haut-de-forme','Aileron requin','Auréole','Antenne','Mini-fusée','Œuf de dragon'];
export const TOPN=['Pizza','Ballon de foot','Trophée','Cactus','Fantôme','Soucoupe volante','Champignon','Gâteau','Sapin','Bonhomme de neige','Canard de bain','Casque viking','Planète','Volcan','Phare','Robot','Ananas','Hamburger','Dragon','Nuage'];
const top=TOP0.map((n,i)=>({n,k:i,r:[0,2,1,1,2,2,1,2,2,3,1,3,4][i]}));
TOPN.forEach((n,i)=>top.push({n,k:13+i,r:[1,1,3,1,2,3,1,2,1,1,1,2,3,3,2,3,1,1,4,2][i]}));
export const TEINTES=[['dorée','#ffbe32'],['de glace','#9fe8ff'],['néon','#ff3ad8']];
for(const [q,[t]] of TEINTES.entries())for(const k of [1,2,4,5,6,7,8,11,13,14,15,16,17,18,19,24,25,28])top.push({n:(k<13?TOP0[k]:TOPN[k-13])+' '+t,k,t:q+1,r:q===0?(k%5===1?5:4):q===1?2:3});

/* ---------- klaxons ---------- */
const HN0=['Classique','Canard','Cucaracha','Sirène','Train','Trompette','Pouet clown','Camion','Dragon','Laser','Fanfare'];
export const INSTR=['trompette','synthé','cloche','orgue','robot','flûte'];
export const MELO=['Victoire','Charge !','Jeu vidéo','Berceuse','Marche','Mystère','Samba','Galop','Fusée'];
const horn=HN0.map((n,i)=>({n,r:[0,0,1,1,1,1,1,1,2,2,3][i]}));
MELO.forEach((m,q)=>INSTR.forEach((s,k)=>horn.push({n:m+' · '+s,m:q,s:k,r:(q*2+k*3)%11===0?5:[0,1,1,2,2,1][k]+(q%4===3?1:0)})));

/* ---------- traînées de boost ---------- */
const TR0=[['Feu',null],['Glace','#3fd4ff'],['Toxique','#5dff2a'],['Violet','#a84bff'],['Or','#ffcc22'],['Rose','#ff3fb0'],['Arc-en-ciel','rainbow'],['Galaxie','galaxy']];
export const FORMES=['Étoiles','Cœurs','Bulles','Flocons','Notes','Éclairs','Confettis','Fumée','Pièces','Pixels'];
const TC=[['rouges','rouges','#ff2a2a'],['bleues','bleus','#2a8cff'],['vertes','verts','#3aff5a'],['dorées','dorés','#ffc02a'],['roses','roses','#ff5ac8'],['multicolores','multicolores','rainbow']];
const trl=TR0.map(([n,co],i)=>({n,co,t:0,r:[0,1,1,1,2,1,3,4][i]}));
FORMES.forEach((f,k)=>TC.forEach(([cf,cm,h],q)=>trl.push({n:f+' '+([1,3,5,6,9].includes(k)?cm:cf),co:h,t:k+1,r:q===5?(k%4===0?5:4):q===3?3:(k+q)%3?1:2})));

/* ---------- ballons ---------- */
const BL0=['Feu','Classique','Glace','Plage','Basket','Tennis','Disco','Planète'];
export const BALN=['Volley','Néon','Spirale','Lave','Étoilé','Citrouille','Œil','Circuit','Cristal','Trou noir'];
const BP=[['rouge','#e01c2a','#ffe8d0'],['bleu','#1450e0','#d8f0ff'],['vert','#12a040','#eaffb0'],['violet','#7a22e0','#ffc0ff'],['doré','#ffb52a','#fff6d0']];
const ball=BL0.map((n,i)=>({n,s:i,r:[0,0,0,1,1,1,3,3][i]}));
BALN.forEach((n,k)=>BP.forEach(([c,a,b],q)=>ball.push({n:n+' '+c,s:8+k,a,b,r:q===4?(k>=8?5:4):k>=7?3:(k+q)%2?2:1})));

/* ---------- stades : ambiances de terrain (type, A, B, lignes, brillance, lumière) ---------- */
const sol=[{n:'Selon le stade',sol:null,r:0}];
for(const [n,s,r] of [['Gazon classique',[0,'#46682d','#385523','#d8dcd4',0,0],0],['Gazon anglais',[1,'#4f7a35','#3a5c27','#e6eae0',0,0],0],['Gazon à cercles',[2,'#557632','#405b26','#e6e2d0',0,0],0],['Gazon diagonal',[3,'#5c7c31','#465f22','#eceada',0,0],0],['Gazon losanges',[12,'#4b6d30','#374f22','#e0e0d6',0,0],1],['Gazon vagues',[13,'#3f7f49','#2c633a','#e2ecdf',0,0],1],['Gazon étoile',[14,'#4a7030','#35541f','#f0f0e4',0,0],1],
  ['Pelouse bleue',[0,'#2456a8','#1a4286','#ffffff',0,0],1],['Pelouse rouge',[1,'#a5382c','#842a22','#ffffff',0,0],1],['Pelouse violette',[2,'#6a3a9c','#52297d','#ffe08a',0,0],2],['Pelouse rose',[13,'#d06a94','#b4547c','#ffffff',0,0],2],['Pelouse noire',[14,'#2a2d30','#1c1e20','#ffb52a',0,.25],2],['Pelouse automne',[3,'#a8742c','#8a5a20','#fff0d0',0,0],2],
  ['Parquet érable',[4,'#b3834c','#9a6c39','#fff4dc',.7,.05],1],['Parquet noyer',[4,'#6a452c','#4d2f1d','#ffd36b',.85,.2],2],['Parquet gris',[4,'#8b98a9','#66738a','#ffffff',.8,.1],2],['Parquet rouge',[4,'#a8392c','#7c241c','#ffe8c0',.85,.15],2],['Patinoire',[5,'#8db0c4','#6b94b0','#1f4f96',.8,0],2],['Patinoire rose',[5,'#c98fae','#aa6c90','#7a1450',.8,0],3],
  ['Plage de sable',[7,'#b8975c','#9b7a42','#fff6dc',0,0],1],['Dune rouge',[7,'#c4714a','#a35534','#fff0d8',0,0],2],['Neige fraîche',[7,'#aab9c8','#8fa1b3','#1f4f96',0,0],2],
  ['Marbre blanc',[10,'#b4afa4','#6f6b64','#a8701a',.9,.05],3],['Marbre noir',[10,'#3a3b40','#17181b','#ffcc4a',.95,.2],3],['Marbre vert',[10,'#3d7a5c','#1f4a36','#ffe8a8',.95,.1],3],['Échiquier',[15,'#b3aea2','#17181b','#ff5a3a',.6,.1],2],['Bonbon',[15,'#d25f96','#c995ae','#ffffff',.5,.1],2],['Piscine',[15,'#2790b4','#146a94','#ffffff',.9,.1],2],
  ['Pont d\'acier',[11,'#6f7985','#4b545f','#19e6ff',.5,.8],2],['Pont orange',[11,'#a5602a','#743f16','#ffe22a',.5,.8],3],['Néon cyan',[6,'#19e6ff','#0a1a30','#ffffff',.6,.6],3],['Néon rose',[6,'#ff2ad0','#260a30','#ffffff',.6,.6],3],['Néon vert',[6,'#5dff2a','#0a240e','#ffffff',.6,.6],3],['Néon or',[6,'#ffb52a','#2a1a06','#ffffff',.6,.6],4],
  ['Volcan',[8,'#ff5a14','#000000','#ffe0b0',.2,.5],4],['Volcan bleu',[8,'#1c8cff','#000000','#d8f0ff',.2,.5],4],['Volcan vert',[8,'#4aff2a','#000000','#eaffd8',.2,.5],5],['Galaxie',[9,'#ff4ad8','#3a6bff','#ffffff',.5,.6],5],['Voie lactée',[9,'#3ad8ff','#7a4aff','#ffffff',.5,.6],4],['Nébuleuse d\'or',[9,'#ffb52a','#ff4a2a','#fff0c0',.5,.6],5]])sol.push({n,sol:s,r});

/* ---------- explosions de but ---------- */
const CEL=[['feux','Feux d\'artifice'],['dragons','Dragons'],['ballons','Ballons d\'anniversaire'],['confettis','Confettis'],['volcan','Volcan'],['etoiles','Pluie d\'étoiles'],['oiseaux','Colombes'],['fusees','Fusées'],['arcenciel','Arc-en-ciel'],['tresor','Trésor']];
const but=[{n:'Surprise à chaque but',k:null,r:0}];CEL.forEach(([k,n],i)=>but.push({n,k,r:[1,3,1,1,2,2,2,2,3,3][i]}));CEL.forEach(([k,n],i)=>but.push({n:n+' d\'or',k,t:1,r:i%3===1?5:4}));CEL.forEach(([k,n])=>but.push({n:n+' de nuit',k,t:2,r:3}));

/* ---------- profil : avatars, bannières, titres ---------- */
const AVA=['🏎️','⚽','🔥','⭐','🐯','🦁','🐻','🦊','🐼','🐸','🐙','🦄','🐲','🦈','🦅','🐺','🤖','👽','👾','🎃','👻','💀','🧙','🦸','🥋','👨‍🚀','🏴‍☠️','👑','💎','🚀','🌋','🌈','⚡','❄️','🍕','🍩','🎮','🎸','🏆','🛸'];
const AVC=[['#ff8a2a','#c4310a'],['#3b95ff','#0b3aa0'],['#45d06f','#0b6a34'],['#b45cff','#4a1290'],['#ff5a8c','#8a0f46'],['#ffcf3a','#b06a00'],['#2ad8d0','#0a6a72'],['#8a94a2','#2c323a']];
const ava=AVA.map((e,i)=>({n:'Avatar '+(i+1),em:e,a:AVC[i%8][0],b:AVC[i%8][1],r:i<8?0:i<20?1:i<30?2:i<37?3:4}));
const BN=['Départ','Azur','Prairie','Nuit violette','Bonbon','Soleil','Lagon','Granit','Coucher de soleil','Aurore','Forêt','Volcan','Glacier','Néon','Damier','Rayures','Hexagones','Vagues','Étoiles','Éclairs','Circuit','Montagnes','Ville','Planètes','Flammes','Dragon','Pixels','Léopard','Tigre','Camouflage','Or massif','Diamant','Galaxie','Arc-en-ciel','Pirates','Royaume','Désert','Océan','Tempête','Champion'];
const ban=BN.map((n,i)=>({n:'Bannière '+n.toLowerCase(),k:i,r:i<8?0:i<18?1:i<26?2:i<33?3:i===39?5:4}));
const tit=['Pilote','Débutant','Chauffard du dimanche','As du volant','Buteur','Gardien','Renard des surfaces','Roi du salto','Casse-cou','Explorateur','Chasseur d\'anneaux','Dompteur de boost','Tornade','Fusée humaine','Maître du looping','Terreur du Knockout','Démolisseur','Acrobate','Capitaine','Star du dôme','Héros de l\'île','Légende du stade','Pirate de la route','Chevalier du royaume','Roi des neiges','Prince du désert','Magicien du ballon','Champion','Champion du monde','Invincible'].map((n,i)=>({n,r:i<4?0:i<12?1:i<19?2:i<25?3:i<29?4:5}));

/* ---------- boosts ×2 / ×3 (consommables), gadgets ---------- */
const bst=[['Boost ×2 · 3 utilisations',3,0,120,0],['Boost ×2 · 10 utilisations',10,0,350,1],['Boost ×2 · 30 utilisations',30,0,900,2],['Boost ×3 · 3 utilisations',0,3,260,1],['Boost ×3 · 10 utilisations',0,10,750,2],['Boost ×3 · 30 utilisations',0,30,2000,3],['Coffre mixte · 15 ×2 et 15 ×3',15,15,1400,3],['Méga réserve · 60 ×2 et 60 ×3',60,60,0,5]].map(([n,b2,b3,p,r])=>({n,b2,b3,p,r}));
const gad=['Rampe','Grappin','Aimant','Canon à eau','Bouclier','Sans gadget'].map((n,i)=>({n,r:[0,1,1,2,0,0][i],p:i===5?0:undefined}));

/* ---------- assemblage ---------- */
const M={car:2.4,pnt:.8,stk:.8,whl:1,top:1,horn:.7,trl:1,ball:1,sol:1.3,but:1.3,ban:.5,ava:.5,tit:.4,bst:1,gad:1};
export const CATS={car:['Voitures','🏎️',car],pnt:['Peintures','🎨',pnt],stk:['Stickers','🏷️',stk],whl:['Roues','🔘',whl],top:['Décorations','👑',top],trl:['Traînées','☄️',trl],bst:['Boost ×2 ×3','⚡',bst],ball:['Ballons','⚽',ball],sol:['Stades','🏟️',sol],but:['Explosions','🎆',but],horn:['Klaxons','📯',horn],gad:['Gadgets','🔧',gad],ava:['Avatars','🙂',ava],ban:['Bannières','🖼️',ban],tit:['Titres','🏅',tit]};
/* objets impossibles à acheter : quêtes et îles secrètes */
export const EXCL={'car:8':'Île secrète','stk:13':'Quête','top:12':'Quête','whl:10':'Île secrète','trl:7':'Île secrète','trl:6':'Quête'};
let nb=0;for(const c in CATS)CATS[c][2].forEach((o,i)=>{o.c=c;o.i=i;o.id=c+':'+i;nb++;if(EXCL[o.id]){o.x=EXCL[o.id];o.r=4;return}
  if(o.r>=5){o.eur=EUR[Math.min(5,(c==='car'?3:c==='tit'||c==='ban'?0:1)+(i%3))];o.p=0}else if(o.p===undefined)o.p=o.r===0&&((c!=='car'&&c!=='gad'&&c!=='tit'&&i===0)||(c==='car'&&i===0)||(c==='tit'&&i===0))?0:Math.round(RAR[o.r][2]*(M[c]||1)/10)*10});
export const NB=nb;
export const objet=(c,i)=>CATS[c]&&CATS[c][2][i];
/* objets offerts au départ */
export const DEPART={car:[0],pnt:[0,1,2,3,4,5,6,7],stk:[0],top:[0],whl:[0],horn:[0],ball:[0,1,2],gad:[0,4,5],trl:[0],sol:[0],but:[0],ava:[0,1,2,3],ban:[0,1],tit:[0,1]};

/* boutique du jour : 6 objets à la une avec remise, les mêmes pour tout le monde */
export function duJour(j){const R=rng(j*7919+13),out=[],vu=new Set(),cs=['car','stk','whl','ball','sol','trl','top','pnt','but','horn'];let k=0;while(out.length<6&&k++<500){const c=out.length===0?'car':cs[(R()*cs.length)|0],L=CATS[c][2],o=L[(R()*L.length)|0];if(!o.p||o.x||vu.has(o.id)||(out.length<3&&o.r<2))continue;if(out.filter(q=>q.o.c===c).length>1)continue;vu.add(o.id);out.push({o,rem:[.2,.25,.3,.4][(R()*4)|0]})}return out}
/* deux objets uniques présentés chaque semaine */
export function uniques(s){const R=rng(s*104729+7),L=[];for(const c in CATS)for(const o of CATS[c][2])if(o.eur&&c!=='tit'&&c!=='ban')L.push(o);const out=[];while(out.length<4&&L.length){out.push(L.splice((R()*L.length)|0,1)[0])}return out}

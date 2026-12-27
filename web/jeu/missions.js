/* ==========================================================================
   MISSIONS — 3 missions par jour, 4 par semaine, et une carrière en paliers.
   Récompenses : pièces, XP et objets de la boutique. Tout est gardé sur l'appareil.
   ========================================================================== */
import {CATS,rng} from './catalogue.js';
/* compteur, texte ({n} = objectif), objectif du jour, de la semaine, pièces */
const DEF=[['but','Marque {n} buts',2,14,120],['victoire','Gagne {n} match(s)',1,5,150],['match','Joue {n} matchs',2,9,100],['touche','Touche le ballon {n} fois',20,150,90],['ko','Fais exploser ou éjecte {n} voitures en Knockout',2,12,140],['anneau','Passe dans {n} anneaux d\'or',3,14,110],['orbe','Ramasse {n} orbes de boost',6,40,80],['salto','Fais {n} saltos',10,70,80],['km','Roule {n} km',4,30,90],['boost','Utilise le boost pendant {n} secondes',60,400,80],
  ['portail','Traverse {n} portails magiques',2,10,90],['looping','Réussis {n} loopings',2,12,110],['stade','Entre dans {n} stades différents',2,8,120],['quete','Trouve {n} objet(s) caché(s)',1,6,130],['turbo','Roule sur {n} flèches de vitesse',8,50,70],['klaxon','Klaxonne {n} fois',10,60,50],['air','Reste {n} secondes en l\'air',30,200,90],['ile','Visite {n} île(s) céleste(s)',1,4,120],['special','Joue {n} match(s) dans un mode spécial',1,6,130],['super','Utilise {n} boost(s) ×2 ou ×3',1,8,120]];
const PLUS={survol:'Survole le vide {n} fois dans l\'Espace',carte:'Visite {n} cartes différentes',tunnel:'Traverse {n} tunnels secrets',toit:'Joue {n} match(s) sur le toit du gratte-ciel',equipe:'Fais {n} mission(s) avec ton équipe',tournoi:'Joue {n} tournoi(s)',coupe:'Gagne {n} tournoi(s)'};
const NOM=Object.assign(Object.fromEntries(DEF.map(d=>[d[0],d[1]])),PLUS);
/* carrière : paliers et objets offerts */
const CAR=[['but',[5,25,75,200,500],['ball:10','stk:27','but:3','ball:40','car:23']],['victoire',[3,15,50,120,300],['whl:14','car:9','sol:14','top:15','car:26']],['match',[5,30,100,250],['stk:21','trl:12','top:20','sol:32']],['ko',[5,30,100,250],['trl:14','top:14','stk:51','pnt:75']],['touche',[100,600,2500],['ball:13','stk:33','ball:27']],['km',[10,60,200,600],['whl:22','pnt:36','whl:37','car:10']],['anneau',[8,40,120],['top:16','trl:17','whl:42']],['orbe',[20,100,300],['stk:20','trl:23','pnt:62']],['salto',[25,200,800],['horn:14','stk:39','top:29']],['looping',[5,40,150],['trl:33','stk:57','sol:27']],
  ['portail',[5,30,100],['horn:20','ball:21','trl:44']],['quete',[5,20,44],['top:13','ball:30','top:31']],['ile',[1,6,13],['stk:45','pnt:58','sol:37']],['stade',[4,10],['sol:8','sol:20']],['special',[3,20,80],['ball:16','whl:30','but:15']],['super',[3,25,100],['trl:27','pnt:67','stk:69']],['boost',[120,1500,6000],['trl:9','trl:38','pnt:79']],['air',[60,600,2500],['horn:26','top:27','car:11']],['carte',[2,3],['stk:12','ball:33']],['survol',[10,60,250],['trl:19','top:18','pnt:70']],['tunnel',[2,12,40],['horn:22','whl:27','stk:48']],['toit',[1,10],['whl:39','sol:30']],['equipe',[1,10,40],['ball:19','top:24','car:17']],['tournoi',[1,8,30],['stk:36','sol:25','trl:41']],['coupe',[1,5,15],['ball:35','but:9','car:29']]];
export function creerMissions(PROG,cb){
  const D=()=>{const d=new Date();return Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5)},S=j=>Math.floor((j+3)/7);
  const st=PROG.stats||(PROG.stats={}),mi=PROG.mis||(PROG.mis={});mi.ok=mi.ok||{};
  const tire=(g,n,s)=>{const R=rng(g*2654435+s),L=DEF.map((_,i)=>i),o=[];while(o.length<n)o.push(L.splice((R()*L.length)|0,1)[0]);return o};
  function renouvelle(){const j=D(),s=S(j);if(mi.j!==j){mi.j=j;mi.jl=tire(j,3,11);mi.jb=mi.jl.map(i=>st[DEF[i][0]]||0);for(const k in mi.ok)if(k[0]==='j')delete mi.ok[k];if(PROG.vus)PROG.vus.sj=[]}if(mi.s!==s){mi.s=s;mi.sl=tire(s,4,97);mi.sb=mi.sl.map(i=>st[DEF[i][0]]||0);for(const k in mi.ok)if(k[0]==='s')delete mi.ok[k]}}
  const T=(k,n)=>NOM[k].replace('{n}',n.toLocaleString('fr-FR')).replace(/\(s\)/g,n>1?'s':'').replace(/(\d) secondes/,'$1 secondes');
  /* objet offert ; s'il est réservé (argent réel ou quête), on prend le suivant de la même famille */
  const obj=id=>{let [c,i]=id.split(':');i=+i;const L=CATS[c][2];for(let k=0;k<L.length;k++){const o=L[(i+k)%L.length];if(o.p&&!o.x&&!o.eur)return o}return L[i]};
  function liste(){renouvelle();const L=[];
    mi.jl.forEach((i,q)=>{const d=DEF[i],n=d[2];L.push({id:'j'+q,g:'Aujourd\'hui',k:d[0],t:T(d[0],n),n,v:Math.min(n,Math.floor((st[d[0]]||0)-mi.jb[q])),p:d[4],x:60})});
    mi.sl.forEach((i,q)=>{const d=DEF[i],n=d[3],R=rng(mi.s*31+q),cs=['stk','whl','ball','trl','top','pnt','sol','horn'],c=cs[(R()*cs.length)|0],P=CATS[c][2].filter(o=>o.p&&!o.x&&(o.r===1||o.r===2));L.push({id:'s'+q,g:'Cette semaine',k:d[0],t:T(d[0],n),n,v:Math.min(n,Math.floor((st[d[0]]||0)-mi.sb[q])),p:d[4]*3,x:250,o:q%2?null:P[(R()*P.length)|0]})});
    for(const [k,P,G] of CAR){let e=P.findIndex((_,q)=>!mi.ok['c'+k+q]);if(e<0)continue;const n=P[e];L.push({id:'c'+k+e,g:'Carrière',k,t:T(k,n),n,v:Math.min(n,Math.floor(st[k]||0)),p:100+e*200,x:80+e*160,o:obj(G[e]),e:e+1,ne:P.length})}
    for(const m of L){m.fait=m.v>=m.n;m.pris=!!mi.ok[m.id]}return L}
  let vus=new Set();
  return {liste,stat(k,n=1){st[k]=(st[k]||0)+n;/* prévient une seule fois quand une mission est prête */
      if(Number.isInteger(n)||Math.random()<.02)for(const m of liste())if(m.k===k&&m.fait&&!m.pris&&!vus.has(m.id)){vus.add(m.id);cb.prete(m)}},
    /* une seule fois dans la vie (cartes visitées…) */
    distinctVie(k,v){const s=PROG.vie||(PROG.vie={}),a=s[k]||(s[k]=[]);if(!a.includes(v)){a.push(v);this.stat(k)}},
    distinct(k,v){const s=PROG.dist||(PROG.dist={}),j=mi.j;const a=s[k]||(s[k]={j:0,l:[]});if(a.j!==j){a.j=j;a.l=[]}if(!a.l.includes(v)){a.l.push(v);this.stat(k)}},
    prendre(id){const m=liste().find(q=>q.id===id);if(!m||!m.fait||m.pris)return null;mi.ok[id]=1;cb.gagne(m);return m},
    pretes(){return liste().filter(m=>m.fait&&!m.pris).length},reste(){const d=new Date();return (24-d.getHours())+' h'}}}

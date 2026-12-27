/* ==========================================================================
   CARTE ESPACE — quatre mondes flottants (Lune, Mars, Glace, Nébuleuse) reliés par des
   routes de lumière au-dessus d'une mer de nébuleuse, une station centrale, 4 villes,
   8 stades (fusée, satellite, planète, soucoupe, étoile, cratère, comète, parabole).
   ========================================================================== */
import * as THREE from 'three';
import {Rubans,Murs,Modeles,courbe,lerp,clamp,smooth,tirage} from './commun.js';
import {decorEspace} from './espace_decor.js';

export const VIDE=-150,HY=30;
/* k : 0 Lune, 1 Mars, 2 Glace, 3 Nébuleuse ; sx, sz : côté de la carte */
export const MONDES=[{k:0,n:'Lune',sx:-1,sz:-1},{k:1,n:'Mars',sx:1,sz:-1},{k:2,n:'Glace',sx:-1,sz:1},{k:3,n:'Nébuleuse',sx:1,sz:1}].map(m=>({...m,x:780*m.sx,z:780*m.sz,R:505}));
export const NEON=['#7fe9ff','#ff8a2a','#4aa8ff','#e04dff'];

export function carteEspace({fbm,hash,padSD}){
  const R=new Rubans(),M=new Murs();
  const VN=['Luna City','Port Mars','Cristallia','Néo Nébula'];
  const VILLES=MONDES.map((m,i)=>({x:640*m.sx,z:640*m.sz,hx:104,hz:92,y:HY+[2,6,4,3][i],name:VN[i],k:i}));
  /* stades : dans le vide (v:1) ou posés sur un monde */
  const STADIUMS=[
    {x:0,z:-800,v:1,b:'Orbite nord',n:'Station Orbitale',m:'or',dome:1,hab:'satellite',sol:[4,'#7f93b8','#56678c','#8ff0ff',.85,.30]},
    {x:800,z:0,v:1,b:'Orbite est',n:'Planète aux Anneaux',m:'geant',dome:1,hab:'planete',sol:[9,'#ff9a5a','#7a4cff','#ffe2b0',.8,.40]},
    {x:0,z:800,v:1,b:'Orbite sud',n:'Soucoupe Zorg',m:'gadgets',dome:1,hab:'soucoupe',sol:[6,'#37ff9a','#0a1f1a','#a8ffd8',.8,.55]},
    {x:-800,z:0,v:1,b:'Orbite ouest',n:'Étoile Polaire',m:'turbo',hab:'etoile',sol:[14,'#d8a63a','#9c6f1e','#fff3cf',.55,.10]},
    {x:-930,z:-930,b:'Lune',n:'Cratère de la Lune',m:'lune',hab:'cratere',ref:1,sol:[13,'#a5a7ad','#83868e','#ffffff',0,0]},
    {x:930,z:-930,b:'Mars',n:'Fusée Titan',m:'standard',dome:1,hab:'fusee',sol:[11,'#a9b4c4','#7c8798','#ff8a3a',.8,.22]},
    {x:-930,z:930,b:'Glace',n:'Comète de Glace',m:'hockey',dome:1,hab:'comete',sol:[5,'#bfe2f2','#93c4dc','#1f5fc8',.85,.08]},
    {x:930,z:930,b:'Nébuleuse',n:'La Parabole',m:'doubles',hab:'parabole',sol:[2,'#5b4a9a','#3f3478','#8ff6ff',.35,.18]}];
  STADIUMS.forEach(s=>{s.y0=s.v?HY:HY+4});
  /* ---- routes au sol : même plan pour les quatre mondes, retourné et légèrement varié ---- */
  const PATHS=[],SPURS=[],BOUCLES=[],J=(k,i)=>(hash(k*31+7,i*17+3)-.5)*2;
  for(const m of MONDES){const P=(...a)=>a.map(([x,z,v=0],i)=>[(x+J(m.k+i,x)*v)*m.sx,(z+J(m.k+i+9,z)*v)*m.sz]),A=(...a)=>{const p=P(...a);p.t='a';p.k=m.k;PATHS.push(p);return PATHS.length-1};
    A([300,800],[395,790,10],[500,745,10],[560,700]);A([800,300],[790,395,10],[748,500,10],[720,580]);A([424,424],[495,502,8],[560,580]);
    A([720,700],[800,742,8],[878,776,6],[930,806],[930,838]);const e=A([560,700],[472,835,16],[500,1008,18],[638,1132,16],[800,1172,14],[930,1130]);A([930,1130],[930,1030]);
    const g=A([720,580],[850,516,14],[1006,540,16],[1130,664,16],[1186,822,12],[1140,962,10],[1052,1086,8],[930,1130]);BOUCLES.push([e,m.k%2?.56:.34],[g,m.k%2?.36:.52]);
    for(const x of [560,640,720])A([x,554],[x,726]);for(const z of [580,640,700])A([538,z],[742,z])}
  /* passages secrets : trous de ver cachés au bout de petites pistes, reliés deux par deux */
  const S=(m,a,nom)=>{const q=a.map(([x,z])=>[x*MONDES[m].sx,z*MONDES[m].sz]);q.t='d';q.nom=nom;SPURS.push(q)};
  S(0,[[1006,540],[1050,470],[1090,424]],'Lune');S(3,[[1006,540],[1050,470],[1090,424]],'Nébuleuse');
  S(1,[[500,1008],[430,1052],[392,1092]],'Mars');S(2,[[500,1008],[430,1052],[392,1092]],'Glace');
  /* ---- relief ---- */
  const CR=[];{const r=tirage(77);let k=0;while(CR.length<58&&k++<4000){const a=r()*6.283,d=Math.sqrt(r())*500,x=-780+Math.cos(a)*d,z=-780+Math.sin(a)*d,q=16+56*r()**2.4;if(CR.some(c=>Math.hypot(c.x-x,c.z-z)<(c.r+q)*.9))continue;CR.push({x,z,r:q,p:Math.min(15,q*.30)})}}
  const ANC=[];for(const m of MONDES)for(const [x,z] of [[300,800],[800,300],[424,424]])ANC.push([x*m.sx,z*m.sz]);
  const qui=(x,z)=>x<0?(z<0?0:2):(z<0?1:3);
  /* distance signée au bord d'un monde (négative dedans) */
  const bord=(x,z)=>{const m=MONDES[qui(x,z)];return Math.hypot(x-m.x,z-m.z)+(fbm(x*.0052+m.k*9,z*.0052,4)-.5)*150+(fbm(x*.027,z*.027+m.k,3)-.5)*26-m.R};
  const relief=(x,z)=>{const k=qui(x,z),m=MONDES[k];if(Math.hypot(x-m.x,z-m.z)>640)return [VIDE,0];const b=bord(x,z);let lm=smooth(12,-12,b);for(const a of ANC){const d=Math.hypot(x-a[0],z-a[1]);if(d<48)lm=Math.max(lm,smooth(46,30,d))}
    if(lm<=0)return [VIDE,0];const ext=(Math.abs(x)+Math.abs(z))/1560,dv=smooth(-10,-130,b),ex=smooth(.92,1.34,ext)*dv;let h;
    if(k===0){h=34+(fbm(x*.0042,z*.0042,4)-.45)*44+(fbm(x*.05,z*.05,2)-.5)*1.8;for(const c of CR){const d=Math.hypot(x-c.x,z-c.z)/c.r;if(d<1.75){const w=1+(fbm(x*.06,z*.06,2)-.5)*.12,t=d*w;h+=(t<1?-c.p*(1-t*t*t):0)+c.p*.36*Math.exp(-(((t-1.03)*4.4)**2))}}const r=1-Math.abs(fbm(x*.0085+7,z*.0085,4)*2-1);h+=ex*r*r*78}
    else if(k===1){let q=(fbm(x*.0036+20,z*.0036,4)-.44)*190;const f=q/15,n=Math.floor(f);q=(n+smooth(.66,1,f-n))*15;h=Math.max(28,38+q)+(fbm(x*.03,z*.03,3)-.5)*5+(1-dv)*6;const c=fbm(x*.0062+3,z*.0062,3);h+=smooth(.60,.655,c)*46*dv;h+=Math.sin((x*.8+z*.35)*.115+fbm(x*.02,z*.02,2)*7)*.55*smooth(40,32,h)}
    else if(k===2){h=36+(fbm(x*.0038+5,z*.0038,4)-.45)*40;const r=1-Math.abs(fbm(x*.0070+2,z*.0070,5)*2-1),r2=1-Math.abs(fbm(x*.018+4,z*.018,3)*2-1);h+=(ex*.85+.15*dv)*r*r*118+ex*r2*r2*20;h=Math.max(h,31+(fbm(x*.02,z*.02,2)-.5)*2.4)}
    else{h=37+(fbm(x*.0044+12,z*.0044,4)-.45)*62;const f=h/6.5,n=Math.floor(f);h=lerp(h,(n+smooth(.55,1,f-n))*6.5,.8);h+=(fbm(x*.045,z*.045,2)-.5)*2+ex*34*smooth(.42,.7,fbm(x*.0075,z*.0075+8,3))}
    /* les bords plongent dans la nébuleuse, avec quelques crêtes */
    h+=smooth(-46,-14,b)*smooth(6,-12,b)*(fbm(x*.02+4,z*.02,3)-.38)*26;return [lerp(VIDE,h,lm),lm]};
  /* plateformes du vide : relief plat et invisible sous les constructions */
  const VS=STADIUMS.filter(s=>s.v),plat=(x,z)=>{const r=Math.hypot(x,z);let d=r-154;for(const s of VS)d=Math.min(d,padSD(x-s.x,z-s.z)-9);return d};
  const apres=(x,z,h)=>{const d=plat(x,z);return d<0?HY:d<6?lerp(HY,h,d/6):h};
  return {id:1,n:'Espace',R,M,VILLES,STADIUMS,LAKES:[],PATHS,SPURS,BOUCLES,HUB:{x:0,z:92},ILES:[[-240,150,-330,24],[330,170,-250,22],[-420,190,120,26],[430,165,190,24],[-90,205,470,22],[1250,190,-140,24],[-1240,180,250,24],[160,235,-560,20]],
    relief,apres,bord,plat,qui,route:6,vide:-34,grav:.80,vol:32,chute:'Tu es tombé dans la nébuleuse ! Retour sur la piste',
    TITREQ:'Quêtes de l\'Espace',CONSEIL:'🛸 Garde A appuyé en l\'air pour survoler le vide (30 m)',terre:(()=>{const C=['#8c8f98','#b8622c','#dcecf6','#7a55b0'].map(q=>{const v=parseInt(q.slice(1),16),f=x=>Math.pow(x/255,2.2);return {r:f(v>>16&255),g:f(v>>8&255),b:f(v&255)}});return (x,z)=>C[x<0?(z<0?0:2):(z<0?1:3)]})(),SECRET:'Astéroïdes secrets',SECRET1:'Astéroïde',ICO:'☄️',NIVEAUX:[2,3,4,6,8,10,13,16],
    QUETES:[{id:'e_cle',g:'cle',n:'Clés des quatre cités',ic:'🔑',where:'dans les rues de Luna City, Port Mars, Cristallia et Néo Nébula',cnt:12,xp:600,gift:['stk',31]},
      {id:'e_oeuf',g:'oeuf',n:'Œufs d\'extraterrestre',ic:'🥚',where:'parmi les champignons géants de la Nébuleuse',cnt:8,xp:450,gift:['ball',24]},
      {id:'e_etoile',g:'etoile',n:'Éclats d\'étoile',ic:'⭐',where:'le long des routes de lumière et des routes cachées',cnt:10,xp:500,gift:['trl',26]},
      {id:'e_coffre',g:'tresor',n:'Coffres d\'astronautes',ic:'💰',where:'dans les cratères de la Lune et les canyons de Mars',cnt:8,xp:450,gift:['whl',33]},
      {id:'e_os',g:'fossile',n:'Os du monstre des glaces',ic:'🦴',where:'entre les cristaux du monde de Glace',cnt:8,xp:450,gift:['top',22]}],
    LIEUX:[{t:'map',x:34,z:58,yaw:-2.5},{t:'map',x:-46,z:-52,yaw:.6},{t:'map',x:640,z:668,yaw:-2.6},{t:'map',x:-560,z:-664,yaw:-1.1},{t:'map',x:640,z:-616,yaw:-2.2},{t:'map',x:-640,z:612,yaw:-.7},{t:'map',x:1008,z:541,yaw:-1.7},{t:'stade',u:52,v:-20,yaw:-1.35},{t:'stade',u:-24,v:-36,yaw:-1.15},{t:'dome',u:52,v:-18,yaw:-1.35},{t:'dome',u:20,v:-34,yaw:-1.1},{t:'ko',k:0,an:2.4,yaw:-1.2},{t:'ko',k:1,an:2.0,yaw:-1.2},{t:'ko',k:3,an:2.4,yaw:-1.2}],
    melange(x,z,y,ny,nn,o){const k=qui(x,z);o[0]=k===1?1:0;o[1]=k===2?1:0;o[2]=k===3?1:0;o[3]=plat(x,z)<7?1:0;o[4]=0},
    couleur(x,z,h){if(h<-30)return [24,18,58];const k=qui(x,z);return [[150,152,160],[196,98,56],[176,214,236],[110,84,176]][k]},
    /* carrefours : dalles de métal en ville, ronds-points lumineux ailleurs */
    carrefour(j,RS,H){if(j.town)RS.slab(j.x,j.z,j.R,H,7);else if(j.a)RS.ring(j.x,j.z,j.Ri+.1,j.R,H,64,6);else RS.disk(j.x,j.z,j.R+.6,H);return true},
    decor:c=>decorEspace(c,{R,M,VILLES,STADIUMS,CR,ANC,bord,plat,qui})}}

/* ==========================================================================
   CARTE MÉGA CITY — une grande ville quadrillée, traversée par un fleuve : gratte-ciel,
   vieille ville, quartier des néons, pavillons, docks, parc central, colline et observatoire,
   six ponts, un périphérique suspendu, des tunnels, 8 stades (4 fermés, un sur un gratte-ciel).
   ========================================================================== */
import * as THREE from 'three';
import {Rubans,Murs,lerp,clamp,smooth,tirage} from './commun.js';
import {decorVille} from './ville_decor.js';

import {NIV,TROT,PAS,HA,HS,BORD,RIVE,QUAI,NL,L0,demi} from './ville_const.js';
const idx=v=>Math.round((v+BORD)/PAS);

export function carteVille({fbm,hash,padSD}){
  const R=new Rubans(),M=new Murs();
  /* ==================== fleuve : ligne centrale lisse, distance ==================== */
  const FL=(()=>{const c=new THREE.CatmullRomCurve3([[-560,-1640],[-560,-1400],[-556,-1180],[-505,-920],[-400,-660],[-338,-420],[-342,-180],[-398,60],[-448,300],[-420,540],[-336,760],[-256,980],[-206,1200],[-196,1420],[-196,1640]].map(p=>new THREE.Vector3(p[0],0,p[1])),false,'centripetal');c.arcLengthDivisions=600;return c.getSpacedPoints(420).map(p=>[p.x,p.z])})();
  const fleuve=(x,z)=>{if(x<-760||x>40)return 1e3;let m=1e9;const i0=Math.max(0,Math.floor((z+1640-190)/8.2)),i1=Math.min(FL.length-2,Math.ceil((z+1640+190)/7.4));for(let i=i0;i<=i1;i++){const a=FL[i],b=FL[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1),d=(a[0]+dx*t-x)**2+(a[1]+dz*t-z)**2;if(d<m)m=d}return Math.sqrt(m)};
  const decale=o=>FL.map((p,i)=>{const a=FL[Math.max(i-1,0)],b=FL[Math.min(i+1,FL.length-1)],x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z);return [p[0]-z/l*o,p[1]+x/l*o]});   // o>0 : rive ouest
  /* ==================== grands terrains : stades, place, parc, colline ==================== */
  const STADIUMS=[
    {x:540,z:-900,b:'Quartier des affaires',n:'Méga Arena',m:'standard',dome:1,hab:'arena',sol:[4,'#c98f55','#a96f35','#f6f4ee',.8,.12]},
    {x:900,z:-300,b:'Quartier des néons',n:'Dôme Néon',m:'chaos',dome:1,hab:'neon',sol:[6,'#ff3df0','#170a2e','#7ff6ff',.85,.55]},
    {x:-900,z:-180,b:'Vieille ville',n:'Palais d\'Or',m:'or',dome:1,hab:'or',sol:[4,'#6a452c','#4d2f1d','#ffd36b',.9,.30]},
    {x:-900,z:-900,b:'Cité des sciences',n:'Labo Gadgets',m:'gadgets',dome:1,hab:'labo',sol:[11,'#a9b4c4','#5f86a8','#49ffd0',.85,.30]},
    {x:540,z:420,b:'Parc central',n:'Stade du Parc',m:'doubles',ref:1,sol:[1,'#4a7a34','#37602a','#e6eadf',0,0]},
    {x:60,z:780,b:'Rive est',n:'Stade du Fleuve',m:'geant',sol:[13,'#3f7f49','#2c633a','#e2ecdf',0,0]},
    {x:900,z:900,b:'Docks',n:'Stade des Docks',m:'turbo',sol:[3,'#5c7c31','#465f22','#ffd94a',0,0]},
    {x:180,z:-540,v:1,b:'Sur le toit',n:'Toit du Ciel',m:'duel',toit:1,sol:[0,'#46682d','#385523','#d8dcd4',0,0]}];
  STADIUMS.forEach(s=>{s.y0=s.toit?NIV+112:NIV+TROT});
  const TERR=[...STADIUMS.map((s,k)=>({t:'stade',k,i0:idx(s.x-180),i1:idx(s.x+180),j0:idx(s.z-180),j1:idx(s.z+180)})),
    {t:'place',i0:9,i1:11,j0:9,j1:11},{t:'mairie',i0:9,i1:11,j0:11,j1:12},{t:'tour',i0:3,i1:5,j0:10,j1:12},{t:'musee',i0:12,i1:13,j0:12,j1:13},{t:'parc',i0:12,i1:16,j0:8,j1:12},{t:'butte',i0:1,i1:5,j0:13,j1:17}];
  const BU={x:-840,z:600,r:232,h:64};             // colline
  const LAC={x:505,z:28,r:88,y:NIV-1.7};          // lac du parc
  const terrDe=(i,j)=>TERR.find(t=>i>=t.i0&&i<t.i1&&j>=t.j0&&j<t.j1)||null;
  /* ==================== îlots ==================== */
  const PEL=new Set();/* lignes occupées par le périphérique suspendu */for(const i of [1,19])PEL.add(i);
  const ILOTS=[],IL=new Map();for(let i=0;i<NL-1;i++)for(let j=0;j<NL-1;j++){const t=terrDe(i,j);if(t)continue;const x0=L0(i),x1=L0(i+1),z0=L0(j),z1=L0(j+1);let dm=1e9;for(let a=0;a<=4;a++)for(let b=0;b<=4;b++)dm=Math.min(dm,fleuve(lerp(x0,x1,a/4),lerp(z0,z1,b/4)));
    const o={i,j,x0:x0+demi(i),x1:x1-demi(i+1),z0:z0+demi(j),z1:z1-demi(j+1),cx:(x0+x1)/2,cz:(z0+z1)/2,rive:dm<93,ouest:(x0+x1)/2<FL[clamp(Math.round(((z0+z1)/2+1640)/3280*420),0,420)][0]};ILOTS.push(o);IL.set(i*32+j,o)}
  /* ==================== rues : tronçons entre deux carrefours ==================== */
  /* v : ligne nord-sud (x fixe) ; sinon est-ouest (z fixe) ; k : numéro de ligne, m : numéro du tronçon */
  const dansT=(v,k,m)=>TERR.some(t=>v?(k>t.i0&&k<t.i1&&m>=t.j0&&m<t.j1):(k>t.j0&&k<t.j1&&m>=t.i0&&m<t.i1));
  const pt=(v,k,s)=>v?[L0(k),s]:[s,L0(k)];
  const RUES=[],DISQ=[];                           // DISQ : raccords arrondis (quais, bouts de rue)
  const TUNF={z:-480,o0:-708,o1:-612,e0:-108,e1:-12};   // tunnel sous le fleuve : tranchées ouest et est
  const PONTS=[{k:4,st:'suspendu'},{k:8,st:'haubans'},{k:10,st:'pierre'},{k:12,st:'arc'},{k:15,st:'jardin'},{k:18,st:'treillis'}];
  const croise=(z)=>{/* où la ligne z traverse le fleuve : bords à la distance d */const f=(d,s)=>{let x=FL.reduce((a,p)=>Math.abs(p[1]-z)<Math.abs(a[1]-z)?p:a)[0],n=0;while(fleuve(x,z)<d&&n++<400)x+=s;return x};return d=>[f(d,-.5),f(d,.5)]};
  for(const v of [true,false])for(let k=0;k<NL;k++){for(let m=0;m<NL-1;m++){if(dansT(v,k,m)||(PEL.has(k)&&(m===11||m===12)))continue;/* là, le périphérique descend jusqu'au sol */const a=L0(m),b=L0(m+1);
      if(!v&&k===6&&((a>=-720&&b<=-600)||(a>=-120&&b<=0)))continue;     // tranchées du tunnel
      let s0=a,s1=b,q0=0,q1=0;const da=fleuve(...pt(v,k,a)),db=fleuve(...pt(v,k,b));
      if(v){/* rues parallèles au fleuve : gardées seulement si elles restent à l'écart des quais */let mn=1e9;for(let q=0;q<=12;q++)mn=Math.min(mn,fleuve(L0(k),lerp(a,b,q/12)));if(mn<QUAI+22)continue}
      else if(!v){const A=da<QUAI,B=db<QUAI;if(A&&B)continue;const cr=croise(L0(k))(QUAI);if(A||B||(a<cr[0]&&b>cr[0])||(a<cr[1]&&b>cr[1])){if(a<cr[0]&&b>cr[1]){/* le fleuve passe entre les deux carrefours */RUES.push({v,k,m,s0:a,s1:cr[0],q0:0,q1:1});DISQ.push([cr[0],L0(k)]);RUES.push({v,k,m,s0:cr[1],s1:b,q0:1,q1:0});DISQ.push([cr[1],L0(k)]);continue}if(b>cr[0]&&a<cr[0]){s1=cr[0];q1=1}else if(a<cr[1]&&b>cr[1]){s0=cr[1];q0=1}else continue}}
      if(q0)DISQ.push(pt(v,k,s0));if(q1)DISQ.push(pt(v,k,s1));if(s1-s0<14)continue;RUES.push({v,k,m,s0,s1,q0,q1})}}
  /* carrefours : nœuds où passent au moins deux tronçons perpendiculaires ou dans l'axe */
  const NOEUDS=new Map();const noeud=(i,j)=>{const key=i*32+j;let n=NOEUDS.get(key);if(!n)NOEUDS.set(key,n={i,j,x:L0(i),z:L0(j),b:[0,0,0,0]});return n};   // b : nord, est, sud, ouest
  for(const r of RUES){if(r.v){if(!r.q0&&r.s0===L0(r.m))noeud(r.k,r.m).b[2]=1;if(!r.q1&&r.s1===L0(r.m+1))noeud(r.k,r.m+1).b[0]=1}else{if(!r.q0&&r.s0===L0(r.m))noeud(r.m,r.k).b[1]=1;if(!r.q1&&r.s1===L0(r.m+1))noeud(r.m+1,r.k).b[3]=1}}
  /* les quatre avenues de la place centrale débouchent sur de vrais carrefours */noeud(10,9).b[2]=1;noeud(10,11).b[0]=1;noeud(9,10).b[1]=1;noeud(11,10).b[3]=1;
  /* ==================== relief ==================== */
  const rect=(x,z,a,b,c,d)=>Math.max(a-x,x-b,c-z,z-d);
  const lacD=(x,z)=>Math.hypot(x-LAC.x,(z-LAC.z)*1.12)+(fbm(x*.017,z*.017,2)-.5)*34-LAC.r;
  const TUNB={z:600,x0:-1052,x1:-618,hw:6.2,h:7.6};   // tunnel de la colline
  const butte=(x,z)=>{const d=Math.hypot(x-BU.x,z-BU.z),t=d/BU.r;if(t>=1)return 0;const e=smooth(1,.20,t);let h=BU.h*Math.pow(e,1.12)+(fbm(x*.016+3,z*.016,3)-.5)*15*smooth(1,.72,t)*smooth(.12,.32,t);return Math.max(0,h)};
  const cote=(x,z)=>{/* distance au bord de mer : positive dans l'eau */return Math.max(Math.abs(x),Math.abs(z))-1296+(x>1100&&Math.abs(z)<1200?0:(fbm(x*.008+5,z*.008,2)-.5)*26)};
  const relief=(x,z)=>{const df=fleuve(x,z),cm=Math.max(Math.abs(x),Math.abs(z)),est=x>1180&&Math.abs(z)<1211;let h=NIV;
    if(cm>1206){if(est){h=x>1293?-36:NIV-.6}else{const c=cote(x,z);h=NIV-smooth(-74,30,c)*15.5-smooth(20,90,c)*8}if(cm>1298)h=Math.min(h,-36)}
    if(df<70)h=lerp(NIV-19,h,smooth(56,68,df));
    const p=rect(x,z,240+HA+1,720-HA-1,-240+HA+1,240-HA-1);if(p<0){const e=smooth(0,-26,p);h=NIV+TROT+e*(fbm(x*.012+9,z*.012,3)-.30)*9*smooth(0,34,lacD(x,z));const l=lacD(x,z);if(l<16)h=lerp(LAC.y-3.4-smooth(0,-50,l)*3,h,smooth(-3,12,l))}
    if(rect(x,z,-1067,-607,361,839)<0){h=NIV+TROT+butte(x,z);/* couloir dégagé devant les entrées du tunnel */const dz=Math.abs(z-TUNB.z);if(dz<12.5&&(x<TUNB.x0+3||x>TUNB.x1-3))h=NIV-.02}
    return [h,1]};
  /* sol exact : chaussée, trottoirs, quais. undefined = relief naturel */
  const arr=(x,z,a,b,c,d,r)=>{const qx=Math.abs(x-(a+b)/2)-(b-a)/2+r,qz=Math.abs(z-(c+d)/2)-(d-c)/2+r;return Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(Math.max(qx,qz),0)-r};
  const TB=TERR.map(t=>({...t,x0:L0(t.i0)+demi(t.i0),x1:L0(t.i1)-demi(t.i1),z0:L0(t.j0)+demi(t.j0),z1:L0(t.j1)-demi(t.j1)}));
  const tranchee=(x,z)=>Math.abs(z-TUNF.z)<8.2&&((x>TUNF.o0&&x<TUNF.o1)||(x>TUNF.e0&&x<TUNF.e1));
  const sol=(x,z)=>{const ax=Math.max(Math.abs(x),Math.abs(z));if(ax>1212)return x>1200&&x<1297&&Math.abs(z)<1214?NIV+TROT:undefined;
    const i=Math.floor((x+BORD)/PAS),j=Math.floor((z+BORD)/PAS);if(i<0||j<0||i>19||j>19)return NIV;
    if(x>-760&&x<40){const f=fleuve(x,z);if(f<RIVE)return undefined;const o=IL.get(i*32+j);if(o?o.rive:!terrDe(i,j))return NIV}
    if(tranchee(x,z))return undefined;const t=terrDe(i,j);if(t){const b=TB[TERR.indexOf(t)];if(arr(x,z,b.x0,b.x1,b.z0,b.z1,7)>0)return NIV;if(t.t==='parc'||t.t==='butte')return rect(x,z,b.x0+5,b.x1-5,b.z0+5,b.z1-5)<0||(t.t==='butte'&&Math.abs(z-TUNB.z)<9)?undefined:NIV+TROT;if(t.t==='place'){const d=Math.hypot(x,z);return d<62&&d>42?NIV:(Math.abs(x)<HA&&d>50)||(Math.abs(z)<HA&&d>50)?NIV:NIV+TROT}return NIV+TROT}
    const o=IL.get(i*32+j);return o&&arr(x,z,o.x0,o.x1,o.z0,o.z1,6)<0?NIV+TROT:NIV};
  const cache=(x,z)=>{/* le relief est caché sous le sol de la ville */const ax=Math.max(Math.abs(x),Math.abs(z));if(ax>1210)return x>1196&&x<1293&&Math.abs(z)<1210?1:0;const f=fleuve(x,z);if(f<96){const i=Math.floor((x+BORD)/PAS),j=Math.floor((z+BORD)/PAS),o=IL.get(i*32+j);if(f<QUAI+8||!o||o.rive)return 0}
    const i=clamp(Math.floor((x+BORD)/PAS),0,19),j=clamp(Math.floor((z+BORD)/PAS),0,19),t=terrDe(i,j),o=IL.get(i*32+j);if(o&&o.rive)return 0;if(t){const b=TB[TERR.indexOf(t)];if(t.t==='parc'||t.t==='butte')return rect(x,z,b.x0+2,b.x1-2,b.z0+2,b.z1-2)<0?0:1}return 1};
  /* routes courbes confiées au moteur : quais, allées du parc, montée de la colline */
  const PATHS=[],A=(...p)=>{p.t='a';PATHS.push(p);return PATHS.length-1},D=(...p)=>{p.t='d';PATHS.push(p);return PATHS.length-1};
  const quai=o=>{const q=decale(o),r=[];let last=-1e9;for(const p of q){if(p[1]<-1200||p[1]>1200)continue;if(p[1]-last>66){r.push(p);last=p[1]}}r.unshift([r[0][0],-1200]);if(1200-r[r.length-1][1]<30)r.pop();r.push([q.reduce((a,p)=>Math.abs(p[1]-1200)<Math.abs(a[1]-1200)?p:a)[0],1200]);return r};
  const qO=A(...quai(QUAI)),qE=A(...quai(-QUAI));
  /* parc : allée autour du lac et sorties */
  const lp=a=>[LAC.x+Math.cos(a)*(LAC.r+44+10*Math.sin(a*2)),LAC.z+Math.sin(a)*(LAC.r+30+6*Math.cos(a*2))],LP=[];for(let q=0;q<4;q++){const p=[];for(let k=0;k<=4;k++)p.push(lp((q+k/4)*Math.PI/2));A(...p);LP.push(...p)}
  const sort=(a,...p)=>A(lp(a),...p);sort(Math.PI,[318,16],[272,2],[250,0]);sort(0,[680,16],[711,0]);sort(Math.PI/2,[492,196],[480,231]);sort(-Math.PI/2,[494,-140],[480,-190],[480,-231]);
  D([330,-190],[284,-100],[290,80],[330,180]);D([610,-196],[674,-130],[690,60],[640,190]);
  /* colline : une route en lacets jusqu'à l'observatoire */
  const mo=[];for(let k=0;k<=22;k++){const t=k/22,a=-.62-t*Math.PI*2.9,r=lerp(236,44,Math.pow(t,.86));mo.push([BU.x+Math.cos(a)*r,BU.z+Math.sin(a)*r*.98])}mo.unshift([-612,470]);const iB=A(...mo);
  /* ==================== ponts, tunnels, périphérique (rubans) ==================== */
  const ligne=(a,b,n)=>Array.from({length:n+1},(_,i)=>[lerp(a[0],b[0],i/n),lerp(a[1],b[1],i/n),lerp(a[2],b[2],i/n)]);
  for(const p of PONTS){const z=L0(p.k),c=croise(z)(RIVE+7.5),hw=demi(p.k)+(p.st==='jardin'?6:3);p.x0=c[0];p.x1=c[1];p.z=z;p.hw=hw;p.b=p.st==='pierre'?3.2:p.st==='jardin'?1.6:4.6;const n=44,P=[];for(let i=0;i<=n;i++){const t=i/n;P.push([lerp(c[0],c[1],t),NIV+.02+p.b*Math.pow(Math.sin(t*Math.PI),1.25),z])}p.r=R.add(P,hw,{rail:true,col:'#c9ccd2',ep:1.5,r0:3,pont:p});p.r.r1=p.r.len-3}
  /* tunnel sous le fleuve : tranchée, descente, traversée, remontée */
  {const z=TUNF.z,P=[];const C=[[-722,NIV],[-706,NIV],[-606,NIV-9.4],[-500,NIV-20],[-440,NIV-26],[-345,NIV-28],[-262,NIV-26],[-206,NIV-20],[-114,NIV-9.4],[-14,NIV],[2,NIV]];const c=new THREE.CatmullRomCurve3(C.map(q=>new THREE.Vector3(q[0],q[1],z)),false,'centripetal');for(const v of c.getSpacedPoints(182))P.push([v.x,v.y,v.z]);P[0][1]=P[P.length-1][1]=NIV;
    TUNF.r=R.add(P,7.2,{rail:false,col:'#8a8f98',tun:{h:7.4,s0:0,s1:1e9},genre:'fleuve'})}
  /* tunnel de la colline */
  TUNB.r=R.add(ligne([-1068,NIV,TUNB.z],[-605.6,NIV,TUNB.z],116),TUNB.hw,{rail:false,col:'#8a8f98',tun:{h:7.6,s0:0,s1:1e9},genre:'colline'});
  /* périphérique : grand anneau suspendu, qui touche le sol en quatre endroits */
  const PERI=(()=>{const E=1080,r=150,P=[],pas=6,seg=[];const add=(x,z)=>seg.push([x,z]);for(let q=0;q<4;q++){const c=Math.cos(q*Math.PI/2),s=Math.sin(q*Math.PI/2),W=(u,w)=>[u*c-w*s,u*s+w*c];/* côté droit puis angle */const n=Math.round((2*E-2*r)/pas);for(let i=0;i<n;i++)add(...W(lerp(-E+r,E-r,i/n),-E));const m=Math.round(r*Math.PI/2/pas);for(let i=0;i<m;i++){const a=i/m*Math.PI/2;add(...W(E-r+Math.sin(a)*r,-E+r-Math.cos(a)*r))}}seg.push([...seg[0]]);
    const BAS=[[240,-1080],[1080,240],[-240+480,1080],[-1080,240]];return {P:seg.map(([x,z])=>{let d=1e9;for(const [a,b] of BAS)d=Math.min(d,Math.hypot(x-a,z-b));return [x,NIV+.03+12.4*smooth(46,168,d),z]}),BAS}})();
  const peri=R.add(PERI.P,HA,{rail:true,col:'#d9c06a',ep:1.6,ferme:true,genre:'peri'});
  /* portions au sol : pas de barrière (on peut entrer et sortir) */
  {const g=[];for(let i=0;i<peri.P.length;i++)if(peri.P[i][1]<NIV+.6)g.push(peri.S[i]);peri.sol=[];let a=null,b=null;for(const s of g){if(b===null||s-b>14){if(a!==null)peri.sol.push([a,b]);a=s}b=s}if(a!==null)peri.sol.push([a,b]);peri.libre=peri.sol}
  const plaques=[];for(let s=330;s<peri.len;s+=540){let i=1;while(i<peri.S.length-1&&peri.S[i]<s)i++;const p=peri.P[i],n=peri.N[i];if(p[1]<NIV+12.2||Math.max(Math.abs(n[0]),Math.abs(n[1]))<.999)continue;for(const e of [-1,1])plaques.push({x:p[0]+n[0]*4*e,y:p[1]+.05,z:p[2]+n[1]*4*e,dx:n[2]*e,dz:n[3]*e})}
  /* ==================== quartiers ==================== */
  const quartier=o=>{const {cx,cz}=o;if(o.ouest)return cz<-660?6:0;if(cx>940&&cz>470||cz>1090&&cx>560)return 5;if(cx>120&&cz>230&&!(cx<240&&cz<360))return 4;if(cx>590&&cz>-620&&cz<0)return 3;if(cx>-130&&cx<970&&cz<-230&&cz>-1090)return 1;return 2};
  ILOTS.forEach(o=>{o.q=quartier(o)});
  const VN=[['Vieille Ville',-900,150],['Downtown',180,-820],['Midtown',60,330],['Néon District',900,-60],['Les Jardins',420,840],['Les Docks',1130,640],['Cité des Sciences',-900,-640]];
  const VILLES=VN.map(([name,x,z])=>({x,z,hx:1,hz:1,y:NIV+TROT,name}));
  const HELI=[[12,1,122,15],[17,3,96,14],[8,4,104,14],[19,4,90,14],[0,6,74,13],[8,13,84,14],[19,11,70,13],[16,15,60,13]].map(([i,j,y,r])=>{const o=IL.get(i*32+j);o.heli=1;return {o,x:o.cx,y,z:o.cz-18,R:r,px:o.cx,pz:o.cz+34}});
  /* sur une rue (ou à moins de m mètres de son bord) */
  const RM=new Map();for(const r of RUES){const k=(r.v?1e6:0)+r.k*1000+r.m;if(!RM.has(k))RM.set(k,[]);RM.get(k).push(r)}
  const surRue=(x,z,m=0)=>{const t=(v,a,b)=>{const k=Math.round((a+BORD)/PAS);if(k<0||k>20||Math.abs(a-L0(k))>demi(k)+m)return false;const L=RM.get((v?1e6:0)+k*1000+Math.floor((b+BORD)/PAS));return !!L&&L.some(r=>b>r.s0-m&&b<r.s1+m)};return t(true,x,z)||t(false,z,x)};
  const plan={surRue,HELI,R,M,L0,NL,demi,FL,fleuve,decale,croise,TERR,TB,terrDe,ILOTS,IL,RUES,DISQ,NOEUDS,PONTS,TUNF,TUNB,PERI,peri,BU,LAC,LP,butte,lacD,sol,cache,STADIUMS,VILLES,PATHS,qO,qE,iB,quartier,cote};
  const C3=h=>{const v=parseInt(h.slice(1),16),f=x=>Math.pow(x/255,2.2);return {r:f(v>>16&255),g:f(v>>8&255),b:f(v&255)}},TER=C3('#6b5a3c');
  const COULQ=[[214,196,164],[150,166,190],[190,184,176],[170,140,196],[176,196,150],[186,170,150],[168,190,200]];
  return {id:2,n:'Méga City',R,M,VILLES,STADIUMS,LAKES:[{x:LAC.x,z:LAC.z,r:LAC.r+30,y:LAC.y}],PATHS,SPURS:[],BOUCLES:[],HUB:{x:0,z:92},plan,
    ILES:HELI.map(h=>[h.x,h.y,h.z,h.R,h.px,h.pz]),
    relief,apres:(x,z,h)=>cache(x,z)?NIV-.7:h,sol,plaques,route:0,vide:-26.2,bas:(x,z)=>Math.abs(x-LAC.x)<135&&Math.abs(z-LAC.z)<135&&lacD(x,z)<6?LAC.y-1.9:-26.2,chute:'Plouf ! Retour sur la route',coulChute:[.55,.85,1],
    TITREQ:'Quêtes de Méga City',CONSEIL:'🌆 Prends le périphérique suspendu, les tunnels et les ponts !',terre:()=>TER,
    SECRET:'Héliports secrets',SECRET1:'Héliport',ICO:'🚁',NIVEAUX:[2,3,4,6,8,10,13,16],
    QUETES:[{id:'v_cle',g:'cle',n:'Clés de la ville',ic:'🔑',where:'dans les rues de tous les quartiers',cnt:12,xp:600,gift:['stk',34]},
      {id:'v_oeuf',g:'oeuf',n:'Œufs décorés',ic:'🥚',where:'au bord du fleuve et dans le parc central',cnt:8,xp:450,gift:['ball',26]},
      {id:'v_etoile',g:'etoile',n:'Étoiles du périphérique',ic:'⭐',where:'sur le périphérique suspendu et sur les ponts',cnt:10,xp:500,gift:['trl',30]},
      {id:'v_coffre',g:'tresor',n:'Trésors des tunnels',ic:'💰',where:'dans les tunnels, les docks et les cours d\'immeubles',cnt:8,xp:450,gift:['whl',36]},
      {id:'v_os',g:'fossile',n:'Os du musée',ic:'🦴',where:'sur la colline de l\'observatoire',cnt:6,xp:450,gift:['top',26]}],
    LIEUX:[{t:'map',x:8,z:62,yaw:-.49},{t:'map',x:-336,z:-650,yaw:.34},{t:'map',x:-404,z:-300,yaw:-1.9},{t:'map',x:243,z:-700,yaw:-.62},{t:'map',x:122,z:-436,y:98,yaw:1.92},{t:'map',x:1080,z:-420,y:-1.6,yaw:2.52},{t:'map',x:950,z:-140,yaw:-.11},{t:'map',x:505,z:140,yaw:-.62},{t:'map',x:-800,z:560,yaw:1.73},{t:'map',x:-318,z:505,yaw:-1.35},{t:'map',x:-640,z:40,yaw:1.73},{t:'map',x:30,z:118,yaw:2.155},{t:'map',x:-830,z:-24,yaw:-.11},{t:'map',x:590,z:-745,yaw:-.21},{t:'stade',u:52,v:-20,yaw:-1.35},{t:'stade',u:-24,v:-36,yaw:-1.15},{t:'dome',u:52,v:-18,yaw:-1.35},{t:'dome',u:20,v:-34,yaw:-1.1},{t:'ko',k:0,an:2.4,yaw:-1.2},{t:'ko',k:1,an:2.0,yaw:-1.2},{t:'ko',k:3,an:2.4,yaw:-1.2}],
    melange(x,z,y,ny,nn,o,pathDH){const c=cache(x,z);o[0]=0;o[1]=0;o[2]=0;o[3]=c?1:0;o[4]=0;if(c)return;const cm=Math.max(Math.abs(x),Math.abs(z)),df=fleuve(x,z);if(cm>1205){const k=smooth(1214,1226,cm+(nn-.5)*10);o[1]=k;o[4]=1-k}else if(df<RIVE+14){o[1]=1}else{const l=lacD(x,z);if(rect(x,z,240,720,-240,240)<0&&l<9)o[1]=smooth(8,2,l+(nn-.5)*4);o[4]=(1-o[1])*smooth(.80,.92,ny)*(df<QUAI+7&&df>QUAI-7?0:1);if(o[4]>0&&(Math.hypot(x-BU.x,z-BU.z)<48||cache(x-5,z)||cache(x+5,z)||cache(x,z-5)||cache(x,z+5)||surRue(x,z,7)||(Math.abs(z-TUNB.z)<15&&(Math.abs(x-TUNB.x0)<22||Math.abs(x-TUNB.x1)<22))))o[4]=0}},
    couleur(x,z,h,wl){if(h<wl-.4)return [46,122,168,1];const cm=Math.max(Math.abs(x),Math.abs(z));if(cm>1208)return x>1200?[150,152,158]:[222,206,160];const i=clamp(Math.floor((x+BORD)/PAS),0,19),j=clamp(Math.floor((z+BORD)/PAS),0,19),t=terrDe(i,j),o=IL.get(i*32+j);if(t)return t.t==='parc'||t.t==='butte'?[108,158,86]:t.t==='place'?[222,206,176]:[164,176,150];if(!o||o.rive)return [120,168,96];const b=arr(x,z,o.x0,o.x1,o.z0,o.z1,6);return b>0?[92,94,102]:COULQ[o.q]},
    coupe:(x,z)=>DISQ.some(d=>Math.hypot(d[0]-x,d[1]-z)<10.5)||PONTS.some(p=>Math.abs(z-p.z)<10&&(Math.abs(x-p.x0+13.5)<11||Math.abs(x-p.x1-13.5)<11))||Math.abs(z)>1190,
    sansPlaque:(x,z)=>x>240&&x<720&&Math.abs(z)<240,
    decor:c=>decorVille(c,plan)}}

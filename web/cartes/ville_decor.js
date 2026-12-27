/* décor de la Méga City : assemble sols, ouvrages, monuments, stades, quartiers, enseignes, quêtes */
import * as THREE from 'three';
import {SUN} from '../gfx/core.js';
import {SB,Cells,structMat} from '../gfx/struct.js';
import {shadowOnly} from '../gfx/city.js';
import {Modeles,Vue,lerp,clamp} from './commun.js';
import {NIV,TROT,HA,L0,demi,QUAI,RIVE} from './ville_const.js';
import {solsVille} from './ville_sols.js';
import {ouvragesVille} from './ville_ouvrages.js';
import {modelesVille,libre} from './ville_modeles.js';
import {vehicules,toursHeli} from './ville_vehicules.js';
import {outilsVille,monumentsVille} from './ville_monuments.js';
import {batirVille,enseignesVille,ecransVille} from './ville_batir.js';
import {stadesVille} from './ville_stades.js';
const Y=NIV+TROT;

export function decorVille(c0,K){const {scene,SURF,addSB,RPL,terrH,flagSet,PATHS}=c0,{M,R,RUES,fleuve,HELI,PONTS,peri,TUNF,TUNB,BU,LAC,ILOTS}=K;
  const mod=new Modeles({SU:SURF.U,scene,renderer:c0.renderer,px:c0.MOBILE?3.2:4});mod.blocs=c0.MOBILE?[430,760,1300]:[520,900,1500];mod.vis=3400;
  const solM=structMat(SURF.U,{wlm:true,bake:false,key:'G'});solM.polygonOffset=true;solM.polygonOffsetFactor=-1;solM.polygonOffsetUnits=-2;
  const S=new Set(RUES.map(r=>(r.v?1e6:0)+r.k*1000+r.m));
  const c={...c0,K,mod,cells:new Cells(450),sol:new Cells(600),solM,enseignes:[],ecrans:[],drapeaux:[],jets:[],quaiPont:[],anneaux:[],orbes:[],anim:[],quetes:{},aRue:(v,k,m)=>S.has((v?1e6:0)+k*1000+m)};
  /* distance à la route courbe la plus proche (quais, parc, colline) */
  const G=new Map();for(const P of RPL)for(const p of P){const k=Math.floor(p.x/40)*4096+Math.floor(p.z/40);let L=G.get(k);if(!L)G.set(k,L=[]);L.push(p.x,p.z)}
  c.routeD=(x,z)=>{let d=1e9;const a=Math.floor(x/40),b=Math.floor(z/40);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const L=G.get((a+i)*4096+b+j);if(L)for(let q=0;q<L.length;q+=2){const e=Math.hypot(L[q]-x,L[q+1]-z);if(e<d)d=e}}return d};
  modelesVille(c,mod);vehicules(mod);toursHeli(mod,HELI,Y,libre);
  solsVille(c);outilsVille(c);batirVille(c);ouvragesVille(c);monumentsVille(c);stadesVille(c);c.remplir();
  /* promenades des quais : arbres, bancs, réverbères */
  for(const sg of [1,-1]){const D=K.decale(sg*(RIVE+9.5)),E=K.decale(sg*(RIVE+3.4));D.forEach((p,i)=>{const [x,z]=p;if(Math.abs(z)>1185||i%2||PONTS.some(q=>Math.abs(q.z-z)<q.hw+7))return;const k=i>>1,q=E[i],l=Math.hypot(q[0]-x,q[1]-z)||1,ry=Math.atan2((q[0]-x)/l,(q[1]-z)/l);if(k%2===0){c.arbre(x,z,.52,{y:NIV})}else if(k%4===1){mod.pose('lanterne',q[0],NIV,q[1],ry);M.cercle(q[0],q[1],.3,NIV+4.5)}else{mod.pose('banc',x,NIV,z,ry)}})}
  /* le quartier des néons : écrans géants aux carrefours */
  {let k=0;for(const o of ILOTS){if(o.q!==3||o.rive||o.heli)continue;for(const [x,z,ry] of [[o.x1-4.0,o.cz+18,Math.PI/2],[o.cx-16,o.z1-4.0,0],[o.x0+4.0,o.cz-20,-Math.PI/2],[o.cx+18,o.z0+4.0,Math.PI]]){k++;const w=k%3===0?9:14,h=k%3===0?16:9,y=Y+13+(k%4)*2.4;c.ecrans.push({x:x+Math.sin(ry)*.5,y,z:z+Math.cos(ry)*.5,ry,w,h,k});const s=c.cells.at(x,z);s.m('metal','#1d2126',{gl:.5,mt:.4});s.box(x+Math.sin(ry)*.15,y-h/2-.3,z+Math.cos(ry)*.15,w+.6,h+.6,.5,{ry,b:.08})}}}
  /* drapeaux et mâts */if(c.drapeaux.length){for(const [x,y,z] of c.drapeaux){const s=c.cells.at(x,z);s.m('beton','#97948d');s.cyl(x,y-.1,z,.5,.4,.7,10);s.m('metal','#e6eaed',{gl:.7,mt:.5});s.cyl(x,y+.5,z,.12,.07,13.8,8,{cap:false});M.cercle(x,z,.5,y+6)}const G=new Map();for(const d of c.drapeaux){const k=Math.round(d[0]/320)+','+Math.round(d[2]/320);if(!G.has(k))G.set(k,[]);G.get(k).push(d)}c.drapM=[];for(const L of G.values()){const m=flagSet(L.map(([x,y,z,col])=>[x+.12,y+10.6,z,col,x*.1+z*.07,.86]),scene),X=L.map(d=>d[0]),Z=L.map(d=>d[2]);c.drapM.push([m,{min:{x:Math.min(...X)-6,z:Math.min(...Z)-6},max:{x:Math.max(...X)+6,y:NIV+15,z:Math.max(...Z)+6}}])}}
  enseignesVille(c);ecransVille(c);
  const vue=new Vue({y0:NIV});for(const b of c.cells.m.values()){const m=addSB(b,{rt:true});if(m)vue.ajoute(m)}for(const g of c.sol.m.values()){const m=g.mesh(solM,scene,{cast:false});g.vide();if(m){m.renderOrder=0;vue.ajoute(m)}}for(const [m,b] of c.drapM||[])if(m)vue.ajoute(m,{petit:430,b});
  /* ---------- quêtes ---------- */
  const Q=c.quetes,rues=RUES.filter(r=>!r.q0&&!r.q1&&r.s1-r.s0>100);{const L=[];const Z=[0,1,2,3,4,5,6,0,1,2,4,6];Z.forEach((q,k)=>{const C=rues.filter(r=>{const o=ILOTS.find(o=>r.v?(o.i===r.k&&o.j===r.m):(o.j===r.k&&o.i===r.m));return o&&o.q===q&&!o.rive});if(!C.length)return;const r=C[(k*37+11)%C.length],s=lerp(r.s0,r.s1,.5),a=L0(r.k);L.push(r.v?[a,NIV,s]:[s,NIV,a])});Q.v_cle=L}
  {const L=[],D=K.decale(RIVE+6),E=K.decale(-(RIVE+6));for(const [P,i] of [[D,120],[E,165],[D,230],[E,275],[D,300]]){const p=P[i];if(p)L.push([p[0],NIV,p[1]])}for(const [x,z] of [[290,-60],[640,-150],[560,186]])L.push([x,terrH(x,z),z]);Q.v_oeuf=L}
  {const L=[],pt=(r,t)=>{const i=Math.round(t*(r.P.length-1)),p=r.P[i],n=r.N[i];return [p[0]+n[0]*3.4,p[1],p[2]+n[1]*3.4]};for(const t of [.06,.19,.33,.46,.58,.71,.86])L.push(pt(peri,t));for(const k of [0,3,5])L.push(pt(PONTS[k].r,.5));Q.v_etoile=L}
  {const L=[],pt=(r,t)=>{const p=r.P[Math.round(t*(r.P.length-1))];return [p[0],p[1],p[2]+3]};L.push(pt(TUNF.r,.36),pt(TUNF.r,.62),pt(TUNB.r,.5));for(const [x,z] of [[1222,360],[1222,880],[-300,470],[300,250],[-720,96]])L.push([x,terrH(x,z),z]);Q.v_coffre=L}
  {const L=[];for(let k=0;k<6;k++){const a=k/6*6.283+.5,d=k%2?20:120,x=BU.x+Math.cos(a)*d,z=BU.z+Math.sin(a)*d;let X=x,Z=z;for(let e=0;e<30&&!M.libre(X,Z,3);e++){X+=2}L.push([X,c.terrH(X,Z),Z])}Q.v_os=L}
  /* ---------- ombre de la voiture dans les tunnels ---------- */
  const og=new THREE.PlaneGeometry(13,13),om=shadowOnly(og,scene);om.matrixAutoUpdate=true;om.userData.anim=true;om.visible=false;om.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(SUN.x,SUN.y,SUN.z).normalize());om.userData.voiture=true;
  /* morceaux de relief entièrement cachés sous la ville : plus jamais dessinés */
  for(const q of c.terra.chunks){let vu=false;for(let i=0;i<=20&&!vu;i++)for(let j=0;j<=20;j++)if(!K.cache(q.cx+(i/10-1)*q.r,q.cz+(j/10-1)*q.r)){vu=true;break}if(!vu)q.m.visible=false;else{let top=-99;for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)top=Math.max(top,terrH(q.cx+(i/4-1)*q.r,q.cz+(j/4-1)*q.r));vue.ajoute(q.m,{b:{min:{x:q.cx-q.r,z:q.cz-q.r},max:{x:q.cx+q.r,y:top,z:q.cz+q.r}}})}}
  let q0=0;return {/* lignes des rues, pour les missions d'équipe */rues:()=>RUES.filter(r=>r.s1-r.s0>70).map(r=>{const a=L0(r.k),n=Math.round((r.s1-r.s0-30)/12);return Array.from({length:n+1},(_,i)=>{const s=r.s0+15+i*12;return r.v?[a,NIV,s]:[s,NIV,a]})}),anneaux:c.anneaux,orbes:c.orbes,mod,quetes:Q,c,avant(){mod.prepare();mod.setQuality(q0);for(const m of mod.omb||[])vue.ajoute(m,{so:true});for(const m of [...c0.roadMeshes,...c.routM||[]])vue.ajoute(m)},maj(dt,T,cam,me){for(const f of c.anim)f(dt,T,cam,me);if(me){om.visible=!!R.tunnel(me.pos);if(om.visible){om.position.set(me.pos.x+SUN.x*9,me.pos.y+SUN.y*9,me.pos.z+SUN.z*9)}}},vue,voir(cam){if(mod.P)mod.update(cam);const p=cam.position,s=K.STADIUMS.find(s=>!s.dome&&Math.abs(p.x-s.x)<118&&Math.abs(p.z-s.z)<84&&p.y<s.y0+25&&p.y>s.y0-1);vue.maj(p,s?{x:s.x,z:s.z,y:s.y0}:null)},qualite(q){q0=q;if(mod.P)mod.setQuality(q)},set choc(f){c.choc=f}}}

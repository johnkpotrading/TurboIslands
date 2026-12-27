/* sols de la Méga City : chaussées, carrefours, passages piétons, trottoirs, quais du fleuve, front de mer */
import * as THREE from 'three';
import {SB,Cells} from '../gfx/struct.js';
import {lerp,clamp,tirage} from './commun.js';
import {NIV,TROT,PAS,HA,HS,BORD,RIVE,QUAI,NL,L0,demi} from './ville_const.js';
/* contour d'un rectangle arrondi, sens constant : anneau(extérieur, intérieur) regarde vers le haut */
export const contour=(x0,x1,z0,z1,r,na=5)=>{const o=[],cx=(x0+x1)/2,cz=(z0+z1)/2,hx=(x1-x0)/2,hz=(z1-z0)/2;for(const [sx,sz,a0] of [[1,1,0],[1,-1,1],[-1,-1,2],[-1,1,3]])for(let i=0;i<=na;i++){const a=(a0+i/na)*Math.PI/2;o.push([cx+sx*(hx-r)+Math.sin(a)*r,cz+sz*(hz-r)+Math.cos(a)*r])}o.push([...o[0]]);return o};
export const leve=(C,y)=>C.map(p=>[p[0],y,p[1]]);
/* surface pleine à partir d'un contour (éventail) */
export const plein=(g,C,y,c)=>{let cx=0,cz=0;if(c)[cx,cz]=c;else{for(let i=0;i<C.length-1;i++){cx+=C[i][0];cz+=C[i][1]}cx/=C.length-1;cz/=C.length-1}const s=g.sc,o=g.v([cx,y,cz],[0,1,0],cx/s,-cz/s),id=C.map(p=>g.v([p[0],y,p[1]],[0,1,0],p[0]/s,-p[1]/s));for(let i=0;i<C.length-1;i++)g.tri(o,id[i],id[i+1])};
export const pave=(g,x0,x1,z0,z1,y)=>g.quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],{n:[0,1,0]});

export function solsVille(c){const {K,sol,RSET}=c,{ILOTS,IL,RUES,DISQ,NOEUDS,FL,fleuve,decale,PONTS,TUNF,TB,M}=K;
  /* ---------- petits morceaux de chaussée ---------- */
  const poly=(cx,cz,L,I,kd,hw)=>{const s=RSET.at(cx,cz),o=s.P.length/3;for(const [x,z,u,v,y=.05] of L){s.P.push(x,NIV+y,z);s.R.push(u,v,hw,kd);s.T.push(0)}for(const i of I)s.I.push(o+i)};
  const carre=(x0,x1,z0,z1,y=.06)=>poly((x0+x1)/2,(z0+z1)/2,[[x0,z0,x0,z0,y],[x1,z0,x1,z0,y],[x1,z1,x1,z1,y],[x0,z1,x0,z1,y]],[0,2,1,0,3,2],3,9);
  const disque=(x,z,R)=>{const L=[[x,z,0,0,.065]],I=[],n=28;for(let k=0;k<n;k++){const a=k/n*6.28319;L.push([x+Math.cos(a)*R,z+Math.sin(a)*R,Math.cos(a)*R,Math.sin(a)*R,.065]);I.push(0,1+(k+1)%n,1+k)}poly(x,z,L,I,3,9)};
  /* bande droite : v=axe nord-sud ; c0 : axe ; s0..s1 */
  const bande=(v,ax,s0,s1,hw,kd,town=1)=>{if(s1-s0<.5)return;const n=Math.max(1,Math.round((s1-s0)/60)),P=[];for(let i=0;i<=n;i++){const s=lerp(s0,s1,i/n);P.push(v?{x:ax,z:s}:{x:s,z:ax})}RSET.ribbon(P,kd,()=>NIV,()=>town,s0,hw)};
  const zebre=(v,ax,s,dir,hw)=>{/* s : début côté carrefour, dir : sens qui s'en éloigne */const e=s+dir*5,q=(u,w)=>v?[ax+u,s+dir*w]:[s+dir*w,ax+u];const L=[[-hw,0],[hw,0],[hw,5],[-hw,5]].map(([u,w])=>[...q(u,w),u,w,.056]);poly(...q(0,2),L,[0,1,2,0,2,3],6,hw)};
  const RC=5,croisement=n=>(n.b[0]+n.b[2]>0)&&(n.b[1]+n.b[3]>0);
  const nd=(i,j)=>NOEUDS.get(i*32+j);
  for(const r of RUES){const hw=demi(r.k),kd=hw>=HA?5:0,ax=L0(r.k);let a=r.s0,b=r.s1;
    for(const [bout,q] of [[0,r.q0],[1,r.q1]]){if(q){/* raccord de quai */if(bout)b-=10.5;else a+=10.5;continue}const m=r.m+bout,n=r.v?nd(r.k,m):nd(m,r.k);if(!n||!croisement(n))continue;const h=demi(m)+RC;if(bout){zebre(r.v,ax,b-h,-1,hw);b-=h+5}else{zebre(r.v,ax,a+h,1,hw);a+=h+5}}
    bande(r.v,ax,a,b,hw,kd)}
  for(const n of NOEUDS.values())if(croisement(n)){const hx=demi(n.i)+RC,hz=demi(n.j)+RC;carre(n.x-hx,n.x+hx,n.z-hz,n.z+hz)}
  for(const [x,z] of DISQ)disque(x,z,12.5);
  /* accès des ponts : de la route de quai au tablier */
  for(const p of PONTS){const hw=demi(p.k);for(const [q,s] of [[p.x0,-1],[p.x1,1]])carre(Math.min(q,q+s*13),Math.max(q,q+s*13),p.z-hw,p.z+hw,.058)}
  /* ---------- îlots : bordure, trottoir, sol intérieur ---------- */
  const QS=[['paves','#a89c86'],['beton','#9a9a98'],['beton','#96938b'],['paves','#65646c'],['beton','#a39c8e'],['beton','#83827d'],['beton','#a3a6a8']];
  const trottoir=(g,b,q,{r=6,l=4.1}={})=>{const C0=contour(b.x0,b.x1,b.z0,b.z1,r),C1=contour(b.x0+.32,b.x1-.32,b.z0+.32,b.z1-.32,r-.32),C2=contour(b.x0+l,b.x1-l,b.z0+l,b.z1-l,Math.max(.4,r-l)),y=NIV+TROT;
    g.m('beton','#b0aca2',{sc:2});g.ruled(leve(C0,NIV-.05),leve(C0,y),{aoA:.55});g.ruled(leve(C0,y),leve(C1,y));g.m(QS[q][0],QS[q][1],{sc:QS[q][0]==='paves'?3:4});g.ruled(leve(C1,y),leve(C2,y));return C2};
  c.trottoir=trottoir;
  for(const o of ILOTS){if(o.rive)continue;const g=sol.at(o.cx,o.cz),C2=trottoir(g,o,o.q);
    const m=o.q===0?['paves','#8a7f6c']:o.q===1?['beton','#8b8c8e']:o.q===3?['paves','#4c4b52']:o.q===4?['gazon','#4c7a30']:o.q===5?['goudron','#4b4c4e']:o.q===6?['beton','#969a9c']:['beton','#827f77'];g.m(m[0],m[1],{sc:o.q===4?4:5});plein(g,C2,NIV+TROT);
    /* bandes de sol là où aucune rue ne passe */
    const i=o.i,j=o.j,a=RUES,ex=(v,k,mm)=>c.aRue(v,k,mm);const y=NIV+.02,X0=L0(i),X1=L0(i+1),Z0=L0(j),Z1=L0(j+1);
    const tr=(v,k,mm)=>!v&&k===6&&((L0(mm)>=-720&&L0(mm+1)<=-600)||(L0(mm)>=-120&&L0(mm+1)<=0));
    g.m('paves','#6e6c66',{sc:4});if(!ex(false,j,i)&&!tr(false,j,i))pave(g,X0,X1,Z0,o.z0,y);if(!ex(false,j+1,i)&&!tr(false,j+1,i))pave(g,X0,X1,o.z1,Z1,y);if(!ex(true,i,j))pave(g,X0,o.x0,Z0,Z1,y);if(!ex(true,i+1,j))pave(g,o.x1,X1,Z0,Z1,y)}
  /* tranchées : les angles autour de l'ouverture */
  /* ---------- quais du fleuve ---------- */
  for(const sg of [1,-1]){const E=decale(sg*RIVE),I=decale(sg*(RIVE+13.6)),n=E.length;let run=[];const flush=()=>{if(run.length>1){for(let a=0;a<run.length-1;a+=10){const f=run.slice(a,a+11);if(f.length<2)break;const q=f[f.length>>1].p,sb=c.cells.at(q[0],q[2]),g=sol.at(q[0],q[2]);
          /* mur de quai en pierre, larmier, parapet */sb.m('pierre','#b3aa99',{sc:4});sb.sweep([[0,-1.05],[0,-17.5]],f,{aof:(i,j)=>j?.5:1});sb.m('beton','#d6cfbf',{sc:3});sb.sweep([[.52,.02],[.52,.82],[.62,.88],[.62,1.04],[-.10,1.04],[-.10,.88],[0,.82],[0,-.45],[-.34,-.55],[-.34,-.9],[0,-1.05]],f,{});
          g.m('paves','#a5987f',{sc:3});g.sweep([[13.6,.02],[.52,.02]],f,{})}for(let a=0;a<run.length-1;a+=1){const p=run[a].p,q=run[a+1].p;M.tournee((p[0]+q[0])/2+run[a].s[0]*.3,(p[2]+q[2])/2+run[a].s[2]*.3,Math.hypot(q[0]-p[0],q[2]-p[2])+.4,.9,Math.atan2(-(q[2]-p[2]),q[0]-p[0]),NIV+1.05,NIV-3)}}run=[]};
    for(let i=0;i<n;i++){const p=E[i];if(Math.abs(p[1])>1290){flush();continue}const l=Math.hypot(I[i][0]-p[0],I[i][1]-p[1])||1;const P=PONTS.find(q=>Math.abs(p[1]-q.z)<q.hw+4.3);
      const F={p:[p[0],NIV,p[1]],s:[(I[i][0]-p[0])/l,0,(I[i][1]-p[1])/l],u:[0,1,0]};if(P){/* le parapet s'arrête aux ponts */flush();c.quaiPont.push({F,sg});continue}run.push(F)}flush()}
}

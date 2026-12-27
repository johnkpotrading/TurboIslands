/* ==========================================================================
   ARÈNES KNOCKOUT — carré, rectangle et triangle : grandes plateformes volantes avec un
   trou de la même forme au milieu, des ponts au-dessus du vide et des tunnels.
   Ce fichier contient à la fois les formes (utilisées par la physique) et le dessin.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_SKY} from './core.js';
import {SB} from './struct.js';
const lerp=(a,b,t)=>a+(b-a)*t,T2=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* ---------- formes : un polygone (sens direct) épaissi de ro ---------- */
const rect=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]];
const tri=r=>[0,1,2].map(k=>{const a=-Math.PI/2+k*T2/3;return [Math.cos(a)*2*r,Math.sin(a)*2*r]});   // r : rayon du cercle inscrit
export function sdPoly(P,x,z){let d=1e18,s=1;for(let i=0,j=P.length-1;i<P.length;j=i++){const ex=P[j][0]-P[i][0],ez=P[j][1]-P[i][1],wx=x-P[i][0],wz=z-P[i][1],t=clamp((wx*ex+wz*ez)/(ex*ex+ez*ez),0,1),bx=wx-ex*t,bz=wz-ez*t;d=Math.min(d,bx*bx+bz*bz);const c1=z>=P[i][1],c2=z<P[j][1],c3=ex*wz>ez*wx;if((c1&&c2&&c3)||(!c1&&!c2&&!c3))s=-s}return s*Math.sqrt(d)}
export function outline(P,ro,ds=6,na=6){const n=P.length,out=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],c=P[(i+1)%n];const N=(p,q)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);return [dz/l,-dx/l]},n0=N(a,b),n1=N(b,c);let a0=Math.atan2(n0[1],n0[0]),a1=Math.atan2(n1[1],n1[0]);while(a1<a0)a1+=T2;
    for(let k=0;k<=na;k++){const t=lerp(a0,a1,k/na);out.push({x:b[0]+Math.cos(t)*ro,z:b[1]+Math.sin(t)*ro,nx:Math.cos(t),nz:Math.sin(t)})}
    const l=Math.hypot(c[0]-b[0],c[1]-b[1]),m=Math.max(1,Math.round(l/ds));for(let k=1;k<m;k++){const t=k/m;out.push({x:lerp(b[0],c[0],t)+n1[0]*ro,z:lerp(b[1],c[1],t)+n1[1]*ro,nx:n1[0],nz:n1[1]})}}
  out.push({...out[0]});return out}

/* pont ou passage : axe (ux,uz) centré en (x,z) ; U demi-longueur, f demi-longueur du plat, h hauteur, w largeur,
   F demi-ouverture libre dessous (au-delà, la rampe est pleine) ; u0 : début (bras d'un seul côté) */
const deck=(x,z,a,U,f,h,w,F,u0)=>({x,z,ux:Math.cos(a),uz:Math.sin(a),U,f,h,w,F,u0:u0??-U});
export function deckH(d,u){const a=u0(d,u);if(a<=d.f)return d.h;const t=clamp((d.U-a)/(d.U-d.f),0,1);return d.h*(t<.12?t*t/(.24*.88):t>.88?1-(1-t)*(1-t)/(.24*.88):(t-.06)/.88)}
const u0=(d,u)=>d.u0>-d.U?Math.max(u,0):Math.abs(u);
const R=(x,y,z)=>({x,y,z});
export const KOS=[
  {id:'rond',n:'Ronde',ic:'⭕',...R(-1180,320,-160),R:92,hole:17,decks:[]},
  {id:'carre',n:'Carrée',ic:'⬜',...R(1120,350,-1000),P:rect(76,76),ro:16,H:rect(17,17),rh:4,decks:[deck(0,0,0,66,27,9,13,45),deck(0,0,Math.PI/2,66,27,9,13,45),...[[1,1,0],[-1,1,Math.PI/2],[-1,-1,0],[1,-1,Math.PI/2]].map(([a,b,t])=>deck(a*58,b*58,t,25,7.5,6.6,17,8))]},
  {id:'rectangle',n:'Rectangle',ic:'▭',...R(-860,335,1120),P:rect(108,54),ro:16,H:rect(42,12),rh:4,decks:[deck(-24,0,Math.PI/2,50,20,8.5,13,32),deck(24,0,Math.PI/2,50,20,8.5,13,32),deck(-92,0,Math.PI/2,38,8.5,7,24,9),deck(92,0,Math.PI/2,38,8.5,7,24,9)]},
  {id:'triangle',n:'Triangle',ic:'🔺',...R(1130,340,960),P:tri(62),ro:18,H:tri(12),rh:5,decks:[...[0,1,2].map(k=>deck(0,0,Math.PI/2+k*T2/3,58,25,8.5,13,41,-7)),...[0,1,2].map(k=>{const a=-Math.PI/2+k*T2/3;return deck(Math.cos(a)*86,Math.sin(a)*86,a+Math.PI/2,26,7.5,6.6,18,8)})]}];
/* distances signées (négatif = sur la plateforme / dans le trou), en coordonnées du monde */
export const sdO=(A,x,z)=>A.P?sdPoly(A.P,x-A.x,z-A.z)-A.ro:Math.hypot(x-A.x,z-A.z)-A.R;
export const sdH=(A,x,z)=>A.H?sdPoly(A.H,x-A.x,z-A.z)-A.rh:Math.hypot(x-A.x,z-A.z)-A.hole;
/* hauteur du sol pour quelqu'un situé à la hauteur gy */
export function koGround(A,x,z,gy){let b=gy>=A.y-4&&sdO(A,x,z)<0&&sdH(A,x,z)>0?A.y:-1e9;for(const d of A.decks){const dx=x-A.x-d.x,dz=z-A.z-d.z,u=dx*d.ux+dz*d.uz,v=-dx*d.uz+dz*d.ux;if(u>d.U||u<d.u0||Math.abs(v)>d.w/2)continue;const t=A.y+deckH(d,u);if(gy>=t-1.7&&t>b)b=t}return b}
export function deckAt(A,p){for(const d of A.decks){const dx=p.x-A.x-d.x,dz=p.z-A.z-d.z,u=dx*d.ux+dz*d.uz,v=-dx*d.uz+dz*d.ux;if(u>d.U||u<d.u0||Math.abs(v)>d.w/2)continue;const h=deckH(d,u);if(h>1.2&&p.y>A.y+h-1.7)return {d,u,v,h}}return null}
/* flancs des rampes, plafond des tunnels */
export function koCollide(A,p,v,prev,r){for(const d of A.decks){const dx=p.x-A.x-d.x,dz=p.z-A.z-d.z,u=dx*d.ux+dz*d.uz,w=-dx*d.uz+dz*d.ux,hw=d.w/2;if(u>d.U+r||u<d.u0-r||Math.abs(w)>hw+r)continue;const a=u0(d,u),top=A.y+deckH(d,Math.min(a,d.U)*(1));if(p.y>=top-1.7)continue;
    const px=prev.x-A.x-d.x,pz=prev.z-A.z-d.z,pu=u0(d,px*d.ux+pz*d.uz),mv=(nu,nw)=>{p.x=A.x+d.x+nu*d.ux-nw*d.uz;p.z=A.z+d.z+nu*d.uz+nw*d.ux},kill=(ax,az,s)=>{const vn=(v.x*ax+v.z*az)*s;if(vn>0){v.x-=ax*s*vn*1.25;v.z-=az*s*vn*1.25}};
    if(a>d.F-r&&deckH(d,Math.min(a,d.U))>1.3){if(pu<=d.F-r*.4&&Math.abs(w)<hw+.2){/* paroi du tunnel */const s=d.u0>-d.U?1:Math.sign(u)||1;mv(s*(d.F-r),w);kill(d.ux,d.uz,s)}else if(a>d.F){const s=Math.sign(w)||1;mv(u,s*(hw+r));kill(-d.uz,d.ux,-s)}}
    else if(a<=d.F&&Math.abs(w)<hw&&p.y+1.75>top-.9){p.y=top-.9-1.75;if(v.y>0)v.y=0}}}

/* ---------- plancher ---------- */
export function koMat2(SU,A,txt){const m=new THREE.MeshLambertMaterial({}),C=(A.cols||['#ff3d5f','#f2a100','#1fb0a2','#3557ea','#a45df0','#5fd07c']).map(h=>new THREE.Color(h)),V=q=>{const o=q.map(p=>new THREE.Vector2(p[0],p[1]));while(o.length<4)o.push(new THREE.Vector2());return o},n=A.P.length;
  return hook(m,'ko2'+n,sh=>{Object.assign(sh.uniforms,SU,{uC6:{value:C},uLg:{value:txt},uP:{value:V(A.P)},uH:{value:V(A.H)},uRo:{value:new THREE.Vector4(A.ro,A.rh,A.ty||0,A.tw||70)}});sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nvarying vec2 vL;');sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvL=position.xz;');
   sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D uGr,uLg;uniform vec3 uC6[6];uniform vec2 uP[4],uH[4];uniform vec4 uRo;varying vec2 vL;vec3 kS;${GLSL_SKY}
float LN(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}float hD(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
float sdP(vec2 p,vec2 v[4]){float d=1e9,s=1.;for(int i=0;i<${n};i++){vec2 a=v[i],b=v[i==0?${n-1}:i-1],e=b-a,w=p-a;vec2 q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(q,q));bvec3 c=bvec3(p.y>=a.y,p.y<b.y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;}return s*sqrt(d);}
void main() {`);
   sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`{vec2 p=vL;float dO=-(sdP(p,uP)-uRo.x),dH=sdP(p,uH)-uRo.y,an=atan(p.x,p.y),dist=distance(uCam,vWPos),a=max(fwidth(p.x),fwidth(p.y))*.8+.003,near=1.-smoothstep(20.,75.,dist);vec4 g=texture2D(uGr,p*.027),g2=texture2D(uGr,p*.21);
 /* bandes de couleur parallèles aux bords : la forme de l'arène se lit d'un coup d'œil */
 float bd=min(dO,dH)/11.;float ang=an/6.2831853*${(n*2).toFixed(1)}+${n===3?'0.':'1.'};int id=int(mod(floor(ang)+floor(dH/16.)*2.+60.,6.));vec3 tc=uC6[id];
 float rc=abs(fract(dH/8.+.5)-.5)*8.,gx=abs(fract(p.x/9.+.5)-.5)*9.,gz=abs(fract(p.y/9.+.5)-.5)*9.;float jt=max(LN(gx,.045,a),LN(gz,.045,a));float cj=LN(abs(fract(ang+.5)-.5)*length(p)*6.2831853/${(n*2).toFixed(1)},.10,a);
 vec2 q0=p/.62;const vec2 s=vec2(1.,1.7320508);vec4 h=floor(vec4(q0,q0-vec2(.5,1.))/s.xyxy)+.5;vec4 q=vec4(q0-h.xy*s,q0-(h.zw+.5)*s);vec2 c2=dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw;float hx=LN(.5-hD(c2),.035,a*1.6)*near;
 float wear=.40+.60*smoothstep(.10,.34,g2.a+.30*g.r);vec3 st=vec3(.115,.122,.138)*(.78+.42*g.r)*(.9+.2*g2.b);vec3 c=mix(st,tc*tc*.62*(.80+.35*g.r),.74*wear);c*=1.-hx*.22;
 c=mix(c,vec3(.62),max(LN(abs(fract(dH/16.+.5)-.5)*16.-8.,.12,a),cj)*.55*wear*step(5.,dH)*step(6.,dO));c*=1.-.62*jt;float bo=LN(length(vec2(gx-.35,gz-.35)),.075,a)*near;c*=1.-bo*.5;
 if(dO<4.||dH<3.){float z=fract((p.x+p.y)*.16);float y=smoothstep(.0,.03,z)*(1.-smoothstep(.5,.53,z));c=mix(vec3(.022),vec3(.86,.55,.02),y)*(.72+.4*g.r)*mix(.82,1.,wear);}
 float lr=LN(dO-4.35,.12,a)+LN(dH-3.35,.12,a);totalEmissiveRadiance+=mix(vec3(.10,1.5,1.9),vec3(1.9,.2,1.6),step(dH,dO))*lr;c*=1.-min(lr,1.);
 vec2 u=vec2(p.x/uRo.w+.5,(-p.y-uRo.z)/(uRo.w*.243)+.5);if(p.y>0.)u=vec2(-p.x/uRo.w+.5,(p.y-uRo.z)/(uRo.w*.243)+.5);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec2 t=texture2D(uLg,u).ra;c=mix(c,vec3(.02),t.y*.75);c=mix(c,vec3(.86)*(.85+.2*g.r)*mix(.75,1.,wear),t.x);}
 vec3 V=normalize(uCam-vWPos);float cs=max(V.y,0.);vec3 R=reflect(-V,normalize(vec3((g2.b-.5)*.05,1.,(g2.r-.5)*.05)));kS=skyAt(R,3.)*(.035+.965*pow(max(1.-cs,0.),5.))*.26*(1.-jt*.6)+vec3(3.2,2.7,2.1)*pow(max(dot(R,uSunD),0.),70.)*.30;diffuseColor.rgb=c;}`);
   sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>','reflectedLight.directDiffuse+=kS*mix(.55,1.,gSunV);')})}
/* plancher : couronne entre le trou et le bord */
export function koFloor(A){const o=outline(A.P,A.ro,7,8),h=outline(A.H,A.rh,3,6),S=new THREE.Shape(o.slice(0,-1).map(p=>new THREE.Vector2(p.x,p.z)));S.holes.push(new THREE.Path(h.slice(0,-1).reverse().map(p=>new THREE.Vector2(p.x,p.z))));const g=new THREE.ShapeGeometry(S),P=g.attributes.position,N=g.attributes.normal;for(let i=0;i<P.count;i++){P.setXYZ(i,P.getX(i),0,P.getY(i));N.setXYZ(i,0,1,0)}const I=g.index.array;for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}g.computeBoundingSphere();return g}

/* ---------- coque ---------- */
export function koHull2(sb,A,far){const o=outline(A.P,A.ro,far?30:9,far?3:7),mx=Math.max(...o.map(p=>Math.hypot(p.x,p.z)));
  const L=(p,l,c,x,ao)=>{sb.m(l,c,x);for(let j=0;j<p.length-1;j++){const pt=q=>o.map(v=>[v.x*q[0]+v.nx*(q[2]||0),q[1],v.z*q[0]+v.nz*(q[2]||0)]);sb.ruled(pt(p[j]),pt(p[j+1]),{aoA:ao?ao[j]:1,aoB:ao?ao[j+1]:1})}};
  if(far){L([[.30,-27.5],[.72,-19],[.88,-10.5],[1.0,-3,.8],[1.0,.2,1.2]],'metal','#5f6875',{gl:.5,mt:.4});sb.m('uni','#35e4ff',{em:.5});sb.tube(o.map(p=>[p.x+p.nx*1.6,-.3,p.z+p.nz*1.6]),1.0,4);return}
  L([[.30,-27.5],[.55,-26],[.70,-20.5]],'metal','#4a525e',{gl:.55,mt:.5},[.5,.7,.9]);L([[.70,-20.5],[.74,-20.2],[.74,-18.4],[.72,-18.0]],'uni','#ffa22a',{em:.36});L([[.72,-18],[.86,-13.2]],'metal','#5b6472',{gl:.5,mt:.5});L([[.86,-13.2],[.90,-12.6],[.90,-10.4],[.87,-10]],'metal','#2d333c',{gl:.6,mt:.5});L([[.87,-10],[.985,-4.2],[1,-3.4,1.1],[1,-1.0,1.1]],'metal','#69727f',{gl:.5,mt:.45});L([[1,-1.0,1.1],[1,-.8,1.8],[1,.16,1.8],[1,.30,.5],[1,.30,-.5],[1,0,-.7]],'metal','#d8dbe0',{gl:.6,mt:.4});
  /* puits du trou */{const hp=(d,y)=>outline(A.H,A.rh+d,4,6).map(v=>[v.x,y,v.z]);sb.m('metal','#3a414b',{gl:.6,mt:.5});const Q=[[.55,0],[.5,.12],[.12,.12],[0,-.2],[0,-2.4],[1.5,-3.2],[9,-13]];for(let j=0;j<Q.length-1;j++)sb.ruled(hp(...Q[j]),hp(...Q[j+1]),{flip:true});const a=hp(9,-13),n=a.length,b=a.map((v,k)=>{const t=o[Math.round(k/(n-1)*(o.length-1))];return [v[0]*1.0,-13,v[2]]});sb.m('uni','#ff49e6',{em:.5});sb.tube(hp(-.06,-.55),.24,6)}
  const nring=(k,d,y,w,c,e)=>{sb.m('uni',c,{em:e});sb.tube(o.map(p=>[p.x*k+p.nx*d,y,p.z*k+p.nz*d]),w,6)};nring(1,2.3,-.32,.26,'#35e4ff',.5);nring(.905,0,-11.5,.22,'#ffab3a',.4);nring(.56,0,-25.8,.3,'#35e4ff',.4);
  o.slice(0,-1).forEach((v,k)=>{const p=(r,y,d=0)=>[v.x*r+v.nx*d,y,v.z*r+v.nz*d];sb.m('metal',k%4?'#7b8490':'#c9ced4',{gl:.5,mt:.45});sb.tube([p(1,-3.6,.4),p(.875,-10.3)],k%4?.28:.55,5);sb.tube([p(.86,-13.6),p(.725,-18.4)],k%4?.24:.5,5)});
  /* propulseurs */A.jets=[];const nj=8;for(let k=0;k<nj;k++){const v=o[Math.round((k+.5)/nj*(o.length-1))],x=v.x*.60,z=v.z*.60;A.jets.push([x,z]);sb.m('metal','#363c46',{gl:.6,mt:.6});sb.lathe(x,-31.5,z,[[4.6,0],[4.9,.6],[3.9,3.4],[3.3,8.5]],20,{ao:[1,1,.9,.6]});sb.m('uni','#58d8ff',{em:.75});sb.lathe(x,-31.2,z,[[.01,.4],[4.4,.2]],20,{})}
  /* bornes lumineuses du pourtour */A.bornes=[];const q=outline(A.P,A.ro-1.7,20,1).slice(0,-1);q.forEach((v,k)=>{A.bornes.push([v.x,v.z]);sb.m('metal','#2d333c',{gl:.6,mt:.5});sb.lathe(v.x,0,v.z,[[.95,0],[.90,.35],[.55,.55],[.50,1.05],[.66,1.15],[.66,1.35],[.01,1.45]],12,{sm:false});sb.m('uni',k%2?'#ffffff':'#ffd23a',{em:.6});sb.lathe(v.x,.56,v.z,[[.53,0],[.53,.44]],12,{})})}
/* ---------- ponts et passages ---------- */
export function koDecks(sb,A){A.decks.forEach((d,di)=>{const hw=d.w/2,T=.9,NS=36,P=(u,w,y)=>[d.x+d.ux*u-d.uz*w,y,d.z+d.uz*u+d.ux*w],us=[],one=d.u0>-d.U;for(let i=0;i<=NS;i++)us.push(lerp(d.u0,d.U,i/NS));for(const e of [d.F,-d.F,d.f,-d.f])if(e>d.u0&&!us.some(u=>Math.abs(u-e)<.05))us.push(e);us.sort((a,b)=>a-b);const H=u=>deckH(d,u);
    const col=['#ff8a1c','#35c4ff','#a45df0','#5fd07c'][di%4],strip=(w0,w1,dy=0,from=d.u0,to=d.U)=>{const s=us.filter(u=>u>=from-.01&&u<=to+.01);sb.ruled(s.map(u=>P(u,w0,H(u)+dy)),s.map(u=>P(u,w1,H(u)+dy)),{ua:w0,flip:true})};
    /* tablier */sb.m('metal','#4a525e',{gl:.35,mt:.35,sc:3});strip(-hw,-hw/3,.03);strip(-hw/3,hw/3,.03);strip(hw/3,hw,.03);
    /* bords jaunes, filets lumineux */sb.m('uni','#e2a21a',{gl:.3});strip(-hw,-hw+.55,.06);strip(hw-.55,hw,.06);
    for(const e of [-1,1]){const s=us;sb.m('metal','#2b313a',{gl:.6,mt:.5});const f=(w,dy)=>s.map(u=>P(u,e*w,H(u)+dy));sb.ruled(f(hw,.34),f(hw+.34,.34),{flip:e>0});sb.ruled(f(hw,.0),f(hw,.34),{flip:e>0});sb.ruled(f(hw+.34,.34),f(hw+.34,-T),{flip:e>0});sb.m('uni',col,{em:.55});sb.tube(f(hw+.40,-.10),.11,5);
      /* flancs pleins des rampes */for(const g of one?[1]:[-1,1]){const r=us.filter(u=>u*g>=d.F-.01);if(r.length<2)continue;sb.m('metal','#59626e',{gl:.4,mt:.35,sc:3});sb.ruled(r.map(u=>P(u,e*(hw+.2),.02)),r.map(u=>P(u,e*(hw+.2),H(u))),{flip:e<0,aoA:.6});sb.m('uni',col,{em:.26});sb.ruled(r.map(u=>P(u,e*(hw+.24),.25)),r.map(u=>P(u,e*(hw+.24),.45)),{flip:e<0})}}
    /* chevrons */sb.m('uni','#ffffff',{em:.16});for(const g of one?[1]:[-1,1])for(let k=0;k<4;k++){const c=lerp(d.f+3,d.U-5,(k+.5)/4)*g;for(const e of [-1,1]){const A1=[],B1=[];for(const [w,o] of [[0,-1.5],[e*2.6,1.1]]){const u1=c+o*g,u2=u1+.8*g;A1.push(P(u1,w,H(u1)+.07));B1.push(P(u2,w,H(u2)+.07))}const fl=(e*g)>0;sb.ruled(A1,B1,{flip:!fl})}}
    /* dessous du tablier, parois du tunnel, plafonniers */{const r=us.filter(u=>Math.abs(u)<=d.F+.01&&u>=d.u0);sb.m('metal','#363d47',{gl:.4,mt:.35,sc:3});sb.ruled(r.map(u=>P(u,-hw-.3,H(u)-T)),r.map(u=>P(u,hw+.3,H(u)-T)),{aoA:.75,aoB:.75});const over=H(d.F)>2;if(over)for(const g of one?[1]:[-1,1]){const u=d.F*g;sb.m('metal','#4d5561',{gl:.4,mt:.35,sc:3});const a=P(u,-hw,.02),b=P(u,hw,.02),c=P(u,hw,H(u)-T+.1),e=P(u,-hw,H(u)-T+.1);if(g>0)sb.quad(b,a,e,c,{ao:[.6,.6,.8,.8]});else sb.quad(a,b,c,e,{ao:[.6,.6,.8,.8]});for(const y of [1.0,H(u)-T-.8]){sb.m('uni',col,{em:.5});const p=[P(u-.05*g,-hw+.4,y),P(u-.05*g,hw-.4,y),P(u-.05*g,hw-.4,y+.18),P(u-.05*g,-hw+.4,y+.18)];if(g>0)sb.quad(p[1],p[0],p[3],p[2],{});else sb.quad(p[0],p[1],p[2],p[3],{})}}
      sb.m('uni','#eaf6ff',{em:.8});const n=Math.max(1,Math.round(d.f*2/10));for(let k=0;k<n;k++){const u=lerp(-d.f,d.f,(k+.5)/n);if(u<d.u0)continue;const y=H(u)-T-.04;sb.quad(P(u-.3,-hw*.6,y),P(u+.3,-hw*.6,y),P(u+.3,hw*.6,y),P(u-.3,hw*.6,y),{})}}
    /* piles du pont près du trou */if(d.U>45)for(const g of one?[1]:[-1,1])for(const e of [-1,1]){const u=(d.f+2)*g,b=P(u,e*(hw-.8),0),t=H(u)-T;if(sdPoly(A.H,b[0],b[2])-A.rh<1.5)continue;sb.m('metal','#c9ced4',{gl:.55,mt:.3});sb.cyl(b[0],0,b[2],.62,.5,t,12,{cap:false});sb.m('uni',col,{em:.4});sb.lathe(b[0],t*.55,b[2],[[.58,0],[.58,.5]],12);(A.piles||(A.piles=[])).push([b[0],b[2]])}})}
/* anneau de danger : limite au-delà de laquelle on explose */
export function koRing(A,d){const o=A.P?outline(A.P,A.ro+d,8,14):Array.from({length:121},(_,k)=>({x:Math.sin(k/120*T2)*(A.R+d),z:Math.cos(k/120*T2)*(A.R+d)})),P=[],U=[],I=[];let u=0;o.forEach((p,i)=>{if(i)u+=Math.hypot(p.x-o[i-1].x,p.z-o[i-1].z);P.push(p.x,-16,p.z,p.x,10,p.z);U.push(u,0,u,1);if(i){const a=(i-1)*2;I.push(a,a+1,a+3,a,a+3,a+2)}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...GU,uA:{value:0}},vertexShader:'varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uTime,uA;uniform vec3 uCam;varying vec2 vU;varying vec3 vP;void main(){float a=fwidth(vU.x)+.01;float z=fract((vU.x+vU.y*26.)/9.-uTime*.35);float s=smoothstep(0.,.05+a*.1,z)*(1.-smoothstep(.45,.5+a*.1,z));float ed=smoothstep(.0,.06,vU.y)*smoothstep(1.,.94,vU.y);float b=smoothstep(.90,.93,vU.y)+smoothstep(.10,.07,vU.y);float nr=1.-smoothstep(20.,120.,distance(uCam,vP));gl_FragColor=vec4(vec3(1.7,.12,.06)*(s*.22+b*.5)*ed*(.12+.88*uA)*(.35+.65*nr),1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}`});
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=7;return q}

/* ---------- ce que la plateforme cache ----------
   La plateforme est opaque : tout objet fixe dont la projection, vue de la caméra, tombe entièrement dessus
   ne se voit pas, donc on ne le dessine pas. L'image est exactement la même, avec 2 à 5 fois moins de travail. */
export class Voile{
  constructor(){this.L=null;this.k=0;this.on=false}
  liste(racine,exclus){this.fin();const B=new THREE.Box3(),L=[],sk=new Set();for(const g of exclus)if(g)g.traverse(o=>sk.add(o));
    racine.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.frustumCulled||sk.has(o)||o.userData.water||o.matrixAutoUpdate)return;for(let p=o;p&&p!==racine;p=p.parent)if(p.userData.anim)return;const g=o.geometry;if(!g||g.isInstancedBufferGeometry||!g.attributes.position)return;
      if(!g.boundingBox)g.computeBoundingBox();B.copy(g.boundingBox).applyMatrix4(o.matrixWorld);if(!isFinite(B.min.x+B.max.x+B.min.z+B.max.z+B.max.y))return;L.push([o,B.min.x,B.max.x,B.min.z,B.max.z,B.max.y])});
    this.L=L}
  fin(){if(!this.on)return;this.on=false;for(const q of this.L)q[0].layers.mask=1}
  /* stade ouvert (portes fermées) : les gradins et le toit cachent tout, sauf ce qui dépasse dans l'ouverture */
  majStade(S,c){if(!this.L||++this.k%3&&this.on)return;const H=S.y0+41.2,ox=109.6,oz=72.1;if(Math.abs(c.x-S.x)>108||Math.abs(c.z-S.z)>70.5||c.y>H-.6||c.y<S.y0-2){this.fin();return}this.on=true;
    for(const q of this.L){let ca=q[5]<=H;if(!ca){const k=(H-c.y)/(q[5]-c.y);ca=c.x+(q[2]-c.x)*k<S.x-ox||c.x+(q[1]-c.x)*k>S.x+ox||c.z+(q[4]-c.z)*k<S.z-oz||c.z+(q[3]-c.z)*k>S.z+oz}const v=ca?0:1;if(q[0].layers.mask!==v)q[0].layers.mask=v}}
  maj(A,c){if(!this.L||++this.k%3&&this.on)return;const fx=c.x,fz=c.z,h=c.y-A.y,m=1.4,dO=-sdO(A,fx,fz)-m,dH=sdH(A,fx,fz)-m;
    if(h<.4||dO<=0||dH<=0){this.fin();return}this.on=true;const r=Math.min(dO,dH),r2=r*r;
    /* directions qui séparent la vue du trou : les quatre côtés de sa boîte et l'axe trou → caméra */
    let bx=A.hole||0,bz=bx;if(A.H){bx=bz=0;for(const v of A.H){bx=Math.max(bx,Math.abs(v[0]));bz=Math.max(bz,Math.abs(v[1]))}bx+=A.rh;bz+=A.rh}bx+=m;bz+=m;
    let ux=fx-A.x,uz=fz-A.z;const l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;let su=A.hole||0;if(A.H){su=-1e9;for(const v of A.H)su=Math.max(su,v[0]*ux+v[1]*uz);su+=A.rh}su+=m;
    for(const q of this.L){const D=c.y-q[5];let ca=false;if(D>h+3){const k=h/D,ax=Math.max(Math.abs(q[1]-fx),Math.abs(q[2]-fx))*k,az=Math.max(Math.abs(q[3]-fz),Math.abs(q[4]-fz))*k;ca=ax*ax+az*az<r2;
        if(!ca){const a=fx+(q[1]-fx)*k,b=fx+(q[2]-fx)*k,e=fz+(q[3]-fz)*k,f=fz+(q[4]-fz)*k,x0=Math.min(a,fx)-A.x,x1=Math.max(b,fx)-A.x,z0=Math.min(e,fz)-A.z,z1=Math.max(f,fz)-A.z;
          if(x0>bx||x1<-bx||z0>bz||z1<-bz||l>su&&Math.min((a-A.x)*ux,(b-A.x)*ux)+Math.min((e-A.z)*uz,(f-A.z)*uz)>su)ca=sdO(A,a,e)<-m&&sdO(A,b,e)<-m&&sdO(A,a,f)<-m&&sdO(A,b,f)<-m}}
      const v=ca?0:1;if(q[0].layers.mask!==v)q[0].layers.mask=v}}
}

/* ==========================================================================
   CONSTRUCTIONS — un seul « constructeur » et un seul matériau pour tout ce qui est
   bâti (immeubles, stades, château, ponts…). Chaque morceau porte sa matière photo-
   réaliste (béton, brique, pierre, tuiles, bois, métal, verre), son usure et sa
   lumière précalculée. Peu d'objets à dessiner = fluide, même sur tablette.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_BUMP,GLSL_SKY,CARTE} from './core.js';
/* fenêtres : davantage de pièces éclairées dans les villes de l'espace */
const LIT=CARTE===1?'.42':'.70',LITC=CARTE===1?'mix(vec3(1.45,1.02,.62),vec3(.55,1.05,1.55),step(.52,r2))':'vec3(1.25,.98,.66)',LITK=CARTE===1?'1.25':'.55';
import {texArray} from './terrain.js';
import {SURF_FILES,SURF_AVG,SF} from './surfdata.js';
export {SF};
export const VERRE=15,LUM=14;            // 14 : couleur unie, 15 : vitre avec pièce derrière

export function loadSurfaces(renderer){const D='assets/gfx/',t=texArray(renderer,SURF_FILES.map(f=>D+f+'.webp'),512,true);
  const g=new THREE.TextureLoader().load(D+'s_taches.png');g.wrapS=g.wrapT=THREE.RepeatWrapping;g.minFilter=THREE.LinearMipmapLinearFilter;g.anisotropy=2;
  const av=SURF_AVG.map(a=>new THREE.Vector3(1/a[0],1/a[1],1/a[2]));while(av.length<16)av.push(new THREE.Vector3(1,1,1));
  return {ready:t.userData.ready,U:{uSA:{value:t},uGr:{value:g},uIA:{value:av}}}}

/* ---------- matériau ---------- */
export function structMat(SU,{side=THREE.FrontSide,wlm=false,bake=true,key='',inst=false}={}){
  const m=new THREE.MeshLambertMaterial({side});m.defines={};if(wlm)m.defines.WLM=1;if(bake)m.defines.VBAKE=1;m.defines.SUNK='gAO*=vC.a;gSunV*=smoothstep(.0,.35,vC.a);';
  return hook(m,'struct'+(wlm?'W':'')+(bake?'B':'')+(inst?'I':'')+key,sh=>{Object.assign(sh.uniforms,SU);
    sh.vertexShader=rep(sh.vertexShader,'#include <common>',`#include <common>
attribute vec4 aC,aS;uniform vec3 uIA[16];varying vec4 vC;varying vec3 vU3;varying vec3 vSg;varying vec3 vIv,vWn;
#ifdef VBAKE
attribute vec4 bake;varying vec2 vBake;
#endif`);
    sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>',`#include <begin_vertex>
vC=vec4(aC.rgb*aC.rgb,aC.a);float ly=floor(aS.x*255.+.5);vU3=vec3(uv,ly);vSg=aS.yzw;vIv=uIA[int(ly)];
{vec3 on=objectNormal;
#ifdef USE_INSTANCING
on=mat3(instanceMatrix)*on;
#endif
vWn=normalize(mat3(modelMatrix)*on);}
#ifdef VBAKE
vBake=bake.xy;
#endif`);
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`precision highp sampler2DArray;uniform sampler2DArray uSA;uniform sampler2D uGr;varying vec4 vC;varying vec3 vU3;varying vec3 vSg;varying vec3 vIv,vWn;float stH,stK;vec3 stS;
${GLSL_BUMP}${GLSL_SKY}
float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
/* pièce vue à travers une vitre : murs, sol, plafond, lampe, rideaux */
vec3 room(vec2 uv,vec3 d,out float lit){vec2 id=floor(uv),f=fract(uv);float r=hh(id+7.),r2=hh(id*1.7+3.),r3=hh(id*2.3+11.);lit=step(${LIT},r);
  vec3 dir=vec3(d.xy,max(d.z,.05));vec3 p=vec3(f,0.);vec3 t=(step(vec3(0.),dir)-p)/dir;t.z=1.15/dir.z;float k=min(t.x,min(t.y,t.z));vec3 h=p+dir*k;
  vec3 w=mix(vec3(.42,.38,.33),vec3(.30,.36,.42),r2);if(r3>.6)w=mix(w,vec3(.46,.30,.22),.6);vec3 c=w*.55;
  if(k==t.y)c=dir.y>0.?vec3(.55):vec3(.20,.14,.09);else if(k==t.x)c=w*.42;else{float q=step(.18,h.x)*step(h.x,.62)*step(h.y,.42+r2*.2);c=mix(c,vec3(.10,.08,.07)+w*.12*r3,q);}
  float ao=(1.-h.z*.45)*(.55+.45*smoothstep(0.,.25,min(min(h.x,1.-h.x),min(h.y,1.-h.y))));
  c*=ao*mix(.20,.95,lit)*mix(vec3(1.),${LITC},lit);
  /* rideaux et stores */
  float cu=r2>.45?step(f.x,.08+.22*r)+step(1.-.08-.22*r3,f.x):0.;float st=r3>.72?step(1.-(.15+.5*r),f.y):0.;float fold=.75+.25*sin(f.x*75.);
  c=mix(c,vec3(.55,.52,.46)*fold*mix(.32,.75,lit),clamp(cu,0.,1.)*.9);c=mix(c,vec3(.60,.58,.53)*(.8+.2*sin(f.y*160.))*mix(.35,.75,lit),st*.92);return c;}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{vec3 V=normalize(uCam-vWPos),N=normalize(vWn);float dist=distance(uCam,vWPos);stS=vec3(0.);stH=1.;stK=0.;float gl=vSg.x,em=vSg.y,mt=vSg.z;vec3 c=vC.rgb;
 if(vU3.z>14.5){ /* vitre */
  vec3 T=normalize(cross(vec3(0.,1.,0.),N)),B=cross(N,T);vec3 dv=-V;vec3 d=vec3(dot(dv,T),dot(dv,B),-dot(dv,N));float lit;vec3 rm=room(vU3.xy,d,lit);float fa=smoothstep(70.,220.,dist);rm=mix(rm,${CARTE===1?'mix(vec3(.030,.040,.060),mix(vec3(.44,.31,.19),vec3(.15,.31,.47),step(.5,hh(floor(vU3.xy)+9.))),step(.60,hh(floor(vU3.xy)+5.)))':'mix(vec3(.035,.045,.055),vec3(.26,.24,.20),step(.80,hh(floor(vU3.xy)+5.))*.7)'},fa*.85);
  c=vec3(.012,.016,.020);float cs=clamp(dot(N,V),0.,1.);vec3 nn=N+(texture2D(uGr,vU3.xy*.13).rgb-.5)*.012;vec3 R=reflect(-V,normalize(nn));float F=mix(.09,.20,fa)+.91*pow(max(1.-cs,0.),4.5);F=min(F,1.);F=max(F,mt);
  vec3 sk=mix(vec3(.085,.095,.080),skyAt(R,1.2+fa*1.5)*.62,smoothstep(-.03,.10,R.y));totalEmissiveRadiance+=rm*vC.rgb*(1.-F)*(${LITK}+em*2.);stS=sk*F;stK=1.;gl=1.;}
 else{vec3 tx=texture(uSA,vec3(vU3.xy,min(vU3.z,13.))).rgb*vIv;if(vU3.z>13.5)tx=vec3(1.);float l=dot(tx,vec3(.3333));stH=l;
  vec4 g=texture2D(uGr,abs(N.y)>.7?vWPos.xz*.043:vec2(vWPos.x+vWPos.z,vWPos.y)*vec2(.043,.021));float gk=1.-em*.8;c*=tx*mix(1.,.80+.40*g.r,.75*gk);
  if(abs(N.y)<.7)c*=1.-.16*gk*smoothstep(.45,.95,g.g)*g.r;
  totalEmissiveRadiance+=c*em*8.;
  if(gl>.03){float cs=clamp(dot(N,V),0.,1.);vec3 R=reflect(-V,normalize(N+(g.bgr-.5)*.05*(1.-gl)));float F=mix(.04,1.,mt)+(1.-mix(.04,1.,mt))*pow(max(1.-cs,0.),5.)*gl;vec3 sk=mix(vec3(.10,.11,.09)*(.6+vC.a*.4),skyAt(R,(1.-gl)*7.)*.7,smoothstep(-.15*(1.-gl)-.03,.15*(1.-gl)+.04,R.y));stS=sk*F*mix(vec3(1.),c*1.25,mt)*(.35+.65*gl);stK=1.;c*=1.-mt*.92;}
  }
 diffuseColor.rgb=c;stK*=gl;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_maps>',`if(vU3.z<13.5)normal=bumpN(-vViewPosition,normal,stH,.0075);`);
    /* reflets (ciel + soleil) ajoutés à la fin de l'éclairage */
    sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>',`{vec3 V=normalize(uCam-vWPos);float g=vSg.x;if(stK>.02){vec3 Rv=reflect(-V,normalize(vWn));float e=mix(12.,900.,g*g*g),sp=pow(max(dot(Rv,uSunD),0.),e)*(e*.02+.25)*(.04+.96*vSg.z+.10*step(14.5,vU3.z));reflectedLight.directDiffuse+=(stS*mix(.45,1.,gAO)+vec3(3.2,2.7,2.1)*sp*gSunV*g);}}`)})}

/* ---------- constructeur ---------- */
const _c=new THREE.Color();
export class SB{
  constructor(){this.P=[];this.N=[];this.U=[];this.C=[];this.S=[];this.I=[];this.n=0;this.col=[1,1,1];this.ly=1;this.gl=0;this.em=0;this.mt=0;this.sc=1;this.ao=1;this.M=null}
  /* matière courante : m('beton','#ccc',{gl:brillance, em:lumière, mt:métal, sc:mètres par motif}) */
  m(l,c='#ffffff',{gl=0,em=0,mt=0,sc=0}={}){this.ly=typeof l==='string'?(l==='verre'?VERRE:l==='uni'?LUM:SF[l]):l;_c.set(c);this.col=[Math.sqrt(_c.r),Math.sqrt(_c.g),Math.sqrt(_c.b)];this.gl=gl;this.em=em;this.mt=mt;this.sc=sc||[4,3,4,2.5,3,1.92,4,3.2,3.6,1.5,3.6,5,3.2,2.2,1,1][this.ly];return this}
  v(p,n,u,w,ao=1){if(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]<1e-8)n=[0,1,0];if(this.M){const e=this.M.elements,x=p[0],y=p[1],z=p[2];p=[e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]];const a=n[0],b=n[1],c=n[2];let nx=e[0]*a+e[4]*b+e[8]*c,ny=e[1]*a+e[5]*b+e[9]*c,nz=e[2]*a+e[6]*b+e[10]*c;const l=Math.hypot(nx,ny,nz)||1;n=[nx/l,ny/l,nz/l]}
    this.P.push(p[0],p[1],p[2]);this.N.push(n[0],n[1],n[2]);this.U.push(u,w);this.C.push(this.col[0],this.col[1],this.col[2],ao*this.ao);this.S.push(this.ly,this.gl,this.em,this.mt);return this.n++}
  tri(a,b,c){this.I.push(a,b,c)}
  /* les listes de construction ne servent plus une fois l'objet fabriqué : on rend la mémoire */
  vide(){this.P=[];this.N=[];this.U=[];this.C=[];this.S=[];this.I=[];this.n=0;return this}
  /* quadrilatère a,b,c,d (sens direct vu de face) ; uv en mètres selon l'horizontale et la hauteur, ou imposés */
  quad(a,b,c,d,{uv=null,n=null,ao=[1,1,1,1]}={}){const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];if(!n){n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];let l=Math.hypot(...n);if(l<1e-7){/* deux coins confondus : on prend les diagonales */const p=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],q=[d[0]-b[0],d[1]-b[1],d[2]-b[2]];n=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];l=Math.hypot(...n)||1}n=[n[0]/l,n[1]/l,n[2]/l]}
    if(!uv){const m=Array.isArray(n[0])?[0,1,2].map(k=>(n[0][k]+n[1][k]+n[2][k]+n[3][k])/4):n;const f=Math.abs(m[1])>.75?p=>[p[0],-p[2]]:(()=>{const l=Math.hypot(m[0],m[2])||1,tx=m[2]/l,tz=-m[0]/l;return p=>[p[0]*tx+p[2]*tz,p[1]]})();uv=[f(a),f(b),f(c),f(d)].map(q=>[q[0]/this.sc,q[1]/this.sc])}
    const nn=Array.isArray(n[0])?n:[n,n,n,n],i=this.v(a,nn[0],uv[0][0],uv[0][1],ao[0]);this.v(b,nn[1],uv[1][0],uv[1][1],ao[1]);this.v(c,nn[2],uv[2][0],uv[2][1],ao[2]);this.v(d,nn[3],uv[3][0],uv[3][1],ao[3]);this.I.push(i,i+1,i+2,i,i+2,i+3);return this}
  /* boîte (centre en x,z, base en y) orientée ry, arêtes adoucies de b mètres. f : faces utiles ('xXyYzZ') */
  box(x,y,z,sx,sy,sz,{ry=0,b=0,f='xXYzZ',ao=1,aob=null}={}){const c=Math.cos(ry),s=Math.sin(ry),hx=sx/2,hz=sz/2,W=(lx,ly,lz)=>[x+lx*c+lz*s,y+ly,z-lx*s+lz*c],Nn=(a,q,e)=>[a*c+e*s,q,-a*s+e*c];b=Math.min(b,sx*.45,sy*.45,sz*.45);const lo=aob??ao;
    const has=k=>f.includes(k),bx=b,X0=has('x')?-hx:-hx,A=ao;
    const F={X:has('X'),x:has('x'),Y:has('Y'),y:has('y'),Z:has('Z'),z:has('z')};
    const y0=F.y?b:0,y1=sy-(F.Y?b:0);
    if(F.Z)this.quad(W(-hx+b,y0,hz),W(hx-b,y0,hz),W(hx-b,y1,hz),W(-hx+b,y1,hz),{n:Nn(0,0,1),ao:[lo,lo,A,A]});
    if(F.z)this.quad(W(hx-b,y0,-hz),W(-hx+b,y0,-hz),W(-hx+b,y1,-hz),W(hx-b,y1,-hz),{n:Nn(0,0,-1),ao:[lo,lo,A,A]});
    if(F.X)this.quad(W(hx,y0,hz-b),W(hx,y0,-hz+b),W(hx,y1,-hz+b),W(hx,y1,hz-b),{n:Nn(1,0,0),ao:[lo,lo,A,A]});
    if(F.x)this.quad(W(-hx,y0,-hz+b),W(-hx,y0,hz-b),W(-hx,y1,hz-b),W(-hx,y1,-hz+b),{n:Nn(-1,0,0),ao:[lo,lo,A,A]});
    if(F.Y)this.quad(W(-hx+b,sy,hz-b),W(hx-b,sy,hz-b),W(hx-b,sy,-hz+b),W(-hx+b,sy,-hz+b),{n:[0,1,0],ao:[A,A,A,A]});
    if(F.y)this.quad(W(-hx+b,0,-hz+b),W(hx-b,0,-hz+b),W(hx-b,0,hz-b),W(-hx+b,0,hz-b),{n:[0,-1,0],ao:[lo,lo,lo,lo]});
    if(b>0){const nX=Nn(1,0,0),nx=Nn(-1,0,0),nZ=Nn(0,0,1),nz=Nn(0,0,-1),nY=[0,1,0],nyy=[0,-1,0];
      const vE=(sxn,szn,na,nb)=>{const p=W(sxn*(hx-b),y0,szn*hz),q=W(sxn*hx,y0,szn*(hz-b)),r=W(sxn*hx,y1,szn*(hz-b)),t=W(sxn*(hx-b),y1,szn*hz);if(sxn*szn>0)this.quad(p,q,r,t,{n:[nb,na,na,nb],ao:[lo,lo,A,A]});else this.quad(q,p,t,r,{n:[na,nb,nb,na],ao:[lo,lo,A,A]})};
      if(F.X&&F.Z)vE(1,1,nX,nZ);if(F.x&&F.Z)vE(-1,1,nx,nZ);if(F.X&&F.z)vE(1,-1,nX,nz);if(F.x&&F.z)vE(-1,-1,nx,nz);
      if(F.Y){if(F.Z)this.quad(W(-hx+b,y1,hz),W(hx-b,y1,hz),W(hx-b,sy,hz-b),W(-hx+b,sy,hz-b),{n:[nZ,nZ,nY,nY],ao:[A,A,A,A]});if(F.z)this.quad(W(hx-b,y1,-hz),W(-hx+b,y1,-hz),W(-hx+b,sy,-hz+b),W(hx-b,sy,-hz+b),{n:[nz,nz,nY,nY],ao:[A,A,A,A]});
        if(F.X)this.quad(W(hx,y1,hz-b),W(hx,y1,-hz+b),W(hx-b,sy,-hz+b),W(hx-b,sy,hz-b),{n:[nX,nX,nY,nY],ao:[A,A,A,A]});if(F.x)this.quad(W(-hx,y1,-hz+b),W(-hx,y1,hz-b),W(-hx+b,sy,hz-b),W(-hx+b,sy,-hz+b),{n:[nx,nx,nY,nY],ao:[A,A,A,A]});
        /* coins */
        const cn=(a,e,na,nb)=>{const p=W(a*(hx-b),y1,e*hz),q=W(a*hx,y1,e*(hz-b)),r=W(a*(hx-b),sy,e*(hz-b)),k=this.uv0();const i=this.v(p,nb,...k(p),A),j=this.v(q,na,...k(q),A),l=this.v(r,nY,...k(r),A);if(a*e>0)this.tri(i,j,l);else this.tri(j,i,l)};
        if(F.X&&F.Z)cn(1,1,nX,nZ);if(F.x&&F.Z)cn(-1,1,nx,nZ);if(F.X&&F.z)cn(1,-1,nX,nz);if(F.x&&F.z)cn(-1,-1,nx,nz)}
      if(F.y){if(F.Z)this.quad(W(hx-b,b,hz),W(-hx+b,b,hz),W(-hx+b,0,hz-b),W(hx-b,0,hz-b),{n:[nZ,nZ,nyy,nyy],ao:[lo,lo,lo,lo]});if(F.z)this.quad(W(-hx+b,b,-hz),W(hx-b,b,-hz),W(hx-b,0,-hz+b),W(-hx+b,0,-hz+b),{n:[nz,nz,nyy,nyy],ao:[lo,lo,lo,lo]});
        if(F.X)this.quad(W(hx,b,-hz+b),W(hx,b,hz-b),W(hx-b,0,hz-b),W(hx-b,0,-hz+b),{n:[nX,nX,nyy,nyy],ao:[lo,lo,lo,lo]});if(F.x)this.quad(W(-hx,b,hz-b),W(-hx,b,-hz+b),W(-hx+b,0,-hz+b),W(-hx+b,0,hz-b),{n:[nx,nx,nyy,nyy],ao:[lo,lo,lo,lo]})}}
    return this}
  uv0(){const s=this.sc;return p=>[(p[0]+p[2])/s,p[1]/s]}
  /* révolution d'un profil [[r,y],...] autour d'un axe vertical ; sm : lisse */
  lathe(x,y,z,prof,seg=16,{a0=0,a1=Math.PI*2,sm=true,ao=null,us=0}={}){const n=prof.length,nr=[],len=[0];for(let i=1;i<n;i++)len.push(len[i-1]+Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]));
    const sn=i=>{const a=prof[i],b=prof[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return [dy/l,-dx/l]};
    const rm=Math.max(...prof.map(p=>p[0])),per=Math.max(1,Math.round(rm*(a1-a0)/this.sc));
    for(let i=0;i<n-1;i++){const s=sn(i);let na=s,nb=s;if(sm){const pr=i>0?sn(i-1):s,nx=i<n-2?sn(i+1):s;const mk=(p,q)=>{if(p[0]*q[0]+p[1]*q[1]<.5)return null;const a=p[0]+q[0],b=p[1]+q[1],l=Math.hypot(a,b)||1;return [a/l,b/l]};na=mk(pr,s)||s;nb=mk(s,nx)||s}
      const b0=this.n;for(let k=0;k<=seg;k++){const a=a0+(a1-a0)*k/seg,c=Math.sin(a),d=Math.cos(a),u=k/seg*(us||per);this.v([x+prof[i][0]*c,y+prof[i][1],z+prof[i][0]*d],[na[0]*c,na[1],na[0]*d],u,len[i]/this.sc,ao?ao[i]:1);this.v([x+prof[i+1][0]*c,y+prof[i+1][1],z+prof[i+1][0]*d],[nb[0]*c,nb[1],nb[0]*d],u,len[i+1]/this.sc,ao?ao[i+1]:1)}
      for(let k=0;k<seg;k++){const p=b0+k*2;this.I.push(p,p+2,p+3,p,p+3,p+1)}}return this}
  cyl(x,y,z,r0,r1,h,seg=12,{cap=true,ao0=1,ao1=1}={}){this.lathe(x,y,z,[[r0,0],[r1,h]],seg,{ao:[ao0,ao1]});if(cap&&r1>0){const c=this.v([x,y+h,z],[0,1,0],x/this.sc,z/this.sc,ao1),b=this.n;for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2;this.v([x+r1*Math.sin(a),y+h,z+r1*Math.cos(a)],[0,1,0],(x+r1*Math.sin(a))/this.sc,(z+r1*Math.cos(a))/this.sc,ao1)}for(let k=0;k<seg;k++)this.I.push(c,b+k,b+k+1)}return this}
  /* tube le long de points [x,y,z] ; r nombre ou fonction */
  tube(pts,r,seg=8,{cap=false}={}){const n=pts.length,V=a=>new THREE.Vector3(a[0],a[1],a[2]),Q=pts.map(V);let up=new THREE.Vector3(0,1,0),len=0,b0=this.n;const T=[],per=Math.max(1,Math.round(6.283*(typeof r==='number'?r:r(0))/this.sc));
    for(let i=0;i<n;i++)T.push(Q[Math.min(i+1,n-1)].clone().sub(Q[Math.max(i-1,0)]).normalize());let a=new THREE.Vector3().crossVectors(T[0],Math.abs(T[0].y)>.95?new THREE.Vector3(1,0,0):up).normalize();
    for(let i=0;i<n;i++){const t=T[i];a.addScaledVector(t,-a.dot(t));if(a.lengthSq()<1e-5)a.crossVectors(t,Math.abs(t.y)>.95?new THREE.Vector3(1,0,0):up);a.normalize();const b=new THREE.Vector3().crossVectors(t,a);if(i)len+=Q[i].distanceTo(Q[i-1]);const R=typeof r==='number'?r:r(i/(n-1));
      for(let k=0;k<=seg;k++){const g=k/seg*6.28318,c=Math.cos(g),s=Math.sin(g),nx=a.x*c+b.x*s,ny=a.y*c+b.y*s,nz=a.z*c+b.z*s;this.v([Q[i].x+nx*R,Q[i].y+ny*R,Q[i].z+nz*R],[nx,ny,nz],k/seg*per,len/this.sc)}}
    for(let i=0;i<n-1;i++)for(let k=0;k<seg;k++){const p=b0+i*(seg+1)+k,q=p+seg+1;this.I.push(p,p+1,q+1,p,q+1,q)}
    return this}
  /* balayage d'un profil 2D [[latéral,hauteur]] le long de repères {p,s(côté),u(haut)} ; normales calculées par facettes, arêtes vives au-delà de 50° */
  sweep(prof,fr,{closed=false,flip=false,aof=null,uvw=null}={}){const m=prof.length,nf=fr.length,segs=closed?m:m-1,L=[0];for(let i=1;i<nf;i++)L.push(L[i-1]+Math.hypot(fr[i].p[0]-fr[i-1].p[0],fr[i].p[1]-fr[i-1].p[1],fr[i].p[2]-fr[i-1].p[2]));
    const sn=[];for(let j=0;j<segs;j++){const a=prof[j],b=prof[(j+1)%m],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;sn.push([dy/l,-dx/l])}const W=[0];for(let j=1;j<=segs;j++){const a=prof[j-1],b=prof[j%m];W.push(W[j-1]+Math.hypot(b[0]-a[0],b[1]-a[1]))}
    const avg=(p,q)=>{if(!p||!q)return p||q;if(p[0]*q[0]+p[1]*q[1]<.62)return null;const a=p[0]+q[0],b=p[1]+q[1],l=Math.hypot(a,b)||1;return [a/l,b/l]};
    /* sens des faces selon l'orientation du repère */const f0=fr[0],f1=fr[1],tt=[f1.p[0]-f0.p[0],f1.p[1]-f0.p[1],f1.p[2]-f0.p[2]],a0=f0.s,u0=f0.u,hd=(a0[1]*tt[2]-a0[2]*tt[1])*u0[0]+(a0[2]*tt[0]-a0[0]*tt[2])*u0[1]+(a0[0]*tt[1]-a0[1]*tt[0])*u0[2],wf=hd>0?!flip:flip;
    for(let j=0;j<segs;j++){const s=sn[j],na=avg(j>0||closed?sn[(j-1+segs)%segs]:s,s)||s,nb=avg(s,j<segs-1||closed?sn[(j+1)%segs]:s)||s,a=prof[j],b=prof[(j+1)%m],b0=this.n,sg=flip?-1:1;
      for(let i=0;i<nf;i++){const f=fr[i],pt=q=>[f.p[0]+f.s[0]*q[0]+f.u[0]*q[1],f.p[1]+f.s[1]*q[0]+f.u[1]*q[1],f.p[2]+f.s[2]*q[0]+f.u[2]*q[1]],nn=q=>[sg*(f.s[0]*q[0]+f.u[0]*q[1]),sg*(f.s[1]*q[0]+f.u[1]*q[1]),sg*(f.s[2]*q[0]+f.u[2]*q[1])];
        const ua=uvw?uvw(i,j,0):[L[i]/this.sc,W[j]/this.sc],ub=uvw?uvw(i,j,1):[L[i]/this.sc,W[j+1]/this.sc];this.v(pt(a),nn(na),ua[0],ua[1],aof?aof(i,j):1);this.v(pt(b),nn(nb),ub[0],ub[1],aof?aof(i,j+1):1)}
      for(let i=0;i<nf-1;i++){const p=b0+i*2;if(!wf)this.I.push(p,p+1,p+3,p,p+3,p+2);else this.I.push(p,p+3,p+1,p,p+2,p+3)}}return this}
  /* surface réglée entre deux lignes de points A et B ; normales lissées le long de la ligne */
  ruled(A,B,{ua=0,ub=null,aoA=1,aoB=1,flip=false}={}){const n=A.length,b0=this.n,sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]];let len=0;const f=v=>typeof v==='function'?v:()=>v,fa=f(aoA),fb=f(aoB);
    for(let i=0;i<n;i++){const i0=Math.max(i-1,0),i1=Math.min(i+1,n-1),t0=sub(A[i1],A[i0]),t1=sub(B[i1],B[i0]),t=[t0[0]+t1[0],t0[1]+t1[1],t0[2]+t1[2]],w=sub(B[i],A[i]);let N=[t[1]*w[2]-t[2]*w[1],t[2]*w[0]-t[0]*w[2],t[0]*w[1]-t[1]*w[0]];const l=Math.hypot(...N)||1,g=flip?-1:1;N=N.map(v=>v/l*g);
      if(i)len+=Math.hypot(...sub(A[i],A[i-1]))*.5+Math.hypot(...sub(B[i],B[i-1]))*.5;const wd=Math.hypot(...w);this.v(A[i],N,ua/this.sc,len/this.sc,fa(i));this.v(B[i],N,((ub??ua+wd))/this.sc,len/this.sc,fb(i))}
    for(let i=0;i<n-1;i++){const p=b0+i*2;if(!flip)this.I.push(p,p+2,p+3,p,p+3,p+1);else this.I.push(p,p+3,p+2,p,p+1,p+3)}return this}
  /* ajoute une géométrie three.js transformée */
  geo(g,M){const q=g.index?g.toNonIndexed():g,P=q.attributes.position,N=q.attributes.normal,U=q.attributes.uv,b=this.n,S=this.M;const v=new THREE.Vector3(),n=new THREE.Vector3(),nm=new THREE.Matrix3().getNormalMatrix(M);for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(M);n.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();this.v([v.x,v.y,v.z],[n.x,n.y,n.z],U?U.getX(i)*this.sc/this.sc:0,U?U.getY(i):0)}for(let i=0;i<P.count;i++)this.I.push(b+i);this.M=S;return this}
  geometry(){const g=new THREE.BufferGeometry(),n=this.n,C=new Uint8Array(n*4),S=new Uint8Array(n*4),N=new Int8Array(n*4),cl=v=>v<0?0:v>1?1:v;for(let i=0;i<n*4;i++)C[i]=cl(this.C[i])*255+.5;for(let i=0;i<n;i++){S[i*4]=this.S[i*4];for(let k=1;k<4;k++)S[i*4+k]=cl(this.S[i*4+k])*255+.5;for(let k=0;k<3;k++)N[i*4+k]=Math.max(-127,Math.min(127,Math.round(this.N[i*3+k]*127)))}
    g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(this.P),3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(this.U),2));g.setAttribute('aC',new THREE.BufferAttribute(C,4,true));g.setAttribute('aS',new THREE.BufferAttribute(S,4,true));
    g.setAttribute('bake',new THREE.BufferAttribute(new Uint8Array(n*4).fill(255),4,true));g.setIndex(n>65535?new THREE.BufferAttribute(new Uint32Array(this.I),1):new THREE.BufferAttribute(new Uint16Array(this.I),1));g.computeBoundingSphere();return g}
  /* objet prêt à l'emploi */
  mesh(mat,scene,{cast=true,rt=false}={}){if(!this.n)return null;const m=new THREE.Mesh(this.geometry(),mat);m.matrixAutoUpdate=false;m.receiveShadow=true;m.castShadow=cast;m.userData.rt=rt;m.userData.vb=true;if(scene)scene.add(m);return m}}

/* rangement par cases : un constructeur par case de terrain, pour ne dessiner que ce qui est visible */
export class Cells{constructor(size=140){this.s=size;this.m=new Map()}
  at(x,z){const k=Math.floor(x/this.s)+','+Math.floor(z/this.s);let b=this.m.get(k);if(!b){b=new SB();this.m.set(k,b)}return b}
  meshes(mat,scene,o){return [...this.m.values()].map(b=>b.mesh(mat,scene,o)).filter(Boolean)}}

/* deux niveaux de détail pour un même endroit */
export class LodSet{constructor(){this.L=[]}
  add(near,far,d,c,r){near.visible=true;if(far)far.visible=false;this.L.push({near,far,d,c,r,s:1})}
  update(p,k=1){for(const o of this.L){const d=Math.max(0,Math.hypot(p.x-o.c.x,p.y-o.c.y,p.z-o.c.z)-o.r),n=d<o.d*k*(o.s?1.06:.94)?1:0;if(n!==o.s){o.s=n;o.near.visible=!!n;if(o.far)o.far.visible=!n}}}}

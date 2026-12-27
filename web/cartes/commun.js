/* ==========================================================================
   OUTILS DES NOUVELLES CARTES — routes suspendues et tunnels (rubans), collisions
   rangées par cases, immeubles et objets répétés à plusieurs niveaux de détail.
   ========================================================================== */
import * as THREE from 'three';
import {GU,SUN,hook,rep,GLSL_SKY,GLSL_FOG,CARTE} from '../gfx/core.js';
import {SB,structMat} from '../gfx/struct.js';
import {shadowOnly} from '../gfx/city.js';
export const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
export const tirage=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
export const TME='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
/* courbe lisse passant par des points [x,y,z], un point tous les pas mètres */
export function courbe(C,pas=4,tension=.5){const c=new THREE.CatmullRomCurve3(C.map(p=>new THREE.Vector3(p[0],p[1],p[2])),false,'centripetal',tension);c.arcLengthDivisions=C.length*24;const n=Math.max(2,Math.round(c.getLength()/pas));return c.getSpacedPoints(n).map(v=>[v.x,v.y,v.z])}

/* ==========================================================================
   RUBANS : routes en l'air, ponts, viaducs, tunnels. P : points [x,y,z] rapprochés, hw : demi-largeur
   options : rail (barrières), trous [[s0,s1]…] (coupures à franchir), ep (épaisseur), tun {h,s0,s1} (tunnel)
   ========================================================================== */
export class Rubans{
  constructor(){this.L=[];this.G=new Map();this.D=[];this.c=40}
  add(P,hw,o={}){const n=P.length,S=[0],N=[];for(let i=1;i<n;i++)S.push(S[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][2]-P[i-1][2]));
    for(let i=0;i<n;i++){const a=P[Math.max(i-1,0)],b=P[Math.min(i+1,n-1)],x=b[0]-a[0],z=b[2]-a[2],l=Math.hypot(x,z)||1;N.push([-z/l,x/l,x/l,z/l])}
    const r=Object.assign({P,hw,S,N,len:S[n-1],rail:true,trous:[],ep:1.4,tun:null,r0:0,r1:S[n-1]},o);r.k=this.L.length;
    for(let i=0;i<n-1;i++){const m=hw+4,a=P[i],b=P[i+1];for(let u=Math.floor((Math.min(a[0],b[0])-m)/this.c);u<=Math.floor((Math.max(a[0],b[0])+m)/this.c);u++)for(let v=Math.floor((Math.min(a[2],b[2])-m)/this.c);v<=Math.floor((Math.max(a[2],b[2])+m)/this.c);v++){const k=u*4096+v;let L=this.G.get(k);if(!L)this.G.set(k,L=[]);L.push(r,i)}}
    this.L.push(r);return r}
  /* dalle plate : f(x,z) -> distance signée au bord (négatif = dedans), hauteur y */
  dalle(f,y,b,o={}){const d=Object.assign({f,y,b,ep:1.4},o);this.D.push(d);return d}
  /* parcourt les portions de ruban à la verticale d'un point */
  voir(x,z,m,cb){const L=this.G.get(Math.floor(x/this.c)*4096+Math.floor(z/this.c));if(!L)return;for(let q=0;q<L.length;q+=2){const r=L[q],i=L[q+1],a=r.P[i],b=r.P[i+1],dx=b[0]-a[0],dz=b[2]-a[2],l2=dx*dx+dz*dz;let t=((x-a[0])*dx+(z-a[2])*dz)/l2;if(t<-.16||t>1.16)continue;const l=Math.sqrt(l2),lat=((x-a[0])*-dz+(z-a[2])*dx)/l;if(lat>r.hw+m||lat<-r.hw-m)continue;t=clamp(t,0,1);cb(r,i,a[1]+(b[1]-a[1])*t,lat,r.S[i]+t*l,-dz/l,dx/l)}}
  static trou(r,s){for(const [a,b] of r.trous)if(s>a&&s<b)return true;return false}
  /* hauteur du ruban ou de la dalle juste sous gy */
  haut(x,z,gy){let h=-1e9;this.voir(x,z,.4,(r,i,y,lat,s)=>{if(y<=gy+1.6&&y>h&&!Rubans.trou(r,s))h=y});for(const d of this.D){if(d.y>gy+1.6||d.y<=h||x<d.b[0]||x>d.b[2]||z<d.b[1]||z>d.b[3])continue;if(d.f(x,z)<.3)h=d.y}return h}
  /* sol d'un tunnel (le relief au-dessus est ignoré) */
  sous(x,z,gy){let h=-1e9;this.voir(x,z,2.4,(r,i,y,lat,s)=>{const t=r.tun;if(t&&s>=t.s0&&s<=t.s1&&gy>y-6&&gy<y+t.h+.6)h=Math.max(h,y)});return h}
  /* tunnel dans lequel se trouve un point (ou null) */
  tunnel(p){let o=null;this.voir(p.x,p.z,.5,(r,i,y,lat,s,nx,nz)=>{const t=r.tun;if(t&&s>=t.s0&&s<=t.s1&&p.y>y-3&&p.y<y+t.h)o={r,y,lat,s,nx,nz,h:t.h}});return o}
  /* axe de la route suspendue juste en dessous (aide pendant le survol d'un vide) */
  guide(p){let o=null,m=9;this.voir(p.x,p.z,7,(r,i,y,lat,s,nx,nz)=>{const d=p.y-y;if(d<-3||d>14||r.tun)return;const pres=r.trous.some(([a,b])=>s>a-14&&s<b+22);if(!pres||Math.abs(lat)>r.hw+6||d>=m+4)return;m=d;o={lat,nx,nz,tx:nz,tz:-nx}});return o}
  /* barrières, murs et plafonds */
  collide(p,v,rr){const e=Math.min(rr,1.25);this.voir(p.x,p.z,1.3,(r,i,y,lat,s,nx,nz)=>{const t=r.tun,dans=t&&s>=t.s0&&s<=t.s1,al=Math.abs(lat),sg=lat<0?-1:1;
      if(dans){if(p.y<y-4||p.y>y+t.h)return;if(p.y>y+t.h-2.3){p.y=y+t.h-2.3;if(v.y>0)v.y=0}}
      else{/* dessous du tablier */if(p.y<y-1.7){if(p.y+1.9>y-r.ep&&al<r.hw){p.y=y-r.ep-1.9;if(v.y>0)v.y=0}return}if(!r.rail||p.y>y+1.7||s<r.r0||s>r.r1||Rubans.trou(r,s)||(r.libre&&r.libre.some(q=>s>q[0]&&s<q[1])))return}
      const lim=r.hw-e;if(al>lim&&al<r.hw+(dans?2:.9)){const d=(al-lim)*sg;p.x-=nx*d;p.z-=nz*d;const vn=(v.x*nx+v.z*nz)*sg;if(vn>0){v.x-=nx*vn*sg*1.25;v.z-=nz*vn*sg*1.25}}});
    for(const d of this.D)if(p.y<d.y-1.7&&p.y+1.9>d.y-d.ep&&p.x>d.b[0]&&p.x<d.b[2]&&p.z>d.b[1]&&p.z<d.b[3]&&d.f(p.x,p.z)<0){p.y=d.y-d.ep-1.9;if(v.y>0)v.y=0}}
  /* la caméra reste dans le tunnel avec la voiture */
  camera(c,car){const t=this.tunnel(car);if(!t)return false;let ok=false;this.voir(c.x,c.z,6,(r,i,y,lat,s,nx,nz)=>{const q=r.tun;if(ok||r!==t.r||s<q.s0||s>q.s1)return;ok=true;const lim=r.hw-1;if(Math.abs(lat)>lim){const d=lat-Math.sign(lat)*lim;c.x-=nx*d;c.z-=nz*d}c.y=clamp(c.y,y+1.3,y+q.h-.9)});return ok}
}

/* ==========================================================================
   COLLISIONS : boîtes (droites ou tournées) et cercles, rangés par cases de 40 m
   ========================================================================== */
export class Murs{
  constructor(){this.G=new Map();this.c=40;this.B=[];this.n=0}
  _r(x0,x1,z0,z1,o){for(let a=Math.floor((x0-3)/this.c);a<=Math.floor((x1+3)/this.c);a++)for(let b=Math.floor((z0-3)/this.c);b<=Math.floor((z1+3)/this.c);b++){const k=a*4096+b;let L=this.G.get(k);if(!L)this.G.set(k,L=[]);L.push(o)}this.n++}
  boite(x0,x1,z0,z1,top,bas=-1e9){const o={x:(x0+x1)/2,z:(z0+z1)/2,hx:(x1-x0)/2,hz:(z1-z0)/2,c:1,s:0,top,bas,b:1};this.B.push(o);this._r(x0,x1,z0,z1,o);return o}
  tournee(x,z,w,d,ry,top,bas=-1e9){const c=Math.cos(ry),s=Math.sin(ry),R=Math.hypot(w,d)/2,o={x,z,hx:w/2,hz:d/2,c,s,top,bas,b:1};this.B.push(o);this._r(x-R,x+R,z-R,z+R,o);return o}
  cercle(x,z,r,top,bas=-1e9){this._r(x-r,x+r,z-r,z+r,{x,z,r,top,bas})}
  collide(p,v,r){const L=this.G.get(Math.floor(p.x/this.c)*4096+Math.floor(p.z/this.c));if(!L)return;for(const o of L){if(p.y>o.top||p.y<o.bas-1.5)continue;const dx=p.x-o.x,dz=p.z-o.z;
      if(o.b){const u=dx*o.c-dz*o.s,w=dx*o.s+dz*o.c,pu=o.hx+r-Math.abs(u),pw=o.hz+r-Math.abs(w);if(pu<=0||pw<=0)continue;let nu=0,nw=0,d;if(pu<pw){nu=u<0?-1:1;d=pu}else{nw=w<0?-1:1;d=pw}const nx=nu*o.c+nw*o.s,nz=-nu*o.s+nw*o.c;p.x+=nx*d;p.z+=nz*d;const vn=v.x*nx+v.z*nz;if(vn<0){v.x-=nx*vn*1.05;v.z-=nz*vn*1.05}}
      else{const rr=o.r+r,d2=dx*dx+dz*dz;if(d2>=rr*rr)continue;const d=Math.sqrt(d2)||1e-3,nx=dx/d,nz=dz/d;p.x=o.x+nx*rr;p.z=o.z+nz*rr;const vn=v.x*nx+v.z*nz;if(vn<0){v.x-=nx*vn*1.2;v.z-=nz*vn*1.2}}}}
  /* rien de construit autour d'un point ? */
  libre(x,z,m){const L=this.G.get(Math.floor(x/this.c)*4096+Math.floor(z/this.c));if(!L)return true;for(const o of L){const dx=x-o.x,dz=z-o.z;if(o.b){const u=Math.abs(dx*o.c-dz*o.s),w=Math.abs(dx*o.s+dz*o.c);if(u<o.hx+m&&w<o.hz+m)return false}else if(dx*dx+dz*dz<(o.r+m)**2)return false}return true}
}

/* ==========================================================================
   MODÈLES RÉPÉTÉS : immeubles, lampadaires, fontaines… Chaque modèle existe en détaillé (près de
   la caméra) et en léger (loin) ; un seul appel de dessin par modèle et par niveau.
   Les immeubles légers portent la photo de leur propre façade, prise au chargement.
   ========================================================================== */
const PARS=`attribute vec4 iA,iS,iO;attribute vec4 iT;uniform vec4 uFd;varying float vFd;`;
const BASE_N=`float rS=sin(iA.w),rC=cos(iA.w);vec3 objectNormal=vec3(normal.x*rC+normal.z*rS,normal.y,-normal.x*rS+normal.z*rC);`;
const BASE_V=`vec3 transformed=vec3(position.x*rC+position.z*rS,position.y,-position.x*rS+position.z*rC)*iT.w+iA.xyz;{float d=distance(uCam,iA.xyz+vec3(0.,min(iO.z*.35,18.),0.));vFd=smoothstep(uFd.x,uFd.y,d-iO.w);
#ifdef LOIN
vFe=smoothstep(uFe.x,uFe.y,d-iO.w);
#endif
}`;
/* lumière propre à chaque immeuble : soleil sur les deux façades exposées (bas, haut), ciel (bas, haut) */
const LUM_I=`{float k=clamp(position.y/max(iO.z,1.),0.,1.),k2=smoothstep(0.,1.,k);vec3 an=abs(objectNormal);vec2 s=an.z>an.x?iS.xy:iS.zw;float su=mix(s.x,s.y,k2);if(objectNormal.y>.55)su=mix(max(iS.x,iS.z),max(iS.y,iS.w),smoothstep(.0,.35,k));vBake=vec2(su,mix(iO.x,iO.y,k2))*bake.xy;}`;
const DITH=`float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
function presMat(SU,fd,prop){const m=structMat(SU,{bake:!prop,wlm:prop,key:prop?'PP':'PB'}),f0=m.onBeforeCompile,U={uFd:{value:fd}};
  return hook(m,'pres'+(prop?'P':'B'),sh=>{f0.call(m,sh);Object.assign(sh.uniforms,U);sh.vertexShader=rep(sh.vertexShader,'attribute vec4 aC,aS;','attribute vec4 aC,aS;'+PARS);
    sh.vertexShader=rep(sh.vertexShader,'#include <beginnormal_vertex>',BASE_N);sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>',BASE_V);
    if(!prop)sh.vertexShader=rep(sh.vertexShader,'vBake=bake.xy;',LUM_I);sh.vertexShader=rep(sh.vertexShader,'vC=vec4(aC.rgb*aC.rgb,aC.a);',prop?'vC=vec4(aC.rgb*aC.rgb*(min(aC.r,min(aC.g,aC.b))>.985?iT.rgb*iT.rgb:vec3(1.)),aC.a);':'vC=vec4(aC.rgb*aC.rgb*(aS.x>.0567?vec3(1.):iT.rgb),aC.a);');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`varying float vFd;${DITH}\nvoid main() {`);sh.fragmentShader=rep(sh.fragmentShader,'#include <dithering_fragment>','#include <dithering_fragment>\nif(ign(gl_FragCoord.xy)<vFd)discard;')})}
/* façade photographiée : couleur, vitrage (alpha), reflets du ciel */
const FAC_L=`{vec4 t=texture2D(tF,vU);vec3 c=t.rgb*t.rgb;float g=t.a;vec3 V=normalize(uCam-vWPos),N=normalize(vWn);float cs=clamp(dot(N,V),0.,1.);vec3 R=reflect(-V,N);float F=.17+.83*pow(max(1.-cs,0.),4.5);vec3 sk=mix(vec3(.085,.095,.080),skyAt(R,2.4)*.62,smoothstep(-.03,.10,R.y));rfl=sk*F*g;totalEmissiveRadiance+=c*g*(1.-F)*${CARTE===1?'1.25':'.55'};diffuseColor.rgb=mix(c*vTi,vec3(.012,.016,.020),g);}`;
/* immeuble très lointain : une simple boîte habillée de ses photos ; un seul appel de dessin pour toute la ville */
function blocMat(tex,fe){const m=new THREE.MeshLambertMaterial({});m.defines={VBAKE:1,LOIN:1};return hook(m,'bloc',sh=>{Object.assign(sh.uniforms,{uFd:{value:new THREE.Vector4(-2,-1,0,0)},uFe:{value:fe},tF:{value:tex}});
    sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nattribute vec4 bake,iD,iR0,iR1,iR2;varying vec2 vBake;varying vec2 vU;varying vec3 vWn,vTi;uniform vec4 uFe;varying float vFe;'+PARS);
    sh.vertexShader=rep(sh.vertexShader,'#include <beginnormal_vertex>',BASE_N);sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>',BASE_V.replace('position.x*rC+position.z*rS,position.y,-position.x*rS+position.z*rC','position.x*iD.x*rC+position.z*iD.z*rS,position.y*iD.y,-position.x*iD.x*rS+position.z*iD.z*rC')+LUM_I.replace('position.y/max(iO.z,1.)','position.y')+'{vec4 r=bake.a>.7?iR0:bake.a>.4?iR1:iR2;vU=r.xy+uv*r.zw;}vWn=objectNormal;vTi=iT.rgb;');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D tF;varying vec2 vU;varying vec3 vWn,vTi;varying float vFd,vFe;vec3 rfl;${DITH}${GLSL_SKY}\nvoid main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',FAC_L);sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>','reflectedLight.directDiffuse+=rfl*mix(.5,1.,gAO);');
    sh.fragmentShader=rep(sh.fragmentShader,'#include <dithering_fragment>','#include <dithering_fragment>\nif(ign(gl_FragCoord.xy)>=vFe)discard;')})}
/* boîte unité à cinq faces ; bake.a dit quelle photo utiliser (1 façade, .5 côté, 0 toit) */
function boiteUnite(){const P=[],N=[],U=[],B=[],I=[];for(const [n,k,q] of [[[0,0,1],1,[[-.5,0,.5],[.5,0,.5],[.5,1,.5],[-.5,1,.5]]],[[0,0,-1],1,[[.5,0,-.5],[-.5,0,-.5],[-.5,1,-.5],[.5,1,-.5]]],[[1,0,0],.5,[[.5,0,.5],[.5,0,-.5],[.5,1,-.5],[.5,1,.5]]],[[-1,0,0],.5,[[-.5,0,-.5],[-.5,0,.5],[-.5,1,.5],[-.5,1,-.5]]],[[0,1,0],0,[[-.5,1,.5],[.5,1,.5],[.5,1,-.5],[-.5,1,-.5]]]]){const b=P.length/3;q.forEach((p,i)=>{P.push(...p);N.push(...n);U.push(i===1||i===2?1:0,i>1?1:0);B.push(1,1,1,k)});I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('bake',new THREE.Float32BufferAttribute(B,4));g.setIndex(I);return g}
/* immeuble lointain : photo de façade ; canal alpha = vitrage */
function loinMat(tex,fd,fe){const m=new THREE.MeshLambertMaterial({});m.defines={VBAKE:1,LOIN:1};return hook(m,'loin',sh=>{Object.assign(sh.uniforms,{uFd:{value:fd},uFe:{value:fe},tF:{value:tex}});
    sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nattribute vec4 bake;varying vec2 vBake;varying vec2 vU;varying vec3 vWn,vTi;uniform vec4 uFe;varying float vFe;'+PARS);
    sh.vertexShader=rep(sh.vertexShader,'#include <beginnormal_vertex>',BASE_N);sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>',BASE_V+LUM_I+'vU=uv;vWn=objectNormal;vTi=iT.rgb;');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D tF;varying vec2 vU;varying vec3 vWn,vTi;varying float vFd,vFe;vec3 rfl;${DITH}${GLSL_SKY}\nvoid main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',FAC_L);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>','reflectedLight.directDiffuse+=rfl*mix(.5,1.,gAO);');
    sh.fragmentShader=rep(sh.fragmentShader,'#include <dithering_fragment>','#include <dithering_fragment>\n{float q=ign(gl_FragCoord.xy);if(q>=vFd||q<vFe)discard;}')})}
/* photo de façade : couleur sans lumière (racine carrée), alpha = vitre */
const photoMat=SU=>new THREE.ShaderMaterial({side:THREE.DoubleSide,fog:false,toneMapped:false,uniforms:{uSA:SU.uSA,uIA:SU.uIA},vertexShader:'attribute vec4 aC,aS;uniform vec3 uIA[16];varying vec4 vC;varying vec3 vU3,vIv,vSg;void main(){vC=vec4(aC.rgb*aC.rgb,aC.a);float ly=floor(aS.x*255.+.5);vU3=vec3(uv,ly);vSg=aS.yzw;vIv=uIA[int(ly)];gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`precision highp float;precision highp sampler2DArray;uniform sampler2DArray uSA;varying vec4 vC;varying vec3 vU3,vIv,vSg;float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 tx=texture(uSA,vec3(vU3.xy,min(vU3.z,13.))).rgb*vIv;if(vU3.z>13.5)tx=vec3(1.);if(vU3.z>14.5){float r=hh(floor(vU3.xy)+5.);vec3 c=${CARTE===1?'mix(vec3(.030,.040,.060),mix(vec3(.44,.31,.19),vec3(.15,.31,.47),step(.5,hh(floor(vU3.xy)+9.))),step(.60,r))':'mix(vec3(.035,.045,.055),mix(vec3(.30,.26,.20),vec3(.20,.24,.28),step(.92,r)),step(.78,r))'}*vC.rgb;gl_FragColor=vec4(sqrt(c),1.);return;}
 vec3 c=vC.rgb*tx*(.35+.65*vC.a)*(1.+vSg.y*7.);gl_FragColor=vec4(sqrt(clamp(c,0.,1.)),0.);}`});

export class Modeles{
  constructor({SU,scene,renderer,px=4.4}){Object.assign(this,{SU,scene,renderer,px});this.M=new Map();this.fB=new THREE.Vector4(96,106,0,0);this.fP=new THREE.Vector4(70,80,0,0);this.fE=new THREE.Vector4(1e8,2e8,0,0);this.last=new THREE.Vector3(1e9,0,0);this.lq=new THREE.Quaternion();this.tick=0;this.fr=new THREE.Frustum();this.m4=new THREE.Matrix4();this.sp=new THREE.Sphere();this.vis=2600}
  /* near / far : constructeurs SB (origine au sol, au centre) ; prop : petit objet éclairé par la carte de lumière ; max : distance maxi */
  modele(id,near,{far=null,W=10,D=10,H=10,prop=false,max=0,ext=0,bloc=true,omb=null,mob=false,hb=0,pr=1}={}){const forme=s=>{if(!s)return null;if(!s._g){s._g=s.geometry();s.vide()}return s._g};this.M.set(id,{id,g0:forme(near),gf:forme(far),W,D,H,prop,max,ext,bloc:bloc&&!prop,omb,mob,hb:hb||H,pr,L:[]});return this}
  pose(id,x,y,z,ry=0,{t=null,s=1}={}){const m=this.M.get(id);if(!m){console.error('modèle inconnu',id);return}m.L.push({x,y,z,ry,t:t||[1,1,1],s,S:[1,1,1,1],O:[1,1]})}
  /* occlusion : boîtes pleines qui font de l'ombre (immeubles) */
  _eclaire(){const B=[],G=new Map(),C=60,key=(a,b)=>a*4096+b;for(const m of this.M.values())if(!m.prop)for(const o of m.L){const q=Math.abs(Math.sin(o.ry))>.7,w=(q?m.D:m.W)*o.s/2,d=(q?m.W:m.D)*o.s/2;const b={x0:o.x-w,x1:o.x+w,z0:o.z-d,z1:o.z+d,y1:o.y+m.H*o.s,o};B.push(b);for(let a=Math.floor(b.x0/C);a<=Math.floor(b.x1/C);a++)for(let c=Math.floor(b.z0/C);c<=Math.floor(b.z1/C);c++){const k=key(a,c);let L=G.get(k);if(!L)G.set(k,L=[]);L.push(b)}}
    const libre=(x,y,z,dx,dy,dz,moi)=>{/* rayon horizontal par cases, 420 m */const hl=Math.hypot(dx,dz),ux=dx/hl,uz=dz/hl,ty=dy/hl;for(let s=0;s<420;s+=C*.8){const L=G.get(key(Math.floor((x+ux*s)/C),Math.floor((z+uz*s)/C)));if(!L)continue;for(const b of L){if(b===moi||b.y1<y+ty*Math.max(0,s-C))continue;let t0=0,t1=420;if(Math.abs(ux)>1e-5){let a=(b.x0-x)/ux,c=(b.x1-x)/ux;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c)}else if(x<b.x0||x>b.x1)continue;if(Math.abs(uz)>1e-5){let a=(b.z0-z)/uz,c=(b.z1-z)/uz;if(a>c)[a,c]=[c,a];t0=Math.max(t0,a);t1=Math.min(t1,c)}else if(z<b.z0||z>b.z1)continue;if(t0<t1&&y+ty*t0<b.y1)return 0}}return 1};
    const A8=Array.from({length:8},(_,k)=>[Math.cos(k*Math.PI/4+.39),Math.sin(k*Math.PI/4+.39)]);
    const ciel=(x,y,z,moi)=>{let s=0;for(const [ux,uz] of A8){let h=0;for(const d of [14,30,55,95]){const L=G.get(key(Math.floor((x+ux*d)/C),Math.floor((z+uz*d)/C)));if(L)for(const b of L)if(b!==moi&&x+ux*d>b.x0&&x+ux*d<b.x1&&z+uz*d>b.z0&&z+uz*d<b.z1)h=Math.max(h,(b.y1-y)/d)}s+=1-h/Math.sqrt(1+h*h)}return s/8};
    const sx=SUN.x<0?-1:1,sz=SUN.z<0?-1:1;for(const b of B){const o=b.o,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,H=b.y1-o.y,zf=sz>0?b.z1+.5:b.z0-.5,xf=sx>0?b.x1+.5:b.x0-.5,wx=(b.x1-b.x0)*.3,wz=(b.z1-b.z0)*.3,moy=(f)=>(f(-1)+f(0)+f(1))/3,yb=o.y+Math.min(4,H*.3),yh=o.y+H*.94;
      const S=(y)=>[moy(k=>libre(cx+k*wx,y,zf,SUN.x,SUN.y,SUN.z,b)),moy(k=>libre(xf,y,cz+k*wz,SUN.x,SUN.y,SUN.z,b))],a=S(yb),c=S(yh);o.S=[a[0],c[0],a[1],c[1]];o.O=[.30+.70*ciel(cx,yb,cz,b),.42+.58*ciel(cx,yh,cz,b)]}
    this.B=B}
  /* silhouettes simples qui projettent les ombres des immeubles, rangées par cases */
  _ombres(){const C=260,G=new Map();for(const m of this.M.values()){if(m.prop&&!m.omb)continue;for(const o of m.L){const k=Math.floor(o.x/C)+','+Math.floor(o.z/C);let L=G.get(k);if(!L)G.set(k,L={P:[],I:[]});const c=Math.cos(o.ry),s=Math.sin(o.ry);
        for(const [w,h0,h1,d,x=0,z=0] of m.omb||[[m.W-1.2,-1,m.H*.985,m.D-1.2]]){const b=L.P.length/3;for(const y of [h0,h1])for(const [a,e] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const X=(x+a*w/2)*o.s,Z=(z+e*d/2)*o.s;L.P.push(o.x+X*c+Z*s,o.y+y*o.s,o.z-X*s+Z*c)}L.I.push(b,b+4,b+5,b,b+5,b+1,b+1,b+5,b+6,b+1,b+6,b+2,b+2,b+6,b+7,b+2,b+7,b+3,b+3,b+7,b+4,b+3,b+4,b,b+4,b+7,b+6,b+4,b+6,b+5)}}}
    for(const L of G.values()){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(L.P,3));g.setIndex(L.I);g.computeBoundingSphere();(this.omb=this.omb||[]).push(shadowOnly(g,this.scene))}}
  /* photos de façades de tous les immeubles dans une seule image */
  _atlas(){const L=[...this.M.values()].filter(m=>!m.prop&&m.L.length),T=[],R0=this.renderer;for(const m of L){const px=Math.min(this.px,760/m.H,520/Math.max(m.W,m.D)),h=Math.max(8,Math.ceil(m.H*px));m.r=[];T.push({m,k:0,w:Math.ceil(m.W*px),h},{m,k:1,w:Math.ceil(m.D*px),h},{m,k:2,w:Math.max(8,Math.ceil(m.W*px*.5)),h:Math.max(8,Math.ceil(m.D*px*.5))})}
    T.sort((a,b)=>b.h-a.h);const TW=2048,pad=5;let x=pad,y=pad,row=0;for(const t of T){if(x+t.w+pad>TW){x=pad;y+=row+pad;row=0}t.x=x;t.y=y;x+=t.w+pad;row=Math.max(row,t.h)}const TH=Math.min(R0.capabilities.maxTextureSize,2**Math.ceil(Math.log2(y+row+pad)));
    const rt=new THREE.WebGLRenderTarget(TW,TH,{generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});rt.texture.anisotropy=Math.min(4,R0.capabilities.getMaxAnisotropy());
    const sc=new THREE.Scene(),mt=photoMat(this.SU),cam=new THREE.OrthographicCamera(),me=new THREE.Mesh(new THREE.BufferGeometry(),mt);me.frustumCulled=false;sc.add(me);const ac=R0.autoClear,cc=R0.getClearColor(new THREE.Color()).clone(),ca=R0.getClearAlpha();R0.setRenderTarget(rt);R0.setClearColor(0x9a9a98,0);R0.clear();R0.autoClear=false;
    for(const t of T){const m=t.m,g=m.g0;me.geometry=g;const w=(t.k===1?m.D:m.W)/2,B=600;if(t.k<2){Object.assign(cam,{left:-w,right:w,top:m.H,bottom:0,near:.1,far:B*2});if(t.k===0){cam.position.set(0,0,B);cam.rotation.set(0,0,0)}else{cam.position.set(B,0,0);cam.rotation.set(0,Math.PI/2,0)}}else{Object.assign(cam,{left:-w,right:w,top:m.D/2,bottom:-m.D/2,near:.1,far:B*2});cam.position.set(0,B,0);cam.rotation.set(-Math.PI/2,0,0)}
      cam.updateProjectionMatrix();cam.updateMatrixWorld(true);rt.viewport.set(t.x,t.y,t.w,t.h);rt.scissor.set(t.x,t.y,t.w,t.h);rt.scissorTest=true;R0.setRenderTarget(rt);R0.clearDepth();R0.render(sc,cam);m.r[t.k]=[(t.x+.6)/TW,(t.y+.6)/TH,(t.w-1.2)/TW,(t.h-1.2)/TH]}
    rt.scissorTest=false;rt.viewport.set(0,0,TW,TH);R0.setRenderTarget(null);R0.autoClear=ac;R0.setClearColor(cc,ca);mt.dispose();this.atlas=rt;this.atlasTaille=[TW,TH]}
  /* coordonnées de photo pour la version légère : projection selon la face */
  _uv(m,g){/* la face entière choisit sa photo (sinon une bande étirée apparaît aux angles) */const P=g.attributes.position,N=g.attributes.normal,U=new Float32Array(P.count*2);for(let i=0;i<P.count;i++){const t=i-i%3,s=f=>N[f](t)+N[f](t+1)+N[f](t+2),x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=s('getX')/3,ny=s('getY')/3,nz=s('getZ')/3;let r,u,v;if(Math.abs(ny)>.72){r=m.r[2];u=(x+m.W/2)/m.W;v=(z*-1+m.D/2)/m.D}else if(Math.abs(nz)>=Math.abs(nx)){r=m.r[0];u=(x*(nz<0?-1:1)+m.W/2)/m.W;v=y/m.H}else{r=m.r[1];u=(z*(nx<0?1:-1)+m.D/2)/m.D;v=y/m.H}U[i*2]=r[0]+clamp(u,0,1)*r[2];U[i*2+1]=r[1]+clamp(v,0,1)*r[3]}g.setAttribute('uv',new THREE.BufferAttribute(U,2))}
  prepare(){for(const m of this.M.values())if(!m.L.length)m.g0=m.gf=null;this._eclaire();this._ombres();this._atlas();const mB=presMat(this.SU,this.fB,false),mP=presMat(this.SU,this.fP,true),mL=loinMat(this.atlas.texture,this.fB,this.fE),mPL=presMat(this.SU,new THREE.Vector4(1e8,2e8,0,0),true);this.mats=[mB,mP,mL];
    const pool=(g,mat,n)=>{const q=new THREE.InstancedBufferGeometry();q.index=g.index;for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);const a=['iA','iS','iO','iT'].map(k=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);b.setUsage(THREE.DynamicDrawUsage);q.setAttribute(k,b);return b});q.instanceCount=0;const o=new THREE.Mesh(q,mat);o.frustumCulled=false;o.matrixAutoUpdate=false;o.receiveShadow=true;o.visible=false;this.scene.add(o);return {o,q,a,n:0,max:n}};
    this.P=[];for(const m of this.M.values()){if(!m.L.length)continue;m.R=Math.hypot(m.W/2,m.H/2,m.D/2);const n=m.L.length;m.D4=['x','S','O','t'].map(()=>new Float32Array(n*4));m.L.forEach((o,i)=>{m.D4[0].set([o.x,o.y,o.z,o.ry],i*4);m.D4[1].set(o.S,i*4);m.D4[2].set([o.O[0],o.O[1],m.H,(m.ext||0)],i*4);m.D4[3].set([...o.t,o.s],i*4)});
      let gf=m.gf;m.gf=null;if(gf&&!m.prop){gf=gf.toNonIndexed();this._uv(m,gf)}m.p0=pool(m.g0,m.prop?mP:mB,Math.min(n,m.prop?260:70));m.p1=gf?pool(gf,m.prop?mPL:mL,Math.min(n,m.prop?700:n)):null;this.P.push(m);if(m.mob)this.mobiles=true}
    if(this.fE.x<1e7||this.blocs){const L=this.P.filter(m=>m.bloc),n=L.reduce((a,m)=>a+m.L.length,0);if(n){const q=new THREE.InstancedBufferGeometry(),u=boiteUnite();q.index=u.index;for(const k in u.attributes)q.setAttribute(k,u.attributes[k]);const a=['iA','iS','iO','iT','iD','iR0','iR1','iR2'].map(k=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);b.setUsage(THREE.DynamicDrawUsage);q.setAttribute(k,b);return b});q.instanceCount=0;const o=new THREE.Mesh(q,blocMat(this.atlas.texture,this.fE));o.frustumCulled=false;o.matrixAutoUpdate=false;o.receiveShadow=true;o.visible=false;this.scene.add(o);this.pB={o,q,a,n:0,max:n};for(const m of L){{const q=m.hb/m.H,z=r=>[r[0],r[1],r[2],r[3]*q];m.cst=[m.W,m.hb,m.D,0,...z(m.r[0]),...z(m.r[1]),...m.r[2]]}}}}
    return this}
  bouge(id,i,x,y,z,ry){const m=this.M.get(id);if(m&&m.D4)m.D4[0].set([x,y,z,ry],i*4)}
  _met(p,D,i,e){if(p.n>=p.max)return;const o=p.n++*4,j=i*4;for(let k=0;k<4;k++){const d=p.a[k].array,s=D[k];d[o]=s[j];d[o+1]=s[j+1];d[o+2]=s[j+2];d[o+3]=s[j+3]}p.a[2].array[o+3]=e}
  setQuality(q){if(this.blocs){const e=this.blocs[q];this.fE.set(e,e+34,0,0)}const b=[96,150,230][q],p=[62,95,150][q];this.fB.set(b,b+6,0,0);this.fP.set(p,p+9,0,0);this.pk=[1,1.5,2.2][q];this.sale=true}
  update(cam){this.tick++;const mv=this.last.distanceToSquared(cam.position),rt=Math.abs(this.lq.dot(cam.quaternion)),repos=!this.sale&&((mv<.04&&rt>.99999)||(mv<3&&rt>.9998&&this.tick%3!==0));if(repos&&!this.mobiles)return;
    this.m4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);this.fr.setFromProjectionMatrix(this.m4);if(!repos){this.sale=false;this.last.copy(cam.position);this.lq.copy(cam.quaternion)}
    const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z,sp=this.sp,pB=repos?null:this.pB,fe=this.fE;if(pB)pB.n=0;for(const m of this.P){if(repos&&!m.mob)continue;const f=m.prop?this.fP:this.fB,A=m.D4[0],n=m.L.length,mx=m.max?m.max*(this.pk||1):this.vis,R=m.R,hy=Math.min(m.H*.35,18),e=(m.ext||0)-(1-(m.pr||1))*f.x;m.p0.n=0;if(m.p1)m.p1.n=0;
      for(let i=0,j=0;i<n;i++,j+=4){const dx=A[j]-cx,dz=A[j+2]-cz;if(dx>mx||dx<-mx||dz>mx||dz<-mx)continue;const dy=A[j+1]+hy-cy,d=Math.sqrt(dx*dx+dy*dy+dz*dz)-e;if(d>mx)continue;sp.center.set(A[j],A[j+1]+m.H*.5,A[j+2]);sp.radius=R;if(!this.fr.intersectsSphere(sp))continue;if(d<f.y)this._met(m.p0,m.D4,i,e);if(pB&&m.bloc&&d>fe.x){this._met(pB,m.D4,i,e);const o=(pB.n-1)*4,c=m.cst;for(let k=0;k<4;k++){const t=pB.a[4+k].array;for(let e=0;e<4;e++)t[o+e]=c[k*4+e]}if(d>fe.y)continue}if(m.p1&&d>f.x)this._met(m.p1,m.D4,i,e)}
      for(const p of m.p1?[m.p0,m.p1]:[m.p0]){p.q.instanceCount=p.n;p.o.visible=p.n>0;if(p.n)for(const b of p.a){b.updateRange.offset=0;b.updateRange.count=p.n*4;b.needsUpdate=true}}}
    if(pB){const p=pB;p.q.instanceCount=p.n;p.o.visible=p.n>0;if(p.n)for(const b of p.a){b.updateRange.offset=0;b.updateRange.count=p.n*4;b.needsUpdate=true}}}
}

/* visibilité au ras du sol : les sols, chaussées, détails et ombres lointains que les immeubles (ou les gradins) cachent de toute façon ne sont plus dessinés */
export class Vue{
  constructor({y0=0,min=380,pente=34,haut=14,ombre=230}={}){Object.assign(this,{y0,min,pente,haut,ombre,L:[],k:0,px:1e9,pz:0,py:0,pc:null})}
  ajoute(m,{so=false,petit=0,b=null}={}){if(!b){const g=m.geometry;if(!g.boundingBox)g.computeBoundingBox();b=g.boundingBox}this.L.push({m,x:(b.min.x+b.max.x)/2,z:(b.min.z+b.max.z)/2,hx:(b.max.x-b.min.x)/2,hz:(b.max.z-b.min.z)/2,top:b.max.y,so,petit});return m}
  /* creux : {x,z,y} du stade ouvert où se trouve la caméra (les gradins cachent tout ce qui est bas) */
  maj(c,creux=null){if(++this.k%10&&creux===this.pc&&Math.abs(c.x-this.px)+Math.abs(c.z-this.pz)+Math.abs(c.y-this.py)<14)return;this.px=c.x;this.pz=c.z;this.py=c.y;this.pc=creux;const h=Math.max(0,c.y-this.y0);
    for(const q of this.L){const d=Math.hypot(Math.max(0,Math.abs(c.x-q.x)-q.hx),Math.max(0,Math.abs(c.z-q.z)-q.hz));const lim=q.so?this.ombre:creux?(q.top<creux.y+30?(Math.abs(q.x-creux.x)<q.hx+20&&Math.abs(q.z-creux.z)<q.hz+20&&q.top>creux.y-2&&!q.petit?60:-1):900):q.petit||this.min+h*this.pente+Math.max(0,q.top-this.y0-8)*this.haut,v=d<lim;if(q.m.visible!==v)q.m.visible=v}}
}

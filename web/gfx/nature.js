/* ==========================================================================
   NATURE — arbres, rochers, buissons, fleurs et herbe.
   Chaque arbre existe en 3 versions : modèle détaillé (près), modèle allégé (moyen),
   image à 16 angles de vue (loin). Le passage de l'une à l'autre est fondu.
   Les rochers sont des scans 3D de vrais rochers.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,SUN,WORLD,GLSL_FOG,GLSL_TM,GLSL_BUMP,CARTE} from './core.js';
import {texArray} from './terrain.js';

const D='assets/gfx/';
export async function loadNature(){
  const r=await fetch(D+'nature.bin');if(!r.ok)throw new Error('nature.bin');const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o0=4+n;
  const geo=q=>{const p=new Int16Array(b,o0+q.p,q.v*3),u=new Int16Array(b,o0+q.u,q.v*2),P=new Float32Array(q.v*3),U=new Float32Array(q.v*2);
    for(let i=0;i<q.v;i++){for(let k=0;k<3;k++)P[i*3+k]=p[i*3+k]/32767*q.h[k]+q.c[k];U[i*2]=u[i*2]/32767*q.us;U[i*2+1]=u[i*2+1]/32767*q.us}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(b,o0+q.n,q.v*4).slice(),4,true));g.setAttribute('uv',new THREE.BufferAttribute(U,2));
    g.setAttribute('aD',new THREE.BufferAttribute(new Uint8Array(b,o0+q.d,q.v*4).slice(),4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o0+q.i,q.k).slice(),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(...q.c),Math.hypot(...q.h));return g};
  for(const k of ['arbres','rochers','plantes'])for(const a of J[k])a.g=a.l.map(geo);return J}

export function loadBitmap(url,opt={}){return fetch(url).then(r=>{if(!r.ok)throw new Error(url);return r.blob()}).then(b=>createImageBitmap(b,{premultiplyAlpha:'none',colorSpaceConversion:'none',...opt}))}

/* ---------- morceaux de shader ---------- */
const DITH=`float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`;
const LODA=`float lodA(vec2 uv,float sz){vec2 a=dFdx(uv)*sz,b=dFdy(uv)*sz;return max(0.,.5*log2(max(dot(a,a),dot(b,b))+1e-6));}`;
const LEAF_LIGHT=`{vec3 Lv=directionalLights[0].direction;float bk=max(dot(geometry.viewDir,-Lv),0.);reflectedLight.directDiffuse+=directionalLights[0].color*diffuseColor.rgb*vec3(1.05,1.12,.40)*(bk*bk*.085+.012)*LEAFK*gSunV;}`;

/* matériau commun aux plantes en vrai relief (instances) */
function vegMat(U,fade,{cross=false,snow=true,a2c=true}={}){
  const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.alphaToCoverage=a2c;
  m.defines={SUNK:'gAO*=vV.x;gSunV*=smoothstep(.04,.62,vV.x);'+LEAF_LIGHT.replace('LEAFK','vV.y')};if(cross){m.defines.CROSS=1;m.defines.WLM=1}
  const F={value:fade};
  return hook(m,'veg'+(cross?'X':'')+(snow?'S':''),sh=>{Object.assign(sh.uniforms,U,{uFade:F});
    sh.vertexShader=rep(sh.vertexShader,'#include <common>',`#include <common>
attribute vec4 aD,iA,iB,iC;uniform float uTime;uniform vec4 uWind,uFade,uCar;varying vec3 vUL;varying vec4 vV,vT;varying vec2 vF;varying float vCt;`);
    sh.vertexShader=rep(sh.vertexShader,'#include <beginnormal_vertex>','float rS=sin(iB.x),rC=cos(iB.x);vec3 objectNormal=vec3(normal.x*rC+normal.z*rS,normal.y,-normal.x*rS+normal.z*rC);');
    sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>',`
vec3 q=position*iA.w;
#ifdef CROSS
float kB;{vec3 a=iA.xyz-uCam,b=uCar.xyz-uCam;float l=length(a),L=max(length(b),.01),t=dot(a,b)/L,r=length(a-b/L*t);kB=uCar.w>.5?max(smoothstep(1.3,3.2,r),smoothstep(L-2.5,L,t)):1.;kB*=smoothstep(1.2,3.4,l)*(uFade.w>0.?1.-smoothstep(uFade.z,uFade.w,l):1.);}
q*=vec3(.35+.65*kB,kB,.35+.65*kB);
#endif
float ph=iA.x*.061+iA.z*.047,sw=sin(uTime*1.15+ph)+.45*sin(uTime*2.7+ph*1.7);
vec3 transformed=vec3(q.x*rC+q.z*rS,q.y,-q.x*rS+q.z*rC);
#ifdef CROSS
transformed.xz+=uWind.xy*(sin(uTime*1.9+ph*3.)*.6+.4*sin(uTime*3.7+ph*9.)+.35)*uWind.z*aD.y*.16*iA.w;
#else
transformed.xz+=uWind.xy*(sw*.5+.3)*uWind.z*(q.y*q.y*.0012+aD.y*.11);
transformed+=objectNormal*(sin(uTime*4.9+ph*3.+position.x*2.1+position.y*1.7)*aD.y*.05*uWind.z);
#endif
transformed+=iA.xyz;
#ifdef CROSS
vCt=0.;vF=vec2(2.,-1.);if(kB<.02)transformed.y-=9e3;
#else
{float d=distance(uCam,iA.xyz);vCt=step(d,34.);vF=vec2(uFade.y>0.?smoothstep(uFade.x,uFade.y,d):2.,uFade.w>0.?smoothstep(uFade.z,uFade.w,d):-1.);}
#endif
#ifdef CROSS
{float cd=iB.y,ly=floor(cd/4.+.01),ce=cd-ly*4.;vUL=vec3((uv+vec2(mod(ce,2.),floor(ce/2.)))*.5,ly);}
#else
vUL=vec3(uv,floor(aD.z*255.+.5));
#endif
vV=vec4(aD.x,aD.w,iB.z,iB.w);vT=iC;`);
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`precision highp sampler2DArray;uniform sampler2DArray uVeg;varying vec3 vUL;varying vec4 vV,vT;varying vec2 vF;varying float vCt;uniform vec4 uCar;${DITH}${LODA}
/* ouverture dans le feuillage entre la caméra et la voiture */
bool carCut(vec3 p,float ig){vec3 a=p-uCam,b=uCar.xyz-uCam;float l=length(a),L=max(length(b),.01),t=dot(a,b)/L,r=length(a-b/L*t),R=mix(1.9,3.3,clamp(t/L,0.,1.));float k=max(smoothstep(R*.65,R*1.5,r),smoothstep(L-3.,L-1.,t))*smoothstep(1.6,4.2,l);return k<=ig;}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{vec4 t=texture(uVeg,vUL);float a=t.a*(1.+lodA(vUL.xy,512.)*.24),fa=max(fwidth(a),.02),ig=ign(gl_FragCoord.xy);if(ig<vF.y||ig>=vF.x)discard;if(vCt*uCar.w>.5&&carCut(vWPos,ig))discard;
 if(a<.34)discard;diffuseColor.a=clamp((a-.45)/fa+.5,0.,1.);
 vec3 c=t.rgb;float L=dot(c,vec3(.3,.59,.11));c=mix(c,vT.rgb*L*1.12,vT.a*vV.y);
 #ifdef CROSS
 c*=vT.rgb*1.35;
 #endif
 float sn=vV.z;if(sn>.01){float k=smoothstep(.40,.75,normalize(vNormal*mat3(viewMatrix)).y*.42+vV.x*.45+ (ig-.5)*.10+sn*.22);c=mix(c,vec3(.78,.83,.90),k*sn);}
 diffuseColor.rgb=c;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);normal=normalize(normal+(viewMatrix*vec4(uSunD,0.)).xyz*.22*vV.y);vec3 geometryNormal=normal;');
    sh.fragmentShader=rep(sh.fragmentShader,'#include <output_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);')})}

/* géométrie instanciée dynamique */
class Pool{
  constructor(g,mat,max,scene,at=['iA','iB','iC']){this.max=max;this.n=0;const q=this.g=new THREE.InstancedBufferGeometry();q.index=g.index;for(const k in g.attributes)q.setAttribute(k,g.attributes[k]);
    this.a=at.map(k=>{const b=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4);b.setUsage(THREE.DynamicDrawUsage);q.setAttribute(k,b);return b});q.instanceCount=0;
    this.m=new THREE.Mesh(q,mat);this.m.frustumCulled=false;this.m.matrixAutoUpdate=false;this.m.receiveShadow=true;this.m.visible=false;scene.add(this.m)}
  put(S,i){if(this.n>=this.max)return;const o=this.n++*4,j=i*4;for(let k=0;k<this.a.length;k++){const d=this.a[k].array,s=S[k];d[o]=s[j];d[o+1]=s[j+1];d[o+2]=s[j+2];d[o+3]=s[j+3]}}
  end(){this.g.instanceCount=this.n;this.m.visible=this.n>0;if(this.n)for(const b of this.a){b.updateRange.offset=0;b.updateRange.count=this.n*4;b.needsUpdate=true}this.n=0}}

/* petit tirage aléatoire indépendant (ne touche pas à celui du jeu) */
const mul=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

export function buildNature({renderer,scene,J,imp,terra,lists,env}){
  const {terrH,grassAt,desertB,snowB,free,WATER}=env,R=mul(20261223);
  const veg=texArray(renderer,J.couches.map((_,i)=>D+'v'+i+'.webp'),512,true),rockT=texArray(renderer,J.rochers.map((_,i)=>D+'r'+i+'.webp'),512,true);
  const U={uVeg:{value:veg}},UR={uTA:terra.U.uTA,uRk:{value:rockT},uRn:{value:null},uTN:{value:terra.rt.texture}},api={};
  /* ===== liste des arbres ===== */
  const name=Object.fromEntries(J.arbres.map((a,i)=>[a.n,i])),T=[];
  const pick=(w,h)=>{let s=0;for(const [,p] of w)s+=p;h*=s;for(const [n,p] of w){if((h-=p)<=0)return name[n]}return name[w[0][0]]};
  for(const p of lists.pines){const h=R(),palm=p.z>470&&p.y<46&&!p.isle&&R()<Math.min(1,(p.z-470)/90);
    const sp=palm?pick([['coco',.62],['datte',.38]],h):pick([['sapin1',.34],['sapin2',.48],['sapin3',.18]],h);
    const v=.82+R()*.36;T.push({isle:p.isle,x:p.x,y:p.y,z:p.z,s:p.s*(palm?.92:1),rot:p.rot,sp,sn:palm?0:p.sn,c:palm?[1,1,1,0]:[.62*v+R()*.16,1.10*v,.56*v+R()*.22,.45]})}
  const FALL=[[1.95,1.02,.16],[2.25,.66,.20],[2.05,1.42,.16],[2.55,1.12,1.62]];
  for(const p of lists.leaves){const h0=R(),sp=p.sp?name[p.sp]:pick([['hetreL',.24],['hetreH',.20],['orme',.22],['chene',.24],['mangue',.10]],h0),v=.85+R()*.32;
    /* même répartition de couleurs qu'avant : surtout vert, quelques arbres d'automne et en fleurs */
    const c=p.c?p.c:p.k===0?[.58*v+R()*.38,1.14*v,.26*v+R()*.18,.62]:[...FALL[p.k-1],p.k===4?.78:.72];T.push({isle:p.isle,x:p.x,y:p.y,z:p.z,s:p.s*.94,rot:p.rot,sp,sn:0,c})}
  const nT=T.length,SA=new Float32Array(nT*4),SB=new Float32Array(nT*4),SC=new Float32Array(nT*4),rad=new Float32Array(nT),hgt=new Float32Array(nT);
  T.forEach((t,i)=>{SA.set([t.x,t.y,t.z,t.s],i*4);SB.set([t.rot,t.sp,t.sn,R()],i*4);SC.set(t.c,i*4);const a=J.arbres[t.sp];rad[i]=Math.max(a.r,a.H*.55)*t.s;hgt[i]=a.H*.5*t.s});
  const SRC=[SA,SB,SC];
  const f0=new THREE.Vector4(0,0,40,48),f1=new THREE.Vector4(40,48,105,120),fI=new THREE.Vector4(105,120,0,0);
  const m0=vegMat(U,f0),m1=vegMat(U,f1);
  const P0=J.arbres.map(a=>new Pool(a.g[0],m0,48,scene)),P1=J.arbres.map(a=>new Pool(a.g[1],m1,160,scene));
  /* ----- images d'arbres au loin ----- */
  const NS=J.arbres.length,spA=J.arbres.map(a=>new THREE.Vector4(a.hw,a.hh[0],a.hh[1],a.H)),spB=J.arbres.map(a=>new THREE.Vector4(a.c[1]/(a.H*.5)-1,a.e[1]/(a.H*.5),a.f==='rond'?0:a.f==='cone'?1:2,a.r));
  const iT=new THREE.Texture(imp);iT.flipY=false;iT.encoding=THREE.sRGBEncoding;iT.generateMipmaps=true;iT.minFilter=THREE.LinearMipmapLinearFilter;iT.anisotropy=2;iT.needsUpdate=true;
  const UI={uImp:{value:iT},uSA:{value:spA},uSB:{value:spB},uFade:{value:fI},uTopP:GU.uTopP};
  const quad=new THREE.InstancedBufferGeometry();quad.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));quad.setAttribute('normal',new THREE.BufferAttribute(new Float32Array([0,1,0,0,1,0,0,1,0,0,1,0]),3));quad.setIndex([0,1,2,0,2,3]);
  quad.setAttribute('iA',new THREE.InstancedBufferAttribute(SA,4));quad.setAttribute('iB',new THREE.InstancedBufferAttribute(SB,4));quad.setAttribute('iC',new THREE.InstancedBufferAttribute(SC,4));quad.instanceCount=nT;
  const IMPV=`uniform vec4 uSA[${NS}],uSB[${NS}];`,ATLAS=`vec2 atl(float az,float ring,vec2 p,float sp){float k=mod(floor(az/.7853982+.5)+16.,8.);return vec2((k+ring*8.+p.x*.5+.5)/16.,(sp+.5-p.y*.5)/${NS}.);}`;
  const mi=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});mi.alphaToCoverage=true;mi.defines={SUNK:LEAF_LIGHT.replace('LEAFK','.8')};
  hook(mi,'imposteur',sh=>{Object.assign(sh.uniforms,UI);
    sh.vertexShader=rep(sh.vertexShader,'#include <common>',`#include <common>
attribute vec4 iA,iB,iC;uniform vec4 uFade;${IMPV}varying vec2 vQ;varying vec2 vUA;varying vec4 vT,vS;varying vec3 vX,vDi;varying float vF;${ATLAS}`);
    sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>',`
int si=int(iB.y+.5);vec4 A=uSA[si],B=uSB[si];vec3 ctr=iA.xyz+vec3(0.,A.w*.5*iA.w,0.),W=uCam-ctr;float dd=length(uCam-iA.xyz);W/=max(length(W),1e-3);vF=smoothstep(uFade.x,uFade.y,dd);
float el=asin(clamp(W.y,-1.,1.)),ring=step(.34,el);el=ring<.5?clamp(el,-.10,.34):clamp(el,.42,1.05);vec2 dh=normalize(W.xz+1e-5);
vDi=vec3(dh.x*cos(el),sin(el),dh.y*cos(el));vX=normalize(cross(vec3(0.,1.,0.),vDi));vec3 Yq=cross(vDi,vX);
vec3 transformed=ctr+vX*(position.x*A.x*iA.w)+Yq*(position.y*mix(A.y,A.z,ring)*iA.w);if(vF<=0.)transformed=vec3(0.,-9e3,0.);
vQ=position.xy;vUA=atl(atan(dh.x,dh.y)-iB.x,ring,position.xy,iB.y);vT=iC;vS=vec4(B.xyz,iB.z);`);
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D uImp;varying vec2 vQ;varying vec2 vUA;varying vec4 vT,vS;varying vec3 vX,vDi;varying float vF;${DITH}${LODA}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{vec4 t=texture2D(uImp,vUA);float a=t.a*(1.+lodA(vUA,2048.)*.30),fa=max(fwidth(a),.03);if(ign(gl_FragCoord.xy)>=vF+.001)discard;if(a<.30)discard;diffuseColor.a=clamp((a-.42)/fa+.5,0.,1.);
 vec3 c=t.rgb;float L=dot(c,vec3(.3,.59,.11)),lf=smoothstep(-.02,.06,c.g-c.r*.96);c=mix(c,vT.rgb*L*1.12,vT.a*max(lf,.35));
 if(vS.w>.01){float k=smoothstep(.02,.075,L)*.85;c=mix(c,vec3(.78,.83,.90)*(.35+min(L*9.,.75)),k*vS.w);}
 diffuseColor.rgb=c;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_begin>',`vec3 wq;{float y=(vQ.y-vS.x)/vS.y;
 if(vS.z<.5){float zz=sqrt(max(1.-vQ.x*vQ.x*.95-y*y*.8,.04));wq=normalize(vX*vQ.x+vec3(0.,1.,0.)*(y*.85+.28)+vDi*zz);}
 else{float w=vS.z<1.5?max(.08,(1.-vQ.y)*.5):.8;float xx=clamp(vQ.x/w,-1.,1.);wq=normalize(vX*xx+vDi*sqrt(max(1.-xx*xx,.02))+vec3(0.,.55,0.));}}
vec3 normal=normalize((viewMatrix*vec4(normalize(wq+uSunD*.22),0.)).xyz);vec3 geometryNormal=normal;`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <output_fragment>','gl_FragColor=vec4(outgoingLight,diffuseColor.a);')});
  const far=new THREE.Mesh(quad,mi);far.frustumCulled=false;far.matrixAutoUpdate=false;scene.add(far);
  /* ----- ombres des arbres : une seule silhouette tournée vers le soleil par arbre ----- */
  const dep=new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{uImp:UI.uImp,uSA:UI.uSA,uSB:UI.uSB,uSunD:GU.uSunD,uTopP:GU.uTopP},
    vertexShader:`attribute vec4 iA,iB;uniform vec3 uSunD;uniform float uTopP;${IMPV}varying vec2 vUA,vQ;varying float vTp;${ATLAS}
void main(){int si=int(iB.y+.5);vec4 A=uSA[si],B=uSB[si];vQ=position.xy;vTp=uTopP;vec3 c=iA.xyz+vec3(0.,A.w*.5*iA.w,0.),w;
 if(uTopP>.5){w=c+vec3(position.x,0.,-position.y)*B.w*.86*iA.w;vUA=vec2(0.);}
 else{vec3 X=normalize(cross(vec3(0.,1.,0.),uSunD)),Y=cross(uSunD,X);w=c-uSunD*A.x*.30*iA.w+X*(position.x*A.x*iA.w)+Y*(position.y*A.z*iA.w);vUA=atl(atan(uSunD.x,uSunD.z)-iB.x,1.,position.xy,iB.y);}
 gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader:`#include <packing>
uniform sampler2D uImp;varying vec2 vUA,vQ;varying float vTp;void main(){if(vTp>.5){if(dot(vQ,vQ)>1.)discard;}else if(texture2D(uImp,vUA).a<.42)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`});
  const sq=quad.clone();sq.instanceCount=nT;const shM=new THREE.Mesh(sq,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));shM.frustumCulled=false;shM.matrixAutoUpdate=false;shM.castShadow=true;shM.customDepthMaterial=dep;
  shM.onBeforeRender=()=>{sq.instanceCount=0};shM.onAfterRender=()=>{sq.instanceCount=nT};scene.add(shM);api.treeShadow=shM;

  /* ===== rochers scannés ===== */
  const rm=(f)=>{const m=new THREE.MeshLambertMaterial({});m.defines={WLM:1,SUNK:'gAO*=vRo.x;gSunV*=smoothstep(.02,.45,vRo.x);'};
    return hook(m,'roche',sh=>{Object.assign(sh.uniforms,UR,{uFade:{value:f}});
      sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nattribute vec4 aD,iA,iB,iC;uniform vec4 uFade;varying vec4 vRo;varying vec3 vUR,vWn;varying vec2 vF;');
      sh.vertexShader=rep(sh.vertexShader,'#include <beginnormal_vertex>','mat3 rM=mat3(vec3(iA.x,iB.x,iC.x),vec3(iA.y,iB.y,iC.y),vec3(iA.z,iB.z,iC.z));vec3 s2=vec3(dot(rM[0],rM[0]),dot(rM[1],rM[1]),dot(rM[2],rM[2]));vec3 objectNormal=normalize(rM*(normal.xyz/s2));');
      sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','vec3 iP=vec3(iA.w,iB.w,iC.w);vec3 transformed=rM*position+iP;vWn=objectNormal;vUR=vec3(uv,floor(aD.z*255.+.5));vRo=vec4(aD.x,0.,0.,length(rM[0]));{float d=distance(uCam,iP);vF=vec2(uFade.y>0.?smoothstep(uFade.x,uFade.y,d):2.,uFade.w>0.?smoothstep(uFade.z,uFade.w,d):-1.);}');
      sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`precision highp sampler2DArray;uniform sampler2DArray uRk,uTA;uniform sampler2D uTN;varying vec4 vRo;float rkH;varying vec3 vUR,vWn;varying vec2 vF;
#ifdef HQ
uniform sampler2DArray uRn;
#endif
${DITH}${GLSL_BUMP}
void main() {`);
      sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`{vec3 c=texture(uRk,vUR).rgb;vec3 n=normalize(vWn);
 float mac=texture2D(uTN,vWPos.xz*.061).a,ds=${CARTE?'0.':'smoothstep(1000.,1160.,vWPos.x)*(1.-smoothstep(700.,860.,vWPos.z))'};${CARTE===1?'{vec2 q=vWPos.xz;c=dot(c,vec3(.3,.59,.11))*(q.x<0.?(q.y<0.?vec3(.92,.95,1.02):vec3(.66,1.02,1.28)):(q.y<0.?vec3(1.80,.70,.38):vec3(.80,.56,1.35)));}':''}
 /* mousse et neige sur le dessus */
 {vec3 a=abs(n);vec2 q=a.y>max(a.x,a.z)?vWPos.xz:(a.x>a.z?vWPos.zy:vWPos.xy);vec3 dt=texture(uTA,vec3(q*(ds>.5?.13:.17),ds>.5?7.:${CARTE===1?'1.':'2.'})).rgb;float l=dot(dt,vec3(.3,.59,.11))*(ds>.5?4.2:4.6);rkH=l;float k=smoothstep(.7,2.2,vRo.w)*.7;c*=mix(1.,clamp(l,.45,1.6),k);}
 float up=n.y+(mac-.5)*.9;float ms=smoothstep(.55,.95,up)*(1.-ds)*${CARTE===1?'0.':'.75'};c=mix(c,vec3(.085,.115,.030)*(.7+mac*.8),ms);
 float sn=${CARTE===1?'step(vWPos.x,0.)*step(0.,vWPos.z)*.9':CARTE===2?'0.':'max(smoothstep(420.,640.,-vWPos.z),smoothstep(78.,104.,vWPos.y))*(1.-ds)'};c=mix(c,vec3(.80,.84,.90),sn*smoothstep(.30,.62,n.y+(mac-.5)*.5));
 diffuseColor.rgb=c;}`);
      sh.fragmentShader=rep(sh.fragmentShader,'#include <dithering_fragment>','#include <dithering_fragment>\n{float ig=ign(gl_FragCoord.xy);if(ig<vF.y||ig>=vF.x)discard;}');
      sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_begin>',`vec3 normal=normalize(vNormal);
#ifdef HQ
{vec3 p1=dFdx(-vViewPosition),p2=dFdy(-vViewPosition);vec2 u1=dFdx(vUR.xy),u2=dFdy(vUR.xy);vec3 a=cross(p2,normal),b=cross(normal,p1);vec3 tg=a*u1.x+b*u2.x,bt=a*u1.y+b*u2.y;float im=1./sqrt(max(max(dot(tg,tg),dot(bt,bt)),1e-12));vec3 nn=texture(uRn,vUR).xyz*2.-1.;normal=normalize(tg*im*nn.x+bt*im*nn.y+normal*nn.z);}
#endif
normal=bumpN(-vViewPosition,normal,rkH,.022*smoothstep(.7,2.2,vRo.w));
vec3 geometryNormal=normal;`)})};
  const K=[],rk=lists.rocks,GI=J.rochers.map((r,i)=>[r.k,i]),grey=GI.filter(g=>g[0]==='g').map(g=>g[1]),sandy=GI.filter(g=>g[0]==='d').map(g=>g[1]);
  const nR=rk.length,RA=new Float32Array(nR*4),RB=new Float32Array(nR*4),RCc=new Float32Array(nR*4),rR=new Float32Array(nR),rTy=new Uint8Array(nR);
  rk.forEach((q,i)=>{const e=q.m.elements,x=e[12],z=e[14],d=desertB(x,z)>.45,L=d?sandy:grey,ty=L[(q.k*7+(i%3))%L.length];RA.set([e[0],e[4],e[8],e[12]],i*4);RB.set([e[1],e[5],e[9],e[13]],i*4);RCc.set([e[2],e[6],e[10],e[14]],i*4);rR[i]=Math.hypot(e[0],e[1],e[2]);rTy[i]=ty});
  const RS=[RA,RB,RCc],rf0=new THREE.Vector4(0,0,26,32),rf1=new THREE.Vector4(26,32,95,108),rf2=new THREE.Vector4(95,108,0,0),rm0=rm(rf0),rm1=rm(rf1),rm2=rm(rf2);
  const Q0=J.rochers.map(r=>new Pool(r.g[0],rm0,70,scene)),Q1=J.rochers.map(r=>new Pool(r.g[1],rm1,170,scene)),Q2=J.rochers.map(r=>new Pool(r.g[2],rm2,260,scene));
  /* ombres des rochers : seulement pour le calcul de la lumière au chargement */
  api.rockCasters=J.rochers.map((r,t)=>{const ids=[];for(let i=0;i<nR;i++)if(rTy[i]===t&&rR[i]>.8)ids.push(i);if(!ids.length)return null;const im=new THREE.InstancedMesh(r.g[2],new THREE.MeshBasicMaterial(),ids.length),M=new THREE.Matrix4();ids.forEach((i,k)=>im.setMatrixAt(k,rk[i].m));im.castShadow=true;im.frustumCulled=false;im.visible=false;scene.add(im);return im}).filter(Boolean);

  /* ===== buissons, fougères, touffes et fleurs (décor sans collision) ===== */
  const pl=Object.fromEntries(J.plantes.map((p,i)=>[p.n,p])),KINDS=['buisson1','buisson2','buisson3','fougere','sec'],B=[];const LY=Object.fromEntries(J.couches.map((n,i)=>[n,i]));
  const add=(k,x,z,s,c,y)=>{const h=y??terrH(x,z);B.push({k,x,y:h-.06*s,z,s,rot:R()*6.283,c:c||[1,1,1,0],sn:snowB(z)>.3?.9:0})};
  const CR=[],cross=(code,x,z,s,c=[1,1,1,0],y)=>{CR.push({x,y:(y??terrH(x,z))-.03,z,s,rot:R()*6.283,code,c})};
  const tint=(v,a=.45)=>{const w=.8+R()*.4;return [.66*w*v[0],1.1*w*v[1],.36*w*v[2],a]};
  for(const b of lists.bushes){const ds=desertB(b.x,b.z)>.4;add(ds?4:(R()*3)|0,b.x,b.z,Math.max(.6,b.s*1.15),ds?null:tint([1,1,1]),b.y)}
  for(const t of T){if(t.isle||t.y>150||desertB(t.x,t.z)>.4)continue;const n=R()<.62?1+(R()*3|0):0;for(let i=0;i<n;i++){const a=R()*6.283,d=1.3+R()*3.4,x=t.x+Math.cos(a)*d,z=t.z+Math.sin(a)*d;if(grassAt(x,z)<.35&&snowB(z)<.3)continue;if(!free(x,z))continue;const r=R();add(r<.42?3:r<.62?0:r<.8?1:2,x,z,.65+R()*.6,tint([1,1,1]))}}
  for(let i=0;i<5200;i++){const x=(R()*2-1)*1400,z=(R()*2-1)*1400;if(!free(x,z))continue;const ds=desertB(x,z),g=grassAt(x,z);
    if(ds>.5){const n=2+(R()*4|0);for(let k=0;k<n;k++){const xx=x+(R()-.5)*7,zz=z+(R()-.5)*7;if(!free(xx,zz))continue;const r=R();if(r<.16)add(4,xx,zz,.5+R()*.7);else cross(LY.touffes*4+(r<.75?2:1),xx,zz,.6+R()*.7,[1.02,.93,.78,0])}}
    else if(g>.6){if(R()<.16)add((R()*3)|0,x,z,.6+R()*.8,tint([1,1,1]));const n=3+(R()*6|0),k0=R();for(let k=0;k<n;k++){const xx=x+(R()-.5)*6,zz=z+(R()-.5)*6;if(grassAt(xx,zz)<.5||!free(xx,zz))continue;cross(LY.touffes*4+(k0<.62?0:k0<.84?1:3),xx,zz,.55+R()*.6,[.92+R()*.12,1.,.80,0])}}}
  /* fleurs : mêmes prairies fleuries qu'avant, avec de vraies photos de fleurs */
  const code=c=>LY.fleursA*4+c;for(const f of lists.flowers)cross(code(f.c),f.x,f.z,f.s,[1,1,1,0],f.y);
  const nB=B.length,BA=new Float32Array(nB*4),BB=new Float32Array(nB*4),BC=new Float32Array(nB*4);B.forEach((b,i)=>{BA.set([b.x,b.y,b.z,b.s],i*4);BB.set([b.rot,0,b.sn,0],i*4);BC.set(b.c,i*4)});
  const BS=[BA,BB,BC],bf=new THREE.Vector4(0,0,62,78),bm=vegMat(U,bf);const PB=KINDS.map(k=>new Pool(pl[k].g[0],bm,150,scene));
  /* rangement des touffes et des fleurs par cases de 24 m */
  const CS=24,cells=new Map();CR.forEach(c=>{const k=Math.floor(c.x/CS)+','+Math.floor(c.z/CS);let L=cells.get(k);if(!L)cells.set(k,L=[]);L.push(c)});
  const nC=CR.length,XA=new Float32Array(nC*4),XB=new Float32Array(nC*4),XC=new Float32Array(nC*4),CL=[];let o=0;for(const L of cells.values()){const s0=o;let sx=0,sy=0,sz=0;for(const c of L){XA.set([c.x,c.y,c.z,c.s],o*4);XB.set([c.rot,c.code,0,0],o*4);XC.set(c.c,o*4);sx+=c.x;sy+=c.y;sz+=c.z;o++}CL.push({a:s0,n:L.length,x:sx/L.length,y:sy/L.length,z:sz/L.length})}
  const cg=new THREE.BufferGeometry();{const P=[],N=[],Uu=[],A=[],I=[];for(let q=0;q<2;q++){const a=q*Math.PI/2+.3,dx=Math.cos(a)*.52,dz=Math.sin(a)*.52,b=q*4;for(const [sx,y] of [[-1,0],[1,0],[1,1],[-1,1]]){P.push(dx*sx,y,dz*sx);N.push(0,1,0);Uu.push(.5+sx*.485,.985-y*.97);A.push(.42+.58*y,y*.8,0,.75)}I.push(b,b+1,b+2,b,b+2,b+3)}
    cg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));cg.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));cg.setAttribute('uv',new THREE.Float32BufferAttribute(Uu,2));cg.setAttribute('aD',new THREE.Float32BufferAttribute(A,4));cg.setIndex(I)}
  const xf=new THREE.Vector4(0,0,54,70),xm=vegMat(U,xf,{cross:true,snow:false}),PX=new Pool(cg,xm,2600,scene);

  /* ===== choix du niveau de détail et de ce qui est visible ===== */
  const fr=new THREE.Frustum(),M4=new THREE.Matrix4(),sph=new THREE.Sphere(),last=new THREE.Vector3(1e9,0,0),lq=new THREE.Quaternion();let tick=0,far1=120,farB=78,farX=70,rk0=32,rk1=108,rkF=130,dirty=true;
  const inF=(x,y,z,r)=>{sph.center.set(x,y,z);sph.radius=r;return fr.intersectsSphere(sph)};
  function update(cam){tick++;const mv=last.distanceToSquared(cam.position),rt=Math.abs(lq.dot(cam.quaternion));if(!dirty&&mv<.04&&rt>.99999)return;if(!dirty&&mv<2.2&&rt>.9998&&tick%3)return;
    dirty=false;last.copy(cam.position);lq.copy(cam.quaternion);M4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(M4);const cx=cam.position.x,cy=cam.position.y,cz=cam.position.z;
    const n0=f0.w,n1=f1.w,q1=f1.x;
    for(let i=0,j=0;i<nT;i++,j+=4){const dx=SA[j]-cx,dz=SA[j+2]-cz;if(dx>n1||dx<-n1||dz>n1||dz<-n1)continue;const dy=SA[j+1]-cy,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>n1)continue;if(!inF(SA[j],SA[j+1]+hgt[i],SA[j+2],rad[i]+3))continue;const s=SB[j+1];if(d<n0)P0[s].put(SRC,i);if(d>q1)P1[s].put(SRC,i)}
    for(let s=0;s<NS;s++){P0[s].end();P1[s].end()}
    const a0=rf0.w,a1=rf1.w;for(let i=0,j=0;i<nR;i++,j+=4){const dx=RA[j+3]-cx,dy=RB[j+3]-cy,dz=RCc[j+3]-cz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>rkF*(rR[i]+.15))continue;if(!inF(RA[j+3],RB[j+3],RCc[j+3],rR[i]*1.6+2))continue;const t=rTy[i];if(d<a0)Q0[t].put(RS,i);if(d>rf0.z&&d<a1)Q1[t].put(RS,i);if(d>rf1.z)Q2[t].put(RS,i)}
    for(let t=0;t<Q0.length;t++){Q0[t].end();Q1[t].end();Q2[t].end()}
    for(let i=0,j=0;i<nB;i++,j+=4){const dx=BA[j]-cx,dz=BA[j+2]-cz;if(dx>farB||dx<-farB||dz>farB||dz<-farB)continue;if(!inF(BA[j],BA[j+1]+1,BA[j+2],4))continue;PB[B[i].k].put(BS,i)}
    for(const p of PB)p.end();
    const XS=[XA,XB,XC];for(const c of CL){const dx=c.x-cx,dz=c.z-cz,r=farX+18;if(dx*dx+dz*dz>r*r)continue;if(!inF(c.x,c.y+1,c.z,20))continue;for(let i=c.a;i<c.a+c.n;i++)PX.put(XS,i)}PX.end()}
  Object.assign(api,{update,ready:Promise.all([veg.userData.ready,rockT.userData.ready]),T,B,CR,n:{arbres:nT,rochers:nR,plantes:nB,touffes:nC},far,
    dirty(){dirty=true},
    setQuality(q){const a=[40,58,80][q],b=[105,150,220][q];f0.z=a;f0.w=a+8;f1.x=a;f1.y=a+8;f1.z=b;f1.w=b+15;fI.x=b;fI.y=b+15;bf.z=[62,85,120][q];bf.w=bf.z+16;farB=bf.w;xf.z=[54,74,100][q];xf.w=xf.z+16;farX=xf.w;
      const r=[26,45,70][q],s=[95,140,220][q];rf0.z=r;rf0.w=r+6;rf1.x=r;rf1.y=r+6;rf1.z=s;rf1.w=s+13;rf2.x=s;rf2.y=s+13;rkF=[130,180,260][q];
      const hq=q>0;if(hq&&!UR.uRn.value)UR.uRn.value=texArray(renderer,J.rochers.map((_,i)=>D+'rn'+i+'.jpg'),512,false);for(const m of [rm0,rm1])if(!!m.defines.HQ!==hq){if(hq)m.defines.HQ=1;else delete m.defines.HQ;m.needsUpdate=true}dirty=true}});
  return api}

/* ---------- herbe 3D autour de la voiture : brins qui se couchent sur son passage ---------- */
export function buildGrass({scene,terra,N,sun}){
  const MAX=9000,P=[],I=[],BL=5;const R=mul(77);
  for(let b=0;b<BL;b++){const a=R()*6.283,r=Math.sqrt(R())*.34,x=Math.cos(a)*r,z=Math.sin(a)*r,h=.62+R()*.5,w=.030+R()*.016,an=R()*6.283,bn=.10+R()*.30,o=b*5;
    for(const [s,y] of [[-1,0],[1,0],[-.72,.5],[.72,.5],[0,1]])P.push(x,z,s*w,y*h, an,bn,y,R());I.push(o,o+1,o+3,o,o+3,o+2,o+2,o+3,o+4)}
  const g=new THREE.InstancedBufferGeometry(),ib=new THREE.InterleavedBuffer(new Float32Array(P),8);g.setAttribute('position',new THREE.InterleavedBufferAttribute(ib,3,0));g.setAttribute('pA',new THREE.InterleavedBufferAttribute(ib,4,0));g.setAttribute('pB',new THREE.InterleavedBufferAttribute(ib,4,4));g.setIndex(I);
  const off=new Float32Array(MAX*4);for(let i=0;i<MAX;i++)off.set([R(),R(),R(),R()],i*4);g.setAttribute('off',new THREE.InstancedBufferAttribute(off,4));g.instanceCount=2600;
  const U={...GU,uC:{value:new THREE.Vector2()},uR:{value:30},uGrid:{value:terra.grid},uTN:{value:terra.rt.texture},uPl:{value:new THREE.Vector3(0,-999,0)},uSh:{value:null},uShM:{value:new THREE.Matrix4()},uShK:{value:0},uSunC:{value:new THREE.Color()},uAmb:{value:new THREE.Color(.95,1.02,1.05)}};
  const m=new THREE.ShaderMaterial({uniforms:U,side:THREE.DoubleSide,toneMapped:true,fog:false,
    vertexShader:`#include <packing>
attribute vec4 pA,pB,off;uniform vec2 uC;uniform float uR,uTime,uShK;uniform sampler2D uGrid,uTN,uLM,uSh;uniform vec2 uLMk;uniform vec3 uPl,uSunD,uCam,uSunC,uAmb;uniform vec4 uWind;uniform mat4 uShM;varying vec3 vC;varying vec3 vP;varying float vK;
void main(){vec2 wp=(off.xy*2.-1.)*uR;wp=mod(wp-uC+uR,2.*uR)-uR;float d=length(wp);wp+=uC;
 float ca=cos(off.z*6.283),sa=sin(off.z*6.283);vec2 b=vec2(pA.x*ca-pA.y*sa,pA.x*sa+pA.y*ca);vec2 w=wp+b;vec2 u0=w*${(1/WORLD).toFixed(8)}+.5;vec4 gr=textureLod(uGrid,u0*${(N/(N+1)).toFixed(6)}+${(.5/(N+1)).toFixed(7)},0.);
 vec4 tn=textureLod(uTN,u0,0.);float mac=tn.a;
 float sc=(.62+.7*off.w)*(.75+mac*.6)*smoothstep(.35,.75,gr.a)*(1.-smoothstep(uR*.55,uR*.98,d));
 float an=pB.x+off.z*6.283,h=pA.w*sc*.74,y=pB.z;vec2 dir=vec2(cos(an),sin(an));
 float gust=sin(uTime*1.5+w.x*.11+w.y*.08)+.5*sin(uTime*3.3+w.x*.35-w.y*.21);vec2 bend=dir*pB.y+uWind.xy*(gust*.13+.12)*uWind.z;
 vec2 dp=w-uPl.xz;float pd=length(dp);float ps=pd<2.9&&abs(uPl.y-gr.b)<2.2?1.-pd/2.9:0.;bend+=dp/max(pd,.01)*ps*2.2;
 vec3 p=vec3(w.x,gr.b-.04,w.y);p.xz+=vec2(-dir.y,dir.x)*pA.z*(.7+.6*sc)*(1.+d*.028);p.xz+=bend*y*y*h;p.y+=y*h*(1.-.35*dot(bend,bend)*y)*(1.-ps*.75);
 vec3 n=normalize(vec3(gr.x,sqrt(max(1.-gr.x*gr.x-gr.y*gr.y,.01)),gr.y));vec4 lm=textureLod(uLM,w*uLMk.x+uLMk.y,0.);float sv=lm.r;
 if(uShK>.5){vec4 s=uShM*vec4(p+n*.1,1.);s.xyz/=s.w;vec2 e=abs(s.xy*2.-1.);float nk=1.-smoothstep(.82,.98,max(e.x,e.y));if(nk>0.&&s.z<1.){float q=step(s.z-.0015,unpackRGBAToDepth(textureLod(uSh,s.xy,0.)));sv=mix(sv,q*mix(.55,1.,sv),nk);}}
 vec3 V=normalize(uCam-p);float bk=max(dot(V,-uSunD),0.);
 vec3 c=mix(vec3(.046,.088,.018),vec3(.098,.128,.028),smoothstep(.30,.68,mac));c*=mix(.80,1.22,pB.w);c=mix(c,vec3(.23,.21,.075),step(.93,off.w)*.6);
 float ao=mix(.30,1.,y);c*=mix(.62,1.18,y);
 vC=c*(uSunC*(max(dot(n,uSunD),0.)*.92+(bk*bk*.45+.05)*y)*sv+uAmb*.30*lm.g*ao);
 vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(sc<.05)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader:`precision highp float;varying vec3 vC,vP;varying float vK;
${GLSL_FOG}
void main(){gl_FragColor=vec4(worldFog(vC,vP),1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`});
  const me=new THREE.Mesh(g,m);me.frustumCulled=false;me.matrixAutoUpdate=false;scene.add(me);
  return {mesh:me,U,update(cam,pl){const f=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);const l=Math.hypot(f.x,f.z)||1,k=U.uR.value*.62;U.uC.value.set(cam.position.x+f.x/l*k,cam.position.z+f.z/l*k);if(pl)U.uPl.value.copy(pl);else U.uPl.value.set(0,-999,0);
      if(sun.shadow.map&&sun.castShadow){U.uSh.value=sun.shadow.map.texture;U.uShM.value.copy(sun.shadow.matrix);U.uShK.value=1}else U.uShK.value=0;U.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity)},
    setQuality(q){g.instanceCount=[2600,5200,9000][q];U.uR.value=[26,34,44][q]}}}

/* ==========================================================================
   MOTEUR GRAPHIQUE — cœur commun
   Lumière du soleil, ombres précalculées, brume atmosphérique, couleurs « cinéma ».
   Tous les matériaux du jeu passent par ici : un réglage changé ici change tout le jeu.
   ========================================================================== */
import * as THREE from 'three';

/* ---------- réglages faciles à modifier ---------- */
export const LOOK={
  soleil:3.35,            // force du soleil
  couleurSoleil:'#ffe3bf',// teinte du soleil (fin d'après-midi)
  ambiance:1.32,          // lumière du ciel dans les ombres
  exposition:1.0,         // luminosité générale
  contraste:1.07,
  saturation:1.10,
  brume:.00017            // densité de la brume (0 = aucune)
};
/* carte choisie : 0 les îles, 1 l'espace, 2 méga city (retenue d'une fois sur l'autre) */
export const CARTE=(()=>{try{const u=new URLSearchParams(location.search).get('carte'),v=u!==null?+u:+(localStorage.getItem('tc-carte')||0);return v===1||v===2?v:0}catch(e){return 0}})();
if(CARTE===1)Object.assign(LOOK,{soleil:3.15,couleurSoleil:'#fff0df',ambiance:1.36,contraste:1.05,saturation:1.12,brume:.00012});
export const SUN=new THREE.Vector3(-.506,.537,.675).normalize();
export const SEA=-24,WORLD=3000;

const px=(r,g,b,a)=>{const t=new THREE.DataTexture(new Uint8Array([r,g,b,a]),1,1);t.needsUpdate=true;return t};
export const whiteTex=px(255,255,255,255);
/* uniformes partagés par tous les matériaux ; IN = 1 quand la caméra est dans un stade fermé (éclairage des projecteurs, plus de soleil) */
const IN={value:0};
export const GU={
  uIn:IN,uInS:IN,
  uTime:{value:0},uSunD:{value:SUN},uCam:{value:new THREE.Vector3()},
  uLM:{value:px(255,255,0,0)},             // carte de lumière du monde : R soleil, G ciel (occlusion), B goudron, A terre
  uLMk:{value:new THREE.Vector2(1/WORLD,.5)},
  uCar:{value:new THREE.Vector4(0,0,0,0)},                 // voiture suivie : le feuillage s'ouvre entre elle et la caméra
  uTopP:{value:0},uRT:{value:1},                           // 1 : les ombres temps réel contiennent aussi le décor
  uFogA:{value:new THREE.Vector4(LOOK.brume,.0034,SEA,1)},
  uFogC:{value:new THREE.Color(.400,.480,.575)},
  uFogS:{value:new THREE.Color(.86,.80,.70)},
  uGrade:{value:new THREE.Vector3(LOOK.exposition,LOOK.contraste,LOOK.saturation)},
  uWind:{value:new THREE.Vector4(.8,.6,1,0)},
  uSkyT:{value:null}                       // panorama du ciel, pour les reflets
};
if(CARTE===1){GU.uFogC.value.setRGB(.215,.180,.410);GU.uFogS.value.setRGB(.60,.44,.62)}
/* lumière ambiante du ciel photographié (harmoniques sphériques calculées hors ligne) */
export const SKY_SH=CARTE===1?[[.6401,.6117,.8967],[.16,.19,.27],[-.0743,-.0947,-.0551],[.0467,.0613,.0503],[.0313,.0464,.0425],[-.0557,-.0623,-.0316],[.1232,.1163,.1484],[-.0562,-.0368,-.0083],[.0591,.0452,.1268]]:CARTE===2?[[.945,.965,.935],[.0,.05,.145],[.0724,.0921,.0996],[-.0218,-.0582,-.088],[-.037,-.0574,-.0784],[.0952,.1104,.1161],[.1819,.1876,.1605],[-.1801,-.1521,-.1226],[.2049,.1953,.1475]]:[[.8997,.9754,.9753],[-.1369,.0015,.329],[.0724,.0921,.0996],[-.0218,-.0582,-.088],[-.037,-.0574,-.0784],[.0952,.1104,.1161],[.2019,.2076,.1805],[-.1801,-.1521,-.1226],[.2349,.2253,.1675]];

/* ---------- GLSL commun ---------- */
export const GLSL_TM=`
/* courbe de rendu douce (hautes lumières filmiques, couleurs conservées) + étalonnage */
uniform vec3 uGrade;
vec3 filmTM(vec3 c){c=max(c*uGrade.x,vec3(0.));
  float l0=dot(c,vec3(.2627,.678,.0593));
  vec3 a=c*(c*1.05+.030)/(c*(c*.98+.42)+.115);           /* épaule filmique */
  float l=dot(a,vec3(.2627,.678,.0593));
  a=mix(vec3(l),a,uGrade.z);
  a=mix(a,a*a*(3.-2.*a),(uGrade.y-1.)*2.2);               /* léger contraste en S */
  return clamp(a,0.,1.);}`;
export const GLSL_FOG=`
uniform vec4 uFogA;uniform vec3 uFogC,uFogS,uSunD,uCam;
vec3 worldFog(vec3 col,vec3 wp){vec3 v=wp-uCam;float d=length(v);vec3 r=v/max(d,1e-3);
  float h0=max(uCam.y-uFogA.z,0.),h1=max(wp.y-uFogA.z,0.);
  float od=uFogA.x*d*(exp(-h0*uFogA.y)+exp(-h1*uFogA.y))*.5;
  float f=1.-exp(-od*(.35+.65*clamp(od*2.2,0.,1.)));
  float s=max(dot(r,uSunD),0.);vec3 hz=mix(uFogC,uFogS,s*s*s*.75);
  return mix(col,hz,min(f,.96));}`;

/* couleur du ciel dans une direction (pour les reflets) */
export const GLSL_SKY=`uniform sampler2D uSkyT;uniform float uInS;
/* reflet de la salle : charpente sombre, rangées de projecteurs, écran central, anneaux de LED */
vec3 domeAt(vec3 d,float lod){float y=max(d.y,.03);vec2 p=d.xz/y;float r=length(p),w=.05+lod*.045;vec3 c=mix(vec3(.030,.036,.055),vec3(.012,.014,.022),smoothstep(.1,.9,y));
 vec2 q=abs(fract(vec2(p.x*1.15,p.y*1.6)+.5)-.5);float l=smoothstep(.17+w,.17-w,q.x)*smoothstep(.07+w,.07-w,q.y)*step(r,3.2);c+=vec3(2.5,2.6,2.9)*l*(1.-smoothstep(1.2,3.2,r))/(1.+lod*.9);
 c+=vec3(.9,.95,1.2)*smoothstep(.36+w*2.,.36-w*2.,max(abs(p.x),abs(p.y)))*.55;c+=mix(vec3(.60,.22,.05),vec3(.06,.24,.75),smoothstep(-.4,.4,d.x))*exp(-y*7.)*.55;return c;}
vec3 invTM(vec3 y){y=min(y,vec3(.97));vec3 A=1.05-.98*y,B=.030-.42*y,C2=-.115*y;return (-B+sqrt(max(B*B-4.*A*C2,vec3(0.))))/(2.*A);}
vec3 skyAt(vec3 d,float lod){if(uInS>.5)return domeAt(d,lod);float u=atan(d.x,-d.z)/6.2831853+.5,v=(asin(clamp(d.y,.012,1.))+.13962634)/1.71042267;return invTM(textureLod(uSkyT,vec2(u,v),lod).rgb);}`;
/* relief à partir d'une simple valeur de hauteur (sans carte de normales) */
export const GLSL_BUMP=`vec3 bumpN(vec3 vp,vec3 n,float h,float k){vec3 sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec2 dh=clamp(vec2(dFdx(h),dFdy(h)),-.6,.6)*k;return normalize(abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2)+n*1e-7);}`;

/* ---------- on remplace les briques de three.js AVANT toute compilation ---------- */
const C=THREE.ShaderChunk;
C.fog_pars_vertex=`#ifdef USE_FOG
varying vec3 vWPos;uniform vec3 uCam;
#endif`;
C.fog_vertex=`#ifdef USE_FOG
vWPos=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz+uCam;
#endif`;
C.fog_pars_fragment=`#ifdef USE_FOG
varying vec3 vWPos;uniform vec3 fogColor;uniform sampler2D uLM;uniform vec2 uLMk;uniform float uRT,uTime,uIn;
#ifdef VBAKE
varying vec2 vBake;
#endif
${GLSL_FOG}
#endif`;
C.fog_fragment=`#ifdef USE_FOG
gl_FragColor.rgb=worldFog(gl_FragColor.rgb,vWPos);
#endif`;
C.tonemapping_pars_fragment=C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }',GLSL_TM+'\nvec3 CustomToneMapping( vec3 color ) { return filmTM( color ); }');
/* brume avant la courbe de rendu */
for(const k of ['meshlambert','meshphysical','meshbasic','meshstandard','meshphong','points','sprite','linebasic'])for(const s of ['frag']){const n=k+'_'+s;if(C[n]&&C[n].includes('#include <tonemapping_fragment>')&&C[n].includes('#include <fog_fragment>')){C[n]=C[n].replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>','#include <fog_fragment>\n#include <tonemapping_fragment>')}}
for(const k in THREE.ShaderLib){const S=THREE.ShaderLib[k];if(S.fragmentShader&&S.fragmentShader.includes('#include <tonemapping_fragment>')&&S.fragmentShader.includes('#include <fog_fragment>')){S.fragmentShader=S.fragmentShader.replace('#include <fog_fragment>','').replace('#include <tonemapping_fragment>','#include <fog_fragment>\n#include <tonemapping_fragment>')}}
/* lumière : soleil × ombre précalculée × ombre temps réel ; ciel × occlusion */
C.lights_fragment_begin=C.lights_fragment_begin
 .replace('IncidentLight directLight;',`float gSunV=1.,gAO=1.;
#if defined(USE_FOG)&&defined(WLM)
{vec2 lu=vWPos.xz*uLMk.x+uLMk.y;vec4 lmT=texture2D(uLM,lu);
#ifdef WLMB
vec2 le=vec2(1.5,.55)*uLMk.x;lmT=(lmT*2.+texture2D(uLM,lu+le)+texture2D(uLM,lu-le)+texture2D(uLM,lu+vec2(-le.y,le.x))+texture2D(uLM,lu-vec2(-le.y,le.x)))/6.;
#endif
gSunV=lmT.r;gAO=lmT.g;}
#endif
#if defined(USE_FOG)&&defined(VBAKE)
gSunV*=vBake.x;gAO*=vBake.y;
#endif
#ifdef USE_FOG
if(uIn>.5){gSunV=1.;gAO=1.;}
#endif
#ifdef SUNK
SUNK
#endif
gAO+=.34*(1.-gAO)*(1.-gAO); /* lumière renvoyée par le décor : jamais de noir complet dans les recoins */
IncidentLight directLight;`)
 .replace('directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;',
`{vec4 sc=vDirectionalShadowCoord[ i ];float rs=receiveShadow?getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, sc ):1.;
vec2 se=abs(sc.xy/sc.w*2.-1.);float nk=(1.-smoothstep(.82,.98,max(se.x,se.y)));
#ifdef USE_FOG
if(receiveShadow)gSunV=mix(gSunV,rs*mix(.55,1.,gSunV),nk);
#else
gSunV*=mix(1.,rs,nk);
#endif
directLight.color*=gSunV;}`)
 .replace('RE_Direct( directLight, geometry, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT','#if !( defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS ) )\n\t\tdirectLight.color*=gSunV;\n\t\t#endif\n\t\tRE_Direct( directLight, geometry, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_RECT')
 .replace('irradiance += getLightProbeIrradiance( lightProbe, geometry.normal );','#ifndef STANDARD\n\tirradiance += getLightProbeIrradiance( lightProbe, geometry.normal )*gAO;\n\t#endif');
C.aomap_fragment+=`
#ifdef STANDARD
reflectedLight.indirectDiffuse*=gAO;reflectedLight.indirectSpecular*=mix(.35,1.,gAO)*mix(.55,1.,gSunV);
#endif`;
/* ombres temps réel : comparaison bilinéaire (4 lectures) ou douce (16 lectures) */
C.shadowmap_pars_fragment=C.shadowmap_pars_fragment.replace(/float getShadow\( sampler2D shadowMap[\s\S]*?return shadow;\s*\}/,`
float shB(sampler2D m,vec2 sz,vec2 uv,float z){vec2 p=uv*sz-.5,f=fract(p);vec2 b=(floor(p)+.5)/sz,e=1./sz;
  vec4 s=vec4(texture2DCompare(m,b,z),texture2DCompare(m,b+vec2(e.x,0.),z),texture2DCompare(m,b+vec2(0.,e.y),z),texture2DCompare(m,b+e,z));return mix(mix(s.x,s.y,f.x),mix(s.z,s.w,f.x),f.y);}
float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowBias, float shadowRadius, vec4 shadowCoord ){
  shadowCoord.xyz/=shadowCoord.w;shadowCoord.z+=shadowBias;
  if(shadowCoord.x<=0.||shadowCoord.x>=1.||shadowCoord.y<=0.||shadowCoord.y>=1.||shadowCoord.z>1.)return 1.;
#if defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 e=1.1/shadowMapSize;return (shB(shadowMap,shadowMapSize,shadowCoord.xy+e*vec2(-.9,-.4),shadowCoord.z)+shB(shadowMap,shadowMapSize,shadowCoord.xy+e*vec2(.4,-.9),shadowCoord.z)+shB(shadowMap,shadowMapSize,shadowCoord.xy+e*vec2(.9,.4),shadowCoord.z)+shB(shadowMap,shadowMapSize,shadowCoord.xy+e*vec2(-.4,.9),shadowCoord.z))*.25;
#else
  return shB(shadowMap,shadowMapSize,shadowCoord.xy,shadowCoord.z);
#endif
}`);
if(!C.lights_fragment_begin.includes('gSunV=mix(')||!C.shadowmap_pars_fragment.includes('float shB'))console.error('gfx: patch lumière incomplet');

/* à appeler avant chaque image */
export const setCam=c=>GU.uCam.value.copy(c.position);

/* chaque matériau reçoit les uniformes communs */
const base=function(sh){Object.assign(sh.uniforms,GU)};
Object.defineProperty(THREE.Material.prototype,'onBeforeCompile',{configurable:true,get(){return this._obc||base},
  set(f){const g=function(sh,r){Object.assign(sh.uniforms,GU);f.call(this,sh,r)};g.toString=()=>f.toString();this._obc=g}});
/* modifier un matériau : hook(mat,'clé',sh=>{...}) */
export function hook(m,key,fn,defs){if(defs)m.defines=Object.assign(m.defines||{},defs);m.onBeforeCompile=fn;m.customProgramCacheKey=()=>key;return m}
export const rep=(s,a,b)=>{if(!s.includes(a))console.error('gfx: motif absent',a.slice(0,60));return s.replace(a,b)};
/* matériau « monde » léger : diffus + lumière précalculée */
export function worldMat(o={},defs={WLM:1}){const m=new THREE.MeshLambertMaterial(o);m.defines=Object.assign(m.defines||{},defs);return m}
/* attributs « bake » (soleil, occlusion) par sommet */
export const VB_PARS='attribute vec2 bake;varying vec2 vBake;',VB_MAIN='vBake=bake;';

/* ---------- ciel : panorama photo + planètes + montagnes lointaines ---------- */
export function makeSky(texLo){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,toneMapped:false,
    uniforms:{tS:{value:texLo},uSunD:GU.uSunD,uHDR:{value:0},uGrade:GU.uGrade,uFogC:GU.uFogC},
    vertexShader:`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader:`precision highp float;uniform sampler2D tS;uniform vec3 uSunD;uniform float uHDR;varying vec3 vD;
const float PI2=6.2831853;
vec3 invTM(vec3 y){y=min(y,vec3(.985));vec3 A=1.05-.98*y,B=.030-.42*y,C2=-.115*y;return (-B+sqrt(max(B*B-4.*A*C2,vec3(0.))))/(2.*A);}
void main(){vec3 d=normalize(vD);float u=atan(d.x,-d.z)/PI2+.5,el=asin(clamp(d.y,-1.,1.));
  float v=(el+.13962634)/1.71042267;
  /* pas de couture à la jonction gauche/droite */
  vec2 uv=vec2(u,clamp(v,.002,.998));vec2 dx=dFdx(uv),dy=dFdy(uv);if(abs(dx.x)>.5)dx.x-=sign(dx.x);if(abs(dy.x)>.5)dy.x-=sign(dy.x);
  vec3 c=textureGrad(tS,uv,dx,dy).rgb;
  float s=max(dot(d,uSunD),0.);
  if(uHDR>.5){c=invTM(c*(1.-.46*pow(s,26.)));c+=vec3(1.,.86,.62)*(pow(s,6000.)*42.+pow(s,900.)*1.6+pow(s,120.)*.32+pow(s,24.)*.07);gl_FragColor=vec4(c,1.);}
  else{c*=1.-.46*pow(s,26.);c+=vec3(1.,.88,.66)*(pow(s,7000.)*2.2+pow(s,1500.)*.42+pow(s,170.)*.15+pow(s,30.)*.05);gl_FragColor=vec4(c,1.);
#include <encodings_fragment>
  }}`});
  const s=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),m);s.frustumCulled=false;s.renderOrder=900;s.matrixAutoUpdate=false;s.userData.sky=true;return s}

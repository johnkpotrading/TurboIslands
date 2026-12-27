/* ==========================================================================
   EAU — mer et lacs : transparence près du bord, écume, reflets du ciel photographié,
   scintillement du soleil. Un seul matériau léger, valable pour tous les appareils.
   ========================================================================== */
import * as THREE from 'three';
import {GU,SEA,WORLD,GLSL_FOG,GLSL_TM,CARTE} from './core.js';

/* mer de nébuleuse : nuages lumineux en profondeur, étoiles, brume claire autour des mondes */
function buildNebuleuse({scene,grid,N,spl}){const m=new THREE.ShaderMaterial({fog:false,toneMapped:true,uniforms:{...GU,tG:{value:grid},tS:{value:spl}},
  vertexShader:`varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`precision highp float;uniform sampler2D tG,tS;uniform float uTime;varying vec3 vP;
${GLSL_FOG}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){s+=a*n(p);a*=.5;p=mat2(1.6,1.2,-1.2,1.6)*p+13.7;}return s/.94;}
void main(){vec3 V=vP-uCam;float dist=length(V);V/=dist;float far=smoothstep(250.,2600.,dist);vec2 w=vP.xz;float t=uTime;
 /* trois couches à des profondeurs différentes : effet de volume */
 vec2 d=V.xz/max(-V.y,.10);vec2 p0=w*.0032+vec2(t*.0022,-t*.0014),p1=(w+d*70.)*.0052+vec2(-t*.0016,t*.0024),p2=(w+d*190.)*.0095;
 vec2 q=vec2(fb(p1+3.1),fb(p1*1.1+9.4))-.5;float a=fb(p0+q*1.5),b=fb(p1+q*2.3+5.),c2=fb(p2+q*1.2);
 vec3 c=vec3(.012,.010,.040);
 c+=mix(vec3(.02,.10,.42),vec3(.05,.52,.72),smoothstep(.45,.85,b))*smoothstep(.40,.80,b)*.62;
 c+=mix(vec3(.30,.04,.42),vec3(.95,.28,.52),smoothstep(.50,.88,a))*smoothstep(.44,.82,a)*.66;
 c+=vec3(1.,.66,.40)*pow(clamp(a*b*1.9-.48,0.,1.),2.)*2.2;c*=1.-.45*smoothstep(.52,.75,c2)*(1.-far);
 /* étoiles sous les nuages */
 if(dist<1400.){vec2 s=(w+d*260.)*.055,i=floor(s);float r=h(i);vec2 o=fract(s)-.5-(vec2(h(i+3.),h(i+7.))-.5)*.7;float k=step(.86,r)*exp(-dot(o,o)*mix(260.,70.,h(i+11.)))*(.6+.4*sin(t*2.2+r*90.));c+=vec3(.9,.95,1.)*k*1.6*(1.-smoothstep(.35,.75,a))*(1.-smoothstep(700.,1400.,dist));}
 /* brume lumineuse au contact des falaises */
 vec2 gu=(w*${(1/WORLD).toFixed(8)}+.5)*${(N/(N+1)).toFixed(6)}+${(.5/(N+1)).toFixed(7)};float inW=step(abs(gu.x-.5),.5)*step(abs(gu.y-.5),.5);float dp=${(-SEA).toFixed(1)}*-1.-texture2D(tG,gu).b;float bd=inW*(1.-smoothstep(2.,72.,dp))*(1.-smoothstep(.02,.4,texture2D(tS,gu).a));
 c=mix(c,mix(vec3(.34,.22,.72),vec3(.20,.50,.82),smoothstep(.35,.65,b)),bd*(.42+.34*a));
 c=mix(c,uFogC,far*.86);gl_FragColor=vec4(c,1.);
 #include <tonemapping_fragment>
 #include <encodings_fragment>
}`});
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(26000,26000,1,1).rotateX(-Math.PI/2),m);sea.position.y=SEA;sea.renderOrder=7;sea.matrixAutoUpdate=false;sea.updateMatrix();sea.userData.water=true;scene.add(sea);return {sea,lakes:[]}}

export function buildWater({scene,grid,N,normalTex,skyTex,lakes,spl}){if(CARTE===1)return buildNebuleuse({scene,grid,N,spl});
  const mk=(level,lake)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,fog:false,toneMapped:true,
    uniforms:{...GU,tN:{value:normalTex},tG:{value:grid},tS:{value:skyTex},uLv:{value:level},uLake:{value:lake?1:0}},
    vertexShader:`varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;uniform sampler2D tN,tG,tS,uLM;uniform vec2 uLMk;uniform float uTime,uLv,uLake;varying vec3 vP;
${GLSL_FOG}
vec3 invTM(vec3 y){y=min(y,vec3(.97));vec3 A=1.05-.98*y,B=.030-.42*y,C2=-.115*y;return (-B+sqrt(max(B*B-4.*A*C2,vec3(0.))))/(2.*A);}
vec3 skyAt(vec3 d,float lod){float u=atan(d.x,-d.z)/6.2831853+.5,v=(asin(clamp(d.y,.012,1.))+.13962634)/1.71042267;return invTM(textureLod(tS,vec2(u,v),lod).rgb);}
void main(){vec2 w=vP.xz;vec3 V=uCam-vP;float dist=length(V);V/=dist;
  float far=smoothstep(60.,900.,dist);
  vec2 n1=texture2D(tN,w*.031+vec2(uTime*.018,uTime*.011)).xy*2.-1.;
  vec2 n2=texture2D(tN,w*.0113-vec2(uTime*.007,uTime*.012)).xy*2.-1.;
  vec2 n3=texture2D(tN,w*.117+vec2(-uTime*.05,uTime*.036)).xy*2.-1.;
  float amp=mix(.30,.20,uLake);vec2 nn=(n1*.55+n2*.75+n3*.45*(1.-smoothstep(20.,160.,dist)))*amp*mix(1.,.55,far);
  vec3 N=normalize(vec3(nn.x,1.,nn.y));
  vec2 gu=(w*${(1/WORLD).toFixed(8)}+.5)*${(N/(N+1)).toFixed(6)}+${(.5/(N+1)).toFixed(7)};
  float inW=step(abs(gu.x-.5),.5)*step(abs(gu.y-.5),.5);float hb=texture2D(tG,gu).b;float depth=mix(40.,uLv-hb,inW);
  if(depth<-.35)discard;
  vec4 lm=mix(vec4(1.),texture2D(uLM,w*uLMk.x+uLMk.y),inW);float sunV=lm.r;
  float path=max(depth,0.)/max(V.y,.22);
  vec3 absb=exp(-path*vec3(.42,.105,.075));
  vec3 shallow=mix(vec3(.10,.44,.42),vec3(.09,.34,.36),uLake),deep=mix(vec3(.007,.080,.150),vec3(.010,.085,.125),uLake);
  vec3 body=mix(deep,shallow,absb.g*absb.g)*(.55+.75*sunV);
  float cv=clamp(dot(N,V),0.,1.);float F=.02+.98*pow(max(1.-min(cv+.10+.10*far,1.),0.),5.);
  vec3 R=reflect(-V,N);R.y=abs(R.y)+.10+.16*far;R=normalize(R);vec3 sk=skyAt(R,mix(1.5,3.6,far));float sl=dot(sk,vec3(.3,.59,.11));sk=mix(vec3(sl),sk,1.45)*vec3(.34,.45,.56)/(1.+sl*.30);
  vec3 c=mix(body,sk,F);
  vec3 H=normalize(V+uSunD);float sp=pow(max(dot(N,H),0.),mix(520.,170.,far));vec3 Ng=normalize(vec3(nn.x*2.6+n3.x*.22,1.,nn.y*2.6+n3.y*.22));float gl=pow(max(dot(Ng,H),0.),900.);
  c+=vec3(1.,.88,.68)*(sp*3.2+gl*14.*(1.-far*.6))*sunV;
  /* écume qui va et vient sur le rivage */
  float sw=sin(uTime*.9+w.x*.05+w.y*.043+n2.x*2.5)*.5+.5;float fz=depth-.10-sw*.42*(1.-uLake*.6);
  float fn=n1.x*.5+n3.y*.9+n2.y*.5;float foam=(1.-smoothstep(.0,mix(.95,.38,uLake),fz))*smoothstep(-.35,.45,fn+.18);
  float band=(1.-smoothstep(.0,.18,abs(depth-1.35-sw*1.0+fn*.55)))*smoothstep(-.15,.55,fn)*(1.-uLake);foam=clamp(foam+band*.6,0.,1.)*inW;
  c=mix(c,vec3(.92,.96,.98)*(.42+.95*sunV),foam*.86);
  float a=clamp(1.-dot(absb,vec3(.33)),0.,1.);a=max(a,F);a=max(a*smoothstep(-.06,.35,depth),foam);
  c=worldFog(c,vP);
  gl_FragColor=vec4(c,a);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
}`});
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(26000,26000,1,1).rotateX(-Math.PI/2),mk(SEA,false));sea.position.y=SEA;sea.renderOrder=5;sea.matrixAutoUpdate=false;sea.updateMatrix();sea.userData.water=true;scene.add(sea);
  const lk=lakes.map(l=>{const m=new THREE.Mesh(new THREE.CircleGeometry(l.r+60,64).rotateX(-Math.PI/2),mk(l.y,true));m.position.set(l.x,l.y,l.z);m.renderOrder=5;m.matrixAutoUpdate=false;m.updateMatrix();m.userData.water=true;scene.add(m);return m});
  return {sea,lakes:lk}}

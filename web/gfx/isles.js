/* ==========================================================================
   LIEUX FANTASTIQUES — îles flottantes et leurs temples, faisceaux de téléportation,
   portails magiques, cascades, cristaux, grand anneau, ponts, arène du Knockout.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_BUMP,GLSL_SKY,GLSL_FOG,CARTE} from './core.js';
import {SB} from './struct.js';
const T2=Math.PI*2,lerp=(a,b,t)=>a+(b-a)*t,TME='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
const h1=(x,s=0)=>{const v=Math.sin(x*127.1+s*311.7)*43758.5453;return v-Math.floor(v)};
const n1=(x,s)=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return lerp(h1(i,s),h1(i+1,s),u)};
const n2=(x,y,s)=>{const j=Math.floor(y),f=y-j,u=f*f*(3-2*f);return lerp(n1(x+j*37.7,s),n1(x+(j+1)*37.7,s),u)};

/* roche et herbe des îles : projection par les trois axes, herbe sur le dessus, terre et racines sous le bord */
export function isleMat(TU){const m=new THREE.MeshLambertMaterial({});m.defines={VBAKE:1};return hook(m,'ile',sh=>{Object.assign(sh.uniforms,{uTA:TU.uTA,uTN:TU.uTN});
  sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nattribute vec4 bake;attribute float aE;varying vec2 vBake;varying vec3 vWn;varying float vE;');sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvBake=bake.xy;vE=aE;vWn=normalize(mat3(modelMatrix)*objectNormal);');
  sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`precision highp sampler2DArray;uniform sampler2DArray uTA;uniform sampler2D uTN;varying vec3 vWn;varying float vE;float iH;${GLSL_BUMP}
vec3 T(vec2 u,float l){return texture(uTA,vec3(u,${CARTE===1?'l==2.?1.:l==3.?7.:0.':'l'})).rgb;}
void main() {`);
  sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`{vec3 N=normalize(vWn),P=vWPos;vec3 a=pow(abs(N),vec3(5.));a/=a.x+a.y+a.z;float d=distance(uCam,P),far=smoothstep(30.,160.,d);
 float mac=texture2D(uTN,(P.xz+P.y*.7)*.004).a;vec3 r=vec3(0.);if(a.x>.06)r+=T(P.zy*.085,2.)*a.x;if(a.z>.06)r+=T(P.xy*.085,2.)*a.z;if(a.y>.06)r+=T(P.xz*.085,2.)*a.y;vec3 r2=T(vec2(P.x+P.z,P.y)*.017+.3,2.);iH=dot(r,vec3(1.8));
 r*=.55+dot(r2,vec3(.33))*2.4;r*=mix(vec3(1.05,.98,.88),vec3(.92,1.,1.06),mac);
 vec3 dt=T(vec2(P.x+P.z,P.y*1.2)*.16,3.);float dk=smoothstep(4.6,1.2,vE+(mac-.5)*5.+(iH-.5)*1.5);r=mix(r,dt*.85,dk*step(0.,vE));
 vec3 g0=T(P.xz*.17,0.),g=mix(g0,g0*.35+T(P.xz*.021,0.)*.65,far)*${CARTE===1?'mix(vec3(.9,.9,1.05),vec3(1.15,1.1,1.05),smoothstep(.3,.68,mac))':'mix(vec3(.60,.76,.66),vec3(1.00,.95,.62),smoothstep(.3,.68,mac))'};
 float gk=smoothstep(.42,.72,N.y+(iH-.5)*.5+(mac-.5)*.5);float vine=smoothstep(.62,.78,mac+(iH-.5)*.4)*smoothstep(15.,2.,vE)*.8;vec3 c=mix(r,g*vec3(.75,.85,.7),max(gk,vine*(1.-gk)));diffuseColor.rgb=c;}`);
  sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,iH,.05);')})}

export function isleGeo(cx,cy,cz,R,seed,rnd0){const P=[],E=[],I=[],S=52,top=cy+1.1;
  const edge=a=>1.03+(n1((a/T2)*9+9,seed)-.5)*.10+(n1((a/T2)*23+40,seed)-.5)*.04,wrap=(f)=>a=>{const k=.5-.5*Math.cos(Math.min(1,Math.min(a,T2-a)*2)*Math.PI);return lerp(f(0),f(a),k)};const ed=wrap(edge);
  const rows=[];for(const f of [0,.35,.7,.96])rows.push((a)=>[f*R,top-(f>.9?0:0),0]);rows.push(a=>[ed(a)*R*.995,top-.35,.4]);rows.push(a=>[ed(a)*R*1.012,top-1.2,1.3]);
  const nr=13;for(let i=1;i<=nr;i++){const t=i/nr;rows.push(a=>{const r=ed(a)*(1-Math.pow(t,1.55))*(1+(n2(a/T2*11*0+Math.cos(a)*2.2+5,t*3+Math.sin(a)*2.2+9,seed+3)-.5)*.42*Math.sin(t*Math.PI));
      const sp=Math.pow(Math.abs(n2(Math.cos(a)*3.1+7,Math.sin(a)*3.1+t*2.+11,seed+7)*2-1),1.4);const d=(.10+1.42*Math.pow(t,1.12))*R*(.80+.34*n2(Math.cos(a)*1.6+3,Math.sin(a)*1.6+3,seed+5))-sp*R*.20*(1-t)*t*4;return [r*R,top-1.2-d,1.3+d]})}
  rows.forEach((f)=>{for(let k=0;k<=S;k++){const a=k/S*T2,[r,y,e]=f(a);P.push(cx+Math.cos(a)*r,y,cz+Math.sin(a)*r);E.push(e)}});
  for(let i=0;i<rows.length-1;i++)for(let k=0;k<S;k++){const p=i*(S+1)+k,q=p+S+1;I.push(p,p+1,q+1,p,q+1,q)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aE',new THREE.Float32BufferAttribute(E,1));g.setIndex(I);g.computeVertexNormals();
  {const N=g.attributes.normal;/* couture */for(let i=0;i<rows.length;i++){const a=i*(S+1),b=a+S;const x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}for(let i=0;i<=3*(S+1);i++)N.setXYZ(i,0,1,0);}
  g.setAttribute('bake',new THREE.BufferAttribute(new Uint8Array(P.length/3*4).fill(255),4,true));g.computeBoundingSphere();return g}

/* cascade : filets d'eau qui accélèrent, écume, embruns ; attributs tt (0 haut, 1 bas) et uv en mètres */
export function cascadeMat(SU){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...GU,uGr:SU.uGr},
  vertexShader:'attribute float tt;varying vec2 vU;varying float vT;varying vec3 vP;void main(){vU=uv;vT=tt;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`precision highp float;uniform sampler2D uGr;uniform float uTime;varying vec2 vU;varying float vT;varying vec3 vP;${GLSL_FOG}
void main(){float u=vU.x,v=vU.y;float sp=3.+15.*smoothstep(.12,.7,vT);vec4 a=texture2D(uGr,vec2(u*1.1+.13,(v-uTime*sp)*.019)),b=texture2D(uGr,vec2(u*2.3+.57,(v-uTime*sp*1.35)*.031)),c=texture2D(uGr,vec2(u*.7+uTime*.02,(v-uTime*sp*.8)*.05));
 float st=a.g*.55+b.g*.45;float e=min(u,1.-u)*2.;float br=smoothstep(.0,.55,e-(1.-c.r)*.55*(.4+vT));float foam=smoothstep(.45,.95,st+.28*c.a);float al=br*mix(.50,.95,foam);al*=smoothstep(0.,.05,vT)*(1.-smoothstep(.72,1.,vT)*.0);
 vec3 col=mix(vec3(.16,.30,.33),vec3(.93,.97,1.),foam*.85+.15);col*=.72+.50*uSunD.y;gl_FragColor=vec4(worldFog(col,vP),al*(1.-smoothstep(.80,1.,vT)*FADE));${TME}}`.replace('FADE','float(1.)')})}
export function ribbonFall(pts,side,w0,w1){const P=[],U=[],Tt=[],I=[];let len=0;const n=pts.length-1;pts.forEach((p,i)=>{const t=i/n;if(i)len+=Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1],p[2]-pts[i-1][2]);const w=lerp(w0,w1,t)/2;for(const s of [-1,1]){P.push(p[0]+side[0]*w*s,p[1],p[2]+side[2]*w*s);U.push(s<0?0:1,len);Tt.push(t)}if(i<n){const a=i*2;I.push(a,a+1,a+3,a,a+3,a+2)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('tt',new THREE.Float32BufferAttribute(Tt,1));g.setIndex(I);g.computeBoundingSphere();return g}

/* faisceau de lumière : bords doux, volutes montantes */
export function beamMat(col){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...GU,uC:{value:col}},
  vertexShader:'varying vec3 vP,vN;varying vec2 vU;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uTime;uniform vec3 uC,uCam;varying vec3 vP,vN;varying vec2 vU;
void main(){vec3 V=normalize(uCam-vP);vec2 h=normalize(V.xz+1e-5),n=normalize(vN.xz);float f=abs(dot(h,n));float core=pow(max(f,0.),3.);float a=vU.x*6.28318;float y=vP.y*.09;
 float s=.55+.45*sin(a*3.+y*2.2-uTime*2.4)*sin(a*5.-y*1.4-uTime*1.7);float bnd=pow(max(.5+.5*sin(y*7.-uTime*5.),0.),12.);float e=smoothstep(0.,.03,vU.y)*(1.-smoothstep(.55,1.,vU.y));gl_FragColor=vec4(uC*core*(.07+.09*s+.20*bnd*core)*e*(1.-smoothstep(500.,1500.,distance(uCam,vP))*.6),1.);${TME}}`})}

/* cristaux : cœur lumineux, facettes brillantes */
export function crystalMat(){return new THREE.ShaderMaterial({uniforms:{...GU},vertexShader:'attribute vec3 color;varying vec3 vC,vN,vP,vL;void main(){vC=color;vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform vec3 uCam,uSunD;uniform float uTime;varying vec3 vC,vN,vP,vL;${GLSL_SKY}${GLSL_FOG.replace('uniform vec3 uFogC,uFogS,uSunD,uCam;','uniform vec3 uFogC,uFogS;')}
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);float nv=clamp(dot(N,V),0.,1.),F=.08+.92*pow(max(1.-nv,0.),4.);vec3 q=vL*2.1+N*.4;float in1=.5+.5*sin(q.x*1.7+q.y*2.3+V.x*3.)*sin(q.z*2.1-q.y*1.3+V.z*3.);float vein=smoothstep(.09,.0,abs(sin(q.y*1.6+q.x*1.1+V.y*2.)*.5+.1));
 vec3 c=vC*(.16+.55*in1*in1+.5*pow(max(nv,0.),3.))+vC*vein*.35+vC*(.10+.06*sin(uTime*1.7+vP.x));vec3 R=reflect(-V,N);c+=skyAt(vec3(R.x,abs(R.y),R.z),1.)*F*.6+vec3(3.,2.7,2.3)*pow(max(dot(R,uSunD),0.),90.);gl_FragColor=vec4(worldFog(c,vP),1.);${TME}}`})}
/* un cristal hexagonal pointu ajouté dans des tableaux partagés */
export class Crystals{constructor(){this.P=[];this.N=[];this.C=[]}
  add(x,y,z,r,h,col,tx=0,tz=0,rot=0){const c=new THREE.Color(col),M=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(tx,rot,tz)),new THREE.Vector3(1,1,1)),v=(a,k,yy)=>new THREE.Vector3(Math.cos(a)*k,yy,Math.sin(a)*k).applyMatrix4(M),tri=(a,b,d)=>{const n=b.clone().sub(a).cross(d.clone().sub(a)).normalize();for(const p of [a,b,d]){this.P.push(p.x,p.y,p.z);this.N.push(n.x,n.y,n.z);this.C.push(c.r,c.g,c.b)}};
    const T=v(0,0,h),B=v(0,0,-h*.18);for(let k=0;k<6;k++){const a=k/6*T2,b=(k+1)/6*T2,r2=r*(1+.12*((k%2)*2-1)),r3=r*(1+.12*(((k+1)%2)*2-1));const a0=v(a,r2*.82,0),b0=v(b,r3*.82,0),a1=v(a,r2,h*.66),b1=v(b,r3,h*.66);tri(a0,b1,b0);tri(a0,a1,b1);tri(a1,T,b1);tri(b0,B,a0)}}
  cluster(x,y,z,s,col,seed=1){this.add(x,y,z,.34*s,1.9*s,col,0,0,seed);for(let k=0;k<5;k++){const a=k/5*T2+seed,l=.55+.5*h1(k,seed);this.add(x+Math.cos(a)*.42*s,y-.05*s,z+Math.sin(a)*.42*s,.20*s*(.8+l*.4),1.15*s*l+.3*s,col,Math.sin(a)*.55,-Math.cos(a)*.55,a)}}
  mesh(mat,parent){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.C,3));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);parent.add(m);return m}}

/* temple : gradins, colonnes cannelées, anneau sculpté ; centre (0,0,0) = sol de l'île */
export function temple(sb,x,y,z,k){const mb=()=>sb.m('marbre','#dcd5c6',{gl:.22});mb();sb.lathe(x,y-.25,z,[[9.4,0],[9.4,.30],[9.1,.36],[8.7,.36],[8.7,.62],[8.45,.68],[.01,.68]],48,{sm:false,ao:[.55,1,1,.7,1,1,1]});
  sb.m('metal','#c79a3a',{gl:.85,mt:.9});sb.lathe(x,y+.435,z,[[7.75,0],[7.55,.012]],48,{});sb.lathe(x,y+.435,z,[[3.2,0],[3.0,.012]],36,{});sb.m('uni','#5fe6ff',{em:.22});for(let i=0;i<12;i++){const a=i/12*T2,c=Math.cos(a),s=Math.sin(a),p=(u,v)=>[x+c*(5.4+u)-s*v,y+.447,z+s*(5.4+u)+c*v];sb.quad(p(-.32,-.07),p(-.32,.07),p(.32,.07),p(.32,-.07),{n:[0,1,0]});sb.quad(p(.02,-.26),p(.02,.26),p(.14,.26),p(.14,-.26),{n:[0,1,0]})}
  for(let i=0;i<6;i++){const a=i/6*T2,cx=x+Math.cos(a)*6.8,cz=z+Math.sin(a)*6.8,by=y+.43;mb();sb.box(cx,by,cz,1.55,.24,1.55,{ry:-a,b:.04});sb.lathe(cx,by+.24,cz,[[.72,0],[.76,.08],[.72,.17],[.60,.22],[.60,.26]],18,{});
    /* fût cannelé */{const F=16,H=4.55,rows=[[0,.55],[1.5,.555],[3.2,.51],[H,.455]],b0=sb.n;for(const [h,r] of rows)for(let q=0;q<=F*2;q++){const g=q/(F*2)*T2,rr=r*(q%2?.88:1),nx=Math.cos(g),nz=Math.sin(g);sb.v([cx+nx*rr,by+.50+h,cz+nz*rr],[nx,0,nz],q/4,h/sb.sc,q%2?.62:1)}const W=F*2+1;for(let i2=0;i2<rows.length-1;i2++)for(let q=0;q<F*2;q++){const p=b0+i2*W+q;sb.tri(p,p+W+1,p+1);sb.tri(p,p+W,p+W+1)}}
    sb.lathe(cx,by+5.05,cz,[[.46,0],[.50,.06],[.47,.12],[.62,.34],[.80,.44]],18,{});sb.box(cx,by+5.49,cz,1.65,.22,1.65,{ry:-a,b:.04})}
  /* architrave circulaire */const fr=Array.from({length:49},(_,q)=>{const a=q/48*T2;return {p:[x+Math.sin(a)*6.8,y+6.14,z+Math.cos(a)*6.8],s:[Math.sin(a),0,Math.cos(a)],u:[0,1,0]}});mb();sb.sweep([[-.62,0],[.62,0],[.62,.42],[.70,.46],[.70,.86],[.92,1.0],[.92,1.14],[-.80,1.14],[-.80,1.0],[-.62,.86]],fr,{closed:true,aof:(i,j)=>j<2?.7:1});sb.m('metal','#c79a3a',{gl:.85,mt:.9});sb.sweep([[.705,.58],[.735,.62],[.735,.70],[.705,.74]],fr,{});}
/* portail : anneau de voussoirs, runes lumineuses, socle à degrés, obélisques à cristal */
export function portal(sb,M,cry){sb.M=M;sb.m('pierre','#8e857b');sb.lathe(0,-1.0,0,[[12.6,0],[12.6,.75],[12.3,.86],[11.4,.86],[11.4,1.25],[11.1,1.36],[.01,1.36]],44,{sm:false,ao:[.4,1,1,.65,1,1,1]});
  const n=20;for(let k=0;k<n;k++){const a0=k/n*T2+.012,a1=(k+1)/n*T2-.012,o=k%2?1.62:1.46,fr=[a0,(a0+a1)/2,a1].map(a=>({p:[Math.cos(a)*8,8.5+Math.sin(a)*8,0],s:[Math.cos(a),Math.sin(a),0],u:[0,0,1]}));sb.m('pierre',k%2?'#a79c8d':'#978c7e');const w=1.25,b=.16,pr=[[-1.35+b,-w],[o-b,-w],[o,-w+b],[o,w-b],[o-b,w],[-1.35+b,w],[-1.35,w-b],[-1.35,-w+b]];sb.sweep(pr,fr,{closed:true,aof:(i,j)=>.95});
    /* joues entre blocs */for(const [f,s] of [[fr[0],-1],[fr[2],1]]){const c=pr.map(q=>[f.p[0]+f.s[0]*q[0],f.p[1]+f.s[1]*q[0],q[1]]),N=[-f.s[1]*s,f.s[0]*s,0],ids=c.map(p=>sb.v(p,N,p[0]/3.6,p[1]/3.6,.5));for(let q=1;q<ids.length-1;q++)s>0?sb.tri(ids[0],ids[q],ids[q+1]):sb.tri(ids[0],ids[q+1],ids[q])}
    if(k%2===0){const a=(a0+a1)/2,c=Math.cos(a),s=Math.sin(a);sb.m('uni','#a58bff',{em:.42});for(const e of [-1,1]){const p=(r,t)=>[c*(8+r)-s*t,8.5+s*(8+r)+c*t,e*1.262],q=(r0,r1,t0,t1)=>{const v=[p(r0,t0),p(r1,t0),p(r1,t1),p(r0,t1)];e>0?sb.quad(v[0],v[1],v[2],v[3],{n:[0,0,1]}):sb.quad(v[1],v[0],v[3],v[2],{n:[0,0,-1]})};const t=k%6;q(-.62,.72,-.07,.07);if(t===0){q(.30,.44,-.38,.38);q(-.34,-.20,-.26,.26)}else if(t===2){q(.58,.72,-.40,.0);q(-.10,.04,-.02,.40)}else{q(-.62,-.48,-.36,.36);q(.18,.32,-.30,.07)}}}}
  sb.m('metal','#b98d3c',{gl:.8,mt:.9});const ring=(r,rr)=>sb.tube(Array.from({length:49},(_,k)=>{const a=k/48*T2;return [Math.cos(a)*r,8.5+Math.sin(a)*r,0]}),rr,8);ring(6.72,.16);
  for(const s of [-1,1]){sb.m('pierre','#978c7e');sb.box(s*15,-.6,-2,2.6,1.1,2.6,{b:.12,aob:.5});sb.box(s*15,.5,-2,2.0,.4,2.0,{b:.08});sb.M=M.clone().multiply(new THREE.Matrix4().makeTranslation(s*15,.9,-2));sb.lathe(0,0,0,[[.98,0],[.70,4.3],[.02,5.2]],4,{sm:false});sb.m('uni','#a58bff',{em:.35});sb.M=M;const w=new THREE.Vector3(s*15,6.7,-2).applyMatrix4(M);cry.add(w.x,w.y,w.z,.42,1.5,'#9a6bff',0,0,1);cry.add(w.x,w.y+.1,w.z,.42,-1.1,'#9a6bff',0,0,1)}
  sb.M=null}
export function swirlMat(tU){return new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,depthWrite:false,uniforms:{...GU,t:tU},vertexShader:'varying vec2 vUv;varying vec3 vV;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vV=(inverse(mat3(modelViewMatrix))*p.xyz);gl_Position=projectionMatrix*p;}',
  fragmentShader:`uniform float t;varying vec2 vUv;varying vec3 vV;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 L(vec2 p,float s,vec3 a,vec3 b){float r=length(p),an=atan(p.y,p.x)+2.4/(r+.35)-t*s;vec2 q=vec2(cos(an),sin(an))*r*3.2;float f=n(q)*.6+n(q*2.3+t*.4)*.3+n(q*5.1-t*.7)*.1;return mix(a,b,smoothstep(.3,.8,f))*smoothstep(.28,.85,f);}
void main(){vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;vec3 V=normalize(vV);vec2 d=V.xy/max(abs(V.z),.25);vec3 c=vec3(.010,.006,.045);c+=L(p+d*.55,.35,vec3(.05,.02,.30),vec3(.16,.10,.95))*.8;c+=L(p+d*.28,.7,vec3(.16,.03,.55),vec3(.10,.62,1.25));c+=L(p,1.15,vec3(.35,.10,.95),vec3(.62,1.05,1.6))*.75;
 vec2 g=(p+d*.45)*16.;vec2 id=floor(g);float st=step(.93,h(id))*smoothstep(.34,.0,length(fract(g)-.5))*(.5+.5*sin(t*3.+h(id+3.)*40.));c+=st*1.4;c+=vec3(.55,.75,1.2)*exp(-r*r*7.)*.8;c+=vec3(.45,.25,1.3)*smoothstep(.80,1.,r)*1.1;gl_FragColor=vec4(c,smoothstep(1.,.97,r));${TME}}`})}

/* grand anneau : profilé facetté, joints de panneaux, veines de lumière */
export function bigRing(sb,M,R,r,arc){sb.M=M;const N=96,A=k=>k/N*arc,fr=(a)=>({p:[Math.cos(a)*R,Math.sin(a)*R,0],s:[Math.cos(a),Math.sin(a),0],u:[0,0,1]});const F=Array.from({length:N+1},(_,k)=>fr(A(k)));const b=r*.42,pr=[[-r+b,-r],[r-b,-r],[r,-r+b],[r,r-b],[r-b,r],[-r+b,r],[-r,r-b],[-r,-r+b]];sb.m('beton','#d3cbbf',{gl:.18,sc:9});sb.sweep(pr,F,{closed:true});
  sb.m('metal','#8d7f6c',{gl:.6,mt:.6});for(let k=0;k<=24;k++){const a=k/24*arc,q=.0045,f=[fr(Math.max(0,a-q)),fr(Math.min(arc,a+q))];sb.sweep(pr.map(p=>[p[0]*1.022,p[1]*1.022]),f,{closed:true})}
  sb.m('uni','#ffa94d',{em:.34});for(const s of [-1,1]){sb.sweep(s>0?[[r*1.004,-.34],[r*1.03,-.2],[r*1.03,.2],[r*1.004,.34]]:[[-r*1.004,.34],[-r*1.03,.2],[-r*1.03,-.2],[-r*1.004,-.34]],F,{})}sb.m('uni','#ffd9a0',{em:.20});for(const s of [-1,1])for(let k=0;k<48;k++){const a=(k+.5)/48*arc,f=[fr(a-.008),fr(a+.008)];sb.sweep(s>0?[[.9,r*1.006],[-.9,r*1.006]]:[[-.9,-r*1.006],[.9,-r*1.006]],f,{})}
  for(const a of [0,arc]){sb.m('metal','#b98d3c',{gl:.8,mt:.85});const f=fr(a),d=a?1:-1,p=[f.p[0]-f.s[1]*d*.0,f.p[1]+f.s[0]*d*.0,0];sb.tube([p,[p[0]-f.s[1]*d*1.6,p[1]+f.s[0]*d*1.6,0]],t=>r*1.15*(1-.35*t),12);const e=[p[0]-f.s[1]*d*1.6,p[1]+f.s[0]*d*1.6,0];sb.m('uni','#ffb35a',{em:.7});sb.tube([e,[e[0]-f.s[1]*d*1.3,e[1]+f.s[0]*d*1.3,0]],t=>r*.72*(1-.9*t),12)}
  sb.M=null}

/* pont : tablier, trottoirs, garde-corps vitrés, arcs en caisson, suspentes, piles */
export function bridge(sb,b,dY,WATER,glows,roadStrip){const Z0=b.z0,Z1=b.z1,BW=b.w,X=b.x,hw=BW/2-1.55,NS=Math.round((Z1-Z0)/4),zz=i=>lerp(Z0-4,Z1+4,i/NS),F=Array.from({length:NS+1},(_,i)=>{const z=zz(i);return {p:[X,dY(b,z),z],s:[-1,0,0],u:[0,1,0]}});roadStrip(F.map(f=>f.p),hw);
  /* s = −x pour que le profil tourne dans le bon sens le long de +z */
  for(const e of [-1,1]){const S=F.map(f=>({p:f.p,s:[e,0,0],u:[0,1,0]}));const sw=(p,o={})=>sb.sweep(p,S,o);sb.m('beton','#b9b5ab');sw([[hw,-.02],[hw,.17],[hw+.05,.22],[BW/2-.05,.22]].reverse(),{aof:(i,j)=>[1,1,.9,.6][j]});sb.m('metal','#c9ccd0',{gl:.5,mt:.3});sw([[BW/2-.05,.24],[BW/2+.16,.24],[BW/2+.24,.10],[BW/2+.24,-1.0],[BW/2-.35,-1.35],[0,-1.7]].reverse());
    sb.m('uni','#46e0ff',{em:.42});sw([[BW/2+.245,-.05],[BW/2+.245,-.18]].reverse());sb.m('metal','#dfe3e6',{gl:.8,mt:.8});sw([[BW/2-.05,1.20],[BW/2+.02,1.27],[BW/2+.11,1.27],[BW/2+.18,1.20],[BW/2+.11,1.13],[BW/2+.02,1.13],[BW/2-.05,1.20]].reverse());sb.m('uni','#7ff0ff',{em:.36});sw([[BW/2+.02,1.125],[BW/2+.11,1.125]]);
    for(let z=Z0-3;z<=Z1+3;z+=2){const y=dY(b,z);sb.m('metal','#9aa1a7',{gl:.6,mt:.6});sb.box(X+e*(BW/2+.065),y+.2,z,.09,.95,.07,{f:'xXzZ'})}
    sb.m('metal','#a9c6d0',{gl:.95,mt:.15});for(let z=Z0-3;z<Z1+3;z+=2){const y0=dY(b,z+.08),y1=dY(b,z+1.92),x=X+e*(BW/2+.065),a=[x,y0+.34,z+.08],c=[x,y1+1.02,z+1.92];const q=[[x,y0+.36,z+.08],[x,y1+.36,z+1.92],[x,y1+.92,z+1.92],[x,y0+.92,z+.08]];sb.quad(q[0],q[1],q[2],q[3],{});sb.quad(q[1],q[0],q[3],q[2],{})}
    /* arc principal en caisson */const ax=X+e*(BW/2-1.5),N=48,AP=t=>{const z=lerp(Z0+18,Z1-18,t);return [ax,lerp(WATER-6,dY(b,z)-2.2,Math.pow(Math.max(0,Math.sin(t*Math.PI)),.55)),z]};const pts=Array.from({length:N+1},(_,k)=>AP(k/N)),fr=pts.map((p,k)=>{const a=pts[Math.max(k-1,0)],c=pts[Math.min(k+1,N)],dy=c[1]-a[1],dz=c[2]-a[2],l=Math.hypot(dy,dz)||1;return {p,s:[1,0,0],u:[0,dz/l,-dy/l]}});sb.m('metal','#e9e6df',{gl:.45,mt:.15});sb.sweep([[-1.0,-1.45],[1.0,-1.45],[1.2,-1.25],[1.2,1.25],[1.0,1.45],[-1.0,1.45],[-1.2,1.25],[-1.2,-1.25]],fr,{closed:true});sb.m('metal','#b9b6af',{gl:.4,mt:.2});for(let k=3;k<N;k+=3)sb.sweep([[-1.24,-1.5],[1.24,-1.5],[1.24,1.5],[-1.24,1.5]],[k/N-.0016,k/N+.0016].map(t=>{const i=Math.min(N,Math.max(0,Math.round(t*N)));return {...fr[i],p:AP(t)}}),{closed:true});
    sb.m('uni','#ffa94d',{em:.34});sb.sweep(e>0?[[1.21,-.12],[1.21,.12]]:[[-1.21,.12],[-1.21,-.12]],fr,{});
    sb.m('metal','#e4e1da',{gl:.5,mt:.2});for(let i=1;i<16;i++){const t=i/16,p=AP(t),dy=dY(b,p[2])-1.4;if(dy-p[1]<.8)continue;sb.cyl(ax,p[1],p[2],.34,.34,dy-p[1],10,{cap:false});sb.cyl(ax,p[1]+1.2,p[2],.55,.42,.5,10);sb.cyl(ax,dy-.4,p[2],.42,.62,.5,10)}
    for(const z of [Z0+18,Z1-18]){sb.m('beton','#c3beb3');const h=dY(b,z)-WATER+4;sb.box(ax,WATER-8,z,4.6,h*.18+4,4.6,{b:.35});sb.box(ax,WATER-4,z,3.6,h+.4,3.6,{b:.3});sb.box(ax,dY(b,z)-3.4,z,4.4,1.5,4.4,{b:.3})}
    for(let z=Z0+6;z<Z1;z+=24){const y=dY(b,z),x=X+e*(BW/2+.3);sb.m('metal','#4d545b',{gl:.55,mt:.5});sb.tube([[x,y-.6,z],[x,y+4.6,z],[x-e*.18,y+5.6,z],[x-e*.75,y+6.05,z],[x-e*1.5,y+6.1,z]],.085,6);sb.m('metal','#33393f',{gl:.4});sb.box(x-e*1.7,y+6.02,z,.9,.12,.36,{b:.04,f:'xXYzZy'});sb.m('uni','#fff0d2',{em:.6});sb.box(x-e*1.7,y+6.0,z,.74,.02,.28,{f:'y'});glows.push([x-e*1.7,y+5.9,z,2.6])}}
  sb.m('metal','#a9adb1',{gl:.35,mt:.3});for(let z=Z0+20;z<Z1-18;z+=8){const y=dY(b,z);sb.box(X,y-2.3,z,BW-2,.75,.5,{f:'xXyYzZ'})}}

/* ---------- arène du Knockout ---------- */
export function koMat(SU,A,txt){const m=new THREE.MeshLambertMaterial({});const C=['#ff3d5f','#f2a100','#1fb0a2','#3557ea','#a45df0','#5fd07c'].map(h=>new THREE.Color(h));
  return hook(m,'ko',sh=>{Object.assign(sh.uniforms,SU,{uC6:{value:C},uLg:{value:txt}});sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nvarying vec2 vL;');sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvL=position.xz;');
   sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D uGr,uLg;uniform vec3 uC6[6];varying vec2 vL;vec3 kS;${GLSL_SKY}
float LN(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}float hD(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
void main() {`);
   sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`{vec2 p=vL;float r=length(p),an=atan(p.x,p.y),dist=distance(uCam,vWPos),a=max(fwidth(p.x),fwidth(p.y))*.8+.003,near=1.-smoothstep(20.,75.,dist);vec4 g=texture2D(uGr,p*.027),g2=texture2D(uGr,p*.21);
 float sc=an/6.2831853*12.+12.;int id=int(mod(floor(sc),6.));vec3 tc=uC6[id];
 /* plaques d'acier : joints rayonnants et circulaires, hexagones antidérapants */
 float ra=abs(fract(an/6.2831853*24.+.5)-.5)*r*6.2831853/24.,rc=abs(fract((r-${A.hole.toFixed(1)})/9.+.5)-.5)*9.;float jt=max(LN(ra,.045,a),LN(rc,.045,a));
 vec2 q0=p/.62;const vec2 s=vec2(1.,1.7320508);vec4 h=floor(vec4(q0,q0-vec2(.5,1.))/s.xyxy)+.5;vec4 q=vec4(q0-h.xy*s,q0-(h.zw+.5)*s);vec2 c2=dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw;float hx=LN(.5-hD(c2),.035,a*1.6)*near;
 float wear=.40+.60*smoothstep(.10,.34,g2.a+.30*g.r);vec3 st=vec3(.115,.122,.138)*(.78+.42*g.r)*(.9+.2*g2.b);vec3 c=mix(st,tc*tc*.62*(.80+.35*g.r),.74*wear);c*=1.-hx*.22;
 c=mix(c,vec3(.62),LN(rc,.11,a)*.55*wear*step(${(A.hole+5).toFixed(1)},r)*step(r,${(A.R-6).toFixed(1)}));c*=1.-.72*jt;float bo=LN(length(vec2(ra-.35,rc-.35)),.075,a)*near;c*=1.-bo*.5;
 /* bandes d'alerte au bord et autour du trou */
 float w0=step(${(A.R-4).toFixed(1)},r),w1=step(r,${(A.hole+3).toFixed(1)});if(w0+w1>.5){float z=fract((an/6.2831853*96.)*.5+(r*.05));float y=smoothstep(.0,.03,z)*(1.-smoothstep(.5,.53,z));c=mix(vec3(.022),vec3(.86,.55,.02),y)*(.72+.4*g.r)*mix(.82,1.,wear);}
 float lr=LN(r-${(A.R-4.35).toFixed(2)},.12,a)+LN(r-${(A.hole+3.35).toFixed(2)},.12,a);totalEmissiveRadiance+=mix(vec3(.10,1.5,1.9),vec3(1.9,.2,1.6),step(r,40.))*lr;c*=1.-min(lr,1.);
 /* inscription */
 vec2 u=vec2(p.x/74.+.5,(-p.y-${(A.R*.6).toFixed(1)})/18.+.5);if(p.y>0.)u=vec2(-p.x/74.+.5,(p.y-${(A.R*.6).toFixed(1)})/18.+.5);if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.){vec2 t=texture2D(uLg,u).ra;c=mix(c,vec3(.02),t.y*.75);c=mix(c,vec3(.86)*(.85+.2*g.r)*mix(.75,1.,wear),t.x);}
 vec3 V=normalize(uCam-vWPos);float cs=max(V.y,0.);vec3 R=reflect(-V,normalize(vec3((g2.b-.5)*.05,1.,(g2.r-.5)*.05)));kS=skyAt(R,3.)*(.035+.965*pow(max(1.-cs,0.),5.))*.26*(1.-jt*.6)+vec3(3.2,2.7,2.1)*pow(max(dot(R,uSunD),0.),70.)*.30;diffuseColor.rgb=c;}`);
   sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>','reflectedLight.directDiffuse+=kS*mix(.55,1.,gSunV);')})}
export function koHull(sb,A){const R=A.R,H=A.hole,L=(p,l,c,o,ex={})=>{sb.m(l,c,o);sb.lathe(0,0,0,p,ex.seg||80,{sm:false,...ex})};
  /* tranche extérieure, coque étagée, puits central */
  L([[R*.30,-27.5],[R*.55,-26],[R*.70,-20.5]],'metal','#4a525e',{gl:.55,mt:.5},{ao:[.5,.7,.9]});L([[R*.70,-20.5],[R*.74,-20.2],[R*.74,-18.4],[R*.72,-18.0]],'uni','#ffa22a',{em:.36});L([[R*.72,-18],[R*.86,-13.2]],'metal','#5b6472',{gl:.5,mt:.5});L([[R*.86,-13.2],[R*.90,-12.6],[R*.90,-10.4],[R*.87,-10]],'metal','#2d333c',{gl:.6,mt:.5});L([[R*.87,-10],[R*.985,-4.2],[R*1.012,-3.4],[R*1.012,-1.0]],'metal','#69727f',{gl:.5,mt:.45});L([[R*1.012,-1.0],[R*1.02,-.8],[R*1.02,.16],[R*1.006,.30],[R*.994,.30],[R*.992,0]],'metal','#d8dbe0',{gl:.6,mt:.4});
  L([[H+9,-13],[H+1.5,-3.2],[H,-2.4],[H,-.2],[H+.12,.12],[H+.5,.12],[H+.55,0]].map(p=>[p[0],p[1]]).reverse(),'metal','#3a414b',{gl:.6,mt:.5},{});L([[R*.30,-27.5],[H+9,-13]].reverse().map(p=>p),'metal','#2a2f37',{gl:.4,mt:.4},{});
  const ring=(r,y,w,c,e)=>{sb.m('uni',c,{em:e});sb.tube(Array.from({length:97},(_,k)=>{const a=k/96*T2;return [Math.sin(a)*r,y,Math.cos(a)*r]}),w,6)};ring(R*1.026,-.32,.26,'#35e4ff',.5);ring(H-.06,-.55,.24,'#ff49e6',.5);ring(R*.905,-11.5,.22,'#ffab3a',.4);ring(R*.56,-25.8,.3,'#35e4ff',.4);
  for(let k=0;k<32;k++){const a=k/32*T2,s=Math.sin(a),c=Math.cos(a),p=(r,y)=>[s*r,y,c*r];sb.m('metal',k%4?'#7b8490':'#c9ced4',{gl:.5,mt:.45});sb.tube([p(R*1.0,-3.6),p(R*.875,-10.3)],k%4?.28:.55,5);sb.tube([p(R*.86,-13.6),p(R*.725,-18.4)],k%4?.24:.5,5);if(k%2)continue;sb.m('uni','#bfe9ff',{em:.32});const q=(r,y,w,h)=>{const A1=p(r,y),n=[s,.0,c],t=[c,0,-s];sb.quad([A1[0]-t[0]*w,A1[1]-h,A1[2]-t[2]*w],[A1[0]+t[0]*w,A1[1]-h,A1[2]+t[2]*w],[A1[0]+t[0]*w,A1[1]+h,A1[2]+t[2]*w],[A1[0]-t[0]*w,A1[1]+h,A1[2]-t[2]*w],{n})};q(R*.902,-11.5,1.5,.45)}
  /* propulseurs */for(let k=0;k<8;k++){const a=(k+.5)/8*T2,x=Math.sin(a)*R*.60,z=Math.cos(a)*R*.60;sb.m('metal','#363c46',{gl:.6,mt:.6});sb.lathe(x,-31.5,z,[[4.6,0],[4.9,.6],[3.9,3.4],[3.3,8.5]],20,{ao:[1,1,.9,.6]});sb.m('uni','#58d8ff',{em:.75});sb.lathe(x,-31.2,z,[[.01,.4],[4.4,.2]],20,{})}
  /* bornes lumineuses du pourtour */for(let k=0;k<16;k++){const a=k*Math.PI/8,x=Math.cos(a)*(R-1.6),z=Math.sin(a)*(R-1.6);sb.m('metal','#2d333c',{gl:.6,mt:.5});sb.lathe(x,0,z,[[.95,0],[.90,.35],[.55,.55],[.50,1.05],[.66,1.15],[.66,1.35],[.01,1.45]],12,{sm:false});sb.m('uni',k%2?'#ffffff':'#ffd23a',{em:.6});sb.lathe(x,.56,z,[[.53,0],[.53,.44]],12,{})}}
export function vortexMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...GU},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime;varying vec2 vUv;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vUv*2.-1.;float r=length(p);if(r>1.)discard;float a=atan(p.y,p.x)+3.2/(r+.25)+uTime*1.3;vec2 q=vec2(cos(a),sin(a))*r*4.;float f=n(q)*.6+n(q*2.4+uTime*.5)*.4;vec3 c=mix(vec3(.30,.02,.55),vec3(1.2,.30,1.5),smoothstep(.35,.85,f))*smoothstep(.3,.9,f);c+=vec3(.9,.6,1.4)*exp(-r*r*9.);gl_FragColor=vec4(c*smoothstep(1.,.75,r),1.);${TME}}`})}
export function flameMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...GU},vertexShader:'varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`uniform float uTime;uniform vec3 uCam;varying vec2 vU;varying vec3 vN,vP;void main(){float f=abs(dot(normalize(uCam-vP),normalize(vN)));float v=vU.y;float w=.75+.25*sin(uTime*31.+v*20.)*sin(uTime*17.);gl_FragColor=vec4(mix(vec3(.05,.25,1.),vec3(.7,.95,1.2),v*v*f)*pow(max(f,0.),2.)*v*v*w*1.3,1.);${TME}}`})}

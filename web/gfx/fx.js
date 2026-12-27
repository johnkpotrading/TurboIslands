/* ==========================================================================
   EFFETS — halos, bornes de turbo, drapeaux au vent, champs d'énergie, orbes.
   Chaque famille d'objets est dessinée en une seule passe.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_FOG,GLSL_SKY} from './core.js';
const TME='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';

/* halos lumineux : list=[x,y,z,taille,(r,v,b)] */
export function glowSet(list,color='#ffe9c4',parent,{k=.55}={}){if(!list.length)return null;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
  const A=new Float32Array(list.length*4),C=new Float32Array(list.length*3),c=new THREE.Color();list.forEach((p,i)=>{A.set(p.slice(0,4),i*4);c.set(p[4]||color);C.set([c.r,c.g,c.b],i*3)});g.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iC',new THREE.InstancedBufferAttribute(C,3));g.instanceCount=list.length;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...GU,uK:{value:k}},
    vertexShader:`attribute vec4 iA;attribute vec3 iC;uniform vec3 uCam;varying vec2 vQ;varying vec3 vC;void main(){vec4 w=modelMatrix*vec4(iA.xyz,1.);vec3 V=uCam-w.xyz;float d=length(V);w.xyz+=V/d*min(iA.w*.45,d*.3);vec4 p=viewMatrix*w;p.xy+=position.xy*iA.w*(1.+d*.0012);vQ=position.xy;vC=iC*exp(-d*.0016);gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float uK;varying vec2 vQ;varying vec3 vC;void main(){float r=length(vQ);if(r>1.)discard;float f=1.-r;float a=f*f*f*.55+exp(-r*r*26.)*.9;gl_FragColor=vec4(vC*a*uK,1.);${TME}}`});
  const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=8;q.userData.glow=true;if(parent)parent.add(q);return q}

/* bornes de turbo au sol : socle métallique et anneau d'énergie ; on(i,v) allume ou éteint */
export function padSet(spots,parent){const n=spots.length,g=new THREE.InstancedBufferGeometry(),q=new THREE.CylinderGeometry(1,1,1,28,1),P=[],N=[],I=[];const prof=[[1.06,0],[1.0,.16],[.90,.22],[.84,.20],[.80,.15],[.30,.15],[.24,.20],[0,.22]],S=32;
  prof.forEach(([r,y],i)=>{const a=prof[Math.max(i-1,0)],b=prof[Math.min(i+1,prof.length-1)];let nx=(b[1]-a[1]),ny=-(b[0]-a[0]);const l=Math.hypot(nx,ny)||1;for(let k=0;k<=S;k++){const t=k/S*6.28319;P.push(Math.sin(t)*r,y,Math.cos(t)*r);N.push(Math.sin(t)*nx/l,ny/l,Math.cos(t)*nx/l)}if(i)for(let k=0;k<S;k++){const p=(i-1)*(S+1)+k;I.push(p,p+1,p+S+2,p,p+S+2,p+S+1)}});
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);const A=new Float32Array(n*4),B=new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1),1);B.setUsage(THREE.DynamicDrawUsage);spots.forEach(([x,z,b],i)=>A.set([x,.02,z,b?2.25:1.35],i*4));g.setAttribute('iA',new THREE.InstancedBufferAttribute(A,4));g.setAttribute('iO',B);g.instanceCount=n;
  const m=new THREE.ShaderMaterial({uniforms:{...GU},vertexShader:'attribute vec4 iA;attribute float iO;varying vec3 vL,vN,vP;varying float vO;void main(){vL=vec3(position.x,position.y,position.z);vO=iO;vN=normal;vec4 w=modelMatrix*vec4(iA.xyz+position*vec3(iA.w,1.3,iA.w),1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:`uniform float uTime;uniform vec3 uCam,uSunD;varying vec3 vL,vN,vP;varying float vO;${GLSL_SKY}
void main(){float r=length(vL.xz),a=atan(vL.x,vL.z);vec3 N=normalize(vN),V=normalize(uCam-vP);vec3 c=vec3(.11,.115,.125);float seg=smoothstep(.46,.44,abs(fract(a*6./6.28318)-.5));c*=mix(.45,1.,seg);
 float F=.12+.88*pow(max(1.-max(dot(N,V),0.),0.),5.);vec3 o=c*(max(dot(N,uSunD),0.)*3.0+.45)+skyAt(reflect(-V,N),4.)*F*.35;
 float en=smoothstep(.30,.36,r)*(1.-smoothstep(.76,.80,r));float w=.5+.5*sin(r*16.-uTime*5.);float sw=.5+.5*sin(a*3.+uTime*2.2+r*4.);vec3 e=mix(vec3(1.,.30,.02),vec3(1.,.72,.18),w*sw);
 o=mix(o,vec3(.02,.018,.016),en);o+=e*en*(.35+1.5*pow(max(w,0.),2.)*(.5+.5*sw))*mix(.04,1.,vO);o+=e*(1.-smoothstep(.0,.24,r))*mix(.05,1.6,vO);gl_FragColor=vec4(o,1.);${TME}}`});
  const me=new THREE.Mesh(g,m);me.frustumCulled=false;parent.add(me);return {mesh:me,on(i,v){if(B.array[i]!==v){B.array[i]=v;B.needsUpdate=true}}}}

/* grandes orbes d'énergie (bornes 100 %) et orbes du monde ouvert : list=[x,y,z,taille], une passe ; hide(i) */
export function orbSet(list,parent,c0='#ff7a08',c1='#ffd98a'){const n=list.length,g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);const A=new THREE.InstancedBufferAttribute(new Float32Array(n*4),4);A.setUsage(THREE.DynamicDrawUsage);list.forEach((p,i)=>A.array.set(p,i*4));g.setAttribute('iA',A);g.instanceCount=n;
  const U={...GU,c0:{value:new THREE.Color(c0)},c1:{value:new THREE.Color(c1)}};
  /* sphère parfaite calculée au pixel : ronde à toute distance pour deux triangles */
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:true,uniforms:U,vertexShader:'attribute vec4 iA;uniform float uTime;uniform vec3 uCam;varying vec2 vQ;varying vec3 vR,vU,vF,vO;void main(){float ph=iA.x*1.7+iA.z*.9;vec3 w=(modelMatrix*vec4(iA.xyz+vec3(0.,sin(uTime*2.+ph)*.28*step(.001,iA.w),0.),1.)).xyz;vF=normalize(uCam-w);vR=normalize(cross(vec3(0.,1.,0.),vF));vU=cross(vF,vR);vQ=position.xy*1.04;vO=iA.xyz*.37;gl_Position=projectionMatrix*viewMatrix*vec4(w+(vR*vQ.x+vU*vQ.y)*iA.w,1.);if(iA.w<.001)gl_Position=vec4(2.,2.,2.,1.);}',
    fragmentShader:`uniform float uTime;uniform vec3 c0,c1,uSunD;varying vec2 vQ;varying vec3 vR,vU,vF,vO;
void main(){float r2=dot(vQ,vQ),w=fwidth(r2)*.75+.002,al=1.-smoothstep(1.-w*2.,1.,r2);if(al<.02)discard;float f=sqrt(max(1.-r2,0.));vec3 N=vR*vQ.x+vU*vQ.y+vF*f;vec3 q=(N+vO)*3.;q+=.6*sin(q.yzx*1.7+uTime*1.3);float n=sin(q.x+uTime*2.)*sin(q.y*1.3-uTime*1.6)*sin(q.z*1.1+uTime);float vein=smoothstep(.10,.0,abs(n));
 vec3 p2=(N*.55+vO)*5.;p2+=.5*sin(p2.zxy*1.9-uTime*1.7);float core=smoothstep(.2,1.,sin(p2.x)*sin(p2.y)*sin(p2.z)*1.6+f*.55);vec3 c=mix(c0*.62,c1,pow(max(f,0.),3.)*.85)+c1*vein*.55*(.4+.6*f)+c1*core*.45;c+=c0*pow(max(1.-f,0.),2.2)*1.7;c+=vec3(1.)*pow(max(dot(reflect(-vF,N),uSunD),0.),60.)*1.1;gl_FragColor=vec4(c*1.12,al);${TME}}`});
  const me=new THREE.Mesh(g,m);me.frustumCulled=false;parent.add(me);const gl=glowSet(list.map(p=>[p[0],p[1],p[2],p[3]*3.4]),c0==='#ff7a08'?'#ff9a2a':c0,parent,{k:.5}),GA=gl.geometry.attributes.iA;GA.setUsage(THREE.DynamicDrawUsage);
  return {mesh:me,glow:gl,show(i,v){const s=v?list[i][3]:0;if(A.array[i*4+3]!==s){A.array[i*4+3]=s;A.needsUpdate=true;GA.array[i*4+3]=v?list[i][3]*3.4:0;GA.needsUpdate=true}}}}

/* drapeaux : tissu ondulant calculé sur la carte graphique */
export function flagSet(list,parent){const P=[],F=[],C=[],I=[],K=[];const nx=12,ny=6,w=5.4,h=7.6;list.forEach(([x,y,z,col,ph,sc=1],k)=>{const b=P.length/3,c=new THREE.Color(col);for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){P.push(x,y,z);F.push(i/nx*w,j/ny*h-h/2,ph);K.push(sc);C.push(c.r,c.g,c.b)}for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=b+j*(nx+1)+i;I.push(p,p+1,p+nx+2,p,p+nx+2,p+nx+1)}});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(P.length).fill(0).map((_,i)=>i%3===2?1:0),3));g.setAttribute('aF',new THREE.Float32BufferAttribute(F,3));g.setAttribute('aK',new THREE.Float32BufferAttribute(K,1));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);
  const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide,vertexColors:true});hook(m,'drapeau',sh=>{sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nattribute vec3 aF;attribute float aK;uniform float uTime;varying vec2 vF2;');
    sh.vertexShader=rep(sh.vertexShader,'#include <beginnormal_vertex>','float fw=aF.x*.95-uTime*5.2+aF.z+aF.y*.18,fa=aF.x*.115;float fd=cos(fw)*.95*fa+sin(fw)*.115;vec3 objectNormal=normalize(vec3(-fd,0.,1.));');
    sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','vF2=vec2(aF.x/5.4,aF.y/7.6+.5);vec3 transformed=position+vec3(aF.x*(1.-fa*.12),aF.y-aF.x*.09+sin(fw*.7)*fa*.18,sin(fw)*fa)*aK;');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {','varying vec2 vF2;\nvoid main() {');sh.fragmentShader=rep(sh.fragmentShader,'#include <color_fragment>','#include <color_fragment>\n{vec2 p=vF2-vec2(.5,.52);float a=atan(p.x*.71,p.y),r=length(p*vec2(.71,1.));float st=.19*(.62+.38*cos(5.*a))/.8;float w=1.-smoothstep(st-.012,st,r);float b=smoothstep(.05,.06,vF2.y)*(1.-smoothstep(.94,.95,vF2.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82),max(w,1.-b)*.92);diffuseColor.rgb*=.82+.18*smoothstep(0.,.06,vF2.x);}')});
  const me=new THREE.Mesh(g,m);me.frustumCulled=false;parent.add(me);return me}

/* rideau d'énergie des entrées de stade */
export function fieldMat(col='#46d8ff',fw=28,fh=19){const S=`vec2(${fw.toFixed(2)},${fh.toFixed(2)})`;return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...GU,uC:{value:new THREE.Color(col)}},
  vertexShader:'varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`uniform float uTime;uniform vec3 uC,uCam;varying vec2 vUv;varying vec3 vP;
float hD(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
void main(){vec2 p=vUv*${S}/1.5;const vec2 s=vec2(1.,1.7320508);vec4 h=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 q=vec4(p-h.xy*s,p-(h.zw+.5)*s);vec2 c=dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw;float a=fwidth(p.x)+.01;float e=.5-hD(c);float ln=1.-smoothstep(.02,.02+a,e);
 float sc=smoothstep(.0,.35,fract(vUv.y*1.4-uTime*.22))*(1.-smoothstep(.35,.75,fract(vUv.y*1.4-uTime*.22)));vec2 b=min(vUv,1.-vUv)*${S};float ed=exp(-min(b.x,b.y)*1.1);float nr=1.-smoothstep(4.,26.,distance(uCam,vP));gl_FragColor=vec4(uC*(ln*(.035+.16*sc)+ed*.20+.006+nr*ln*.07),1.);${TME}}`})}

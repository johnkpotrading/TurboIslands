/* ==========================================================================
   PUBLIC — de vraies personnes dans les tribunes. Chaque rang est une bande unique ;
   l'image des spectateurs (16 personnes, 4 poses) est choisie au pixel : des dizaines
   de milliers de supporters pour quelques triangles. Ils se lèvent quand il y a but.
   ========================================================================== */
import * as THREE from 'three';
import {GU,GLSL_FOG} from './core.js';
const TME='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
export function crowdMat(TEAM,tex,{far=false}={}){
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,defines:far?{LOIN:1}:{},uniforms:{...GU,tP:{value:tex},uT0:{value:TEAM[0]},uT1:{value:TEAM[1]},uJump:{value:0},uJT:{value:-1}},
    /* aW : position dans le bloc (0..1), hauteur en m, équipe ; aR : numéro de bloc, nombre de places, rang */
    vertexShader:`attribute vec3 aW,aR;attribute vec4 bake;varying vec3 vW,vP;varying vec2 vB;flat varying vec3 vR;void main(){vW=aW;vR=aR;vB=bake.xy;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:`precision highp float;uniform sampler2D tP;uniform vec3 uT0,uT1;uniform float uTime,uJump,uJT,uIn;varying vec3 vW,vP;varying vec2 vB;flat varying vec3 vR;
${GLSL_FOG}
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 skin(float r){return r<.3?vec3(.80,.56,.43):r<.5?vec3(.70,.46,.33):r<.68?vec3(.50,.30,.19):r<.84?vec3(.30,.17,.105):vec3(.86,.64,.52);}
vec3 shirt(float r,vec3 tm){if(r<.50)return tm;r=(r-.5)*2.;return r<.18?vec3(.80):r<.30?vec3(.035,.04,.05):r<.42?vec3(.55,.03,.04):r<.54?vec3(.03,.12,.45):r<.64?vec3(.75,.52,.04):r<.74?vec3(.05,.32,.14):r<.84?vec3(.30,.09,.45):r<.92?vec3(.60,.20,.32):vec3(.28,.30,.33);}
vec3 dark(float r){return r<.4?vec3(.035,.026,.022):r<.6?vec3(.085,.050,.026):r<.75?vec3(.035,.055,.11):r<.88?vec3(.17,.105,.045):vec3(.012);}
void main(){vec3 tm=vW.z<.5?uT0:uT1;
#ifdef LOIN
 float row=floor(vW.y/1.12);float n=vR.y;float u=vW.x*n;vec2 s=vec2(vR.x*7.+floor(u),row);float fw=fwidth(u)*1.2;
 float r=h(s),r2=h(s+31.);vec3 a=mix(shirt(r,tm)*.72+skin(r2)*.16,tm*.42+vec3(.10,.095,.09),clamp(fw-.4,0.,1.)*.75);float fy=fract(vW.y/1.12);a*=mix(1.,.45+.8*smoothstep(.0,.5,fy)*smoothstep(1.,.75,fy),1.-clamp(fwidth(vW.y)*1.1-.3,0.,1.));
 float al=min(vW.x,1.-vW.x)*n*.62;a=mix(vec3(.30,.31,.32),a,smoothstep(.45,.75,al));
 float jp=uJT<0.||abs(uJT-vW.z)<.5?uJump:0.;a*=1.+.35*jp*sin(uTime*12.+r*30.);
#else
 float n=vR.y,u=vW.x*n,id=floor(u),fx=fract(u),mt=min(vW.x,1.-vW.x)*n*.62;bool vide=mt<.60;
 vec2 s=vec2(id+vR.x*61.,vR.z);float r=h(s),r2=h(s+17.3),r3=h(s+41.7),jp=uJT<0.||abs(uJT-vW.z)<.5?uJump:0.;vide=vide||(r3>.955&&jp<.5);
 float ph=floor(uTime*(.22+.25*r2)+r*19.),k=h(vec2(s.x*1.7+ph,s.y+3.7)),ex=clamp(jp*1.4,0.,1.);
 float pose=k<mix(.70,.0,ex)?0.:k<mix(.93,.12,ex)?1.:k<mix(.965,.66,ex)?2.:3.;
 float vv=vW.y;vv-=pose>1.5?abs(sin(uTime*(4.6+2.2*r2)+r*6.28))*.17*ex:0.;if(pose<1.5)vv-=(r3-.5)*.05;
 vec2 d=vec2(fwidth(u)*.62,fwidth(vW.y))*103.;float lod=log2(max(max(d.x,d.y),.001));
 vide=vide||vv<0.;if(r2>.5)fx=1.-fx;float ch=floor(r3*15.99);
 vec2 uv=vec2((ch+clamp(fx,.015,.985))/16.,1.-(pose+clamp(1.-vv/1.86,.004,.996))*.25);vec4 t=textureLod(tP,uv,clamp(lod-.35,0.,3.2));
 float af=clamp((t.a-.48)/max(fwidth(t.a),.02)+.5,0.,1.);if(vide||mix(af,t.a*1.7,smoothstep(1.6,2.8,lod))<.5)discard;
 vec3 a=t.r*skin(h(s+5.))+t.g*shirt(r,tm)*1.05+t.b*dark(h(s+9.))*2.2;
#endif
 vec3 c;
 if(uIn>.5){float hg=clamp((vP.y-uCam.y)*.0+vW.y*.0+vR.z*.018,0.,1.);c=a*(vec3(.60,.62,.72)*(1.05-.55*hg)+tm*.30);
#ifndef LOIN
  /* flashs des téléphones */float fl=h(s+floor(uTime*7.));if(fl>.99955-.0008*ex){vec2 q=vec2((fract(u)-.5)*.62,vW.y-1.02);c+=vec3(5.,5.2,6.)*exp(-dot(q,q)*180.);}
#endif
 }else c=a*(vec3(1.,.90,.74)*1.75*vB.x+vec3(.50,.58,.70)*.86*(vB.y+.30*(1.-vB.y)));
 gl_FragColor=vec4(worldFog(c,vP),1.);${TME}}`})}

/* bande de spectateurs : rangs [d,y] le long de blocs */
export class Crowd{constructor(){this.P=[];this.W=[];this.R=[];this.N=[];this.I=[]}
  /* pts : points {x,z,nx,nz,t} du bloc ; d : distance au bord du terrain, y : hauteur du sol ; n : nombre de places */
  row(pts,d,y,sec,n,row,team,h=1.86,lean=.22){const b=this.P.length/3;for(const p of pts){this.P.push(p.x+p.nx*d,y,p.z+p.nz*d,p.x+p.nx*(d+lean),y+h,p.z+p.nz*(d+lean));this.W.push(p.t,0,team,p.t,h,team);for(let k=0;k<2;k++){this.R.push(sec,n,row);this.N.push(-p.nx*.8,.6,-p.nz*.8)}}
    for(let i=0;i<pts.length-1;i++){const q=b+i*2;this.I.push(q,q+1,q+3,q,q+3,q+2)}}
  /* grande bande inclinée (vue de loin) */
  band(pts,d0,y0,d1,y1,sec,n,team){const b=this.P.length/3,l=Math.hypot(d1-d0,y1-y0);for(const p of pts){this.P.push(p.x+p.nx*d0,y0,p.z+p.nz*d0,p.x+p.nx*d1,y1,p.z+p.nz*d1);this.W.push(p.t,0,team,p.t,l,team);for(let k=0;k<2;k++){this.R.push(sec,n,0);this.N.push(-p.nx*.6,.8,-p.nz*.6)}}
    for(let i=0;i<pts.length-1;i++){const q=b+i*2;this.I.push(q,q+1,q+3,q,q+3,q+2)}}
  geometry(){const g=new THREE.BufferGeometry(),n=this.P.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(this.W,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(this.R,3));g.setAttribute('bake',new THREE.BufferAttribute(new Uint8Array(n*4).fill(255),4,true));g.setIndex(this.I);g.computeBoundingSphere();return g}}
export function loadCrowd(){const t=new THREE.TextureLoader().load('assets/gfx/public.webp');t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.premultiplyAlpha=false;return t}

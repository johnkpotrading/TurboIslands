/* ==========================================================================
   BALLON — les 8 modèles sont calculés au pixel près sur la carte graphique :
   coutures en creux, cuir, glace, plastique, feutre, miroirs, planète.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_BUMP,GLSL_SKY} from './core.js';

export function ballMat(SU){const phi=(1+Math.sqrt(5))/2,C=[];const ico=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]].map(a=>new THREE.Vector3(...a).normalize());for(const v of ico)C.push(new THREE.Vector4(v.x,v.y,v.z,1));
  const ig=new THREE.IcosahedronGeometry(1,0),P=ig.attributes.position;for(let i=0;i<P.count;i+=3){const c=new THREE.Vector3();for(let k=0;k<3;k++)c.add(new THREE.Vector3().fromBufferAttribute(P,i+k));c.normalize();C.push(new THREE.Vector4(c.x,c.y,c.z,0))}
  const U={uSkin:{value:0},uC32:{value:C}},m=new THREE.MeshLambertMaterial({});m.defines={};hook(m,'ballon',sh=>{Object.assign(sh.uniforms,SU,U);
    sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nvarying vec3 vD,vWn;varying mat3 vRt;');sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvD=normalize(position);vRt=mat3(modelMatrix);vWn=normalize(mat3(modelMatrix)*normal);');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D uGr;uniform float uSkin;uniform vec4 uC32[32];varying vec3 vD,vWn;varying mat3 vRt;float bH,bK;vec3 bS;vec3 bN;
${GLSL_BUMP}${GLSL_SKY}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.1+3.)*.25+n3(p*4.3+7.)*.125+n3(p*8.7+1.)*.0625;}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{vec3 d=normalize(vD),V=normalize(uCam-vWPos),N=normalize(vWn),c=vec3(.5);float g=.5,mt=0.;bH=0.;bK=.05;bN=N;vec3 e=vec3(0.);int s=int(uSkin+.5);float cs=max(dot(N,V),0.);
 if(s<=1){float b1=-2.,b2=-2.,pt=0.;for(int i=0;i<32;i++){float q=dot(d,uC32[i].xyz)+uC32[i].w*.012;if(q>b1){b2=b1;b1=q;pt=uC32[i].w;}else if(q>b2)b2=q;}float gp=b1-b2;float groove=smoothstep(.0,.026,gp),puff=smoothstep(.0,.16,gp);bH=groove*.6+puff*.5;
  float lt=fb(d*26.);if(s==1){c=mix(vec3(.74,.73,.70),vec3(.016,.017,.02),pt)*(.90+.2*lt)*mix(.35,1.,groove);bH+=lt*.05;bK=.11;g=.55;}
  else{c=mix(vec3(.13,.135,.15),vec3(.020,.021,.026),pt)*(.8+.4*lt)*mix(.3,1.,groove);bK=.11;g=.8;mt=.55;float gl=1.-smoothstep(.008,.022,gp);float pu=.75+.25*sin(uTime*3.+d.y*5.);e=vec3(2.6,.80,.09)*gl*pu+vec3(1.0,.24,.02)*(1.-smoothstep(.02,.085,gp))*.20;float em=abs(b1-.9925);e+=vec3(2.4,.75,.09)*pt*(1.-smoothstep(.0012,.0024,em))*pu;}}
 else if(s==2){float a=fb(d*3.2),v=smoothstep(.030,.0,abs(n3(d*4.6)-.5))+.6*smoothstep(.022,.0,abs(n3(d*10.+4.)-.5));c=mix(vec3(.16,.42,.60),vec3(.60,.82,.92),a+.15)+v*.35;e=vec3(.05,.24,.38)*(.5+a)+vec3(.12,.35,.5)*pow(1.-cs,2.);bH=v*.4+a*.3;bK=.05;g=1.;}
 else if(s==3){float a=atan(d.x,d.z)/6.2831853+.5,k=floor(a*6.);vec3 w=vec3(.80);c=k<.5?vec3(.72,.02,.03):k<1.5?w:k<2.5?vec3(.015,.16,.78):k<3.5?vec3(.88,.60,.0):k<4.5?vec3(.02,.42,.07):w;float se=abs(fract(a*6.)-.5)*2.;float ln=smoothstep(.985,.97,se);c*=mix(.72,1.,ln);bH=ln;c=mix(c,w,smoothstep(.930,.936,abs(d.y)));bK=.03;g=1.;}
 else if(s==4){float pb=smoothstep(.25,.75,n3(d*62.));c=vec3(.52,.155,.030)*(.72+.5*pb)*(.85+.3*fb(d*5.));float l=min(abs(d.y),abs(d.x));float q=abs(length(d.xz-vec2(0.,sign(d.z)*1.18))-.86);if(true)l=min(l,q);float ln=smoothstep(.016,.030,l);c=mix(vec3(.010),c,ln);bH=ln*.8+pb*.22;bK=.075;g=.30;}
 else if(s==5){float f=n3(d*95.)*.6+n3(d*190.)*.4;float a=atan(d.x,d.z),y=asin(clamp(d.y,-1.,1.))-sin(a*2.)*.72;float l=abs(y)*cos(atan(1.44*cos(a*2.)));float ln=1.-smoothstep(.045,.075,l+(f-.5)*.03);c=mix(vec3(.50,.66,.045)*(.62+.6*f),vec3(.78,.77,.70),ln);e=vec3(.20,.26,.03)*pow(1.-cs,2.5);bH=f*.5-ln*.3;bK=.03;g=.0;}
 else if(s==6){float la=asin(clamp(d.y,-1.,1.)),nl=14.,j=floor(la/3.14159265*nl+.5);float la0=j*3.14159265/nl;float nn=max(1.,floor(cos(la0)*28.+.5));float a=atan(d.x,d.z),i=floor(a/6.2831853*nn+.5),a0=i/nn*6.2831853;vec3 t=vec3(sin(a0)*cos(la0),sin(la0),cos(a0)*cos(la0));float h=h3(vec3(i*.37+j*1.7,j*.91,3.));vec2 f=abs(vec2(a/6.2831853*nn-i,la/3.14159265*nl-j));float ed=smoothstep(.5,.44,max(f.x,f.y));t=normalize(t+(vec3(h,fract(h*7.3),fract(h*13.7))-.5)*.10);bN=normalize(vRt*t);c=vec3(.75)*ed+.02;mt=1.;g=.98*ed+.1;float tw=pow(max(0.,sin(uTime*2.2+h*40.)),24.);e=mix(vec3(1.),0.5+0.5*cos(6.28*(h+vec3(0.,.33,.67))),.75)*tw*ed*1.8;}
 else{float n=fb(d*2.3+5.)+.08*n3(d*11.);float ld=smoothstep(.485,.505,n);vec3 oc=mix(vec3(.010,.055,.20),vec3(.02,.17,.36),smoothstep(.38,.49,n));vec3 ln=mix(mix(vec3(.055,.16,.035),vec3(.30,.24,.11),smoothstep(.52,.60,n+.2*(1.-abs(d.y))-.1)),vec3(.30),smoothstep(.62,.68,n));c=mix(oc,ln,ld);c=mix(c,vec3(.80,.86,.92),smoothstep(.80,.88,abs(d.y)+.12*(n-.45)));float cl=smoothstep(.47,.62,fb(vec3(d.x*2.6+uTime*.02,d.y*4.4,d.z*2.6+9.)));c=mix(c,vec3(.85),cl*.8);e=vec3(.10,.34,.95)*pow(1.-cs,3.)*1.1;bH=ld*.3*(1.-cl);bK=.03;g=mix(.95,.10,max(ld,cl));}
 totalEmissiveRadiance+=e;vec3 R=reflect(-V,bN);float f0=mix(.045,1.,mt),F=f0+(1.-f0)*pow(1.-max(dot(bN,V),0.),5.);vec3 sk=mix(vec3(.09,.10,.06),skyAt(R,(1.-g)*6.5+.2),smoothstep(-.12,.10,R.y));bS=g>.02?sk*F*mix(vec3(1.),c*1.3,mt)*(.2+.8*g)+vec3(3.2,2.8,2.2)*(pow(max(dot(R,uSunD),0.),mix(20.,700.,g))*g*.9):vec3(0.);c*=1.-mt*.85;diffuseColor.rgb=c;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(bN,0.)).xyz);normal=bumpN(-vViewPosition,normal,bH,bK);');
    sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>','reflectedLight.directDiffuse+=bS*mix(.5,1.,gSunV);')});m.U=U;return m}

/* repère au sol : anneau tournant sous le ballon */
export function ringMat(){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...GU,uO:{value:.5}},vertexShader:'varying vec2 vQ;void main(){vQ=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float uTime,uO;varying vec2 vQ;void main(){float r=length(vQ)/2.4,a=atan(vQ.x,vQ.y);float w=fwidth(r)+.004;float o=1.-smoothstep(.022,.022+w,abs(r-.86));float d=(1.-smoothstep(.035,.035+w,abs(r-.70)))*smoothstep(.30,.34,abs(fract(a*4./6.28318+uTime*.18)-.5)*2.);float g=exp(-abs(r-.86)*9.)*.22*(1.-smoothstep(.9,1.,r));gl_FragColor=vec4(vec3(1.5,.82,.28)*(o+d*.9+g)*uO,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`});return m}

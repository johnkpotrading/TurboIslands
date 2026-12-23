/* ==========================================================================
   VOITURES — carrosserie fusionnée (1 seul objet à dessiner par niveau de détail),
   peinture vernie avec paillettes et reflets du vrai ciel, boue, autocollants
   peints sur la tôle, jantes et néons personnalisables, voitures garées.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_SKY,GLSL_FOG} from './core.js';
const TME='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';

export async function loadCar(onp){const r=await fetch('assets/gfx/car.bin');if(!r.ok)throw new Error('car.bin');const b=await r.arrayBuffer(),n=new DataView(b).getUint32(0,true),J=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),o0=4+n;
  const geo=q=>{const p=new Int16Array(b,o0+q.p,q.v*3),P=new Float32Array(q.v*3);for(let i=0;i<q.v;i++)for(let k=0;k<3;k++)P[i*3+k]=p[i*3+k]/32767*q.h[k]+q.c[k];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(new Int16Array(b,o0+q.n,q.v*4).slice(),4,true));g.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(b,o0+q.u,q.v*2).slice(),2));g.setAttribute('aD',new THREE.BufferAttribute(new Uint8Array(b,o0+q.d,q.v*4).slice(),4,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(b,o0+q.i,q.k).slice(),1));g.boundingSphere=new THREE.Sphere(new THREE.Vector3(...q.c),Math.hypot(...q.h));return g};
  for(const k of ['corps','roue','etrier'])J[k]=J[k].map(geo);return J}

/* fusion simple (mêmes attributs) */
function fuse(list){let nv=0,ni=0;for(const [g] of list){nv+=g.attributes.position.count;ni+=g.index.count}const P=new Float32Array(nv*3),N=new Int16Array(nv*4),U=new Float32Array(nv*2),D=new Uint8Array(nv*4),I=new Uint16Array(ni);let v=0,k=0;const p=new THREE.Vector3();
  for(const [g,m] of list){const a=g.attributes,c=a.position.count,fl=m.determinant()<0;for(let i=0;i<c;i++){p.fromBufferAttribute(a.position,i).applyMatrix4(m);P.set([p.x,p.y,p.z],(v+i)*3);p.set(a.normal.array[i*4],a.normal.array[i*4+1],a.normal.array[i*4+2]).transformDirection(m);N.set([p.x*32767,p.y*32767,p.z*32767,0],(v+i)*4);for(let q=0;q<2;q++)U[(v+i)*2+q]=a.uv.array[i*2+q];for(let q=0;q<4;q++)D[(v+i)*4+q]=a.aD.array[i*4+q]}
    const X=g.index.array;for(let i=0;i<X.length;i+=3){I[k++]=X[i]+v;I[k++]=X[i+(fl?2:1)]+v;I[k++]=X[i+(fl?1:2)]+v}v+=c}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,4,true));g.setAttribute('uv',new THREE.BufferAttribute(U,2));g.setAttribute('aD',new THREE.BufferAttribute(D,4,true));g.setIndex(new THREE.BufferAttribute(I,1));g.computeBoundingSphere();return g}

const C3=(h)=>{const c=new THREE.Color(h);return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`};
/* un matériau par voiture (couleurs différentes) mais un seul programme GPU */
export function carMat(SU,tire,{inst=false}={}){
  const U={uP1:{value:new THREE.Color('#ff6a13')},uP2:{value:new THREE.Color('#202226')},uRim:{value:new THREE.Color('#c4c9d1')},uRimK:{value:new THREE.Vector2(.95,.22)},uLip:{value:new THREE.Color('#2aa8ff')},uTeam:{value:new THREE.Color('#ff7a1a')},uBrk:{value:1},uMud:{value:0},uLiv:{value:inst?0:1},uLMw:{value:1},uStk:{value:null},uStO:{value:0},uHd:{value:new THREE.Vector3()},uDr:{value:new THREE.Vector3()},uTire:{value:tire}};
  const m=new THREE.MeshLambertMaterial({});m.defines={SUNK:'{vec4 l=texture2D(uLM,vWPos.xz*uLMk.x+uLMk.y);gSunV*=mix(1.,l.r,uLMw);gAO*=mix(1.,l.g,uLMw)*vAo;gSunV*=smoothstep(.0,.30,vAo);}'};
  hook(m,'voiture'+(inst?'I':''),sh=>{Object.assign(sh.uniforms,SU,U);
    sh.vertexShader=rep(sh.vertexShader,'#include <common>',`#include <common>
attribute vec4 aD;uniform vec3 uP1,uP2,uRim,uLip,uTeam;uniform vec2 uRimK;uniform float uBrk;varying vec3 vCp,vCn,vWn,vCol,vEm;varying vec4 vMt;varying float vAo;varying vec2 vUt;`);
    sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>',`#include <begin_vertex>
int k=int(aD.x*255.+.5);vCp=position;vCn=normal.xyz;vAo=aD.y;vUt=uv;{vec3 on=objectNormal;
#ifdef USE_INSTANCING
on=mat3(instanceMatrix)*on;
#endif
vWn=mat3(modelMatrix)*on;}
/* vMt : brillance, métal, peinture, genre */
vec3 c=vec3(.004);float g=.25,mT=0.,p=0.;vec3 e=vec3(0.);vec3 P1=uP1;
#ifdef USE_INSTANCING_COLOR
P1=instanceColor;
#endif
if(k==0){c=P1;g=1.;mT=.22;p=1.;}else if(k==1){c=uP2;g=.95;mT=.22;p=2.;}else if(k==2){c=vec3(.0035,.0045,.006);g=1.;}else if(k==3){c=vec3(.006);g=.18;}
else if(k==4){c=vec3(.45,.14,.01);g=.9;e=vec3(.6,.18,.0);}else if(k==5){c=vec3(.35,.004,.004);g=.9;e=vec3(1.5,.015,.01)*uBrk;}else if(k==6){c=vec3(.7);g=.9;e=vec3(2.6,2.4,2.05);}
else if(k==7){c=vec3(.70,.73,.77);g=.95;mT=1.;}else if(k==8){c=vec3(.045);g=.3;mT=.5;}else if(k==9){c=vec3(.0105);g=.22;}else if(k==10){c=uTeam;e=uTeam*2.2;}
else if(k==11){c=vec3(.42,.45,.49);g=.6;mT=.85;}else if(k==12){c=vec3(.62,.012,.02);g=.6;}else if(k==13){c=vec3(.012,.013,.015);g=.85;}else if(k==14){c=vec3(.004);g=0.;}
else if(k==15){c=vec3(.30);g=.12;}else if(k==16){c=vec3(.0125);g=.10;}else if(k==17){c=vec3(.035,.037,.042);g=.45;mT=.6;}else if(k==18){c=uRim;g=1.-uRimK.y;mT=uRimK.x;}
else if(k==19){c=vec3(.3);e=uLip*1.7;}else if(k==20){c=vec3(.30,.31,.33);g=.7;mT=.9;}else if(k==21){c=uTeam*.85;g=.8;}
vCol=c;vEm=e;vMt=vec4(g,mT,p,float(k));`);
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D uGr,uStk,uTire;uniform float uMud,uLiv,uLMw,uStO;uniform vec3 uHd,uDr;varying vec3 vCp,vCn,vWn,vCol,vEm;varying vec4 vMt;varying float vAo;varying vec2 vUt;vec3 cS;float cG;
${GLSL_SKY}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{vec3 c=vCol,V=normalize(uCam-vWPos),N=normalize(vWn);float g=vMt.x,mt=vMt.y,pt=vMt.z,k=vMt.w,dist=distance(uCam,vWPos);vec3 p=vCp;
 if(pt>.5){ /* peinture : dégradé selon l'angle, paillettes, bandes et autocollants */
  float nv=max(dot(N,V),0.);c=mix(c*.72,c*1.10+.006,nv*nv);
  if(pt<1.5&&uLiv>.5){float sx=abs(p.x),bd=fract((p.z*.5+p.y*.75)*1.25),w=fwidth(bd)+.004;float st=smoothstep(.78,.82,sx)*smoothstep(0.,.02+w,bd)*(1.-smoothstep(.175,.195+w,bd))*step(.5,p.y)*step(p.y,1.1);float hd=smoothstep(.05,.062,sx)*(1.-smoothstep(.25,.262,sx))*step(1.,p.y);c=mix(c,vec3(.80,.80,.78),max(st,hd));}
  if(uStO>.5){vec4 s=vec4(0.);vec2 u=vec2(p.x-uHd.x,uHd.z-p.z)/1.02+.5;if(vCn.y>.45&&p.y>uHd.y-.35&&all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.))))s=texture2D(uStk,vec2(1.-u.x,1.-u.y));vec2 d=vec2((p.z-uDr.z)*sign(p.x)*-1.,p.y-uDr.y)/.86+.5;if(abs(vCn.x)>.45&&all(greaterThan(d,vec2(0.)))&&all(lessThan(d,vec2(1.))))s=texture2D(uStk,d);c=mix(c,s.rgb,s.a);}
  float fl=1.-smoothstep(4.,14.,dist);if(fl>.01){vec4 f=texture2D(uGr,(abs(vCn.x)>.6?p.zy:p.xz)*2.7);float sp=smoothstep(.80,.99,f.b)*fl;c+=c*sp*1.4*nv;}
 }
 if(k>14.5&&k<15.5)c*=texture2D(uTire,vUt).rgb*3.;
 /* boue */
 float md=0.;if(uMud>.01){vec2 q=abs(vCn.x)>.6?p.zy:p.xz;float n=texture2D(uGr,q*.21).r*.5+texture2D(uGr,q*.83).a*.35+texture2D(uGr,q*2.9).b*.15;float ln=mix(-.15,1.05,uMud)+(n-.5)*.75;float yb=k>14.5?p.y*.6+.30:p.y;md=(1.-smoothstep(ln-.07,ln+.07,yb))*smoothstep(0.,.25,uMud);md=max(md,smoothstep(.72,.80,texture2D(uGr,q*1.7+.3).a)*uMud*(1.-smoothstep(.3,1.5,yb))*.9);if(k>1.5&&k<2.5)md*=.55;c=mix(c,vec3(.115,.078,.046)*(.6+.8*n),md);g*=1.-md*.95;mt*=1.-md;}
 totalEmissiveRadiance+=vEm*(1.-md);
 /* reflets du ciel photographié et du sol */
 cS=vec3(0.);cG=g;if(g>.04){float cs=max(dot(N,V),0.);vec3 R=reflect(-V,N);float f0=mix(.05,1.,mt);float F=f0+(1.-f0)*pow(1.-cs,5.);vec3 gd=vec3(.085,.095,.060)*(.55+.45*vAo);vec3 sk=mix(gd,skyAt(R,(1.-g)*6.5+.3),smoothstep(-.10*(1.3-g),.06+.10*(1.-g),R.y));cS=sk*F*mix(vec3(1.),c*1.35,mt)*(.25+.75*g)*mix(.30,1.,vAo);c*=1.-mt*.85;}
 diffuseColor.rgb=c;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>',`{vec3 V=normalize(uCam-vWPos),R=reflect(-V,normalize(vWn));float a=max(dot(R,uSunD),0.);reflectedLight.directDiffuse+=cS*mix(.55,1.,gSunV)+vec3(3.2,2.8,2.2)*gSunV*cG*cG*(pow(a,1100.)*3.2+pow(a,90.)*.16+pow(a,14.)*.035);}`)});
  m.U=U;return m}

/* flammes d'échappement : une seule pièce, animée par la carte graphique */
export function flameGeo(pos){const P=[],Q=[],I=[];for(const [x,y,z] of pos)for(let q=0;q<2;q++){const b=P.length/3;for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,1]]){P.push(x,y,z);Q.push(u,v,q,x*7.)}I.push(b,b+1,b+2,b,b+2,b+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aQ',new THREE.Float32BufferAttribute(Q,4));g.setIndex(I);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5,-2.8),2.5);return g}
export function flameMat2(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...GU},
  vertexShader:'attribute vec4 aQ;uniform float uTime;varying vec3 vQ;void main(){float L=1.5+.35*sin(uTime*47.+aQ.w)+.2*sin(uTime*83.+aQ.w*2.);vec3 p=position+vec3(0.,0.,.1-aQ.y*L);if(aQ.z<.5)p.x+=aQ.x*.17;else p.y+=aQ.x*.17;vQ=aQ.xyw;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
  fragmentShader:`uniform float uTime;varying vec3 vQ;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float v=vQ.y,x=abs(vQ.x);float w=mix(.62,.06,pow(v,.7));float t=n(vec2(vQ.x*3.+vQ.z,v*5.-uTime*22.));float b=1.-smoothstep(w*(.55+.45*t),w*1.35+.05,x);float d=.65+.35*cos(v*26.-uTime*9.);float cr=(1.-smoothstep(0.,w*.55+.01,x))*(1.-smoothstep(.35,.75,v));vec3 c=vec3(.10,.38,1.5)*b*(1.-v)*1.6+vec3(1.2,1.5,1.9)*cr*d*1.5+vec3(.9,.25,.9)*b*(1.-smoothstep(.0,1.,v))*.12;gl_FragColor=vec4(c,1.);${TME}}`})}

export function buildCarKit(J,SU,tire,LIFT){const I=new THREE.Matrix4(),kit={J,L:J.corps,W:J.roue};
  const wm=(p)=>new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),p[0]<0?Math.PI:0),new THREE.Vector3(1,1,1));
  kit.parkA=fuse([[J.corps[1],I],...J.roues.map(p=>[J.roue[1],wm(p)])]);kit.parkB=fuse([[J.corps[2],I],...J.roues.map(p=>[J.roue[2],wm(p)])]);kit.parkC=fuse([[J.corps[3],I],...J.roues.map(p=>[J.roue[2],wm(p)])]);kit.shadow=fuse([[J.corps[3],I],...J.roues.map(p=>[J.roue[2],wm(p)])]);kit.flG=flameGeo(J.flammes);kit.flM=flameMat2();
  const shM=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  /* nouvelle voiture : même structure que l'ancienne (le reste du jeu n'y voit que du feu) */
  kit.make=(paint,teamCol)=>{const root=new THREE.Group(),body=new THREE.Group(),shell=new THREE.Group();body.position.y=.8;shell.position.y=-.8;root.add(body);body.add(shell);const mat=carMat(SU,tire),U=mat.U;U.uP1.value.set(paint);U.uP2.value.set(teamCol).multiplyScalar(.42);U.uTeam.value.set(teamCol);
    const b=new THREE.Mesh(J.corps[0],mat);b.receiveShadow=true;shell.add(b);const sh=new THREE.Mesh(kit.shadow,shM);sh.castShadow=true;sh.userData.rt=true;sh.onBeforeRender=()=>{kit.shadow.drawRange.count=0};sh.onAfterRender=()=>{kit.shadow.drawRange.count=Infinity};shell.add(sh);
    const rimM={color:U.uRim.value,set metalness(v){U.uRimK.value.x=v},set roughness(v){U.uRimK.value.y=v}},lipM={color:{set(){}},emissive:U.uLip.value},ws=[],cal=[];
    const wheels=J.roues.map((p,i)=>{const grp=new THREE.Group();grp.position.set(...p);shell.add(grp);const spin=new THREE.Group();grp.add(spin);const sg=new THREE.Group();sg.rotation.y=p[0]<0?Math.PI:0;spin.add(sg);const w=new THREE.Mesh(J.roue[0],mat);w.receiveShadow=true;sg.add(w);ws.push(w);const c=new THREE.Mesh(J.etrier[0],mat);c.rotation.y=p[0]<0?Math.PI:0;grp.add(c);cal.push(c);return {grp,spin,front:p[2]>0,rimM,lipM}});
    const f=new THREE.Mesh(kit.flG,kit.flM);f.visible=false;f.renderOrder=7;shell.add(f);const flame=new THREE.Group();flame.visible=false;shell.add(flame);
    const mdl={root,body,shell,wheels,flame,flames:[f],U:{mud:U.uMud,inv:{value:new THREE.Matrix4()}},mats:{Brakelight:{set emissiveIntensity(v){U.uBrk.value=v>6?4.2:1}}},CU:U,lod:0,bodyMesh:b,
      setLod(n){if(n===mdl.lod)return;mdl.lod=n;b.geometry=J.corps[n];for(const w of ws)w.geometry=J.roue[n];for(const c of cal)c.visible=n===0},
      sticker(tex,P){U.uStO.value=tex?1:0;if(tex){U.uStk.value=tex;U.uHd.value.copy(P.hood);U.uDr.value.copy(P.dl)}}};return mdl};
  /* voitures garées : par parking, trois niveaux de détail */
  kit.parked=(spots,townY,scene,hash,pal)=>{const lots=new Map();for(const s of spots){const k=s[3]??townY;const q=k+'|'+Math.floor(s[0]/95)+'|'+Math.floor(s[1]/70);if(!lots.has(q))lots.set(q,[]);lots.get(q).push(s)}const mat=carMat(SU,tire,{inst:true}),mm=new THREE.Matrix4(),c=new THREE.Color(),out=[];let id=0;mat.U.uTeam.value.set('#1a1c20');mat.U.uLip.value.set('#000000');mat.U.uRim.value.set('#9aa0a8');mat.U.uBrk.value=.12;
    for(const L of lots.values()){const bb=new THREE.Box3(),ids=L.map(()=>id++);const mk=g=>{const m=new THREE.InstancedMesh(g,mat,L.length);L.forEach(([x,z,ry,y],i)=>{mm.makeRotationY(ry);mm.setPosition(x,(y??townY)+.1,z);m.setMatrixAt(i,mm);c.set(pal[Math.floor(hash(ids[i],11)*pal.length)]);m.setColorAt(i,c);bb.expandByPoint(new THREE.Vector3(x,(y??townY)+1,z))});m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.visible=false;scene.add(m);return m};const a=mk(kit.parkB),b=mk(kit.parkC),s=bb.getBoundingSphere(new THREE.Sphere());s.radius+=3;out.push({a,b,s});a.visible=true;a.castShadow=true}
    const fr=new THREE.Frustum(),M=new THREE.Matrix4();return {sets:out,update(cam,k){M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(M);for(const o of out){const d=Math.max(0,o.s.center.distanceTo(cam.position)-o.s.radius),v=d<430*k&&fr.intersectsSphere(o.s);o.a.visible=v&&d<34*k;o.b.visible=v&&!o.a.visible}}}};
  return kit}

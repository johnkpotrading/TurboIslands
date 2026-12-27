/* ==========================================================================
   STADES — deux étages de tribunes, toiture en auvent sur arcs d'acier, façade,
   mâts d'éclairage, grandes arches et écran suspendu, buts avec vrai filet,
   parois en panneaux hexagonaux et verre. Dimensions du terrain inchangées.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_BUMP,GLSL_SKY,GLSL_FOG} from './core.js';
import {SB,structMat} from './struct.js';
const lerp=(a,b,t)=>a+(b-a)*t;

/* ---------- pelouse : tontes alternées, lignes peintes nettes à toute distance ---------- */
export function pitchMat(SU,D,TEAM,logo){const m=new THREE.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});m.defines={WLM:1};const f=v=>v.toFixed(3);
  return hook(m,'pelouse',sh=>{Object.assign(sh.uniforms,SU,{uT0:{value:TEAM[0]},uT1:{value:TEAM[1]},uLg:{value:logo}});
    sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nvarying vec2 vL;');sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvL=position.xz;');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`precision highp sampler2DArray;uniform sampler2DArray uSA;uniform sampler2D uGr,uLg;uniform vec3 uT0,uT1;varying vec2 vL;float pH;
${GLSL_BUMP}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float LN(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{vec2 p=vL;float dist=distance(uCam,vWPos),a=max(fwidth(p.x),fwidth(p.y))*.8+.004,far=smoothstep(12.,60.,dist);vec4 g=texture2D(uGr,p*.031),g2=texture2D(uGr,p*.17+.3);
 vec3 t0=texture(uSA,vec3(p*.52,13.)).rgb,t1=texture(uSA,vec3(p.yx*.13+.4,13.)).rgb;vec3 c=mix(t0,t1,.18+.42*far);pH=dot(t0,vec3(3.));
 /* tonte en bandes : le sens de l'herbe change la brillance selon l'angle de vue */
 float st=smoothstep(.5-a*.1,.5+a*.1,abs(fract(p.x/20.)-.5)*2.);float vx=clamp((uCam.x-vWPos.x)/max(dist,1.),-1.,1.);c*=mix(.80,1.16,st)*(1.+.10*vx*(st*2.-1.));c*=.84+.30*g.r;c*=vec3(.94,1.10,1.20);
 float wr=smoothstep(.22,.55,g2.a+.25*g2.b);c=mix(c,vec3(.115,.130,.045),(1.-wr)*.13*(1.-far*.6));
 float ax=abs(p.x),az=abs(p.y);vec3 tm=p.x<0.?uT0:uT1;c=mix(c,tm*dot(c,vec3(.6,1.2,.4))*1.25,.05*smoothstep(8.,${f(D.L-20)},ax)+.13*smoothstep(${f(D.L-14)},${f(D.L)},ax));
 float ins=step(rbox(p,vec2(${f(D.L-D.RF*.6)},${f(D.W-D.RF*.6)}),${f(D.RC-D.RF*.6)}),.15);
 float l=LN(rbox(p,vec2(${f(D.L-D.RF*.6)},${f(D.W-D.RF*.6)}),${f(D.RC-D.RF*.6)}),.16,a);
 l=max(l,LN(p.x,.16,a)*ins);l=max(l,LN(length(p)-12.,.16,a));l=max(l,1.-smoothstep(.85-a,.85+a,length(p)));
 vec2 b=vec2(ax-${f(D.L-18)},az-20.);float bx=max(-(ax-${f(D.L-18)}),az-20.);l=max(l,LN(bx,.16,a)*step(ax,${f(D.L)}));
 l=max(l,LN(length(vec2(ax-${f(D.L-18)},az))-9.,.16,a)*step(ax,${f(D.L-18)}));
 l*=mix(.72,1.,smoothstep(.10,.42,g2.a))*(1.-.35*far*0.);
 vec2 q=vec2(p.x/44.+.5,(az-26.)/11.+.5);if(p.y>0.)q.x=1.-q.x;float lg=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture2D(uLg,q).a:0.;l=max(l,lg*.30);
 c=mix(c,vec3(.68,.70,.66)*(.72+.36*pH),l*.92);
 /* ligne et sol des buts aux couleurs de l'équipe */
 if(ax>${f(D.L-.35)}&&az<${f(D.GW)}){vec2 h=p*1.2;float gd=max(LN(fract(h.x)-.5,.02,a),LN(fract(h.y)-.5,.02,a));c=mix(vec3(.035,.038,.045)*(.8+.5*g2.r),tm*.55,.35+.35*gd);float gl=LN(ax-${f(D.L)},.24,a);c=mix(c,vec3(.8),gl);totalEmissiveRadiance+=tm*(gl*.5+.05+gd*.10);}
 diffuseColor.rgb=c;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,pH,.012);')})}

/* ---------- parois : panneaux hexagonaux sombres + verre ---------- */
const HEX=`vec4 hexC(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 h=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 q=vec4(p-h.xy*s,p-(h.zw+.5)*s);return dot(q.xy,q.xy)<dot(q.zw,q.zw)?vec4(q.xy,h.xy):vec4(q.zw,h.zw+.5);}
float hexD(vec2 p){p=abs(p);return max(dot(p,vec2(.5,.8660254)),p.x);}
float hhh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}`;
export function wallMat(SU,TEAM,top=10.21){const m=new THREE.MeshLambertMaterial({side:THREE.DoubleSide});m.defines={VBAKE:1};
  return hook(m,'paroi',sh=>{Object.assign(sh.uniforms,SU,{uT0:{value:TEAM[0]},uT1:{value:TEAM[1]}});
    sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nattribute vec3 aW;attribute vec4 bake;varying vec3 vW;varying vec2 vBake;varying vec3 vWn;');sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvW=aW;vBake=bake.xy;vWn=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`uniform sampler2D uGr;uniform vec3 uT0,uT1;varying vec3 vW;varying vec3 vWn;vec3 wS;
${HEX}${GLSL_SKY}
float LN(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{float u=vW.x,v=vW.y;vec3 tm=vW.z<.5?uT0:uT1;float a=max(fwidth(u),fwidth(v))*.8+.002,dist=distance(uCam,vWPos),dt=1.-smoothstep(35.,110.,dist);vec4 g=texture2D(uGr,vec2(u,v)*.06);
 vec4 h=hexC(vec2(u,v)/.92);float hd=.5-hexD(h.xy),r=hhh(h.zw);float gr=smoothstep(.015,.015+a*1.2+.03,hd);
 vec3 c=mix(vec3(.030,.034,.045),vec3(.050,.057,.074),r)*(.8+.4*g.r);c=mix(c*.35,c,mix(1.,gr,dt));c+=vec3(.05,.06,.075)*(1.-smoothstep(.0,.05,abs(hd-.075)))*dt*.5;
 /* montants métalliques tous les 8 m */
 float su=abs(fract(u/8.)-.5)*8.;float seam=smoothstep(.22-a,.22+a,su)*0.+1.-smoothstep(.16-a,.16+a,abs(su-4.));c=mix(c,vec3(.20,.215,.235)*(.85+.3*g.b),seam);float bolt=LN(length(vec2(abs(su-4.)-.09,fract(v/.8)*.8-.4)),.02,a)*dt;c*=1.-bolt*.6;
 float top=${top.toFixed(4)};float led=LN(v-.34,.045,a)+LN(v-top+.22,.055,a);float band=LN(v-top+.22,.32,a);c=mix(c,vec3(.02,.022,.027),band*.85);
 float pulse=.75+.25*sin(uTime*1.6+u*.12);float cell=step(.935,r)*smoothstep(2.5,8.5,v)*gr;
 totalEmissiveRadiance+=tm*(led*2.4+cell*.55*pulse*dt+exp(-abs(v-.34)*5.)*.10+exp(-abs(v-top+.22)*4.)*.12);
 vec3 V=normalize(uCam-vWPos),N=normalize(vWn);if(dot(N,V)<0.)N=-N;float F=.05+.95*pow(max(1.-max(dot(N,V),0.),0.),5.);vec3 R=reflect(-V,N);wS=mix(vec3(.05,.09,.04),skyAt(R,3.5)*.55,smoothstep(-.05,.18,R.y))*F*(.55+.45*gr);
 diffuseColor.rgb=c;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>','{vec3 V=normalize(uCam-vWPos),N=normalize(vWn);if(dot(N,V)<0.)N=-N;reflectedLight.directDiffuse+=wS*mix(.4,1.,gAO)+vec3(3.2,2.7,2.1)*pow(max(dot(reflect(-V,N),uSunD),0.),180.)*.35*gSunV;}')})}
export function glassMat(TEAM){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...GU,uT0:{value:TEAM[0]},uT1:{value:TEAM[1]}},
  vertexShader:'attribute vec3 aW;varying vec3 vW,vP,vN;void main(){vW=aW;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`precision highp float;uniform vec3 uT0,uT1,uCam,uSunD;uniform float uTime;varying vec3 vW,vP,vN;
${HEX}${GLSL_SKY}
void main(){float u=vW.x,v=vW.y;vec3 tm=vW.z<.5?uT0:uT1;float a=max(fwidth(u),fwidth(v))*.9+.002,dist=distance(uCam,vP),dt=1.-smoothstep(18.,75.,dist);vec3 V=normalize(uCam-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 float F=.03+.97*pow(max(1.-max(dot(N,V),0.),0.),5.);vec3 R=reflect(-V,N);vec3 sk=skyAt(R,1.5)*.55;
 vec4 h=hexC(vec2(u,v)/1.85);float hd=.5-hexD(h.xy);float ln=1.-smoothstep(.010,.010+a*.6,hd);float tp=smoothstep(9.,12.5,v),bt=smoothstep(2.2,0.,v);
 float al=F*.75+.035;vec3 c=mix(vec3(.55,.75,.90)*.5,sk,clamp(F*1.6,0.,1.));float g=ln*dt*(.16+.28*max(tp,bt));c=mix(c,tm*1.3+.15,clamp(g*2.2,0.,1.));al=max(al,g);al+=(tp*tp+bt*bt)*.05;
 float sp=pow(max(dot(R,uSunD),0.),700.);c+=vec3(3.,2.6,2.)*sp;al=min(al+sp,.85);gl_FragColor=vec4(c,al);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`})}
/* filet de but : cordes en losanges, ombrées */
export function netMat(TEAM){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...GU,uT0:{value:TEAM[0]},uT1:{value:TEAM[1]}},
  vertexShader:'attribute vec3 aW;varying vec3 vW,vP;uniform float uTime;void main(){vW=aW;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`precision highp float;uniform vec3 uT0,uT1,uCam;varying vec3 vW,vP;
void main(){vec2 p=vW.xy/.46;vec2 q=vec2(p.x+p.y,p.x-p.y)*.7071;vec2 f=abs(fract(q)-.5);vec2 w=fwidth(q);float a=max(w.x,w.y);float d=min(.5-f.x,.5-f.y);float cov=clamp(a*.9,0.,1.);float ln=1.-smoothstep(.045,.045+a*.9+.01,d);float kn=1.-smoothstep(.10,.10+a+.01,length(vec2(.5)-f));ln=max(ln,kn);
 ln=mix(ln,.22,smoothstep(.35,1.1,a));vec3 tm=vW.z<.5?uT0:uT1;vec3 c=mix(vec3(.82,.84,.86),tm*1.1+.1,.30)*(.62+.38*smoothstep(-.2,.4,sin(q.x*40.)*sin(q.y*40.)));gl_FragColor=vec4(c,ln*.88);if(gl_FragColor.a<.02)discard;
#include <tonemapping_fragment>
#include <encodings_fragment>
}`})}
/* écrans : texte défilant sur dalle à LED */
export function screenMat(tex,TEAM){return new THREE.ShaderMaterial({uniforms:{...GU,t:{value:tex},uT0:{value:TEAM[0]},uT1:{value:TEAM[1]}},
  vertexShader:'attribute vec3 aW;varying vec3 vW,vP;void main(){vW=aW;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`precision highp float;uniform sampler2D t;uniform float uTime;uniform vec3 uT0,uT1,uCam;varying vec3 vW,vP;
void main(){vec3 tm=vW.z<.5?uT0:uT1;float H=1.9;vec2 uv=vec2((vW.x+uTime*2.2)/(H*16.),vW.y);float tx=texture2D(t,uv).r;float s=fract((vW.x+uTime*2.2)/14.+vW.y*.35);vec3 bg=mix(tm*.10+.008,tm*.34,smoothstep(.0,.06,s)*(1.-smoothstep(.45,.51,s)));vec3 c=mix(bg,vec3(1.7),tx);
 float d=distance(uCam,vP),k=1.-smoothstep(10.,34.,d);vec2 g=abs(fract(vec2(vW.x,vW.y*H)*9.)-.5);c*=mix(1.,.55+.9*smoothstep(.48,.30,max(g.x,g.y)),k);c*=smoothstep(0.,.05,vW.y)*smoothstep(1.,.95,vW.y)*.9+.1;gl_FragColor=vec4(c*1.15,1.);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`})}

/* bande de surface avec coordonnées (u m, v m, équipe) */
export class Band{constructor(){this.P=[];this.N=[];this.W=[];this.I=[]}
  strip(A,B,uA,vA,vB,team,flip=false){const b=this.P.length/3,n=A.length;for(let i=0;i<n;i++){const i0=Math.max(i-1,0),i1=Math.min(i+1,n-1),t=[A[i1][0]-A[i0][0],A[i1][1]-A[i0][1],A[i1][2]-A[i0][2]],w=[B[i][0]-A[i][0],B[i][1]-A[i][1],B[i][2]-A[i][2]];let N=[t[1]*w[2]-t[2]*w[1],t[2]*w[0]-t[0]*w[2],t[0]*w[1]-t[1]*w[0]];const l=(Math.hypot(...N)||1)*(flip?-1:1);N=N.map(v=>v/l);
      this.P.push(...A[i],...B[i]);this.N.push(...N,...N);this.W.push(uA[i],vA,team,uA[i],vB,team)}
    for(let i=0;i<n-1;i++){const p=b+i*2;if(flip)this.I.push(p,p+1,p+3,p,p+3,p+2);else this.I.push(p,p+3,p+1,p,p+2,p+3)}}
  geo(bake){const g=new THREE.BufferGeometry(),n=this.P.length/3;g.setAttribute('position',new THREE.Float32BufferAttribute(this.P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.N,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(this.W,3));if(bake)g.setAttribute('bake',new THREE.BufferAttribute(new Uint8Array(n*4).fill(255),4,true));g.setIndex(this.I);g.computeBoundingSphere();return g}}

/* petite voiture-spectatrice */
function fanCar(lod){const s=new SB();s.m('uni','#ffffff',{gl:.75});if(lod){s.box(0,.22,0,.92,.30,1.9,{b:.09,f:'xXYzZ'})}else s.box(0,.22,0,.92,.30,1.9,{f:'xXYzZ'});
  const c='#0d1218',P=(x,y,z)=>[x,y,z],a=[[-.38,.52,.42],[.38,.52,.42],[.30,.80,.10],[-.30,.80,.10],[-.30,.80,-.42],[.30,.80,-.42],[.38,.52,-.72],[-.38,.52,-.72]];s.m('uni',c,{gl:1,mt:.1});s.quad(a[0],a[1],a[2],a[3],{});s.quad(a[6],a[7],a[4],a[5],{});s.quad(a[1],a[6],a[5],a[2],{});s.quad(a[7],a[0],a[3],a[4],{});s.m('uni','#ffffff',{gl:.75});s.quad(a[3],a[2],a[5],a[4],{});
  s.m('uni','#101113');for(const z of [.6,-.58])for(const x of [-.40,.40]){if(lod){s.M=new THREE.Matrix4().makeRotationZ(Math.PI/2).setPosition(x+(x>0?.10:.06),.2,z);s.cyl(0,0,0,.2,.2,.16,10);s.M=null}else s.box(x,0,z,.17,.36,.38,{f:'xXzZ'})}
  s.m('uni','#fff3cf',{em:.25});for(const x of [-.32,.32])s.quad([x-.09,.36,.955],[x+.09,.36,.955],[x+.09,.45,.955],[x-.09,.45,.955],{});s.m('uni','#ff2a1c',{em:.12});for(const x of [-.32,.32])s.quad([x+.10,.38,-.955],[x-.10,.38,-.955],[x-.10,.45,-.955],[x+.10,.45,-.955],{});return s.geometry()}

export function buildStadium({SURF,stM,scene,arena,perim,runs,D,TEAM,TEAMC,STADIUMS,glowTex,addSB,shadowOnly,hash,quadGlow}){
  const {L,W,RC,GW,GH,GD,WALLH,RF,GATE}=D,out={},tc=TEAM.map(c=>'#'+c.clone().getHexString());
  const fr=(p,off=0,y=0)=>({p:[p.x+p.nx*off,y,p.z+p.nz*off],s:[p.nx,0,p.nz],u:[0,1,0]}),side=r=>r.reduce((a,p)=>a+p.x,0)>0?1:0;
  /* texte peint sur la pelouse et rubans des écrans */
  const cvT=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c),d=()=>{x.clearRect(0,0,w,h);f(x,w,h);t.needsUpdate=true};d();if(document.fonts)document.fonts.load('40px "Russo One"').then(d).catch(()=>{});t.anisotropy=4;return t};
  const logo=cvT(1024,256,(x,w,h)=>{x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='150px "Russo One",Impact,sans-serif';x.fillText('TURBO ISLANDS',w/2,h/2,1000)});
  const rib=cvT(2048,128,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textBaseline='middle';x.font='84px "Russo One",Impact,sans-serif';const T=['TURBO ISLANDS','★','BOOST','★','ALLEZ !','★','GOAL','★'];let p=30;const ws=T.map(t=>x.measureText(t).width),sp=(w-ws.reduce((a,b)=>a+b,0))/T.length;T.forEach((t,i)=>{x.fillText(t,p,h/2+6);p+=ws[i]+sp})});rib.wrapS=THREE.RepeatWrapping;
  const pitchM=pitchMat(SURF.U,D,TEAM,logo),pitchG=new THREE.PlaneGeometry(168,94,12,8).rotateX(-Math.PI/2);{const pm=new THREE.Mesh(pitchG,pitchM);pm.position.y=.03;pm.receiveShadow=true;arena.add(pm)}

  /* ===== parois ===== */
  const wb=new Band(),gb=new Band(),sb=new SB();
  for(const run of runs(perim(.9),GATE,GW)){const t=side(run),U=[0];for(let i=1;i<run.length;i++)U.push(U[i-1]+Math.hypot(run[i].x-run[i-1].x,run[i].z-run[i-1].z));const pt=(q,y)=>run.map(p=>[p.x-p.nx*q,y,p.z-p.nz*q]);
    const PR=[];for(let k=0;k<=9;k++){const f=k/9*Math.PI/2;PR.push([RF-RF*Math.sin(f),RF-RF*Math.cos(f),f*RF])}for(let k=0;k<9;k++)wb.strip(pt(PR[k][0],PR[k][1]),pt(PR[k+1][0],PR[k+1][1]),U,PR[k][2],PR[k+1][2],t);
    /* normales lissées dans l'arrondi */
    gb.strip(pt(0,RF),pt(0,WALLH),U,0,WALLH-RF,t);
    /* rail haut : profilé métal + tube lumineux ; lisse basse ; montants */
    const F=run.map(p=>fr(p));sb.m('metal','#3a4048',{gl:.6,mt:.5});sb.sweep([[-.16,WALLH-.10],[.30,WALLH-.10],[.30,WALLH+.34],[-.16,WALLH+.34]],F,{closed:true});sb.sweep([[-.10,RF-.10],[.26,RF-.10],[.26,RF+.16],[-.10,RF+.16]],F,{closed:true});
    sb.m('uni',tc[t],{em:.42});sb.sweep([[-.17,WALLH+.02],[-.24,WALLH+.12],[-.17,WALLH+.22]],F,{flip:true});sb.sweep([[-.105,RF-.02],[-.15,RF+.03],[-.105,RF+.08]],F,{flip:true});
    for(let i=0;i<run.length;i+=9){const p=run[i],a=Math.atan2(p.nx,p.nz);sb.m('metal','#4a515a',{gl:.55,mt:.5});sb.box(p.x+p.nx*.16,RF,p.z+p.nz*.16,.22,WALLH-RF,.34,{ry:a,b:.03,f:'xXzZ'});sb.m('uni',tc[t],{em:.16});sb.box(p.x-p.nx*.02,RF+.3,p.z-p.nz*.02,.05,WALLH-RF-.6,.02,{ry:a,f:'z'})}}
  const wallM=wallMat(SURF.U,TEAM),glM=glassMat(TEAM);{const g=wb.geo(true);{/* lissage vertical des normales */const P=g.attributes.position,N=g.attributes.normal,mp=new Map();for(let i=0;i<P.count;i++){const k=Math.round(P.getX(i)*50)+','+Math.round(P.getY(i)*50)+','+Math.round(P.getZ(i)*50);let e=mp.get(k);if(!e)mp.set(k,e=[0,0,0,[]]);e[0]+=N.getX(i);e[1]+=N.getY(i);e[2]+=N.getZ(i);e[3].push(i)}for(const e of mp.values()){const l=Math.hypot(e[0],e[1],e[2])||1;for(const i of e[3])N.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}}
    const m=new THREE.Mesh(g,wallM);m.receiveShadow=true;arena.add(m);out.bake=[m];const q=new THREE.Mesh(gb.geo(),glM);q.renderOrder=4;arena.add(q)}

  /* ===== buts ===== */
  const nb=new Band(),sc=new Band();
  for(const t of [0,1]){const s=t?1:-1,x0=s*L,x1=s*(L+GD),fl=(a,b,c)=>[a,b,c];
    const fp=[];const rr=1.1;fp.push(fl(x0,0,-GW));fp.push(fl(x0,GH-rr,-GW));for(let k=1;k<=5;k++){const a=k/5*Math.PI/2;fp.push(fl(x0,GH-rr+rr*Math.sin(a),-GW+rr*(1-Math.cos(a))))}for(let k=0;k<=5;k++){const a=k/5*Math.PI/2;fp.push(fl(x0,GH-rr+rr*Math.cos(a),GW-rr+rr*Math.sin(a)))}fp.push(fl(x0,0,GW));
    sb.m('metal','#eef0f2',{gl:.7,mt:.15});sb.tube(fp,.40,12);sb.m('uni',tc[t],{em:.45});sb.tube(fp.map(p=>[p[0]-s*.36,p[1]-(p[1]>GH-.5?0:0),p[2]]),.11,6);sb.m('metal','#2b3038',{gl:.6,mt:.6});for(const [y,z] of [[.0,-GW],[.0,GW]])sb.cyl(x0,y,z,.72,.60,.5,16,{ao0:.5});for(const z of [-GW+2.5,0,GW-2.5])sb.tube([[x0,GH,z-.35],[x0,GH,z+.35]],.46,12);
    /* armature arrière et filet qui pend légèrement */
    sb.m('metal','#4a5058',{gl:.5,mt:.5});for(const z of [-GW,GW]){sb.tube([[x1,0,z],[x1,GH,z]],.14,8);sb.tube([[x0,GH,z],[x1,GH,z]],.10,8)}sb.tube([[x1,GH,-GW],[x1,GH,GW]],.12,8);sb.tube([[x1,.08,-GW],[x1,.08,GW]],.10,6);
    const G=(P,nu,nv,uL,vL)=>{for(let i=0;i<nu;i++){const A=[],B=[],U=[];for(let j=0;j<=nv;j++){A.push(P(i/nu,j/nv));B.push(P((i+1)/nu,j/nv));U.push(j/nv*vL)}nb.strip(A,B,U,i/nu*uL,(i+1)/nu*uL,t)}};
    const bow=(a)=>Math.sin(a*Math.PI);
    G((a,b)=>[x1+s*.35*bow(a)*bow(b),a*GH,lerp(-GW,GW,b)],5,10,GH,2*GW);G((a,b)=>[lerp(x0,x1,b),GH-.45*bow(a)*bow(b),lerp(-GW,GW,a)],8,6,2*GW,GD);for(const z of [-1,1])G((a,b)=>[lerp(x0,x1,b),a*GH,z*(GW+.25*bow(a)*bow(b))],5,6,GH,GD);
    /* arche en treillis au-dessus du but, écran géant */
    const AR=(a,r,dx)=>[x0+s*(1.5+dx),-1+Math.sin(a)*r,Math.cos(a)*r],N=26;sb.m('metal','#dfe3e7',{gl:.55,mt:.25});const ln=(r,dx)=>Array.from({length:N+1},(_,k)=>AR(Math.PI*k/N,r,dx));for(const [r,dx,q] of [[15.6,-.7,.20],[15.6,.7,.20],[14.4,0,.24]])sb.tube(ln(r,dx),q,8);
    sb.m('metal','#aeb5bc',{gl:.5,mt:.3});for(let k=0;k<N;k++){const a=Math.PI*k/N,b=Math.PI*(k+.5)/N,c=Math.PI*(k+1)/N;for(const dx of [-.7,.7]){sb.tube([AR(a,15.6,dx),AR(b,14.4,0)],.075,4);sb.tube([AR(b,14.4,0),AR(c,15.6,dx)],.075,4)}sb.tube([AR(a,15.6,-.7),AR(a,15.6,.7)],.06,4)}
    sb.m('uni',tc[t],{em:.5});sb.tube(ln(14.1,0),.09,6);
    const sx=x0+s*2.6,sy0=GH+1.2,sy1=GH+4.4;sb.m('metal','#1d2126',{gl:.5,mt:.3});sb.box(sx+s*.35,sy0-.25,0,.6,sy1-sy0+.5,17.2,{b:.08,f:'xXYyzZ'});sb.m('metal','#5a6169',{gl:.5,mt:.5});for(const z of [-6.5,6.5])sb.tube([[sx+s*.5,0,z*1.9],[sx+s*.5,sy0,z]],.22,8);
    const A=[],B=[],U=[];for(const q of [-1,1]){A.push([sx,sy0,q*s*8.4]);B.push([sx,sy1,q*s*8.4]);U.push((q+1)*8.4)}sc.strip(A,B,U,0,1,t,false)}
  {const nm=new THREE.Mesh(nb.geo(),netMat(TEAM));nm.renderOrder=3;arena.add(nm)}

  /* ===== tribunes : deux étages ===== */
  const R1=7,d1=r=>1.5+r*2,h1=r=>(r+1)*1.3,U0=7.0,UY=11.7,UR=6,ud=1.62,uh=1.26,fans=[];
  const lowP=()=>{const P=[];for(let r=0;r<R1;r++){P.push([d1(r),r*1.3]);P.push([d1(r),h1(r)])}P.push([15.5,h1(R1-1)]);return P},upP=()=>{const P=[[U0,UY-1.9],[U0,UY+.95],[U0+.16,UY+.95],[U0+.16,UY]];for(let r=0;r<UR;r++){P.push([U0+1.0+r*ud,UY+r*uh]);P.push([U0+1.0+r*ud,UY+(r+1)*uh])}P.push([U0+1.0+UR*ud,UY+UR*uh]);return P};
  const capPoly=(s2,poly,p,flip)=>{const tri=THREE.ShapeUtils.triangulateShape(poly.map(q=>new THREE.Vector2(q[0],q[1])),[]);const n=[-p.nz*(flip?-1:1),0,p.nx*(flip?-1:1)];const id=poly.map(q=>s2.v([p.x+p.nx*q[0],q[1],p.z+p.nz*q[0]],n,q[0]/s2.sc,q[1]/s2.sc,.9));for(const f of tri){const a=poly[f[0]],b=poly[f[1]],c=poly[f[2]];const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if((cr>0)!==flip)s2.tri(id[f[0]],id[f[1]],id[f[2]]);else s2.tri(id[f[0]],id[f[2]],id[f[1]])}};
  const stand=(s2,far)=>{for(const run of runs(perim(far?4.5:2.2),16,14)){const t=side(run),F=run.map(p=>fr(p));
      s2.m('beton','#8f9196');s2.sweep(lowP(),F,{flip:true,aof:(i,j)=>j%2===0?.62:1});
      s2.m('beton','#a3a5a8');s2.sweep(upP(),F,{flip:true,aof:(i,j)=>j<4?1:(j%2===0?.62:1)});
      /* bandes de couleur sur les nez de marche, dessous de l'étage haut, mur arrière */
      s2.m('uni',tc[t],{gl:.2});for(let r=0;r<R1;r++)s2.sweep([[d1(r)-.02,h1(r)-.14],[d1(r)-.02,h1(r)+.015],[d1(r)+.22,h1(r)+.015]],F,{flip:true});for(let r=0;r<UR;r++)s2.sweep([[U0+.98+r*ud,UY+(r+1)*uh-.14],[U0+.98+r*ud,UY+(r+1)*uh+.015],[U0+1.2+r*ud,UY+(r+1)*uh+.015]],F,{flip:true});
      s2.m('metal','#cfd3d7',{gl:.3});s2.sweep([[U0,UY-1.9],[U0+4.5,UY-2.3],[15.7,9.1]],F,{flip:false,aof:(i,j)=>[.75,.5,.35][j]});
      const bk=UY+UR*uh;s2.m('metal','#cfd4d9',{gl:.4});s2.sweep([[16.9,9.0],[17.5,12.4]],F,{flip:false,aof:(i,j)=>[.6,1][j]});s2.m('tole','#dfe3e6',{gl:.3,sc:3.2});s2.sweep([[17.5,12.4],[17.5,bk+1.2]],F,{flip:false});s2.m('metal','#cfd4d9',{gl:.4});s2.sweep([[17.62,bk+1.1],[17.62,bk+1.5],[17.2,bk+1.6]],F,{flip:false});s2.sweep([[17.2,bk+1.6],[17.1,bk]],F,{flip:false});
      /* façade basse : soubassement, vitrages, lames */
      s2.m('beton','#8a8781');s2.sweep([[16.2,0],[16.2,1.4],[15.9,1.5]],F,{flip:false,aof:(i,j)=>[.5,1,1][j]});s2.m('metal','#2f353c',{gl:.5,mt:.4});s2.sweep([[15.9,5.0],[15.9,9.0],[16.9,9.0]],F,{flip:false,aof:(i,j)=>[1,.6,.6][j]});s2.m('uni',tc[t],{em:.34});s2.sweep([[15.95,4.86],[15.95,5.02]],F,{flip:false});s2.sweep([[17.52,12.55],[17.52,12.75]],F,{flip:false});
      let u=0;for(let i=0;i<run.length-1;i++){const a=run[i],b=run[i+1],at=(p,d,y)=>[p.x+p.nx*d,y,p.z+p.nz*d],w=Math.hypot(b.x-a.x,b.z-a.z);const n=Math.max(1,Math.round(w*1.8/2.4));s2.m('verre','#ffffff',{gl:1});s2.quad(at(b,15.88,1.5),at(a,15.88,1.5),at(a,15.88,4.86),at(b,15.88,4.86),{uv:[[u+n,300],[u,300],[u,301],[u+n,301]].map(q=>[q[0]+t*50,q[1]])});u+=n}
      const st=far?2:1;for(let i=0;i<run.length;i+=st){const p=run[i],a=Math.atan2(p.nx,p.nz),bx=(d,y,sx,sy,sz)=>s2.box(p.x+p.nx*d,y,p.z+p.nz*d,sx,sy,sz,{ry:a,f:'xXZ'});if(!far){s2.m('metal','#1f242a',{gl:.5});bx(15.93,1.5,.12,3.4,.14)}if(i%2===0){s2.m('metal','#f0f2f4',{gl:.45});bx(17.85,8.2,.20,bk-6.2,.75)}}
      /* flancs fermés aux extrémités */
      const lp=[...lowP(),[16.2,9.1],[16.2,0]],up=[...upP().slice(0,-1),[17.2,bk],[17.2,9.0],[15.7,9.1],[U0+4.5,UY-2.3]];for(const [k,fl] of [[0,true],[run.length-1,false]]){const p=run[k];s2.m('metal','#59616b',{gl:.35,mt:.2});capPoly(s2,lp,p,fl);capPoly(s2,up,p,fl);}
    }};
  stand(sb,false);
  /* garde-corps vitré et ruban d'écrans sur le nez de l'étage haut */
  for(const run of runs(perim(2.2),16,14)){const t=side(run),U=[0];for(let i=1;i<run.length;i++)U.push(U[i-1]+Math.hypot(run[i].x-run[i-1].x,run[i].z-run[i-1].z)*1.12);const pt=(q,y)=>run.map(p=>[p.x+p.nx*q,y,p.z+p.nz*q]);sc.strip(pt(U0-.06,UY-1.55),pt(U0-.06,UY+.35),U,0,1,t);
    const F=run.map(p=>fr(p));sb.m('metal','#1c2025',{gl:.5,mt:.3});sb.sweep([[U0-.10,UY-1.66],[U0-.10,UY-1.55],[U0,UY-1.55]],F,{flip:true});sb.sweep([[U0,UY+.35],[U0-.10,UY+.35],[U0-.10,UY+.46],[U0,UY+.46]],F,{flip:true});sb.m('metal','#c9ced3',{gl:.8,mt:.8});sb.sweep([[U0+.02,UY+1.0],[U0+.08,UY+1.08],[U0+.14,UY+1.0]],F,{flip:true})}
  {const m=new THREE.Mesh(sc.geo(),screenMat(rib,TEAM));arena.add(m)}

  /* ===== toiture : arcs d'acier, voile, projecteurs ===== */
  const glows=[];
  const roof=(s2,far)=>{for(const run of runs(perim(far?4.5:2.2),16,14)){const t=side(run),F=run.map(p=>fr(p)),pf=[[1.2,24.9],[4,26.2],[8,27.3],[12.5,27.9],[17.2,27.4],[18.6,26.4]];
      s2.m('metal','#f2f4f5',{gl:.35});s2.sweep(pf.map(q=>[q[0],q[1]+.22]),F,{flip:true});s2.m('uni','#dfe6ea',{em:.030});s2.sweep(pf,F,{flip:false,aof:(i,j)=>[1,.95,.85,.75,.6,.5][j]});s2.m('metal','#ced3d8',{gl:.5,mt:.3});s2.sweep([[1.2,24.9],[.95,24.75],[.95,25.35],[1.2,25.12]],F,{flip:true});s2.sweep([[18.6,26.4],[18.8,26.3],[18.8,26.75],[18.6,26.62]],F,{flip:false});s2.m('uni',tc[t],{em:.40});s2.sweep([[.93,24.95],[.90,25.05],[.93,25.15]],F,{flip:true});
      const step=far?3:3;for(let i=0;i<run.length;i+=step){const p=run[i],at=(d,y)=>[p.x+p.nx*d,y,p.z+p.nz*d];const c=new THREE.CatmullRomCurve3([[19.6,0],[20.6,12],[19.4,23],[14.5,29.0],[8,28.6],[1.6,25.6]].map(q=>new THREE.Vector3(...at(q[0],q[1])))).getPoints(far?9:20).map(v=>v.toArray());
        s2.m('metal','#f4f5f6',{gl:.55,mt:.12});s2.tube(c,far?.42:(q=>.44-.20*q),far?4:8);if(!far){s2.m('beton','#9b9992');s2.cyl(p.x+p.nx*19.6,-.3,p.z+p.nz*19.6,1.1,.85,1.1,12,{ao0:.5});s2.m('metal','#c9ced3',{gl:.5,mt:.3});for(const [a,b] of [[[17.5,19.6],[19.9,21.4]],[[12.5,27.9],[13.4,29.2]],[[8,27.4],[7.4,28.5]]])s2.tube([at(...a),at(...b)],.10,5)}
        if(i%(step*2)===0||far){const y=24.0,q=at(1.9,y);if(!far){s2.m('metal','#2a2f35',{gl:.4});const an=Math.atan2(-p.nx,-p.nz);s2.M=new THREE.Matrix4().compose(new THREE.Vector3(...q),new THREE.Quaternion().setFromEuler(new THREE.Euler(.62,an,0,'YXZ')),new THREE.Vector3(1,1,1));s2.box(0,-.8,0,3.4,1.6,.28,{b:.05,f:'xXYyzZ'});for(let a=0;a<5;a++)for(let b=0;b<2;b++){s2.m('uni','#fff6e2',{em:.9});s2.quad([a*.62-1.24-.24,b*.7-.35-.26,.15],[a*.62-1.24+.24,b*.7-.35-.26,.15],[a*.62-1.24+.24,b*.7-.35+.26,.15],[a*.62-1.24-.24,b*.7-.35+.26,.15],{})}s2.M=null;glows.push([q[0]-p.nx*.4,q[1]-.2,q[2]-p.nz*.4,4.6])}else{s2.m('uni','#fff4dd',{em:.8});s2.box(q[0],q[1]-.5,q[2],1.6,1.1,1.6,{f:'xXzZ'})}}}}};
  roof(sb,false);
  /* ===== mâts d'éclairage et grandes arches croisées portant l'écran ===== */
  const masts=(s2,far)=>{for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*82,z=sz*58;if(far){s2.m('metal','#9da4ab',{gl:.4,mt:.3});s2.cyl(x,0,z,1.0,.6,33,5,{cap:false})}else{s2.m('beton','#96938c');s2.box(x,-.3,z,3.4,1.0,3.4,{b:.12});s2.m('metal','#aab1b8',{gl:.5,mt:.35});const w=y=>1.15-.55*y/33,C=y=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+a*w(y),y+.6,z+b*w(y)]);for(let k=0;k<4;k++)s2.tube([C(0)[k],C(33)[k]],.12,5);const nl=9;for(let l=0;l<nl;l++){const y0=33*l/nl,y1=33*(l+1)/nl,A=C(y0),B=C(y1);for(let k=0;k<4;k++){const q=(k+1)%4;s2.tube([A[k],B[q]],.05,3);s2.tube([A[q],B[k]],.05,3);s2.tube([B[k],B[q]],.05,3)}}}
      const an=Math.atan2(-x,-z);s2.M=new THREE.Matrix4().compose(new THREE.Vector3(x,35.5,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(.42,an,0,'YXZ')),new THREE.Vector3(1,1,1));s2.m('metal','#2b3036',{gl:.4});s2.box(0,-2.3,-.1,7.6,4.6,.35,{b:far?0:.06});s2.m('uni','#fff6e2',{em:.95});if(far)s2.quad([-3.4,-1.9,.1],[3.4,-1.9,.1],[3.4,1.9,.1],[-3.4,1.9,.1],{});else for(let a=0;a<6;a++)for(let b=0;b<4;b++){const u=a*1.18-2.95,v=b*1.02-1.53;s2.quad([u-.44,v-.38,.09],[u+.44,v-.38,.09],[u+.44,v+.38,.09],[u-.44,v+.38,.09],{})}s2.M=null;if(!far)glows.push([x-sx*1.2,35.2,z-sz*.9,12])}
    const N=far?22:44;for(const q of [-1,1]){const A=(t,o,r)=>{const a=Math.PI*t,c=Math.cos(a),h=Math.sin(a)**.92,dx=90/110,dz=q*63/110,X=c*90,Z=c*63*q,Y=h*66-1.5;/* section triangulaire */const nx=c,ny=h;return [X+dx*nx*r-dz*o*0+(-dz)*o,Y+ny*r,Z+dz*nx*r*1+dx*o]};
      if(far){s2.m('metal','#eef0f2',{gl:.5,mt:.15});s2.tube(Array.from({length:N+1},(_,k)=>A(k/N,0,0)),.95,5)}else{s2.m('metal','#f1f3f5',{gl:.6,mt:.12});for(const [o,r,w] of [[-1.1,.8,.26],[1.1,.8,.26],[0,-.9,.30]])s2.tube(Array.from({length:N+1},(_,k)=>A(k/N,o,r)),w,7);s2.m('metal','#c3c9cf',{gl:.5,mt:.3});for(let k=0;k<N;k++){const a=A(k/N,-1.1,.8),b=A(k/N,1.1,.8),c=A((k+.5)/N,0,-.9),d=A((k+1)/N,-1.1,.8),e=A((k+1)/N,1.1,.8);for(const [m,n] of [[a,c],[b,c],[c,d],[c,e],[a,e]])s2.tube([m,n],.09,3)}}}};
  masts(sb,false);
  /* cube d'écrans */
  sb.m('metal','#23282e',{gl:.5,mt:.4});sb.box(0,47.0,0,18.8,.9,18.8,{b:.12});sb.box(0,56.4,0,18.8,1.0,18.8,{b:.12});for(const a of [-1,1])for(const b of [-1,1])sb.box(a*9.1,47.8,b*9.1,.7,8.7,.7,{b:.06,f:'xXzZ'});sb.m('uni','#7fdcff',{em:.35});sb.box(0,46.86,0,17,.14,17,{f:'y'});for(const y of [47.86,56.3])sb.box(0,y,0,18.95,.10,18.95,{f:'xXzZ'});sb.m('metal','#50575f',{gl:.5,mt:.5});for(const a of [-1,1])for(const b of [-1,1])sb.tube([[a*8.6,57.3,b*8.6],[a*3.4,63.2,b*2.4]],.09,5);sb.cyl(0,57.4,0,2.6,1.4,5.6,10);

  /* ===== entrées, couloir, dallage ===== */
  for(const s of [-1,1]){const z=s*W;for(const e of [-1,1]){const x=e*GATE;sb.m('metal','#d9dde1',{gl:.55,mt:.2});sb.box(x,0,z,1.5,WALLH+.2,1.5,{b:.12});sb.m('uni','#46e0ff',{em:.42});sb.box(x-e*.77,.8,z,.05,WALLH-1.6,.34,{f:e>0?'x':'X'});sb.box(x,.8,z+s*.77,.34,WALLH-1.6,.04,{f:s>0?'Z':'z'})}
    sb.m('metal','#d9dde1',{gl:.55,mt:.2});sb.box(0,WALLH-.7,z,2*GATE+1.5,1.6,1.7,{b:.12});sb.m('uni','#46e0ff',{em:.42});sb.box(0,WALLH-.80,z,2*GATE-1.6,.09,.5,{f:'y'});sb.box(0,WALLH-.1,z+s*.87,2*GATE-2,.16,.03,{f:s>0?'Z':'z'})}
  /* socles des bornes de turbo, drapeaux : mâts */
  out.flagPos=[[-40,-66,0],[-40,66,0],[40,-66,1],[40,66,1],[-92,-20,0],[-92,20,0],[92,-20,1],[92,20,1]];for(const [x,z] of out.flagPos){sb.m('beton','#97948d');sb.cyl(x,-.2,z,.55,.42,.7,10,{ao0:.5});sb.m('metal','#dfe3e6',{gl:.7,mt:.5});sb.cyl(x,.5,z,.13,.08,15.8,8,{cap:false});sb.lathe(x,16.3,z,[[.01,-.02],[.2,.12],[.2,.22],[.01,.36]],8)}
  const near=addSB(sb,{scene:arena,cast:false});near.frustumCulled=true;
  /* dalle autour du stade */
  {const g2=new SB();for(const run of runs(perim(3),15.2,13.2)){const F=run.map(p=>fr(p));g2.m('beton','#7d7a74');g2.sweep([[-1,.02],[24.5,.02]],F,{flip:true})}g2.m('beton','#7d7a74');for(const s of [-1,1]){for(let k=0;k<4;k++)g2.quad([-16+k*8,.022,s>0?72:-47.5],[-8+k*8,.022,s>0?72:-47.5],[-8+k*8,.022,s>0?47.5:-72],[-16+k*8,.022,s>0?47.5:-72],{});for(let k=0;k<3;k++){const xa=s*84,xb=s*97,a=Math.min(xa,xb),b=Math.max(xa,xb);g2.quad([a,.022,-14+(k+1)*9.33],[b,.022,-14+(k+1)*9.33],[b,.022,-14+k*9.33],[a,.022,-14+k*9.33],{})}}
    const gm=structMat(SURF.U,{wlm:true,bake:false,key:'G'});gm.polygonOffset=true;gm.polygonOffsetFactor=-1;gm.polygonOffsetUnits=-2;const m=g2.mesh(gm,null,{cast:false});arena.add(m);out.apron=[g2.geometry(),gm]}

  /* ===== public ===== */
  const pal=['#c4161f','#1a55d8','#e8b514','#6a34d8','#12a58c','#e6e6e6','#e06a12','#84c21f','#e03f8c','#15181d'];
  for(const run of runs(perim(1.95),17,15)){const t=side(run);for(let i=0;i<run.length;i++){const p=run[i],a=Math.atan2(-p.nx,-p.nz);for(let r=3;r<R1;r++)if(hash(i*13+r,t+5)>.22)fans.push([p.x+p.nx*(d1(r)+1.02),h1(r)+.02,p.z+p.nz*(d1(r)+1.02),t,a,.50]);for(let r=0;r<UR;r++)if(hash(i*7+r,t+9)>.20)fans.push([p.x+p.nx*(U0+1.85+r*ud),UY+(r+1)*uh+.02,p.z+p.nz*(U0+1.85+r*ud),t,a,.95])}}
  const fM=structMat(SURF.U,{bake:false,key:'F',inst:true}),uJ={value:0};{const o=fM.onBeforeCompile;fM.onBeforeCompile=sh=>{o(sh);sh.uniforms.uJump=uJ;sh.vertexShader=sh.vertexShader.replace('attribute vec4 aC,aS;','attribute vec4 aC,aS;uniform float uJump,uTime;').replace('#include <project_vertex>','transformed.y+=max(0.,sin(uTime*14.+instanceMatrix[3][0]*3.7+instanceMatrix[3][2]*5.1))*.62*uJump;\n#include <project_vertex>')};fM.customProgramCacheKey=()=>'public'}
  out.jump=uJ;const g0=fanCar(0),g1=fanCar(1),mm=new THREE.Matrix4(),cc=new THREE.Color();out.fanSets=[];
  /* 8 secteurs, pour ne dessiner que le public visible */
  const sec=new Map();fans.forEach((f,i)=>{const k=(Math.floor((Math.atan2(f[2]*1.5,f[0])/6.28318+1)*8)%8)+(f[1]>10?8:0);if(!sec.has(k))sec.set(k,[]);sec.get(k).push([f,i])});
  for(const list of sec.values()){const mk=g=>{const q=new THREE.InstancedMesh(g,fM,list.length);let bb=new THREE.Box3();list.forEach(([f,i],k)=>{mm.makeRotationY(f[4]);mm.setPosition(f[0],f[1],f[2]);q.setMatrixAt(k,mm);const r=hash(i,3);cc.set(r<.45?TEAMC[f[3]]:pal[Math.floor(hash(i,9)*pal.length)]).multiplyScalar(f[5]);q.setColorAt(k,cc);bb.expandByPoint(new THREE.Vector3(f[0],f[1],f[2]))});q.frustumCulled=false;q.castShadow=false;arena.add(q);return [q,bb.getBoundingSphere(new THREE.Sphere())]};const [a,s]=mk(g0),[b]=mk(g1);b.visible=false;s.radius+=2;out.fanSets.push({a,b,s})}
  out.fans=fans.length;const fr3=new THREE.Frustum(),m4=new THREE.Matrix4(),s3=new THREE.Sphere();
  out.update=(cam,k)=>{m4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr3.setFromProjectionMatrix(m4);const dA=Math.hypot(cam.position.x-arena.position.x,cam.position.z-arena.position.z);for(const f of out.fanSets){s3.center.copy(f.s.center).add(arena.position);s3.radius=f.s.radius;const v=dA<230*k&&fr3.intersectsSphere(s3),n=v&&s3.center.distanceTo(cam.position)<f.s.radius+16*k;f.a.visible=v&&!n;f.b.visible=n}};
  /* halos des projecteurs : une seule passe */
  out.glow=quadGlow(glows,'#ffe9c4',arena);

  /* ===== version lointaine (les 9 autres stades) et ombres ===== */
  const fb=new SB();stand(fb,true);roof(fb,true);masts(fb,true);{/* public suggéré par des touches de couleur */for(const run of runs(perim(3.2),16,14)){const t=side(run);for(let i=0;i<run.length-1;i++){const a=run[i],b=run[i+1],at=(p,d,y)=>[p.x+p.nx*d,y,p.z+p.nz*d];for(let r=0;r<UR;r++){if(hash(i*7+r,t)<.15)continue;fb.m('uni',hash(i*3+r,2)<.45?TEAMC[t]:pal[(i*3+r*5)%pal.length]);const d=U0+1.2+r*ud,y=UY+(r+1)*uh;fb.quad(at(a,d,y+.05),at(b,d,y+.05),at(b,d+.5,y+.75),at(a,d+.5,y+.75),{})}}}
    for(const t of [0,1]){const s=t?1:-1;fb.m('metal','#dfe3e7',{gl:.5});fb.tube(Array.from({length:15},(_,k)=>[s*(L+1.5),-1+Math.sin(Math.PI*k/14)*15,Math.cos(Math.PI*k/14)*15]),.7,5);fb.m('uni',tc[t],{em:.4});fb.tube([[s*L,0,-GW],[s*L,GH,-GW],[s*L,GH,GW],[s*L,0,GW]],.4,4)}
    for(const run of runs(perim(4.5),GATE,GW)){const t=side(run),F=run.map(p=>fr(p));fb.m('metal','#2c323a',{gl:.6});fb.sweep([[-RF,.02],[-RF*.35,.7],[-.6,2.6],[0,RF]],F,{flip:true});fb.m('uni',tc[t],{em:.4});fb.sweep([[0,WALLH-.1],[0,WALLH+.3]],F,{flip:true});fb.sweep([[0,WALLH-.1],[0,WALLH+.3]],F,{flip:false})}
    fb.m('metal','#23282e',{gl:.5,mt:.4});fb.box(0,47,0,18.8,10.4,18.8,{f:'xXYyzZ'});
    /* écrans du cube central, allumés aux couleurs des deux équipes */
    for(let k=0;k<4;k++){const c=[1,0,-1,0][k],s=[0,1,0,-1][k],q=(a,y,d=9.46)=>[c*d-s*a,y,s*d+c*a];const R=(col,em,a0,y0,a1,y1,d)=>{fb.m('uni',col,{em});fb.quad(q(a1,y0,d),q(a0,y0,d),q(a0,y1,d),q(a1,y1,d),{})};R(TEAMC[0],.30,-8.6,48.2,-.12,55.9);R(TEAMC[1],.30,.12,48.2,8.6,55.9);for(const x of [-4.4,4.4]){R('#ffffff',.75,x-1.5,49.8,x-.8,54.3,9.5);R('#ffffff',.75,x+.8,49.8,x+1.5,54.3,9.5);R('#ffffff',.75,x-.8,49.8,x+.8,50.5,9.5);R('#ffffff',.75,x-.8,53.6,x+.8,54.3,9.5)}}}
  const fg=fb.geometry(),cg=new SB();{for(const run of runs(perim(5),16,14)){const F=run.map(p=>fr(p));cg.sweep([[1.5,1.3],[15.5,9.1],[16.5,0]],F,{});cg.sweep([[U0,UY-1.9],[U0,UY+1],[17.2,UY+UR*uh+1.5],[17.4,8.5]],F,{});}for(const run of runs(perim(2.2),16,14)){const F=run.map(p=>fr(p));cg.sweep([[1.0,24.8],[1.9,25.4]],F,{});for(let i=0;i<run.length;i+=3){const p=run[i],at=(d,y)=>[p.x+p.nx*d,y,p.z+p.nz*d];cg.tube([at(19.6,0),at(20.6,12),at(19.4,23),at(14.5,29),at(8,28.6),at(1.6,25.6)],.42,4)}}
    for(const q of [-1,1])cg.tube(Array.from({length:19},(_,k)=>{const a=Math.PI*k/18;return [Math.cos(a)*90,Math.sin(a)**.92*66-1.5,Math.cos(a)*63*q]}),1.1,4);cg.box(0,47,0,18.8,10.4,18.8,{f:'xXYyzZ'});for(const t of [-1,1])cg.tube(Array.from({length:13},(_,k)=>[t*(L+1.5),-1+Math.sin(Math.PI*k/12)*15,Math.cos(Math.PI*k/12)*15]),.7,4);for(const run of runs(perim(6),GATE,GW)){const F=run.map(p=>fr(p));cg.sweep([[-RF*.3,.9],[0,RF]],F,{})}}
  const castG=cg.geometry();out.proxies=STADIUMS.map((t,i)=>{const g=new THREE.Group();g.position.set(t.x,t.y0,t.z);const m=new THREE.Mesh(fg,stM);m.receiveShadow=true;m.castShadow=false;const pm=new THREE.Mesh(pitchG,pitchM);pm.position.y=.06;const ap=new THREE.Mesh(out.apron[0],out.apron[1]);g.add(m,pm,ap);scene.add(g);g.ring={visible:true};const c=shadowOnly(castG,scene);c.position.set(t.x,t.y0,t.z);c.updateMatrix();c.updateMatrixWorld(true);if(!i)out.farMesh=m;return g});
  return out}

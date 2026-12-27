/* ==========================================================================
   ROUTES — goudron photo-réaliste, marquage usé, traces de pneus, accotements
   irréguliers qui se fondent dans l'herbe, pistes de terre avec ornières,
   ronds-points. Les tracés sont exactement ceux du jeu.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_BUMP,GLSL_SKY,CARTE} from './core.js';
/* désert et neige de la carte des îles : à des endroits précis ; rien sur les autres cartes */
const DZ=CARTE?'0.':'smoothstep(1000.,1160.,vWPos.x)',NZ=CARTE?'0.':'smoothstep(420.,640.,-vWPos.z)';
import {SF} from './surfdata.js';

/* aR = (écart au centre en m, distance le long de la route en m, demi-largeur en m, genre)
   genre : 0 route, 1 piste de terre, 2 anneau de rond-point, 3 dalle de carrefour en ville, 4 looping/pont (métal) */
export function roadMat(SU,TU,{wlm=true,vb=false}={}){
  const m=new THREE.MeshLambertMaterial({transparent:true,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-16});m.defines=wlm?{WLM:1}:vb?{VBAKE:1}:{};
  return hook(m,'route'+(wlm?'W':vb?'V':'')+CARTE,sh=>{Object.assign(sh.uniforms,SU,{uTA:TU.uTA,uTN:TU.uTN});
    sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nattribute vec4 aR;attribute float aT;varying vec4 vR;varying float vTw;\n#ifdef VBAKE\nattribute vec4 bake;varying vec2 vBake;\n#endif');
    sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvR=aR;vTw=aT;\n#ifdef VBAKE\nvBake=bake.xy;\n#endif');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`precision highp sampler2DArray;float sq2(float x){return x*x;}uniform sampler2DArray uSA,uTA;uniform sampler2D uTN,uGr;varying vec4 vR;varying float vTw;float stH;float rGl;
${GLSL_BUMP}${GLSL_SKY}
float hash21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bnd(float x,float c,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x-c));}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{float u=vR.x,v=vR.y,hw=vR.z,k=floor(vR.w+.5),au=abs(u);float dist=distance(uCam,vWPos),aw=fwidth(u)*.75+.004,al=fwidth(v)*.75+.01;vec2 w=vWPos.xz;
 float mac=texture2D(uTN,w*.0123).a;vec4 g=texture2D(uGr,w*.061);vec4 g2=texture2D(uGr,vec2(u,v)*vec2(.09,.021));float far=smoothstep(18.,75.,dist);vec3 c;float a=1.;stH=1.;rGl=0.;
 if(k==1.){ /* piste de terre */
  ${CARTE===1?'float TY=w.x<0.?(w.y<0.?0.:4.):(w.y<0.?2.:6.);':''}vec3 t0=texture(uTA,vec3(w*.21,${CARTE===1?'TY':'3.'})).rgb${CARTE===1?'*.62':''},t1=texture(uTA,vec3(w*.041+.3,${CARTE===1?'TY':'3.'})).rgb${CARTE===1?'*.62':''},gv=texture(uSA,vec3(w*.33,3.)).rgb;stH=dot(t0,vec3(2.2));
  float rut=exp(-sq2((au-1.55-(g2.r-.5)*.7)/.52));float mid=exp(-sq2(u/(.62+g.r*.35)));c=mix(t0,t1,.25+.45*far)*1.12;c=mix(c,${CARTE===1?'gv*vec3(.62,.66,.76)':'gv*vec3(.92,.80,.66)'},clamp(.18+.5*smoothstep(.45,.8,g.a),0.,1.)*(1.-rut*.7));c*=1.-.34*rut;
  vec3 gr=texture(uTA,vec3(w*.17,${CARTE===1?'TY':'0.'})).rgb*${CARTE===1?'1.':'vec3(.80,.88,.70)'};float dsz=${DZ};c=mix(c,gr,mid*smoothstep(.42,.72,g.a+.18*mac)*.85*(1.-dsz));
  float e=hw-au+(g.a-.5)*2.3+(g2.a-.5)*1.4;a=smoothstep(-.15,.75,e);
  float sn=${NZ}*smoothstep(.42,.70,g.a*.6+mac*.5+mid*.25-rut*.35);c=mix(c,vec3(.62,.66,.72),sn*.85);
 }else if(${CARTE===1}&&k>5.5){ /* route de l'espace : plaques de métal sombre, lisérés lumineux aux couleurs du monde */
  vec3 nc=w.x<0.?(w.y<0.?vec3(.30,.80,1.):vec3(.08,.36,1.)):(w.y<0.?vec3(1.,.30,.04):vec3(.78,.14,1.));if(max(abs(w.x),abs(w.y))<220.)nc=vec3(.30,.80,1.);
  vec3 mt=texture(uSA,vec3(vec2(u,v)*.21,4.)).rgb;float fv=fract(v/6.),jt=max(1.-smoothstep(.012,.012+al/6.,min(fv,1.-fv)),max(bnd(au,hw*.5,.03,aw),0.));c=vec3(.074,.080,.100)*(.70+.6*g.r)*mt*(.85+.3*hash21(floor(vec2(v/6.,u/hw*2.))));c*=1.-.55*jt*(1.-far*.7);
  c*=1.-.22*exp(-sq2((abs(au-2.15)-.80)/.34));stH=mt.g*.6+.4*(1.-jt);rGl=.95;
  float ed=bnd(au,hw-.40,.11,aw),gl=exp(-abs(au-hw+.40)*2.4);float ce=bnd(u,0.,.075,aw)*smoothstep(-al,al,fract(v/12.)*12.)*(1.-smoothstep(5.-al,5.+al,fract(v/12.)*12.));
  if(k>6.5){ed=0.;gl=0.;ce=0.;}
  float ch=k>6.5?0.:smoothstep(.0,.06,fract((v-au*.9)/24.-uTime*.35))*(1.-smoothstep(.10,.14,fract((v-au*.9)/24.-uTime*.35)))*step(au,hw-1.);
  totalEmissiveRadiance+=nc*(ed*2.1+gl*.10+ch*.055)+vec3(.55,.70,.85)*ce*.75;
  if(au>hw&&k<6.5){float q=au-hw;vec3 kb=vec3(.16,.17,.20)*mt*(q<.55?1.:.45);c=mix(kb,texture(uTA,vec3(w*.06,w.x<0.?(w.y<0.?0.:4.):(w.y<0.?2.:6.))).rgb*.8,smoothstep(.55,.95,q));a=1.-smoothstep(.75,1.65,q+(g.a-.5)*1.1);rGl=0.;stH=.5;}
 }else{ /* goudron */
  vec3 t0=texture(uSA,vec3(w*.42,0.)).rgb,t1=texture(uSA,vec3(w*.071+.4,0.)).rgb;c=mix(t0,mix(t0,t1,.5),.35+.4*far);stH=dot(t0,vec3(4.7));c*=(.86+.42*mac)*(.88+.26*g.r);rGl=.5;
  /* rustines et raccords plus sombres */
  float pt=smoothstep(.70,.73,texture2D(uGr,vec2(floor(v*.09)*.37+floor(u*.33)*.11,.5)).r)*step(.4,fract(v*.09));c*=1.-.16*pt;
  float lane=k==2.?0.:k==5.?hw*.25:2.15,av=k==5.?abs(au-hw*.5):au;if(k!=3.&&k!=6.){float tr=exp(-sq2((abs(av-lane)-.80)/.30));c*=1.-.20*tr*(.6+.5*g2.a);float oil=exp(-sq2((av-lane)/.34));c*=1.-.13*oil*g2.r;}
  float wear=smoothstep(.16,.40,g.a+.16*g2.a-.25*exp(-sq2((abs(av-lane)-.80)/.35)));float ln=0.;vec3 lc=vec3(.66,.65,.61);
  if(k==0.||k==4.){ln=bnd(au,hw-.42,.075,aw);float ce=bnd(u,0.,.085,aw)*smoothstep(-al,al,fract(v/10.)*10.-0.)*(1.-smoothstep(4.-al,4.+al,fract(v/10.)*10.));lc=mix(lc,vec3(.80,.50,.045),ce);ln=max(ln,ce);}
  else if(k==5.){ln=bnd(au,hw-.32,.075,aw);float ds=smoothstep(-al,al,fract(v/9.)*9.)*(1.-smoothstep(3.2-al,3.2+al,fract(v/9.)*9.));ln=max(ln,bnd(au,hw*.5,.07,aw)*ds);float ce=bnd(au,.17,.065,aw);lc=mix(lc,vec3(.80,.50,.045),ce);ln=max(ln,ce);}
  else if(k==2.){float o=hw-u,i=hw+u;ln=bnd(o,.55,.16,aw)*(1.-smoothstep(.55,.60,fract(v/1.1)));ln=max(ln,bnd(i,.50,.075,aw));ln=max(ln,bnd(u,0.,.07,aw)*(1.-smoothstep(.40,.44,fract(v/4.))));}
  else if(k==6.){float q=fract(u/1.12);ln=smoothstep(.0,.02+aw,q)*(1.-smoothstep(.50,.52+aw,q))*step(au,hw-.35)*step(0.,v)*step(v,3.2);ln=max(ln,step(au,hw-.2)*bnd(v,4.6,.17,al));ln*=1.-.35*smoothstep(80.,260.,dist);}
  ln*=mix(1.,.72,smoothstep(120.,400.,dist));c=mix(c,lc*(.80+.3*g.b),ln*wear*.94);
  /* bord : gravier, terre, herbe qui déborde ; en ville : caniveau et bordure en béton */
  if(k==0.||k==2.||k==5.){float o=k==2.?hw-u:hw-au;float e=o+(g.a-.5)*.42+(g2.a-.5)*.22;
   vec3 gv=texture(uSA,vec3(w*.38,3.)).rgb*vec3(.86,.80,.72),dt=texture(uTA,vec3(w*.21,3.)).rgb;float dz=${DZ}*(1.-smoothstep(700.,860.,vWPos.z));vec3 sh=mix(mix(gv,dt,smoothstep(.35,.75,g.r)),vec3(.36,.215,.12)*(.75+.5*g.b),dz*.75);
   float ss=smoothstep(.03,-.07,e);if(vTw>.5){float q=-o;vec3 cb=texture(uSA,vec3(w*.33,1.)).rgb;float jt=1.-.55*bnd(fract(v*1.),.5,.012,al);vec3 kb=cb*(q>.30&&q<.52?1.18:(q>.52?1.:.78))*jt;sh=q>.62?texture(uSA,vec3(w*.25,2.)).rgb:kb;sh*=1.-.45*bnd(q,.30,.03,aw)-.35*bnd(q,.62,.02,aw);ss=smoothstep(-aw,aw,q);a=1.;rGl*=1.-ss;}
   else{float q=-e;a=1.-smoothstep(.55,1.65,q+(g.a-.5)*1.5+(g2.r-.5)*.5);c*=1.-.35*smoothstep(.45,.0,e)*(1.-ss);rGl*=1.-ss;}
   c=mix(c,sh,ss);
   float sn=${NZ};if(sn>.01){float q=smoothstep(.46,.74,g.a*.5+mac*.45+.30*smoothstep(hw*.55,hw,au));c=mix(c,vec3(.60,.64,.70),q*sn*.85);}}
 }
 diffuseColor.rgb=c;diffuseColor.a=a;if(a<.01)discard;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,stH,.0055);');
    sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>',`{vec3 V=normalize(uCam-vWPos);float cs=max(V.y,0.);if(rGl>0.){vec3 R=reflect(-V,vec3(0.,1.,0.));float F=pow(max(1.-cs,0.),5.);reflectedLight.directDiffuse+=skyAt(R,5.)*F*.16*rGl*gAO+vec3(3.2,2.7,2.1)*pow(max(dot(R,uSunD),0.),22.)*.085*rGl*gSunV;}}`)})}

/* rassemble des bandes de route par cases de terrain */
export class RoadSet{
  constructor(cell=220){this.c=cell;this.m=new Map()}
  at(x,z){const k=Math.floor(x/this.c)+','+Math.floor(z/this.c);let b=this.m.get(k);if(!b)this.m.set(k,b={P:[],R:[],T:[],I:[]});return b}
  /* pts : [{x,z,cut}], H(x,z) hauteur du sol, town(x,z) 0/1 */
  ribbon(pts,kind,H,town,v0=0,hw=4.5){const ext=kind===1?1.5:1.75,U=kind===1?[-hw-ext,-hw+.4,-2.2,0,2.2,hw-.4,hw+ext]:[-hw-ext,-hw,-2.15,0,2.15,hw,hw+ext],C=U.length;let len=v0,prev=null;
    pts.forEach((q,i)=>{const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,pts.length-1)],tx=b.x-a.x,tz=b.z-a.z,tl=Math.hypot(tx,tz)||1,nx=-tz/tl,nz=tx/tl;if(i)len+=Math.hypot(q.x-pts[i-1].x,q.z-pts[i-1].z);if(q.cut){prev=null;return}
      const row=U.map((u,c)=>{const x=q.x+nx*u,z=q.z+nz*u;return [x,H(x,z)+(c===0||c===C-1?.012:.05),z,u,len,hw,kind,town(q.x,q.z)?1:0]});
      if(prev){const s=this.at((q.x+pts[i-1].x)/2,(q.z+pts[i-1].z)/2),o=s.P.length/3;for(const r of [prev,row])for(const p of r){s.P.push(p[0],p[1],p[2]);s.R.push(p[3],p[4],p[5],p[6]);s.T.push(p[7])}
        for(let c=0;c<C-1;c++){const k=o+c;s.I.push(k,k+1,k+C,k+1,k+C+1,k+C)}}
      prev=row})}
  ring(x0,z0,Ri,Ro,H,seg=64,kd=2){const s=this.at(x0,z0),hw=(Ro-Ri)/2,Rm=(Ro+Ri)/2,U=[-hw,-hw*.5,0,hw*.5,hw,hw+1.7],C=U.length,o=s.P.length/3;for(let k=0;k<=seg;k++){const a=k/seg*Math.PI*2,cs=Math.cos(a),sn=Math.sin(a);U.forEach((u,c)=>{const x=x0+cs*(Rm+u),z=z0+sn*(Rm+u);s.P.push(x,H(x,z)+(c===C-1?.012:.055),z);s.R.push(u,a*Rm,hw,kd);s.T.push(0)})}
    for(let k=0;k<seg;k++)for(let c=0;c<C-1;c++){const p=o+k*C+c;s.I.push(p,p+C,p+1,p+1,p+C,p+C+1)}}
  slab(x0,z0,h,H,kd=3){const s=this.at(x0,z0),n=4,o=s.P.length/3;for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=x0-h+2*h*i/n,z=z0-h+2*h*j/n;s.P.push(x,H(x,z)+.06,z);s.R.push(x-x0,z-z0,h,kd);s.T.push(0)}for(let j=0;j<n;j++)for(let i=0;i<n;i++){const p=o+j*(n+1)+i;s.I.push(p,p+n+1,p+1,p+1,p+n+1,p+n+2)}}
  disk(x0,z0,R,H){const s=this.at(x0,z0),seg=28,o=s.P.length/3;s.P.push(x0,H(x0,z0)+.05,z0);s.R.push(0,0,R*.86,1);s.T.push(0);for(const r of [.5,1])for(let k=0;k<seg;k++){const a=k/seg*6.28318,x=x0+Math.cos(a)*R*r,z=z0+Math.sin(a)*R*r;s.P.push(x,H(x,z)+(r<1?.05:.012),z);s.R.push(R*r,a*R*.5,R*.86,1);s.T.push(0)}
    for(let k=0;k<seg;k++){const a=o+1+k,b=o+1+(k+1)%seg;s.I.push(o,b,a,a,b,b+seg,a,b+seg,a+seg)}}
  /* route sur un ouvrage (pont, viaduc, tunnel) : hauteurs données par le ruban r, entre les distances a et b */
  ouvrage(r,hw,kind,a=0,b=1e9){const U=[-hw,-hw*.5,0,hw*.5,hw],C=5;for(let i=1;i<r.P.length;i++){if(r.S[i-1]<a-.01||r.S[i]>b+.01)continue;const s=this.at((r.P[i-1][0]+r.P[i][0])/2,(r.P[i-1][2]+r.P[i][2])/2),o=s.P.length/3;for(const k of [i-1,i]){const p=r.P[k],n=r.N[k];for(const u of U){s.P.push(p[0]+n[0]*u,p[1]+.03,p[2]+n[1]*u);s.R.push(u,r.S[k],hw,kind);s.T.push(0)}}for(let c=0;c<C-1;c++){const k=o+c;s.I.push(k,k+1,k+C,k+1,k+C+1,k+C)}}}
  build(mat,scene,{vb=false}={}){const out=[];for(const s of this.m.values()){if(!s.I.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(s.P,3));g.setAttribute('aR',new THREE.Float32BufferAttribute(s.R,4));g.setAttribute('aT',new THREE.Float32BufferAttribute(s.T,1));g.setIndex(s.I);
      g.computeVertexNormals();{/* toutes les faces regardent vers le haut */const N=g.attributes.normal;for(let i=0;i<N.count;i++)if(N.getY(i)<0)N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i));const I=g.index.array,P=s.P;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,cy=(P[b+2]-P[a+2])*(P[c]-P[a])-(P[b]-P[a])*(P[c+2]-P[a+2]);if(cy<0){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t}}}
      if(vb)g.setAttribute('bake',new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count*4).fill(255),4,true));const m=new THREE.Mesh(g,mat);m.matrixAutoUpdate=false;m.receiveShadow=true;m.renderOrder=1;scene.add(m);out.push(m)}return out}}

/* plaques d'accélération : métal sombre et chevrons lumineux animés */
export function padMat(){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-40,uniforms:{...GU,uCol:{value:new THREE.Color(.10,.62,1)}},
  vertexShader:`varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 w=vec4(position,1.);
#ifdef USE_INSTANCING
w=instanceMatrix*w;
#endif
w=modelMatrix*w;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`precision highp float;uniform float uTime;uniform vec3 uCol,uCam;varying vec2 vUv;varying vec3 vP;
void main(){vec2 p=vec2((vUv.x-.5)*7.4,(vUv.y-.5)*10.);vec2 q=abs(p)-vec2(3.05,4.35);float d=length(max(q,0.))+min(max(q.x,q.y),0.)-.5;float aa=fwidth(d)+.001;float a=1.-smoothstep(-aa,aa,d);if(a<.01)discard;
 vec3 c=vec3(.030,.034,.042);float rim=(1.-smoothstep(.05,.05+aa,abs(d+.22)));float bolt=1.-smoothstep(.10,.10+aa,length(abs(p)-vec2(3.0,4.3)));
 float y=p.y-abs(p.x)*.62*-1.;float f=fract((p.y+abs(p.x)*-.62)*.34-uTime*1.5);float ch=smoothstep(.0,.05,f)*(1.-smoothstep(.42,.47,f))*step(abs(p.x),2.3);float gl=exp(-abs(d+.22)*3.);
 c+=uCol*(rim*2.6+ch*(1.4+1.2*f)+gl*.22)+vec3(.12)*bolt;gl_FragColor=vec4(c,a*.97);
#include <tonemapping_fragment>
#include <encodings_fragment>
}`})}

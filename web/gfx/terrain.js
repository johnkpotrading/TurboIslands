/* ==========================================================================
   TERRAIN — découpé en 100 morceaux avec 3 niveaux de détail, textures photo,
   relief fin (érosion, strates) calculé une seule fois au chargement.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,WORLD,CARTE} from './core.js';

/* tableau de textures : 8 matières dans une seule texture (une seule liaison GPU) */
export function texArray(renderer,urls,size,srgb,onDone){
  const n=urls.length,t=new THREE.DataArrayTexture(null,size,size,n);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;
  t.encoding=srgb?THREE.sRGBEncoding:THREE.LinearEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  t.image={data:new Uint8Array(size*size*4*n).fill(srgb?90:128),width:size,height:size,depth:n};t.needsUpdate=true;
  const P=Promise.all(urls.map(async(u,i)=>{const r=await fetch(u);if(!r.ok)throw new Error(u);const b=await createImageBitmap(await r.blob(),{resizeWidth:size,resizeHeight:size,resizeQuality:'high',premultiplyAlpha:'none',colorSpaceConversion:'none'});return b})).then(bm=>{
    renderer.initTexture(t);const gl=renderer.getContext(),h=renderer.properties.get(t).__webglTexture;renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,h);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
    bm.forEach((b,i)=>{gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,size,size,1,gl.RGBA,gl.UNSIGNED_BYTE,b);b.close&&b.close()});gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    renderer.state.unbindTexture();t.image.data=null;onDone&&onDone();return t});
  t.userData={ready:P};return t}

const FS_NOISE=`
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int k=0;k<5;k++){s+=a*vn(p);a*=.5;p=mat2(1.6,1.2,-1.2,1.6)*p+17.3;}return s/.97;}
float ridg(vec2 p){float s=0.,a=.5;for(int k=0;k<4;k++){float n=1.-abs(vn(p)*2.-1.);s+=a*n*n;a*=.5;p=mat2(1.6,1.2,-1.2,1.6)*p+9.1;}return s/.94;}`;

/* tunnels : uTu contient des couples (début, demi-largeur) (fin, hauteur) */
const TUNNEL=`uniform vec4 uTu[16];
bool dansTunnel(vec3 P){bool o=false;for(int i=0;i<16;i+=2){vec4 a=uTu[i],b=uTu[i+1];if(a.y<-8e3)continue;vec2 d=b.xz-a.xz,q=P.xz-a.xz;float l2=dot(d,d),t=dot(q,d)/l2;if(t<0.||t>1.)continue;float lat=abs(q.x*d.y-q.y*d.x)/sqrt(l2),y=mix(a.y,b.y,t);if(lat<a.w&&P.y>y-1.5&&P.y<y+b.w)o=true;}return o;}`;
/* sols de la carte Espace : quatre mondes (Lune, Mars, glace, nébuleuse), un couple sol + falaise par monde ;
   carte de mélange : R Mars, V glace, B nébuleuse, A zone invisible (une construction la recouvre) */
const SOL_ESPACE=(N,n1)=>`
{vec3 P=vWPos;vec2 u0=P.xz*${(1/WORLD).toFixed(8)}+.5;vec4 tn=texture2D(uTN,u0);vec4 sp=texture2D(uSp,u0*${(N/n1).toFixed(6)}+${(.5/n1).toFixed(7)});vec4 lm=texture2D(uLM,u0);
wn.xz=tn.rg*2.-1.;wn.y=sqrt(max(1.-dot(wn.xz,wn.xz),.01));float dist=length(P-uCam),far=smoothstep(14.,130.,dist),cav=tn.b,mac=tn.a;
vec2 w=vec2(P.x,-P.z),wr=vec2(w.x*.81-w.y*.59,w.x*.59+w.y*.81);vec3 an=abs(wn);vec2 sd=an.x>an.z?vec2(P.z,P.y):vec2(P.x,P.y);float slope=wn.y;
float ty=sp.r>.5?2.:sp.g>.5?4.:sp.b>.5?6.:0.;
vec4 g0=texture(uTA,vec3(w*(ty==4.?.052:ty==0.?.060:.105),ty)),g1=texture(uTA,vec3(wr*(ty==0.?.0125:.0165),ty)),g=mix(g0,g1,.28+.42*far);
vec3 tc=ty==0.?mix(vec3(.80,.82,.90),vec3(1.16,1.13,1.08),smoothstep(.3,.7,mac)):ty==2.?mix(vec3(.80,.66,.70),vec3(1.12,1.04,.90),smoothstep(.3,.68,mac)):ty==4.?mix(vec3(.84,.92,1.),vec3(1.04,1.03,1.),smoothstep(.3,.66,mac)):mix(vec3(1.50,.74,1.18),vec3(.62,1.28,1.16),smoothstep(.36,.62,mac));
vec3 col=g.rgb*tc*(.74+.52*cav)*(.80+.55*smoothstep(.04,.30,lumi(g1.rgb))*step(ty,5.)+.35*step(5.,ty));float gl=(1.-g.a)*(1.-far*.35);
float rw=SS(.845,.735,slope+(cav-.5)*.10);
if(rw>.004){vec2 k=ty==2.?vec2(.052,.075):vec2(.070);vec4 r0=texture(uTA,vec3(sd*k,ty+1.)),r1=texture(uTA,vec3(sd*k*.21+.31,ty+1.));vec4 r=mix(r0,r1,.30+.45*far);r.rgb*=(.50+lumi(r1.rgb)*(ty==0.?3.2:ty==2.?2.6:ty==4.?1.05:4.2))*(.62+.76*cav);
 float hb=smoothstep(.30,.70,rw+(lumi(r0.rgb)-lumi(r1.rgb))*.9);col=mix(col,r.rgb,hb);gl=mix(gl,(1.-r.a)*.9,hb);}
/* reflet de la mer de nébuleuse au pied des falaises */
float bas=smoothstep(34.,-24.,P.y);col=mix(col,col*vec3(.70,.52,1.25),bas*.8);totalEmissiveRadiance+=vec3(.075,.030,.165)*bas*bas*(.7+.6*cav);
if(ty>3.5)totalEmissiveRadiance+=(ty>5.5?mix(vec3(.05,.62,.70),vec3(.42,.16,.85),smoothstep(.40,.60,mac)):vec3(.02,.13,.20))*gl*(ty>5.5?1.05:.55);
/* routes au loin (sous les rubans de route) : piste sombre et lisérés lumineux */
{float k=smoothstep(45.,130.,dist),r=smoothstep(.35,.65,lm.b);col=mix(col,vec3(.045,.050,.066),r*k);totalEmissiveRadiance+=vec3(.02,.16,.24)*r*k*(1.-r*.75)*2.;col=mix(col,col*.75,smoothstep(.35,.65,lm.a)*k*.9);}
diffuseColor.rgb=col;
#ifdef HQ
{float nk=1.-smoothstep(30.,95.,dist);if(nk>.01){vec3 a=texture(uNA,vec3(w*(ty==4.?.052:ty==0.?.060:.105),ty)).xyz*2.-1.;vec2 b=texture(uNA,vec3(sd*(ty==2.?vec2(.052,.075):vec2(.070)),ty+1.)).xy*2.-1.;
 vec3 dn=vec3(a.x,0.,-a.y)*(1.-rw)*.85;vec3 tx=an.x>an.z?vec3(0.,0.,1.):vec3(1.,0.,0.);dn+=(tx*b.x+vec3(0.,1.,0.)*b.y)*rw;wn=normalize(wn+dn*nk);}}
#endif
if(sp.a>.5||dansTunnel(P))discard;
}`;

export function buildTerrain({renderer,scene,hts,gmask,spl,N,texSize=1024,normalSize=2048}){
  const n1=N+1,CELL=WORLD/N,half=WORLD/2;
  /* grille : normale lissée + hauteur + masque d'herbe (sert aussi à l'herbe animée) */
  const gd=new Uint16Array(n1*n1*4),hf=THREE.DataUtils.toHalfFloat;
  for(let j=0;j<n1;j++)for(let i=0;i<n1;i++){const k=j*n1+i,l=hts[j*n1+Math.max(i-1,0)],r=hts[j*n1+Math.min(i+1,N)],u=hts[Math.max(j-1,0)*n1+i],d=hts[Math.min(j+1,N)*n1+i];
    let nx=(l-r)/(2*CELL),nz=(u-d)/(2*CELL);const q=1/Math.hypot(nx,1,nz);gd[k*4]=hf(nx*q);gd[k*4+1]=hf(nz*q);gd[k*4+2]=hf(hts[k]);gd[k*4+3]=hf(gmask[k])}
  const grid=new THREE.DataTexture(gd,n1,n1,THREE.RGBAFormat,THREE.HalfFloatType);grid.minFilter=grid.magFilter=THREE.LinearFilter;grid.needsUpdate=true;
  const splT=new THREE.DataTexture(spl,n1,n1,THREE.RGBAFormat,THREE.UnsignedByteType);splT.minFilter=THREE.LinearFilter;splT.magFilter=THREE.LinearFilter;splT.needsUpdate=true;
  /* carte des normales fines (érosion sur les pentes, strates dans le désert, ondulations dans les prés) */
  const rt=new THREE.WebGLRenderTarget(normalSize,normalSize,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});rt.texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const qm=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,fog:false,uniforms:{grid:{value:grid},spl:{value:splT}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;uniform sampler2D grid,spl;varying vec2 vUv;${FS_NOISE}
const float G=${n1.toFixed(1)};
vec4 gr(vec2 u){u=u*(G-1.)/G+.5/G;vec2 p=u*G-.5,f=fract(p);f=f*f*(3.-2.*f);u=(floor(p)+.5+f)/G;return texture2D(grid,u);}
float dh(vec2 w,vec2 dn,float sl,float h,vec4 s){
  vec2 t=vec2(-dn.y,dn.x);float al=dot(w,dn),ac=dot(w,t);float st=smoothstep(.06,.34,sl);
  float gully=ridg(vec2(ac*.055,al*.014)+3.*vn(w*.013))*2.6+ridg(vec2(ac*.17,al*.05)+7.)*.95;
  float rough=(fbm(w*.11)-.5)*2.1+(fbm(w*.31+5.)-.5)*.75;
  float soft=(fbm(w*.045)-.5)*1.15+(vn(w*.21)-.5)*.22;
  float strat=(sin(h*1.05+fbm(w*.03)*5.)*.5+sin(h*2.7+2.*vn(w*.05))*.22)*1.5;
  float rock=gully+rough;rock=mix(rock,strat+rough*.8+gully*.35,s.a);
  float snow=(fbm(vec2(w.x*.05+w.y*.02,w.y*.012))-.5)*1.7+(fbm(w*.16)-.5)*.35;
  float d=mix(soft,rock,st);d=mix(d,mix(snow,rock,st*.75),s.b);return d*(1.-smoothstep(.0,.55,s.r)*.92);}
void main(){vec2 w=(vUv-.5)*${WORLD.toFixed(1)};vec4 g=gr(vUv);vec3 n=vec3(g.x,0.,g.y);n.y=sqrt(max(1.-dot(n.xz,n.xz),.02));float sl=1.-n.y;
  vec2 dn=n.xz/max(length(n.xz),1e-3);vec4 s=texture2D(spl,vUv*(G-1.)/G+.5/G);${CARTE===1?'s=vec4(0.,0.,s.g,s.r);':''}const float e=1.2;
  float h0=dh(w,dn,sl,g.z,s),hx=dh(w+vec2(e,0.),dn,sl,g.z-n.x/n.y*e,s),hz=dh(w+vec2(0.,e),dn,sl,g.z-n.z/n.y*e,s);
  float av=dh(w+vec2(7.,3.),dn,sl,g.z,s)+dh(w-vec2(5.,7.),dn,sl,g.z,s);
  vec3 m=normalize(vec3(n.x/n.y-(hx-h0)/e*.62,1.,n.z/n.y-(hz-h0)/e*.62));
  gl_FragColor=vec4(m.xz*.5+.5,clamp(.5+(h0-av*.5)*.28,0.,1.),fbm(w*.0062)*.62+fbm(w*.034)*.38);}`});
  {const sc=new THREE.Scene(),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),qm);q.frustumCulled=false;sc.add(q);renderer.setRenderTarget(rt);renderer.render(sc,new THREE.OrthographicCamera(-1,1,1,-1,0,1));renderer.setRenderTarget(null);qm.dispose()}

  const D='assets/gfx/',names=CARTE===1?[0,1,2,3,4,5,6,7].map(i=>'e'+i):['t0_herbe','t1_foret','t2_roche','t3_terre','t4_sable','t5_neige','t6_desert','t7_canyon'];
  const tA=texArray(renderer,names.map(n=>D+n+'.webp'),texSize,true);
  const U={uTA:{value:tA},uNA:{value:null},uTN:{value:rt.texture},uSp:{value:splT},uTu:{value:Array.from({length:16},()=>new THREE.Vector4(0,-9e3,0,0))}};
  const mat=new THREE.MeshLambertMaterial({});mat.defines={WLM:1};
  hook(mat,'terrain10'+CARTE,sh=>{Object.assign(sh.uniforms,U);
    sh.vertexShader=rep(sh.vertexShader,'#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`
precision highp sampler2DArray;uniform sampler2DArray uTA;uniform sampler2D uTN,uSp;
#ifdef HQ
uniform sampler2DArray uNA;
#endif
${CARTE?TUNNEL:''}
vec3 T(vec2 u,float l){return texture(uTA,vec3(u,l)).rgb;}
float SS(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float lumi(vec3 c){return dot(c,vec3(.3,.59,.11));}
vec3 wn;
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',CARTE===1?SOL_ESPACE(N,n1):`
{vec3 P=vWPos;vec2 u0=P.xz*${(1/WORLD).toFixed(8)}+.5;vec4 tn=texture2D(uTN,u0);vec4 sp=texture2D(uSp,u0*${(N/n1).toFixed(6)}+${(.5/n1).toFixed(7)});vec4 lm=texture2D(uLM,u0);
${CARTE===2?'if(sp.a>.5||dansTunnel(P))discard;sp.a=0.;':''}
wn.xz=tn.rg*2.-1.;wn.y=sqrt(max(1.-dot(wn.xz,wn.xz),.01));
float dist=length(P-uCam),far=smoothstep(14.,130.,dist),cav=tn.b,mac=tn.a;
vec2 w=vec2(P.x,-P.z),wr=vec2(w.x*.81-w.y*.59,w.x*.59+w.y*.81);
/* roche : projection par le côté dominant */
vec3 an=abs(wn);vec2 sd=an.x>an.z?vec2(P.z,P.y):vec2(P.x,P.y);
float slope=wn.y;
/* prairie */
vec3 g=T(wr*.0215,0.);float nr=step(far,.985);if(nr>.5){vec3 g0=T(w*.17,0.);g=mix(g0,g0*.30+g*.70,far);}else g=g*.70+vec3(.1039,.1498,.0406)*.30;
g*=mix(vec3(.60,.76,.66),vec3(1.00,.95,.62),smoothstep(.30,.68,mac));g*=.80+.42*cav;
/* sous-bois et éboulis */
float fw=clamp(SS(.93,.84,slope+(cav-.5)*.12)*.85+SS(.60,.28,lm.g)*.75+smoothstep(.63,.70,mac)*.35,0.,1.);
if(fw>.02){vec3 fl=T(wr*.0275,1.);if(nr>.5)fl=mix(T(w*.145,1.),fl,far*.65);fw=smoothstep(.35,.65,fw+(lumi(fl)-.11)*1.7);g=mix(g,fl*vec3(.892,.97,.85),fw);}
/* désert */
float dk=smoothstep(.38,.62,sp.a+(mac-.5)*.35+(cav-.5)*.25);
if(sp.a>.01){vec3 ds=mix(T(w*.115,6.),T(wr*.019,6.),far*.72);ds*=mix(vec3(.66,.66,.72),vec3(.90,.86,.84),smoothstep(.3,.7,mac))*(.78+.44*cav);g=mix(g,ds,dk);}
/* roche */
float rw=SS(.845,.735,slope+(cav-.5)*.10);
vec3 col=g;
if(rw>.004){vec3 r0=T(sd*.082,2.),r1=T(sd*.0145+.37,2.);vec3 r=mix(r0,r1,far*.62)*(.45+lumi(T(sd.yx*.0052+.2,2.))*2.7);r0=mix(r0,r1,far*.62);r*=mix(vec3(1.,.96,.90),vec3(1.06,1.08,1.10),mac);
  if(sp.a>.01){vec3 c0=T(vec2(sd.x*.052,sd.y*.075),7.),c1=T(vec2(sd.x*.012,sd.y*.026)+.2,7.);vec3 cn=mix(c0,c1,far*.45)*(.42+lumi(c1)*2.35);r=mix(r,cn,dk);}
  r*=.62+.76*cav;float hb=smoothstep(.30,.70,rw+(lumi(r0)-.20)*1.3);col=mix(col,r,hb);}
/* chemins, plages */
if(sp.r>.01){vec3 t=mix(T(w*.21,3.),T(wr*.045,3.),far*.5);float k=smoothstep(.32,.68,sp.r+(lumi(t)-.14)*1.1);col=mix(col,t*(.9+.3*mac),k);}
if(sp.g>.01){vec3 t=mix(T(w*.13,4.),T(wr*.031,4.),far*.6);float k=smoothstep(.30,.62,sp.g+(cav-.5)*.4);col=mix(col,t*(.88+.24*mac),k);}
/* neige : s'accroche sur le plat et dans les creux */
if(sp.b>.01){float k=smoothstep(.36,.60,sp.b*smoothstep(.50,.74,slope+(cav-.5)*-.22+.05*(mac-.5))+(.5-cav)*.22*sp.b);vec3 s=mix(T(w*.11,5.),T(wr*.017,5.),far*.8);col=mix(col,s*vec3(.74,.78,.83),k);wn=normalize(mix(wn,vec3(wn.x*.72,wn.y,wn.z*.72),k*.5));}
/* goudron et pistes au loin (sous les rubans de route) */
{float k=smoothstep(45.,120.,dist);col=mix(col,vec3(.105,.106,.112),smoothstep(.35,.65,lm.b)*k);col=mix(col,vec3(.235,.18,.115),smoothstep(.35,.65,lm.a)*k*.9);}
/* bord de l'eau : sable mouillé */
float wl=uFogA.z;col*=mix(.55,1.,smoothstep(wl+.2,wl+2.1,P.y+cav*.8));
diffuseColor.rgb=col;
#ifdef HQ
{float nk=1.-smoothstep(30.,95.,dist);if(nk>.01){float gl=dk>.5?6.:(sp.b>.5?5.:(sp.r>.5?3.:(sp.g>.5?4.:(fw>.5?1.:0.))));float gs=dk>.5?.115:(sp.b>.5?.11:(sp.r>.5?.21:(sp.g>.5?.13:(fw>.5?.145:.17))));
  vec3 a=texture(uNA,vec3(w*gs,gl)).xyz*2.-1.;vec2 b=texture(uNA,vec3(dk>.5?vec2(sd.x*.052,sd.y*.075):sd*.082,dk>.5?7.:2.)).xy*2.-1.;
  vec3 dn=vec3(a.x,0.,-a.y)*(1.-rw)*.85;vec3 tx=an.x>an.z?vec3(0.,0.,1.):vec3(1.,0.,0.);dn+=(tx*b.x+vec3(0.,1.,0.)*b.y)*rw*1.05;wn=normalize(wn+dn*nk);}}
#endif
}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(wn,0.)).xyz);')});

  /* morceaux */
  const Q=50,NC=N/Q,q1=Q+1,LV=[1,2,5],idx=LV.map(st=>{const I=[];const id=(i,j)=>j*q1+i;for(let j=0;j<Q;j+=st)for(let i=0;i<Q;i+=st){const a=id(i,j),b=id(i,j+st),c=id(i+st,j+st),d=id(i+st,j);I.push(a,b,d,b,c,d)}
    /* jupes : cachent les fentes entre deux niveaux de détail */
    const sk=q1*q1,edge=[k=>[id(k,0),sk+k],k=>[id(Q,k),sk+q1+k],k=>[id(Q-k,Q),sk+2*q1+Q-k],k=>[id(0,Q-k),sk+3*q1+Q-k]];
    for(const f of edge)for(let k=0;k<Q;k+=st){const [a,as]=f(k),[b,bs]=f(k+st);I.push(a,b,as,b,bs,as)}
    return new THREE.BufferAttribute(new Uint16Array(I),1)});
  const group=new THREE.Group(),chunks=[];group.matrixAutoUpdate=false;scene.add(group);
  for(let cj=0;cj<NC;cj++)for(let ci=0;ci<NC;ci++){const P=new Float32Array((q1*q1+4*q1)*3);let mn=1e9,mx=-1e9,o=0;
    const pt=(i,j,dy)=>{const gi=ci*Q+i,gj=cj*Q+j,h=hts[gj*n1+gi];P[o++]=gi*CELL-half;P[o++]=h+dy;P[o++]=gj*CELL-half;if(h<mn)mn=h;if(h>mx)mx=h};
    for(let j=0;j<=Q;j++)for(let i=0;i<=Q;i++)pt(i,j,0);
    for(let k=0;k<=Q;k++)pt(k,0,-9);for(let k=0;k<=Q;k++)pt(Q,k,-9);for(let k=0;k<=Q;k++)pt(k,Q,-9);for(let k=0;k<=Q;k++)pt(0,k,-9);
    const pa=new THREE.BufferAttribute(P,3),cx=(ci+.5)*Q*CELL-half,cz=(cj+.5)*Q*CELL-half,rad=Math.hypot(Q*CELL*.7072,(mx-mn)/2+5);
    const geos=idx.map(ix=>{const g=new THREE.BufferGeometry();g.setAttribute('position',pa);g.setIndex(ix);g.boundingSphere=new THREE.Sphere(new THREE.Vector3(cx,(mn+mx)/2,cz),rad);return g});
    const m=new THREE.Mesh(geos[2],mat);m.matrixAutoUpdate=false;m.receiveShadow=true;m.castShadow=false;m.userData.terrain=true;m.renderOrder=6;group.add(m);chunks.push({m,geos,cx,cz,r:Q*CELL/2,lv:2})}
  const api={group,mat,U,grid,rt,chunks,splT,ready:tA.userData.ready,q:-1,
    update(cam){const near=api.q===0?95:api.q===1?150:230,mid=api.q===0?430:api.q===1?620:900;
      for(const c of chunks){const dx=Math.max(Math.abs(cam.x-c.cx)-c.r,0),dz=Math.max(Math.abs(cam.z-c.cz)-c.r,0),d=Math.hypot(dx,dz);const l=d<near?0:d<mid?1:2;if(l!==c.lv){c.lv=l;c.m.geometry=c.geos[l]}}},
    full(){for(const c of chunks){c.lv=0;c.m.geometry=c.geos[0]}},
    setQuality(q){api.q=q;const hq=q>0,an=Math.min(hq?4:2,renderer.capabilities.getMaxAnisotropy());if(tA.anisotropy!==an){tA.anisotropy=an;const gl=renderer.getContext(),h=renderer.properties.get(tA).__webglTexture,e=gl.getExtension('EXT_texture_filter_anisotropic');if(h&&e){renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY,h);gl.texParameterf(gl.TEXTURE_2D_ARRAY,e.TEXTURE_MAX_ANISOTROPY_EXT,an);renderer.state.unbindTexture()}}if(hq&&!U.uNA.value){U.uNA.value=texArray(renderer,[0,1,2,3,4,5,6,7].map(i=>D+(CARTE===1?'en':'n')+i+'.jpg'),512,false)}
      if(!!mat.defines.HQ!==hq){if(hq)mat.defines.HQ=1;else delete mat.defines.HQ;mat.needsUpdate=true}}};
  return api}

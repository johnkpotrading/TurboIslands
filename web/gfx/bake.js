/* ==========================================================================
   LUMIÈRE PRÉCALCULÉE — au chargement, on calcule UNE fois les ombres de tout le
   décor (arbres, immeubles, stades, montagnes) et l'occlusion du ciel, puis on les
   range dans une image. En jeu, une seule lecture suffit : de belles ombres
   douces partout, presque gratuites, même sur une tablette modeste.
   ========================================================================== */
import * as THREE from 'three';
import {GU,SUN,WORLD} from './core.js';

export function bakeLight({renderer,scene,terra,N,size=2048,tiles=4,shadowSize=2048,taps=24,roads=[],hideAO=[],rocks=[],verts=[]}){
  const t0=performance.now(),half=WORLD/2,cam=new THREE.PerspectiveCamera();
  const keep={en:renderer.shadowMap.enabled,ty:renderer.shadowMap.type,au:renderer.shadowMap.autoUpdate,rt:renderer.getRenderTarget(),ac:renderer.autoClear,cc:renderer.getClearColor(new THREE.Color()).clone(),ca:renderer.getClearAlpha()};
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;renderer.shadowMap.autoUpdate=true;
  scene.updateMatrixWorld(true);terra.full();for(const c of terra.chunks)c.m.castShadow=true;
  const out=new THREE.WebGLRenderTarget(size,size,{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});out.texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2)),qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1);q.frustumCulled=false;qs.add(q);
  /* three.js n'autorise le rendu d'ombres qu'à l'intérieur d'un rendu : on passe par un objet factice */
  const tiny=new THREE.WebGLRenderTarget(4,4),ds=new THREE.Scene(),dm=new THREE.Mesh(new THREE.PlaneGeometry(.1,.1),new THREE.MeshBasicMaterial({fog:false,toneMapped:false}));dm.frustumCulled=false;ds.add(dm);
  const shadowPass=l=>{dm.onBeforeRender=()=>{dm.onBeforeRender=()=>{};renderer.shadowMap.render([l],scene,cam)};renderer.setRenderTarget(tiny);renderer.render(ds,qc);renderer.setRenderTarget(null)};
  /* vue de dessus : hauteur de tout ce qui dépasse (pour l'occlusion) */
  const top=new THREE.DirectionalLight(0xffffff,1);top.castShadow=true;top.shadow.mapSize.set(Math.min(2048,size),Math.min(2048,size));top.position.set(0,500,0);top.target.position.set(0,0,0);
  Object.assign(top.shadow.camera,{left:-half,right:half,top:half,bottom:-half,near:1,far:600});top.shadow.camera.updateProjectionMatrix();top.shadow.camera.up.set(0,0,-1);
  scene.add(top,top.target);top.updateMatrixWorld();top.target.updateMatrixWorld();
  for(const r of rocks)r.visible=true;
  const vis=hideAO.map(o=>o.visible);hideAO.forEach(o=>o.visible=false);GU.uTopP.value=1;shadowPass(top);GU.uTopP.value=0;hideAO.forEach((o,i)=>o.visible=vis[i]);
  /* masque des routes vu de dessus */
  const road=new THREE.WebGLRenderTarget(size,size,{depthBuffer:false});
  {const rs=new THREE.Scene(),rc=new THREE.OrthographicCamera(-half,half,half,-half,1,2000);rc.position.set(0,1000,0);rc.up.set(0,0,-1);rc.lookAt(0,0,0);rc.updateMatrixWorld();
    const mA=new THREE.ShaderMaterial({side:THREE.DoubleSide,toneMapped:false,vertexShader:'attribute vec4 aR;varying vec4 vR;void main(){vR=aR;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 vR;void main(){if((vR.w<2.5||vR.w>4.5)&&abs(vR.x)>vR.z)discard;gl_FragColor=vec4(vR.w>.5&&vR.w<1.5?0.:1.,vR.w>.5&&vR.w<1.5?1.:0.,0.,1.);}'});
    for(const m of roads){const c=new THREE.Mesh(m.geometry,mA);c.matrixAutoUpdate=false;c.matrix.copy(m.matrixWorld);c.frustumCulled=false;rs.add(c)}
    renderer.setRenderTarget(road);renderer.setClearColor(0x000000,1);renderer.clear();if(roads.length)renderer.render(rs,rc);mA.dispose()}
  /* ----- sommets des constructions : position et normale rangées dans deux images ----- */
  let nv=0;for(const m of verts)nv+=m.geometry.attributes.position.count;const VW=1024,VH=Math.max(1,Math.ceil(nv/VW));let vb=null;
  if(nv){const pa=new Float32Array(VW*VH*4),na=new Float32Array(VW*VH*4),v=new THREE.Vector3(),n3=new THREE.Matrix3();let o=0;pa.fill(-9e5);
    for(const m of verts){const P=m.geometry.attributes.position,Q=m.geometry.attributes.normal;n3.getNormalMatrix(m.matrixWorld);for(let i=0;i<P.count;i++,o+=4){v.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld);pa[o]=v.x;pa[o+1]=v.y;pa[o+2]=v.z;pa[o+3]=1;v.set(Q.array[i*Q.itemSize],Q.array[i*Q.itemSize+1],Q.array[i*Q.itemSize+2]).applyMatrix3(n3).normalize();na[o]=v.x;na[o+1]=v.y;na[o+2]=v.z}}
    const mk=a=>{const t=new THREE.DataTexture(a,VW,VH,THREE.RGBAFormat,THREE.FloatType);t.needsUpdate=true;return t};
    vb={tP:mk(pa),tN:mk(na),rt:new THREE.WebGLRenderTarget(VW,VH,{depthBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter})};
    vb.mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,fog:false,toneMapped:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,
      uniforms:{tP:{value:vb.tP},tN:{value:vb.tN},tD:{value:null},M:{value:new THREE.Matrix4()},px:{value:0},mpp:{value:1},dz:{value:1},rect:{value:new THREE.Vector4()},mode:{value:0},D:{value:new THREE.Vector3()},wt:{value:1}},
      vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`precision highp float;
#include <packing>
uniform sampler2D tP,tN,tD;uniform mat4 M;uniform float px,mpp,dz,mode,wt;uniform vec4 rect;uniform vec3 D;
float dep(vec2 u){return unpackRGBAToDepth(texture2D(tD,u));}
void main(){ivec2 q=ivec2(gl_FragCoord.xy);vec4 p=texelFetch(tP,q,0);if(p.w<.5)discard;vec3 n=texelFetch(tN,q,0).xyz;
 if(mode<.5){if(p.x<rect.x||p.x>=rect.z||p.z<rect.y||p.z>=rect.w)discard;float ndl=dot(n,D);if(ndl<-.05)discard;vec4 s=M*vec4(p.xyz+n*(.10+mpp*.9)+D*mpp*.8,1.);float v=0.;for(int k=0;k<12;k++){float r=sqrt((float(k)+.5)/12.)*max(.35,mpp),a=float(k)*2.39996;v+=step(s.z-.10/dz,dep(s.xy+vec2(cos(a),sin(a))*r/mpp*px));}gl_FragColor=vec4(v/12.,0.,0.,0.);}
 else{float w=max(dot(n,D)*.8+.2,0.);vec4 s=M*vec4(p.xyz+n*(.5+mpp*1.0)+D*mpp*.5,1.);float v=0.;for(int k=0;k<4;k++){vec2 o=vec2(k<2?-.5:.5,(k==0||k==2)?-.5:.5);v+=step(s.z,dep(s.xy+o*1.2*px));}gl_FragColor=vec4(0.,v*.25*w*wt,w*wt,0.);}}`})}
  const vpass=()=>{q.material=vb.mat;const ac=renderer.autoClear;renderer.autoClear=false;renderer.setRenderTarget(vb.rt);renderer.render(qs,qc);renderer.setRenderTarget(null);renderer.autoClear=ac;q.material=mat};
  if(vb){renderer.setRenderTarget(vb.rt);renderer.setClearColor(0x000000,0);renderer.clear();renderer.setRenderTarget(null)}
  const mat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,fog:false,toneMapped:false,defines:{TAPS:taps},
    uniforms:{tD:{value:null},tT:{value:top.shadow.map.texture},tR:{value:road.texture},tG:{value:terra.grid},M:{value:new THREE.Matrix4()},MT:{value:top.shadow.matrix},px:{value:1/shadowSize},mpp:{value:1},dz:{value:1},rect:{value:new THREE.Vector4()}},
    vertexShader:'uniform vec4 rect;varying vec2 vU;void main(){vU=rect.xy+uv*rect.zw;gl_Position=vec4(vU*2.-1.,0.,1.);}',
    fragmentShader:`precision highp float;
#include <packing>
uniform sampler2D tD,tT,tR,tG;uniform mat4 M,MT;uniform float px,mpp,dz;varying vec2 vU;
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
const float G=${(N+1).toFixed(1)};
float dep(vec2 u){return unpackRGBAToDepth(texture2D(tD,u));}
float topH(vec2 w){vec4 s=MT*vec4(w.x,0.,w.y,1.);float d=unpackRGBAToDepth(texture2D(tT,s.xy));return d>=.9999?-1e3:500.-(1.+d*599.);}
void main(){vec2 w=(vU-.5)*${WORLD.toFixed(1)};vec2 gu=vU*(G-1.)/G+.5/G;vec4 g=texture2D(tG,gu);vec3 n=vec3(g.x,sqrt(max(1.-g.x*g.x-g.y*g.y,.01)),g.y);
  vec3 p=vec3(w.x,g.z,w.y);float rot=h21(gl_FragCoord.xy)*6.2832;
  /* soleil : disque de Vogel, pénombre qui s'élargit avec la distance de l'obstacle */
  vec4 s=M*vec4(p+n*.35+vec3(0.,.25,0.),1.);s.z-=.35/dz;float zb=0.,nb=0.;
  for(int k=0;k<10;k++){float r=sqrt((float(k)+.5)/10.)*5.,a=float(k)*2.39996+rot;float d=dep(s.xy+vec2(cos(a),sin(a))*r/mpp*px);if(d<s.z){zb+=d;nb+=1.;}}
  float sun=1.;float rad=${(WORLD/size*.62).toFixed(3)};
  if(nb>0.){rad=clamp((s.z-zb/nb)*dz*.020,${(WORLD/size*.62).toFixed(3)},7.);}
  {float sm=0.;for(int k=0;k<TAPS;k++){float r=sqrt((float(k)+.5)/float(TAPS))*rad,a=float(k)*2.39996+rot;sm+=step(s.z,dep(s.xy+vec2(cos(a),sin(a))*r/mpp*px));}sun=sm/float(TAPS);}
  if(s.x<=0.||s.x>=1.||s.y<=0.||s.y>=1.)sun=1.;
  /* ciel : horizon dans 10 directions */
  float oc=0.;for(int k=0;k<10;k++){float a=(float(k)+rot/6.2832)*.62832;vec2 d=vec2(cos(a),sin(a));float m=0.;
    float r=1.7;for(int j=0;j<5;j++){float hh=topH(w+d*r)-p.y;m=max(m,clamp(hh,0.,60.)/sqrt(hh*hh+r*r+.01)*(1.-float(j)*.10));r*=1.95;}oc+=m*m;}
  float ao=1.-oc/10.*.92;float cov=topH(w)-p.y;ao*=mix(1.,.62,smoothstep(1.2,3.2,cov));
  vec4 rd=texture2D(tR,vec2(vU.x,1.-vU.y));
  gl_FragColor=vec4(sun,clamp(ao,.12,1.),rd.r,rd.g);}`});
  q.material=mat;
  /* vue du soleil, par carrés de terrain */
  const L=new THREE.DirectionalLight(0xffffff,1);L.castShadow=true;L.shadow.mapSize.set(shadowSize,shadowSize);scene.add(L,L.target);
  const ts=WORLD/tiles,corner=new THREE.Vector3(),V=new THREE.Matrix4();
  renderer.autoClear=false;
  for(let j=0;j<tiles;j++)for(let i=0;i<tiles;i++){const cx=-half+(i+.5)*ts,cz=-half+(j+.5)*ts;
    L.target.position.set(cx,40,cz);L.position.set(cx+SUN.x*1400,40+SUN.y*1400,cz+SUN.z*1400);L.updateMatrixWorld();L.target.updateMatrixWorld();
    V.lookAt(L.position,L.target.position,new THREE.Vector3(0,1,0));V.setPosition(L.position);V.invert();
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const sx of [-1,1])for(const sz of [-1,1])for(const y of [-26,230]){corner.set(cx+sx*ts/2,y,cz+sz*ts/2).applyMatrix4(V);x0=Math.min(x0,corner.x);x1=Math.max(x1,corner.x);y0=Math.min(y0,corner.y);y1=Math.max(y1,corner.y)}
    const c=L.shadow.camera;c.left=x0-8;c.right=x1+8;c.bottom=y0-8;c.top=y1+8;c.near=10;c.far=2400;c.updateProjectionMatrix();
    shadowPass(L);
    const u=mat.uniforms;u.tD.value=L.shadow.map.texture;u.M.value.copy(L.shadow.matrix);u.mpp.value=Math.max(x1-x0,y1-y0)/shadowSize;u.dz.value=2390;u.rect.value.set(i/tiles,j/tiles,1/tiles,1/tiles);
    u.px.value=1/shadowSize;renderer.setRenderTarget(out);renderer.render(qs,qc);
    if(vb){const w=vb.mat.uniforms;w.mode.value=0;w.tD.value=L.shadow.map.texture;w.M.value.copy(L.shadow.matrix);w.px.value=1/shadowSize;w.mpp.value=u.mpp.value;w.dz.value=2390;w.rect.value.set(i?cx-ts/2:-1e6,j?cz-ts/2:-1e6,i<tiles-1?cx+ts/2:1e6,j<tiles-1?cz+ts/2:1e6);w.D.value.copy(SUN);vpass()}}
  /* occlusion du ciel par sommet : 14 directions sur tout le décor */
  if(vb){const nd=14,up=new THREE.Vector3(0,1,0);for(const c of terra.chunks)c.m.geometry=c.geos[1];const c=L.shadow.camera,R=half*1.42;c.left=c.bottom=-R;c.right=c.top=R;c.near=10;c.far=4200;c.updateProjectionMatrix();
    for(let k=0;k<nd;k++){const y=.10+.88*(k+.5)/nd,a=k*2.399963,r=Math.sqrt(1-y*y);const d=new THREE.Vector3(r*Math.cos(a),y,r*Math.sin(a));L.target.position.set(0,40,0);L.position.copy(d).multiplyScalar(2100).add(L.target.position);L.updateMatrixWorld();L.target.updateMatrixWorld();shadowPass(L);
      const w=vb.mat.uniforms;w.mode.value=1;w.tD.value=L.shadow.map.texture;w.M.value.copy(L.shadow.matrix);w.px.value=1/shadowSize;w.mpp.value=2*R/shadowSize;w.dz.value=4190;w.D.value.copy(d);w.wt.value=(.45+.55*y)/nd*1.2;vpass()}
    for(const c of terra.chunks){c.lv=0;c.m.geometry=c.geos[0]}
    const buf=new Uint8Array(VW*VH*4);renderer.readRenderTargetPixels(vb.rt,0,0,VW,VH,buf);let o=0,ok=0;for(let i=0;i<buf.length;i+=4)ok+=buf[i+2];
    if(ok>0)for(const m of verts){const B=m.geometry.attributes.bake,A=B.array,n=B.count;for(let i=0;i<n;i++,o+=4){A[i*4]=buf[o];A[i*4+1]=buf[o+2]?Math.min(255,buf[o+1]/buf[o+2]*255*1.06+4):255}B.needsUpdate=true}
    vb.tP.dispose();vb.tN.dispose();vb.rt.dispose();vb.mat.dispose()}
  renderer.setRenderTarget(null);
  L.shadow.map.dispose();top.shadow.map.dispose();road.dispose();scene.remove(L,L.target,top,top.target);L.dispose&&L.dispose();mat.dispose();tiny.dispose();
  for(const c of terra.chunks)c.m.castShadow=false;for(const r of rocks){r.visible=false;scene.remove(r)}
  renderer.shadowMap.enabled=keep.en;renderer.shadowMap.type=keep.ty;renderer.shadowMap.autoUpdate=keep.au;renderer.autoClear=keep.ac;renderer.setClearColor(keep.cc,keep.ca);
  /* garde-fou : si le calcul a échoué sur ce GPU (tout noir), on garde un éclairage uni */
  const px=new Uint8Array(4*64);let sum=0;try{for(let k=0;k<6;k++){renderer.readRenderTargetPixels(out,(size*(.2+.1*k))|0,(size*(.25+.09*k))|0,8,8,px);for(let i=0;i<64;i++)sum+=px[i*4]+px[i*4+1]}}catch(e){sum=-1}
  if(sum>2000){GU.uLM.value=out.texture;return {ok:true,ms:performance.now()-t0,rt:out,sum}}
  out.dispose();return {ok:false,ms:performance.now()-t0,sum}}

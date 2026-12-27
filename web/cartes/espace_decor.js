/* décor de la carte Espace : plateformes, routes de lumière, station centrale ; stades, villes et mondes dans les fichiers voisins */
import * as THREE from 'three';
import {GU,GLSL_FOG,GLSL_SKY} from '../gfx/core.js';
import {SB,Cells,structMat} from '../gfx/struct.js';
import {Modeles,courbe,lerp,clamp,smooth,tirage,TME} from './commun.js';
import {habiller} from './espace_stades.js';
import {villesEspace} from './espace_villes.js';
import {mondes} from './espace_mondes.js';
const T2=Math.PI*2,HY=30,NEON=['#7fe9ff','#ff8a2a','#4aa8ff','#e04dff'],CY='#5fe6ff';
const HS=GLSL_FOG,HK=GLSL_SKY.replace('uniform sampler2D uSkyT;uniform float uInS;','uniform sampler2D uSkyT;uniform float uInS;');

/* revêtement des routes de lumière : verre sombre, étoiles en profondeur, lisérés et chevrons animés */
export function routeLumMat(){return new THREE.ShaderMaterial({uniforms:{...GU},vertexShader:'attribute vec4 aR;attribute vec3 aC;varying vec4 vR;varying vec3 vP,vC;void main(){vR=aR;vC=aC;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:`precision highp float;uniform float uTime;varying vec4 vR;varying vec3 vP,vC;${HS}${HK}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float bn(float x,float c,float w,float a){return 1.-smoothstep(w-a,w+a,abs(x-c));}
void main(){float u=vR.x,v=vR.y,hw=vR.z,au=abs(u);vec3 V=uCam-vP;float dist=length(V);V/=dist;float aw=fwidth(u)*.75+.004,al=fwidth(v)*.75+.01,far=smoothstep(30.,260.,dist);
 vec2 d=-V.xz/max(V.y,.16);vec3 c=vec3(.012,.015,.036)+vC*.012;
 if(dist<220.){for(int k=0;k<2;k++){vec2 s=(vP.xz+d*(k==0?3.:9.))*(k==0?1.1:.62),i=floor(s);float r=h2(i+float(k)*7.);vec2 o=fract(s)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.6;c+=vec3(.75,.88,1.)*step(.90,r)*exp(-dot(o,o)*mix(150.,40.,h2(i+11.)))*(.55+.45*sin(uTime*2.+r*80.))*(1.-far)*.55;}}
 /* dalles hexagonales */vec2 q=vec2(u,v)*.42;vec2 r3=vec2(1.,1.7320508),a1=mod(q,r3)-r3*.5,b1=mod(q-r3*.5,r3)-r3*.5,g=dot(a1,a1)<dot(b1,b1)?a1:b1;vec2 ag=abs(g);float hx=max(dot(ag,r3*.5),ag.x),hl=smoothstep(.47-aw*.42,.47+aw*.42,hx);c+=vC*hl*.085*(1.-far);
 float id=h2(q-g+.5),pu=smoothstep(.93,1.,sin(uTime*.7+id*60.)*.5+.5);c+=vC*pu*.10*(1.-far)*step(au,hw-.8);
 vec3 R=reflect(-V,vec3(0.,1.,0.));float F=.05+.95*pow(max(1.-clamp(V.y,0.,1.),0.),5.);c+=skyAt(R,1.4+3.*far)*F*.85;
 float ed=bn(au,hw-.45,.15,aw),gl=exp(-abs(au-hw+.45)*1.7);float ce=bn(u,0.,.09,aw)*smoothstep(-al,al,fract(v/12.)*12.)*(1.-smoothstep(6.-al,6.+al,fract(v/12.)*12.));
 float f=fract((v-au*.95)/30.-uTime*.55);float ch=smoothstep(0.,.05,f)*(1.-smoothstep(.09,.13,f))*step(au,hw-1.1);
 c+=vC*(ed*2.4+gl*.16+ch*.16)+vec3(.62,.80,1.)*ce*.85;if(vR.w>.5){float z=fract((u+v)*.32);c=mix(c,z<.5?vec3(1.1,.55,.03):vec3(.02),bn(vR.w,2.,1.4,.02));}
 gl_FragColor=vec4(worldFog(c,vP),1.);${TME}}`})}

export function decorEspace(c,K){const {scene,SURF,stM,stM2,addSB,terrH,LUMI,glowSet,STAD,makeLabel}=c,{R,M,STADIUMS}=K,anneaux=[],orbes=[],anim=[],col3=h=>{const q=new THREE.Color(h);return [q.r,q.g,q.b]};
  const cells=new Cells(420),solM=structMat(SURF.U,{wlm:true,bake:false,key:'G'});solM.polygonOffset=true;solM.polygonOffsetFactor=-1;solM.polygonOffsetUnits=-2;
  /* ==================== routes de lumière : tracés ==================== */
  const route=(C,o={})=>{const r=R.add(courbe(C,4),o.hw||7,{rail:true,col:CY,...o,r0:o.r0??7});r.r1=r.len-(o.r2??7);return r},hA=(x,z)=>terrH(x,z)+.10;
  /* station centrale -> stades du vide */
  const arc=(sx,sz)=>{const q=(a,b,y)=>sz?[b*sz,y,a*sz]:[a*sx,y,b*sx];return route([q(148,0,HY+.02),q(178,0,HY+.8),q(260,36,HY+7),q(385,-34,HY+18),q(505,30,HY+13),q(590,2,HY+3),q(sz?668:630,0,HY+.02),q(sz?688:650,0,HY+.02)],{r0:8,r2:8})};
  arc(0,-1);arc(1,0);arc(0,1);arc(-1,0);
  for(const [sx,sz,k] of [[-1,-1,0],[1,-1,1],[-1,1,2],[1,1,3]]){const col=NEON[k];/* stades du vide -> mondes */
    {const x=300*sx,z=800*sz,h=hA(x,z);route([[148*sx,HY+.02,z],[166*sx,HY+.4,z],[215*sx,lerp(HY,h,.35)+5,z+7*sz],[262*sx,lerp(HY,h,.8)+3,z-3*sz],[288*sx,h+.3,z],[306*sx,h,z]],{col,r2:20})}
    {const x=800*sx,z=300*sz,h=hA(x,z);route([[x,HY+.02,110*sz],[x,HY+.4,128*sz],[x+7*sx,lerp(HY,h,.35)+5,190*sz],[x-3*sx,lerp(HY,h,.8)+3,252*sz],[x,h+.3,288*sz],[x,h,306*sz]],{col,r2:20})}
    /* raccourcis en diagonale, avec un vide à franchir en survol */
    {const h=hA(424*sx,424*sz),q=(d,e,y)=>[(d+e)*sx,y,(d-e)*sz],r=route([q(103,0,HY+.02),q(122,0,HY+.7),q(180,12,HY+13),q(250,-10,HY+22),q(330,9,lerp(HY,h,.7)+14),q(396,0,h+3),q(415,0,h+.3),q(430,0,h)],{col,hw:6,r0:8,r2:22}),s=r.len*.45;r.trous=[[s,s+27]]}}
  /* deux routes cachées très haut, derrière les mondes */
  for(const sz of [-1,1]){const h0=hA(-575,1140*sz),h1=hA(575,1140*sz),r=route([[-575,h0,1140*sz],[-552,h0+1.5,1156*sz],[-470,h0+20,1212*sz],[-300,96,1282*sz],[-110,122,1322*sz],[110,122,1322*sz],[300,96,1282*sz],[470,h1+20,1212*sz],[552,h1+1.5,1156*sz],[575,h1,1140*sz]],{col:'#ffd34a',hw:5.5,r0:16,r2:16});r.trous=[.27,.5,.73].map(t=>[r.len*t-13,r.len*t+13]);r.secret=true;
    for(const t of [.2,.42,.6,.82]){const i=Math.round(t*(r.P.length-1)),p=r.P[i],n=r.N[i];anneaux.push([p[0],p[1]+4.6,p[2],Math.atan2(n[2],n[3])])}}
  /* ==================== routes de lumière : dessin ==================== */
  const SP=[],SR=[],SC=[],SI=[];
  const bande=(P,N,S,hw,co)=>{const U=[-hw,-hw*.5,0,hw*.5,hw],b=SP.length/3,n=P.length;for(let i=0;i<n;i++)for(const u of U){SP.push(P[i][0]+N[i][0]*u,P[i][1]+.02,P[i][2]+N[i][1]*u);SR.push(u,S[i],hw,P[i][3]||0);SC.push(co[0],co[1],co[2])}for(let i=0;i<n-1;i++)for(let k=0;k<4;k++){const p=b+i*5+k;SI.push(p,p+1,p+5,p+1,p+6,p+5)}};
  const morceaux=r=>{const cut=[0,...r.trous.flat(),r.len],o=[],at=s=>{let i=1;while(i<r.S.length-1&&r.S[i]<s)i++;const t=clamp((s-r.S[i-1])/(r.S[i]-r.S[i-1]||1),0,1);return [[0,1,2].map(k=>lerp(r.P[i-1][k],r.P[i][k],t)),r.N[i-1]]};
    for(let q=0;q<cut.length;q+=2){const a=cut[q],b=cut[q+1],P=[],N=[],S=[],fin=q+2<cut.length,add=(s,w)=>{const [p,n]=at(s);p.push(w);P.push(p);N.push(n);S.push(s)};add(a,q?1:0);if(q)add(a+3.4,3);for(let i=0;i<r.S.length;i++)if(r.S[i]>a+(q?4:.5)&&r.S[i]<b-(fin?4:.5)){P.push([...r.P[i],0]);N.push(r.N[i]);S.push(r.S[i])}if(fin)add(b-3.4,3);add(b,fin?1:0);o.push({P,N,S})}return o};
  for(const r of R.L){const {hw,col}=r,co=col3(col);for(const m of morceaux(r)){bande(m.P,m.N,m.S,hw,co);const F=m.P.map((p,i)=>({p,s:[m.N[i][0],0,m.N[i][1]],u:[0,1,0]}));
      for(let a=0;a<F.length-1;a+=24){const f=F.slice(a,a+25);if(f.length<2)break;const q=f[f.length>>1].p,sb=cells.at(q[0],q[2]);
        sb.m('metal','#8f9ab0',{gl:.62,mt:.35});sb.sweep([[hw,.02],[hw+.10,.20],[hw+.62,.20],[hw+.86,-.35],[hw*.62,-1.55],[-hw*.62,-1.55],[-hw-.86,-.35],[-hw-.62,.20],[-hw-.10,.20],[-hw,.02]],f,{aof:(i,j)=>[1,1,1,.9,.5,.5,.9,1,1,1][j]});
        sb.m('uni',col,{em:.36});sb.sweep([[hw+.80,-.12],[hw+.93,-.30],[hw+.80,-.46]],f,{});sb.sweep([[-hw-.80,-.46],[-hw-.93,-.30],[-hw-.80,-.12]],f,{});
        if(r.rail){sb.m('uni',col,{em:.30});for(const e of [-1,1])for(const y of [.62,1.12])sb.sweep([[e*(hw+.36)-.045,y-.045],[e*(hw+.36)+.045,y-.045],[e*(hw+.36),y+.05]],f,{closed:true})}}
      if(r.rail)for(let i=1;i<m.P.length-1;i+=2){const p=m.P[i],n=m.N[i],sb=cells.at(p[0],p[2]),ry=Math.atan2(n[2],n[3]);sb.m('metal','#59627a',{gl:.55,mt:.5});for(const e of [-1,1])sb.box(p[0]+n[0]*(hw+.36)*e,p[1]+.18,p[2]+n[1]*(hw+.36)*e,.10,1.0,.16,{ry,f:'xXzZ'})}
      /* propulseurs sous la route */
      for(let s=m.S[0]+22;s<m.S[m.S.length-1]-14;s+=58){let i=0;while(i<m.S.length-1&&m.S[i]<s)i++;const p=m.P[i],sb=cells.at(p[0],p[2]);if(terrH(p[0],p[2])>p[1]-9)continue;sb.m('metal','#6d7690',{gl:.55,mt:.5});sb.lathe(p[0],p[1]-6.2,p[2],[[1.5,0],[2.5,.7],[2.7,2.2],[2.1,3.6],[1.3,4.75]],14,{ao:[.6,.8,1,.9,.6]});sb.m('uni',col,{em:.7});sb.lathe(p[0],p[1]-6.35,p[2],[[.05,.0],[1.45,.02],[1.5,.16]],14,{});LUMI.push([p[0],p[1]-7.4,p[2],7.5,col])}}
    /* orbes de boost le long des routes */for(let s=60;s<r.len-40;s+=95){if(r.trous.some(([a,b])=>s>a-12&&s<b+12))continue;let i=0;while(i<r.S.length-1&&r.S[i]<s)i++;const p=r.P[i],n=r.N[i],e=((s/95|0)%3-1)*hw*.5;orbes.push([p[0]+n[0]*e,p[1]+1.8,p[2]+n[1]*e])}}
  const lumM=routeLumMat();lumM.side=THREE.DoubleSide;const revetement=()=>{if(!SI.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(SP.splice(0),3));g.setAttribute('aR',new THREE.Float32BufferAttribute(SR.splice(0),4));g.setAttribute('aC',new THREE.Float32BufferAttribute(SC.splice(0),3));g.setIndex(SI.splice(0));g.computeBoundingSphere();const m=new THREE.Mesh(g,lumM);m.matrixAutoUpdate=false;scene.add(m)};revetement();

  /* ==================== plateformes du vide ==================== */
  /* contour : liste de points {x,z,nx,nz} ; portes : positions où passent les routes */
  const cercle=(R0,n)=>Array.from({length:n+1},(_,i)=>{const a=i/n*T2;return {x:Math.sin(a)*R0,z:Math.cos(a)*R0,nx:Math.sin(a),nz:Math.cos(a)}}),arrondi=(hx,hz,q,na=10)=>{const o=[];for(const [sx,sz,a0] of [[1,1,0],[1,-1,1],[-1,-1,2],[-1,1,3]])for(let i=0;i<=na;i++){const a=(a0+i/na)*Math.PI/2;o.push({x:sx*(hx-q)+Math.sin(a)*q,z:sz*(hz-q)+Math.cos(a)*q,nx:Math.sin(a),nz:Math.cos(a)})}o.push({...o[0]});return o};
  const plateforme=(cx,cz,C0,portes,{trou=0,neon=CY}={})=>{const sb=new SB(),g=new SB(),y=HY,seg=[];
    /* contour redécoupé tous les 9 m environ */for(let i=0;i<C0.length-1;i++){const a=C0[i],b=C0[i+1],n=Math.max(1,Math.round(Math.hypot(b.x-a.x,b.z-a.z)/9));for(let k=0;k<n;k++){const t=k/n,nx=lerp(a.nx,b.nx,t),nz=lerp(a.nz,b.nz,t),l=Math.hypot(nx,nz)||1;seg.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),nx:nx/l,nz:nz/l})}}seg.push({...seg[0]});const n=seg.length;
    /* dessus : anneaux de plaques */const rows=trou?[1,.965,.90,trou]:[1,.985,.93,.80,.64,.47,.30,.15,.004];for(let j=0;j<rows.length-1;j++){const f0=rows[j],f1=rows[j+1];g.m('metal',['#6b7488','#2c323f','#4a5264','#3b4252','#4a5264','#363d4c','#48506a','#3b4252'][j]||'#3b4252',{gl:.62,mt:.35,sc:6});for(let i=0;i<n-1;i++){const a=seg[i],b=seg[i+1],q=(p,f)=>[cx+p.x*f,y+.03,cz+p.z*f];g.quad(q(a,f0),q(b,f0),q(b,f1),q(a,f1),{n:[0,1,0]})}
      g.m('uni',neon,{em:.30});for(let i=0;i<n-1;i++){if(j&&i%2)continue;const a=seg[i],b=seg[i+1],w=.0022,q=(p,f)=>[cx+p.x*f,y+.045,cz+p.z*f];if(j)g.quad(q(a,f0+w),q(b,f0+w),q(b,f0-w),q(a,f0-w),{n:[0,1,0]})}}
    /* coque : flanc, ventre, quille */const F=seg.map(p=>({p:[cx+p.x,y,cz+p.z],s:[p.nx,0,p.nz],u:[0,1,0]}));sb.m('metal','#9aa4b8',{gl:.6,mt:.35,sc:5});sb.sweep([[0,.03],[.5,.42],[1.3,.42],[1.6,-.2],[1.6,-3.2],[-2,-5.2]],F,{aof:(i,j)=>[1,1,1,1,.8,.55][j]});sb.m('metal','#59627a',{gl:.5,mt:.4,sc:6});sb.sweep([[-2,-5.2],[-15,-7.6],[-32,-16],[-50,-21],[-62,-34]],F,{aof:(i,j)=>[.55,.5,.45,.4,.35][j]});
    sb.m('uni',neon,{em:.42});sb.sweep([[1.62,-1.0],[1.80,-1.3],[1.62,-1.6]],F,{});sb.m('uni','#ffd9a0',{em:.30});sb.sweep([[-20,-10.4],[-22,-11.2]],F,{});
    /* garde-corps, ouvert au passage des routes */const ouv=(x,z)=>portes.some(([a,b,w])=>Math.hypot(x-a,z-b)<(w||10));for(let i=0;i<n-1;i++){const a=seg[i],b=seg[i+1],mx=(a.x+b.x)/2,mz=(a.z+b.z)/2;if(ouv(mx,mz)||ouv(a.x,a.z)||ouv(b.x,b.z))continue;const l=Math.hypot(b.x-a.x,b.z-a.z),ry=Math.atan2(-(b.z-a.z),b.x-a.x);sb.m('metal','#cfd6e2',{gl:.6,mt:.3});sb.box(cx+a.x+a.nx*.9,y+.4,cz+a.z+a.nz*.9,.22,1.25,.22,{f:'xXzZY'});sb.m('uni',neon,{em:.32});for(const h of [.75,1.5])sb.box(cx+mx+(a.nx+b.nx)*.45,y+h,cz+mz+(a.nz+b.nz)*.45,l+.2,.07,.07,{ry,f:'xXzZYy'});M.tournee(cx+mx+(a.nx+b.nx)*.5,cz+mz+(a.nz+b.nz)*.5,l+.3,.9,ry,y+1.9,y-3)}
    addSB(sb,{rt:true});const gm=g.mesh(solM,scene,{cast:false});gm.renderOrder=0;return sb};
  plateforme(0,0,cercle(154,108),[[0,154,11],[0,-154,11],[154,0,11],[-154,0,11],...[[1,1],[1,-1],[-1,1],[-1,-1]].map(([a,b])=>[a*108.9,b*108.9,10])]);
  STADIUMS.forEach((s,i)=>{if(!s.v)return;const hx=155,hz=117,p=[];const vers=Math.abs(s.x)>1?[[s.x>0?-hx:hx,0,11],[0,hz,11],[0,-hz,11]]:[[0,s.z>0?-hz:hz,11],[hx,0,11],[-hx,0,11]];plateforme(s.x,s.z,arrondi(hx,hz,71),vers,{trou:.80,neon:['#ffd98a','#ff9a5a','#6bffb0','#ffd34a'][i]||CY})});
  for(const b of cells.m.values())addSB(b,{rt:true});

  /* ==================== station centrale ==================== */
  {const sb=new SB();sb.m('metal','#c9d2e2',{gl:.7,mt:.35});sb.lathe(0,HY,0,[[25,0],[25,.5],[23.6,1.1],[20,1.2],[19.4,2.3],[13,2.6],[12.6,4.4],[9,4.8],[7.4,8.5],[7.8,9.2]],64,{sm:false,ao:[.6,1,1,.9,1,.9,1,.9,1,1]});sb.m('uni',CY,{em:.45});for(const [r,y] of [[24.2,.92],[19.8,1.9],[12.9,3.8],[7.9,8.9]])sb.lathe(0,HY+y,0,[[r+.3,-.12],[r+.42,0],[r+.3,.12]],64,{});
    sb.m('verre','#ffffff',{gl:1,sc:3});sb.lathe(0,HY+4.8,0,[[8.9,0],[7.45,3.6]],32,{});sb.m('metal','#2b3140',{gl:.6,mt:.4});sb.lathe(0,HY+9.2,0,[[7.8,0],[5,1.0],[.05,1.1]],40,{});addSB(sb,{rt:true});M.cercle(0,0,24.5,HY+12);
    /* planète holographique et ses anneaux */
    const holo=new THREE.Mesh(new THREE.SphereGeometry(13,48,28),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...GU},vertexShader:'varying vec3 vN,vP,vL;void main(){vL=position;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`uniform float uTime;uniform vec3 uCam;varying vec3 vN,vP,vL;float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 V=normalize(uCam-vP);float f=pow(max(1.-abs(dot(V,normalize(vN))),0.),2.2);vec3 q=vL*.16;float m=n(q)*.55+n(q*2.3)*.3+n(q*5.)*.15;float land=smoothstep(.50,.53,m);float ln=smoothstep(.93,1.,abs(sin(vL.y*1.6)))*.35+smoothstep(.985,1.,abs(sin(atan(vL.x,vL.z)*9.)))*.4;float sc=.75+.25*sin(vP.y*9.-uTime*5.);vec3 c=vec3(.10,.62,1.)*(f*1.5+ln*.5+.05)+vec3(.10,.95,.62)*land*.42;gl_FragColor=vec4(c*sc,1.);${TME}}`}));holo.position.set(0,HY+27,0);scene.add(holo);
    const an=[];for(const [r,w,co,tx,tz,v] of [[18,.5,CY,.35,0,.25],[21.5,.38,'#ffb35a',-.5,.4,-.19],[25,.55,'#d08bff',.2,-.55,.13]]){const s=new SB();s.m('metal','#dfe6f2',{gl:.8,mt:.6});const f=Array.from({length:97},(_,k)=>{const a=k/96*T2;return {p:[Math.sin(a)*r,0,Math.cos(a)*r],s:[Math.sin(a),0,Math.cos(a)],u:[0,1,0]}});s.sweep([[-w,-w*.6],[w,-w*.6],[w,w*.6],[-w,w*.6]],f,{closed:true});s.m('uni',co,{em:.62});s.sweep([[w+.02,-w*.25],[w+.10,0],[w+.02,w*.25]],f,{});for(let k=0;k<8;k++){const a=k/8*T2;s.box(Math.sin(a)*r,-w*1.5,Math.cos(a)*r,w*3,w*3,w*3,{ry:a,b:w*.4})}const m=s.mesh(stM,scene,{cast:true,rt:true});m.position.set(0,HY+27,0);m.rotation.set(tx,0,tz);m.matrixAutoUpdate=true;m.userData.anim=true;an.push([m,v])}
    const fl=new THREE.Mesh(new THREE.CylinderGeometry(7.2,5.4,17,32,1,true),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...GU},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float uTime;varying vec2 vU;void main(){float s=.5+.5*sin(vU.y*40.-uTime*6.);gl_FragColor=vec4(vec3(.05,.42,.75)*(1.-vU.y)*(.25+.35*s),1.);${TME}}`}));fl.position.set(0,HY+18.6,0);fl.matrixAutoUpdate=false;fl.updateMatrix();scene.add(fl);
    anim.push((dt,T)=>{holo.rotation.y=T*.11;holo.position.y=HY+27+Math.sin(T*.6)*.7;for(const [m,v] of an){m.rotation.y=T*v;m.position.y=holo.position.y}});
    for(let k=0;k<16;k++){const a=(k+.5)/16*T2;LUMI.push([Math.sin(a)*24.6,HY+1.4,Math.cos(a)*24.6,3.2,CY])}}

  /* ==================== modèles répétés, stades, villes, mondes ==================== */
  const mod=new Modeles({SU:SURF.U,scene,renderer:c.renderer,px:c.MOBILE?3.6:4.4}),C2={...c,K,mod,route,anneaux,orbes,anim,solM,HY,NEON,CY,tunnels:[],quetes:{}};
  habiller(C2);villesEspace(C2);mondes(C2);
  for(const r of C2.tunnels)bande(r.P,r.N,r.S,r.hw,col3(r.col));revetement();
  /* îlots des ronds-points : socle et antenne lumineuse */
  for(const j of c.JUN){if(!j.a||j.town)continue;const k=K.qui(j.x,j.z),sb=new SB(),y=j.h-.05,Ri=j.Ri;sb.m('metal','#8f9ab0',{gl:.6,mt:.35});sb.lathe(j.x,y,j.z,[[Ri,0],[Ri,.5],[Ri-.5,.62],[Ri*.55,.75],[.05,.9]],36,{ao:[.7,1,1,1,1]});sb.m('uni',NEON[k],{em:.55});sb.lathe(j.x,y,j.z,[[Ri+.02,.22],[Ri+.12,.32],[Ri+.02,.42]],36,{});sb.m('metal','#dfe5ee',{gl:.7,mt:.4});sb.lathe(j.x,y+.8,j.z,[[1.1,0],[.7,.5],[.32,1.4],[.22,6.2]],14,{});for(let q=0;q<3;q++){const f=Array.from({length:25},(_,i)=>{const a=i/24*T2,R0=1.5+q*.7;return [j.x+Math.sin(a)*R0,y+4.4+q*1.15+Math.cos(a+q*2)*.35,j.z+Math.cos(a)*R0]});sb.m('uni',NEON[k],{em:.7});sb.tube(f,.09,5)}addSB(sb,{rt:true});M.cercle(j.x,j.z,Ri,y+1.2);LUMI.push([j.x,y+7,j.z,7,NEON[k]])}
  let q0=0;return {anneaux,orbes,mod,quetes:C2.quetes,avant(){mod.prepare();mod.setQuality(q0)},maj(dt,T,cam,me){for(const f of anim)f(dt,T,cam,me)},voir(cam){if(mod.P)mod.update(cam)},qualite(q){q0=q;if(mod.P)mod.setQuality(q)}}}

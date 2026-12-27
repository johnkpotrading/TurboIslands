/* ==========================================================================
   ARÈNES — les grands stades (210 x 135 m de terrain). Deux familles :
   · stade OUVERT : gradins sur deux niveaux, loges, toiture en couronne haubanée, cube
     d'écrans suspendu, façade vitrée à lames, portiques d'entrée ;
   · DÔME : salle géante entièrement fermée, trois niveaux de gradins, charpente, anneaux
     de LED, tableau géant central, sol brillant.
   Un seul exemplaire détaillé de chaque famille est posé sur le stade le plus proche ;
   les autres stades sont des versions allégées.
   ========================================================================== */
import * as THREE from 'three';
import {GU,hook,rep,GLSL_BUMP,GLSL_SKY} from './core.js';
import {SB,structMat} from './struct.js';
import {wallMat,glassMat,netMat,screenMat,Band} from './stadium.js';
import {Crowd,crowdMat,loadCrowd} from './public.js';
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>v<a?a:v>b?b:v;

/* coupe des gradins : distance au bord du terrain, hauteur, rangs, profondeur et montée d'un rang */
export const BAS={d:2.2,y:7.6,n:12,dd:1,dh:.58},HAUT={d:13,y:20.4,n:14,dd:1,dh:.74},CIEL={d:21.6,y:36.4,n:12,dd:.95,dh:.86};

/* ---------- périmètre arrondi ---------- */
const reU=P=>{let u=0;return P.map((p,i)=>{if(i)u+=Math.hypot(p.x-P[i-1].x,p.z-P[i-1].z);return {x:p.x,z:p.z,nx:p.nx,nz:p.nz,u}})};
export function ring(D,{ds=10,na=9,bx=[0],bz=[]}={}){const {L,W,RC}=D,ax=L-RC,az=W-RC,P=[],push=(x,z,nx,nz)=>P.push({x,z,nx,nz});
  const seg=(h,b,f)=>{const c=[-h,...b.flatMap(v=>v?[-v,v]:[0]),h].sort((p,q)=>p-q);for(let i=0;i<c.length-1;i++){const n=Math.max(1,Math.round((c[i+1]-c[i])/ds));for(let k=0;k<n;k++)f(lerp(c[i],c[i+1],k/n))}};
  const arc=(cx,cz,a0)=>{for(let i=0;i<na;i++){const a=a0+i/na*Math.PI/2,nx=Math.cos(a),nz=Math.sin(a);push(cx+nx*RC,cz+nz*RC,nx,nz)}};
  seg(ax,bx,t=>push(t,-W,0,-1));arc(ax,-az,-Math.PI/2);seg(az,bz,t=>push(L,t,1,0));arc(ax,az,0);seg(ax,bx,t=>push(-t,W,0,1));arc(-ax,az,Math.PI/2);seg(az,bz,t=>push(-L,-t,-1,0));arc(-ax,-az,Math.PI);P.push({...P[0]});return reU(P)}
/* morceaux de périmètre hors des ouvertures */
export function cut(P,gap){const n=P.length-1,out=[],g=i=>gap((P[i].x+P[i+1].x)/2,(P[i].z+P[i+1].z)/2);let s=-1;for(let i=0;i<n;i++)if(g(i)){s=i;break}if(s<0)return [P];let cur=[];
  for(let k=1;k<=n;k++){const i=(s+k)%n;if(g(i)){if(cur.length>1)out.push(reU(cur));cur=[]}else{if(!cur.length)cur.push(P[i]);cur.push(P[i+1])}}if(cur.length>1)out.push(reU(cur));return out}
export function halves(P){const n=P.length-1,i0=P.findIndex(p=>Math.abs(p.x)<1e-6&&p.z<0),Q=[];for(let k=0;k<=n;k++)Q.push(P[(i0+k)%n]);const j=Q.findIndex((p,k)=>k>0&&Math.abs(p.x)<1e-6&&p.z>0);return [reU(Q.slice(0,j+1)),reU(Q.slice(j))]}
/* blocs de places : un par segment droit, trois par virage */
function blocs(run){const B=[];let i=0;while(i<run.length-1){const st=Math.abs(run[i].nx-run[i+1].nx)+Math.abs(run[i].nz-run[i+1].nz)<1e-6,k=st?1:Math.min(3,run.length-1-i);const pts=run.slice(i,i+k+1),l=pts[k].u-pts[0].u;B.push({pts:pts.map(p=>({...p,t:(p.u-pts[0].u)/l})),l,arc:!st});i+=k}return B}

const fr=(p,off=0,y=0)=>({p:[p.x+p.nx*off,y,p.z+p.nz*off],s:[p.nx,0,p.nz],u:[0,1,0]}),at=(p,d,y)=>[p.x+p.nx*d,y,p.z+p.nz*d];
const side=r=>r.reduce((a,p)=>a+p.x,0)>0?1:0;

/* ==========================================================================
   SOL — une seule matière, plusieurs ambiances (boutique) : pelouses, parquet, glace, néon…
   ========================================================================== */
export const SOLS={rayures:0,damier:1,cercles:2,diagonale:3,parquet:4,glace:5,neon:6,sable:7,lave:8,galaxie:9,marbre:10,metal:11,losanges:12,vagues:13,etoiles:14,carreaux:15};
export function solMat(SU,D,TEAM,logo){const m=new THREE.MeshLambertMaterial({polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});m.defines={WLM:1,WLMB:1};const f=v=>v.toFixed(3);
  const U={uK:{value:0},uCA:{value:new THREE.Color('#46682d')},uCB:{value:new THREE.Color('#395724')},uCL:{value:new THREE.Color(.68,.70,.66)},uGl:{value:0},uLe:{value:0},uT0:{value:TEAM[0]},uT1:{value:TEAM[1]},uLg:{value:logo}};
  hook(m,'sol',sh=>{Object.assign(sh.uniforms,SU,U);
    sh.vertexShader=rep(sh.vertexShader,'#include <common>','#include <common>\nvarying vec2 vL;');sh.vertexShader=rep(sh.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvL=position.xz;');
    sh.fragmentShader=rep(sh.fragmentShader,'void main() {',`precision highp sampler2DArray;uniform sampler2DArray uSA;uniform sampler2D uGr,uLg;uniform vec3 uT0,uT1,uCA,uCB,uCL;uniform float uK,uGl,uLe;varying vec2 vL;float pH;vec3 sR;
${GLSL_BUMP}${GLSL_SKY}
float rbox(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float LN(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float tri(float x){return abs(fract(x)-.5)*2.;}
/* motif de tonte : 0..1 */
float mow(vec2 p,float a){float st;
 if(uK<.5)st=smoothstep(.5-a*.1,.5+a*.1,tri(p.x/20.));
 else if(uK<1.5){float x=smoothstep(.5-a*.1,.5+a*.1,tri(p.x/22.)),y=smoothstep(.5-a*.1,.5+a*.1,tri(p.y/22.));st=x+y-2.*x*y;}
 else if(uK<2.5)st=smoothstep(.5-a*.12,.5+a*.12,tri(length(p)/18.));
 else if(uK<3.5)st=smoothstep(.5-a*.1,.5+a*.1,tri((p.x+p.y*.8)/24.));
 else if(uK<12.5){vec2 q=vec2(p.x+p.y,p.x-p.y)/30.;float x=smoothstep(.5-a*.08,.5+a*.08,tri(q.x)),y=smoothstep(.5-a*.08,.5+a*.08,tri(q.y));st=x+y-2.*x*y;}
 else if(uK<13.5)st=smoothstep(.5-a*.1,.5+a*.1,tri((p.x+sin(p.y*.13)*7.)/22.));
 else{float r=length(p),t=atan(p.y,p.x);st=smoothstep(.5-.02*a,.5+.02*a,tri(t/6.28318*12.+.25*step(.5,fract(r/44.))));}
 return st;}
void main() {`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <map_fragment>',`
{vec2 p=vL;float dist=distance(uCam,vWPos),a=max(fwidth(p.x),fwidth(p.y))*.8+.004,far=smoothstep(12.,60.,dist);vec4 g=texture2D(uGr,p*.031),g2=texture2D(uGr,p*.17+.3);sR=vec3(0.);
 float ax=abs(p.x),az=abs(p.y);vec3 tm=p.x<0.?uT0:uT1,c;float glo=uGl,emi=uLe;bool herbe=uK<3.5||(uK>11.5&&uK<14.5);
 if(herbe){vec3 t0=texture(uSA,vec3(p*.52,13.)).rgb,t1=texture(uSA,vec3(p.yx*.13+.4,13.)).rgb;c=mix(t0,t1,.18+.42*far)*vec3(18.02,9.32,52.08);pH=dot(t0,vec3(3.));
  float st=mow(p,a),vx=clamp((uCam.x-vWPos.x)/max(dist,1.),-1.,1.);c*=mix(uCB,uCA,st)*(1.+.10*vx*(st*2.-1.));c*=.84+.30*g.r;
  float wr=smoothstep(.22,.55,g2.a+.25*g2.b);c=mix(c,vec3(.115,.130,.045),(1.-wr)*.11*(1.-far*.6));}
 else if(uK<4.5){/* parquet : lames décalées, veines, vernis */
  float pw=.30,yy=p.y/pw,ry=floor(yy),xx=p.x/5.2+h2(vec2(ry,3.))*7.,rx=floor(xx);vec3 w=texture(uSA,vec3(vec2(p.x*.22+h2(vec2(rx,ry))*9.,p.y*.55),9.)).rgb*vec3(3.62,5.02,7.91);w=mix(vec3(dot(w,vec3(.333))),w,.6);float tn=h2(vec2(rx,ry+7.));
  c=w*mix(uCB,uCA,.55+.45*tn);float jt=max(LN(fract(yy)-.0,.015,fwidth(yy)),LN(fract(xx),.004,fwidth(xx)));c*=1.-.34*jt*(1.-smoothstep(8.,34.,dist));pH=1.;
  float key=step(rbox(vec2(ax-${f(D.L-24)},p.y),vec2(24.,22.),1.),0.);c=mix(c,tm*(.55+.25*g2.r),key*.82);float cc=step(length(p),20.);c=mix(c,mix(uT0,uT1,smoothstep(-.4,.4,p.x))*(.40+.2*g2.r),cc*.75);float bd=step(0.,rbox(p,vec2(${f(D.L-9)},${f(D.W-9)}),14.));c=mix(c,vec3(.018,.022,.034)*(1.+g2.r),bd*.9);}
 else if(uK<5.5){float s1=smoothstep(.62,.66,texture2D(uGr,p*vec2(.012,.05)).g),s2=smoothstep(.60,.63,texture2D(uGr,p.yx*vec2(.014,.06)+.4).b);c=mix(uCB,uCA,.35+.65*g.r)*.80;c+=vec3(.10,.12,.14)*(s1+s2)*.35*(1.-far*.5);c*=.94+.08*g2.g;pH=1.;}
 else if(uK<6.5){vec2 q=p/6.;vec2 e=abs(fract(q+.5)-.5)*6.;float ln=1.-smoothstep(.05,.05+a,min(e.x,e.y));float w=.5+.5*sin(length(p)*.16-uTime*2.2);c=uCB*(.6+.6*g.r)*.10;totalEmissiveRadiance+=uCA*ln*(.10+.55*w*w)*(1.-.45*far);pH=1.;}
 else if(uK<7.5){float wv=.5+.5*sin((p.x+g.r*9.+p.y*.35)*1.4);c=mix(uCB,uCA,.35*wv*(1.-far)+.3*far+.65*g.r)*.86;c*=.86+.28*g2.g;pH=wv*.5+g2.r;}
 else if(uK<8.5){float n=g.r*.6+texture2D(uGr,p*.09+vec2(uTime*.004,0.)).g*.4;float cr=smoothstep(.055,.0,abs(n-.5))+.35*smoothstep(.16,.0,abs(n-.5));c=vec3(.030,.024,.022)*(.6+g2.r);pH=n;totalEmissiveRadiance+=uCA*cr*(.55+.35*sin(uTime*1.3+p.x*.08+p.y*.1));}
 else if(uK<9.5){float n=texture2D(uGr,p*.006+vec2(uTime*.0012,0.)).r,n2=texture2D(uGr,p*.011-vec2(0.,uTime*.0010)).g;c=vec3(.010,.010,.026);vec3 nb=mix(uCA,uCB,n2)*smoothstep(.35,.85,n)*.42;vec2 q=p*.62;vec2 id=floor(q);float st=step(.955,h2(id))*smoothstep(.16,.0,length(fract(q)-.5-.25*(vec2(h2(id+3.),h2(id+9.))-.5)));totalEmissiveRadiance+=nb+vec3(1.4)*st*(.5+.5*sin(uTime*3.+h2(id+1.)*40.))*(1.-far*.6);pH=1.;}
 else if(uK<10.5){vec2 q=p/7.;vec2 id=floor(q);float ck=mod(id.x+id.y,2.);c=texture(uSA,vec3(p*.12+h2(id)*4.,11.)).rgb*vec3(1.51,1.54,1.61)*mix(uCB,uCA,ck);vec2 e=abs(fract(q)-.5)*7.;c*=1.-.35*(1.-smoothstep(3.40,3.47,max(e.x,e.y))-1.)*-1.;pH=1.;}
 else if(uK<11.5){vec2 q=p/8.;vec2 id=floor(q);vec2 e=abs(fract(q)-.5)*8.;c=texture(uSA,vec3(p*.2,4.)).rgb*1.28*mix(uCB,uCA,h2(id));float ed=smoothstep(3.90,3.97,max(e.x,e.y));c*=1.-.6*ed;float bl=length(abs(e)-3.55);c*=1.-.5*smoothstep(.11,.08,bl);totalEmissiveRadiance+=uCA*ed*uLe*.6;pH=1.;}
 else{vec2 q=p/9.;vec2 id=floor(q);float ck=mod(id.x+id.y,2.);c=mix(uCB,uCA,ck)*(.72+.35*g.r);pH=1.;}
 if(uK<3.5||uK>4.5){c=mix(c,tm*dot(c,vec3(.6,1.2,.4))*1.25,.05*smoothstep(8.,${f(D.L-20)},ax)+.15*smoothstep(${f(D.L-20)},${f(D.L)},ax));}
 /* lignes peintes */
 float ins=step(rbox(p,vec2(${f(D.L-D.RF*.6)},${f(D.W-D.RF*.6)}),${f(D.RC-D.RF*.6)}),.15),lw=.20;
 float l=LN(rbox(p,vec2(${f(D.L-D.RF*.6)},${f(D.W-D.RF*.6)}),${f(D.RC-D.RF*.6)}),lw,a);
 l=max(l,LN(p.x,lw,a)*ins);l=max(l,LN(length(p)-20.,lw,a));l=max(l,1.-smoothstep(1.1-a,1.1+a,length(p)));
 float bx=max(-(ax-${f(D.L-27)}),az-30.);l=max(l,LN(bx,lw,a)*step(ax,${f(D.L)}));float b2=max(-(ax-${f(D.L-12)}),az-19.);l=max(l,LN(b2,lw,a)*step(ax,${f(D.L)}));l=max(l,1.-smoothstep(.55-a,.55+a,length(vec2(ax-${f(D.L-19)},az))));
 l=max(l,LN(length(vec2(ax-${f(D.L-27)},az))-13.,lw,a)*step(ax,${f(D.L-27)}));l=max(l,LN(length(vec2(ax-${f(D.L-D.RF*.6)},az-${f(D.W-D.RF*.6)})+vec2(${f(D.RC*.45)})) -4.,lw,a)*ins*0.);
 l*=herbe?mix(.72,1.,smoothstep(.10,.42,g2.a)):1.;
 vec2 q=vec2(p.x/66.+.5,(az-40.)/16.+.5);if(p.y>0.)q.x=1.-q.x;float lg=(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.)?texture2D(uLg,q).a:0.;
 {vec2 r=vec2(p.x/30.+.5,.5-p.y/7.5);if(uCam.z<vWPos.z-p.y)r=1.-r;float l2=(r.x>0.&&r.x<1.&&r.y>0.&&r.y<1.)?texture2D(uLg,r).a:0.;lg=max(lg*(herbe?.32:.55),l2*(herbe?.34:.9));}
 l=max(l,lg);c=mix(c,uCL*(herbe?.72+.36*pH:1.),l*.92);totalEmissiveRadiance+=uCL*l*uLe*.55;
 /* sol des buts aux couleurs de l'équipe */
 if(ax>${f(D.L-.35)}&&az<${f(D.GW)}){vec2 h=p*1.0;float gd=max(LN(fract(h.x)-.5,.02,a),LN(fract(h.y)-.5,.02,a));c=mix(vec3(.035,.038,.045)*(.8+.5*g2.r),tm*.55,.35+.35*gd);float gl=LN(ax-${f(D.L)},.30,a);c=mix(c,vec3(.8),gl);totalEmissiveRadiance+=tm*(gl*.5+.05+gd*.10);glo=.25;}
 if(glo>.02){vec3 V=normalize(uCam-vWPos);float F=.09+.91*pow(max(1.-max(V.y,0.),0.),4.);vec3 nn=normalize(vec3((g2.r-.5)*.02,1.,(g2.g-.5)*.02));sR=skyAt(reflect(-V,nn),1.2+3.*(1.-glo))*F*glo;}
 diffuseColor.rgb=c;}`);
    sh.fragmentShader=rep(sh.fragmentShader,'#include <normal_fragment_maps>','normal=bumpN(-vViewPosition,normal,pH,.012);');
    sh.fragmentShader=rep(sh.fragmentShader,'#include <aomap_fragment>','reflectedLight.directDiffuse+=sR*mix(.5,1.,gAO);')});
  m.U=U;return m}
/* applique une ambiance de sol : [type, couleur A, couleur B, lignes, brillance, lumière] */
export function setSol(m,s){const U=m.U;U.uK.value=s[0];U.uCA.value.set(s[1]);U.uCB.value.set(s[2]);U.uCL.value.set(s[3]);U.uGl.value=s[4]||0;U.uLe.value=s[5]||0}

/* ==========================================================================
   CONSTRUCTION
   ========================================================================== */
export function buildArenes({SURF,stM,scene,TEAM,TEAMC,STADIUMS,D,glowSet,hash,shadowOnly,board,lateTex}){
  const {L,W,RC,GW,GH,GD,WALLH,RF,GATE,GATEH}=D,out={bake:[],proxies:[],sols:[]},tc=TEAM.map(c=>'#'+c.clone().getHexString()),tcd=TEAM.map(c=>'#'+c.clone().multiplyScalar(.30).getHexString());
  const gGate=g=>(x,z)=>Math.abs(x)<g&&Math.abs(z)>W-3,gGoal=g=>(x,z)=>Math.abs(z)<g&&Math.abs(x)>L-3,gap=(g,b)=>(x,z)=>gGate(g)(x,z)||gGoal(b)(x,z);
  const cvT=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),t=new THREE.CanvasTexture(c),d=()=>{x.clearRect(0,0,w,h);f(x,w,h);t.needsUpdate=true};d();if(document.fonts)document.fonts.load('40px "Russo One"').then(d).catch(()=>{});t.anisotropy=4;t.redraw=d;return t};
  const logo=cvT(1024,256,(x,w,h)=>{x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';x.font='150px "Russo One",Impact,sans-serif';x.fillText('TURBO ISLANDS',w/2,h/2,1000)});
  const rib=cvT(2048,128,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.textBaseline='middle';x.font='84px "Russo One",Impact,sans-serif';const T=['TURBO ISLANDS','★','BOOST','★','ALLEZ !','★','GOAL','★'];let p=30;const ws=T.map(t=>x.measureText(t).width),sp=(w-ws.reduce((a,b)=>a+b,0))/T.length;T.forEach((t,i)=>{x.fillText(t,p,h/2+6);p+=ws[i]+sp})});rib.wrapS=THREE.RepeatWrapping;
  const solM=solMat(SURF.U,D,TEAM,logo),wallM=wallMat(SURF.U,TEAM,RF*Math.PI/2),glM=glassMat(TEAM),netM=netMat(TEAM),scM=screenMat(rib,TEAM),cTex=loadCrowd(),crM=crowdMat(TEAM,cTex),crF=crowdMat(TEAM,cTex,{far:true});
  out.solM=solM;out.jump=[crM.uniforms.uJump,crF.uniforms.uJump];out.jumpTeam=[crM.uniforms.uJT,crF.uniforms.uJT];
  const pitchG=new THREE.PlaneGeometry(2*(L+GD)+1,2*W+.6,14,9).rotateX(-Math.PI/2);
  const mk=(g,m,p,o={})=>{const q=new THREE.Mesh(g,m);Object.assign(q,o);q.matrixAutoUpdate=false;q.updateMatrix();p.add(q);return q};
  const R10=ring(D,{bx:[0,GATE,17,20],bz:[GW,15.4],ds:11,na:8}),RW=ring(D,{bx:[0,GATE],bz:[GW],ds:7,na:12}),RC1=ring(D,{bx:[0,16],bz:[15.4],ds:18.6,na:9});

  /* ---------- parois, vitres, buts (communs aux deux familles) ---------- */
  function parois(sb,g){const wb=new Band(),gb=new Band(),db=new Band();const PR=[];for(let k=0;k<=9;k++){const f=k/9*Math.PI/2;PR.push([RF-RF*Math.sin(f),RF-RF*Math.cos(f),f*RF])}
    const pt=(run,q,y)=>run.map(p=>[p.x-p.nx*q,y,p.z-p.nz*q]),U=r=>r.map(p=>p.u),panel=(b,run,t)=>{for(let k=0;k<9;k++)b.strip(pt(run,PR[k][0],PR[k][1]),pt(run,PR[k+1][0],PR[k+1][1]),U(run),PR[k][2],PR[k+1][2],t)};
    const main=cut(RW,gap(GATE,GW));for(const run of main){const t=side(run);panel(wb,run,t);gb.strip(pt(run,0,RF),pt(run,0,WALLH),U(run),0,WALLH-RF,t);
      const F=run.map(p=>fr(p));sb.m('metal','#3a4048',{gl:.6,mt:.5});sb.sweep([[-.10,RF-.10],[.26,RF-.10],[.26,RF+.16],[-.10,RF+.16]],F,{closed:true});sb.m('uni',tc[t],{em:.42});sb.sweep([[-.105,RF-.02],[-.15,RF+.03],[-.105,RF+.08]],F,{flip:true});}
    /* portes des entrées : panneaux courbes fermés pendant le match */
    for(const run of cut(RW,(x,z)=>!gGate(GATE)(x,z)))for(const h of (run.length>2?[run.slice(0,run.findIndex(p=>Math.abs(p.x)<1e-6)+1),run.slice(run.findIndex(p=>Math.abs(p.x)<1e-6))]:[run])){const t=side(h);panel(db,h,t);db.strip(pt(h,0,RF),pt(h,0,GATEH),U(h),RF*Math.PI/2,RF*Math.PI/2+GATEH-RF,t);gb.strip(pt(h,0,GATEH),pt(h,0,WALLH),U(h),GATEH-RF,WALLH-RF,t)}
    for(const run of cut(RW,(x,z)=>!gGoal(GW)(x,z))){const t=side(run);gb.strip(pt(run,0,GH),pt(run,0,WALLH),U(run),GH-RF,WALLH-RF,t)}
    /* lisse haute continue, montants */
    for(const h of halves(RW)){const t=side(h),F=h.map(p=>fr(p));sb.m('metal','#3a4048',{gl:.6,mt:.5});sb.sweep([[-.16,WALLH-.10],[.30,WALLH-.10],[.30,WALLH+.34],[-.16,WALLH+.34]],F,{closed:true});sb.m('uni',tc[t],{em:.42});sb.sweep([[-.17,WALLH+.02],[-.24,WALLH+.12],[-.17,WALLH+.22]],F,{flip:true})}
    for(const run of main)for(let i=0;i<run.length;i+=2){const p=run[i],t=side(run),a=Math.atan2(p.nx,p.nz);sb.m('metal','#4a515a',{gl:.55,mt:.5});sb.box(p.x+p.nx*.16,RF,p.z+p.nz*.16,.20,WALLH-RF,.34,{ry:a,b:.03,f:'xXzZ'});sb.m('uni',tc[t],{em:.16});sb.box(p.x-p.nx*.02,RF+.3,p.z-p.nz*.02,.05,WALLH-RF-.6,.02,{ry:a,f:'z'})}
    const smooth=g=>{const P=g.attributes.position,N=g.attributes.normal,mp=new Map();for(let i=0;i<P.count;i++){const k=Math.round(P.getX(i)*50)+','+Math.round(P.getY(i)*50)+','+Math.round(P.getZ(i)*50);let e=mp.get(k);if(!e)mp.set(k,e=[0,0,0,[]]);e[0]+=N.getX(i);e[1]+=N.getY(i);e[2]+=N.getZ(i);e[3].push(i)}for(const e of mp.values()){const l=Math.hypot(e[0],e[1],e[2])||1;for(const i of e[3])N.setXYZ(i,e[0]/l,e[1]/l,e[2]/l)}return g};
    const w=mk(smooth(wb.geo(true)),wallM,g,{receiveShadow:true}),d=mk(smooth(db.geo(true)),wallM,g,{receiveShadow:true}),q=mk(gb.geo(),glM,g,{renderOrder:4});g.doors=d;return [w,d]}
  function buts(sb,g){const nb=new Band();for(const t of [0,1]){const s=t?1:-1,x0=s*L,x1=s*(L+GD);const fp=[],rr=1.4;fp.push([x0,0,-GW]);fp.push([x0,GH-rr,-GW]);for(let k=1;k<=5;k++){const a=k/5*Math.PI/2;fp.push([x0,GH-rr+rr*Math.sin(a),-GW+rr*(1-Math.cos(a))])}for(let k=0;k<=5;k++){const a=k/5*Math.PI/2;fp.push([x0,GH-rr+rr*Math.cos(a),GW-rr+rr*Math.sin(a)])}fp.push([x0,0,GW]);
      sb.m('metal','#eef0f2',{gl:.7,mt:.15});sb.tube(fp,.50,12);sb.m('uni',tc[t],{em:.50});sb.tube(fp.map(p=>[p[0]-s*.44,p[1],p[2]]),.14,6);sb.m('metal','#2b3038',{gl:.6,mt:.6});for(const z of [-GW,GW])sb.cyl(x0,0,z,.90,.75,.6,16,{ao0:.5});for(const z of [-GW+3.2,-GW/3,GW/3,GW-3.2])sb.tube([[x0,GH,z-.45],[x0,GH,z+.45]],.57,12);
      sb.m('metal','#4a5058',{gl:.5,mt:.5});for(const z of [-GW,GW]){sb.tube([[x1,0,z],[x1,GH,z]],.17,8);sb.tube([[x0,GH,z],[x1,GH,z]],.13,8);sb.tube([[x0+s*GD*.5,0,z],[x0+s*GD*.5,GH,z]],.10,6)}sb.tube([[x1,GH,-GW],[x1,GH,GW]],.15,8);sb.tube([[x1,.08,-GW],[x1,.08,GW]],.12,6);for(const z of [-GW/3,GW/3])sb.tube([[x1,0,z],[x1,GH,z]],.12,6);
      const G=(P,nu,nv,uL,vL)=>{for(let i=0;i<nu;i++){const A=[],B=[],U=[];for(let j=0;j<=nv;j++){A.push(P(i/nu,j/nv));B.push(P((i+1)/nu,j/nv));U.push(j/nv*vL)}nb.strip(A,B,U,i/nu*uL,(i+1)/nu*uL,t)}},bow=a=>Math.sin(a*Math.PI);
      G((a,b)=>[x1+s*.4*bow(a)*bow(b*3%1),a*GH,lerp(-GW,GW,b)],5,12,GH,2*GW);G((a,b)=>[lerp(x0,x1,b),GH-.55*bow(a)*bow(b),lerp(-GW,GW,a)],8,6,2*GW,GD);for(const z of [-1,1])G((a,b)=>[lerp(x0,x1,b),a*GH,z*(GW+.3*bow(a)*bow(b))],5,6,GH,GD)}
    mk(nb.geo(),netM,g,{renderOrder:3})}

  /* ---------- gradins en béton + rangées de sièges ---------- */
  const prof=T=>{const P=[];for(let r=0;r<T.n;r++){P.push([T.d+r*T.dd,T.y+(r-1)*T.dh]);P.push([T.d+r*T.dd,T.y+r*T.dh])}P.push([T.d+T.n*T.dd,T.y+(T.n-1)*T.dh]);return P};
  const capPoly=(s2,poly,p,flip)=>{const tri=THREE.ShapeUtils.triangulateShape(poly.map(q=>new THREE.Vector2(q[0],q[1])),[]),n=[-p.nz*(flip?-1:1),0,p.nx*(flip?-1:1)],id=poly.map(q=>s2.v(at(p,q[0],q[1]),n,q[0]/s2.sc,q[1]/s2.sc,.9));for(const f of tri){const a=poly[f[0]],b=poly[f[1]],c=poly[f[2]],cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if((cr>0)!==flip)s2.tri(id[f[0]],id[f[1]],id[f[2]]);else s2.tri(id[f[0]],id[f[2]],id[f[1]])}};
  function gradins(sb,T,runs,{sol='#8d9094',siege=tcd,marche='#c9cbcc',bl=null}={}){for(const run of runs){const t=side(run),F=run.map(p=>fr(p));sb.m('beton',sol);sb.sweep(prof(T),F,{flip:true,aof:(i,j)=>j%2===0?.55:1});
      sb.m('uni',siege[t],{gl:.25});for(let r=0;r<T.n;r++)sb.sweep([[T.d+r*T.dd-.02,T.y+(r-1)*T.dh+.10],[T.d+r*T.dd-.02,T.y+r*T.dh+.02],[T.d+r*T.dd+.16,T.y+r*T.dh+.02]],F,{flip:true,aof:(i,j)=>j?1:.6})}
    /* escaliers entre les blocs */
    if(bl){sb.m('beton',marche);for(const b of bl){const p=b.pts[0],tx=-p.nz,tz=p.nx;for(let r=0;r<T.n;r++){const d0=T.d+r*T.dd,y1=T.y+r*T.dh,y0=y1-T.dh,q=(e,d,y)=>[p.x+p.nx*d+tx*e,y,p.z+p.nz*d+tz*e];sb.quad(q(.55,d0-.05,y0+.03),q(-.55,d0-.05,y0+.03),q(-.55,d0-.05,y1+.03),q(.55,d0-.05,y1+.03),{ao:[.7,.7,1,1]});sb.quad(q(.55,d0-.05,y1+.03),q(-.55,d0-.05,y1+.03),q(-.55,d0+T.dd,y1+.03),q(.55,d0+T.dd,y1+.03),{})}}}}
  function foule(cw,T,runs,sec0){let sec=sec0;for(const run of runs)for(const b of blocs(run)){sec++;for(let r=0;r<T.n;r++){const d=T.d+r*T.dd+.34,len=b.arc?b.l*(RC+d)/RC:b.l;cw.row(b.pts,d,T.y+r*T.dh,sec,Math.max(5,Math.round(len/.62)),r+T.y,side(run))}}return sec}
  const lowRuns=P=>cut(P,gap(16,15.4)),lowPoly=[[BAS.d,5.8],...prof(BAS).slice(1),[14.6,BAS.y+(BAS.n-1)*BAS.dh],[14.6,5.8]];
  /* loges vitrées et rubans d'écrans, dessous de l'étage */
  function loges(sb,sc,{mur='#9a9ea3',nez='#1c2025',y1=HAUT.y+.75}={}){for(const h of halves(R10)){const t=side(h),F=h.map(p=>fr(p));const yb=BAS.y+(BAS.n-1)*BAS.dh;
      sb.m('beton',mur);sb.sweep([[14.2,yb],[14.6,yb],[14.6,15.1]],F,{flip:true,aof:(i,j)=>[.7,.55,1][j]});sb.m('metal','#2b3037',{gl:.5,mt:.4});sb.sweep([[14.6,18.3],[14.6,18.75],[12.1,18.9]],F,{flip:true,aof:(i,j)=>[.7,.6,.8][j]});
      sb.m('uni',tc[t],{em:.36});sb.sweep([[14.55,14.86],[14.50,14.95],[14.55,15.04]],F,{flip:true});sb.m('uni','#fff1d6',{em:.55});sb.sweep([[14.1,18.76],[13.7,18.77]],F,{flip:true});
      let u=0;for(let i=0;i<h.length-1;i++){const a=h[i],b=h[i+1],w=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(w*(a.nx===b.nx?1:1.6)/3));sb.m('verre','#ffffff',{gl:1});sb.quad(at(a,14.62,15.1),at(b,14.62,15.1),at(b,14.62,18.3),at(a,14.62,18.3),{uv:[[u,410],[u+n,410],[u+n,411],[u,411]].map(q=>[q[0]+t*70,q[1]])});u+=n;sb.m('metal','#2b3037',{gl:.5,mt:.4});const an=Math.atan2(a.nx,a.nz);sb.box(a.x+a.nx*14.5,15.1,a.z+a.nz*14.5,.16,3.2,.22,{ry:an,f:'xXz'})}
      sb.m('metal',nez,{gl:.5,mt:.3});sb.sweep([[12.1,18.9],[12.0,18.95],[12.0,19.05]],F,{flip:true});sb.sweep([[12.0,y1-.12],[12.0,y1],[12.2,y1],[12.2,HAUT.y-.74],[13.0,HAUT.y-.74]],F,{flip:true});sb.m('metal','#c9ced3',{gl:.8,mt:.8});sb.tube(h.map(p=>at(p,12.1,y1+.55)),.045,4);
      sc.strip(h.map(p=>at(p,11.97,19.05)),h.map(p=>at(p,11.97,y1-.12)),h.map(p=>p.u*1.12),0,1,t)}}
  /* couloirs d'entrée : du parvis jusqu'au terrain */
  function couloirs(sb,sc,dOut,{mur='#24282e',plaf='#15181c'}={}){for(const s of [-1,1]){const P=(x,d,y)=>[x,y,s*(W+d)],n=8;for(const e of [-1,1]){const x=e*GATE;for(let k=0;k<n;k++){const a=lerp(.3,dOut,k/n),b=lerp(.3,dOut,(k+1)/n);sb.m('metal',mur,{gl:.35,mt:.2});const q=[P(x,a,0),P(x,b,0),P(x,b,GATEH),P(x,a,GATEH)];if(e*s>0)sb.quad(q[0],q[1],q[2],q[3],{ao:[.6,.6,.9,.9]});else sb.quad(q[1],q[0],q[3],q[2],{ao:[.6,.6,.9,.9]});
            sb.m('metal','#4a525b',{gl:.5,mt:.4});sb.box(x-e*.12,0,s*(W+a),.24,GATEH,.5,{f:'xXzZ'})}
          for(const [y,h2] of [[1.1,.16],[6.0,.10],[10.8,.16]]){sb.m('uni',y>5&&y<7?'#ffffff':'#46e0ff',{em:.42});sb.box(x-e*.26,y,s*(W+dOut/2+.15),.05,h2,dOut-.6,{f:e>0?'x':'X'})}
          /* panneaux d'affichage le long du couloir */
          const A=[],B=[],U=[];for(const q of [0,1]){const d=e*s>0?(q?dOut-3:3):(q?3:dOut-3);A.push(P(x-e*.20,d,2.6));B.push(P(x-e*.20,d,5.4));U.push(q*(dOut-6)*.68)}sc.strip(A,B,U,0,1,e>0?1:0)}
        sb.m('metal',plaf,{gl:.4,mt:.3});for(let k=0;k<n;k++){const a=lerp(.3,dOut,k/n),b=lerp(.3,dOut,(k+1)/n);const q=[P(-GATE,a,GATEH),P(GATE,a,GATEH),P(GATE,b,GATEH),P(-GATE,b,GATEH)];if(s>0)sb.quad(q[0],q[1],q[2],q[3],{ao:[.7,.7,.7,.7]});else sb.quad(q[3],q[2],q[1],q[0],{ao:[.7,.7,.7,.7]});sb.m('uni','#f4f8ff',{em:.75});sb.box(0,GATEH-.10,s*(W+(a+b)/2),18,.08,.35,{f:'y'});sb.m('metal',plaf,{gl:.4,mt:.3})}
        /* sol du couloir */
        sb.m('goudron','#23262b',{gl:.3});for(let k=0;k<n;k++){const a=lerp(0,dOut+.6,k/n),b=lerp(0,dOut+.6,(k+1)/n);const q=[P(-GATE,a,.035),P(GATE,a,.035),P(GATE,b,.035),P(-GATE,b,.035)];if(s<0)sb.quad(q[0],q[1],q[2],q[3],{ao:[.8,.8,.8,.8]});else sb.quad(q[3],q[2],q[1],q[0],{ao:[.8,.8,.8,.8]})}
        sb.m('uni','#46e0ff',{em:.34});for(const x of [-12.6,12.6])sb.box(x,.04,s*(W+dOut/2),.22,.03,dOut-1,{f:'Y'});for(let k=0;k<5;k++){const d=dOut-3-k*4.4;for(const e of [-1,1]){const q=[P(0,d,.05),P(e*3.4,d+2.2,.05),P(e*3.4,d+3.1,.05),P(0,d+.9,.05)];if(e*s>0)sb.quad(q[3],q[2],q[1],q[0],{});else sb.quad(q[0],q[1],q[2],q[3],{})}}
        /* dalle au-dessus du couloir, avec le nom du stade tourné vers le terrain */
        sb.m('beton','#7f8388');sb.box(0,GATEH+.05,s*(W+8.2),32.2,.9,12.6,{f:'xXYyzZ'});sb.m('metal','#1b1f24',{gl:.5,mt:.3});sb.box(0,GATEH+.1,s*(W+1.6),32,3.3,.5,{b:.06,f:'xXYzZ'});}}
  const nameTex=cvT(2048,256,()=>{}),nameM=new THREE.MeshBasicMaterial({map:nameTex,color:new THREE.Color(1.5,1.5,1.5),fog:true});nameTex.encoding=THREE.sRGBEncoding;
  out.setName=(n,sub)=>{const c=nameTex.image,x=c.getContext('2d'),d=()=>{x.fillStyle='#070a10';x.fillRect(0,0,2048,256);const g=x.createLinearGradient(0,0,2048,0);g.addColorStop(0,'#ff7a1a');g.addColorStop(.5,'#ffffff');g.addColorStop(1,'#1f8bff');x.fillStyle=g;x.fillRect(0,0,2048,10);x.fillRect(0,246,2048,10);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#fff';x.font='130px "Russo One",Impact,sans-serif';x.fillText(n.toUpperCase(),1024,108,1900);x.fillStyle='#8fe3ff';x.font='58px "Russo One",Impact,sans-serif';x.fillText(sub.toUpperCase(),1024,208,1900);nameTex.needsUpdate=true};d();if(document.fonts)document.fonts.load('40px "Russo One"').then(d).catch(()=>{})};
  const planche=(P,U,I,c,ux,w,h,nrm,tilt=0)=>{/* panneau texturé centré en c, axe horizontal ux, incliné */const b=P.length/3,up=[nrm[0]*tilt,Math.sqrt(1-tilt*tilt),nrm[2]*tilt];for(const [u,v] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]]){P.push(c[0]+ux[0]*u*w+up[0]*v*h,c[1]+up[1]*v*h,c[2]+ux[2]*u*w+up[2]*v*h);U.push(u+.5,v+.5)}I.push(b,b+1,b+2,b,b+2,b+3)};
  const panG=(L0)=>{const P=[],U=[],I=[];for(const q of L0)planche(P,U,I,...q);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);g.computeBoundingSphere();return g};
  /* grands murs d'écrans derrière les buts */
  function mursButs(sb,sc){for(const t of [0,1]){const s=t?1:-1,x=s*(L+14.35),A=[],B=[],U=[];for(const q of [-1,1]){A.push([x,10.9,q*s*15]);B.push([x,18.4,q*s*15]);U.push((q+1)*15*.26)}sc.strip(A,B,U,0,1,t);sb.m('metal','#14171b',{gl:.5,mt:.4});sb.box(x+s*.35,10.6,0,.5,8.1,30.8,{b:.08,f:'xXYyzZ'});sb.m('beton','#6d7176');sb.box(s*(L+7.4),10.35,0,13.6,.5,30.8,{f:'xXYyzZ'});sb.m('uni',tc[t],{em:.45});sb.box(s*(L+.62),10.42,0,.06,.32,30,{f:s>0?'x':'X'});
      for(const e of [-1,1]){sb.m('metal','#23272d',{gl:.4,mt:.3});sb.box(s*(L+7.4),0,e*15.1,13.8,10.4,.5,{f:'zZ'})}sb.box(s*(L+14.6),0,0,.4,10.4,30.4,{f:s>0?'x':'X'})}}
  /* coupole : du périmètre jusqu'au sommet, surface intérieure ou extérieure */
  const cpt=(p,s,d0,y0,H)=>{const k=Math.cos(s*Math.PI/2),q=at(p,d0,0);return [q[0]*k,y0+H*Math.sin(s*Math.PI/2),q[2]*k]};
  function coupole(sb,P,d0,y0,H,nr,s0,s1,ext,ao=()=>1){const n=P.length,b=sb.n,e=.02,sub=(a,c)=>[a[0]-c[0],a[1]-c[1],a[2]-c[2]];for(let j=0;j<=nr;j++)for(let i=0;i<n;i++){const s=lerp(s0,s1,j/nr),a=cpt(P[i],s,d0,y0,H),u=sub(cpt(P[i<n-1?i+1:1],Math.min(s,.98),d0,y0,H),cpt(P[i?i-1:n-2],Math.min(s,.98),d0,y0,H)),v=sub(cpt(P[i],Math.min(s+e,1),d0,y0,H),cpt(P[i],s-e,d0,y0,H));let N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=(Math.hypot(...N)||1)*(ext?-1:1);N=N.map(q=>q/l);sb.v(a,N,P[i].u/sb.sc,s*90/sb.sc,ao(s))}
    for(let j=0;j<nr;j++)for(let i=0;i<n-1;i++){const p=b+j*n+i,q=p+1,r=p+n+1,t=p+n;if(ext)sb.I.push(p,r,q,p,t,r);else sb.I.push(p,q,r,p,r,t)}}
  const cu=(pts,n)=>new THREE.CatmullRomCurve3(pts.map(q=>new THREE.Vector3(...q))).getPoints(n).map(v=>v.toArray());
  /* portiques d'entrée extérieurs + enseigne */
  function portiques(sb,d,sg,{c='#eef1f4',led='#46e0ff'}={}){for(const s of [-1,1]){const z=s*(W+d);sb.m('metal',c,{gl:.55,mt:.15});for(const e of [-1,1]){sb.box(e*15.9,0,z,3.6,18.6,6.4,{b:.35,f:'xXYzZ',aob:.6});sb.m('uni',led,{em:.42});sb.box(e*14.08,.8,z,.06,16.6,.5,{f:e>0?'x':'X'});sb.box(e*15.9,.8,z+s*3.22,.42,16.8,.05,{f:s>0?'Z':'z'});sb.m('metal',c,{gl:.55,mt:.15})}
        sb.box(0,GATEH,z,28.4,6.6,6.4,{b:.35,f:'xXYyzZ'});sb.m('metal','#12161b',{gl:.6,mt:.3});sb.box(0,GATEH+.75,z+s*3.12,27,4.9,.30,{b:.05,f:'xXYyzZ'});sb.m('uni',led,{em:.45});sb.box(0,GATEH-.02,z,27.6,.06,.5,{f:'y'});sg.push([[0,GATEH+3.2,z+s*3.30],[s,0,0],26,3.25,[0,0,s]])}}
  /* façade basse vitrée commune */
  function hallVitre(sb,runs,{d=28.6,y1=6.6,c='#2b3138'}={}){for(const run of runs){const t=side(run),F=run.map(p=>fr(p));sb.m('beton','#8a8883');sb.sweep([[d+.5,0],[d+.5,.45],[d,.5]],F,{flip:false,aof:(i,j)=>[.5,1,1][j]});let u=0;for(let i=0;i<run.length-1;i++){const a=run[i],b=run[i+1],w=Math.hypot(b.x-a.x,b.z-a.z)*(a.nx===b.nx&&a.nz===b.nz?1:(RC+d)/RC),n=Math.max(1,Math.round(w/3.2));sb.m('verre','#ffffff',{gl:1});sb.quad(at(b,d,.5),at(a,d,.5),at(a,d,y1),at(b,d,y1),{uv:[[u+n,520],[u,520],[u,521],[u+n,521]].map(q=>[q[0]+t*90,q[1]])});u+=n;const an=Math.atan2(a.nx,a.nz);sb.m('metal',c,{gl:.5,mt:.4});sb.box(a.x+a.nx*(d+.06),.5,a.z+a.nz*(d+.06),.18,y1-.5,.24,{ry:an,f:'xXZ'})}}}
  /* parvis dallé autour des stades */
  const apron=()=>{const g2=new SB();for(const h of halves(ring(D,{ds:14,na:8,bx:[0]}))){const F=h.map(p=>fr(p));g2.m('paves','#8f897e');g2.sweep([[27.5,.022],[41.2,.022]],F,{flip:true});g2.m('beton','#c4bfb4');for(const d of [31.0,36.2,40.7])g2.sweep([[d,.034],[d+.32,.034]],F,{flip:true});}
    for(const s of [-1,1]){g2.m('uni','#46e0ff',{em:.22});for(const x of [-15,15]){const a=s>0?W+34.5:-W-41,b=a+6.5;g2.quad([x-.12,.036,b],[x+.12,.036,b],[x+.12,.036,a],[x-.12,.036,a],{})}}return g2};
  /* mobilier du parvis : candélabres, bancs, bornes, jardinières */
  out.lampes=[];out.arbres=[];{const P=ring(D,{ds:21,na:4,bx:[0]});P.slice(0,-1).forEach((p,i)=>{if(Math.abs(p.x)<26&&Math.abs(p.z)>W-3)return;(i%2?out.arbres:out.lampes).push(at(p,i%2?38.6:35.2,0))})}
  out.flagPos=[];for(const s of [-1,1])for(const x of [-44,-26,26,44])out.flagPos.push([x,s*(W+37.6),x>0?1:0]);
  function parvis(sb){for(const [x,z] of out.flagPos){sb.m('beton','#97948d');sb.cyl(x,-.1,z,.55,.42,.7,10,{ao0:.5});sb.m('metal','#dfe3e6',{gl:.7,mt:.5});sb.cyl(x,.5,z,.13,.08,15.8,8,{cap:false});sb.lathe(x,16.3,z,[[.01,-.02],[.2,.12],[.2,.22],[.01,.36]],8)}
    for(const [x,,z] of out.lampes){sb.m('beton','#8f8c86');sb.cyl(x,-.05,z,.42,.34,.5,10,{ao0:.5});sb.m('metal','#3c444c',{gl:.5,mt:.5});sb.cyl(x,.4,z,.13,.09,7.2,8,{cap:false});sb.m('uni','#fff1d8',{em:.75});sb.lathe(x,7.5,z,[[.05,0],[.42,.10],[.42,.34],[.05,.44]],10);sb.m('metal','#2b3138',{gl:.5,mt:.4});sb.lathe(x,7.9,z,[[.62,0],[.66,.08],[.1,.34],[.01,.36]],10)}
    for(const [x,,z] of out.arbres){sb.m('beton','#a7a298');sb.lathe(x,0,z,[[1.55,0],[1.65,.55],[1.50,.62],[1.38,.55],[1.36,.40]],16,{ao:[.5,1,1,.8,.6],sm:false});sb.m('gazon','#3a5c22');sb.lathe(x,.40,z,[[1.38,0],[.01,.10]],14);const l=Math.hypot(x,z),a=Math.atan2(x,z);for(const e of [-1,1]){const bx=x+Math.cos(a)*e*3.4,bz=z-Math.sin(a)*e*3.4;sb.m('bois','#9a6a3e',{gl:.2});for(let k=0;k<3;k++)sb.box(bx+Math.sin(a)*(k*.2-.2),.42,bz+Math.cos(a)*(k*.2-.2),2.1,.07,.16,{ry:a,f:'xXYzZ'});sb.m('metal','#30363d',{gl:.5,mt:.5});for(const q of [-.8,.8])sb.box(bx+Math.cos(a)*q,0,bz-Math.sin(a)*q,.09,.42,.56,{ry:a,f:'xXzZ'})}}}

  /* ==================== STADE OUVERT ==================== */
  const pfToit=[[4.2,41.2],[10,41.95],[17,41.5],[24,40.0],[30.6,37.4]];
  function ouvert(){const g=new THREE.Group(),sb=new SB(),sc=new Band(),cw=new Crowd(),glows=[],scr=[],sg=[];out.bake.push(...parois(sb,g));buts(sb,g);
    const low=lowRuns(R10),hv=halves(R10),lb=lowRuns(RC1),hb=halves(RC1);gradins(sb,BAS,low,{bl:lb.flatMap(blocs)});gradins(sb,HAUT,hv,{bl:hb.flatMap(blocs)});foule(cw,HAUT,hb,foule(cw,BAS,lb,0));
    for(const run of low)for(const [k,fl] of [[0,true],[run.length-1,false]]){sb.m('metal','#59616b',{gl:.35,mt:.2});capPoly(sb,lowPoly,run[k],fl)}
    loges(sb,sc);couloirs(sb,sc,31);mursButs(sb,sc);
    for(const h of hv){const t=side(h),F=h.map(p=>fr(p));sb.m('tole','#7b8289',{gl:.3,sc:3.2});sb.sweep([[27,29.3],[27,37.6]],F,{flip:true,aof:(i,j)=>[.6,.4][j]});
      sb.m('metal','#f2f4f6',{gl:.35});sb.sweep(pfToit.map(q=>[q[0],q[1]+.30]),F,{flip:true});sb.m('uni','#dfe8ee',{em:.034});sb.sweep(pfToit,F,{flip:false,aof:(i,j)=>[1,.95,.85,.7,.5][j]});
      sb.m('metal','#cfd5da',{gl:.55,mt:.3});sb.sweep([[4.2,41.2],[3.6,40.9],[3.5,41.35],[3.6,41.9],[4.2,41.5]],F,{flip:true});sb.sweep([[30.6,37.4],[31.0,37.2],[31.0,37.9],[30.6,37.7]],F,{flip:false});sb.m('uni',tc[t],{em:.45});sb.sweep([[3.49,41.2],[3.42,41.35],[3.49,41.5]],F,{flip:true});
      /* façade : bandeaux, rideau de verre, bardage nervuré */
      const f2=(P,o)=>{for(const r of cut2(h,17))sb.sweep(P,r.map(p=>fr(p)),{flip:false,...o})};sb.m('metal','#eceff2',{gl:.45,mt:.1});f2([[28.6,6.6],[31.9,6.9],[32.1,7.2],[32.1,8.4],[31.4,8.5]],{aof:(i,j)=>[.55,.7,1,1,1][j]});sb.m('uni','#fff0d4',{em:.6});f2([[29.6,6.66],[30.1,6.71]],{});sb.m('uni',tc[t],{em:.34});f2([[32.14,7.62],[32.2,7.78],[32.14,7.94]],{});
      sb.m('metal','#e6eaee',{gl:.45,mt:.1});sb.sweep([[32.5,17.4],[33.2,17.6],[33.2,18.8],[32.8,18.9]],F,{flip:false});sb.m('uni',tc[t],{em:.34});sb.sweep([[33.24,18.0],[33.3,18.16],[33.24,18.32]],F,{flip:false});sb.m('tole','#aeb7bf',{gl:.4,mt:.2,sc:3.4});sb.sweep([[32.8,18.9],[33.0,25],[32.2,31.5],[31.2,35.8]],F,{flip:false});sb.m('metal','#eef1f3',{gl:.45,mt:.1});sb.sweep([[31.2,35.8],[31.7,36.0],[31.6,37.3],[30.8,37.7]],F,{flip:false});
      let u=0;for(let i=0;i<h.length-1;i++){const a=h[i],b=h[i+1],w=Math.hypot(b.x-a.x,b.z-a.z)*(a.nx===b.nx&&a.nz===b.nz?1:2.4),n=Math.max(1,Math.round(w/3));if(Math.abs(a.x+b.x)<34&&Math.abs(a.z)>W-3){u+=n;continue}sb.m('verre','#ffffff',{gl:1});sb.quad(at(b,31.4,8.5),at(a,31.4,8.5),at(a,32.5,17.4),at(b,32.5,17.4),{uv:[[u+n,600],[u,600],[u,603],[u+n,603]].map(q=>[q[0]+t*130,q[1]])});u+=n}}
    hallVitre(sb,cut(R10,gGate(17)));
    /* lames verticales de façade */
    for(const p of ring(D,{ds:5.5,na:14}).slice(0,-1)){const g0=Math.abs(p.x)<18&&Math.abs(p.z)>W-3,a=Math.atan2(p.nx,p.nz),ys=g0?[19]:[8.5,17.4,19];sb.m('metal','#f4f6f8',{gl:.5,mt:.1});const V=[[32.4,7.2],[33.3,13],[34.0,19],[34.0,25.5],[33.1,32],[31.9,37]].filter(q=>!g0||q[1]>18);for(let k=0;k<V.length-1;k++){const [d0,y0]=V[k],[d1,y1]=V[k+1],w=.16,tx=-p.nz*w,tz=p.nx*w,q=(e,d,y,dd=0)=>[p.x+p.nx*(d+dd)+tx*e,y,p.z+p.nz*(d+dd)+tz*e];sb.quad(q(-1,d0,y0,.0),q(1,d0,y0,.0),q(1,d1,y1,.0),q(-1,d1,y1,.0),{});sb.quad(q(1,d0,y0),q(1,d0,y0,-1.1),q(1,d1,y1,-1.1),q(1,d1,y1),{ao:[1,.6,.6,1]});sb.quad(q(-1,d0,y0,-1.1),q(-1,d0,y0),q(-1,d1,y1),q(-1,d1,y1,-1.1),{ao:[.6,1,1,.6]})}}
    /* fermes de toiture et poteaux */
    const RT=ring(D,{ds:11.4,na:5}).slice(0,-1);RT.forEach((p,i)=>{const g0=Math.abs(p.x)<19&&Math.abs(p.z)>W-3;sb.m('metal','#f5f6f7',{gl:.55,mt:.12});if(!g0){sb.tube(cu([[30.6,0],[31.0,3],[31.2,6.6]].map(q=>at(p,q[0],q[1])),4),.40,8);sb.m('beton','#9b9992');sb.cyl(p.x+p.nx*30.6,-.2,p.z+p.nz*30.6,.95,.75,.9,12,{ao0:.5});sb.m('metal','#f5f6f7',{gl:.55,mt:.12})}
      sb.tube(cu([[31.4,37.4],[26,41.6],[19,44.0],[11,43.9],[4.0,41.9]].map(q=>at(p,q[0],q[1])),12),t=>.24-.08*t,6);sb.m('metal','#cfd5da',{gl:.5,mt:.3});sb.tube(cu([[30.4,37.0],[24,39.55],[17,41.05],[10,41.5],[4.2,40.8]].map(q=>at(p,q[0],q[1])),8),.15,5);
      for(const [a,b] of [[[26,41.6],[24,40.3]],[[22.4,43.0],[24,40.3]],[[19,44.0],[17,41.8]],[[15,44.2],[17,41.8]],[[11,43.9],[10,42.2]],[[7.4,43.0],[10,42.2]]])sb.tube([at(p,...a),at(p,...b)],.075,4)});
    /* rampe de projecteurs */
    ring(D,{ds:5.7,na:8}).slice(0,-1).forEach((p,i)=>{const an=Math.atan2(-p.nx,-p.nz),q=at(p,4.6,40.1);sb.M=new THREE.Matrix4().compose(new THREE.Vector3(...q),new THREE.Quaternion().setFromEuler(new THREE.Euler(.62,an,0,'YXZ')),new THREE.Vector3(1,1,1));sb.m('metal','#2a2f35',{gl:.4});sb.box(0,-.62,0,3.5,1.24,.34,{b:.05,f:'xXYyzZ'});for(let a=0;a<4;a++){sb.m('uni','#fff6e2',{em:.92});const x=a*.82-1.23;sb.quad([x-.32,-.42,.19],[x+.32,-.42,.19],[x+.32,.42,.19],[x-.32,.42,.19],{})}sb.M=null;if(i%2===0)glows.push([q[0]-p.nx*.5,q[1]-.2,q[2]-p.nz*.5,5.4])});
    /* écrans d'angle */
    for(const sx of [-1,1])for(const sz of [-1,1]){const k=Math.SQRT1_2,n=[-sx*k,0,-sz*k],ux=[-n[2]*-1,0,n[0]*-1],c=[sx*(L-RC+(RC+9.4)*k),35.4,sz*(W-RC+(RC+9.4)*k)];const U=[n[2],0,-n[0]];scr.push([[c[0]+n[0]*.4,c[1],c[2]+n[2]*.4],U,20.4,10.2,n,.16]);sb.m('metal','#1a1e23',{gl:.5,mt:.3});sb.M=new THREE.Matrix4().compose(new THREE.Vector3(...c),new THREE.Quaternion().setFromEuler(new THREE.Euler(.16,Math.atan2(n[0],n[2]),0,'YXZ')),new THREE.Vector3(1,1,1));sb.box(0,-5.5,-.25,21.4,11,.7,{b:.12,f:'xXYyzZ'});sb.m('uni','#46e0ff',{em:.4});sb.box(0,-5.62,.0,21,.12,.3,{f:'xXyzZ'});sb.M=null}
    /* cube central, câbles */
    cubeEcran(sb,scr,58.6,15.6,8.6);RT.forEach((p,i)=>{if(i%3)return;const a=Math.atan2(p.x,p.z),e=[Math.sin(a)*7.6,0,Math.cos(a)*7.6],q=at(p,3.6,41.6);sb.m('metal','#3b424a',{gl:.5,mt:.6});for(const [y,s] of [[54.4,1.6],[64.4,.6]])sb.tube(cu([q,[lerp(q[0],e[0],.5),lerp(q[1],y,.5)-s,lerp(q[2],e[2],.5)],[e[0],y,e[2]]],6),.085,4)});
    portiques(sb,32.2,sg);parvis(sb);

    const m=sb.mesh(stM,g,{cast:false});out.bake.push(m);mk(sc.geo(),scM,g);const cm=mk(cw.geometry(),crM,g);out.bake.push(cm);for(const s of [-1,1])sg.push([[0,GATEH+1.75,s*(W+1.32)],[-s,0,0],25,3.1,[0,0,-s]]);mk(panG(scr),ecranM,g);mk(panG(sg),nameM,g);out.near=m;g.glow=glowSet(glows,'#ffe9c4',g,{k:.42});return g}
  /* coupe d'un demi-tour hors de l'entrée */
  const cut2=(h,g)=>{const o=[];let c=[];for(let i=0;i<h.length-1;i++){if(gGate(g)((h[i].x+h[i+1].x)/2,(h[i].z+h[i+1].z)/2)){if(c.length>1)o.push(c);c=[]}else{if(!c.length)c.push(h[i]);c.push(h[i+1])}}if(c.length>1)o.push(c);return o};
  const ecranM=new THREE.MeshBasicMaterial({map:board,color:new THREE.Color(1.35,1.35,1.35),fog:true});
  function cubeEcran(sb,scr,yc,w,h){const R=w/2+.5,b=yc-h/2,t=yc+h/2;sb.m('metal','#1f242a',{gl:.5,mt:.4});sb.box(0,b-1.0,0,w+2.2,.9,w+2.2,{b:.15});sb.box(0,t+.2,0,w+2.2,1.0,w+2.2,{b:.15});for(const a of [-1,1])for(const c of [-1,1])sb.box(a*(R+.1),b-.2,c*(R+.1),.9,h+.6,.9,{b:.08,f:'xXzZ'});for(let k=0;k<4;k++){const a=k*Math.PI/2,n=[Math.sin(a),0,Math.cos(a)];scr.push([[n[0]*(R+.05),yc,n[2]*(R+.05)],[n[2],0,-n[0]],w,h,n,.0])}
    sb.m('uni','#7fdcff',{em:.40});for(const y of [b-.62,t+.62])sb.box(0,y,0,w+2.36,.16,w+2.36,{f:'xXzZ'});sb.m('metal','#262c33',{gl:.5,mt:.4});sb.box(0,b-2.6,0,w*.72,1.7,w*.72,{b:.2,f:'xXYyzZ'});sb.m('uni','#ffffff',{em:.55});sb.box(0,b-2.66,0,w*.5,.06,w*.5,{f:'y'});sb.m('metal','#50575f',{gl:.5,mt:.5});for(const a of [-1,1])for(const c of [-1,1])sb.tube([[a*R,t+1,c*R],[a*2.4,t+5.6,c*2.4]],.12,5);sb.cyl(0,t+1.2,0,2.6,1.4,5.0,12)}

  /* ==================== DÔME : salle géante ==================== */
  const TY=50,TH=25,TD=34;
  function domeInt(){const g=new THREE.Group(),sb=new SB(),sc=new Band(),cw=new Crowd(),glows=[],scr=[],faisc=[];const [w0,d0]=parois(sb,g);buts(sb,g);
    const low=lowRuns(R10),hv=halves(R10),lb=lowRuns(RC1),hb=halves(RC1),ob={sol:'#4a4e56',marche:'#8d9299'};gradins(sb,BAS,low,{bl:lb.flatMap(blocs),...ob});gradins(sb,HAUT,hv,{bl:hb.flatMap(blocs),...ob});gradins(sb,CIEL,hv,{bl:hb.flatMap(blocs),...ob});foule(cw,CIEL,hb,foule(cw,HAUT,hb,foule(cw,BAS,lb,0)));
    for(const run of low)for(const [k,fl] of [[0,true],[run.length-1,false]]){sb.m('metal','#2b3037',{gl:.35,mt:.2});capPoly(sb,lowPoly,run[k],fl)}
    loges(sb,sc,{mur:'#3d424a'});couloirs(sb,sc,31);mursButs(sb,sc);
    for(const h of hv){const t=side(h),F=h.map(p=>fr(p));
      /* mur du 2e étage : 2e rangée de loges, nez du 3e étage avec ruban de LED */
      sb.m('beton','#353a42');sb.sweep([[27,29.28],[27,30.6]],F,{flip:true});sb.m('metal','#23272e',{gl:.5,mt:.3});sb.sweep([[27,33.7],[27,34.2],[20.8,34.35]],F,{flip:true,aof:(i,j)=>[.8,.6,.9][j]});sb.m('uni','#fff1d6',{em:.55});sb.sweep([[25.6,34.1],[25.0,34.12]],F,{flip:true});
      let u=0;for(let i=0;i<h.length-1;i++){const a=h[i],b=h[i+1],w=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(w*(a.nx===b.nx?1:2)/3));sb.m('verre','#ffffff',{gl:1});sb.quad(at(a,27.02,30.6),at(b,27.02,30.6),at(b,27.02,33.7),at(a,27.02,33.7),{uv:[[u,810],[u+n,810],[u+n,811],[u,811]].map(q=>[q[0]+t*70,q[1]])});u+=n}
      sb.m('metal','#1c2025',{gl:.5,mt:.3});sb.sweep([[20.8,34.35],[20.7,34.4],[20.7,34.5]],F,{flip:true});sb.sweep([[20.7,36.3],[20.7,36.5],[20.95,36.5],[20.95,35.6],[21.6,35.6]],F,{flip:true});sb.m('metal','#c9ced3',{gl:.8,mt:.8});sb.tube(h.map(p=>at(p,20.8,37.1)),.05,4);sc.strip(h.map(p=>at(p,20.67,34.5)),h.map(p=>at(p,20.67,36.3)),h.map(p=>p.u*1.2+9),0,1,t);
      /* mur du fond et départ de la coupole */
      sb.m('tole','#2a2e36',{gl:.3,sc:3.2});sb.sweep([[33,45.0],[33.2,48.6],[TD,TY+.2]],F,{flip:true,aof:(i,j)=>[.8,.9,1][j]});sb.m('uni',tc[t],{em:.40});sb.sweep([[33.14,47.4],[33.05,47.6],[33.16,47.8]],F,{flip:true})}
    const RD=ring(D,{ds:12,na:8});sb.m('tole','#5b636f',{gl:.25,sc:4});coupole(sb,RD,TD,TY,TH,9,0,1,false,s=>.75+.25*s);
    /* charpente : arcs radiaux en treillis, cerces, passerelles */
    const S=ring(D,{ds:21,na:3}).slice(0,-1),lp=(p,s,dy)=>{const q=cpt(p,s,TD-1.2,TY,TH);return [q[0],q[1]-dy,q[2]]};for(const p of S){sb.m('metal','#a3adba',{gl:.45,mt:.15});sb.tube(Array.from({length:10},(_,k)=>lp(p,.02+k/9*.86,.9)),.22,5);sb.tube(Array.from({length:10},(_,k)=>lp(p,.02+k/9*.86,3.4)),.26,6);sb.m('metal','#8e98a5',{gl:.4,mt:.15});for(let k=0;k<12;k++){const a=.02+k/12*.86,b=.02+(k+1)/12*.86;sb.tube([lp(p,a,3.4),lp(p,(a+b)/2,.9)],.09,3);sb.tube([lp(p,(a+b)/2,.9),lp(p,b,3.4)],.09,3)}}
    for(const s of [.16,.36,.58,.80]){sb.m('metal','#98a2af',{gl:.4,mt:.15});const L0=RD.map(p=>lp(p,s,3.4));sb.tube(L0,.24,6);sb.tube(RD.map(p=>lp(p,s,.9)),.16,5)}
    /* passerelles et projecteurs */
    const spots=(k0,y,n)=>{const F=RD.map(p=>{const q=at(p,0,0);return {p:[q[0]*k0,y,q[2]*k0],s:[p.nx,0,p.nz],u:[0,1,0]}});sb.m('metal','#30363e',{gl:.4,mt:.3});sb.sweep([[-.9,0],[.9,0],[.9,.16],[-.9,.16]],F,{closed:true});sb.sweep([[-.95,1.0],[-.88,1.0],[-.88,1.1],[-.95,1.1]],F,{closed:true});sb.sweep([[.88,1.0],[.95,1.0],[.95,1.1],[.88,1.1]],F,{closed:true});
      const Lq=RD[RD.length-1].u;for(let i=0;i<n;i++){const u=(i+.5)/n*Lq,j=RD.findIndex(p=>p.u>u),a=RD[j-1],b=RD[j],f=(u-a.u)/(b.u-a.u),x=lerp(a.x,b.x,f)*k0,z=lerp(a.z,b.z,f)*k0,ang=Math.atan2(-x,-z);sb.M=new THREE.Matrix4().compose(new THREE.Vector3(x,y-1.1,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05,ang,0,'YXZ')),new THREE.Vector3(1,1,1));sb.m('metal','#171a1f',{gl:.5,mt:.3});sb.box(0,-.62,-.5,1.5,1.24,1.0,{b:.12,f:'xXYyzZ'});sb.m('uni','#f3f7ff',{em:1});sb.box(0,-.48,.51,1.18,.96,.04,{f:'Z'});sb.M=null;if(i%2===0)glows.push([x*.99,y-1.6,z*.99,5.2,'#dfe9ff']);if(i%4===0)faisc.push([x,y-1.4,z,x*.42,.2,z*.42])}};
    spots(1.02,51.5,56);spots(.70,59.5,40);
    /* tableau géant */
    cubeEcran(sb,scr,61.2,22,11.5);{const y=53.2,N=40,A=[],B=[],U=[];for(let k=0;k<=N;k++){const a=-k/N*6.28319;A.push([Math.sin(a)*13.4,y-1.2,Math.cos(a)*13.4]);B.push([Math.sin(a)*13.4,y+1.0,Math.cos(a)*13.4]);U.push(-k/N*84.2)}for(let k=0;k<N;k++)sc.strip([A[k+1],A[k]],[B[k+1],B[k]],[U[k+1],U[k]],0,1,k<N/2?1:0);sb.m('metal','#1a1e24',{gl:.5,mt:.4});sb.lathe(0,y-1.35,0,[[12.6,.1],[13.5,0],[13.6,.12]],40);sb.lathe(0,y+1.0,0,[[13.6,0],[13.5,.16],[11.6,.5]],40);sb.lathe(0,y-1.3,0,[[.01,.12],[12.6,.1]],40,{sm:false});for(const [r0,r1,c,em] of [[11.6,11.0,'#ffffff',.55],[9.2,8.9,'#7fdcff',.45],[7.6,0,'#12203a',.0]]){sb.m('uni',c,{em});sb.lathe(0,y-1.36,0,[[r1||.01,.02],[r0,0]],40,{sm:false})}for(let k=0;k<12;k++){const a=k/12*6.28319,c=Math.cos(a),q=Math.sin(a),p=(r,w)=>[c*r-q*w,y-1.40,q*r+c*w];sb.m('uni',tc[c>0?1:0],{em:.45});sb.quad(p(2.2,-.35),p(6.8,-1.0),p(6.8,1.0),p(2.2,.35),{n:[0,-1,0]});sb.quad(p(2.2,.35),p(6.8,1.0),p(6.8,-1.0),p(2.2,-.35),{n:[0,-1,0]})}sb.m('uni','#7fdcff',{em:.35});sb.lathe(0,y-1.42,0,[[13.35,.02],[13.0,0],[12.8,.02]],40);for(const S0 of S){const a=Math.atan2(S0.x,S0.z);sb.m('metal','#3b424a',{gl:.5,mt:.6});sb.tube([[Math.sin(a)*9,70,Math.cos(a)*9],lp(S0,.80,3.4)],.10,4)}}
    /* bannières des champions */
    {const C=['#c4161f','#1a55d8','#e8b514','#6a34d8','#12a58c','#e06a12'];const P=ring(D,{ds:9,na:6}).slice(0,-1);P.forEach((p,i)=>{if(i%2)return;const k=.86,x=p.x*k,z=p.z*k,y=55.6,tx=-p.nz,tz=p.nx,q=(e,h2,d)=>[x+tx*e+p.nx*d,y+h2,z+tz*e+p.nz*d],col=C[(i/2)%6|0];for(const f of [1,-1]){sb.m('uni',col,{em:.055});const a=[q(-1.5,-5,.03*f),q(1.5,-5,.03*f),q(1.5,0,.03*f),q(-1.5,0,.03*f)];if(f<0)sb.quad(a[0],a[1],a[2],a[3],{});else sb.quad(a[1],a[0],a[3],a[2],{});sb.m('uni','#ffffff',{em:.08});for(const [y0,y1,w] of [[-.9,-.5,1.2],[-4.4,-4.15,1.2]]){const b=[q(-w,y0,.05*f),q(w,y0,.05*f),q(w,y1,.05*f),q(-w,y1,.05*f)];if(f<0)sb.quad(b[0],b[1],b[2],b[3],{});else sb.quad(b[1],b[0],b[3],b[2],{})}const st=[];for(let k2=0;k2<10;k2++){const a2=k2/10*6.28319+1.5708,r=k2%2?.36:.86;st.push([Math.cos(a2)*r,-2.6+Math.sin(a2)*r])}const c=sb.v(q(0,-2.6,.05*f),[-p.nx*-f,0,-p.nz*-f],0,0);const id=st.map(s=>sb.v(q(s[0],s[1],.05*f),[p.nx*f,0,p.nz*f],0,0));for(let k2=0;k2<10;k2++){if(f<0)sb.tri(c,id[k2],id[(k2+1)%10]);else sb.tri(c,id[(k2+1)%10],id[k2])}}sb.m('metal','#59616b',{gl:.5,mt:.4});sb.tube([q(-1.6,.05,0),q(1.6,.05,0)],.06,4)})}
    const m=sb.mesh(stM,g,{cast:false});m.matrixAutoUpdate=false;mk(sc.geo(),scM,g);mk(cw.geometry(),crM,g);mk(panG(scr),ecranM,g);mk(panG([-1,1].map(s=>[[0,GATEH+1.75,s*(W+1.32)],[-s,0,0],25,3.1,[0,0,-s]])),nameM,g);
    /* faisceaux de lumière */
    {const P=[],V=[],I=[];for(const [x,y,z,tx,ty,tz] of faisc){const a=new THREE.Vector3(x,y,z),b=new THREE.Vector3(tx,ty,tz),d=b.clone().sub(a),l=d.length();d.normalize();const u=new THREE.Vector3(0,1,0).cross(d).normalize(),v=d.clone().cross(u),N=10,o=P.length/3;for(let k=0;k<=N;k++){const c=Math.cos(k/N*6.28319),s=Math.sin(k/N*6.28319);for(const [q,r] of [[0,.5],[1,6.5]]){const w=a.clone().addScaledVector(d,l*q).addScaledVector(u,c*r).addScaledVector(v,s*r);P.push(w.x,w.y,w.z);V.push(k/N,q)}}for(let k=0;k<N;k++){const p=o+k*2;I.push(p,p+1,p+3,p,p+3,p+2)}}
      const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));gg.setAttribute('uv',new THREE.Float32BufferAttribute(V,2));gg.setIndex(I);gg.computeVertexNormals();
      const bm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{...GU},vertexShader:'varying vec2 vU;varying vec3 vN,vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:'uniform vec3 uCam;varying vec2 vU;varying vec3 vN,vP;void main(){vec3 V=normalize(uCam-vP);float f=min(abs(dot(normalize(vN),V)),1.);float a=pow(clamp(1.-vU.y,0.,1.),1.6)*f*f*.085;gl_FragColor=vec4(vec3(.75,.85,1.)*a,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'});
      out.faisceaux=mk(gg,bm,g,{renderOrder:7})}
    g.glow=glowSet(glows,'#dfe9ff',g,{k:.40});return g}
  /* coque extérieure du dôme */
  const pfDome=[[31.4,8.6],[34.2,13.5],[36.0,20.5],[36.6,28],[36.2,36],[35.2,43.5],[33.9,50.2]];
  function coque(far,peau=true){const sb=new SB(),sg=[],R=far?ring(D,{ds:30,na:5}):ring(D,{ds:11,na:8,bx:[0,17]});for(const h of halves(R)){const t=side(h),F=h.map(p=>fr(p));
      if(!far){sb.m('metal','#e9edf1',{gl:.5,mt:.15});for(const r of cut2(h,17))sb.sweep([[28.6,6.6],[32.4,7.0],[32.6,7.3],[32.6,8.5],[31.4,8.6]],r.map(p=>fr(p)),{flip:false,aof:(i,j)=>[.55,.75,1,1,1][j]});sb.m('uni','#fff0d4',{em:.6});for(const r of cut2(h,17))sb.sweep([[29.6,6.72],[30.1,6.78]],r.map(p=>fr(p)),{flip:false});sb.m('uni','#6f8dff',{em:.42});for(const r of cut2(h,17))sb.sweep([[32.64,7.7],[32.72,7.9],[32.64,8.1]],r.map(p=>fr(p)),{flip:false})}
      /* peau : écailles métalliques claires et bandeau vitré */
      if(!peau)continue;const cl=(a,b)=>pfDome.slice(a,b+1);sb.m('verre','#ffffff',{gl:1});{let u=0;const [q0,q1]=[pfDome[0],pfDome[1]];for(let i=0;i<h.length-1;i++){const a=h[i],b=h[i+1],w=Math.hypot(b.x-a.x,b.z-a.z)*(a.nx===b.nx&&a.nz===b.nz?1:2.5),n=Math.max(1,Math.round(w/3));if(!far&&Math.abs(a.x+b.x)<34&&Math.abs(a.z)>W-3){u+=n;continue}sb.quad(at(b,...q0),at(a,...q0),at(a,...q1),at(b,...q1),{uv:[[u+n,700],[u,700],[u,702],[u+n,702]].map(q=>[q[0]+t*130,q[1]])});u+=n}}
      sb.m('metal','#dfe5eb',{gl:.6,mt:.30,sc:5});sb.sweep(cl(1,far?6:6),F,{flip:false,aof:(i,j)=>[.75,.9,1,1,1,1][j]});sb.m('uni','#6f8dff',{em:.42});for(const [d,y] of [[36.05,20.5],[35.3,43.6]])sb.sweep([[d+.06,y-.22],[d+.22,y],[d+.04,y+.22]],F,{flip:false});sb.m('metal','#f1f4f6',{gl:.5,mt:.2});sb.sweep([[33.9,50.2],[34.6,50.4],[34.6,51.3],[33.4,51.6]],F,{flip:false})}
    if(peau){
    /* résille diagonale lumineuse */
    {const P=ring(D,{ds:far?24:12,na:far?3:6}),n=P.length-1,q=(i,k)=>{const p=P[((i%n)+n)%n],k0=Math.min(Math.floor(k),5),[d0,y0]=pfDome[k0],[d1,y1]=pfDome[k0+1],w=k-k0;return at(p,lerp(d0,d1,w)+(far?.55:.30)+.25*Math.sin(w*Math.PI),lerp(y0,y1,w))};for(let i=0;i<n;i++){const L1=[],L2=[];for(let k=1;k<=6;k+=far?1:.25){const f=(k-1)/5,i0=Math.floor(f*1.999),g0=f*2-i0,a=q(i+i0,k),b=q(i+i0+1,k);L1.push([lerp(a[0],b[0],g0),a[1],lerp(a[2],b[2],g0)]);const c=q(i+2-i0,k),e=q(i+1-i0,k);L2.push([lerp(c[0],e[0],g0),c[1],lerp(c[2],e[2],g0)])}sb.m(i%3?'metal':'uni',i%3?'#ffffff':'#8fa8ff',i%3?{gl:.6,mt:.2}:{em:.30});sb.tube(L1,far?.30:.20,far?3:5);sb.m('metal','#ffffff',{gl:.6,mt:.2});sb.tube(L2,far?.30:.20,far?3:5)}}
    /* toit */
    const RD=far?R:ring(D,{ds:14,na:7});sb.m('metal','#eef1f4',{gl:.45,mt:.10,sc:7});coupole(sb,RD,33.6,51.4,TH+1.6,far?6:10,0,1,true);const e=(p,s,dy)=>{const q=cpt(p,s,33.6,51.4,TH+1.6);return [q[0],q[1]+dy,q[2]]};
    ring(D,{ds:21,na:3}).slice(0,-1).forEach((p,i)=>{sb.m('uni',i%2?'#ffffff':'#5f7bf2',i%2?{gl:.4}:{em:.06,gl:.3});sb.tube(Array.from({length:far?8:14},(_,k,n=far?7:13)=>e(p,k/n*.92,far?.25:.12)),i%2?(far?.45:.28):(far?.85:.55),far?3:5)});
    for(const [s,c,em] of [[.34,'#8fa8ff',.40],[.66,'#8fa8ff',.40],[.92,'#ffffff',.5]]){sb.m('uni',c,{em});sb.tube(RD.map(p=>e(p,s,far?.3:.12)),far?.75:.32,far?3:5)}
    sb.m('verre','#ffffff',{gl:1});coupole(sb,RD,33.6,51.75,TH+1.6,1,.92,1,true);sb.m('metal','#d9dee3',{gl:.6,mt:.4});sb.cyl(0,TH+52.6,0,1.2,.5,4,10);sb.cyl(0,TH+56,0,.16,.04,12,6,{cap:false})}
    if(!far){hallVitre(sb,cut(R10,gGate(17)),{c:'#30363e'});portiques(sb,33.4,sg,{c:'#e6ebf0',led:'#8fa8ff'});parvis(sb);const vb=new Band();couloirs(sb,vb,31);
      /* rideau de lumière qui ferme le couloir */
      const g=new THREE.Group(),m=sb.mesh(stM,g,{cast:false});out.bake.push(m);mk(vb.geo(),scM,g);mk(panG(sg),nameM,g);
      const lm=new THREE.ShaderMaterial({uniforms:{...GU},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float uTime;varying vec2 vU;void main(){vec2 p=vU-.5;float r=length(p*vec2(1.6,1.));float w=.5+.5*sin(r*26.-uTime*4.);vec3 c=mix(vec3(.10,.22,.62),vec3(.62,.80,1.25),smoothstep(.62,.0,r));c+=vec3(.25,.45,.9)*w*.25*smoothstep(.7,.1,r);gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'});
      mk(panG([-1,1].map(s=>[[0,GATEH/2,s*(W+1)],[s,0,0],2*GATE,GATEH,[0,0,s]])),lm,g);return g}
    return sb.geometry()}

  /* ==================== versions lointaines et ombres ==================== */
  function loinOuvert(){const fb=new SB(),cw=new Crowd(),R=ring(D,{ds:30,na:4,bx:[0]});let sec=0;for(const h of halves(R)){const t=side(h),F=h.map(p=>fr(p));
      fb.m('uni','#2c3742',{gl:.7});fb.sweep([[28.6,0],[28.6,6.6]],F,{});fb.m('metal','#eceff2',{gl:.4});fb.sweep([[28.6,6.6],[32,6.9],[32,8.5]],F,{aof:(i,j)=>[.6,.7,1][j]});fb.m('uni',tc[t],{em:.34});fb.sweep([[32.1,7.5],[32.1,8.0]],F,{});fb.sweep([[33.3,17.9],[33.3,18.4]],F,{});
      let u=0;for(let i=0;i<h.length-1;i++){const a=h[i],b=h[i+1],w=Math.hypot(b.x-a.x,b.z-a.z)*(a.nx===b.nx&&a.nz===b.nz?1:2.4),n=Math.max(1,Math.round(w/3));fb.m('verre','#ffffff',{gl:1});fb.quad(at(b,31.6,8.5),at(a,31.6,8.5),at(a,32.9,17.6),at(b,32.9,17.6),{uv:[[u+n,600],[u,600],[u,603],[u+n,603]].map(q=>[q[0]+t*130,q[1]])});u+=n}
      fb.m('metal','#e6eaee',{gl:.4});fb.sweep([[33.0,17.6],[33.2,18.8]],F,{});fb.m('tole','#b9c1c8',{gl:.4,mt:.2,sc:3.4});fb.sweep([[33.2,18.8],[33.4,25],[32.6,31.5],[31.6,35.8],[31.4,37.6]],F,{});
      fb.m('metal','#f2f4f6',{gl:.35});fb.sweep(pfToit.map(q=>[q[0],q[1]+.4]),F,{flip:true});fb.m('uni','#dfe8ee',{em:.034});fb.sweep(pfToit,F,{flip:false,aof:(i,j)=>[1,.95,.85,.7,.5][j]});fb.m('uni',tc[t],{em:.45});fb.sweep([[4.1,40.8],[3.8,41.3],[4.1,41.9]],F,{flip:true});
      fb.m('tole','#7b8289',{});fb.sweep([[27,29.3],[27,37.6]],F,{flip:true,aof:(i,j)=>[.6,.4][j]});fb.m('uni','#ffe3b0',{em:.05});fb.sweep([[14.6,15.1],[14.6,18.3]],F,{flip:true});fb.m('metal','#23282e',{});fb.sweep([[14.6,18.3],[12,18.9]],F,{flip:true});fb.m('uni',tc[t],{em:.30});fb.sweep([[12,18.9],[12,21]],F,{flip:true});
      fb.m('beton','#8d9094');for(const T of [BAS,HAUT])fb.sweep([[T.d-.1,T.y-.8],[T.d+T.n*T.dd,T.y+(T.n-1)*T.dh-.3]],F,{flip:true,aof:()=>.6});
      fb.m('metal','#2c323a',{gl:.6});fb.sweep([[-RF,.03],[-RF*.35,.9],[-.7,3.2],[0,RF],[0,RF+.3]],F,{flip:true});fb.m('uni',tc[t],{em:.4});for(const fl of [true,false])fb.sweep([[0,WALLH-.1],[0,WALLH+.3]],F,{flip:fl});
      for(const b of blocs(h)){sec++;const n=Math.max(6,Math.round(b.l/.62*(b.arc?1.45:1)));cw.band(b.pts,BAS.d,BAS.y+.2,BAS.d+BAS.n,BAS.y+BAS.n*BAS.dh,sec,n,t);cw.band(b.pts,HAUT.d,HAUT.y+.2,HAUT.d+HAUT.n,HAUT.y+HAUT.n*HAUT.dh,sec+99,n,t)}}
    for(const p of ring(D,{ds:22,na:2}).slice(0,-1)){fb.m('metal','#f5f6f7',{gl:.5});fb.tube([[31.4,37.4],[25,42],[16,44.2],[4,41.9]].map(q=>at(p,...q)),.36,3)}
    fb.m('metal','#23282e',{gl:.5,mt:.4});fb.box(0,53.4,0,16.8,10.8,16.8,{f:'xXYyzZ'});for(let k=0;k<4;k++){const c=[1,0,-1,0][k],s=[0,1,0,-1][k],q=(a,y,d=8.46)=>[c*d-s*a,y,s*d+c*a],Q=(col,em,a0,y0,a1,y1,d)=>{fb.m('uni',col,{em});fb.quad(q(a1,y0,d),q(a0,y0,d),q(a0,y1,d),q(a1,y1,d),{})};Q(TEAMC[0],.30,-7.8,54.4,-.12,62.8);Q(TEAMC[1],.30,.12,54.4,7.8,62.8)}
    for(const p of ring(D,{ds:60,na:2}).slice(0,-1)){const a=Math.atan2(p.x,p.z);fb.m('metal','#3b424a',{gl:.5});fb.tube([at(p,3.6,41.6),[Math.sin(a)*7.6,60,Math.cos(a)*7.6]],.16,3)}
    for(const t of [0,1]){const s=t?1:-1;fb.m('uni',tc[t],{em:.4});fb.tube([[s*L,0,-GW],[s*L,GH,-GW],[s*L,GH,GW],[s*L,0,GW]],.5,4);fb.m('uni','#46e0ff',{em:.3})}
    for(const s of [-1,1]){fb.m('metal','#eef1f4',{gl:.5});fb.box(0,GATEH,s*(W+32.2),35,6.6,6.4,{f:'xXYyzZ'});for(const e of [-1,1])fb.box(e*15.9,0,s*(W+32.2),3.6,GATEH,6.4,{f:'xXzZ'});fb.m('uni','#0c0f13');fb.box(0,0,s*(W+29.2),28,GATEH,.4,{f:'zZ'});fb.m('uni','#46e0ff',{em:.4});fb.box(0,GATEH+2.2,s*(W+35.45),24,2.2,.05,{f:s>0?'Z':'z'})}
    return [fb.geometry(),cw.geometry()]}
  function ombres(dome){const cg=new SB(),R=ring(D,{ds:20,na:5});if(dome){for(const h of halves(R))cg.sweep([[27.6,0],[31.0,7],...pfDome.slice(1).map(q=>[q[0]-1.3,q[1]])],h.map(p=>fr(p)),{});coupole(cg,R,32.4,49.6,TH+1.6,5,0,1,true);return cg.geometry()}
    for(const h of halves(R)){const F=h.map(p=>fr(p));cg.sweep([[27.6,0],[31.0,7],[31.8,18],[31.2,31],[29.8,37]],F,{});cg.sweep(pfToit.map(q=>[q[0],q[1]-.2]),F,{});cg.sweep([[13,18.9],[27,28.6]],F,{});cg.sweep([[3,6.6],[14.4,13.2]],F,{});cg.sweep([[-RF*.3+.6,.9],[.5,RF]],F,{})}
    cg.box(0,53.4,0,16.8,10.8,16.8,{f:'xXYyzZ'});return cg.geometry()}

  /* ==================== assemblage ==================== */
  const act=new THREE.Group();out.actif=act;const gO=ouvert(),gX=coque(false,!STADIUMS.some(t=>t.dome&&t.hab));let gD=null;act.add(gO,gX);
  /* l'intérieur des dômes est construit à la première visite (chargement plus court) */
  out.interieur=()=>{if(!gD){gD=domeInt();gD.visible=false;act.add(gD)}return gD};
  const sol=mk(pitchG,solM,act,{receiveShadow:true});sol.position.y=.03;sol.updateMatrix();
  const apS=apron(),apG=apS.geometry(),apM=structMat(SURF.U,{wlm:true,bake:false,key:'G'});apM.polygonOffset=true;apM.polygonOffsetFactor=-1;apM.polygonOffsetUnits=-2;mk(apG,apM,act,{receiveShadow:true});
  const [fO,fC]=loinOuvert(),fD=coque(true),cO=ombres(false),cD=ombres(true);
  STADIUMS.forEach((t,i)=>{const g=new THREE.Group();g.position.set(t.x,t.y0,t.z);const m=t.dome&&t.hab?null:mk(t.dome?fD:fO,stM,g,{receiveShadow:true});if(!t.dome){mk(fC,crF,g);const sm=solMat(SURF.U,D,TEAM,logo);if(t.sol)setSol(sm,t.sol);out.sols[i]=sm;const q=mk(pitchG,sm,g);q.position.y=.06;q.updateMatrix()}mk(apG,apM,g);scene.add(g);out.proxies.push(g);const c=shadowOnly(t.dome?cD:cO,scene);c.position.set(t.x,t.y0,t.z);c.updateMatrix();c.updateMatrixWorld(true);if(!t.dome&&(!out.farO||t.ref))out.farO=m;if(t.dome&&!out.farD)out.farD=m});
  /* portes fermées pendant un match ; i : stade actif, dedans : caméra dans la salle fermée */
  /* habillages (cartes Espace et Ville) : hab[i]={pres,loin} */
  out.hab=[];let cur=0,ded=false;out.ext=[];gX.position.set(0,0,0);out.gX=gX;out.set=i=>{cur=i};out.dedans=v=>{ded=v;if(v)out.interieur()};out.portes=v=>{gO.doors.visible=v;if(gD)gD.doors.visible=v};
  out.update=(cam,k)=>{const t=STADIUMS[cur],dA=Math.hypot(cam.position.x-t.x,cam.position.z-t.z),pr=ded||dA<300*k;gO.visible=pr&&!t.dome;gX.visible=pr&&!!t.dome&&!ded;if(gD)gD.visible=ded;sol.visible=pr&&(ded||!t.dome);for(const o of out.ext)o.visible=pr&&!ded;out.proche=pr;out.proxies.forEach((g,j)=>{g.visible=j!==cur||!pr});out.hab.forEach((h,j)=>{if(!h)return;const n=j===cur&&pr;h.pres.visible=n&&!ded;h.loin.visible=!n})};
  out.portes(false);return out}

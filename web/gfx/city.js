/* ==========================================================================
   VILLES — immeubles en vrai relief : fenêtres en retrait avec pièces visibles
   derrière les vitres, balcons, corniches, boutiques, stores, toits équipés.
   Les emprises au sol et les hauteurs sont exactement celles du jeu (collisions).
   ========================================================================== */
import * as THREE from 'three';
import {SB} from './struct.js';
const add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

/* repère de façade : u vers la droite, v vers le haut, d vers l'extérieur */
export class Fac{
  constructor(sb,O,T,N,W,lod){Object.assign(this,{sb,O,T,N,W,lod})}
  P(u,v,d){const o=this.O,t=this.T,n=this.N;return [o[0]+t[0]*u+n[0]*d,o[1]+v,o[2]+t[2]*u+n[2]*d]}
  R(u0,u1,v0,v1,d=0,ao=[1,1,1,1],uv=null){this.sb.quad(this.P(u0,v0,d),this.P(u1,v0,d),this.P(u1,v1,d),this.P(u0,v1,d),{n:this.N,ao,uv});return this}
  B(u0,u1,v0,v1,d0,d1,f='ftblr',ao=1,lo=.75){const s=this.sb,P=(a,b,c)=>this.P(a,b,c);
    if(f.includes('f'))this.R(u0,u1,v0,v1,d1,[ao,ao,ao,ao]);
    if(f.includes('t'))s.quad(P(u0,v1,d1),P(u1,v1,d1),P(u1,v1,d0),P(u0,v1,d0),{n:[0,1,0],ao:[ao,ao,ao,ao]});
    if(f.includes('b'))s.quad(P(u0,v0,d0),P(u1,v0,d0),P(u1,v0,d1),P(u0,v0,d1),{n:[0,-1,0],ao:[lo*.6,lo*.6,lo,lo]});
    const T=this.T,mT=[-T[0],0,-T[2]];
    if(f.includes('l'))s.quad(P(u0,v0,d0),P(u0,v0,d1),P(u0,v1,d1),P(u0,v1,d0),{n:mT,ao:[lo,ao,ao,lo]});
    if(f.includes('r'))s.quad(P(u1,v0,d1),P(u1,v0,d0),P(u1,v1,d0),P(u1,v1,d1),{n:T,ao:[ao,lo,lo,ao]});return this}
  /* tableau d'une ouverture (épaisseur du mur) */
  rev(u0,u1,v0,v1,r){const s=this.sb,P=(a,b,c)=>this.P(a,b,c),T=this.T,mT=[-T[0],0,-T[2]],i=.42;
    s.quad(P(u0,v0,0),P(u0,v0,-r),P(u0,v1,-r),P(u0,v1,0),{n:T,ao:[.9,i,i,.8]});s.quad(P(u1,v0,-r),P(u1,v0,0),P(u1,v1,0),P(u1,v1,-r),{n:mT,ao:[i,.9,.8,i]});
    s.quad(P(u0,v1,-r),P(u1,v1,-r),P(u1,v1,0),P(u0,v1,0),{n:[0,-1,0],ao:[i*.8,i*.8,.6,.6]});s.quad(P(u0,v0,0),P(u1,v0,0),P(u1,v0,-r),P(u0,v0,-r),{n:[0,1,0],ao:[1,1,.6,.6]});return this}
  glass(u0,u1,v0,v1,d,id,row,k=1){this.sb.m('verre','#ffffff',{gl:1,em:0});this.R(u0,u1,v0,v1,d,[1,1,1,1],[[id,row],[id+k,row],[id+k,row+1],[id,row+1]])}
  /* fenêtre complète ; fr : couleur du cadre, m : nb de vantaux */
  win(u0,u1,v0,v1,{r=.24,fr='#f2f0ea',m=2,id=0,row=0,h=0,sill=null,w=.075}={}){
    if(this.lod){this.glass(u0,u1,v0,v1,.02,id,row);return this}
    this.glass(u0,u1,v0,v1,-r,id,row);const s=this.sb;s.m('metal',fr,{gl:.35});const d=-r+.05,a=[.62,.62,.55,.55];
    this.R(u0,u1,v0,v0+w,d,a);this.R(u0,u1,v1-w,v1,d,a);this.R(u0,u0+w,v0+w,v1-w,d,a);this.R(u1-w,u1,v0+w,v1-w,d,a);
    for(let i=1;i<m;i++){const x=u0+(u1-u0)*i/m;this.R(x-w*.55,x+w*.55,v0+w,v1-w,d+.01,[.75,.75,.65,.65])}if(h){const y=v0+(v1-v0)*h;this.R(u0+w,u1-w,y-w*.45,y+w*.45,d+.015,[.75,.75,.7,.7])}
    if(sill){s.m(sill[0],sill[1],{gl:.1});this.B(u0-.09,u1+.09,v0-.10,v0+.01,-r+.05,.10,'ftblr')}return this}
}

/* mur percé d'une rangée de baies régulières : bandes pleines + trumeaux ; f(u0,u1,i) dessine la fenêtre */
function row(F,mat,W,v0,v1,n,ww,wa,wb,rv,f,m=0){ /* n baies, largeur ww, allège wa, linteau wb */
  const s=F.sb,bw=(W-2*m)/n,g=(bw-ww)/2;mat();const L=F.lod?Math.max(1,Math.round(W/9)):Math.max(1,Math.round(W/14));
  const band=(a,b,ao)=>{for(let q=0;q<L;q++)F.R(W*q/L,W*(q+1)/L,a,b,0,ao)};
  if(F.lod){band(v0,v1,[.96,.96,.96,.96])}else{band(v0,v0+wa,[1,1,1,1]);band(v1-wb,v1,[.95,.95,1,1]);for(let i=0;i<=n;i++){const a=i?m+i*bw-g:0,b=i<n?m+i*bw+g:W;F.R(a,b,v0+wa,v1-wb)}}
  for(let i=0;i<n;i++){const a=m+i*bw+g,b=a+ww;if(!F.lod){mat();F.rev(a,b,v0+wa,v1-wb,rv)}f(a,b,v0+wa,v1-wb,i)}}

/* ---------- styles ---------- */
const SHOPC=['#8e1f22','#17457a','#c98a12','#147a66','#a02468','#b85012','#12718c'];
function shops(F,o,R){const W=F.W,H=o.gf,n=Math.max(2,Math.round(W/4.6)),bw=W/n,s=F.sb,dk=o.shop||'#23272b',fr=()=>s.m('metal',dk,{gl:.45,mt:.15}),bg=()=>s.m(...o.wall);
  /* bandeau d'enseigne et socle */
  bg();F.R(0,W,H-.55,H,0,[.9,.9,1,1]);
  for(let i=0;i<n;i++){const a=i*bw,b=a+bw,door=(i+o.seed)%3===1,p=.34;bg();F.R(a,a+p,0,H-.55,0,[.55,.55,1,1]);F.R(b-p,b,0,H-.55,0,[.55,.55,1,1]);const u0=a+p,u1=b-p,v1=H-.55;
    if(F.lod){F.sb.m('metal',dk,{gl:.3});F.R(u0,u1,0,.5,0);F.glass(u0,u1,.5,v1-.75,.02,o.id+i,90,2);s.m('metal',SHOPC[(o.seed+i)%7],{gl:.3});F.R(u0,u1,v1-.75,v1,.02);continue}
    F.rev(u0,u1,0,v1,.45);fr();
    if(door){const c=(u0+u1)/2,dw=.62;for(const [x,y] of [[u0,c-dw],[c+dw,u1]]){fr();F.R(x,y,0,.45,-.38,[.4,.4,.6,.6]);F.glass(x,y,.45,v1-.8,-.42,o.id+i+x,91);fr();F.R(x,x+.07,.45,v1-.8,-.36);F.R(y-.07,y,.45,v1-.8,-.36)}F.glass(c-dw,c+dw,.12,2.25,-.44,o.id+i+.5,92);fr();F.R(c-dw,c-dw+.09,0,2.3,-.34);F.R(c+dw-.09,c+dw,0,2.3,-.34);F.R(c-.04,c+.04,.1,2.25,-.34);F.R(c-dw,c+dw,2.22,2.36,-.34);F.glass(c-dw,c+dw,2.36,v1-.8,-.42,o.id+i+.7,93);s.m('metal','#c9ccd0',{gl:.8,mt:.9});F.B(c+.08,c+.12,.85,1.35,-.34,-.24,'flr');F.B(c-.12,c-.08,.85,1.35,-.34,-.24,'flr')}
    else{F.R(u0,u1,0,.5,-.38,[.4,.4,.6,.6]);F.B(u0,u1,.48,.56,-.42,-.28,'ft');F.glass(u0,u1,.56,v1-.8,-.42,o.id+i,90,2);fr();for(const x of [u0+.035,(u0*2+u1)/3,(u0+2*u1)/3,u1-.035])F.R(x-.035,x+.035,.56,v1-.8,-.36);F.R(u0,u1,v1-.87,v1-.80,-.36)}
    /* enseigne */
    const c=SHOPC[(o.seed*3+i)%7];s.m('metal',c,{gl:.4});F.B(u0-.05,u1+.05,v1-.80,v1-.08,-.42,.10,'ftblr');o.sign&&o.sign(F,u0+.1,u1-.1,v1-.74,v1-.14,.115,(o.seed*5+i*3)%12);
    /* store en toile */
    if((i+o.seed*2)%3!==2){const A=v1-.82,dp=1.15,k=Math.round((u1-u0)/.42);for(let q=0;q<k;q++){const x0=u0+(u1-u0)*q/k,x1=u0+(u1-u0)*(q+1)/k;s.m('uni',q%2?'#e9e4d8':c,{gl:0});s.quad(F.P(x0,A-.62,dp),F.P(x1,A-.62,dp),F.P(x1,A,.06),F.P(x0,A,.06),{ao:[1,1,.8,.8]});F.R(x0,x1,A-.80,A-.62,dp)}
      s.m('uni','#3a3530');s.quad(F.P(u1,A-.63,dp-.02),F.P(u0,A-.63,dp-.02),F.P(u0,A-.02,.05),F.P(u1,A-.02,.05),{ao:[.5,.5,.3,.3]});s.m('metal','#50555a',{gl:.4,mt:.5});for(const x of [u0+.05,u1-.05])s.tube([F.P(x,A-.70,.03),F.P(x,A-.64,dp-.05)],.018,4)}}
}
const cornice=(F,mat,v,p)=>{mat();let d=0;for(const [h,o] of p){F.B(-o,F.W+o,v,v+h,0,o,'ftb',1,.6);v+=h;d=o}};

const ST=[
 /* 0 : résidence moderne blanche à balcons */
 (F,o,R)=>{const W=F.W,n=Math.max(2,Math.round(W/4.1)),fl=o.fl,h=(o.H-o.gf)/fl,s=F.sb,wl=()=>s.m(...o.wall);shops(F,o,R);
  for(let f=0;f<fl;f++){const v=o.gf+f*h;row(F,wl,W,v,v+h,n,2.55,.42,.52,.26,(a,b,c,d,i)=>{F.win(a,b,c,d,{r:.26,fr:'#3a4046',m:2,id:o.id+i*2+f*31,row:f+1,w:.065});
      const bal=(i+(f>>0)*0+o.seed)%3!==2;if(bal){const x0=a-.45,x1=b+.45,y=v+.12;s.m('beton','#dcd9d2');F.B(x0,x1,y-.16,y+.04,0,1.35,F.lod?'ftb':'ftblr',1,.6);if(!F.lod){s.m('metal','#9fb8c2',{gl:.92,mt:.18});F.B(x0+.03,x1-.03,y+.12,y+1.0,1.24,1.28,'f');F.B(x0+.03,x1-.03,y+.12,y+1.0,1.28,1.24,'f');s.quad(F.P(x0+.03,y+.12,.02),F.P(x0+.03,y+.12,1.26),F.P(x0+.03,y+1.0,1.26),F.P(x0+.03,y+1.0,.02),{});s.quad(F.P(x1-.03,y+.12,1.26),F.P(x1-.03,y+.12,.02),F.P(x1-.03,y+1.0,.02),F.P(x1-.03,y+1.0,1.26),{});s.m('metal','#3f464c',{gl:.6,mt:.6});F.B(x0,x1,y+1.0,y+1.05,1.21,1.31,'ftb');}
        else{s.m('metal','#9fb8c2',{gl:.8,mt:.1});F.R(x0,x1,y+.1,y+1.02,1.30)}}
      else{s.m('bois','#8a6239');if(F.lod)F.R(a-.7,a,c,d,.03);else F.B(a-.72,a-.02,c,d,-.02,.05,'flr')}})}
  if(!F.lod)for(let f=1;f<=fl;f++){s.m('metal','#b9b7b0',{gl:.1});F.B(0,W,o.gf+f*h-.05,o.gf+f*h+.01,0,.035,'ftb')}},
 /* 1 : immeuble en brique, linteaux de pierre, corniche */
 (F,o,R)=>{const W=F.W,n=Math.max(2,Math.round(W/3.1)),fl=o.fl,h=(o.H-o.gf)/fl,s=F.sb,wl=()=>s.m(...o.wall),st=()=>s.m('beton','#cfc7b6');shops(F,o,R);st();F.B(0,W,o.gf-.12,o.gf+.14,0,.12,'ftb');
  for(let f=0;f<fl;f++){const v=o.gf+f*h;row(F,wl,W,v,v+h,n,1.28,.82,.62,.24,(a,b,c,d,i)=>{F.win(a,b,c,d,{r:.24,fr:'#efeade',m:1,h:.52,id:o.id+i+f*17,row:f+1,sill:['beton','#cfc7b6'],w:.09});if(!F.lod){st();F.B(a-.16,b+.16,d,d+.26,0,.07,'ftblr');const q=(a+b)/2;F.B(q-.10,q+.10,d-.02,d+.32,0,.12,'fblr')}else{st();F.R(a-.16,b+.16,d,d+.26,.03)}})}
  if(!F.lod){st();F.B(0,W,o.H-1.25,o.H-1.10,0,.09,'ftb');s.m(...o.wall);for(let x=.35;x<W-.2;x+=.55)F.B(x,x+.24,o.H-.72,o.H-.42,0,.24,'fblr')}cornice(F,()=>s.m('beton','#c4bba9'),o.H-.42,[[.14,.28],[.16,.42],[.12,.50]])},
 /* 2 : tour en verre clair, ailettes blanches */
 (F,o,R)=>{const W=F.W,n=Math.max(4,Math.round(W/2)),fl=o.fl,h=(o.H-o.gf)/fl,s=F.sb,bw=W/n;
  s.m('metal','#e4e7ea',{gl:.6,mt:.2});F.B(0,W,o.gf-.5,o.gf,0,.6,'ftb');for(let i=0;i<n;i++){F.glass(i*bw,(i+1)*bw,0,o.gf-.5,-.6,o.id+i*.5,95,.5)}s.m('beton','#c9c9c6');const nc=Math.max(2,Math.round(W/7));for(let i=0;i<=nc;i++){const x=.45+(W-.9)*i/nc;F.B(x-.4,x+.4,0,o.gf-.5,-.6,.05,'flr',1,.5)}
  for(let f=0;f<fl;f++){const v=o.gf+f*h;for(let i=0;i<n;i++)F.glass(i*bw,(i+1)*bw,v+.85,v+h,0,o.id+i*.5+f*7,f+1,.5);s.m('metal','#aebcc6',{gl:.85,mt:.55});const L=Math.max(1,Math.round(W/9));for(let q=0;q<L;q++)F.R(W*q/L,W*(q+1)/L,v,v+.85,.01);if(!F.lod){s.m('metal','#dfe3e6',{gl:.5,mt:.3});F.B(0,W,v+.82,v+.90,0,.10,'ftb');F.B(0,W,v-.04,v+.03,0,.06,'ftb')}}
  s.m('metal','#eceff1',{gl:.55,mt:.2});for(let i=0;i<=n;i+=F.lod?2:1){const x=Math.min(W-.05,Math.max(.05,i*bw)),q=i%2===0;F.B(x-(q?.07:.035),x+(q?.07:.035),o.gf,o.H+(q?1.6:0),0,q?.42:.10,'flr'+(q?'t':''))}
  s.m('metal','#dfe3e6',{gl:.5,mt:.3});F.B(0,W,o.H-.3,o.H+.25,0,.30,'ftb')},
 /* 3 : tour sombre, lames verticales et lignes de lumière */
 (F,o,R)=>{const W=F.W,n=Math.max(3,Math.round(W/3)),fl=o.fl,h=(o.H-o.gf)/fl,s=F.sb,bw=W/n,dk=()=>s.m('metal','#2b3036',{gl:.6,mt:.55});
  for(let i=0;i<n;i++)F.glass(i*bw,(i+1)*bw,.0,o.gf-.6,-.35,o.id+i,96,1.5);dk();F.R(0,W,o.gf-.6,o.gf,0);F.B(0,W,o.gf-.62,o.gf-.5,-.35,.2,'ftb');s.m('uni','#7fd8ff',{em:.30});F.B(0,W,o.gf-.72,o.gf-.66,-.1,.12,'fb');
  for(let f=0;f<fl;f++){const v=o.gf+f*h;for(let i=0;i<n;i++)F.glass(i*bw,(i+1)*bw,v+.62,v+h,0,o.id+i+f*9,f+1);dk();const L=Math.max(1,Math.round(W/9));for(let q=0;q<L;q++)F.R(W*q/L,W*(q+1)/L,v,v+.62,.015);if(!F.lod){s.m('metal','#474e56',{gl:.6,mt:.6});for(let i=0;i<n;i++)F.B(i*bw+bw/2-.03,i*bw+bw/2+.03,v+.62,v+h,0,.06,'flr')}}
  s.m('metal','#3b4249',{gl:.65,mt:.6});for(let i=0;i<=n;i++){const x=Math.min(W-.16,Math.max(.16,i*bw));F.B(x-.16,x+.16,o.gf,o.H+.9,0,.62,'flrt')}
  s.m('uni','#6fd0ff',{em:.28});for(const x of [.16,W-.16])F.R(x-.035,x+.035,o.gf+.4,o.H+.8,.635)},
 /* 4 : adobe du désert */
 (F,o,R)=>{const W=F.W,n=Math.max(2,Math.round(W/4.2)),fl=o.fl,h=(o.H-o.gf)/fl,s=F.sb,wl=()=>s.m(...o.wall);shops(F,o,R);
  for(let f=0;f<fl;f++){const v=o.gf+f*h;row(F,wl,W,v,v+h,n,1.35,1.0,.75,.34,(a,b,c,d,i)=>{F.win(a,b,c,d,{r:.34,fr:'#6d4527',m:2,h:.55,id:o.id+i+f*13,row:f+1,w:.08});s.m('bois','#6b4527');if(!F.lod){F.B(a-.22,b+.22,d-.02,d+.22,-.05,.10,'ftblr');s.m('bois',['#2f8f86','#3c6ea8','#a8452c'][o.seed%3]);for(const [x,y] of [[a-.62,a-.04],[b+.04,b+.62]]){F.B(x,y,c-.02,d+.0,0,.05,'ftblr');}}else{s.m('bois',['#2f8f86','#3c6ea8','#a8452c'][o.seed%3]);F.R(a-.62,a-.04,c,d,.03);F.R(b+.04,b+.62,c,d,.03)}})}
  if(!F.lod){s.m('bois','#5d3d22');for(let x=.9;x<W-.5;x+=1.7)s.tube([F.P(x,o.H-.85,-.1),F.P(x,o.H-.85,.62)],.11,6,{});for(let x=.9;x<W-.5;x+=1.7){const c=F.P(x,o.H-.85,.62);s.m('bois','#8b6238');F.R(x-.09,x+.09,o.H-.94,o.H-.76,.625)}}},
 /* 5 : méditerranéen terre cuite, encadrements clairs, balcons en fer */
 (F,o,R)=>{const W=F.W,n=Math.max(2,Math.round(W/3.7)),fl=o.fl,h=(o.H-o.gf)/fl,s=F.sb,wl=()=>s.m(...o.wall),st=()=>s.m('enduit','#e9ddc6');shops(F,o,R);st();F.B(0,W,o.gf-.10,o.gf+.12,0,.10,'ftb');
  for(let f=0;f<fl;f++){const v=o.gf+f*h;row(F,wl,W,v,v+h,n,1.35,.35,.62,.26,(a,b,c,d,i)=>{F.win(a,b,c,d,{r:.26,fr:'#efe9da',m:2,h:.72,id:o.id+i+f*13,row:f+1});st();if(F.lod){F.R(a-.18,a,c,d+.2,.025);F.R(b,b+.18,c,d+.2,.025);F.R(a-.18,b+.18,d,d+.2,.025)}else{F.B(a-.18,a,c,d,0,.05,'flr');F.B(b,b+.18,c,d,0,.05,'flr');F.B(a-.26,b+.26,d,d+.22,0,.12,'ftblr')}
      if((i+f+o.seed)%2===0){const x0=a-.42,x1=b+.42,y=c-.06;s.m('beton','#cfc4ae');F.B(x0,x1,y-.14,y,0,.85,F.lod?'ftb':'ftblr',1,.6);s.m('metal','#22252a',{gl:.4,mt:.4});if(F.lod){F.B(x0,x1,y+.9,y+.96,.78,.84,'ft')}else{F.B(x0,x1,y+.92,y+.98,.76,.83,'ftb');const k=Math.round((x1-x0)/.16);for(let q=0;q<=k;q++){const x=x0+.03+(x1-x0-.06)*q/k;F.R(x-.012,x+.012,y,y+.92,.80)}for(const x of [x0+.02,x1-.02])for(let q=1;q<5;q++){const dd=.80*q/5;s.quad(F.P(x,y,dd-.012),F.P(x,y,dd+.012),F.P(x,y+.92,dd+.012),F.P(x,y+.92,dd-.012),{})}}}})}
  cornice(F,st,o.H-.42,[[.12,.16],[.14,.30],[.10,.40]]);s.m('tuiles','#a4472a');s.quad(F.P(-.5,o.H-.06,.62),F.P(W+.5,o.H-.06,.62),F.P(W+.1,o.H+.34,-.1),F.P(-.1,o.H+.34,-.1),{})},
 /* 6 : art déco turquoise, bandeaux crème et néons */
 (F,o,R)=>{const W=F.W,n=Math.max(2,Math.round(W/3.6)),fl=o.fl,h=(o.H-o.gf)/fl,s=F.sb,wl=()=>s.m(...o.wall),cr=()=>s.m('enduit','#f1e6cf');shops(F,o,R);
  for(let f=0;f<fl;f++){const v=o.gf+f*h;row(F,wl,W,v,v+h,n,2.1,.85,.7,.26,(a,b,c,d,i)=>{F.win(a,b,c,d,{r:.26,fr:'#f4efe4',m:3,id:o.id+i+f*13,row:f+1})});cr();F.B(.0,W,v+h-.62,v+h-.46,0,F.lod?.3:.62,'ftb',1,.5);if(!F.lod){F.B(0,W,v+.62,v+.72,0,.07,'ftb');F.B(0,W,v+.40,v+.50,0,.07,'ftb')}}
  cr();const c=W/2;for(const [x,w,t] of [[c,.42,1.9],[c-.62,.16,1.2],[c+.62,.16,1.2]])F.B(x-w/2,x+w/2,o.gf,o.H+t,0,.34,'flrt');F.B(0,W,o.H-.12,o.H+.18,0,.16,'ftb');s.m('uni',['#ff5fa8','#38e1ff','#ffb03a'][o.seed%3],{em:.40});for(const x of [c-.30,c+.30])F.R(x-.03,x+.03,o.gf+.3,o.H+1.0,.36);F.B(0,W,o.H-.24,o.H-.17,.05,.20,'fb')}
];
const WALLS=[['enduit','#e6e3dc'],['brique','#74463a'],['metal','#d9dde0'],['metal','#2b3036'],['enduit','#c3a27c'],['enduit','#aa6249'],['enduit','#6aa39a']];
const GF=[4.4,4.6,6.4,5.2,4.3,4.4,4.4],FH=[3.3,3.55,3.75,3.6,3.5,3.4,3.5];

/* un immeuble : b={x0,x1,z0,z1,y,h,st,seed} */
export {row,shops,cornice};
export function building(b,lod,sign){const sb=new SB(),{x0,x1,z0,z1,y,h,st}=b,W=x1-x0,D=z1-z0,R=rng(b.seed*7919+13),o={H:h,gf:Math.min(GF[st],h*.55),seed:b.seed,wall:WALLS[st],id:b.seed*40,sign:lod?null:sign};if(st===4||st===0||st===1){const v=.9+R()*.2,c=new THREE.Color(WALLS[st][1]).multiplyScalar(v);o.wall=[WALLS[st][0],'#'+c.getHexString()]}
  o.fl=Math.max(1,Math.round((h-o.gf)/FH[st]));
  const S=[[[x0,y,z1],[1,0,0],[0,0,1],W],[[x1,y,z1],[0,0,-1],[1,0,0],D],[[x1,y,z0],[-1,0,0],[0,0,-1],W],[[x0,y,z0],[0,0,1],[-1,0,0],D]];
  S.forEach(([O,T,N,w],i)=>ST[st](new Fac(sb,O,T,N,w,lod),{...o,id:o.id+i*200},R));
  /* toiture : relevé, revêtement, édicules */
  const top=y+h,par=st===2?.25:st===5?.1:.95;if(par>.3){sb.m(...o.wall);for(const [O,T,N,w] of S){const F=new Fac(sb,O,T,N,w,lod);if(st!==1&&st!==3)F.R(0,w,h,h+par-.12,0);sb.quad(F.P(w,h,-.32),F.P(0,h,-.32),F.P(0,h+par-.12,-.32),F.P(w,h+par-.12,-.32),{n:[-N[0],0,-N[2]],ao:[.5,.5,.9,.9]});sb.m(st===3?'metal':'beton',st===3?'#3b4249':'#b9b5ab',{gl:st===3?.5:.05});F.B(-.06,w+.06,h+par-.12,h+par,-.40,.07,'ftb');sb.quad(F.P(w,h+par-.12,-.40),F.P(0,h+par-.12,-.40),F.P(0,h+par,-.40),F.P(w,h+par,-.40),{n:[-N[0],0,-N[2]]});sb.m(...o.wall)}}
  sb.m('gravier','#6e6a62');sb.quad([x0,top,z1],[x1,top,z1],[x1,top,z0],[x0,top,z0],{ao:[.75,.75,.75,.75]});
  const q=(u,v)=>[x0+W*u,z0+D*v];{const big=Math.min(W,D)>16;const [a,c]=q(.70,.36);sb.m(...(st===3||st===2?['metal','#8d949a']:o.wall));sb.box(a,top,c,big?5:3,2.7,big?4:2.6,{b:.05,ao:1,aob:.55});sb.m('metal','#4d545a',{gl:.3});if(!lod)sb.box(a,top,c+(big?2.02:1.32),1,2.1,.06,{f:'zZxXY'});
    const ac=(u,v,s)=>{const [px,pz]=q(u,v);sb.m('metal','#b9bec2',{gl:.35,mt:.3});sb.box(px,top+.25,pz,2.0*s,1.25*s,1.5*s,{b:.05,aob:.5});if(!lod){sb.m('metal','#2e3337',{gl:.2});sb.box(px,top+.45,pz+.755*s,1.6*s,.8*s,.02,{f:'Z'});sb.cyl(px,top+.25+1.25*s,pz,.52*s,.52*s,.12,12);sb.m('metal','#6a7076');for(const e of [-1,1])for(const g of [-1,1])sb.box(px+e*.85*s,top,pz+g*.6*s,.12,.26,.12,{f:'xXzZ'})}};
    ac(.24,.28,1);ac(.24,.62,.85);if(big){ac(.36,.28,1);ac(.52,.74,1.2);ac(.80,.76,1)}
    if(!lod){sb.m('metal','#9aa1a6',{gl:.4,mt:.5});for(const [u,v,hh] of [[.45,.18,1.1],[.55,.18,.8],[.12,.82,1.3]]){const [px,pz]=q(u,v);sb.cyl(px,top,pz,.16,.16,hh,8,{cap:false});sb.lathe(px,top+hh,pz,[[.26,0],[.26,.08],[.01,.22]],8)}}
    if(st===1){const [px,pz]=q(.42,.62),R1=big?1.7:1.25;sb.m('metal','#4b4238',{gl:.2,mt:.3});for(const e of [-1,1])for(const g of [-1,1])sb.box(px+e*R1*.62,top,pz+g*R1*.62,.16,1.8,.16,{f:'xXzZ'});sb.m('bois','#7a5636');sb.lathe(px,top+1.8,pz,[[.01,0],[R1,0],[R1*1.02,2.3]],lod?10:18,{});sb.m('tole','#6d6a66',{gl:.2});sb.lathe(px,top+4.1,pz,[[R1*1.12,-.04],[.02,1.0]],lod?10:18)}
    if(st===2){const [px,pz]=q(.35,.5);sb.m('beton','#5a5f63');sb.cyl(px,top+.3,pz,6.2,6.2,.3,lod?16:32,{ao0:.6});sb.m('uni','#f3f1ea');const ring=(r,w)=>{const A=[],B=[];for(let k=0;k<=36;k++){const a=k/36*6.28319;A.push([px+Math.cos(a)*r,top+.62,pz+Math.sin(a)*r]);B.push([px+Math.cos(a)*(r-w),top+.62,pz+Math.sin(a)*(r-w)])}sb.ruled(A,B,{flip:true})};if(!lod){ring(5.5,.35);for(const [u0,u1,v0,v1] of [[-1.6,-1.05,-2.2,2.2],[1.05,1.6,-2.2,2.2],[-1.05,1.05,-.28,.28]])sb.quad([px+u0,top+.62,pz+v1],[px+u1,top+.62,pz+v1],[px+u1,top+.62,pz+v0],[px+u0,top+.62,pz+v0],{})}}
    if(st===3){const [px,pz]=q(.42,.5);sb.m('metal','#c0c5c9',{gl:.5,mt:.5});sb.tube([[px,top,pz],[px,top+11,pz]],t=>.22-.17*t,6);for(const hh of [4,6.5,9])sb.box(px,top+hh,pz,1.6-hh*.12,.05,.05,{});sb.m('uni','#ff3b30',{em:.6});sb.lathe(px,top+11,pz,[[.01,-.15],[.16,0],[.01,.15]],8)}
    if((st===0||st===6)&&!lod){for(let k=0;k<3;k++){const [px,pz]=q(.34+k*.10,.52);sb.m('verre','#ffffff',{gl:1,mt:.25});sb.m('metal','#16243a',{gl:.95,mt:.25});sb.quad([px-.8,top+.35,pz+.8],[px+.8,top+.35,pz+.8],[px+.8,top+1.15,pz-.7],[px-.8,top+1.15,pz-.7],{})}}
  }
  return sb}

/* enseignes : une seule image pour toutes les boutiques */
export function signAtlas(){const N=['CAFÉ TURBO','BOULANGERIE','PIZZERIA','GARAGE','ARCADE','HÔTEL','LIBRAIRIE','SUPER SPORT','CINÉMA','ÉPICERIE','JOUETS','MUSIQUE'],cv=document.createElement('canvas');cv.width=1024;cv.height=512;const x=cv.getContext('2d');
  const draw=()=>{x.clearRect(0,0,1024,512);N.forEach((t,i)=>{const px=(i%3)*341,py=Math.floor(i/3)*128;x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';let fs=70;do{x.font=`${fs}px "Russo One","Exo 2",Arial,sans-serif`;fs-=2}while(x.measureText(t).width>318&&fs>20);x.fillText(t,px+170,py+66)});tx.needsUpdate=true};
  const tx=new THREE.CanvasTexture(cv);tx.anisotropy=4;draw();if(document.fonts)document.fonts.load('40px "Russo One"').then(draw).catch(()=>{});
  const P=[],U=[],N3=[],I=[];return {add(F,u0,u1,v0,v1,d,i){const h=v1-v0,w=Math.min(u1-u0,h*2.66),c=(u0+u1)/2,b=P.length/3,ux=(i%3)/3,uy=1-Math.floor(i/3)/4;for(const [u,v,s,t] of [[c-w/2,v0,ux,uy-.25],[c+w/2,v0,ux+.333,uy-.25],[c+w/2,v1,ux+.333,uy],[c-w/2,v1,ux,uy]]){P.push(...F.P(u,v,d));U.push(s,t);N3.push(...F.N)}I.push(b,b+1,b+2,b,b+2,b+3)},
    mesh(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(N3,3));g.setIndex(I);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,color:'#fff4dc'}));m.matrixAutoUpdate=false;m.renderOrder=3;return m}}}

/* objet qui ne sert qu'à projeter des ombres nettes (boîtes simples) */
export function shadowBoxes(list,scene){const P=[],I=[];for(const [x0,x1,y0,y1,z0,z1] of list){const b=P.length/3;for(const y of [y0,y1])for(const [x,z] of [[x0,z0],[x1,z0],[x1,z1],[x0,z1]])P.push(x,y,z);I.push(b,b+4,b+5,b,b+5,b+1,b+1,b+5,b+6,b+1,b+6,b+2,b+2,b+6,b+7,b+2,b+7,b+3,b+3,b+7,b+4,b+3,b+4,b,b+4,b+7,b+6,b+4,b+6,b+5)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeBoundingSphere();return shadowOnly(g,scene)}
export function shadowOnly(g,scene){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));m.matrixAutoUpdate=false;m.castShadow=true;m.userData.rt=true;m.userData.so=true;m.onBeforeRender=()=>{g.drawRange.count=0};m.onAfterRender=()=>{g.drawRange.count=Infinity};scene.add(m);return m}

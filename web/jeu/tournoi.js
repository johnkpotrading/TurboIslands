/* ==========================================================================
   TOURNOIS — tableau à 4 ou 8 places : chacun pour soi (duels) ou coupe en équipe.
   En ligne : les joueurs se retrouvent dans un salon ; l'organisateur tient le tableau.
   Les places vides sont tenues par l'ordinateur. Marche aussi tout seul, sans internet.
   ========================================================================== */
const NOMS=[['Comète','☄️'],['Foudre','⚡'],['Cobra','🐍'],['Tornade','🌪️'],['Jaguar','🐆'],['Volcan','🌋'],['Requin','🦈'],['Titan','🗿'],['Dragon','🐉'],['Faucon','🦅'],['Panda','🐼'],['Robot','🤖'],['Pirate','🏴‍☠️'],['Ninja','🥷'],['Fusée','🚀'],['Tigre','🐯']];
const code4=()=>Array.from({length:4},()=>'abcdefghjkmnpqrstuvwxyz23456789'[Math.random()*31|0]).join(''),PLACES={4:[0,2,1,3],8:[0,4,2,6,1,5,3,7]};
export const TOURS={4:['Demi-finales','Finale'],8:['Quarts de finale','Demi-finales','Finale']};

/* J : {moi():{u,p,nv,av},carte,rejoint(code)→salon ou null,jouer(o),maj(),dire(t),gagne(rang,n,T),enJeu():bool} */
export function creerTournoi(J){let S=null,room=null,minut=null,T=null,res={},absent={},rangFait=false,suite=0,muet=0;const lu=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch(e){return null}},ecrit=()=>{try{S?sessionStorage.setItem('tc-tournoi',JSON.stringify({S,T,res,rangFait})):sessionStorage.removeItem('tc-tournoi')}catch(e){}};
  const moi=()=>J.moi(),autres=()=>{if(!room)return [];let L=[];try{L=room.peers()}catch(e){}return L.filter(p=>!p.sameTab&&p.presence&&p.presence.g&&p.presence.g.tn===1&&p.presence.g.u).map(p=>p.presence.g)};
  const joueurs=()=>{const m=moi(),L=[{...m,o:S&&S.org}],V=new Set([m.u]);for(const g of autres()){const u=String(g.u).slice(0,24);if(V.has(u))continue;V.add(u);L.push({u,p:String(g.p||'Pilote').replace(/[<>]/g,'').slice(0,14),nv:g.nv|0,av:g.av|0,o:!!g.o})}return L};
  const nT=()=>Math.log2(T.n),cote=(P,u)=>P&&P.h.includes(u),gagnant=m=>m.s?(m.s[0]>m.s[1]?m.a:m.b):-1;
  function ouvre(c,org,fmt,n,local){quitte(true);S={c,org,local:!!local,rejoint:Date.now()};T=org?{v:1,code:c,fmt,n,c:J.carte,ph:'salon',P:[],R:[],r:0}:null;res={};rangFait=false;absent={};if(!local)room=J.rejoint('tournoi-'+c);ecrit();lance();J.maj()}
  function lance(){clearInterval(minut);minut=setInterval(tic,450);tic()}
  function quitte(silence){clearInterval(minut);minut=null;if(room)try{room.leave()}catch(e){}room=null;S=T=null;res={};ecrit();if(!silence)J.maj()}
  function publie(){if(!room)return;const m=moi(),g={tn:1,u:m.u,p:m.p,nv:m.nv,av:m.av,o:S.org?1:0,res};if(S.org)g.T=T;try{const r=room.presence({g});r&&r.catch&&r.catch(()=>{})}catch(e){}}
  let vieux='';function tic(){if(!S)return;const A=autres();
    if(!S.org){const o=A.find(g=>g.o&&g.T&&g.T.code===S.c);if(o){muet=Date.now();if(!T||JSON.stringify(o.T)!==JSON.stringify(T)){T=nettoie(o.T);ecrit()}}else if(T&&T.ph!=='fini'&&muet&&Date.now()-muet>90000){J.dire('L\'organisateur est parti : tournoi terminé');quitte();return}}
    else if(T.ph==='jeu')arbitre(A);
    publie();if(T&&T.ph==='fini'&&!rangFait)bilan();
    const e=JSON.stringify([T,joueurs().map(j=>j.u),!!room]);if(e!==vieux){vieux=e;ecrit();J.maj()}}
  const nettoie=t=>{const e=(v,a,b)=>Math.max(a,Math.min(b,v|0)),n=t.n===4?4:8;return {v:t.v|0,code:S.c,fmt:t.fmt==='equipe'?'equipe':'duel',n,c:e(t.c,0,2),ph:['salon','jeu','fini'].includes(t.ph)?t.ph:'salon',r:e(t.r,0,3),P:(Array.isArray(t.P)?t.P:[]).slice(0,8).map(p=>({n:String(p.n||'').replace(/[<>]/g,'').slice(0,18),ic:String(p.ic||'').slice(0,8),h:(Array.isArray(p.h)?p.h:[]).slice(0,4).map(u=>String(u).slice(0,24)),nv:p.nv|0})),R:(Array.isArray(t.R)?t.R:[]).slice(0,3).map(r=>r.slice(0,4).map(m=>({a:e(m.a,-1,7),b:e(m.b,-1,7),s:Array.isArray(m.s)?[e(m.s[0],0,99),e(m.s[1],0,99)]:null,f:m.f?1:0})))}};
  /* ---------- organisateur ---------- */
  function commence(){if(!S||!S.org||T.ph!=='salon')return;const L=joueurs(),X=NOMS.slice().sort(()=>Math.random()-.5);let H;
    if(T.fmt==='equipe')H=[{n:J.nomEquipe()||(L.length>1?'Notre équipe':L[0].p),ic:J.icEquipe(),h:L.slice(0,3).map(j=>j.u),nv:0}];else H=L.slice(0,T.n).map(j=>({n:j.p,ic:'',h:[j.u],nv:j.nv,av:j.av})).sort(()=>Math.random()-.5);
    const P=Array(T.n).fill(null);H.forEach((p,k)=>{P[PLACES[T.n][k]]=p});for(let k=0;k<T.n;k++)if(!P[k]){const b=X.pop();P[k]={n:(T.fmt==='equipe'?'Team ':'')+b[0],ic:b[1],h:[],nv:0}}
    T.P=P;T.ph='jeu';T.r=0;T.R=[Array.from({length:T.n/2},(_,k)=>({a:k*2,b:k*2+1,s:null,f:0}))];simule();T.v++;tic()}
  /* matchs entre deux équipes de l'ordinateur */
  function simule(){for(const m of T.R[T.r])if(!m.s&&!T.P[m.a].h.length&&!T.P[m.b].h.length){const g=Math.random()<.5,x=(Math.random()*3)|0;m.s=g?[3,x]:[x,3]}}
  function arbitre(A){const V=new Map([[moi().u,res],...A.map(g=>[g.u,g.res||{}])]),now=Date.now();let ch=false;T.R[T.r].forEach((m,k)=>{if(m.s)return;const cl=T.r+'-'+k,H=[...T.P[m.a].h,...T.P[m.b].h];for(const u of H){const r=V.get(u)&&V.get(u)[cl];if(Array.isArray(r)&&r[0]!==r[1]){m.s=[r[0]|0,r[1]|0];m.f=r[2]?1:0;ch=true;return}}
      /* personne ne répond depuis une minute et demie : forfait */
      const la=p=>p.h.some(u=>V.has(u)),a=T.P[m.a],b=T.P[m.b],pa=!a.h.length||la(a),pb=!b.h.length||la(b);if(pa&&pb){delete absent[cl];return}const t=absent[cl]=absent[cl]||now;if(now-t>90000){const g=pa===pb?Math.random()<.5:pa;m.s=g?[3,0]:[0,3];m.f=1;ch=true}});
    if(T.R[T.r].every(m=>m.s)){if(!suite)suite=now;else if(now-suite>3500){suite=0;avance();ch=true}}else suite=0;if(ch){T.v++;ecrit()}}
  function avance(){const G=T.R[T.r].map(gagnant);if(G.length===1){T.ph='fini';T.champ=G[0];return}T.r++;T.R.push(Array.from({length:G.length/2},(_,k)=>({a:G[k*2],b:G[k*2+1],s:null,f:0})));simule()}
  function bilan(){rangFait=true;const u=moi().u,F=T.R[T.R.length-1][0],ch=gagnant(F);let k=T.P.findIndex(p=>cote(p,u));if(k<0){ecrit();return}let rg=ch===k?1:2;if(rg===2&&F.a!==k&&F.b!==k){rg=3;for(let r=0;r<T.R.length;r++)if(T.R[r].some(m=>m.a===k||m.b===k))rg=2**(T.R.length-r-1)+1}ecrit();J.gagne(rg,T.n,T)}
  /* ---------- mon match ---------- */
  function monMatch(){if(!T||T.ph!=='jeu')return null;const u=moi().u,L=T.R[T.r];for(let k=0;k<L.length;k++){const m=L[k],a=cote(T.P[m.a],u),b=cote(T.P[m.b],u);if(a||b){const adv=T.P[a?m.b:m.a];return {r:T.r,k,m,eq:a?0:1,adv,hum:adv.h.length>0,fait:!!m.s||!!res[T.r+'-'+k]}}}return null}
  function jouer(){const x=monMatch();if(!x||x.fait)return;const fin=T.r===nT()-1;J.jouer({code:'tr-'+T.code+'-'+x.r+'-'+x.k,cl:x.r+'-'+x.k,eq:x.eq,hum:x.hum,adv:x.adv.n,c:T.c,k:T.fmt==='equipe'?'doubles':'duel',niv:Math.min(2,T.r+(T.n===4?1:0)),local:!!S.local&&T.fmt==='duel',tour:TOURS[T.n][T.r],fin})}
  /* résultat annoncé par mon appareil : [score orange, score bleu] = [participant a, participant b] */
  function resultat(cl,sc,forfait){if(!S||!T)return;if(res[cl])return;res[cl]=[sc[0]|0,sc[1]|0,forfait?1:0];ecrit();tic()}
  {/* après un changement de carte, on retrouve son tournoi */const d=lu('tc-tournoi');if(d&&d.S&&d.S.c){S=d.S;T=d.T;res=d.res||{};rangFait=!!d.rangFait;muet=Date.now();setTimeout(()=>{if(S&&!S.local&&!room)room=J.rejoint('tournoi-'+S.c);lance()},600)}}
  return {creer(fmt,n,local){ouvre(code4(),true,fmt,n,local);return S.c},entrer(c){c=String(c||'').toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8);if(c.length<4)return false;ouvre(c,false);muet=0;return true},commence,quitte,jouer,resultat,monMatch,joueurs,get etat(){return S},get T(){return T},tours:()=>TOURS[T?T.n:8],gagnant,
    taille(n){if(S&&S.org&&T.ph==='salon'){T.n=n;T.v++;tic()}},format(f){if(S&&S.org&&T.ph==='salon'){T.fmt=f;T.v++;tic()}},estMoi:p=>cote(p,moi().u)}}

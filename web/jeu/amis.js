/* ==========================================================================
   AMIS ET ÉQUIPE — retrouver ses amis par leur pseudo, voir s'ils sont en ligne,
   les inviter à jouer, créer une équipe. Passe par le même service public que les
   parties en ligne (PeerJS). Seuls le pseudo, l'avatar et le niveau sont envoyés ;
   pas de message libre : uniquement des petits mots tout prêts.
   ========================================================================== */
const PRE='turboislands-ami-',MAXI=30,MAXEQ=8;
export const norme=p=>String(p||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,20);
export const MOTS=['👋 Salut !','🚗 On joue ?','👍 D\'accord !','⏳ J\'arrive !','🏆 Bien joué !','😂','❤️','🆘 À l\'aide !'];
export const EMBLEMES=['🦁','🐺','🦅','🐉','🦈','🐯','🦊','⚡','🔥','🚀','👑','💎'],COULEURS=['#ff7a1a','#1f8bff','#22c55e','#b455ff','#ff3d6e','#ffc21a'];
const hasard=n=>Array.from({length:n},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join(''),propre=(s,n)=>String(s||'').replace(/[^\p{L}\p{N} _\-]/gu,'').trim().slice(0,n),ent=(v,a,b)=>Math.max(a,Math.min(b,Math.round(+v)||0));

/* G : {PROFIL,niveau(),avatar(),etat(),maj(),demande(titre,texte,oui,non,options),dire(),rejoindre(inv),son()} */
export function creerAmis(G){
  const D=(()=>{let d={};try{d=JSON.parse(localStorage.getItem('tc-amis'))||{}}catch(e){}return {uid:typeof d.uid==='string'&&d.uid?d.uid:hasard(12),amis:Array.isArray(d.amis)?d.amis.filter(a=>a&&a.p).slice(0,MAXI):[],eq:d.eq&&d.eq.id?d.eq:null,recu:Array.isArray(d.recu)?d.recu.slice(0,10):[]}})();
  const sauve=()=>{try{localStorage.setItem('tc-amis',JSON.stringify(D))}catch(e){}};sauve();
  let peer=null,etat='arret',essais=0,minut=null,dernier='',moi='';const L=new Map();   // pseudo normalisé → {c,info,t}
  const change=()=>G.maj&&G.maj(),ami=(n,u)=>D.amis.find(a=>(u&&a.u===u)||norme(a.p)===n);
  const carte=()=>({p:propre(G.PROFIL.pseudo,14),u:D.uid,nv:G.niveau(),av:G.avatar()}),envoie=(c,m)=>{if(c&&c.open)try{c.send(m);return true}catch(e){}return false},vers=(a,m)=>{const q=L.get(norme(a.p));return q?envoie(q.c,m):false};
  const salut=()=>({t:'salut',v:1,...carte(),et:G.etat()});
  const eqPour=()=>D.eq?{t:'eq',eq:D.eq}:null,membre=u=>!!D.eq&&D.eq.mb.some(m=>m.u===u);

  /* ---------- connexion au service ---------- */
  function arrete(){clearTimeout(minut);const p=peer;peer=null;for(const q of L.values())try{q.c.close()}catch(e){}L.clear();if(p)try{p.destroy()}catch(e){}}
  function demarre(){arrete();moi=norme(G.PROFIL.pseudo);if(!moi||moi==='pilote'){etat='sans';change();return}if(!window.Peer){etat='panne';change();return}
    etat=essais?etat:'connexion';const p=peer=new window.Peer(PRE+moi,{debug:0});
    p.on('open',()=>{if(peer!==p)return;etat='ok';essais=0;change();sonde()});
    p.on('connection',c=>{if(peer===p)branche(c,false)});
    p.on('disconnected',()=>{if(peer===p&&!p.destroyed)try{p.reconnect()}catch(e){}});
    p.on('error',e=>{if(peer!==p)return;const t=e&&e.type;
      if(t==='peer-unavailable'){const m=/peer (\S+)/.exec(e.message||'');if(m){const n=m[1].replace(PRE,'');if(attente.has(n)){attente.delete(n);change()}}}
      else if(t==='unavailable-id'){/* souvent notre propre page qu'on vient de recharger : le service libère le nom après quelques secondes */essais++;etat=essais>9?'pris':'connexion';change();relance(essais>9?30000:3500)}
      else if(t==='network'||t==='server-error'||t==='socket-error'||t==='socket-closed'){etat='panne';change();relance(15000)}
      else if(t==='browser-incompatible'||t==='invalid-id'){etat='panne';change()}})}
  function relance(ms){clearTimeout(minut);minut=setTimeout(demarre,ms)}
  const attente=new Map();
  /* appelle chaque ami qui n'est pas encore relié */
  function sonde(){if(etat!=='ok'||!peer||!peer.open)return;for(const a of D.amis){const n=norme(a.p);if(!n||n===moi||L.has(n))continue;const t=attente.get(n);if(t&&Date.now()-t<14000)continue;attente.set(n,Date.now());let c;try{c=peer.connect(PRE+n,{reliable:true,serialization:'json'})}catch(e){continue}if(c)branche(c,true,n)}}
  function branche(c,initie,n){let connu=null;const t0=setTimeout(()=>{if(!connu)try{c.close()}catch(e){}},20000);
    const ouvre=()=>{envoie(c,salut());const a=n&&ami(n);if(a&&!a.ok)envoie(c,{t:'demande'})};if(c.open)ouvre();else c.on('open',ouvre);
    c.on('data',m=>{if(!m||typeof m!=='object'||typeof m.t!=='string')return;
      if(m.t==='salut'){const k=norme(m.p),u=String(m.u||'').slice(0,24);if(!k||!u)return;const info={p:propre(m.p,14)||k,u,nv:ent(m.nv,1,999),av:ent(m.av,0,999),et:etatOk(m.et)};const a=ami(k,u);connu={k,info};c._i=info;clearTimeout(t0);
        if(a&&a.u&&a.u!==u&&norme(a.p)===k){/* quelqu'un d'autre a pris ce pseudo */connu.autre=true;return}
        if(a){if(a.u===u&&norme(a.p)!==k){a.p=info.p;sauve()}else if(!a.ok&&!a.u)a.u=u;const v=L.get(k);if(v&&v.c!==c&&v.c.open){/* deux lignes ouvertes en même temps : on garde celle du plus petit nom */const g=(initie?moi:k)<(initie?k:moi);if(g){const x=v.c;L.set(k,{c,info,t:Date.now()});setTimeout(()=>{try{x.close()}catch(e){}},800)}}else L.set(k,{c,info,t:Date.now()});attente.delete(k);if(a.ok){envoie(c,{t:'accepte'});if(membre(u))envoie(c,eqPour())}else if(!initie)envoie(c,{t:'demande'});change()}
        return}
      if(!connu||connu.autre&&m.t!=='demande')return;const {k,info}=connu,a=connu.autre?null:ami(k,info.u);
      if(m.t==='demande'){if(a&&a.ok){envoie(c,{t:'accepte'});return}if(a){confirme(a,info,c);return}if(D.recu.some(r=>r.u===info.u))return void change();if(D.recu.length>=10)return;D.recu.push({p:info.p,u:info.u,nv:info.nv,av:info.av});c._d=true;enligne.set(info.u,c);sauve();change();G.son&&G.son();G.demande('👋 '+info.p+' veut être ton ami','Niveau '+info.nv+' · Tu le connais ?',['Accepter',()=>accepte(info.u)],['Plus tard',()=>{}]);return}
      if(!a){if(m.t==='accepte'&&!D.recu.some(r=>r.u===info.u))envoie(c,{t:'retire'});return}const q=L.get(k);
      if(m.t==='accepte')confirme(a,info,null);
      else if(m.t==='retire'){D.amis=D.amis.filter(x=>x!==a);L.delete(k);sauve();change()}
      else if(!a.ok)return;
      else if(m.t==='et'){info.et=etatOk(m.et);if(q)q.info=info;change()}
      else if(m.t==='mot'){const t=MOTS[ent(m.i,0,MOTS.length-1)];G.son&&G.son();G.dire(info.p+' : '+t)}
      else if(m.t==='inv'){const v=invOk(m.inv);if(v){G.son&&G.son();G.demande((v.tour?'🏆 ':'🎮 ')+info.p+' t\'invite',v.tx,['Rejoindre',()=>{envoie(c,{t:'rep',oui:1,id:v.id});G.rejoindre(v)}],['Pas maintenant',()=>envoie(c,{t:'rep',oui:0,id:v.id})],25)}}
      else if(m.t==='rep'){const f=invits.get(String(m.id));if(f)f(!!m.oui,info)}
      else if(m.t==='eqi'){const e=eqOk(m.eq);if(!e)return;G.son&&G.son();if(D.eq&&D.eq.id===e.id)return void fusion(e);G.demande(e.ic+' Équipe « '+e.n+' »',info.p+' t\'invite dans son équipe.'+(D.eq?' Tu quitteras « '+D.eq.n+' ».':''),['Entrer dans l\'équipe',()=>{if(D.eq)quitteEquipe();if(!e.mb.some(x=>x.u===D.uid))e.mb.push({p:carte().p,u:D.uid});e.v++;D.eq=e;sauve();diffuseEq();change()}],['Non merci',()=>{}])}
      else if(m.t==='eq'){const e=eqOk(m.eq);if(e&&D.eq&&D.eq.id===e.id)fusion(e)}});
    const fin=()=>{clearTimeout(t0);if(connu){const v=L.get(connu.k);if(v&&v.c===c){L.delete(connu.k);change()}}};c.on('close',fin);c.on('error',fin)}
  const enligne=new Map();
  function confirme(a,info,c){const neuf=!a.ok;a.ok=1;a.u=info.u;a.p=info.p;a.av=info.av;a.nv=info.nv;D.recu=D.recu.filter(r=>r.u!==info.u);sauve();if(c)envoie(c,{t:'accepte'});if(neuf){G.dire('🎉 '+info.p+' et toi êtes amis !');G.son&&G.son()}change()}
  const etatOk=e=>e&&typeof e==='object'?{j:e.j?1:0,c:ent(e.c,0,2),k:String(e.k||'open').slice(0,12),s:String(e.s||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,30),n:propre(e.n,24)}:{j:0,c:0,k:'open',s:''};
  const invOk=v=>{if(!v||typeof v!=='object')return null;const s=String(v.s||'').toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,30);if(!s)return null;return {id:String(v.id||'').slice(0,12),s,n:propre(v.n,24),c:ent(v.c,0,2),k:String(v.k||'open').slice(0,12),eq:v.eq===0||v.eq===1?v.eq:undefined,st:Number.isInteger(v.st)?v.st:undefined,ar:Number.isInteger(v.ar)?v.ar:undefined,tour:v.tour?String(v.tour).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8):'',tx:String(v.tx||'').replace(/[<>]/g,'').slice(0,90)}};
  const eqOk=e=>{if(!e||typeof e!=='object'||!e.id||!Array.isArray(e.mb))return null;return {id:String(e.id).replace(/[^a-z0-9]/g,'').slice(0,12),n:propre(e.n,18)||'Équipe',ic:EMBLEMES.includes(e.ic)?e.ic:EMBLEMES[0],co:ent(e.co,0,COULEURS.length-1),chef:String(e.chef||'').slice(0,24),mb:e.mb.slice(0,MAXEQ).filter(m=>m&&m.u).map(m=>({p:propre(m.p,14)||'Pilote',u:String(m.u).slice(0,24)})),v:ent(e.v,1,1e9),mi:ent(e.mi,0,1e9),to:ent(e.to,0,1e9),cl:(Array.isArray(e.cl)?e.cl:[]).slice(-12).map(x=>String(x).slice(0,60))}};

  /* ---------- amis ---------- */
  function ajoute(p){const q=propre(p,14),n=norme(q);if(!n)return 'Écris le pseudo de ton ami.';if(etat==='sans')return 'Choisis d\'abord ton pseudo.';if(n===norme(G.PROFIL.pseudo))return 'C\'est ton pseudo !';const d=D.amis.find(a=>norme(a.p)===n);if(d)return d.ok?d.p+' est déjà ton ami.':'Demande déjà envoyée à '+d.p+'.';if(D.amis.length>=MAXI)return 'Ta liste est pleine ('+MAXI+' amis).';const r=D.recu.find(r=>norme(r.p)===n);if(r){accepte(r.u);return ''}
    D.amis.push({p:q,u:'',ok:0});sauve();attente.delete(n);sonde();change();return ''}
  function accepte(u){const r=D.recu.find(r=>r.u===u);if(!r)return;let a=ami(norme(r.p),u);if(!a){a={p:r.p,u,ok:1,av:r.av,nv:r.nv};D.amis.push(a)}else{a.ok=1;a.u=u}D.recu=D.recu.filter(x=>x!==r);sauve();const c=enligne.get(u);if(c&&c.open){envoie(c,{t:'accepte'});L.set(norme(a.p),{c,info:c._i||{p:a.p,u,nv:r.nv,av:r.av,et:etatOk(null)},t:Date.now()})}else sonde();G.dire('🎉 '+a.p+' et toi êtes amis !');change()}
  function refuse(u){D.recu=D.recu.filter(r=>r.u!==u);const c=enligne.get(u);if(c)try{c.close()}catch(e){}sauve();change()}
  function retire(a){vers(a,{t:'retire'});const n=norme(a.p),q=L.get(n);if(q)setTimeout(()=>{try{q.c.close()}catch(e){}},300);L.delete(n);D.amis=D.amis.filter(x=>x!==a);sauve();change()}
  /* ---------- invitations ---------- */
  const invits=new Map();
  function invite(a,inv,cb){const id=hasard(8);if(!vers(a,{t:'inv',inv:{...inv,id}}))return false;invits.set(id,(oui,info)=>{invits.delete(id);cb&&cb(oui,info)});return true}
  /* ---------- équipe ---------- */
  function creeEquipe(n,ic,co){D.eq=eqOk({id:hasard(8),n,ic,co,chef:D.uid,mb:[{p:carte().p,u:D.uid}],v:1});sauve();change()}
  function diffuseEq(){if(!D.eq)return;for(const a of D.amis)if(a.ok&&membre(a.u))vers(a,eqPour())}
  function fusion(e){const d=D.eq;if(e.v>d.v||(e.v===d.v&&e.mb.length>d.mb.length)){if(!e.mb.some(m=>m.u===D.uid)){D.eq=null;G.dire('Tu ne fais plus partie de « '+d.n+' »')}else{e.mi=Math.max(e.mi,d.mi);e.to=Math.max(e.to,d.to);e.cl=[...new Set([...(d.cl||[]),...e.cl])].slice(-12);D.eq=e}sauve();change()}else if(e.v<d.v||e.mi<d.mi||e.to<d.to)diffuseEq()}
  function quitteEquipe(){if(!D.eq)return;const e=D.eq;e.mb=e.mb.filter(m=>m.u!==D.uid);e.v++;if(e.chef===D.uid&&e.mb.length)e.chef=e.mb[0].u;for(const a of D.amis)if(e.mb.some(m=>m.u===a.u))vers(a,{t:'eq',eq:e});D.eq=null;sauve();change()}
  function inviteEquipe(a){if(!D.eq||D.eq.mb.length>=MAXEQ)return false;return vers(a,{t:'eqi',eq:D.eq})}
  function exclut(u){if(!D.eq||D.eq.chef!==D.uid)return;const a=D.amis.find(x=>x.u===u);D.eq.mb=D.eq.mb.filter(m=>m.u!==u);D.eq.v++;sauve();if(a)vers(a,eqPour());diffuseEq();change()}
  /* une mission ou un tournoi ne compte qu'une fois, même si chaque membre l'annonce */
  function compteEq(k,cle){if(!D.eq)return;const c=D.eq.cl=D.eq.cl||[];if(cle&&c.includes(cle))return;if(cle){c.push(cle);if(c.length>12)c.shift()}D.eq[k]=(D.eq[k]||0)+1;D.eq.v++;sauve();diffuseEq()}

  setInterval(()=>{if(etat!=='ok')return;const e=JSON.stringify(G.etat());if(e!==dernier){dernier=e;for(const q of L.values())envoie(q.c,{t:'et',et:JSON.parse(e)})}},1500);
  setInterval(()=>{if(document.visibilityState!=='hidden')sonde()},17000);
  addEventListener('online',()=>{if(etat==='panne'){essais=0;demarre()}});addEventListener('pagehide',()=>{const p=peer;peer=null;if(p)try{p.destroy()}catch(e){}});addEventListener('pageshow',e=>{if(e.persisted)demarre()});
  return {D,get etat(){return etat},demarre(){essais=0;demarre()},pseudo(){/* pseudo changé dans le profil */if(norme(G.PROFIL.pseudo)!==moi){essais=0;if(D.eq){const m=D.eq.mb.find(m=>m.u===D.uid);if(m&&m.p!==G.PROFIL.pseudo){m.p=propre(G.PROFIL.pseudo,14);D.eq.v++;sauve()}}demarre()}},
    liste(){return D.amis.map(a=>{const q=L.get(norme(a.p)),i=q&&q.info;return {a,p:a.p,ok:!!a.ok,la:!!i&&!!a.ok,et:i?i.et:null,nv:i?i.nv:a.nv,av:i?i.av:a.av||0}}).sort((x,y)=>(y.la-x.la)||(y.ok-x.ok)||x.p.localeCompare(y.p))},
    ajoute,accepte,refuse,retire,invite,mot:(a,i)=>vers(a,{t:'mot',i}),get equipe(){return D.eq},creeEquipe,quitteEquipe,inviteEquipe,exclut,compteEq,estLa:u=>{for(const q of L.values())if(q.info.u===u)return q.info;return null},sonde}}

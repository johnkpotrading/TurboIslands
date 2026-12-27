/* Turbo Canyon — multijoueur hors claude.ai (PeerJS / WebRTC).
   Imite l'API « room » utilisée par le jeu : peers(), presence({g}), onPeers(), onConnection().
   Le premier joueur d'un salon devient « relais » ; les autres s'y connectent.
   Si le relais part, un autre joueur reprend automatiquement le rôle. */
(function(){
  const PREFIX='turbocanyon-v1-';
  function makeRoom(code){
    const hostId=PREFIX+code;
    const st={peer:null,myId:null,isRelay:false,conn:null,clients:new Map(),
      states:{},seen:{},lastRx:0,mine:null,peersCb:null,peersErr:null,connCb:null,connErr:null,lastIds:new Set(),dead:false,retryT:null};
    const list=()=>{
      const out=[];
      if(st.myId)out.push({peer:st.myId,sameTab:true,kind:'viewer',presence:st.mine});
      for(const [id,pr] of Object.entries(st.states))if(id!==st.myId)out.push({peer:id,sameTab:false,kind:'viewer',presence:pr});
      return out};
    const diff=()=>{const now=new Set(Object.keys(st.states));const left=[];
      for(const id of st.lastIds)if(!now.has(id))left.push({peer:id});st.lastIds=now;
      if(left.length&&st.peersCb)try{st.peersCb({left,joined:[]})}catch(e){}};
    const broadcast=()=>{if(!st.isRelay)return;const all=Object.assign({},st.states);all[st.myId]=st.mine;
      const msg={t:'s',ps:all};for(const c of st.clients.values())if(c.open)try{c.send(msg)}catch(e){}};
    const cleanup=()=>{try{st.peer&&st.peer.destroy()}catch(e){}st.peer=null;st.conn=null;st.clients.clear();st.isRelay=false};
    const retry=(ms)=>{if(st.dead)return;clearTimeout(st.retryT);st.retryT=setTimeout(start,ms)};
    function becomeClient(){
      const p=new Peer({debug:0});st.peer=p;
      p.on('open',id=>{st.myId=id;const c=p.connect(hostId,{reliable:false,serialization:'json'});st.conn=c;
        const to=setTimeout(()=>{if(!c.open){cleanup();retry(300)}},8000);
        c.on('open',()=>{clearTimeout(to);st.lastRx=Date.now();st.connCb&&st.connCb()});
        c.on('data',m=>{st.lastRx=Date.now();if(m&&m.t==='s'&&m.ps&&typeof m.ps==='object'){const s={};for(const [k,v] of Object.entries(m.ps))if(k!==st.myId&&v)s[k]=v;st.states=s;diff()}});
        c.on('close',()=>{st.states={};diff();cleanup();retry(200+Math.random()*900)});
        c.on('error',()=>{});});
      p.on('error',e=>{if(e.type==='peer-unavailable'){cleanup();retry(100)}else if(e.type==='network'||e.type==='server-error'||e.type==='socket-error'){cleanup();retry(3000)}});
    }
    function start(){
      if(st.dead)return;cleanup();
      const p=new Peer(hostId,{debug:0});st.peer=p;
      p.on('open',id=>{st.myId=id;st.isRelay=true;st.connCb&&st.connCb()});
      p.on('connection',c=>{c.on('open',()=>st.clients.set(c.peer,c));
        c.on('data',m=>{if(m&&m.t==='p'&&m.g){st.states[c.peer]={g:m.g};st.seen[c.peer]=Date.now()}});
        c.on('close',()=>{st.clients.delete(c.peer);delete st.states[c.peer];diff()});
        c.on('error',()=>{});});
      p.on('error',e=>{if(e.type==='unavailable-id'){cleanup();becomeClient()}
        else if(e.type==='network'||e.type==='server-error'||e.type==='socket-error'){cleanup();retry(3000)}});
      p.on('disconnected',()=>{try{p.reconnect()}catch(e){}});
    }
    window.__tcnet=st;
    const i1=setInterval(()=>{if(st.isRelay)broadcast()},66);
    /* battement de cœur : on détecte un joueur ou un relais disparu sans attendre le navigateur */
    const i2=setInterval(()=>{const now=Date.now();
      if(st.isRelay){let ch=false;for(const id of Object.keys(st.states))if(now-(st.seen[id]||0)>10000){delete st.states[id];const c=st.clients.get(id);if(c)try{c.close()}catch(e){}st.clients.delete(id);ch=true}if(ch)diff()}
      else if(st.conn&&st.conn.open&&now-st.lastRx>8000){st.states={};diff();cleanup();retry(200+Math.random()*900)}},1000);
    start();
    return{
      peers:list,
      presence(o){st.mine=o;if(!st.isRelay&&st.conn&&st.conn.open&&o&&o.g)try{st.conn.send({t:'p',g:o.g})}catch(e){}return Promise.resolve()},
      onPeers(cb,err){st.peersCb=cb;st.peersErr=err},
      onConnection(cb,err){st.connCb=cb;st.connErr=err},
      leave(){st.dead=true;clearInterval(i1);clearInterval(i2);clearTimeout(st.retryT);cleanup()}
    };
  }
  window.TCNet={join:code=>makeRoom(String(code).toLowerCase().replace(/[^a-z0-9_-]/g,'').slice(0,40)||'famille')};
})();

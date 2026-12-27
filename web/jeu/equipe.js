/* ==========================================================================
   MISSIONS D'ÉQUIPE — à faire ensemble dans le Monde ouvert, sur n'importe quelle carte.
   Chaque joueur annonce sa part (avec sa position) ; tout le monde fait la somme.
   Les lieux sont tirés du même numéro chez tous : on voit donc les mêmes étoiles.
   ========================================================================== */
export const MEQ=[
  {id:'etoiles',n:'Pluie d\'étoiles',ic:'⭐',d:'Ramassez ensemble 14 étoiles tombées sur les routes. Partagez-vous la carte !',o:14,t:300,p:170,x:150},
  {id:'relais',n:'Course de relais',ic:'🏁',d:'Passez 12 portes de lumière, chacun son tour.',o:12,t:300,p:180,x:160},
  {id:'rdv',n:'Rendez-vous',ic:'📍',d:'Soyez tous en même temps dans le cercle de lumière, 4 fois de suite.',o:4,t:300,p:180,x:160},
  {id:'orbes',n:'Chasse aux orbes',ic:'🔵',d:'Ramassez 24 orbes de boost à vous tous.',o:24,t:270,p:150,x:130},
  {id:'saltos',n:'Acrobates',ic:'🤸',d:'Réussissez 40 saltos à vous tous.',o:40,t:240,p:140,x:120},
  {id:'gaz',n:'Pleins gaz',ic:'💨',d:'Parcourez 6 kilomètres au boost à vous tous.',o:6000,t:270,p:150,x:130,u:'m'}];
const PAR=Object.fromEntries(MEQ.map(m=>[m.id,m]));
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};

/* J : {THREE,scene,me(),remotes,pret(),lignes(),stades,cle(),nom,toast,msg,son,fete,gagne(p,x,plein),fini()} */
export function creerMissionsEquipe(J){const T3=J.THREE,num=v=>typeof v==='number'&&isFinite(v);let M=null,fin=0,vues=new Set(),LG=null;
  /* ---------- affichage 3D : étoiles, rayons, cercle, porte ---------- */
  const G=new T3.Group();G.visible=false;G.userData.voiture=true;J.scene.add(G);
  const sh=new T3.Shape();for(let k=0;k<10;k++){const a=k/10*Math.PI*2,r=k%2?.62:1.45;k?sh.lineTo(Math.sin(a)*r,Math.cos(a)*r):sh.moveTo(0,r)}
  const star=new T3.InstancedMesh(new T3.ExtrudeGeometry(sh,{depth:.34,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2,steps:1}).translate(0,0,-.17),new T3.MeshLambertMaterial({color:'#ffc928',emissive:'#ff8a00',emissiveIntensity:.55}),16);
  const lum=(c,o=1)=>new T3.ShaderMaterial({transparent:true,depthWrite:false,side:T3.DoubleSide,blending:T3.AdditiveBlending,uniforms:{c:{value:new T3.Color(c)},o:{value:o}},vertexShader:'varying vec2 u;void main(){u=uv;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float o;varying vec2 u;void main(){gl_FragColor=vec4(c*(1.-u.y)*(1.-u.y)*o,1.);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}'});
  const ray=new T3.InstancedMesh(new T3.CylinderGeometry(.9,.9,70,10,1,true).translate(0,35,0),lum('#ffb52a',.8),16),cer=new T3.Mesh(new T3.CylinderGeometry(14,14,5,48,1,true).translate(0,2.5,0),lum('#3affd0',1.3)),col=new T3.Mesh(new T3.CylinderGeometry(2.4,2.4,90,16,1,true).translate(0,45,0),lum('#3affd0',.8));
  const porte=new T3.Mesh(new T3.TorusGeometry(6.4,.55,12,48),new T3.MeshLambertMaterial({color:'#ffffff',emissive:'#38b6ff',emissiveIntensity:1.1}));for(const m of [star,ray]){m.frustumCulled=false;m.count=0}for(const m of [star,ray,cer,col,porte])G.add(m);
  const mm=new T3.Matrix4(),q=new T3.Quaternion(),e=new T3.Euler(),un=new T3.Vector3(1,1,1),v=new T3.Vector3();
  /* ---------- panneau ---------- */
  const el=document.createElement('div');el.id='mieq';el.innerHTML='<span class="mi0"></span><b></b><u><i></i></u><em></em><small></small>';document.querySelector('#hud').append(el);const [eI,eB,eU,eT,eS]=el.children,hud=document.querySelector('#hud'),affiche=v=>{if(!v||!el.classList.contains('on'))el.className=v?'on':'';hud.classList.toggle('meq',!!v)};let txt='';

  /* lieux tirés au sort sur les routes, loin des stades */
  function lieux(M){if(!LG)LG=J.lignes().filter(P=>P.length>6);const R=rng(M.s),o=[],bon=(p,d)=>p&&Math.hypot(p[0]-M.x,p[2]-M.z)<d&&!J.stades.some(s=>Math.hypot(p[0]-s.x,p[2]-s.z)<165);const n=M.def.id==='rdv'?4:M.def.id==='relais'?12:M.def.id==='etoiles'?14:0;let d=620;
    for(let k=0;k<4000&&o.length<n;k++){if(k%400===399)d+=260;const P=LG[R()*LG.length|0],i=1+(R()*(P.length-3)|0),p=P[i],s=P[i+1];if(!bon(p,d))continue;const ec=M.def.id==='etoiles'?60:M.def.id==='relais'?90:140;if(M.def.id==='etoiles'?o.some(a=>Math.hypot(a.x-p[0],a.z-p[2])<ec):o.length&&(Math.hypot(o[o.length-1].x-p[0],o[o.length-1].z-p[2])<ec||(M.def.id==='relais'&&k%400<300&&Math.hypot(o[o.length-1].x-p[0],o[o.length-1].z-p[2])>420)))continue;const a=Math.atan2(s[0]-p[0],s[2]-p[2]),l=(R()-.5)*(M.def.id==='etoiles'?6:0);o.push({x:p[0]+Math.cos(a)*l,y:p[1],z:p[2]-Math.sin(a)*l,a})}return o}
  function demarre(d){M={...d,n:0,m:0,parts:new Map(),deb:performance.now()-d.t*1000,fini:0,tot:0,dedans:0,L:null};M.L=lieux(M);vues.add(M.k);if(vues.size>40)vues=new Set([...vues].slice(-20));G.visible=true;txt='';affiche(1);J.msg(M.def.ic+' '+M.def.n.toUpperCase(),'#ffe08a');J.son();J.toast(M.def.d)}
  function lance(id){const def=PAR[id];if(!def||!J.pret())return false;if(M&&!M.fini)return false;const p=J.me().pos,s=(Math.random()*1e9)|0;demarre({def,s,k:J.cle()+':'+s,x:Math.round(p.x),z:Math.round(p.z),t:0});return true}
  function arrete(){M=null;G.visible=false;affiche(0);star.count=ray.count=0}
  const temps=()=>(performance.now()-M.deb)/1000;
  /* autres joueurs humains présents (même salon, même carte) */
  const autres=()=>{const L=[];for(const [k,r] of J.remotes)if(!r.bot&&r.e)L.push([k,r]);return L};
  /* ce que le jeu compte pour nous */
  function stat(k,n){if(!M||M.fini)return;if(k==='orbe'&&M.def.id==='orbes')M.n+=n;else if(k==='salto'&&M.def.id==='saltos')M.n+=n}

  function maj(dt,T){const me=J.me();if(!J.pret()){if(M&&!M.fini&&temps()>M.def.t+5)arrete();G.visible=false;if(M)affiche(0);return}
    /* un coéquipier vient de lancer une mission : on la fait avec lui */
    const A=autres();for(const [k,r] of A){const g=r.mi;if(!g||!PAR[g.i]||typeof g.k!=='string'||!num(g.s)||!num(g.t))continue;if(M&&M.k===g.k){const o=M.parts.get(k)||{n:0,m:0};o.n=Math.max(o.n,num(g.n)?g.n:0);o.m|=num(g.m)?g.m:0;M.parts.set(k,o)}else if((!M||M.fini)&&!vues.has(g.k)&&!g.f&&g.t<PAR[g.i].t-15&&num(g.x)&&num(g.z)){demarre({def:PAR[g.i],s:g.s|0,k:g.k.slice(0,60),x:g.x,z:g.z,t:Math.max(0,g.t)})}}
    if(!M)return;affiche(1);G.visible=true;const id=M.def.id,t=temps(),p=me.pos;
    if(M.fini){if(performance.now()-M.fini>5200)arrete();return}
    if(id==='gaz'&&me.boosting&&me.ground)M.n+=me.vel.length()*dt;
    let masque=M.m,som=M.n,mx=M.n;for(const o of M.parts.values()){masque|=o.m;som+=o.n;mx=Math.max(mx,o.n)}
    if(id==='etoiles'){let c=0;M.L.forEach((s,k)=>{if(!(masque>>k&1)&&Math.hypot(p.x-s.x,p.z-s.z)<4.6&&Math.abs(p.y-s.y)<7){M.m|=1<<k;masque|=1<<k;J.son(1);J.etincelle(s.x,s.y+1.6,s.z)}if(masque>>k&1)c++});M.tot=c;let j=0;e.set(0,T*1.8,0);q.setFromEuler(e);M.L.forEach((s,k)=>{if(masque>>k&1)return;v.set(s.x,s.y+2+Math.sin(T*2+k)*.25,s.z);star.setMatrixAt(j,mm.compose(v,q,un));v.y=s.y;ray.setMatrixAt(j,mm.makeTranslation(s.x,s.y,s.z));j++});star.count=ray.count=j;star.instanceMatrix.needsUpdate=ray.instanceMatrix.needsUpdate=true;cer.visible=col.visible=porte.visible=false}
    else if(id==='rdv'){M.tot=mx;const s=M.L[Math.min(mx,M.L.length-1)],ici=o=>Math.hypot(o.x-s.x,o.z-s.z)<14&&Math.abs(o.y-s.y)<10;cer.visible=col.visible=true;porte.visible=false;star.count=ray.count=0;cer.position.set(s.x,s.y,s.z);col.position.copy(cer.position);const tous=ici(p)&&A.every(([,r])=>ici(r.e.pos));M.dedans=tous?M.dedans+dt:0;if(M.dedans>.9&&mx<M.def.o){M.n=mx+1;M.dedans=0;J.son(1);J.etincelle(s.x,s.y+3,s.z)}M.cible=s}
    else if(id==='relais'){M.tot=som;const s=M.L[Math.min(som,M.L.length-1)],K=[J.cle(),...A.map(a=>a[0])].sort(),tour=K[som%K.length],moi=tour===J.cle();cer.visible=col.visible=false;porte.visible=true;star.count=0;ray.count=1;ray.setMatrixAt(0,mm.makeTranslation(s.x,s.y,s.z));ray.instanceMatrix.needsUpdate=true;porte.position.set(s.x,s.y+4.4,s.z);porte.rotation.y=s.a;porte.material.emissive.set(moi?'#38ff9a':'#ff9a38');M.tour=moi?'À toi !':'Au tour de '+((A.find(a=>a[0]===tour)||[0,{e:{name:'ton ami'}}])[1].e.name||'ton ami');if(moi&&Math.hypot(p.x-s.x,p.z-s.z)<6.6&&Math.abs(p.y-s.y)<9){M.n++;J.son(1);J.etincelle(s.x,s.y+4,s.z)}M.cible=s}
    else{M.tot=som;cer.visible=col.visible=porte.visible=false;star.count=ray.count=0}
    const o=M.def.o,r=Math.max(0,M.def.t-t),x=[Math.min(o,Math.floor(M.tot)),Math.ceil(r),M.tour||''].join();
    if(x!==txt){txt=x;eI.textContent=M.def.ic;eB.textContent=M.def.u?(Math.min(o,M.tot)/1000).toFixed(1).replace('.',',')+' / '+o/1000+' km':Math.min(o,Math.floor(M.tot))+' / '+o;eU.firstChild.style.width=Math.min(100,M.tot/o*100)+'%';eT.textContent=Math.floor(Math.ceil(r)/60)+':'+String(Math.ceil(r)%60).padStart(2,'0');eS.textContent=id==='relais'?M.tour:A.length?'':'Seul pour l\'instant';el.classList.toggle('vite',r<30)}
    if(M.tot>=o){M.fini=performance.now();M.f=1;const plein=A.length>0;eS.textContent='Bravo !';G.visible=false;J.fete();J.msg('MISSION RÉUSSIE !','#7dffb0');const k=plein?1:.4;J.gagne(Math.round(M.def.p*k),Math.round(M.def.x*k),plein,false,M.k)}
    else if(r<=0){M.fini=performance.now();M.f=1;eS.textContent='Temps écoulé';J.msg('TEMPS ÉCOULÉ','#ffb0a0');J.gagne(Math.round(M.def.p*.15),Math.round(M.def.x*.2),false,true)}}
  return {MEQ,lance,maj,stat,arrete,get enCours(){return M&&!M.fini?M:null},
    /* ma part, envoyée avec ma position */
    plus(g){if(M)g.mi={i:M.def.id,s:M.s,k:M.k,x:M.x,z:M.z,t:Math.round(temps()*10)/10,n:Math.round(M.n*10)/10,m:M.m,f:M.fini?1:0}},
    /* repères sur la mini-carte et la grande carte */
    points(){if(!M||M.fini)return [];if(M.def.id==='etoiles'){let q=M.m;for(const o of M.parts.values())q|=o.m;return M.L.filter((_,k)=>!(q>>k&1))}return M.cible?[M.cible]:[]}}}

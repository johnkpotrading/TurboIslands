/* ==========================================================================
   PUBLIC — ambiance des tribunes pendant les matchs : rumeur qui monte avec l'action,
   explosion de joie sur les buts, « ooooh » sur les occasions manquées, sifflet de l'arbitre.
   Vrais enregistrements de stades (CC0) : voir les crédits.
   ========================================================================== */
export function creerAmbiance(){let ac=null,out=null,charge=null,g=null,lp=null,src=null,pret=false,dem=false,niv=0,cd=0,dern='';const B={},LISTE=['fond','but1','but2','but3','but4','ohe1','ohe2','ohe3','ohe4','ooh','montee'];
  const R=Math.random,un=(...l)=>{let k;do{k=l[(R()*l.length)|0]}while(k===dern&&l.length>1);dern=k;return k};
  /* joue un son par-dessus la rumeur ; dec = délai, d = durée voulue avant fondu */
  function joue(n,v=1,vit=1,dec=0,d=0){const b=B[n];if(!ac||!b||!out)return;const t=ac.currentTime+dec,s=ac.createBufferSource(),q=ac.createGain();s.buffer=b;s.playbackRate.value=vit;q.gain.setValueAtTime(v,t);if(d){q.gain.setValueAtTime(v,t+d);q.gain.exponentialRampToValueAtTime(.001,t+d+1.4)}s.connect(q).connect(out);s.start(t);if(d)s.stop(t+d+1.5)}
  function prepare(){if(dem||!ac)return;dem=true;Promise.all(LISTE.map(n=>charge(`assets/sfx/public/${n}.mp3`).then(b=>{B[n]=b}).catch(()=>{}))).then(()=>{if(!B.fond)return;g=ac.createGain();g.gain.value=0;lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;lp.Q.value=.3;src=ac.createBufferSource();src.buffer=B.fond;src.loop=true;src.loopStart=.33;src.loopEnd=Math.min(B.fond.duration-.02,24.33);src.connect(lp).connect(g).connect(out);src.start();pret=true})}
  return {init(a,o,c){ac=a;out=o;charge=c},prepare,joue,
    /* actif : 0 rien, 1 match ; chaud 0..1 : intensité de l'action */
    maj(dt,actif,chaud){cd-=dt;if(actif&&!dem)prepare();if(!pret)return;const c=actif*(.20+.62*chaud);niv+=(c-niv)*(1-Math.exp(-dt*(c>niv?2.2:.8)));const t=ac.currentTime;g.gain.setTargetAtTime(niv,t,.08);lp.frequency.setTargetAtTime(1500+5200*chaud,t,.25);src.playbackRate.setTargetAtTime(.97+.06*chaud,t,.3)},
    but(pour){if(pour){joue(un('but1','but2','but3','but4'),.95);joue(un('ohe1','ohe2'),.4,1.02,.15)}else{joue('ooh',.62,.84);joue(un('but3','but4'),.26,.96,.5,4)}cd=6},
    occasion(){if(cd>0)return;cd=5.5;joue('ooh',.72,.96+R()*.1);if(R()<.5)joue(un('ohe3','ohe4'),.28,1,.9)},
    arret(){if(cd>0)return;cd=4;joue(un('ohe1','ohe2','ohe3','ohe4'),.5,.98+R()*.06)},
    entree(d=0){joue('montee',.75,1,d)},
    choc(moi){if(cd>1.5&&!moi)return;cd=2.2;joue(un('ohe1','ohe2','ohe3','ohe4'),moi?.75:.5,.98+R()*.08)},
    fin(gagne){if(gagne){joue('but2',.95);joue('but3',.7,1.01,3.5);joue('ohe1',.5,1,1)}else{joue('ooh',.6,.8);joue('but4',.3,.97,.8,5)}},
    /* sifflet à bille : deux notes voisines qui battent, avec un roulement */
    sifflet(n=1,vol=.5){if(!ac||!out)return;let t=ac.currentTime+.02;for(let k=0;k<n;k++){const d=k===n-1&&n>1?.75:n>1?.22:.5,q=ac.createGain();q.gain.setValueAtTime(0,t);q.gain.linearRampToValueAtTime(vol*.16,t+.015);q.gain.setValueAtTime(vol*.16,t+d-.04);q.gain.linearRampToValueAtTime(0,t+d);const tr=ac.createGain();tr.gain.value=.72;const l=ac.createOscillator(),lg=ac.createGain();l.type='triangle';l.frequency.value=31+R()*4;lg.gain.value=.30;l.connect(lg).connect(tr.gain);tr.connect(q).connect(out);for(const [f,v] of [[2790,1],[2935,.8],[5650,.16]]){const o=ac.createOscillator(),og=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f*.94,t);o.frequency.linearRampToValueAtTime(f,t+.03);og.gain.value=v;const lf=ac.createGain();lf.gain.value=f*.012;l.connect(lf).connect(o.frequency);o.connect(og).connect(tr);o.start(t);o.stop(t+d+.05)}l.start(t);l.stop(t+d+.05);t+=d+.12}},
    get pret(){return pret},get niveau(){return niv}}}

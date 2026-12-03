/* ===== Zvuky – syntetizované přes Web Audio (žádné cizí nahrávky) ===== */
'use strict';
const SND=(()=>{
 let ctx=null,on=true,apuNode=null,bell=null;
 try{on=localStorage.getItem('mcdu-sound')!=='0'}catch(e){}
 const ac=()=>{if(!ctx){try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){ctx=null}}if(ctx&&ctx.state==='suspended')ctx.resume();return ctx};
 const env=(g,t,a,d,v)=>{g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+d)};
 function click(){if(!on)return;const c=ac();if(!c)return;const t=c.currentTime,len=0.03,b=c.createBuffer(1,c.sampleRate*len,c.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,6);
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=2600;f.Q.value=1.2;g.gain.value=0.5;s.connect(f).connect(g).connect(c.destination);s.start(t)}
 function key(){if(!on)return;const c=ac();if(!c)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.value=1800;env(g,t,0.002,0.03,0.05);o.connect(g).connect(c.destination);o.start(t);o.stop(t+0.05)}
 function chime(n=1){if(!on)return;const c=ac();if(!c)return;for(let k=0;k<n;k++){const t=c.currentTime+k*0.45;[[880,0.18],[1318,0.12]].forEach(([fq,v])=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=fq;env(g,t,0.01,0.9,v);o.connect(g).connect(c.destination);o.start(t);o.stop(t+1)})}}
 function caution(){if(!on)return;const c=ac();if(!c)return;const t=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.value=740;env(g,t,0.005,0.35,0.25);o.connect(g).connect(c.destination);o.start(t);o.stop(t+0.4)}
 function bellStart(){if(!on||bell)return;const c=ac();if(!c)return;const o=c.createOscillator(),m=c.createOscillator(),mg=c.createGain(),g=c.createGain();
  o.type='square';o.frequency.value=950;m.type='square';m.frequency.value=9;mg.gain.value=0.5;g.gain.value=0.0;
  m.connect(mg).connect(g.gain);const base=c.createGain();base.gain.value=0.06;o.connect(g).connect(base).connect(c.destination);o.start();m.start();bell={o,m}}
 function bellStop(){if(bell){try{bell.o.stop();bell.m.stop()}catch(e){}bell=null}}
 const hums={};
 function hum(id,level,cfg){const c=ctx;if(!on||!c){if(hums[id]&&!on)humStop(id);return}
  let h=hums[id];if(!h){const o=c.createOscillator(),n=c.createOscillator(),g=c.createGain(),f=c.createBiquadFilter();o.type='sawtooth';n.type='triangle';f.type='lowpass';g.gain.value=0;
   o.connect(f);n.connect(f);f.connect(g).connect(c.destination);o.start();n.start();h=hums[id]={o,n,g,f}}
  const t=c.currentTime;h.o.frequency.setTargetAtTime(cfg[0]+level*cfg[1],t,0.3);h.n.frequency.setTargetAtTime(cfg[2]+level*cfg[3],t,0.3);
  h.f.frequency.setTargetAtTime(cfg[4]+level*cfg[5],t,0.3);h.g.gain.setTargetAtTime(level>0.01?cfg[6]+level*cfg[7]:0,t,0.4)}
 function humStop(id){const h=hums[id];if(h){try{h.o.stop();h.n.stop()}catch(e){}delete hums[id]}}
 /* level 0..1 = otáčky */
 const apu=l=>hum('apu',l,[60,240,400,2600,500,2500,0.012,0.02]);
 const eng=(i,l)=>hum('eng'+i,l,[35,110,700,3300,300,1900,0.01,0.028]);
 function set(v){on=v;try{localStorage.setItem('mcdu-sound',v?'1':'0')}catch(e){}if(!v){bellStop();Object.keys(hums).forEach(humStop)}}
 return{click,key,chime,caution,bellStart,bellStop,apu,eng,set,get on(){return on},unlock:ac};
})();

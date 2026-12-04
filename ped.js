/* ===== Pedestal, glareshield a příprava před vzletem (cvičné, zjednodušené) ===== */
'use strict';
const PED=(()=>{
const $=id=>document.getElementById(id);
const ld=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const st=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const pad3=n=>String(n).padStart(3,'0');
const E=()=>({n2:0,n1:0,egt:15,ff:0,st:'off'});
const blank=()=>({baro:[1013,1013,1013],std:[false,false,false],fd:[true,true],ls:[false,false],nd:['ROSE','ROSE'],rng:[40,40],
 alt:100,altStep:1000,xpdr:'STBY',code:'2000',codeIn:'',altRpt:true,tcas:'STBY',
 park:true,spoil:'RET',flaps:0,flapAct:0,trim10:0,abrk:null,mode:'NORM',master:[false,false],eng:[E(),E()],
 toOK:false,toCfg:null,toMsg:null,mw:false,mc:false,sd:'ENG',
 log:{order:[],beaconOK:null,ignOK:null,adirsOK:null,apuOffOK:null}});
let P=Object.assign(blank(),ld('ped-state',{}));
let L=Object.assign({on:false,i:0},ld('ped-lesson',{}));
const save=()=>{st('ped-state',P);st('ped-lesson',L)};
const O=()=>OVH.O,F=()=>MCDU.F,S=()=>MCDU.S;
const run=i=>P.eng[i].st==='run';
const pwr=()=>OVH.ac();
/* ---------- odletové povolení (vymyšlené, ale stálé pro daný let) ---------- */
function clr(){const f=MCDU.TD(),r=rngOf((f.seed^0x2c1b3c6d)>>>0),opts=[4000,5000,6000,7000,8000];let alt=opts[Math.floor(r()*opts.length)];
 const el=f.A&&f.A.el||0;while(alt<el+3000)alt+=1000;
 let sq='';sq+=1+Math.floor(r()*6);for(let k=0;k<3;k++)sq+=Math.floor(r()*8);
 if(f.sq)sq=f.sq;const fl=alt>f.taDep;return{alt,altS:fl?'FL'+pad3(alt/100):alt+' ft',altEn:fl?'flight level '+pad3(alt/100):alt+' feet',sq,qnh:f.qnhDep||f.wd.qnh,rwy:f.rwyDep,sid:f.sid}}
/* ---------- simulace motorů ---------- */
function bleedOK(i){const o=O();return (o.apuAvail&&o.apuBleed)||(run(1-i)&&o.xbleed==='OPEN'&&(i===0?o.bleed2:o.bleed1))}
let lastT=performance.now(),bothPrev=null,hintMsg='',hintT=0;
function hint(m){hintMsg=m;hintT=Date.now();SND.caution();render()}
function tick(){const now=performance.now(),dt=Math.min(0.5,(now-lastT)/1000);lastT=now;let ch=false;const k=O().fast?3:1,oat=F().wd.oat;
 for(let i=0;i<2;i++){const e=P.eng[i],m=P.master[i];
  if(m&&e.st==='off'&&P.mode==='IGN'&&bleedOK(i)&&OVH.dc()){e.st='start';ch=true}
  if(e.st==='start'||e.st==='run'){
   if(!m){e.st='off';ch=true}
   else if(e.st==='start'){const air=bleedOK(i)||e.n2>=50;if(air){e.n2+=dt*k*(e.n2<58?1.45:0.9);ch=true}
    if(e.n2>=68.5){e.n2=68.5;e.st='run';SND.chime(0)}}}
  if(e.st==='off'&&e.n2>0){e.n2=Math.max(0,e.n2-dt*5*k);ch=true}
  const fuel=e.st!=='off'&&e.n2>=22;
  e.n1=e.n2<25?0:Math.min(19.5,(e.n2-25)/(68.5-25)*19.5);
  const tgt=fuel?(e.n2<50?300+(e.n2-22)*11:608-(e.n2-50)*10):Math.max(oat,15);
  e.egt+=(tgt-e.egt)*Math.min(1,dt*(fuel?1.6:0.25));e.ff=fuel?(e.st==='run'?280:120+(e.n2-22)*4):0;
  SND.eng(i,e.n2/100)}
 // klapky se hýbou jen s hydraulikou (běžící motor)
 if(P.flapAct!==P.flaps&&(run(0)||run(1))){const d=P.flaps-P.flapAct;P.flapAct=Math.abs(d)<dt*0.3*k?P.flaps:P.flapAct+Math.sign(d)*dt*0.3*k;ch=true}
 const both=run(0)&&run(1);if(both!==bothPrev){if(bothPrev!==null||both)MCDU.setEng(both);bothPrev=both}
 if(ch){render();save()}}
setInterval(tick,250);
/* ---------- ovládání ---------- */
const PS={ // id:[label,[[value,label]..],get,set]
 master1:['ENG MASTER 1',[['ON','ON'],['OFF','OFF']],()=>P.master[0]?'ON':'OFF',v=>setMaster(0,v==='ON')],
 master2:['ENG MASTER 2',[['ON','ON'],['OFF','OFF']],()=>P.master[1]?'ON':'OFF',v=>setMaster(1,v==='ON')],
 mode:['ENG MODE',[['CRANK','CRANK'],['NORM','NORM'],['IGN','IGN/START']],()=>P.mode,v=>{P.mode=v;if(v==='IGN')P.sd='ENG'}],
 spoil:['SPEED BRAKE',[['RET','RET'],['ARM','ARM']],()=>P.spoil,v=>P.spoil=v],
 flaps:['FLAPS',[['0','0'],['1','1'],['2','2'],['3','3'],['4','FULL']],()=>String(P.flaps),v=>{P.flaps=+v;if(!run(0)&&!run(1))hint('Klapky se pohnou až s hydraulikou – po nahození motoru.')}],
 park:['PARK BRK',[['ON','ON'],['OFF','OFF']],()=>P.park?'ON':'OFF',v=>P.park=v==='ON'],
 xpdr:['XPDR',[['STBY','STBY'],['AUTO','AUTO'],['ON','ON']],()=>P.xpdr,v=>P.xpdr=v],
 altRpt:['ALT RPTG',[['ON','ON'],['OFF','OFF']],()=>P.altRpt?'ON':'OFF',v=>P.altRpt=v==='ON'],
 tcas:['TCAS',[['STBY','STBY'],['TA','TA'],['TA/RA','TA/RA']],()=>P.tcas,v=>P.tcas=v],
 nd0:['ND MODE',[['ROSE','ROSE'],['NAV','NAV'],['ARC','ARC'],['PLAN','PLAN']],()=>P.nd[0],v=>P.nd[0]=v],
 nd1:['ND MODE',[['ROSE','ROSE'],['NAV','NAV'],['ARC','ARC'],['PLAN','PLAN']],()=>P.nd[1],v=>P.nd[1]=v],
 rng0:['RANGE',[10,20,40,80,160,320].map(n=>[String(n),String(n)]),()=>String(P.rng[0]),v=>P.rng[0]=+v],
 rng1:['RANGE',[10,20,40,80,160,320].map(n=>[String(n),String(n)]),()=>String(P.rng[1]),v=>P.rng[1]=+v]};
function setMaster(i,on){if(on&&!P.master[i]){const o=O();
  if(P.log.order.indexOf(i)<0)P.log.order.push(i);
  if(P.log.beaconOK===null)P.log.beaconOK=o.beacon==='ON';
  if(P.log.ignOK===null)P.log.ignOK=P.mode==='IGN';
  if(P.log.parkOK==null)P.log.parkOK=P.park;
  if(P.log.adirsOK===null)P.log.adirsOK=[0,1,2].every(OVH.aligned);
  if(!OVH.dc())hint('Bez proudu se motor nespustí.');
  else if(P.mode!=='IGN')hint('ENG MODE je '+P.mode+' – motor se nespustí. Nejdřív IGN/START.');
  else if(!bleedOK(i))hint('Chybí vzduch pro startér: zapni APU BLEED (APU musí být AVAIL).')}
 P.master[i]=on}
function rep(kind,d){if(!pwr()&&kind!=='trim')return;
 if(kind==='baro0'||kind==='baro1'||kind==='baro2'){const i=+kind[4];if(P.std[i]){hint('Výškoměr je ve STD – nejdřív PUSH (QNH).');return}P.baro[i]=Math.max(745,Math.min(1100,P.baro[i]+d))}
 else if(kind==='alt')P.alt=Math.max(100,Math.min(49000,Math.round((P.alt+d*P.altStep)/100)*100));
 else if(kind==='trim')P.trim10=Math.max(-40,Math.min(135,P.trim10+d));
 SND.click();render();save()}
let repT=null,repI=null;
function repStart(b){repStop();const go=()=>rep(b.dataset.rep,+b.dataset.d);go();repT=setTimeout(()=>{repI=setInterval(go,85)},420)}
function repStop(){clearTimeout(repT);clearInterval(repI);repT=repI=null}
function toCfgSig(){const s=S();return[P.flaps,P.trim10,P.spoil,P.park,s.flaps,s.ths,s.v1,s.vr,s.v2].join('|')}
const toValid=()=>P.toOK&&P.toCfg===toCfgSig();
function toTest(){if(!pwr()){hint('Bez proudu ECAM nefunguje.');return}const s=S(),m=[];
 if(!(P.flapAct>=0.99&&P.flapAct<=3.01&&Math.abs(P.flapAct-Math.round(P.flapAct))<0.02&&P.flaps>=1&&P.flaps<=3))m.push(['r','CONFIG','FLAPS NOT IN T.O CONFIG']);
 if(P.park)m.push(['r','CONFIG','PARK BRK ON']);
 if(P.trim10>25||P.trim10<-25)m.push(['r','CONFIG','PITCH TRIM NOT IN T.O RANGE']);
 if(s.v1==null||s.vr==null||s.v2==null)m.push(['a','T.O','SPEEDS NOT INSERTED']);
 if(s.flaps!=null&&s.flaps!==P.flaps)m.push(['a','F/CTL','FLAP/MCDU DISAGREE']);
 const t=MCDU.thsNum();if(t!=null&&Math.abs(t*10-P.trim10)>4)m.push(['a','F/CTL','PITCH TRIM/MCDU/CG DISAGREE']);
 P.toCfg=toCfgSig();
 if(m.length){P.toOK=false;P.toMsg=m;P.mw=m.some(x=>x[0]==='r');P.mc=!P.mw;P.mw?SND.bellStart():SND.caution();if(P.mw)setTimeout(()=>SND.bellStop(),1400)}
 else{P.toOK=true;P.toMsg=null;P.mw=P.mc=false;SND.chime(1)}render();save()}
/* ---------- render ---------- */
const lamp=l=>l?`<span class="lp ${l[1]}">${l[0]}</span>`:'<span class="lp"></span>';
const ROT={nd0:1,nd1:1,rng0:1,rng1:1,mode:1};
const ps=id=>{const p=PS[id],v=p[2](),n=p[1].length,k=Math.max(0,p[1].findIndex(([o])=>o===v)),r=ROT[id];return `<div class="sel${r?' rot':''}${id==='flaps'||id==='spoil'?' lever':''}" data-ps="${id}"><span class="pbl">${p[0]}</span><div class="swr">${r?`<span class="rk" style="--a:${n>1?Math.round(-50+100*k/(n-1)):0}deg" aria-hidden="true"></span>`:''}<div class="sw">${p[1].map(([o,t])=>`<button data-v="${o}" aria-pressed="${v===o}">${t}</button>`).join('')}</div></div></div>`};
const pbx=(attr,lab,on,top,bot)=>`<button class="pb" ${attr} aria-pressed="${on}"><span class="pbw">${lamp(top)}${lamp(bot)}</span><span class="pbl">${lab}</span></button>`;
const trimS=t=>t===0?'0.0':(t>0?'UP ':'DN ')+(Math.abs(t)/10).toFixed(1);
const arrows=(kind,a,b)=>`<button class="kb" data-rep="${kind}" data-d="-1" aria-label="ubrat">${a||'◀'}</button>`+(b===undefined?'':b)+`<button class="kb" data-rep="${kind}" data-d="1" aria-label="přidat">▶</button>`;
function efis(i){const p=pwr();return `<section class="opn"><h3>EFIS ${i?'F/O':'CPT'}</h3>
 <div class="baro"><span class="pbl">BARO (hPa)</span><span class="win" data-bw="${i}">${p?(P.std[i]?'Std':P.baro[i]):''}</span>
 <div class="knob">${arrows('baro'+i,null,`<button class="kb wide" data-std="${i}">${P.std[i]?'PUSH → QNH':'PULL → STD'}</button>`)}</div></div>
 <div class="orow">${pbx(`data-fd="${i}"`,'FD',P.fd[i],null,P.fd[i]&&p?['','g on']:null)}${pbx(`data-ls="${i}"`,'LS',P.ls[i],null,P.ls[i]&&p?['','g on']:null)}${ps('nd'+i)}${ps('rng'+i)}</div></section>`}
function fcu(){const p=pwr(),c=clr();return `<section class="opn fcu"><h3>FCU</h3><div class="orow">
 <div class="fw"><span class="pbl">SPD</span><span class="win">${p?'---•':''}</span></div><div class="fw"><span class="pbl">HDG</span><span class="win">${p?'---•':''}</span></div>
 <div class="fw"><span class="pbl">ALT</span><span class="win" data-altw>${p?String(P.alt).padStart(5,'0'):''}</span><div class="knob">${arrows('alt')}</div>
  <div class="sw h" data-altstep><button data-v="100" aria-pressed="${P.altStep===100}">100</button><button data-v="1000" aria-pressed="${P.altStep===1000}">1000</button></div></div>
 <div class="fw"><span class="pbl">V/S</span><span class="win">${p?'-----':''}</span></div>
 <div class="fw"><span class="pbl">AP1 · AP2 · A/THR</span><span class="note small">na zemi vypnuté</span></div></div></section>`}
function isis(){const p=OVH.dc();return `<section class="opn isis"><h3>ISIS (záložní)</h3><div class="baro"><span class="pbl">BARO (hPa)</span><span class="win" data-bw="2">${p?(P.std[2]?'STD':P.baro[2]):''}</span>
 <div class="knob">${arrows('baro2',null,`<button class="kb wide" data-std="2">BARO ${P.std[2]?'→ QNH':'→ STD'}</button>`)}</div></div></section>`}
function warn(i){return `<section class="opn mwc a-mw${i}"><h3>${i?'F/O':'CPT'}</h3><div class="mwcol"><button class="mwb ${P.mw&&pwr()?'r':''}" data-mw>MASTER<br>WARN</button><button class="mwb ${P.mc&&pwr()?'a':''}" data-mw>MASTER<br>CAUT</button></div></section>`}
function glare(){return warn(0)+efis(0)+fcu()+efis(1)+warn(1)}
// hlavní přístrojová deska – střed: ISIS vlevo, E/WD nad SD, vpravo AUTO BRK a podvozek (jako v A320neo)
function abrk(){const p=pwr();return `<section class="opn abrk"><h3>AUTO BRK</h3><div class="orow nw">${['LO','MED','MAX'].map(a=>pbx(`data-abrk="${a}"`,a,P.abrk===a,null,P.abrk===a&&p?['ON','b']:null)).join('')}</div>
 <div class="gear" aria-hidden="true"><span class="pbl">L/G</span><div class="glev"><i></i></div><span class="pbl">DOWN</span></div></section>`}
function mip(){return `${isis()}<div class="ecamcol">${ecam()}</div>${abrk()}`}
function pedestal(){const p=pwr(),code=P.codeIn?P.codeIn.padEnd(4,'_'):P.code;
 return `<section class="opn a-ecp"><h3>ECAM CONTROL PANEL</h3><div class="orow"><button class="tst toc" data-toc>T.O<br>CONFIG<small>test</small></button>
  ${['ENG','WHEEL'].map(k=>`<button class="kb wide" data-psd="${k}" aria-pressed="${P.sd===k}">${k}</button>`).join('')}</div></section>
 <section class="opn a-spd"><h3>SPEED BRAKE</h3><div class="orow">${ps('spoil')}</div></section>
 <section class="opn a-thr"><h3>THRUST · PITCH TRIM</h3><div class="thr"><div class="tl" aria-hidden="true"><i></i><i></i></div>
  <div class="tlg"><span>TOGA</span><span>FLX MCT</span><span>CL</span><span>0</span><span>REV</span></div></div>
  <div class="orow"><div class="fw"><span class="pbl">THRUST LEVERS</span><span class="win sm">IDLE</span></div>
  <div class="fw"><span class="pbl">THS</span><span class="win" data-trimw>${trimS(P.trim10)}</span>
  <div class="knob"><button class="kb wide" data-rep="trim" data-d="-1">▲ NOSE DN</button><button class="kb wide" data-rep="trim" data-d="1">▼ NOSE UP</button></div></div></div></section>
 <section class="opn a-flp"><h3>FLAPS</h3><div class="orow">${ps('flaps')}</div></section>
 <section class="opn a-eng"><h3>ENG</h3><div class="orow nw">${ps('master1')}${ps('mode')}${ps('master2')}</div></section>
 <section class="opn a-atc"><h3>ATC / TCAS</h3><div class="orow"><div class="fw"><span class="pbl">KÓD</span><span class="win" id="xpdrWin">${p?code:''}</span>
  <div class="kp">${[1,2,3,4,5,6,7,0].map(n=>`<button class="kb" data-key="${n}">${n}</button>`).join('')}<button class="kb" data-key="CLR">CLR</button><button class="kb" data-ident>IDENT</button></div></div>
  ${ps('xpdr')}${ps('altRpt')}${ps('tcas')}</div></section>
 <section class="opn a-park"><h3>PARKING BRK</h3><div class="orow">${ps('park')}</div></section>
 <section class="opn ovhmini"><h3>OVERHEAD – vybrané (zkratka)</h3><div class="orow">${OVH.pb('apuMaster')}${OVH.pb('apuBleed')}${OVH.pb('eai1')}${OVH.pb('eai2')}</div>
  <div class="orow">${['beacon','strobe','landL','landR','nose','rwyto'].map(OVH.sel).join('')}</div></section>`}
function memo(){const s=S(),f=F(),o=O(),out=[];
 if(run(0)&&run(1)){const it=(ok,a,b)=>out.push(ok?[a+' '+b,'g']:[a+' '+'.'.repeat(Math.max(2,13-a.length))+' '+b,'c']);
  out.push(['T.O','u']);it(P.abrk==='MAX','AUTO BRK','MAX');it(o.belts==='ON'&&o.smoke!=='OFF','SIGNS','ON');it(o.belts==='ON','CABIN','READY');
  it(P.spoil==='ARM','SPLRS','ARM');it(P.flaps>=1&&P.flaps<=3&&Math.abs(P.flapAct-P.flaps)<0.02,'FLAPS','T.O');it(toValid(),'T.O CONFIG',toValid()?'NORMAL':'TEST')}
 if(P.park)out.push(['PARK BRK','g']);if(P.mode==='IGN')out.push(['IGNITION','g']);
 if(o.apuAvail)out.push(['APU AVAIL','g']);if(o.apuAvail&&o.apuBleed)out.push(['APU BLEED','g']);
 if(o.eai1||o.eai2)out.push(['ENG A.ICE','g']);if(P.tcas==='STBY'&&run(0)&&run(1))out.push(['TCAS STBY','g']);
 if(P.spoil==='ARM'&&!(run(0)&&run(1)))out.push(['GND SPLRS ARMED','g']);return out}
function ecam(){if(!pwr())return `<div class="dsp off">${OVH.dc()?'<span>ECAM bez AC napájení</span><small>EXT PWR, APU GEN nebo běžící motor</small>':'<span>tma – letadlo bez proudu</span>'}</div><div class="dsp off"></div>`;
 const fob=OVH.fuelKg(),e=P.eng,num=(v,d,ok)=>`<b class="${ok?'g':'d'}">${ok?v.toFixed(d):'XX'}</b>`;
 const col=i=>{const x=e[i],live=x.n2>0.5;return `<div class="ec"><small>ENG ${i+1}</small><div>N1 ${num(x.n1,1,live)} %</div><div>EGT ${`<b class="${live?'g':'d'}">${Math.round(x.egt)}</b>`} °C</div><div>N2 ${num(x.n2,1,live)} %</div><div>FF ${`<b class="${x.ff?'g':'d'}">${Math.round(x.ff/10)*10}</b>`} KG/H</div>
  <div class="est ${x.st==='run'?'g':x.st==='start'?'w':'d'}">${x.st==='run'?'AVAIL':x.st==='start'?(x.n2<16?'START':x.n2<22?'IGN':'LIGHT UP'):'—'}</div></div>`};
 const fl=P.flapAct,flS=Math.abs(fl-Math.round(fl))<0.02?['0','1+F','2','3','FULL'][Math.round(fl)]:'…',m=memo();
 const tw=P.toMsg&&!toValid()?P.toMsg.map(x=>`<div class="${x[0]==='r'?'r':'a'}">${x[1]} ${x[2]}</div>`).join(''):'';
 const up=`<div class="dsp ewd"><div class="eng2">${col(0)}${col(1)}</div><div class="fob">FOB : <b class="${fob==null?'a':'g'}">${fob==null?'XX':fob}</b> KG &nbsp; FLAP <b class="g">${flS}</b>${fl!==P.flaps&&!(run(0)||run(1))?' <b class="a">(bez hydrauliky)</b>':''}</div>
  ${tw?`<div class="warn">${tw}</div>`:''}<div class="memo">${m.map(x=>`<div class="${x[1]}">${x[0]}</div>`).join('')||'<div class="w">–</div>'}</div></div>`;
 let sd='';const o=O();
 if(P.sd==='ENG')sd=`<h4>ENG</h4><div class="g2">${[0,1].map(i=>{const x=e[i],sv=x.st==='start'&&x.n2<58;return `<div>ENG ${i+1}</div><div></div>
   <div>START VALVE <b class="${sv?'g':'w'}">${sv?'OPEN':'SHUT'}</b></div><div>IGN <b class="g">${x.st==='start'&&x.n2>=16&&x.n2<50?(i?'B':'A'):''}</b></div>
   ${(()=>{const bp=bleedOK(i)||(run(i)&&O()['bleed'+(i+1)]);return `<div>BLEED <b class="${bp?'g':'a'}">${bp?(run(i)&&!bleedOK(i)?'28':'35')+' PSI':'0 PSI'}</b></div>`})()}<div>OIL <b class="${x.n2>10?'g':'w'}">${Math.round(x.n2*0.6)} PSI</b></div>`}).join('')}</div>`;
 else sd=`<h4>WHEEL</h4><div class="g2"><div>PARK BRK <b class="${P.park?'g':'w'}">${P.park?'ON':'OFF'}</b></div><div>ACCU <b class="g">3000 PSI</b></div>
  <div>AUTO BRK <b class="${P.abrk?'g':'w'}">${P.abrk||'—'}</b></div><div>SPLRS <b class="${P.spoil==='ARM'?'g':'w'}">${P.spoil}</b></div>
  <div>HYD G/Y <b class="${run(0)||run(1)?'g':'a'}">${run(0)||run(1)?'3000':'LO PR'}</b></div><div>TRIM <b class="g">${trimS(P.trim10)}</b></div></div>`;
 return up+`<div class="dsp sd">${sd}<div class="sdk">${['ENG','WHEEL'].map(k=>`<button data-psd="${k}" aria-pressed="${P.sd===k}">${k}</button>`).join('')}</div></div>`}
function clrCard(){const f=MCDU.TD(),c=clr(),f0=F(),log=(P.atcLog||[]),sq0=(f.sq0||c.sq).split('').join(' ');return `<b>🗼 ATC – odletové povolení</b><p class="atc">„${f.fltNo}, cleared to ${f.to} via ${f0.sid} departure, runway ${f0.rwyDep}, climb ${c.altEn}, squawk ${sq0}. QNH ${f0.wd.qnh}.“</p>
 ${log.map(x=>`<p class="atc chg">⚠️ „${x.en}“<br><small>${x.cz}</small></p>`).join('')}<p class="note">Česky (platí teď): cíl ${f.to}, odlet ${f.sid} z dráhy ${f.rwyDep}, stoupej na <b>${c.altS}</b> (→ FCU ALT), kód odpovídače <b>${c.sq}</b> (→ ATC panel), tlak <b>QNH ${c.qnh}</b> (→ BARO na obou stranách + ISIS). Let ${f.fltNo} ${f.from} → ${f.to}.</p>`}
/* ---------- kontrola (cílový stav: na dráze, připraven ke vzletu) ---------- */
function checks(){const f=F(),o=O(),c=clr(),q=c.qnh,t=MCDU.thsNum();
 return[['EFIS CPT BARO = QNH '+q,P.baro[0]===q&&!P.std[0],1],['EFIS F/O BARO = QNH '+q,P.baro[1]===q&&!P.std[1],1],['ISIS BARO = QNH '+q,P.baro[2]===q&&!P.std[2]],
 ['FD 1 + FD 2 ON',P.fd[0]&&P.fd[1]],['FCU ALT = '+c.altS+' (povolení)',P.alt===c.alt,1],['XPDR kód '+c.sq,P.code===c.sq],['XPDR AUTO/ON + ALT RPTG ON',P.xpdr!=='STBY'&&P.altRpt],
 ['ENG 1 + ENG 2 běží',run(0)&&run(1),1],['ENG MODE zpět NORM',P.mode==='NORM'],['APU BLEED OFF po startu motorů',!o.apuBleed&&run(0)&&run(1)],
 ['ENG ANTI ICE '+(f.icing?'ON (námraza)':'OFF (bez námrazy)'),o.eai1===!!f.icing&&o.eai2===!!f.icing],
 ['GND SPLRS ARM',P.spoil==='ARM'],['FLAPS '+f.flaps+' (OFP) – i skutečná poloha',P.flaps===f.flaps&&Math.abs(P.flapAct-P.flaps)<0.02,1],
 ['PITCH TRIM = THS z MCDU'+(t!=null?' ('+trimS(Math.round(t*10))+')':''),t!=null&&Math.abs(t*10-P.trim10)<=1,1],['AUTO BRK MAX',P.abrk==='MAX'],
 ['T.O CONFIG test NORMAL (po posledních změnách)',toValid(),1],['PARK BRK OFF',!P.park],['TCAS TA/RA',P.tcas==='TA/RA',1],
 ['Světla: STROBE ON · LAND ON · NOSE T.O · RWY TURN OFF ON',o.strobe==='ON'&&o.landL==='ON'&&o.landR==='ON'&&o.nose==='T.O'&&o.rwyto==='ON']]}
function chk(){const c=checks(),ok=c.filter(x=>x[1]).length;$('pedChk').innerHTML=`<h3>Kontrola – připraven ke vzletu <span class="${ok===c.length?'ok':'mid'}">${ok}/${c.length}</span></h3><ul class="cl">${c.map(x=>`<li class="${x[1]?'ok':'bad'}">${x[1]?'✓':'✗'} ${x[0]}</li>`).join('')}</ul>`}
/* ---------- výuka ---------- */
function lesson(){const f=F(),c=clr(),q=c.qnh,t=MCDU.thsNum(),tS=t!=null?trimS(Math.round(t*10)):'UP 0.5';return[
 {t:'Před startem motorů',m:1,d:'Overhead je připravený (APU běží, ADIRS zarovnané) a MCDU vyplněné. Teď nastavíš přístroje podle povolení od ATC, nahodíš motory a připravíš letadlo ke vzletu.',a:'Přečti si nahoře <b>odletové povolení</b> a zmáčkni <b>Dál</b>.',h:['#pedClr']},
 {t:'Tlak – kapitán',h:['[data-rep=baro0]','[data-bw="0"]'],d:`Výškoměr musí ukazovat výšku nad mořem podle místního tlaku QNH. Kdyby zůstal na 1013, ukazoval by na zemi špatně (o 27 ft na každý hPa).`,a:`Nastav <b>BARO</b> na EFIS CPT na <code>${q}</code> šipkami (podržením jde rychleji).`,c:()=>P.baro[0]===q&&!P.std[0]},
 {t:'Tlak – druhý pilot',h:['[data-rep=baro1]','[data-bw="1"]'],d:'Častá chyba: tlak nastavený jen na jedné straně. Oba piloti musí mít stejné QNH – při kontrole se porovnávají výšky.',a:`Nastav <b>BARO</b> na EFIS F/O na <code>${q}</code>.`,c:()=>P.baro[1]===q&&!P.std[1]},
 {t:'Tlak – záložní přístroj',h:['[data-rep=baro2]','[data-bw="2"]'],d:'ISIS je záložní přístroj (rychlost, výška, horizont). Když selžou hlavní displeje, letíš podle něj – musí mít taky QNH.',a:`Nastav <b>ISIS BARO</b> na <code>${q}</code>.`,c:()=>P.baro[2]===q&&!P.std[2]},
 {t:'Navigační displej',h:['[data-ps=nd0] [data-v=ARC]','[data-ps=nd1] [data-v=ARC]'],d:'Na zemi se ND obvykle dává do režimu ARC (výseč dopředu) s malým rozsahem, aby byla vidět odletová trať.',a:'Přepni <b>ND MODE</b> na obou stranách na <b>ARC</b>.',c:()=>P.nd[0]==='ARC'&&P.nd[1]==='ARC'},
 {t:'Povolená výška',h:['[data-rep=alt]','[data-altstep]','[data-altw]'],d:`První výška z povolení se nastaví na FCU. Autopilot pak po vzletu nestoupne výš, dokud ATC nepovolí víc. ${c.alt>f.taDep?'Je nad převodní výškou (TA '+f.taDep+' ft), proto ji ATC řekne jako letovou hladinu.':''}`,a:`Nastav <b>FCU ALT</b> na <code>${c.alt}</code> (přepínač 100/1000 = velikost kroku).`,c:()=>P.alt===c.alt},
 {t:'Kód odpovídače',h:['[data-key]','#xpdrWin'],d:'Squawk je 4místný kód, podle kterého tě ATC pozná na radaru. Obsahuje jen číslice 0–7.',a:`Naťukej kód <code>${c.sq}</code> na ATC panelu.`,c:()=>P.code===c.sq},
 {t:'Odpovídač zapnout',h:['[data-ps=xpdr] [data-v=AUTO]'],d:'V AUTO se odpovídač sám zapíná a vypíná podle toho, jestli letadlo letí. Hlášení výšky (ALT RPTG) musí být ON.',a:'Přepni <b>XPDR</b> na <b>AUTO</b>.',c:()=>P.xpdr!=='STBY'&&P.altRpt},
 {t:'Parkovací brzda',m:1,h:['[data-ps=park]','[data-psd=WHEEL]'],d:'Při pushbacku a startu motorů musí být parkovací brzda zatažená. Na ECAM stránce WHEEL vidíš PARK BRK ON a tlak v akumulátoru.',a:'Zkontroluj <b>PARK BRK ON</b> a zmáčkni <b>Dál</b>.'},
 {t:'Maják (BEACON)',h:['#pedMain [data-sel=beacon] [data-v=ON]'],d:'Červený maják se zapíná těsně před pushbackem nebo startem motorů. Je to signál pro lidi na zemi: „Pozor, motory se roztáčejí.“',a:'Přepni <b>BEACON</b> na <b>ON</b> (dole v části Overhead – vybrané).',c:()=>O().beacon==='ON'},
 {t:'ENG MODE IGN/START',h:['[data-ps=mode] [data-v=IGN]'],d:'Přepnutí na IGN/START připraví zapalování a na dolním ECAM se otevře stránka ENG.',a:'Přepni <b>ENG MODE</b> na <b>IGN/START</b>.',c:()=>P.mode==='IGN'||run(0)&&run(1)},
 {t:'Motor 2',h:['[data-ps=master2] [data-v=ON]'],d:'Na Airbusu se obvykle startuje nejdřív motor 2 – ten pohání žlutou hydrauliku s parkovací brzdou. Vzduch pro startér jde z APU.',a:'Přepni <b>ENG MASTER 2</b> na <b>ON</b>.',c:()=>P.master[1]},
 {t:'Sleduj start motoru 2',h:['#pedEcam .ewd'],d:'Postup: START VALVE OPEN → N2 roste → při 16 % zapalování (IGN) → při 22 % palivo a zážeh (LIGHT UP, roste EGT) → N1 → při 58 % se ventil zavře → volnoběh. EGT nesmí přestřelit.',a:'Počkej, až bude motor 2 <b>AVAIL</b>.',c:()=>run(1)},
 {t:'Motor 1',h:['[data-ps=master1] [data-v=ON]'],d:'Teď druhý motor stejným postupem.',a:'Přepni <b>ENG MASTER 1</b> na <b>ON</b>.',c:()=>P.master[0]},
 {t:'Sleduj start motoru 1',h:['#pedEcam .ewd'],d:'Generátory motorů se samy připojí – na overheadu zhasne GEN FAULT.',a:'Počkej, až bude motor 1 <b>AVAIL</b>.',c:()=>run(0)},
 {t:'ENG MODE NORM',h:['[data-ps=mode] [data-v=NORM]'],d:'Po startu obou motorů se volič vrací do NORM. Zapalování už není potřeba.',a:'Přepni <b>ENG MODE</b> na <b>NORM</b>.',c:()=>P.mode==='NORM'},
 {t:'APU BLEED OFF',h:['#pedMain [data-pb=apuBleed]'],d:'Vzduch už dávají motory. APU BLEED se vypíná, aby se vzduch z APU a motorů nepral.',a:'Vypni <b>APU BLEED</b>.',c:()=>!O().apuBleed},
 {t:'Protinámrazová ochrana',h:['#pedMain [data-pb=eai1]','#pedMain [data-pb=eai2]'],d:f.icing?`Venku je ${f.wd.oat} °C a vlhko – to je námraza. V OFP je v RMKS „ENG A/I ON“. Zapni ji ještě před pojížděním.`:`Venku je ${f.wd.oat} °C bez vlhka – námraza nehrozí, ENG ANTI ICE zůstává OFF.`,a:f.icing?'Zapni <b>ENG 1</b> a <b>ENG 2</b> ANTI ICE.':'Nech ENG ANTI ICE <b>OFF</b>.',c:()=>O().eai1===!!f.icing&&O().eai2===!!f.icing},
 {t:'APU vypnout',h:['#pedMain [data-pb=apuMaster]'],d:'Proud dávají generátory motorů, APU už není potřeba (šetří palivo).',a:'Vypni <b>APU MASTER SW</b>.',c:()=>!O().apuMaster},
 {t:'Spoilery',h:['[data-ps=spoil] [data-v=ARM]'],d:'Armované spoilery se při přerušeném vzletu nebo po přistání samy vysunou a „přitlačí“ letadlo k zemi.',a:'Přepni <b>SPEED BRAKE</b> na <b>ARM</b>.',c:()=>P.spoil==='ARM'},
 {t:'Klapky',h:[`[data-ps=flaps] [data-v="${f.flaps}"]`],d:`Klapky podle OFP a MCDU PERF TAKE OFF: FLP ${f.flaps}${f.flaps===1?' (na zemi se ukáže 1+F)':''}. Musí sedět s tím, co je v MCDU, jinak ECAM ohlásí FLAP/MCDU DISAGREE.`,a:`Dej páku klapek na <b>${f.flaps}</b> a počkej, až dojedou.`,c:()=>P.flaps===f.flaps&&Math.abs(P.flapAct-P.flaps)<0.02},
 {t:'Trim',h:['[data-rep=trim]','[data-trimw]'],d:'Trim výškovky (THS) podle těžiště – stejná hodnota jako za lomítkem na PERF TAKE OFF (FLAPS/THS).',a:`Nastav <b>PITCH TRIM</b> na <code>${tS}</code>.`,c:()=>t!=null&&Math.abs(t*10-P.trim10)<=1},
 {t:'Autobrzdy',h:['[data-abrk=MAX]'],d:'MAX při vzletu = při přerušeném vzletu letadlo samo naplno brzdí.',a:'Zmáčkni <b>AUTO BRK MAX</b>.',c:()=>P.abrk==='MAX'},
 {t:'Pojíždění',h:['[data-ps=park] [data-v=OFF]'],d:'Máš povolení k pojíždění – parkovací brzda se uvolní. (Test T.O CONFIG s ní zataženou by ohlásil PARK BRK ON.)',a:'Přepni <b>PARK BRK</b> na <b>OFF</b>.',c:()=>!P.park},
 {t:'T.O CONFIG test',h:['[data-toc]'],d:'Test zkontroluje klapky, trim, brzdu, spoilery a rychlosti v MCDU. Když je něco špatně, zazní varování a na ECAM je napsané co.',a:'Zmáčkni <b>T.O CONFIG</b>.',c:()=>toValid()},
 {t:'T.O MEMO',m:1,h:['#pedEcam .ewd .memo'],d:'Na horním ECAM musí být celé T.O MEMO zelené: AUTO BRK MAX, SIGNS ON, CABIN READY, SPLRS ARM, FLAPS T.O, T.O CONFIG NORMAL. Modrá položka = ještě chybí.',a:'Zkontroluj zelené T.O MEMO a zmáčkni <b>Dál</b>.'},
 {t:'Vstup na dráhu – TCAS',h:['[data-ps=tcas] [data-v="TA/RA"]'],d:'TCAS hlídá okolní letadla. TA/RA = upozorní i poradí úhyb. V STBY nebo jen TA by tě nechránil – častá chyba.',a:'Přepni <b>TCAS</b> na <b>TA/RA</b>.',c:()=>P.tcas==='TA/RA'},
 {t:'Vstup na dráhu – světla',h:['#pedMain [data-sel=strobe] [data-v=ON]','#pedMain [data-sel=landL] [data-v=ON]','#pedMain [data-sel=landR] [data-v=ON]','#pedMain [data-sel=nose] [data-v="T.O"]','#pedMain [data-sel=rwyto] [data-v=ON]'],d:'Při vstupu na dráhu: STROBE ON (záblesky), přistávací světla ON, příďové světlo T.O, boční RWY TURN OFF ON. Ať tě všichni vidí.',a:'Nastav <b>STROBE ON, LAND L+R ON, NOSE T.O, RWY TURN OFF ON</b>.',c:()=>{const o=O();return o.strobe==='ON'&&o.landL==='ON'&&o.landR==='ON'&&o.nose==='T.O'&&o.rwyto==='ON'}},
 {t:'Připraven ke vzletu! 🎉',m:1,end:1,d:'Hotovo: přístroje podle povolení, motory běží, konfigurace ověřená testem, světla a TCAS na dráhu. Teď si to zkus bez výuky – nebo rovnou v Přezkoušení.',a:'Zmáčkni <b>Dokončit</b>.'}]}
function lessonTick(){if(!L.on)return;const st=lesson();let g=0;while(L.i<st.length&&!st[L.i].m&&st[L.i].c&&st[L.i].c()&&g++<40)L.i++;if(L.i>=st.length)L.i=st.length-1}
function lessonBar(){const b=$('pedLesson');if(!L.on){b.hidden=true;return}const st=lesson(),s=st[L.i];b.hidden=false;
 const h=`<div class="lb-top"><span class="lb-n">Výuka před startem · krok ${L.i+1}/${st.length}</span><div class="lb-prog"><i style="width:${Math.round(L.i/(st.length-1)*100)}%"></i></div></div><b class="lb-t">${s.t}</b><p class="lb-a">${s.a}</p><p class="lb-d">${s.d}</p>
 <div class="lb-btn"><button class="btn" id="pPrev" ${L.i?'':'disabled'}>◀ Zpět</button><button class="btn ${s.m?'pri':''}" id="pNext">${s.end?'Dokončit':s.m?'Dál ▶':'Přeskočit'}</button><button class="btn" id="pStop">Ukončit výuku</button></div>`;
 if(b._h!==h){b.innerHTML=h;b._h=h;$('pPrev').onclick=()=>{L.i=Math.max(0,L.i-1);render();save()};$('pNext').onclick=()=>{if(s.end){L.on=false;typeof BADGE!=='undefined'&&BADGE.award('ped')}else L.i++;render();save()};$('pStop').onclick=()=>{L.on=false;render();save()}}}
const setH=(el,h)=>{if(el&&el._h!==h){el.innerHTML=h;el._h=h}};
function render(){const v=$('v-ped');if(!v)return;lessonTick();
 setH($('pedClr'),clrCard());setH($('pedEcam'),mip());setH($('pedGlare'),glare());setH($('pedMain'),pedestal());
 const hb=$('pedHint');hb.textContent=Date.now()-hintT<5000?hintMsg:'';hb.hidden=!hb.textContent;
 v.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'));lessonBar();
 if(L.on)for(const h of lesson()[L.i].h||[])v.querySelectorAll(h).forEach(e=>e.classList.add('hl'));
 $('pedFast').checked=O().fast;chk()}
function bind(){const v=$('v-ped');
 v.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-rep]');if(!b)return;e.preventDefault();SND.unlock();repStart(b)});
 ['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,repStop));
 v.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.rep){if(e.detail===0)rep(b.dataset.rep,+b.dataset.d);return}handle(b)});
 v.addEventListener('change',e=>{if(e.target.id==='pedFast'){OVH.O.fast=e.target.checked;OVH.save()}});
 $('pedLearn').onclick=()=>{startLesson()};
 $('pedReset').onclick=()=>{reset(null,true);if(!MCDU.perfReady())MCDU.autofill();render()}}
function handle(b){
  if(b.closest('.ovhmini')&&OVH.handle(b)){render();return true}
  const p=b.closest('[data-ps]');if(p&&b.dataset.v!=null){SND.click();PS[p.dataset.ps][3](b.dataset.v);render();save();return true}
  if(b.closest('[data-altstep]')){SND.click();P.altStep=+b.dataset.v;render();save();return}
  if(b.dataset.std!=null){SND.click();const i=+b.dataset.std;P.std[i]=!P.std[i];render();save();return}
  if(b.dataset.fd!=null){SND.click();P.fd[+b.dataset.fd]=!P.fd[+b.dataset.fd];render();save();return}
  if(b.dataset.ls!=null){SND.click();P.ls[+b.dataset.ls]=!P.ls[+b.dataset.ls];render();save();return}
  if(b.dataset.abrk){SND.click();P.abrk=P.abrk===b.dataset.abrk?null:b.dataset.abrk;render();save();return}
  if(b.dataset.key){SND.key();if(!pwr())return;const k=b.dataset.key;if(k==='CLR')P.codeIn='';else{P.codeIn+=k;if(P.codeIn.length===4){P.code=P.codeIn;P.codeIn=''}}render();save();return}
  if(b.dataset.ident!=null){SND.key();return}
  if(b.dataset.toc!=null){SND.click();toTest();return true}
  if(b.dataset.psd){SND.key();P.sd=b.dataset.psd;render();save();return}
  if(b.dataset.mw!=null){SND.click();SND.bellStop();P.mw=P.mc=false;render();save();return}return false}
function reset(fn,ovhReady){P=blank();bothPrev=null;L.on=false;if(ovhReady)OVH.reset(null,true);if(fn)fn(P);save();render()}
function startLesson(){reset(null,true);let pre=false;if(!MCDU.perfReady()){MCDU.autofill();pre=true}L={on:true,i:0};save();render();
 if(pre){hintMsg='MCDU jsem předvyplnil podle OFP, ať můžeš rovnou trénovat přípravu před startem.';hintT=Date.now();render()}window.scrollTo({top:0,behavior:'smooth'})}
function atc(k,en,cz){P.atcLog=(P.atcLog||[]).concat([{k,en,cz,ack:false}]);save();SND.chime(2);showAtc();render()}
function showAtc(){const d=$('atcPop'),m=(P.atcLog||[]).filter(x=>!x.ack);if(!m.length){d.hidden=true;return}
 d.innerHTML=`<div class="atc-box"><div class="atc-h">🗼 ATC volá ${MCDU.F.fltNo}</div>${m.map(x=>`<p class="atc">„${x.en}“</p><p>${x.cz}</p>`).join('')}<button class="btn pri" id="atcOk">WILCO – rozumím</button></div>`;d.hidden=false;
 $('atcOk').onclick=()=>{SND.click();P.atcLog.forEach(x=>x.ack=true);save();d.hidden=true;render()}}
function quickReady(){const f=F();OVH.reset(O=>{O.apuBleed=false;O.apuMaster=false;O.apuAvail=false;O.apuN=0;O.apuFlap=0;O.beacon='ON';O.eai1=O.eai2=!!f.icing},true);
 if(!MCDU.perfReady())MCDU.autofill();const c=clr(),t=MCDU.thsNum();P=blank();bothPrev=null;L.on=false;
 Object.assign(P,{baro:[c.qnh,c.qnh,c.qnh],nd:['ARC','ARC'],alt:c.alt,code:c.sq,xpdr:'AUTO',mode:'NORM',master:[true,true],spoil:'ARM',flaps:f.flaps,flapAct:f.flaps,trim10:Math.round((t||0.5)*10),abrk:'MAX',park:true});
 P.eng=[0,1].map(()=>({n2:68.5,n1:19.5,egt:420,ff:280,st:'run'}));P.log={order:[1,0],beaconOK:true,ignOK:true,adirsOK:true,parkOK:true};save();render();OVH.render()}
return{init(){bind();render();showAtc()},handle,ps,quickReady,atc,showAtc,render,checks,run,eng:i=>P.eng[i],get P(){return P},save,reset,startLesson,clr,toValid,trimS};
})();

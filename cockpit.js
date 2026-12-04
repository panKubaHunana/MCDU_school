/* ===== Overhead panel A320neo – cold & dark (cvičný, zjednodušený) ===== */
'use strict';
const OVH=(()=>{
const $=id=>document.getElementById(id);
const ld=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const st=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const blank=()=>({bat1:false,bat2:false,gpu:true,ext:false,apuGen:true,gen1:true,gen2:true,busTie:true,
 apuMaster:false,apuStart:false,apuN:0,apuEgt:0,apuFlap:0,apuAvail:false,apuBleed:false,apuFireTested:false,eng1FireTested:false,eng2FireTested:false,
 ir:[0,0,0],irT:[0,0,0],onBat:[0,0,0],
 pumps:{L1:false,L2:false,C1:false,C2:false,R1:false,R2:false},
 strobe:'OFF',beacon:'OFF',wing:'OFF',navlogo:'OFF',rwyto:'OFF',landL:'RETRACT',landR:'RETRACT',nose:'OFF',
 belts:'OFF',smoke:'OFF',emer:'OFF',
 pack1:true,pack2:true,xbleed:'AUTO',bleed1:true,bleed2:true,
 wai:false,eai1:false,eai2:false,probe:'AUTO',crewOxy:false,
 sd:'ELEC',fast:true,fireTest:null});
let O=Object.assign(blank(),ld('ovh-state',{}));O.fireTest=null;
let L=Object.assign({on:false,i:0},ld('ovh-lesson',{}));
const save=()=>{st('ovh-state',O);st('ovh-lesson',L)};
/* ---------- odvozené stavy ---------- */
const dc=()=>O.bat1||O.bat2||ac();
const engRun=i=>typeof PED!=='undefined'&&PED.run(i);
const ac=()=>(O.ext&&O.gpu)||(O.apuAvail&&O.apuGen)||(engRun(0)&&O.gen1)||(engRun(1)&&O.gen2);
const batV=n=>{const b=n===1?O.bat1:O.bat2;return ac()&&b?28.0:(b?25.6:25.8)};
const aligned=i=>O.ir[i]>0&&O.irT[i]<=0;
const ALIGN_S=()=>O.fast?45:420, APU_S=()=>O.fast?14:60;
const fuelKg=()=>{const t=ld('mcdu-tablet',null);return t&&t.loaded?Math.round(t.loaded.fuel/2.20462):null};
/* ---------- simulace ---------- */
let lastT=performance.now();
function tick(){const now=performance.now(),dt=Math.min(0.5,(now-lastT)/1000);lastT=now;let ch=false;
 // APU
 const tgtFlap=O.apuMaster&&dc()?1:0;if(O.apuFlap!==tgtFlap){O.apuFlap=Math.max(0,Math.min(1,O.apuFlap+(tgtFlap?dt/3:-dt/3)));ch=true}
 if(O.apuMaster&&O.apuStart&&O.apuFlap>=1&&dc()){if(O.apuN<100){O.apuN=Math.min(100,O.apuN+dt*100/APU_S());ch=true}
  O.apuEgt=O.apuN<60?Math.round(150+O.apuN*11):Math.round(810-(O.apuN-60)*6.5);
  if(O.apuN>=95&&!O.apuAvail){O.apuAvail=true;O.apuStart=false;ch=true}}
 else if(!O.apuMaster){if(O.apuN>0){O.apuN=Math.max(0,O.apuN-dt*100/25);O.apuEgt=Math.max(20,Math.round(O.apuEgt-dt*40));ch=true}if(O.apuAvail){O.apuAvail=false;O.apuBleed&&0;ch=true}O.apuStart=false}
 SND.apu(O.apuN/100);
 // ADIRS
 for(let i=0;i<3;i++){if(O.ir[i]>0&&O.irT[i]>0&&dc()){O.irT[i]=Math.max(0,O.irT[i]-dt);ch=true}if(O.onBat[i]>0){O.onBat[i]=Math.max(0,O.onBat[i]-dt);ch=true}}
 if(ch){render();save();if(typeof PED!=='undefined')PED.render()}}
setInterval(tick,250);
/* ---------- ovládací prvky ---------- */
const PB={ // id: [label, getOn, toggle, lampTop(state)->[text,cls]|null, lampBot->[text,cls]|null]
 bat1:['BAT 1',()=>O.bat1,()=>O.bat1=!O.bat1,()=>null,()=>O.bat1?null:['OFF','w']],
 bat2:['BAT 2',()=>O.bat2,()=>O.bat2=!O.bat2,()=>null,()=>O.bat2?null:['OFF','w']],
 ext:['EXT PWR',()=>O.ext,()=>{if(O.gpu)O.ext=!O.ext},()=>O.gpu&&!O.ext&&dc()?['AVAIL','g']:null,()=>O.ext?['ON','b']:null],
 apuGen:['APU GEN',()=>O.apuGen,()=>O.apuGen=!O.apuGen,()=>null,()=>O.apuGen?null:['OFF','w']],
 gen1:['GEN 1',()=>O.gen1,()=>O.gen1=!O.gen1,()=>dc()&&O.gen1&&!engRun(0)?['FAULT','a']:null,()=>O.gen1?null:['OFF','w']],
 gen2:['GEN 2',()=>O.gen2,()=>O.gen2=!O.gen2,()=>dc()&&O.gen2&&!engRun(1)?['FAULT','a']:null,()=>O.gen2?null:['OFF','w']],
 apuMaster:['APU MASTER SW',()=>O.apuMaster,()=>{O.apuMaster=!O.apuMaster;if(!O.apuMaster){O.apuStart=false;O.apuBleed=false}},()=>null,()=>O.apuMaster&&dc()?['ON','b']:null],
 apuStart:['APU START',()=>O.apuStart,()=>{if(O.apuMaster&&O.apuFlap>=1&&!O.apuAvail&&dc())O.apuStart=true;else if(!O.apuMaster)hint('Nejdřív APU MASTER SW')},()=>O.apuAvail?['AVAIL','g']:null,()=>O.apuStart?['ON','b']:null],
 apuBleed:['APU BLEED',()=>O.apuBleed,()=>{O.apuBleed=!O.apuBleed;if(O.apuBleed&&!O.apuAvail)hint('APU ještě není AVAIL – BLEED se otevře až potom')},()=>null,()=>O.apuBleed&&dc()?['ON','b']:null],
 pack1:['PACK 1',()=>O.pack1,()=>O.pack1=!O.pack1,()=>null,()=>O.pack1?null:['OFF','w']],
 pack2:['PACK 2',()=>O.pack2,()=>O.pack2=!O.pack2,()=>null,()=>O.pack2?null:['OFF','w']],
 bleed1:['ENG 1 BLEED',()=>O.bleed1,()=>O.bleed1=!O.bleed1,()=>null,()=>O.bleed1?null:['OFF','w']],
 bleed2:['ENG 2 BLEED',()=>O.bleed2,()=>O.bleed2=!O.bleed2,()=>null,()=>O.bleed2?null:['OFF','w']],
 wai:['WING',()=>O.wai,()=>O.wai=!O.wai,()=>null,()=>O.wai&&dc()?['ON','b']:null],
 eai1:['ENG 1',()=>O.eai1,()=>O.eai1=!O.eai1,()=>null,()=>O.eai1&&dc()?['ON','b']:null],
 eai2:['ENG 2',()=>O.eai2,()=>O.eai2=!O.eai2,()=>null,()=>O.eai2&&dc()?['ON','b']:null],
 crewOxy:['CREW SUPPLY',()=>O.crewOxy,()=>O.crewOxy=!O.crewOxy,()=>null,()=>O.crewOxy?null:['OFF','w']],
};
['L1','L2','C1','C2','R1','R2'].forEach(p=>{const lab={L1:'L TK 1',L2:'L TK 2',C1:'CTR L',C2:'CTR R',R1:'R TK 1',R2:'R TK 2'}[p];
 PB['p'+p]=[lab,()=>O.pumps[p],()=>O.pumps[p]=!O.pumps[p],()=>O.pumps[p]&&dc()&&!ac()?['FAULT','a']:null,()=>O.pumps[p]?null:['OFF','w']]});
const SEL={ // id:[label, options, key]
 strobe:['STROBE',['ON','AUTO','OFF']],beacon:['BEACON',['ON','OFF']],wing:['WING',['ON','OFF']],navlogo:['NAV & LOGO',['2','1','OFF']],
 rwyto:['RWY TURN OFF',['ON','OFF']],landL:['LAND L',['ON','OFF','RETRACT']],landR:['LAND R',['ON','OFF','RETRACT']],nose:['NOSE',['T.O','TAXI','OFF']],
 belts:['SEAT BELTS',['ON','OFF']],smoke:['NO SMOKING',['ON','AUTO','OFF']],emer:['EMER EXIT LT',['ON','ARM','OFF']],
 xbleed:['X BLEED',['SHUT','AUTO','OPEN']],probe:['PROBE/WINDOW HEAT',['ON','AUTO']]};
const IRS=['OFF','NAV','ATT'];
let hintMsg='',hintT=0;function hint(m){hintMsg=m;hintT=Date.now();SND.caution()}
/* ---------- render ---------- */
const lamp=l=>l?`<span class="lp ${l[1]}">${l[0]}</span>`:'<span class="lp"></span>';
const pb=id=>{const p=PB[id];return `<button class="pb" data-pb="${id}" aria-pressed="${p[1]()}"><span class="pbw">${lamp(p[3]())}${lamp(p[4]())}</span><span class="pbl">${p[0]}</span></button>`};
const ROT={xbleed:1};const rk=(n,k)=>`<span class="rk" style="--a:${n>1?Math.round(-50+100*k/(n-1)):0}deg" aria-hidden="true"></span>`;
const sel=id=>{const s=SEL[id],r=ROT[id];return `<div class="sel${r?' rot':''}" data-sel="${id}"><span class="pbl">${s[0]}</span><div class="swr">${r?rk(s[1].length,Math.max(0,s[1].indexOf(O[id]))):''}<div class="sw">${s[1].map(o=>`<button data-v="${o}" aria-pressed="${O[id]===o}">${o}</button>`).join('')}</div></div></div>`};
const irs=i=>`<div class="sel irs rot" data-ir="${i}"><span class="pbl">IR ${i+1}</span><div class="lamps">${lamp(O.ir[i]>0&&O.irT[i]>0&&dc()?['ALIGN','w']:null)}${lamp(O.onBat[i]>0?['ON BAT','a']:null)}</div><div class="swr">${rk(3,O.ir[i])}<div class="sw">${IRS.map((o,k)=>`<button data-v="${k}" aria-pressed="${O.ir[i]===k}">${o}</button>`).join('')}</div></div></div>`;
const test=(id,lab,aria)=>`<div class="firegrp"><span class="gl big">${lab}</span><div class="fh" data-fh="${id}" aria-hidden="true"><b>FIRE</b><small>PUSH</small></div><button class="tst" data-test="${id}" aria-label="${aria||lab} – podrž">TEST<small>podrž</small></button></div>`;
function panels(){return[ // pořadí a oblasti podle skutečného overheadu A320neo (levý sloupec / střed / spodní řada)
 ['ADIRS',`<div class="orow">${irs(0)}${irs(2)}${irs(1)}</div>`,'adirs'],
 ['OXYGEN',`<div class="orow">${pb('crewOxy')}</div>`,'oxy'],
 ['FIRE',`<div class="orow fire">${test('eng1Fire','ENG 1','ENG 1 FIRE TEST')}${test('apuFire','APU','APU FIRE TEST')}${test('eng2Fire','ENG 2','ENG 2 FIRE TEST')}</div>`,'fire'],
 ['FUEL',`<div class="orow nw syn"><div class="grp"><span class="gl">L TK PUMPS</span><div class="orow">${pb('pL1')}${pb('pL2')}</div></div><div class="grp"><span class="gl">CTR TK PUMPS</span><div class="orow">${pb('pC1')}${pb('pC2')}</div></div><div class="grp"><span class="gl">R TK PUMPS</span><div class="orow">${pb('pR1')}${pb('pR2')}</div></div></div>`,'fuel'],
 ['ELEC',`<div class="bat">${[1,2].map(n=>`<div class="vdisp" data-id="batv">BAT ${n}<b>${batV(n).toFixed(1)} V</b></div>`).join('')}</div>
  <div class="orow">${pb('bat1')}${pb('bat2')}</div><div class="orow nw syn">${pb('gen1')}${pb('apuGen')}${pb('ext')}${pb('gen2')}</div>
  <label class="gpu"><input type="checkbox" id="gpuChk" ${O.gpu?'checked':''}> Pozemní zdroj (GPU) připojen</label>`,'elec'],
 ['AIR COND',`<div class="orow nw syn">${pb('bleed1')}${pb('apuBleed')}${pb('bleed2')}</div><div class="orow nw">${pb('pack1')}${sel('xbleed')}${pb('pack2')}</div>`,'air'],
 ['ANTI ICE',`<div class="orow nw">${pb('wai')}${pb('eai1')}${pb('eai2')}${sel('probe')}</div>`,'ice'],
 ['EXT LT',`<div class="orow">${['strobe','beacon','wing','navlogo','rwyto','landL','landR','nose'].map(sel).join('')}</div>`,'extlt'],
 ['APU',`<div class="orow">${pb('apuMaster')}${pb('apuStart')}</div>`,'apu'],
 ['SIGNS',`<div class="orow">${['belts','smoke','emer'].map(sel).join('')}</div>`,'signs']]}
function ecam(){
 if(!ac()){return `<div class="dsp off">${dc()?'<span>ECAM bez AC napájení</span><small>zapni EXT PWR nebo APU GEN</small>':'<span>tma – cold & dark</span>'}</div><div class="dsp off"></div>`}
 const fob=fuelKg(),memo=[];
 if(O.apuAvail)memo.push(['APU AVAIL','g']);if(O.apuAvail&&O.apuBleed)memo.push(['APU BLEED','g']);
 if(O.belts==='ON')memo.push(['SEAT BELTS','g']);if(O.smoke!=='OFF')memo.push(['NO SMOKING','g']);
 if(O.wai)memo.push(['WING A.ICE','g']);if(O.eai1||O.eai2)memo.push(['ENG A.ICE','g']);
 const irAl=[0,1,2].filter(i=>O.ir[i]>0&&O.irT[i]>0);if(irAl.length)memo.push([`IR IN ALIGN ${Math.ceil(Math.max(...irAl.map(i=>O.irT[i]))/60)} MN`,'g']);
 if(O.ir.some(x=>x===0))memo.push(['IR NOT ALIGNED','a']);
 if(O.emer!=='ARM'&&O.emer!=='ON')memo.push(['EMER EXIT LT OFF','a']);
 if(O.apuBleed&&(O.bleed1||O.bleed2)&&O.xbleed==='SHUT')memo.push(['BLEED X-BLEED SHUT','a']);
 if(O.fireTest)memo.unshift([O.fireTest==='apuFire'?'APU FIRE':'ENG '+O.fireTest[3]+' FIRE','r']);
 const up=`<div class="dsp ewd"><div class="eng">${[1,2].map(n=>{const e=typeof PED!=='undefined'?PED.eng(n-1):null;return `<div><small>N1 ENG ${n}</small><b class="${e&&e.n1>1?'g':''}">${e&&e.n1>1?e.n1.toFixed(1):'--.-'}</b></div>`}).join('')}</div>
  <div class="fob">FOB : <b class="${fob==null?'a':'g'}">${fob==null?'XX':fob}</b> KG</div><div class="memo">${memo.map(m=>`<div class="${m[1]}">${m[0]}</div>`).join('')||'<div class="w">–</div>'}</div></div>`;
 const p=O.sd;let sd='';
 if(p==='ELEC')sd=`<h4>ELEC</h4><div class="g2"><div>BAT 1 <b class="${O.bat1?'g':'w'}">${batV(1).toFixed(1)} V</b></div><div>BAT 2 <b class="${O.bat2?'g':'w'}">${batV(2).toFixed(1)} V</b></div>
  <div>EXT PWR <b class="${O.ext?'g':'w'}">${O.ext?'115 V 400 HZ':'—'}</b></div><div>APU GEN <b class="${O.apuAvail&&O.apuGen?'g':'w'}">${O.apuAvail&&O.apuGen?(O.ext?'STBY':'115 V 400 HZ'):'—'}</b></div>
  ${[1,2].map(n=>`<div>GEN ${n} <b class="${engRun(n-1)&&O['gen'+n]?'g':'a'}">${engRun(n-1)&&O['gen'+n]?'115 V 400 HZ':O['gen'+n]?'OFF (ENG)':'OFF'}</b></div>`).join('')}</div>`;
 else if(p==='APU')sd=`<h4>APU</h4><div class="g2"><div>N <b class="g">${Math.round(O.apuN)} %</b></div><div>EGT <b class="g">${Math.round(O.apuEgt)} °C</b></div>
  <div>FLAP <b class="${O.apuFlap>=1?'g':'w'}">${O.apuFlap>=1?'OPEN':O.apuFlap>0?'MOVING':'CLOSED'}</b></div><div>BLEED <b class="${O.apuBleed&&O.apuAvail?'g':'w'}">${O.apuBleed&&O.apuAvail?'OPEN':'CLOSED'}</b></div>
  <div>STATUS <b class="${O.apuAvail?'g':'w'}">${O.apuAvail?'AVAIL':O.apuStart?'STARTING':'—'}</b></div></div>`;
 else if(p==='FUEL')sd=`<h4>FUEL</h4><div class="g2"><div>FOB <b class="${fob==null?'a':'g'}">${fob==null?'nenaloženo (tablet)':fob+' KG'}</b></div><div></div>
  ${Object.entries(O.pumps).map(([k,v])=>`<div>PUMP ${k} <b class="${v?'g':'a'}">${v?'ON':'OFF'}</b></div>`).join('')}</div>`;
 else sd=`<h4>BLEED</h4><div class="g2"><div>APU BLEED <b class="${O.apuBleed&&O.apuAvail?'g':'w'}">${O.apuBleed&&O.apuAvail?'OPEN':'SHUT'}</b></div><div>X BLEED <b class="g">${O.xbleed}</b></div>
  <div>PACK 1 <b class="${O.pack1?'g':'a'}">${O.pack1?(O.apuBleed&&O.apuAvail?'FLOW':'NO AIR'):'OFF'}</b></div><div>PACK 2 <b class="${O.pack2?'g':'a'}">${O.pack2?(O.apuBleed&&O.apuAvail?'FLOW':'NO AIR'):'OFF'}</b></div></div>`;
 return up+`<div class="dsp sd">${sd}<div class="sdk">${['ELEC','APU','FUEL','BLEED'].map(k=>`<button data-sd="${k}" aria-pressed="${O.sd===k}">${k}</button>`).join('')}</div></div>`}
/* ---------- výuka cold & dark ---------- */
const LESSON=[
 {t:'Cold & dark',m:1,d:'Letadlo je úplně bez proudu. Postupně ho „probudíš“: baterie → vnější zdroj → navigace → APU → palivo → světla a znamení. Pořadí je důležité.',a:'Zmáčkni <b>Dál</b>.'},
 {t:'Napětí baterií',m:1,h:['[data-id=batv]'],d:'Před zapnutím zkontroluj napětí baterií na panelu ELEC. Musí být aspoň 25,5 V, jinak by baterie nemusely nastartovat APU.',a:'Podívej se na displeje BAT 1 a BAT 2 (25,8 V = OK) a zmáčkni <b>Dál</b>.'},
 {t:'BAT 1',h:['[data-pb=bat1]'],d:'Baterie napájí základní systémy. Zhasne nápis OFF = baterie je v režimu AUTO.',a:'Zmáčkni <b>BAT 1</b>.',c:()=>O.bat1},
 {t:'BAT 2',h:['[data-pb=bat2]'],d:'Druhá baterie. Obě jsou potřeba pro start APU.',a:'Zmáčkni <b>BAT 2</b>.',c:()=>O.bat2},
 {t:'Vnější zdroj',h:['[data-pb=ext]'],d:'Zelené AVAIL = pozemní zdroj (GPU) je připojený a dává proud. Po zapnutí se rozsvítí modré ON a naskočí obrazovky ECAM.',a:'Zmáčkni <b>EXT PWR</b>.',c:()=>O.ext&&ac()},
 {t:'Kyslík posádky',h:['[data-pb=crewOxy]'],d:'Ventil přívodu kyslíku do masek posádky. Na zemi se otevírá při přípravě kokpitu.',a:'Zmáčkni <b>CREW SUPPLY</b> (zhasne OFF).',c:()=>O.crewOxy},
 {t:'ADIRS 1',h:['[data-ir="0"] [data-v="1"]'],d:'ADIRS jsou setrvačné navigační jednotky (gyroskopy + akcelerometry). Zarovnávají se několik minut a letadlo se při tom nesmí hýbat. Proto se zapínají brzy.',a:'Přepni <b>IR 1</b> na <b>NAV</b>.',c:()=>O.ir[0]===1},
 {t:'ADIRS 3',h:['[data-ir="2"] [data-v="1"]'],d:'Třetí jednotka je záložní.',a:'Přepni <b>IR 3</b> na <b>NAV</b>.',c:()=>O.ir[2]===1},
 {t:'ADIRS 2',h:['[data-ir="1"] [data-v="1"]'],d:'Všechny tři běží. Bílé ALIGN = probíhá zarovnání. Zatím pokračuj dál.',a:'Přepni <b>IR 2</b> na <b>NAV</b>.',c:()=>O.ir[1]===1},
 {t:'Navigační světla',h:['[data-sel=navlogo] [data-v="1"]'],d:'NAV & LOGO svítí vždy, když je letadlo pod proudem – je vidět, že je „živé“.',a:'Přepni <b>NAV & LOGO</b> na <b>1</b>.',c:()=>O.navlogo!=='OFF'},
 {t:'Znamení – pásy',h:['[data-sel=belts] [data-v=ON]'],d:'Znamení pro cestující. SEAT BELTS se zapíná před nástupem cestujících.',a:'Přepni <b>SEAT BELTS</b> na <b>ON</b>.',c:()=>O.belts==='ON'},
 {t:'Znamení – kouření',h:['[data-sel=smoke] [data-v=AUTO]'],d:'NO SMOKING v AUTO se rozsvítí samo podle polohy podvozku.',a:'Přepni <b>NO SMOKING</b> na <b>AUTO</b>.',c:()=>O.smoke==='AUTO'},
 {t:'Nouzová světla',h:['[data-sel=emer] [data-v=ARM]'],d:'V ARM se nouzové osvětlení samo rozsvítí při výpadku proudu. ECAM jinak hlásí EMER EXIT LT OFF.',a:'Přepni <b>EMER EXIT LT</b> na <b>ARM</b>.',c:()=>O.emer==='ARM'},
 {t:'Test požáru APU',h:['[data-test=apuFire]'],d:'Před startem APU se testuje jeho požární systém – musí se ozvat zvonek a rozsvítit kontrolky. Tlačítko drž, dokud test neproběhne.',a:'<b>Podrž</b> APU FIRE TEST asi 2 sekundy.',c:()=>O.apuFireTested},
 {t:'APU MASTER',h:['[data-pb=apuMaster]'],d:'APU je malá turbína v ocase. Dává elektřinu a vzduch, dokud neběží motory. MASTER SW otevře klapku sání (na ECAM stránce APU uvidíš FLAP OPEN).',a:'Zmáčkni <b>APU MASTER SW</b> a pak otevři stránku <b>APU</b> na ECAM.',c:()=>O.apuMaster},
 {t:'APU START',h:['[data-pb=apuStart]'],d:'Start jde až po otevření klapky (asi 3 s). Sleduj otáčky N a teplotu EGT na ECAM.',a:'Zmáčkni <b>APU START</b>.',c:()=>O.apuStart||O.apuAvail},
 {t:'Čekej na AVAIL',h:['[data-pb=apuStart]'],d:'Při N ≥ 95 % se rozsvítí zelené AVAIL – APU je připravené dávat proud a vzduch.',a:'Počkej na zelené <b>AVAIL</b>.',c:()=>O.apuAvail},
 {t:'APU BLEED',h:['[data-pb=apuBleed]'],d:'Vzduch z APU pro klimatizaci (PACKy) a později pro start motorů.',a:'Zmáčkni <b>APU BLEED</b>.',c:()=>O.apuBleed&&O.apuAvail},
 {t:'Palivová čerpadla',h:['[data-pb=pL1]','[data-pb=pL2]','[data-pb=pC1]','[data-pb=pC2]','[data-pb=pR1]','[data-pb=pR2]'],d:'Šest čerpadel – 2 v každém křídle a 2 ve středové nádrži. Pro start motorů musí běžet.',a:'Zapni všech <b>6 čerpadel</b> (zhasne OFF).',c:()=>Object.values(O.pumps).every(Boolean)},
 {t:'ECAM – palivo',h:['[data-sd=FUEL]'],d:'Na stránce FUEL zkontroluj množství paliva (FOB). Musí odpovídat BLOCK FUEL z OFP – palivo nakládáš v tabletu v části MCDU.',a:'Zmáčkni na ECAM <b>FUEL</b>.',c:()=>O.sd==='FUEL'},
 {t:'Zarovnání ADIRS',h:['[data-ir="0"]','[data-ir="1"]','[data-ir="2"]'],d:'Mezitím se zarovnávají ADIRS. Až zhasnou všechna ALIGN, navigace je připravená. (V nastavení je zrychlený čas.)',a:'Počkej, až zhasne <b>ALIGN</b> u všech tří IR.',c:()=>[0,1,2].every(aligned)},
 {t:'Příprava FMS',m:1,d:'Kokpit je pod proudem a APU běží. Teď je na řadě příprava MCDU (INIT, F-PLN, PERF) – tu máš v sekci Příprava FMS.',a:'Zmáčkni <b>Dál</b>.'},
 {t:'Před pushbackem',h:['[data-sel=beacon] [data-v=ON]'],d:'BEACON (červený maják) se zapíná těsně před pushbackem nebo startem motorů – signál pro pozemní personál, že se něco děje.',a:'Přepni <b>BEACON</b> na <b>ON</b>.',c:()=>O.beacon==='ON'},
 {t:'Hotovo! 🎉',m:1,end:1,d:'Předletová příprava overheadu je hotová: proud, APU, vzduch, palivo, navigace, světla, znamení. Příště zkus postup bez výuky a zkontroluj se v Kontrole.',a:'Zmáčkni <b>Dokončit</b>.'}];
function lessonTick(){if(!L.on)return;let g=0;while(L.i<LESSON.length&&!LESSON[L.i].m&&LESSON[L.i].c&&LESSON[L.i].c()&&g++<40)L.i++;if(L.i>=LESSON.length)L.i=LESSON.length-1}
function lessonBar(){const b=$('ovhLesson');if(!L.on){b.hidden=true;return}const s=LESSON[L.i];b.hidden=false;
 b.innerHTML=`<div class="lb-top"><span class="lb-n">Výuka cold & dark · krok ${L.i+1}/${LESSON.length}</span><div class="lb-prog"><i style="width:${Math.round(L.i/(LESSON.length-1)*100)}%"></i></div></div><b class="lb-t">${s.t}</b><p class="lb-a">${s.a}</p><p class="lb-d">${s.d}</p>
 <div class="lb-btn"><button class="btn" id="oPrev" ${L.i?'':'disabled'}>◀ Zpět</button><button class="btn ${s.m?'pri':''}" id="oNext">${s.end?'Dokončit':s.m?'Dál ▶':'Přeskočit'}</button><button class="btn" id="oStop">Ukončit výuku</button></div>`;
 $('oPrev').onclick=()=>{L.i=Math.max(0,L.i-1);render()};$('oNext').onclick=()=>{if(s.end){L.on=false;typeof BADGE!=='undefined'&&BADGE.award('ovh')}else L.i++;render()};$('oStop').onclick=()=>{L.on=false;render()}}
/* ---------- kontrola ---------- */
function checks(){return[['BAT 1 + BAT 2 AUTO',O.bat1&&O.bat2],['EXT PWR ON nebo APU GEN',ac()],['CREW OXY SUPPLY ON',O.crewOxy],['ADIRS 1–3 NAV',O.ir.every(x=>x===1)],['ADIRS zarovnané',[0,1,2].every(aligned)],
 ['NAV & LOGO ON',O.navlogo!=='OFF'],['SEAT BELTS ON',O.belts==='ON'],['NO SMOKING AUTO',O.smoke==='AUTO'],['EMER EXIT LT ARM',O.emer==='ARM'],['PROBE/WINDOW HEAT AUTO',O.probe==='AUTO'],
 ['APU FIRE TEST proveden',O.apuFireTested],['APU AVAIL',O.apuAvail],['APU BLEED ON',O.apuBleed&&O.apuAvail],['X BLEED AUTO',O.xbleed==='AUTO'],['PACK 1 + 2 ON',O.pack1&&O.pack2],
 ['Palivová čerpadla ON (6×)',Object.values(O.pumps).every(Boolean)],['Palivo naloženo (tablet)',fuelKg()!=null],['BEACON ON (před pushbackem)',O.beacon==='ON'],['STROBE AUTO/OFF na zemi',O.strobe!=='ON'],['LAND lights RETRACT na stojánce',O.landL==='RETRACT'&&O.landR==='RETRACT']]}
function chk(){const c=checks(),ok=c.filter(x=>x[1]).length;$('ovhChk').innerHTML=`<h3>Kontrola overheadu <span class="${ok===c.length?'ok':'mid'}">${ok}/${c.length}</span></h3><ul class="cl">${c.map(x=>`<li class="${x[1]?'ok':'bad'}">${x[1]?'✓':'✗'} ${x[0]}</li>`).join('')}</ul>`}
/* ---------- hlavní render ---------- */
const setH=(el,h)=>{if(el._h!==h){el.innerHTML=h;el._h=h}};
function render(){lessonTick();const root=$('ovhPanels');if(!root)return;
 setH(root,panels().map(([t,h,a])=>`<section class="opn a-${a}"><h3>${t}</h3>${h}</section>`).join('')+'<div class="opn blank a-blank" aria-hidden="true"></div>');
 root.querySelectorAll('[data-fh]').forEach(e=>e.classList.toggle('lit',O.fireTest===e.dataset.fh));
 setH($('ecam'),ecam());
 const hb=$('ovhHint');hb.textContent=Date.now()-hintT<4000?hintMsg:'';hb.hidden=!hb.textContent;
 document.querySelectorAll('#v-ovh .hl').forEach(e=>e.classList.remove('hl'));lessonBar();
 if(L.on)for(const h of LESSON[L.i].h||[])document.querySelectorAll('#v-ovh '+h).forEach(e=>e.classList.add('hl'));
 $('fastChk').checked=O.fast;chk()}
function after(){render();save();if(typeof PED!=='undefined')PED.render()}
function handle(b){
  if(b.dataset.pb&&PB[b.dataset.pb]){SND.click();PB[b.dataset.pb][2]();after();return true}
  const s=b.closest('[data-sel]');if(s&&SEL[s.dataset.sel]&&b.dataset.v){SND.click();O[s.dataset.sel]=b.dataset.v;after();return true}
  const r=b.closest('[data-ir]');if(r&&b.dataset.v!=null){SND.click();const i=+r.dataset.ir,k=+b.dataset.v;if(O.ir[i]===0&&k>0){O.irT[i]=ALIGN_S();if(!ac())O.onBat[i]=5}if(k===0)O.irT[i]=0;O.ir[i]=k;after();return true}
  if(b.dataset.sd&&b.closest('#ecam')){SND.key();O.sd=b.dataset.sd;after();return true}return false}
function bind(){const v=$('v-ovh');
 v.addEventListener('click',e=>{const b=e.target.closest('button');if(b)handle(b)});
 let tt=null;const startT=e=>{const b=e.target.closest('[data-test]');if(!b)return;e.preventDefault();if(!dc()){hint('Test nejde – letadlo nemá proud (zapni baterie)');return}
  O.fireTest=b.dataset.test;SND.bellStart();render();tt=setTimeout(()=>{if(O.fireTest==='apuFire')O.apuFireTested=true;else if(O.fireTest==='eng1Fire')O.eng1FireTested=true;else O.eng2FireTested=true;save()},1500)};
 const endT=()=>{if(!O.fireTest)return;clearTimeout(tt);SND.bellStop();O.fireTest=null;render()};
 v.addEventListener('pointerdown',startT);['pointerup','pointercancel','pointerleave'].forEach(n=>v.addEventListener(n,e=>{if(O.fireTest&&(n!=='pointerleave'||e.target.closest&&e.target.closest('[data-test]')))endT()}));
 v.addEventListener('change',e=>{if(e.target.id==='gpuChk'){O.gpu=e.target.checked;if(!O.gpu)O.ext=false;render();save()}if(e.target.id==='fastChk'){O.fast=e.target.checked;save()}});
 $('ovhLearn').onclick=()=>{O=blank();L={on:true,i:0};save();render();window.scrollTo({top:0,behavior:'smooth'})};
 $('ovhReset').onclick=()=>{O=blank();L.on=false;save();render()}}
const READY=()=>Object.assign(blank(),{bat1:true,bat2:true,ext:true,crewOxy:true,ir:[1,1,1],irT:[0,0,0],navlogo:'1',belts:'ON',smoke:'AUTO',emer:'ARM',
 apuFireTested:true,eng1FireTested:true,eng2FireTested:true,apuMaster:true,apuFlap:1,apuN:100,apuEgt:420,apuAvail:true,apuBleed:true,
 pumps:{L1:true,L2:true,C1:true,C2:true,R1:true,R2:true},sd:'FUEL'});
return{init(){bind();render()},render,checks,get O(){return O},save,ac,dc,aligned,pb,sel,handle,fuelKg,
 reset(fn,ready){O=ready?READY():blank();L.on=false;if(fn)fn(O);save();render()}};
})();

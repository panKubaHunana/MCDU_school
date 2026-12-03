/* ===== 4 · Pojíždění a vzlet s výpadkem motoru (rozhodovací trenažér, zjednodušená fyzika) ===== */
'use strict';
const TKO=(()=>{
const $=id=>document.getElementById(id);
const ld=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const st=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const CFG=Object.assign({scn:'rnd',help:true,evt:false},ld('tko-cfg',{}));
const saveCfg=()=>st('tko-cfg',CFG);
const SCN={rnd:'Náhodně (může být i bez poruchy)',none:'Bez poruchy',pre:'Výpadek motoru před V1',post:'Výpadek motoru po V1',fire:'Požár motoru po V1'};
const O=()=>OVH.O,P=()=>PED.P,S=()=>MCDU.S,FE=()=>MCDU.TD();
let G=null; // průběh
const say=t=>{try{if(!SND.on||!window.speechSynthesis)return;const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=1.05;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}};
/* ---------- mapa letiště (schéma, pojezdové dráhy vymyšlené) ---------- */
const TWY_Y=200,HOLD_Y=138,STAND={x:500,y:372};
function ends(){const f=MCDU.F,pr=f.pairDep.slice().sort((a,b)=>parseInt(a)-parseInt(b));return{L:pr[0],R:pr[1]}}
const endX=rw=>rw===ends().L?92:908;
function taxiNames(){const r=rngOf((MCDU.F.seed^0x7a11)>>>0),A='ABCDEFGHKLMNPQRSTWYZ',a=A[Math.floor(r()*A.length)];let b;do b=A[Math.floor(r()*A.length)];while(b===a);return{par:a,con:b+(1+Math.floor(r()*4))}}
function route(from,rw){const x=endX(rw),pts=[{x:from.x,y:from.y}];if(Math.abs(from.y-TWY_Y)>2)pts.push({x:from.x,y:TWY_Y});pts.push({x,y:TWY_Y},{x,y:HOLD_Y});return pts}
const PX_M=3.7,TIME_K=4;
function segLen(a,b){return Math.hypot(b.x-a.x,b.y-a.y)}
function pathPos(pts,d){for(let i=0;i<pts.length-1;i++){const l=segLen(pts[i],pts[i+1]);if(d<=l||i===pts.length-2){const t=Math.min(1,l?d/l:1);return{x:pts[i].x+(pts[i+1].x-pts[i].x)*t,y:pts[i].y+(pts[i+1].y-pts[i].y)*t,hd:Math.atan2(pts[i+1].y-pts[i].y,pts[i+1].x-pts[i].x),seg:i,rem:l-d}}d-=l}return{x:pts.at(-1).x,y:pts.at(-1).y,hd:0,seg:pts.length-2,rem:0}}
const pathLen=pts=>pts.slice(1).reduce((s,p,i)=>s+segLen(pts[i],p),0);
/* ---------- nový pokus ---------- */
function scenario(){let s=CFG.scn;if(s==='rnd'){const r=Math.random();s=r<0.2?'none':r<0.5?'pre':r<0.8?'post':'fire'}return s}
function reset(){const f=FE(),s=S();const v1=s.v1||f.v1,vr=s.vr||f.vr,v2=s.v2||f.v2,scn=scenario(),eng=Math.random()<0.5?0:1;
 let failAt=null;if(scn==='pre')failAt=Math.round(70+Math.random()*Math.max(5,v1-12-70));if(scn==='post'||scn==='fire')failAt=v1+2+Math.round(Math.random()*3);
 const wet=MCDU.F.wd.wet,ab=()=>P().abrk==='MAX';
 const a2=4.6,dec=(wet?5.5:7);const vms=v1*0.5144,asda=Math.round(((vms*vms)/(2*a2*0.5144)+vms*2+(vms*vms)/(2*dec*0.5144))*1.08/10)*10;
 G={ph:'pre',scn,eng,failAt,v1,vr,v2,asda,ab,wet,pts:null,d:0,gs:0,thrIn:0,brk:0,brkChk:false,ovs:0,maxOv:0,turnOv:0,fctl:{u:0,d:0,l:0,r:0,rl:0,rr:0},stick:{x:0,y:0},rud:0,
  started:false,evtDone:false,lineUp:false,cleared:false,incursion:false,
  spd:0,dist:0,pitch:0,alt:0,vs:0,gear:true,thr:'IDLE',failed:false,failT:null,fire:scn==='fire',dev:0,vlat:0,maxDev:0,rotT:null,rotSpd:null,liftSpd:null,tail:false,early:false,
  stopT:null,stopSpd:null,gearT:null,posClimbT:null,minSpd:999,maxSpd:0,acts:[],ecamOK:false,agentT:null,end:null,called:{},log:[],res:null};
 if(CFG.evt&&!MCDU.F.chg)G.evt=true;render()}
/* ---------- vstup ---------- */
const keys={};
let holdI={};
function hold(k,on){keys[k]=on}
/* ---------- simulace ---------- */
let last=performance.now();
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;if(G&&document.getElementById('v-tko')&&!$('v-tko').hidden){if(G.ph==='taxi')taxiStep(dt);else if(G.ph==='roll'||G.ph==='air'||G.ph==='rto')flyStep(dt);else if(G.ph==='pre')fctlStep(dt)}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
function fctlStep(dt){const s=G.stick,f=G.fctl;if(s.y<-0.9)f.u=1;if(s.y>0.9)f.d=1;if(s.x<-0.9)f.l=1;if(s.x>0.9)f.r=1;if(G.rud<-0.9)f.rl=1;if(G.rud>0.9)f.rr=1;
 if(keys.rl)G.rud=Math.max(-1,G.rud-dt*2.5);else if(keys.rr)G.rud=Math.min(1,G.rud+dt*2.5);else G.rud*=Math.max(0,1-dt*4);liveFctl()}
function taxiStep(dt){const run=PED.run(0)&&PED.run(1);
 if(keys.thr)G.thrIn=Math.min(1,G.thrIn+dt*0.8);else G.thrIn=Math.max(0,G.thrIn-dt*1.2);
 const brk=keys.brk||P().park;if(keys.brk&&G.gs>1&&!G.brkChk){G.brkChk=true;log('Brake check ✓')}
 let a=(run?G.thrIn*3.2:0)-0.35-(brk?6:0);if(G.gs<=0&&a<0)a=0;G.gs=Math.max(0,G.gs+a*dt);
 const L=pathLen(G.pts);G.d+=G.gs*0.5144*TIME_K*dt/PX_M;
 const p=pathPos(G.pts,G.d),nearTurn=G.pts.slice(1,-1).some(q=>Math.hypot(q.x-p.x,q.y-p.y)<14),lim=nearTurn?10:30;
 if(G.gs>lim+3){G.ovs+=dt;if(nearTurn)G.turnOv+=dt}G.maxOv=Math.max(G.maxOv,G.gs-lim);
 if(G.evt&&!G.evtDone&&G.d>L*0.35){G.evtDone=true;const c=MCDU.runwayChange();if(c){PED.atc('rwy',`${MCDU.F.fltNo}, due to wind change runway ${c.rwyDep} now in use. Taxi to holding point runway ${c.rwyDep} via ${taxiNames().par}. Re-cleared ${c.sid} departure.`,`Změna dráhy na <b>${c.rwyDep}</b> (SID ${c.sid}). Pojížděj k jejímu konci. Za pojíždění přepiš v MCDU F-PLN (DEP), V1/VR/V2 a FLEX z tabulky OFP a udělej znovu T.O CONFIG.`);G.pts=route(p,c.rwyDep);G.d=0;G.rerouted=true}}
 if(G.d>=pathLen(G.pts)-1){if(G.gs>3&&!G.incursion){G.incursion=true;log('⚠️ Projel jsi stop-bar před dráhou!');SND.caution()}G.d=pathLen(G.pts);G.gs=0;G.thrIn=0;if(!G.atHold){G.atHold=true;G.ph='hold';render();return}}
 if(G.d>=pathLen(G.pts)-60&&G.gs<0.5&&!G.atHold){G.atHold=true;G.ph='hold';render();return}
 liveTaxi(p,lim)}
function flyStep(dt){const g=G,f=FE(),one=g.failed,thr=g.thr;
 // porucha
 if(!g.failed&&g.failAt!=null&&g.spd>=g.failAt&&g.ph==='roll'){g.failed=true;g.failT=performance.now();g.failSpd=Math.round(g.spd);
  if(g.fire){SND.bellStart();setTimeout(()=>SND.bellStop(),2500)}else SND.chime(1);log(`ENG ${g.eng+1} ${g.fire?'FIRE':'FAIL'} při ${g.failSpd} kt (V1 ${g.v1})`);liveFull()}
 const T2=thr==='FLX'?4.6:thr==='REV'?-1.5:0,eff=one?(thr==='FLX'?0.5:thr==='REV'?0.5:1):1;
 const onG=g.alt<=0.5;
 if(onG){// rozjezd / brzdění
  let a=T2*eff-(thr==='IDLE'?1.2:0)-(g.ph==='rto'||thr==='REV'?(g.ab()?(g.wet?5.5:7):(keys.brk?(g.wet?4.5:5.5):1.5)):0)-(keys.brk&&g.ph==='roll'?5:0);
  if(g.spd<=0&&a<0)a=0;g.spd=Math.max(0,g.spd+a*dt);g.dist+=g.spd*0.5144*dt;
  if(keys.up&&g.spd>40)g.pitch=Math.min(16,g.pitch+3*dt);else if(keys.dn||!keys.up)g.pitch=Math.max(0,g.pitch-(keys.dn?4:1.5)*dt);
  if(g.pitch>0.5&&g.rotT==null){g.rotT=performance.now();g.rotSpd=Math.round(g.spd);if(g.spd<g.vr-4){g.early=true;log('⚠️ Rotace před VR ('+Math.round(g.spd)+' kt)')}}
  if(g.pitch>11.5&&!g.tail){g.tail=true;log('⚠️ TAILSTRIKE – příliš velký úhel na zemi');SND.caution()}
  if(g.pitch>=7.5&&g.spd>=g.vr+2&&g.ph==='roll'){g.alt=1;g.ph='air';g.liftSpd=Math.round(g.spd);log('Odlepení při '+g.liftSpd+' kt')}
  if(g.ph==='rto'&&g.spd<=0&&!g.stopped){g.stopped=true;g.stopDist=Math.round(g.dist);log(`Zastaveno po ${g.stopDist} m (ASDA ${g.asda} m)`);if(g.stopDist>g.asda){log('❌ Letadlo vyjelo z konce dráhy');SND.caution()}liveFull()}
  if(g.ph==='roll'&&g.dist>g.asda+300){g.ph='rto';g.overrun=true}
 }else{// let
  const T=one?3.6:4.5;let a=(thr==='FLX'?T:0)-0.3*g.pitch;g.spd=Math.max(80,g.spd+a*dt);
  if(keys.up)g.pitch=Math.min(25,g.pitch+2.5*dt);if(keys.dn)g.pitch=Math.max(-5,g.pitch-2.5*dt);
  const gam=(g.pitch-(one?8:6.5))*Math.PI/180;g.vs=g.spd*101.27*Math.sin(gam);g.alt=Math.max(0,g.alt+g.vs/60*dt);
  if(g.alt>30){g.minSpd=Math.min(g.minSpd,g.spd);g.maxSpd=Math.max(g.maxSpd,g.spd)}
  if(g.vs>300&&g.alt>20&&!g.called.pc){g.called.pc=1;g.posClimbT=performance.now();say('Positive climb')}
  if(g.alt<=0){g.alt=0;g.ph='rto';log('⚠️ Letadlo dosedlo zpět na dráhu')}
  if(!g.end&&((g.alt>=1500&&(!g.failed||rtoDone()))||g.alt>=3500))finish()}
 // stáčení – asymetrický tah
 const ramp=g.failT?Math.min(1,(performance.now()-g.failT)/1200):0,asym=g.failed&&(thr==='FLX')?(g.eng===0?-1:1)*ramp:0;g.vlat+=((asym*1.0+g.rud*1.6)*(Math.min(g.spd,160)/120)-0.9*g.vlat)*dt;
 if(onG){g.dev+=g.vlat*dt*2;g.maxDev=Math.max(g.maxDev,Math.abs(g.dev));if(Math.abs(g.dev)>22.5&&!g.excursion){g.excursion=true;log('❌ Vyjel jsi z dráhy do strany');g.ph='rto';g.thr='IDLE'}}
 else g.beta=g.vlat;
 if(keys.rl)g.rud=Math.max(-1,g.rud-dt*3);else if(keys.rr)g.rud=Math.min(1,g.rud+dt*3);else g.rud*=Math.max(0,1-dt*3);
 // callouty
 if(g.ph==='roll'){if(g.spd>=100&&!g.called.h){g.called.h=1;say('One hundred knots')}if(g.spd>=g.v1&&!g.called.v1){g.called.v1=1;say('V one')}if(g.spd>=g.vr&&!g.called.r){g.called.r=1;say('Rotate')}}
 if(g.agentT&&performance.now()-g.agentT>=10000&&!g.agentReady){g.agentReady=true;liveFull()}
 if(g.stopped&&!g.end&&rtoDone())finish();
 live()}
/* ---------- akce ---------- */
function act(a){const g=G;SND.click();
 if(a==='flx'){if(g.ph!=='lined')return;g.thr='FLX';g.ph='roll';g.t0=performance.now();log('Tah FLX '+(S().flex||FE().flex)+' °C');render();return}
 if(a==='stop'){if(g.ph!=='roll')return;g.ph='rto';g.thr='REV';g.stopT=performance.now();g.stopSpd=Math.round(g.spd);log(`STOP při ${g.stopSpd} kt${g.failT?' (reakce '+((g.stopT-g.failT)/1000).toFixed(1)+' s)':''}`);say('Stop');liveFull();return}
 if(a==='end'){if(!g.end)finish();return}
 if(a==='gear'){if(g.alt<5)return;if(g.gear){g.gear=false;g.gearT=performance.now();log('Podvozek nahoru ve výšce '+Math.round(g.alt)+' ft'+(g.posClimbT?'':' – ⚠️ před „positive climb“'))}liveFull();return}
 const need=ecamList();const it=need.find(x=>x.id===a);if(!it||g.acts.includes(a))return;
 if(g.alt>0&&g.alt<400&&!g.stopped){log('⚠️ ECAM akce pod 400 ft – nejdřív let, pak checklist');g.lowAct=true}
 if(a==='agent'&&!(g.agentT&&performance.now()-g.agentT>=10000)){log('⚠️ AGENT 1 před uplynutím 10 s');g.agentEarly=true}
 const idx=need.findIndex(x=>x.id===a),done=need.filter(x=>g.acts.includes(x.id)).length;if(idx!==done){log('⚠️ Akce mimo pořadí: '+it.t);g.order=true}
 g.acts.push(a);if(a==='fpb'){g.agentT=performance.now()}
 if(a==='thr'&&g.ph==='air'){} log('✓ '+it.t);liveFull()}
function ecamList(){const g=G,n=g.eng+1;if(!g.failed)return[];
 if(g.stopped||g.ph==='rto'){const l=[{id:'park',t:'PARK BRK ............ ON'},{id:'master',t:`ENG MASTER ${n} ...... OFF`}];if(g.fire)l.push({id:'fpb',t:`ENG ${n} FIRE P/B ... PUSH`},{id:'agent',t:`AGENT 1 ........ DISCH`});return l}
 const l=[{id:'thr',t:`THR LEVER ${n} ....... IDLE`},{id:'master',t:`ENG MASTER ${n} ...... OFF`}];if(g.fire)l.push({id:'fpb',t:`ENG ${n} FIRE P/B ... PUSH`},{id:'agent',t:`AGENT 1 (po 10 s) DISCH`});return l}
function log(m){G.log.push(m)}
/* ---------- vyhodnocení ---------- */
function finish(){const g=G;g.end=true;g.ph='done';SND.bellStop();const R=[],add=(t,ok,why)=>R.push({t,ok:!!ok,why:why||''});
 const pre=g.failSpd!=null&&g.failSpd<g.v1,rejected=g.stopT!=null;
 add('Tah FLX/MCT nastaven a FLEX zadán v MCDU',S().flex!=null);
 if(g.failed){add(pre?`Výpadek ${g.failSpd} kt < V1 ${g.v1} → vzlet přerušit (STOP)`:`Výpadek ${g.failSpd} kt ≥ V1 ${g.v1} → pokračovat (GO)`,pre?rejected:!rejected,pre?'Před V1 se vzlet přerušuje – po V1 už by letadlo na dráze nezastavilo.':'Po V1 se vzlet nepřerušuje: zbylá dráha na zastavení nestačí. Letadlo s jedním motorem vzlétne.');
  if(rejected&&g.failT)add('Reakce do 2,5 s',(g.stopT-g.failT)/1000<=2.5,'Čím později STOP, tím delší dráha na zastavení.')}
 else add('Bez poruchy – vzlet nepřerušen',!rejected);
 if(rejected){add(`Zastavení na dráze (${g.stopDist||'?'} m z ${g.asda} m)`,g.stopDist!=null&&g.stopDist<=g.asda&&!g.overrun,'ASDA = dráha použitelná pro rozjezd a zastavení.');add('AUTO BRK MAX (pomohl při zastavení)',g.ab(),'S MAX autobrzdami letadlo brzdí samo a naplno hned po přestavení na REV.')}
 else{add(`Rotace na VR ${g.vr} (ne dřív)`,g.rotSpd!=null&&!g.early,'Předčasná rotace = riziko tailstriku a horší stoupání.');add('Bez tailstriku',!g.tail);
  add('Podvozek nahoru až po „positive climb“',!g.gear&&g.posClimbT&&g.gearT>=g.posClimbT);
  add(`Rychlost ve stoupání ≥ V2 (${g.v2} kt) – min. ${Math.round(g.minSpd)} kt`,g.minSpd>=g.v2-3,'Pod V2 hrozí ztráta rychlosti – sniž úhel (nos dolů).');}
 if(g.failed)add('Udržení osy dráhy (max. odchylka '+Math.round(g.maxDev)+' m)',g.maxDev<10&&!g.excursion,`„Dead foot, dead engine“: při výpadku motoru ${g.eng+1} se letadlo stáčí ${g.eng?'doprava':'doleva'} – šlap ${g.eng?'LEVÝ':'PRAVÝ'} pedál.`);
 if(g.failed){const need=ecamList();add('ECAM akce provedené ('+need.filter(x=>g.acts.includes(x.id)).length+'/'+need.length+')',need.every(x=>g.acts.includes(x.id)));
  add('ECAM až od 400 ft, ve správném pořadí',!g.lowAct&&!g.order);if(g.fire)add('AGENT 1 až po 10 s',!g.agentEarly)}
 const ok=R.filter(x=>x.ok).length;g.res={R,ok,n:R.length};
 const h=ld('tko-hist',[]),d=new Date();h.unshift({d:d.getDate()+'. '+(d.getMonth()+1)+'.',r:MCDU.F.from+' '+FE().rwyDep,s:{none:'bez poruchy',pre:'výpadek < V1',post:'výpadek > V1',fire:'požár > V1'}[g.scn],p:ok+'/'+R.length,tx:Math.round(g.ovs)});st('tko-hist',h.slice(0,20));
 if(typeof BADGE!=='undefined'){if(ok===R.length){BADGE.award(g.scn==='pre'?'rto':g.scn==='none'?'tko':'v1go')}}
 render()}
/* ---------- render ---------- */
const chkItem=(ok,t)=>`<li class="${ok?'ok':'bad'}">${ok?'✓':'✗'} ${t}</li>`;
function prereq(){const o=O(),p=P(),run=PED.run(0)&&PED.run(1);return[[run,'Oba motory běží'],[o.beacon==='ON','BEACON ON'],[p.flaps===MCDU.F.flaps,'Klapky T.O ('+MCDU.F.flaps+')'],[MCDU.perfReady(),'MCDU PERF TAKE OFF vyplněné']]}
function beforeTO(){const o=O(),p=P(),f=G.fctl,fc=f.u&&f.d&&f.l&&f.r&&f.rl&&f.rr;return[[fc,'Kontrola řízení (F/CTL)'],[G.brkChk,'Kontrola brzd při rozjezdu'],[PED.toValid(),'T.O CONFIG NORMAL (po posledních změnách)'],
 [S().rwy===FE().rwyDep&&S().v1===FE().v1,'MCDU: dráha a V-rychlosti pro dráhu '+FE().rwyDep],[p.tcas==='TA/RA','TCAS TA/RA'],[o.strobe==='ON'&&o.landL==='ON'&&o.landR==='ON'&&o.nose==='T.O'&&o.rwyto==='ON','Světla na dráhu (STROBE, LAND, NOSE T.O, RWY TURN OFF) – při vstupu na dráhu'],[!p.park,'PARK BRK OFF'],[p.abrk==='MAX','AUTO BRK MAX'],[p.spoil==='ARM','GND SPLRS ARM']]}
function hintTxt(){const g=G;if(!CFG.help||!g)return '';
 if(g.ph==='pre')return 'Před pojížděním: NOSE na TAXI, PARK BRK OFF, pak „Začít pojíždět“. Kontrolu řízení (sidestick do všech krajních poloh + pedály) můžeš udělat teď nebo na holding pointu.';
 if(g.ph==='taxi')return 'Drž ▲ PLYN, max. 30 kt na rovince a 10 kt v zatáčkách. Hned po rozjetí krátce brzdi (kontrola brzd). Před stop-barem zastav.';
 if(g.ph==='hold')return 'Na holding pointu: T.O CONFIG test, TCAS TA/RA a kontrola řízení. Pak požádej o vstup na dráhu.';
 if(g.ph==='lined')return 'Na dráze: světla na vzlet, pak TAH FLX. Při poruše PŘED V1 → STOP. PO V1 → pokračuj, drž osu pedály, rotuj na VR.';
 if(g.ph==='roll')return g.failed?(g.spd<g.v1&&g.failSpd<g.v1?'Porucha před V1 → STOP!':`Po V1 → GO! Šlap ${g.eng?'LEVÝ':'PRAVÝ'} pedál, na VR táhni ▲.`):'Rozjezd… 100 kt, V1, ROTATE – na VR táhni sidestick ▲ (nos nahoru) asi na 15°.';
 if(g.ph==='air')return g.failed?'Drž rychlost ≥ V2 (nos asi 12°), po „positive climb“ GEAR UP. Od 400 ft ECAM akce v pořadí.':'Drž nos asi 15°, po „positive climb“ GEAR UP. Hotovo ve 1500 ft.';
 if(g.ph==='rto')return g.stopped?'Zastaveno. ECAM: PARK BRK ON, ENG MASTER OFF'+(g.fire?', FIRE P/B, AGENT.':'.'):'Brzdíš (REV + autobrzdy MAX)…';return ''}
function steps(){const order=['pre','taxi','hold','lined','fly','done'],lab=['Před pojížděním','Pojíždění','Holding point','Na dráze','Vzlet','Vyhodnocení'];const cur=G.ph==='roll'||G.ph==='air'||G.ph==='rto'?'fly':G.ph;const ci=order.indexOf(cur);
 return order.map((o,i)=>`<span class="st ${i<ci?'ok':i===ci?'cur':''}">${i+1} · ${lab[i]}</span>`).join('')}
function mapSVG(){const e=ends(),f=FE(),tn=taxiNames(),dx=endX(f.rwyDep);
 return `<svg viewBox="0 0 1000 420" class="map" role="img" aria-label="Schéma letiště"><rect x="0" y="0" width="1000" height="420" fill="#2c3a2a"/>
  <rect x="60" y="58" width="880" height="46" fill="#3b3f45" stroke="#d9dde2" stroke-width="2"/><line x1="90" y1="81" x2="910" y2="81" stroke="#fff" stroke-width="2" stroke-dasharray="18 14"/>
  <text x="70" y="88" fill="#fff" font-size="20" font-weight="700" font-family="B612">${e.L}</text><text x="930" y="88" fill="#fff" font-size="20" font-weight="700" text-anchor="end" font-family="B612">${e.R}</text>
  <path d="M92 104 V${TWY_Y} H908 V104 M500 ${TWY_Y} V${STAND.y}" stroke="#55606a" stroke-width="22" fill="none"/><path d="M92 104 V${TWY_Y} H908 V104 M500 ${TWY_Y} V${STAND.y}" stroke="#e6c229" stroke-width="2" fill="none"/>
  ${[92,908].map(x=>`<line x1="${x-14}" y1="${HOLD_Y}" x2="${x+14}" y2="${HOLD_Y}" stroke="${x===dx?'#ff3b3b':'#a44'}" stroke-width="5"/>`).join('')}
  <rect x="430" y="${STAND.y-14}" width="140" height="44" fill="#4a5560"/><text x="500" y="${STAND.y+26}" fill="#cfd6dd" font-size="14" text-anchor="middle">STÁNÍ</text>
  <text x="500" y="${TWY_Y+34}" fill="#e6c229" font-size="16" text-anchor="middle" font-weight="700">${tn.par}</text><text x="515" y="${TWY_Y+95}" fill="#e6c229" font-size="16" font-weight="700">${tn.con}</text>
  <text x="${dx}" y="${HOLD_Y+30}" fill="#ffb4b4" font-size="13" text-anchor="middle">HOLD ${f.rwyDep}</text>
  ${G.pts?`<polyline points="${G.pts.map(p=>p.x+','+p.y).join(' ')}" fill="none" stroke="#35d5ef" stroke-width="3" stroke-dasharray="6 6" opacity=".8"/>`:''}
  <g id="acft"><path d="M0,-14 L3,-4 L14,2 L14,5 L3,2 L2,10 L6,13 L6,15 L0,13 L-6,15 L-6,13 L-2,10 L-3,2 L-14,5 L-14,2 L-3,-4 Z" fill="#fff" stroke="#111" stroke-width="1"/></g></svg>`}
function pfd(){return `<svg viewBox="0 0 360 300" class="pfd" id="pfd"></svg>`}
function controls(){const g=G,ph=g.ph;
 if(ph==='pre')return `<div class="tk-row">${PED.ps('park')}${OVH.sel('nose')}</div><button class="btn pri big" data-t="taxi">▶ Začít pojíždět</button>`;
 if(ph==='taxi')return `<div class="tk-row"><button class="hb big" data-h="thr">▲ PLYN</button><button class="hb big" data-h="brk">■ BRZDA</button></div>`;
 if(ph==='hold')return `<div class="tk-row"><button class="tst toc" data-toc>T.O CONFIG<small>test</small></button>${PED.ps('tcas')}</div><button class="btn pri big" data-t="lineup">📻 Ready for departure – vstup na dráhu</button>`;
 if(ph==='lined')return `<div class="tk-row">${['strobe','landL','landR','nose','rwyto'].map(OVH.sel).join('')}</div><button class="btn pri big" data-t="flx">⏩ TAH FLX/MCT – vzlet</button>`;
 if(ph==='roll'||ph==='air'||ph==='rto'){const l=ecamList();return `<div class="tk-ctl"><div class="tk-grp"><span>SIDESTICK</span><button class="hb" data-h="up">▲ NOS NAHORU</button><button class="hb" data-h="dn">▼ NOS DOLŮ</button></div>
  <div class="tk-grp"><span>PEDÁLY</span><div class="tk-row"><button class="hb" data-h="rl">◀ LEVÝ</button><button class="hb" data-h="rr">PRAVÝ ▶</button></div></div>
  <div class="tk-grp"><span>TAH / BRZDY</span><button class="btn stop" data-a="stop" ${ph==='roll'?'':'disabled'}>STOP (RTO)</button><button class="hb" data-h="brk">■ BRZDA</button></div>
  <div class="tk-grp"><span>PODVOZEK</span><button class="btn" data-a="gear" ${g.alt>5&&g.gear?'':'disabled'}>GEAR ${g.gear?'UP ⬆':'– nahoře'}</button></div>
  <div class="tk-grp"><span>KONEC</span><button class="btn" data-a="end">Ukončit a vyhodnotit</button></div>
  ${l.length?`<div class="tk-grp ecamact"><span>ECAM AKCE</span>${l.map(x=>`<button class="btn ${g.acts.includes(x.id)?'done':''}" data-a="${x.id}">${x.t}</button>`).join('')}</div>`:''}</div><p class="note">Klávesnice: ↑ ↓ sidestick · ← → pedály · S = STOP · G = podvozek · B = brzda</p>`}
 return ''}
function render(){const v=$('tkoMain');if(!v)return;if(!G)reset();const g=G;
 $('tkoSteps').innerHTML=steps();$('tkoScn').value=CFG.scn;$('tkoHelp').checked=CFG.help;$('tkoEvt').checked=CFG.evt;
 const pr=prereq(),ok=pr.every(x=>x[0]);
 let h='';
 if(g.ph==='pre'){h=`<div class="tk-grid"><div class="card2"><h3>Připravenost</h3><ul class="cl">${pr.map(x=>chkItem(x[0],x[1])).join('')}</ul>${ok?'':'<p>Letadlo ještě není připravené. Dokonči pedestal, nebo:</p><button class="btn" id="tkoReady2">⚡ Připravit letadlo automaticky</button>'}
   <h3>Povolení k pojíždění</h3><p class="atc">„${esc(MCDU.F.fltNo)}, taxi to holding point runway ${FE().rwyDep} via ${taxiNames().con}, ${taxiNames().par}.“</p>${controls()}</div>
   <div class="card2"><h3>Kontrola řízení (F/CTL)</h3><p class="note">Táhni sidestick do všech 4 krajních poloh a pedály do obou stran. Na ECAM F/CTL sleduj pohyb ploch.</p><div class="fctl"><div class="stick" id="stick"><i id="knob"></i></div><div class="tk-grp"><span>PEDÁLY</span><div class="tk-row"><button class="hb" data-h="rl">◀ LEVÝ</button><button class="hb" data-h="rr">PRAVÝ ▶</button></div></div></div><div class="dsp" id="fctlDsp"></div></div></div>`}
 else if(g.ph==='taxi'||g.ph==='hold'){const bt=beforeTO();h=`<div class="tk-grid"><div class="card2 wide">${mapSVG()}<div class="tk-row"><div class="fw"><span class="pbl">GS</span><span class="win" id="gs">0</span></div><div class="fw"><span class="pbl">LIMIT</span><span class="win" id="lim">30</span></div>${controls()}</div></div>
   <div class="card2"><h3>Před vzletem</h3><ul class="cl">${bt.map(x=>chkItem(x[0],x[1])).join('')}</ul>${g.ph==='hold'?`<p class="note">Chybí-li něco v MCDU nebo pedestalu, přepni se tam (Menu) – stav zůstane.</p>`:''}<ul class="cl" id="tlog">${g.log.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div>`}
 else if(g.ph==='lined'){const bt=beforeTO();h=`<div class="tk-grid"><div class="card2"><p class="atc">„${esc(MCDU.F.fltNo)}, wind ${String(MCDU.F.wd.wdir).padStart(3,'0')} degrees ${MCDU.F.wd.wspd} knots, runway ${FE().rwyDep} cleared for take-off.“</p>${controls()}<p class="note">Scénář: ${g.scn==='none'&&CFG.scn!=='rnd'?'bez poruchy':'překvapení 🙂'} · ASDA (cvičná) ${g.asda} m · ${g.wet?'mokrá':'suchá'} dráha</p></div>
   <div class="card2"><h3>Před vzletem</h3><ul class="cl">${bt.map(x=>chkItem(x[0],x[1])).join('')}</ul></div></div>`}
 else if(g.ph==='done'){const r=g.res;h=`<div class="exres ${r.ok===r.n?'ok':'bad'}"><div class="big">${r.ok===r.n?'✅ Výborně':'⚠️ Zkus to znovu'}</div><div>${r.ok}/${r.n} · scénář: ${{none:'bez poruchy',pre:'výpadek motoru před V1',post:'výpadek motoru po V1',fire:'požár motoru po V1'}[g.scn]}${g.failed?' ('+g.failSpd+' kt, motor '+(g.eng+1)+')':''} · překročení rychlosti při pojíždění ${Math.round(g.ovs)} s</div>
   <div class="ctl"><button class="btn pri" id="tkoAgain">↻ Znovu vzlet (od vstupu na dráhu)</button><button class="btn" id="tkoRestart2">Celé znovu</button></div></div>
   <ul class="cl">${r.R.map(x=>`<li class="${x.ok?'ok':'bad'}">${x.ok?'✓':'✗'} ${x.t}${!x.ok&&x.why?`<br><small>${x.why}</small>`:''}</li>`).join('')}</ul><h3>Záznam</h3><ul class="cl">${g.log.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${hist()}`}
 else{h=`<div class="tk-fly"><div class="dsp pfdw">${pfd()}</div><div class="dsp ewdt" id="ewdt"></div></div><div id="tkCtl">${controls()}</div>`}
 v.innerHTML=h;const hb=$('tkoHint'),ht=hintTxt();hb.textContent=ht;hb.hidden=!ht;
 const rd=$('tkoReady2');if(rd)rd.onclick=quick;const ag=$('tkoAgain');if(ag)ag.onclick=again;const r2=$('tkoRestart2');if(r2)r2.onclick=reset;
 if(g.ph==='pre')bindStick();if(g.ph==='pre')liveFctl();if(['roll','air','rto'].includes(g.ph))liveFull();if(g.ph==='taxi'||g.ph==='hold')liveTaxi(pathPos(g.pts,g.d),30)}
function hist(){const h=ld('tko-hist',[]);if(!h.length)return '';return `<h3>Historie vzletů</h3><table class="stack"><thead><tr><th>Datum</th><th>Dráha</th><th>Scénář</th><th>Body</th><th>Taxi přes limit</th></tr></thead><tbody>${h.map(x=>`<tr><td>${x.d}</td><td>${esc(x.r)}</td><td>${x.s}</td><td class="n">${x.p}</td><td class="n">${x.tx} s</td></tr>`).join('')}</tbody></table>`}
function quick(){PED.quickReady();render()}
function again(){const keep={fctl:G.fctl,brkChk:G.brkChk,pts:G.pts,d:G.d,ovs:G.ovs,log:[]};const p=P();reset();Object.assign(G,keep,{ph:'lined',atHold:true});p.park=false;render()}
/* ---------- živé části (bez překreslení tlačítek) ---------- */
function liveFctl(){const d=$('fctlDsp');if(!d)return;const s=G.stick,f=G.fctl,bar=(v,lab,ok)=>`<div class="fc"><small>${lab}</small><div class="bar"><i style="left:${50+v*45}%"></i></div><b class="${ok?'g':'a'}">${ok?'✓':'…'}</b></div>`;
 const k=$('knob');if(k)k.style.transform=`translate(${s.x*42}px,${s.y*42}px)`;
 d.innerHTML=`<h4>F/CTL</h4>${bar(-s.y,'ELEVATOR (nos ↑/↓)',f.u&&f.d)}${bar(s.x,'AILERON + SPOILERS (← →)',f.l&&f.r)}${bar(G.rud,'RUDDER (pedály)',f.rl&&f.rr)}`}
function bindStick(){const el=$('stick');if(!el)return;let on=false;const mv=e=>{if(!on)return;const r=el.getBoundingClientRect(),x=((e.clientX-r.left)/r.width-0.5)*2,y=((e.clientY-r.top)/r.height-0.5)*2,m=Math.max(1,Math.hypot(x,y));G.stick={x:x/m,y:y/m}};
 el.onpointerdown=e=>{on=true;el.setPointerCapture(e.pointerId);mv(e)};el.onpointermove=mv;el.onpointerup=el.onpointercancel=()=>{on=false;G.stick={x:0,y:0}}}
function liveTaxi(p,lim){const a=document.querySelector('#acft');if(a)a.setAttribute('transform',`translate(${p.x},${p.y}) rotate(${p.hd*180/Math.PI+90})`);
 const gs=$('gs');if(gs){gs.textContent=Math.round(G.gs);gs.style.color=G.gs>lim+3?'#ff5b5b':''}const l=$('lim');if(l)l.textContent=lim}
function liveFull(){const c=$('tkCtl');if(c)c.innerHTML=controls();const hb=$('tkoHint'),ht=hintTxt();if(hb){hb.textContent=ht;hb.hidden=!ht}live()}
function live(){const g=G,el=$('pfd');if(!el)return;const f=FE(),y0=150,kpx=3.2,sp=g.spd;
 const tape=[];for(let v=Math.floor((sp-45)/10)*10;v<=sp+45;v+=10){if(v<30)continue;const y=y0-(v-sp)*kpx;tape.push(`<line x1="58" y1="${y}" x2="66" y2="${y}" stroke="#fff"/><text x="54" y="${y+4}" fill="#fff" font-size="11" text-anchor="end">${v}</text>`)}
 const mk=(v,lab,col)=>{const y=y0-(v-sp)*kpx;return y>20&&y<280?`<text x="70" y="${y+4}" fill="${col}" font-size="12" font-weight="700">${lab}</text>`:''};
 const pit=g.pitch*4,ail=g.beta||0;
 el.innerHTML=`<defs><clipPath id="ai"><rect x="92" y="40" width="176" height="220" rx="8"/></clipPath></defs>
  <g clip-path="url(#ai)"><rect x="0" y="${-300+y0+pit}" width="360" height="300" fill="#2f7fd0"/><rect x="0" y="${y0+pit}" width="360" height="300" fill="#8a5a2b"/><line x1="0" y1="${y0+pit}" x2="360" y2="${y0+pit}" stroke="#fff" stroke-width="2"/>
  ${[5,10,15,20].map(d=>`<line x1="${165}" y1="${y0+pit-d*4}" x2="195" y2="${y0+pit-d*4}" stroke="#fff"/><text x="200" y="${y0+pit-d*4+4}" fill="#fff" font-size="9">${d}</text>`).join('')}</g>
  <path d="M130 ${y0} h28 v6 M230 ${y0} h-28 v6" stroke="#ffd400" stroke-width="5" fill="none"/><rect x="176" y="${y0-3}" width="8" height="6" fill="#ffd400"/>
  <rect x="10" y="40" width="60" height="220" fill="#38414b"/>${tape.join('')}${mk(g.v1,'1','#35d5ef')}${mk(g.vr,'R','#35d5ef')}${mk(g.v2,'◂V2','#e15aff')}
  <rect x="6" y="${y0-13}" width="58" height="26" fill="#000" stroke="#ffd400"/><text x="36" y="${y0+6}" fill="#fff" font-size="17" text-anchor="middle" font-family="B612 Mono">${Math.round(sp)}</text>
  <rect x="290" y="40" width="62" height="220" fill="#38414b"/><rect x="288" y="${y0-13}" width="66" height="26" fill="#000" stroke="#ffd400"/><text x="321" y="${y0+6}" fill="#45e24c" font-size="16" text-anchor="middle" font-family="B612 Mono">${Math.round(g.alt)}</text>
  <text x="321" y="60" fill="#fff" font-size="10" text-anchor="middle">VS ${Math.round(g.vs/100)*100}</text>
  <rect x="0" y="0" width="360" height="30" fill="#000"/><text x="8" y="20" fill="#45e24c" font-size="12" font-family="B612">${g.thr==='FLX'?'MAN FLX '+(S().flex||f.flex):g.thr==='REV'?'REV':'IDLE'}</text><text x="180" y="20" fill="#45e24c" font-size="12" text-anchor="middle" font-family="B612">${g.alt>30?'SRS':'SRS · RWY'}</text><text x="352" y="20" fill="#fff" font-size="11" text-anchor="end">${g.alt>30?(g.gear?'GEAR ↓':'GEAR ↑'):'TERR'}</text>
  <rect x="120" y="270" width="120" height="16" fill="#111" stroke="#666"/><rect x="${178+Math.max(-55,Math.min(55,(g.alt>0.5?(g.beta||0)*25:g.dev*2.4)))}" y="270" width="4" height="16" fill="${Math.abs(g.alt>0.5?(g.beta||0)*10:g.dev)>8?'#ffa21c':'#45e24c'}"/><text x="180" y="298" fill="#bbb" font-size="9" text-anchor="middle">${g.alt>0.5?'β (vybočení)':'osa dráhy'}</text>`;
 const e=$('ewdt'),n1=i=>g.failed&&i===g.eng?Math.max(0,(g.n1f=(g.n1f==null?84:g.n1f*0.97))):(g.thr==='FLX'?84.6:g.thr==='REV'?70:19.5);
 const l=ecamList();
 e.innerHTML=`<div class="eng2">${[0,1].map(i=>`<div class="ec"><small>ENG ${i+1}</small><div>N1 <b class="${g.failed&&i===g.eng?'a':'g'}">${n1(i).toFixed(1)}</b></div>${g.failed&&i===g.eng?`<div class="${g.fire?'r':'a'}">${g.fire?'FIRE':'FAIL'}</div>`:''}</div>`).join('')}</div>
  <div class="fob">GS ${Math.round(g.spd)} kt · ${Math.round(g.dist)} m / ASDA ${g.asda} m</div>
  ${g.failed?`<div class="warn"><div class="${g.fire?'r':'a'}">ENG ${g.eng+1} ${g.fire?'FIRE':'FAIL'}</div>${g.alt>0&&g.alt<400&&!g.stopped?'<div class="w">ECAM ACTIONS OD 400 FT</div>':l.map(x=>`<div class="${g.acts.includes(x.id)?'g':'c'}">${x.t}${x.id==='agent'&&g.agentT&&!g.agentReady?' '+Math.max(0,10-Math.floor((performance.now()-g.agentT)/1000))+' S':''}</div>`).join('')}</div>`:'<div class="memo"><div class="g">T.O INHIBIT</div></div>'}
  <div class="mwrow"><span class="mwb ${g.fire&&g.failed?'r':''}">MASTER<br>WARN</span><span class="mwb ${g.failed&&!g.fire?'a':''}">MASTER<br>CAUT</span></div>`}
/* ---------- přechody ---------- */
function go(t){SND.click();const g=G;
 if(t==='taxi'){if(!(PED.run(0)&&PED.run(1))){flash('Motory neběží – nejdřív je nahoď na pedestalu (nebo „Připravit automaticky“).');return}
  if(P().park){flash('Parkovací brzda je zatažená – přepni PARK BRK na OFF.');return}if(O().nose!=='TAXI')flash('Tip: příďové světlo na TAXI (v noci povinné). Pokračuju.');
  g.pts=route(STAND,FE().rwyDep);g.d=0;g.ph='taxi';render();return}
 if(t==='lineup'){g.ph='lined';SND.chime(1);render();return}
 if(t==='flx'){act('flx');return}}
let flT=0;function flash(m){const hb=$('tkoHint');hb.textContent='⚠️ '+m;hb.hidden=false;SND.caution();flT=Date.now()}
function bind(){const v=$('v-tko');
 v.addEventListener('pointerdown',e=>{const b=e.target.closest('[data-h]');if(!b)return;e.preventDefault();SND.unlock();hold(b.dataset.h,true);b.classList.add('on')});
 const up=()=>{Object.keys(keys).forEach(k=>{if(['thr','brk','up','dn','rl','rr'].includes(k))keys[k]=false});v.querySelectorAll('[data-h].on').forEach(b=>b.classList.remove('on'))};
 ['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,up));
 v.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.t)return go(b.dataset.t);if(b.dataset.a)return act(b.dataset.a);
  if(b.dataset.toc!=null||b.closest('[data-ps]')){PED.handle(b);render();return}
  if(b.closest('[data-sel]')){OVH.handle(b);render();return}});
 const km={ArrowUp:'up',ArrowDown:'dn',ArrowLeft:'rl',ArrowRight:'rr',b:'brk',B:'brk',w:'thr',W:'thr'};
 document.addEventListener('keydown',e=>{if($('v-tko').hidden||!G)return;if(e.target.closest&&e.target.closest('input,select,textarea'))return;if(km[e.key]){keys[km[e.key]]=true;e.preventDefault()}if(e.key==='s'||e.key==='S')act('stop');if(e.key==='g'||e.key==='G')act('gear')});
 document.addEventListener('keyup',e=>{if(km[e.key])keys[km[e.key]]=false});
 $('tkoScn').onchange=e=>{CFG.scn=e.target.value;saveCfg();if(G&&['pre','taxi','hold','lined'].includes(G.ph)){const s=scenario();G.scn=s;G.failAt=s==='pre'?Math.round(70+Math.random()*Math.max(5,G.v1-82)):s==='post'||s==='fire'?G.v1+2+Math.round(Math.random()*3):null;G.fire=s==='fire'}};
 $('tkoHelp').onchange=e=>{CFG.help=e.target.checked;saveCfg();render()};
 $('tkoEvt').onchange=e=>{CFG.evt=e.target.checked;saveCfg();if(G)G.evt=CFG.evt&&!MCDU.F.chg};
 $('tkoReady').onclick=quick;$('tkoRestart').onclick=()=>{SND.click();reset()}}
function rtoDone(){return ecamList().every(x=>G.acts.includes(x.id))}
return{init(){bind()},render(){if(!G)reset();else render()},get G(){return G}};
})();

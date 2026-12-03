/* ===== Přezkoušení – celá předletová příprava se skrytými nástrahami ===== */
'use strict';
const EXAM=(()=>{
const $=id=>document.getElementById(id);
const ld=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const st=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const LBS=2.20462,LVN={mid:'Pokročilý',exp:'Expert'};
let X=ld('exam-state',{on:false,res:null});
const save=()=>st('exam-state',X);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const near=(a,b,t)=>a!=null&&b!=null&&Math.abs(a-b)<=t;
/* ---------- nástrahy (letadlo po předchozí posádce / pozemní obsluze) ---------- */
const TRAPS=[
 {id:'gpu',t:'Na stojánce nebyl pozemní zdroj (GPU) – APU bylo potřeba nastartovat jen z baterií.',ovh:O=>{O.gpu=false},ok:()=>PED.run(0)&&PED.run(1)},
 {id:'pack2',t:'PACK 2 zůstal vypnutý (OFF).',ovh:O=>{O.pack2=false},ok:()=>OVH.O.pack2},
 {id:'bleed1',t:'ENG 1 BLEED zůstal vypnutý (OFF).',ovh:O=>{O.bleed1=false},ok:()=>OVH.O.bleed1},
 {id:'xbleed',t:'X BLEED byl v poloze OPEN místo AUTO.',ovh:O=>{O.xbleed='OPEN'},ok:()=>OVH.O.xbleed==='AUTO'},
 {id:'probe',t:'PROBE/WINDOW HEAT nebyl v AUTO, ale ON.',ovh:O=>{O.probe='ON'},ok:()=>OVH.O.probe==='AUTO'},
 {id:'fuel',t:'Tankování nebylo dokončené – v nádržích bylo jen asi 70 % BLOCK FUEL (vidět na ECAM FOB).',mcdu:F=>{const need=Math.max(0,Math.round(F.payload*LBS)-F.pax*150),f=Math.round(F.block*0.7*LBS/100)*100;MCDU.setTablet({pax:F.pax,cargo:need,fuel:f,loaded:{pax:F.pax,cargo:need,fuel:f}})},ok:()=>near(MCDU.tankKg(),MCDU.F.block,100)},
 {id:'baroFO',t:'Na straně F/O zůstal tlak z minulého letu.',ped:(P,F)=>{P.baro[1]=F.wd.qnh+(F.seed%2?6:-7)},ok:()=>PED.P.baro[1]===PED.clr().qnh&&!PED.P.std[1]},
 {id:'isis',t:'ISIS byl přepnutý na STD.',ped:P=>{P.std[2]=true},ok:()=>!PED.P.std[2]&&PED.P.baro[2]===PED.clr().qnh},
 {id:'abrk',t:'AUTO BRK byl předvolený na LO.',ped:P=>{P.abrk='LO'},ok:()=>PED.P.abrk==='MAX'},
 {id:'flaps',t:'Páka klapek zůstala v jiné poloze, než chce OFP.',ped:(P,F)=>{P.flaps=P.flapAct=F.flaps===1?3:1},ok:()=>PED.P.flaps===MCDU.F.flaps},
 {id:'trim',t:'Trim zůstal na UP 2.0 z minulého letu.',ped:P=>{P.trim10=20},ok:()=>{const t=MCDU.thsNum();return t!=null&&Math.abs(t*10-PED.P.trim10)<=1}},
 {id:'alt',t:'Na FCU zůstala výška 10000 ft z minulého letu.',ped:P=>{P.alt=10000},ok:()=>PED.P.alt===PED.clr().alt},
 {id:'tcas',t:'TCAS byl v poloze TA místo TA/RA.',ped:P=>{P.tcas='TA'},ok:()=>PED.P.tcas==='TA/RA'},
 {id:'code',t:'V odpovídači zůstal kód 7000.',ped:P=>{P.code='7000'},ok:()=>PED.P.code===PED.clr().sq},
 {id:'park',t:'Parkovací brzda byla uvolněná – před startem motorů ji bylo potřeba zatáhnout.',ped:P=>{P.park=false},ok:()=>PED.P.log.parkOK===true}];
/* ---------- dynamické nástrahy: přijdou od ATC při pojíždění ---------- */
const DYN=[
 {id:'rwy',t:'Změna dráhy na poslední chvíli: nový F-PLN (DEP), V1/VR/V2 a FLEX z tabulky OFP, nový T.O CONFIG test.',fire(){const F=MCDU.F,c=MCDU.runwayChange();if(!c)return false;
   PED.atc('rwy',`${F.fltNo}, due to wind change runway ${c.rwyDep} now in use. Re-cleared ${c.sid} departure, runway ${c.rwyDep}, rest of clearance unchanged.`,
   `Kvůli změně větru se startuje z dráhy <b>${c.rwyDep}</b>, nová odletová trať <b>${c.sid}</b>. Přepiš v MCDU F-PLN (DEP), vezmi V1/VR/V2 a FLEX z tabulky OFP pro dráhu ${c.rwyDep} (MCDU rychlosti smaže) a znovu udělej T.O CONFIG test.`);return true},
  ok(){const S=MCDU.S,c=MCDU.TD();return S.rwy===c.rwyDep&&S.sid===c.sid&&S.v1===c.v1&&S.vr===c.vr&&S.v2===c.v2&&S.flex===c.flex&&PED.toValid()}},
 {id:'qnh',t:'Nová informace ATIS se změněným QNH – přenastavit BARO na obou stranách i na ISIS.',fire(){const F=MCDU.F,q=F.wd.qnh+((F.seed>>3)%2?3:-2);MCDU.chg({qnhDep:q});
   PED.atc('qnh',`${F.fltNo}, information updated, QNH ${q}.`,`Změnil se tlak: nové <b>QNH ${q}</b>. Nastav ho na EFIS CPT, EFIS F/O i ISIS.`);return true},
  ok(){const P=PED.P,q=PED.clr().qnh;return P.baro.every(b=>b===q)&&!P.std.some(Boolean)}},
 {id:'sq',t:'ATC změnilo kód odpovídače.',fire(){const F=MCDU.F,old=PED.clr().sq;let sq='';const r=rngOf((F.seed^0x51ed)>>>0);sq+=1+Math.floor(r()*6);for(let k=0;k<3;k++)sq+=Math.floor(r()*8);if(sq===old)sq=sq.slice(0,3)+((+sq[3]+1)%8);
   MCDU.chg({sq,sq0:old});PED.atc('sq',`${F.fltNo}, squawk ${sq.split('').join(' ')}.`,`Nový kód odpovídače: <b>${sq}</b>.`);return true},
  ok(){return PED.P.code===PED.clr().sq}}];
/* ---------- průběh ---------- */
function start(lvl){const r=rngOf((Math.random()*4294967296)>>>0),n=lvl==='exp'?4:3,pool=TRAPS.slice(),sel=[];
 while(sel.length<n&&pool.length)sel.push(pool.splice(Math.floor(r()*pool.length),1)[0]);
 const dp=DYN.slice(1),dyn=lvl==='exp'?['rwy',dp[Math.floor(r()*2)].id]:[(r()<0.5?'rwy':dp[Math.floor(r()*2)].id)];
 MCDU.newExam(lvl);MCDU.exam(true);const F=MCDU.F;
 OVH.reset(O=>sel.forEach(t=>t.ovh&&t.ovh(O)));PED.reset(P=>sel.forEach(t=>t.ped&&t.ped(P,F)));
 sel.forEach(t=>t.mcdu&&t.mcdu(F));
 X={on:true,lvl,t0:Date.now(),traps:sel.map(t=>t.id),dyn,fired:[],route:F.from+' → '+F.to,flt:F.fltNo,seed:F.seed,res:null};save();ui();location.hash='#ovh'}
function elapsed(){const s=Math.floor(((X.res?X.res.t1:Date.now())-X.t0)/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
/* ---------- vyhodnocení ---------- */
function items(){const O=OVH.O,P=PED.P,F=MCDU.F,al=[0,1,2].every(OVH.aligned),S=[];
 const add=(sec,t,ok,crit,why)=>S.push({sec,t,ok:!!ok,crit:!!crit,why:why||''});
 // overhead
 add('Overhead','BAT 1 + BAT 2 AUTO',O.bat1&&O.bat2);add('Overhead','CREW OXY SUPPLY ON',O.crewOxy);
 add('Overhead','ADIRS 1–3 NAV a zarovnané',O.ir.every(x=>x===1)&&al,1,'Bez zarovnaných ADIRS nemáš navigaci ani polohu.');
 add('Overhead','APU FIRE TEST',O.apuFireTested);add('Overhead','ENG 1 + ENG 2 FIRE TEST',O.eng1FireTested&&O.eng2FireTested);
 add('Overhead','Palivová čerpadla ON (6×)',Object.values(O.pumps).every(Boolean),1);
 add('Overhead','PACK 1 + PACK 2 ON',O.pack1&&O.pack2);add('Overhead','ENG 1 + ENG 2 BLEED ON',O.bleed1&&O.bleed2);add('Overhead','X BLEED AUTO',O.xbleed==='AUTO');
 add('Overhead','PROBE/WINDOW HEAT AUTO',O.probe==='AUTO');
 add('Overhead','NAV & LOGO · BEACON ON',O.navlogo!=='OFF'&&O.beacon==='ON');
 add('Overhead','SEAT BELTS ON · NO SMOKING AUTO · EMER EXIT ARM',O.belts==='ON'&&O.smoke==='AUTO'&&O.emer==='ARM');
 // MCDU
 for(const c of MCDU.checks()){const crit=/ZFW$|BLOCK|V1 \/ VR|FLAPS\/THS|EFOB|Palivo|FROM\/TO/.test(c[1]);add('MCDU a tablet',`${c[0]} · ${c[1]} (${c[2]})`,c[3],crit,c[4])}
 // pedestal
 for(const c of PED.checks())add('Glareshield a pedestal',c[0],c[1],c[2]);
 // postup
 const lg=P.log;add('Postup','BEACON ON před startem motorů',lg.beaconOK===true,0,'Maják varuje pozemní personál – zapíná se PŘED startem.');
 add('Postup','ENG MODE IGN/START před ENG MASTER',lg.ignOK===true);
 add('Postup','Motory nahozené v pořadí 2 → 1',lg.order[0]===1&&lg.order.length===2);
 add('Postup','ADIRS zarovnané před startem motorů',lg.adirsOK===true);
 add('Postup','PARK BRK ON při startu motorů',lg.parkOK===true,0,'Při pushbacku a startu motorů musí být parkovací brzda zatažená.');
 return S}
function evaluate(){const it=items(),ok=it.filter(x=>x.ok).length,crit=it.filter(x=>x.crit&&!x.ok),pct=Math.round(ok/it.length*100),
 traps=X.traps.map(id=>{const t=TRAPS.find(x=>x.id===id);return{t:t.t,ok:!!t.ok()}}).concat((X.dyn||[]).map(id=>{const t=DYN.find(x=>x.id===id);return{t:'📻 '+t.t,ok:!!t.ok()}}));
 X.res={t1:Date.now(),items:it,ok,n:it.length,pct,crit:crit.length,pass:pct>=85&&!crit.length,traps};X.on=false;
 const h=ld('exam-hist',[]),d=new Date();h.unshift({d:d.getDate()+'. '+(d.getMonth()+1)+'. '+d.getFullYear(),r:X.route,l:X.lvl,p:pct,pass:X.res.pass,t:elapsed(),tr:traps.filter(x=>x.ok).length+'/'+traps.length});st('exam-hist',h.slice(0,20));
 save();MCDU.exam(false);ui();location.hash='#exam';render();
 if(typeof BADGE!=='undefined'){const r=X.res;if(r.pass)BADGE.award('exam');if(r.pass&&X.lvl==='exp')setTimeout(()=>BADGE.award('expert'),1500);if(r.pct===100)setTimeout(()=>BADGE.award('exam100'),3000);if(traps.every(x=>x.ok))setTimeout(()=>BADGE.award('traps'),4500)}}
/* ---------- UI ---------- */
let confirmT=0;
function ui(){document.body.classList.toggle('exam',!!X.on);const b=$('examBar');b.hidden=!X.on;if(X.on)$('exT').textContent=elapsed();
 const c=$('bExEnd');c.textContent=Date.now()-confirmT<4000?'Opravdu vyhodnotit?':'✅ Hotovo – vyhodnotit'}
function hist(){const h=ld('exam-hist',[]);if(!h.length)return '';
 return `<h3>Historie přezkoušení</h3><table class="stack"><thead><tr><th>Datum</th><th>Let</th><th>Úroveň</th><th>Výsledek</th><th>Nástrahy</th><th>Čas</th></tr></thead><tbody>${h.map(x=>`<tr><td>${x.d}</td><td>${esc(x.r)}</td><td>${LVN[x.l]||x.l}</td><td class="${x.pass?'ok':'bad'}">${x.p} % ${x.pass?'✓':'✗'}</td><td class="n">${x.tr}</td><td class="n">${x.t}</td></tr>`).join('')}</tbody></table>`}
function render(){const v=$('examBody');if(!v)return;
 if(X.on){v.innerHTML=`<h2>Přezkoušení probíhá</h2><p>Let <b>${esc(X.flt)} ${esc(X.route)}</b> · ${LVN[X.lvl]} · čas ${elapsed()}</p><p>Přepínej mezi částmi tlačítky v liště dole. Až budeš na dráze připravený ke vzletu, zmáčkni <b>Hotovo – vyhodnotit</b>.</p>
  <div class="ctl"><button class="btn" data-exgo="ovh">🔌 Overhead</button><button class="btn" data-exgo="mcdu">⌨️ MCDU</button><button class="btn" data-exgo="ped">🛫 Pedestal</button></div>`;return}
 if(X.res){const r=X.res,secs=[...new Set(r.items.map(x=>x.sec))];
  v.innerHTML=`<div class="exres ${r.pass?'ok':'bad'}"><div class="big">${r.pass?'✅ PROSPĚL':'❌ NEPROSPĚL'}</div><div>${r.ok} / ${r.n} bodů · <b>${r.pct} %</b> · čas ${elapsed()} · ${LVN[X.lvl]}</div>
   <div class="note">${r.pass?'Gratuluju! Příprava je bez kritické chyby.':r.crit?`Kritických chyb: <b>${r.crit}</b> (označené ⚠️) – s nimi by se nevzlétalo.`:'Potřebuješ aspoň 85 %.'}</div>
   <div class="ctl"><button class="btn pri" id="bCert">📄 Certifikát (PDF)</button><button class="btn" id="bExNew">Nové přezkoušení</button></div></div>
  <h3>Skryté nástrahy (${r.traps.filter(x=>x.ok).length}/${r.traps.length} odhaleno)</h3><ul class="cl">${r.traps.map(x=>`<li class="${x.ok?'ok':'bad'}">${x.ok?'✓ odhaleno a opraveno':'✗ přehlédnuto'} – ${esc(x.t)}</li>`).join('')}</ul>
  ${secs.map(s=>{const it=r.items.filter(x=>x.sec===s);return `<h3>${s} <span class="${it.every(x=>x.ok)?'ok':'mid'}">${it.filter(x=>x.ok).length}/${it.length}</span></h3><ul class="cl">${it.map(x=>`<li class="${x.ok?'ok':'bad'}">${x.ok?'✓':x.crit?'⚠️':'✗'} ${esc(x.t)}${!x.ok&&x.why?`<br><small>${esc(x.why)}</small>`:''}</li>`).join('')}</ul>`}).join('')}${hist()}`;
  $('bCert').onclick=cert;$('bExNew').onclick=()=>{X={on:false,res:null};save();render()};return}
 v.innerHTML=`<h2>Přezkoušení – předletová příprava</h2>
  <p>Dostaneš náhodný let a letadlo <b>cold & dark</b>. Připrav ho úplně sám – bez výuky, nápověd a průběžné kontroly – až na dráhu připravené ke vzletu.</p>
  <ol><li><b>Overhead:</b> proud, ADIRS, APU, palivo, vzduch, světla, znamení, testy požáru.</li><li><b>Tablet a MCDU:</b> náklad, palivo, INIT, F-PLN, PERF podle OFP.</li>
  <li><b>Glareshield a pedestal:</b> BARO, FCU, odpovídač, start motorů, klapky, trim, autobrzdy, T.O CONFIG, TCAS a světla na dráhu.</li></ol>
  <p>⚠️ Letadlo po předchozí posádce <b>není v pořádku</b> – čekají tě skryté nástrahy (Pokročilý 3 + 1 zpráva od ATC, Expert 4 + 2 zprávy od ATC – třeba změna dráhy na poslední chvíli). Prospěješ s aspoň 85 % a bez kritické chyby.</p>
  <div class="ctl"><button class="btn pri" data-exstart="mid">▶ Začít – Pokročilý</button><button class="btn pri" data-exstart="exp">▶ Začít – Expert</button></div>${hist()}`}
function cert(){const r=X.res,c=$('cert'),d=new Date(r.t1);let name='';try{name=localStorage.getItem('exam-name')||''}catch(e){}
 c.innerHTML=`<div class="cert-page"><div class="cert-in"><img src="icons/logo.svg" alt="" class="cert-logo"><div class="cert-h">OSVĚDČENÍ</div><div class="cert-s">o absolvování cvičného přezkoušení</div>
  <div class="cert-t">Předletová příprava Airbus A320neo</div><div class="cert-l">Jméno</div><input id="certName" class="cert-name" value="${esc(name)}" placeholder="napiš své jméno" aria-label="Jméno">
  <table class="cert-tab"><tr><td>Let</td><td>${esc(X.flt)} · ${esc(X.route)}</td></tr><tr><td>Datum</td><td>${d.getDate()}. ${d.getMonth()+1}. ${d.getFullYear()}</td></tr>
  <tr><td>Úroveň</td><td>${LVN[X.lvl]}</td></tr><tr><td>Výsledek</td><td><b>${r.pct} %</b> (${r.ok}/${r.n}) · ${r.pass?'PROSPĚL':'NEPROSPĚL'}</td></tr><tr><td>Nástrahy</td><td>${r.traps.filter(x=>x.ok).length} z ${r.traps.length} odhaleno</td></tr><tr><td>Čas</td><td>${elapsed()}</td></tr></table>
  <div class="cert-stamp ${r.pass?'ok':'bad'}">${r.pass?'PASSED':'FAILED'}</div>
  <div class="cert-sig"><span>Examinátor: MCDU škola</span><span>Podpis: ____________</span></div><div class="cert-n">Cvičný dokument – nemá žádnou úřední platnost. Not for real world operation.</div></div></div>
  <div class="cert-btn"><button class="btn pri" id="bPrint">🖨 Uložit jako PDF / tisk</button><button class="btn" id="bCertX">Zavřít</button></div>
  <p class="note cert-help">V tiskovém okně vyber „Uložit jako PDF“ (na iPhonu: Sdílet → Tisk → roztáhni náhled dvěma prsty → Uložit do Souborů).</p>`;
 c.hidden=false;document.body.classList.add('certon');
 $('certName').oninput=e=>{try{localStorage.setItem('exam-name',e.target.value)}catch(_){}};
 $('bPrint').onclick=()=>window.print();$('bCertX').onclick=()=>{c.hidden=true;document.body.classList.remove('certon')}}
function bind(){
 document.addEventListener('click',e=>{const b=e.target.closest('[data-exstart],[data-exgo],#bExEnd');if(!b)return;SND.unlock();SND.click();
  if(b.dataset.exstart)start(b.dataset.exstart);else if(b.dataset.exgo)location.hash='#'+b.dataset.exgo;
  else{if(fireDyn()){location.hash='#ped';return}if(Date.now()-confirmT<4000){confirmT=0;evaluate()}else{confirmT=Date.now();ui()}}});
 setInterval(()=>{if(!X.on)return;ui();if(PED.run(0)&&PED.run(1)&&!PED.P.park)fireDyn()},1000)}
function fireDyn(){const p=(X.dyn||[]).filter(id=>X.fired.indexOf(id)<0);if(!p.length)return false;p.forEach(id=>{DYN.find(x=>x.id===id).fire();X.fired.push(id)});save();return true}
return{init(){bind();if(X.on)MCDU.exam(true);ui();render()},render,get on(){return !!X.on}};
})();

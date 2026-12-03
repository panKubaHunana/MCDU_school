/* ===== Odznaky a kvíz „Chcete být milionářem?“ ===== */
'use strict';
const BADGE=(()=>{
 const LIST=[['ovh','🔌','Probuzení','Výuka cold & dark dokončena'],['mcdu','⌨️','Programátor FMS','Výuka MCDU dokončena'],['ped','🛫','Před startem','Výuka před startem dokončena'],
  ['tko','✈️','Čistý vzlet','Vzlet bez poruchy na plný počet'],['rto','🛑','Stop!','Správně přerušený vzlet před V1'],['v1go','💪','Go!','Výpadek po V1 zvládnutý bez chyby'],
  ['exam','📝','Prošel','Přezkoušení – prospěl'],['expert','🎖️','Expert','Prospěl na úrovni Expert'],['exam100','💯','Bez chyby','Přezkoušení na 100 %'],['traps','🕵️','Detektiv','Odhalil všechny nástrahy'],
  ['quiz5','💰','První jistota','Kvíz – 10 000 Kč'],['quiz','🏆','Milionář','Kvíz – všech 15 otázek']];
 const ld=()=>{try{return JSON.parse(localStorage.getItem('badges')||'{}')}catch(e){return{}}};
 let B=ld();
 function award(id){if(B[id])return;B[id]=Date.now();try{localStorage.setItem('badges',JSON.stringify(B))}catch(e){}const b=LIST.find(x=>x[0]===id);if(!b)return;
  const t=document.createElement('div');t.className='toast';t.innerHTML=`<span>${b[1]}</span><div><b>Nový odznak: ${b[2]}</b><small>${b[3]}</small></div>`;document.body.appendChild(t);SND.chime(2);
  setTimeout(()=>t.classList.add('out'),3600);setTimeout(()=>t.remove(),4300)}
 const has=id=>!!B[id];
 const html=()=>`<div class="badges">${LIST.map(b=>`<div class="bdg ${B[b[0]]?'on':''}" title="${b[3]}"><span>${b[1]}</span><b>${b[2]}</b><small>${b[3]}</small></div>`).join('')}</div>`;
 return{award,has,html,count:()=>LIST.filter(b=>B[b[0]]).length,total:LIST.length};
})();
const QUIZ=(()=>{
const $=id=>document.getElementById(id);
const LAD=[500,1000,2000,5000,10000,20000,40000,80000,160000,320000,640000,1250000,2500000,5000000,10000000],SAFE=[4,9];
const fmt=n=>n.toLocaleString('cs-CZ')+' Kč';
// [otázka, správná, špatná1, špatná2, špatná3, vysvětlení]
const Q={e:[
 ['Co znamená zkratka ZFW?','Zero Fuel Weight – hmotnost letadla bez paliva','Zero Flap Wind – vítr bez klapek','Zone Flight Weight – hmotnost v zóně','Zulu Fuel Weight – palivo podle času UTC','ZFW = prázdné letadlo + posádka + cestující + náklad, ale bez paliva.'],
 ['Co je V1?','Rozhodovací rychlost – po ní se vzlet už nepřerušuje','Rychlost, při které zvedáš příď','Bezpečná rychlost stoupání s jedním motorem','Maximální rychlost s vysunutými klapkami','Do V1 se dá vzlet přerušit, po V1 se vždy pokračuje.'],
 ['Na které stránce MCDU zadáváš V1, VR a V2?','PERF TAKE OFF','INIT B','RAD NAV','FUEL PRED','V-rychlosti, klapky/THS a FLEX se zadávají na PERF – fáze TAKE OFF.'],
 ['Jaké číslice může obsahovat kód odpovídače (squawk)?','Jen 0 až 7','0 až 9','1 až 8','Jen sudé číslice','Kód je osmičkový – číslice 8 a 9 se nepoužívají.'],
 ['Co znamená squawk 7700?','Tíseň (emergency)','Ztráta rádiového spojení','Protiprávní čin (únos)','Let podle pravidel VFR','7700 = tíseň, 7600 = ztráta spojení, 7500 = protiprávní čin.'],
 ['K čemu slouží APU?','Malá turbína v ocase dává proud a vzduch, když neběží motory','Hlavní hydraulické čerpadlo','Záložní baterie pro nouzi','Odmrazování křídel za letu','APU = Auxiliary Power Unit.'],
 ['Co znamenají oranžové (amber) rámečky na MCDU?','Povinný údaj, který ještě chybí','Chybu ve výpočtu','Hodnotu spočítanou počítačem','Dočasnou (žlutou) volbu','Rámečky se musí vyplnit, jinak příprava není kompletní.'],
 ['Co znamená „cold & dark“?','Letadlo úplně bez proudu, všechno vypnuté','Noční let bez osvětlení','Studený start motorů v zimě','Let v námraze','Ze stavu cold & dark začíná celá předletová příprava.'],
 ['Co je QNH?','Tlak přepočtený na hladinu moře – výškoměr na zemi ukáže výšku letiště nad mořem','Standardní tlak 1013 hPa','Tlak na letišti – výškoměr na zemi ukáže nulu','Teplota rosného bodu','Výškoměr ukazující nulu na zemi by byl nastavený na QFE.'],
 ['Co je BLOCK FUEL?','Všechno palivo v nádržích při odjezdu ze stání','Palivo na samotnou cestu (TRIP)','Rezerva na 30 minut','Palivo na pojíždění','BLOCK = TAXI + TRIP + rezervy + případné EXTRA.'],
 ['Kde se nastavuje povolená výška (ALT) pro autopilota?','Na FCU na glareshieldu','Na overheadu','V MCDU na INIT A','Na dolním ECAM','FCU = Flight Control Unit pod předním oknem.'],
 ['Co znamená zkratka RTO?','Rejected Take-Off – přerušený vzlet','Runway Take-Off','Return To Origin','Rotation Time Over','RTO je přerušení vzletu na dráze, typicky při poruše před V1.']],
 m:[
 ['Co znamená FLEX teplota?','Předstíraná vyšší teplota – motory dají jen potřebný snížený tah','Skutečná teplota na dráze','Teplota v cestovní hladině','Maximální povolená EGT','Snížený tah šetří motory; FLEX najdeš v TAKEOFF DATA.'],
 ['Kam se zadává ZFWCG (těžiště)?','INIT B – za lomítko za ZFW','PERF TAKE OFF','INIT A','FUEL PRED – pole FOB','Např. 55.2/25.9 na 1R stránky INIT B.'],
 ['V OFP je AVG W/C M025. Co zadáš do TRIP WIND?','HD025 – protivítr 25 kt','TL025 – zadní vítr 25 kt','HD250','Nic, MCDU vítr počítá samo','M = minus = protivítr (headwind), P = plus = zadní vítr (tailwind).'],
 ['Co je v OFP CONT 15 MIN?','Traťová rezerva (contingency) → RTE RSV','Palivo na čekání 15 minut nad cílem','Palivo na pojíždění','Finální rezerva','Contingency kryje nečekané věci na trati.'],
 ['Jak se nastavuje TCAS při vstupu na dráhu?','TA/RA','STBY','TA','Vypnutý, zapíná se až ve vzduchu','V TA/RA TCAS upozorní i poradí úhybný manévr.'],
 ['Co kontroluje tlačítko T.O CONFIG?','Že je letadlo nakonfigurované ke vzletu (klapky, trim, brzdy, spoilery…)','Tlak v pneumatikách','Rádiové spojení s ATC','Zarovnání ADIRS','Při chybě zazní varování a ECAM napíše co.'],
 ['MIN DEST FOB je součet:','ALTN + FINAL','TRIP + TAXI','BLOCK − TRIP','RTE RSV + EXTRA','S tímto palivem musíš minimálně dorazit do cíle.'],
 ['Proč se ADIRS zapínají hned na začátku přípravy?','Zarovnávají se několik minut a letadlo se přitom nesmí hýbat','Napájí ECAM','Bez nich nejde nastartovat APU','Kvůli osvětlení kokpitu','Zarovnání trvá zhruba 7–10 minut podle zeměpisné šířky.'],
 ['Výpadek motoru PŘED V1 – co uděláš?','Přerušíš vzlet (STOP)','Pokračuješ ve vzletu','Zatáhneš podvozek','Počkáš do VR','Před V1 je ještě dost dráhy na zastavení.'],
 ['Výpadek motoru PO V1 – co uděláš?','Pokračuješ ve vzletu a na VR rotuješ','Okamžitě brzdíš naplno','Vypneš i druhý motor','Vysuneš spoilery','Po V1 by letadlo na zbytku dráhy nezastavilo.'],
 ['Co znamená TL004 v INIT B (TRIP WIND)?','Zadní vítr 4 kt','Protivítr 4 kt','Teplota 4 °C','4 minuty pojíždění','TL = tailwind, HD = headwind.'],
 ['Na kterém displeji vidíš T.O MEMO?','Horní ECAM (E/WD)','Navigační displej (ND)','PFD','MCDU','T.O MEMO se objeví po startu motorů – modrá položka ještě chybí.']],
 h:[
 ['„Dead foot, dead engine“ – vysadí LEVÝ motor. Který pedál šlapeš?','Pravý','Levý','Oba současně','Žádný, letadlo se srovná samo','Letadlo se stáčí k vysazenému motoru; noha, která nepracuje, je na straně mrtvého motoru.'],
 ['Proč se klapky vysouvají obvykle až po startu motorů?','Hydrauliku pro klapky dodávají hlavně čerpadla poháněná motory','Kvůli hluku na stání','Klapky jdou ovládat jen za letu','Kvůli zarovnání ADIRS','Bez natlakované hydrauliky se klapky nepohnou.'],
 ['Kolik hlavních palivových čerpadel má A320 (křídla + středová nádrž)?','6','4','2','8','2 v každém křídle a 2 ve středové nádrži.'],
 ['Co dělá EMER EXIT LT v poloze ARM?','Při výpadku proudu se samo rozsvítí nouzové osvětlení','Nouzová světla svítí stále','Odjistí nouzové východy','Připraví skluzy','V poloze OFF ECAM hlásí EMER EXIT LT OFF.'],
 ['Kolik liber (lb) je přibližně 1 kilogram?','2,2046 lb','0,4536 lb','1,5 lb','3,28 lb','Tablet v MSFS počítá v librách – kg × 2,2046.'],
 ['Kolika palcům rtuti odpovídá standardní tlak 1013 hPa?','29,92 inHg','30,12 inHg','28,92 inHg','31,00 inHg','1013,25 hPa = 29,92 inHg.'],
 ['O kolik se zhruba změní údaj výškoměru při změně tlaku o 1 hPa?','O 27–30 ft','O 1 ft','O 100 ft','O 300 ft','Proto je důležité mít QNH na obou stranách stejné.'],
 ['Co znamená N1?','Otáčky nízkotlakého rotoru (ventilátoru) v %','Otáčky vysokotlakého rotoru','Teplota výstupních plynů','Průtok paliva','N2 = vysokotlaký rotor, který roztáčí startér.'],
 ['Co je EGT?','Teplota výstupních plynů motoru','Tlak oleje','Otáčky APU','Teplota paliva','Při startu motoru se hlídá, aby EGT nepřekročila limit.'],
 ['Od jaké výšky se po výpadku motoru při vzletu dělají ECAM akce?','Od 400 ft nad zemí','Hned na dráze','Až v cestovní hladině','Od 50 ft','Nejdřív bezpečně letět, pak řešit checklist.'],
 ['Požár motoru za letu: kdy se vypouští AGENT 1?','Po 10 sekundách od stisknutí FIRE P/B','Okamžitě','Po 30 sekundách','Až po přistání','10 s počká, aby motor doběhl a lahev byla co nejúčinnější.'],
 ['Kolik jednotek ADIRS má A320?','3','2','1','4','IR 1 a IR 2 pro piloty, IR 3 je záložní.'],
 ['Proč se na A320 často startuje nejdřív motor 2?','Pohání žlutou hydrauliku, na které je parkovací brzda','Je blíž k APU','Má větší výkon','Má víc paliva','Proto je v mnoha postupech pořadí 2 → 1.'],
 ['Co uvidíš v této aplikaci po změně dráhy, když už máš zadané V-rychlosti?','MCDU smaže V1/VR/V2 a ukáže CHECK TAKE OFF DATA','Nic se nezmění','MCDU spočítá nové rychlosti samo','Vymaže se celý letový plán','Rychlosti pak vezmeš z tabulky OFP pro novou dráhu.']]};
let G=null;
const shuf=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function newGame(){const pick=(arr,n)=>shuf(arr).slice(0,n);const qs=[...pick(Q.e,5),...pick(Q.m,5),...pick(Q.h,5)].map(q=>{const o=shuf([0,1,2,3]);return{q:q[0],a:o.map(i=>q[1+i]),ok:o.indexOf(0),why:q[5]}});
 G={qs,i:0,sel:null,state:'ask',ll:{f:true,c:true,p:true},hide:[],help:null};render()}
function prize(i){return i<0?0:LAD[i]}
function safeWin(i){let s=-1;SAFE.forEach(k=>{if(i>k)s=k});return prize(s)}
function lock(k){if(G.state!=='ask'||G.hide.includes(k))return;SND.key();G.sel=k;G.state='lock';render();setTimeout(reveal,1400)}
function reveal(){const q=G.qs[G.i],ok=G.sel===q.ok;G.state=ok?'right':'wrong';ok?SND.chime(1):SND.caution();
 if(ok&&G.i===4&&typeof BADGE!=='undefined')BADGE.award('quiz5');if(ok&&G.i===14){G.state='won';if(typeof BADGE!=='undefined')BADGE.award('quiz')}render()}
function next(){G.i++;G.sel=null;G.hide=[];G.help=null;G.state='ask';render()}
function life(t){if(G.state!=='ask'||!G.ll[t])return;G.ll[t]=false;SND.click();const q=G.qs[G.i],wrong=[0,1,2,3].filter(k=>k!==q.ok&&!G.hide.includes(k));
 if(t==='f'){G.hide=shuf(wrong).slice(0,2)}
 if(t==='c'){const lvl=G.i<5?0.75:G.i<10?0.58:0.45,vis=[0,1,2,3].filter(k=>!G.hide.includes(k));let rest=1-lvl;const p={};vis.forEach(k=>p[k]=0);p[q.ok]=lvl;
  const others=vis.filter(k=>k!==q.ok);others.forEach((k,ix)=>{const v=ix===others.length-1?rest:rest*Math.random();p[k]=v;rest-=v});
  G.help=`<b>👨‍✈️ Kapitán a posádka hlasovali:</b><div class="vote">${[0,1,2,3].map(k=>`<div><i style="height:${Math.round((p[k]||0)*100)}%"></i><b>${'ABCD'[k]}</b><small>${Math.round((p[k]||0)*100)} %</small></div>`).join('')}</div>`}
 if(t==='p'){const sure=G.i<5?0.95:G.i<10?0.8:0.65,right=Math.random()<sure,ans=right?q.ok:shuf(wrong)[0]??q.ok;
  G.help=`<b>📞 Dispečer:</b> „Hele, myslím, že je to <b>${'ABCD'[ans]}</b> – ${q.a[ans]}. Jistý si jsem tak na ${Math.round((right?sure:1-sure+0.25)*100)} %.“`}render()}
function render(){const v=$('quizBody');if(!v)return;if(!G){v.innerHTML=`<div class="qz-start"><div class="qz-logo">💰</div><h2>Chcete být pilotem?</h2><p>15 otázek z předletové přípravy A320 – od lehkých po těžké. Tři žolíky: <b>50 : 50</b>, <b>Kapitán</b> (hlasování posádky) a <b>Telefon dispečerovi</b>. Jistoty na 5. a 10. otázce.</p><button class="btn pri big" id="qzGo">▶ Hrát</button>${BADGE.html()}</div>`;$('qzGo').onclick=()=>{SND.unlock();newGame()};return}
 const q=G.qs[G.i],end=G.state==='wrong'||G.state==='won'||G.state==='left';
 const won=G.state==='won'?prize(14):G.state==='left'?prize(G.i-1):G.state==='wrong'?safeWin(G.i):0;
 v.innerHTML=`<div class="qz"><div class="qz-main"><div class="qz-ll">${[['f','50 : 50'],['c','👨‍✈️ Kapitán'],['p','📞 Dispečer']].map(([k,t])=>`<button class="ll ${G.ll[k]?'':'used'}" data-ll="${k}" ${G.ll[k]&&G.state==='ask'?'':'disabled'}>${t}</button>`).join('')}</div>
  <div class="qz-q"><small>Otázka ${G.i+1} za ${fmt(prize(G.i))}</small>${q.q}</div>
  <div class="qz-a">${q.a.map((t,k)=>{let c='';if(G.hide.includes(k))c='gone';else if(G.sel===k&&G.state==='lock')c='lock';else if(G.state!=='ask'&&G.state!=='lock'&&k===q.ok)c='right';else if(G.state==='wrong'&&G.sel===k)c='wrong';
   return `<button class="ans ${c}" data-ans="${k}" ${G.state==='ask'&&!G.hide.includes(k)?'':'disabled'}><b>${'ABCD'[k]}:</b> ${G.hide.includes(k)?'':t}</button>`}).join('')}</div>
  ${G.help?`<div class="qz-help">${G.help}</div>`:''}
  ${G.state==='right'?`<div class="qz-why ok">✓ Správně! ${q.why}</div><div class="ctl"><button class="btn pri" id="qzNext">Další otázka ▶</button><button class="btn" id="qzLeave">Odejít s ${fmt(prize(G.i))}</button></div>`:''}
  ${end?`<div class="qz-why ${G.state==='wrong'?'bad':'ok'}">${G.state==='wrong'?'✗ Špatně. '+q.why:G.state==='won'?'🏆 MILIONÁŘ! Všech 15 otázek správně.':'Odešel jsi s výhrou.'}<br><b>Výhra: ${fmt(won)}</b></div><div class="ctl"><button class="btn pri" id="qzAgain">Hrát znovu</button></div>`:''}
  ${G.state==='ask'&&G.i>0?`<div class="ctl"><button class="btn" id="qzLeave">Odejít s ${fmt(prize(G.i-1))}</button></div>`:''}</div>
  <ol class="qz-lad" reversed>${LAD.map((p,i)=>`<li class="${i===G.i?'cur':''} ${SAFE.includes(i)?'safe':''} ${i<G.i||(i===G.i&&(G.state==='right'||G.state==='won'))?'done':''}">${fmt(p)}</li>`).reverse().join('')}</ol></div>`;
 v.querySelectorAll('[data-ans]').forEach(b=>b.onclick=()=>lock(+b.dataset.ans));v.querySelectorAll('[data-ll]').forEach(b=>b.onclick=()=>life(b.dataset.ll));
 const cl=v.querySelector('.qz-lad'),cu=v.querySelector('.qz-lad .cur');if(cl&&cu&&cl.scrollWidth>cl.clientWidth)cl.scrollLeft=cu.offsetLeft-cl.clientWidth/2+cu.offsetWidth/2;
 const n=$('qzNext');if(n)n.onclick=next;const a=$('qzAgain');if(a)a.onclick=newGame;
 const l=$('qzLeave');if(l)l.onclick=()=>{if(G.state==='right'){G.i++;}G.state='left';SND.click();render()}}
return{render};
})();

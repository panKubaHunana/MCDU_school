/* ===== Generátor cvičných letů – MCDU trenažér =====
   Letiště, dráhy a přibližné výšky jsou skutečné; SID/STAR, waypointy, frekvence a počasí jsou VYMYŠLENÉ (cvičná data).
   Hmotnosti, palivo a rychlosti = zjednodušený model kalibrovaný na 3 reálné OFP ze SimBriefu (A320-251N). */
'use strict';
const APTS={
 LKPR:{n:'PRAHA',i:'PRG',la:50.101,lo:14.260,el:1247,rw:[['06','24'],['12','30']]},
 LKPD:{n:'PARDUBICE',i:'PED',la:50.013,lo:15.739,el:741,rw:[['09','27']]},
 LKMT:{n:'OSTRAVA',i:'OSR',la:49.696,lo:18.111,el:844,rw:[['04','22']]},
 LKTB:{n:'BRNO',i:'BRQ',la:49.151,lo:16.694,el:778,rw:[['10','28']]},
 LZIB:{n:'BRATISLAVA',i:'BTS',la:48.170,lo:17.213,el:436,rw:[['04','22'],['13','31']]},
 LOWW:{n:'WIEN',i:'VIE',la:48.110,lo:16.570,el:600,rw:[['11','29'],['16','34']]},
 EDDM:{n:'MUENCHEN',i:'MUC',la:48.354,lo:11.786,el:1487,rw:[['08L','26R'],['08R','26L']]},
 EDDF:{n:'FRANKFURT',i:'FRA',la:50.033,lo:8.570,el:364,rw:[['07C','25C'],['07R','25L']]},
 EDDB:{n:'BERLIN',i:'BER',la:52.367,lo:13.503,el:157,rw:[['07L','25R'],['07R','25L']]},
 EDDH:{n:'HAMBURG',i:'HAM',la:53.630,lo:9.988,el:53,rw:[['05','23'],['15','33']]},
 EDDP:{n:'LEIPZIG',i:'LEJ',la:51.420,lo:12.236,el:465,rw:[['08L','26R'],['08R','26L']]},
 EPWA:{n:'WARSZAWA',i:'WAW',la:52.166,lo:20.967,el:361,rw:[['11','29'],['15','33']]},
 EPKK:{n:'KRAKOW',i:'KRK',la:50.078,lo:19.785,el:791,rw:[['07','25']]},
 LHBP:{n:'BUDAPEST',i:'BUD',la:47.437,lo:19.256,el:495,rw:[['13L','31R'],['13R','31L']]},
 LSZH:{n:'ZURICH',i:'ZRH',la:47.465,lo:8.549,el:1416,rw:[['14','32'],['16','34']]},
 LFPG:{n:'PARIS CDG',i:'CDG',la:49.010,lo:2.550,el:392,rw:[['08L','26R'],['09R','27L']]},
 LIRF:{n:'ROMA FCO',i:'FCO',la:41.800,lo:12.250,el:15,rw:[['16R','34L'],['16L','34R']]},
 LIMC:{n:'MILANO MXP',i:'MXP',la:45.630,lo:8.723,el:768,rw:[['17L','35R'],['17R','35L']]},
 LIPZ:{n:'VENEZIA',i:'VCE',la:45.505,lo:12.352,el:7,rw:[['04R','22L']]},
 LEBL:{n:'BARCELONA',i:'BCN',la:41.297,lo:2.078,el:12,rw:[['07L','25R'],['07R','25L']]},
 LEPA:{n:'PALMA',i:'PMI',la:39.552,lo:2.739,el:27,rw:[['06L','24R'],['06R','24L']]},
 EHAM:{n:'AMSTERDAM',i:'AMS',la:52.310,lo:4.768,el:-11,rw:[['18R','36L'],['06','24']],ta:3000},
 EBBR:{n:'BRUSSELS',i:'BRU',la:50.901,lo:4.484,el:184,rw:[['07L','25R'],['07R','25L']]},
 EGLL:{n:'LONDON LHR',i:'LHR',la:51.470,lo:-0.454,el:83,rw:[['09L','27R'],['09R','27L']],ta:6000},
 EKCH:{n:'KOBENHAVN',i:'CPH',la:55.618,lo:12.656,el:17,rw:[['04L','22R'],['12','30']]},
 ESSA:{n:'STOCKHOLM',i:'ARN',la:59.652,lo:17.919,el:137,rw:[['01L','19R'],['08','26']]},
 ENGM:{n:'OSLO',i:'OSL',la:60.194,lo:11.100,el:681,rw:[['01L','19R'],['01R','19L']]},
 EFHK:{n:'HELSINKI',i:'HEL',la:60.317,lo:24.963,el:179,rw:[['04L','22R'],['15','33']]},
 EETN:{n:'TALLINN',i:'TLL',la:59.413,lo:24.833,el:131,rw:[['08','26']]},
 EVRA:{n:'RIGA',i:'RIX',la:56.924,lo:23.971,el:36,rw:[['18','36']]},
 EYVI:{n:'VILNIUS',i:'VNO',la:54.634,lo:25.286,el:646,rw:[['01','19']]},
 LFMN:{n:'NICE',i:'NCE',la:43.658,lo:7.216,el:12,rw:[['04L','22R'],['04R','22L']]},
 LFKJ:{n:'AJACCIO',i:'AJA',la:41.924,lo:8.802,el:18,rw:[['02','20']]},
 LDZA:{n:'ZAGREB',i:'ZAG',la:45.743,lo:16.069,el:353,rw:[['04','22']]},
 LJLJ:{n:'LJUBLJANA',i:'LJU',la:46.224,lo:14.457,el:1273,rw:[['12','30']]},
 LROP:{n:'BUCURESTI',i:'OTP',la:44.572,lo:26.102,el:314,rw:[['08L','26R'],['08R','26L']]},
 LBSF:{n:'SOFIA',i:'SOF',la:42.695,lo:23.406,el:1742,rw:[['09','27']]},
 LGAV:{n:'ATHINAI',i:'ATH',la:37.936,lo:23.944,el:308,rw:[['03L','21R'],['03R','21L']]},
 LPPT:{n:'LISBOA',i:'LIS',la:38.774,lo:-9.134,el:374,rw:[['02','20']]},
 LEMD:{n:'MADRID',i:'MAD',la:40.472,lo:-3.561,el:2000,rw:[['18L','36R'],['14R','32L']]}
};
const BEW=42500,MZFW=62800,MTOW=79000,MLW=66300,PAXKG=84,BAGKG=13,TAB_PAX_LBS=150,LBS=2.20462;

function rngOf(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function gcNm(a,b){const r=Math.PI/180,d1=(b.la-a.la)*r,d2=(b.lo-a.lo)*r,x=Math.sin(d1/2)**2+Math.cos(a.la*r)*Math.cos(b.la*r)*Math.sin(d2/2)**2;return 3440.065*2*Math.asin(Math.sqrt(x))}
const rwHdg=id=>parseInt(id,10)*10;
const angDiff=(a,b)=>Math.abs(((a-b)%360+540)%360-180);

const LEVELS={beg:{dmin:110,dmax:300,wet:0,wmin:2,wmax:9,extra:0,cargo:0},mid:{dmin:110,dmax:780,wet:0.35,wmin:2,wmax:22,extra:0.3,cargo:15},exp:{dmin:250,dmax:780,wet:0.6,wmin:8,wmax:28,extra:1,cargo:20}};
function generate(seed,lvl){const LV=LEVELS[lvl]||LEVELS.mid;
 const R=rngOf(seed),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=arr=>arr[Math.floor(R()*arr.length)];
 const ids=Object.keys(APTS);
 let from,to,gc;
 for(let k=0;k<500;k++){from=pick(ids);to=pick(ids);if(from===to)continue;gc=gcNm(APTS[from],APTS[to]);if(gc>=LV.dmin&&gc<=LV.dmax)break}
 const A=APTS[from],B=APTS[to];
 const alts=ids.filter(x=>x!==from&&x!==to).map(x=>[x,gcNm(B,APTS[x])]).filter(x=>x[1]>=60&&x[1]<=330).sort((p,q)=>p[1]-q[1]);
 const [altn,altGc]=alts.length?alts[Math.min(alts.length-1,ri(0,2))]:[from,gc];
 const dist=Math.round(gc*1.09);
 // --- počasí ---
 const wx=ap=>{const base=Math.round(19-(ap.la-36)*0.85),oat=base+ri(-5,5),wet=R()<LV.wet,dir=ri(1,36)*10,spd=ri(LV.wmin,LV.wmax);
  const dew=oat-ri(1,6),qnh=ri(996,1034);return{oat,dew,qnh,wdir:dir,wspd:spd,wet,precip:wet?(oat<=1?'-SN':'-RA'):'',cld:wet?['BKN008','OVC012','BKN015'][ri(0,2)]:['FEW030','SCT040','NSC','FEW025'][ri(0,3)],vis:wet?ri(30,80)*100:9999}};
 const wd=wx(A),wa=wx(B),wl=wx(APTS[altn]);
 const bestEnd=(ap,w)=>{let best=null,bd=999;for(const pr of ap.rw)for(const e of pr){const d=angDiff(rwHdg(e),w.wdir);if(d<bd){bd=d;best=e}}return best};
 const rwyDep=bestEnd(A,wd),rwyArr=bestEnd(B,wa);
 const pairOf=(ap,e)=>ap.rw.find(p=>p.includes(e));
 // --- hmotnosti ---
 const pax=ri(110,180),bag=pax*BAGKG;let cargo=ri(0,LV.cargo)*100;
 let payload=pax*PAXKG+bag+cargo;if(BEW+payload>MZFW){cargo-=BEW+payload-MZFW;payload=pax*PAXKG+bag+cargo}
 const zfw=BEW+payload;
 const fl=dist<140?ri(8,12)*10:dist<260?ri(11,14)*20:ri(32,37)*10;
 const ci=ri(10,60);
 const wc=ri(-25,20); // + tailwind
 const wf=1-wc/450;
 const trip=Math.round((330+5.97*dist)*wf+(zfw-60140)*0.012*dist/150);
 const tripT=Math.round((10+0.157*dist)*wf);
 const altDist=Math.round(altGc*1.1),altF=Math.round(560+4.6*altDist),altT=Math.round(14+0.135*altDist);
 const extra=R()<LV.extra?ri(1,6)*100:0,taxi=ri(20,25)*10;
 let lw=zfw+3000,cont=0,fin=0;
 for(let k=0;k<5;k++){fin=Math.round(0.01408*lw);cont=Math.round(Math.max(trip*0.05,0.0086*lw));lw=zfw+cont+altF+fin+extra}
 const block=trip+cont+altF+fin+taxi+extra,tow=zfw+block-taxi;
 // --- vzlet ---
 const twet=wd.wet,flaps=tow>70000?2:1;
 const vr=Math.round(131+(tow/1000-57.6)*0.95+A.el/2000),v2=vr+1,v1=twet?vr-6:vr;
 let flex=Math.round(74-(tow/1000-57.6)*1.4-A.el/1000*2-(twet?2:0));flex=Math.min(70,Math.max(wd.oat+12,flex));
 const icing=(wd.oat<=10&&(wd.wet||wd.vis<5000));
 // --- trat (vymyšlené fixy) ---
 const CV='BCDGKLMNPRSTVZ',VV='AEIOU',name=()=>{let s='';for(let i=0;i<5;i++)s+=i%2?VV[ri(0,4)]:CV[ri(0,CV.length-1)];return s};
 const used=new Set(),uname=()=>{let n;do n=name();while(used.has(n));used.add(n);return n};
 const exitFix=uname(),entryFix=uname();
 const sids={},stars={},apprs={};
 const letters='ABCDEFGHJKLMNPQRSTUVWXYZ';
 A.rw.flat().forEach((e,i)=>{const fx=e===rwyDep?exitFix:uname();sids[e]={name:fx.slice(0,5)+ri(1,7)+letters[(i*5+ri(0,4))%24],legs:[[uname(),ri(2,4)],[fx,ri(6,10)]]}});
 const sidT=sids[rwyDep].legs[1][1];
 B.rw.flat().forEach((e,i)=>{const fx=e===rwyArr?entryFix:uname();const n=ri(3,5),legs=[];let t=tripT-ri(14,20);legs.push([fx,t]);for(let j=1;j<n;j++){t+=ri(2,4);legs.push([uname(),Math.min(t,tripT-2)])}
  stars[e]={name:fx.slice(0,5)+ri(1,7)+letters[(i*7+ri(0,4))%24],legs};
  const ilsF=(108.1+ri(0,19)*0.2).toFixed(2);apprs[e]={id:'ILS'+e,f:ilsF,ident:'I'+B.i.slice(0,2)+(i?String.fromCharCode(65+i):''),crs:(rwHdg(e)+ri(-3,3)+360)%360,da:Math.round((B.el+200)/10)*10}});
 const depIls=A.rw.flat().map((e,i)=>({e,f:(108.1+ri(0,19)*0.2).toFixed(2),ident:'I'+A.i.slice(0,2)+(i?String.fromCharCode(65+i):''),crs:(rwHdg(e)+ri(-3,3)+360)%360}));
 const vorDep={id:A.i,f:+(112+ri(0,119)*0.05).toFixed(2)},vorArr={id:B.i,f:+(112+ri(0,119)*0.05).toFixed(2)};
 const ta=ap=>ap.ta||5000;
 const fltNo='CZE'+String(ri(100,9899)).padStart(4,'0');
 const crzTemp=Math.round(15-2*fl/10+ri(-3,5));
 const d=new Date(),day=d.getUTCDate(),mon=['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][d.getUTCMonth()],yr=String(d.getUTCFullYear()).slice(2);
 const offMin=ri(6*12,21*12)*5,outT=offMin-15;
 const hm=m=>String(Math.floor(((m%1440)+1440)%1440/60)).padStart(2,'0')+String(((m%60)+60)%60).padStart(2,'0');
 return{seed,lvl:lvl||'mid',fltNo,from,to,altn,A,B,AL:APTS[altn],dist,altDist,gc:Math.round(gc),fl,ci,wc,pax,bag,cargo,payload,zfw,tow,lw:tow-trip,trip,tripT,cont,altF,altT,fin,taxi,extra,block,
  rwyDep,rwyArr,pairDep:pairOf(A,rwyDep),pairArr:pairOf(B,rwyArr),wd,wa,wl,flaps,v1,vr,v2,flex,icing,sids,stars,apprs,depIls,vorDep,vorArr,taDep:ta(A),taArr:ta(B),crzTemp,
  date:String(day).padStart(2,'0')+mon+yr,outT:hm(outT),offT:hm(offMin),onT:hm(offMin+tripT),inT:hm(offMin+tripT+8),offMin,
  sid:sids[rwyDep].name,star:stars[rwyArr].name,appr:'ILS'+rwyArr,exitFix,entryFix,
  route:`${from}/${rwyDep} N0${fl>=240?440:380}F${String(fl).padStart(3,'0')} ${sids[rwyDep].name} ${exitFix} DCT ${entryFix} ${stars[rwyArr].name} ${to}/${rwyArr}`};
}

/* ---- OFP text (LIDO-like) ---- */
function ofpText(F){
 const p=(s,n)=>String(s).padStart(n),q=(s,n)=>String(s).padEnd(n),hh=m=>String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0');
 const wcS=(F.wc>=0?'P':'M')+String(Math.abs(F.wc)).padStart(3,'0');
 const metar=(ic,w)=>`${ic} ${F.date.slice(0,2)}${F.outT}Z ${String(w.wdir).padStart(3,'0')}${String(w.wspd).padStart(2,'0')}KT ${w.vis} ${w.precip?w.precip+' ':''}${w.cld} ${w.oat<0?'M'+String(-w.oat).padStart(2,'0'):String(w.oat).padStart(2,'0')}/${w.dew<0?'M'+String(-w.dew).padStart(2,'0'):String(w.dew).padStart(2,'0')} Q${w.qnh}`;
 const oatS=t=>(t<0?'M':'')+Math.abs(t).toFixed(1),wnd=w=>String(w.wdir).padStart(3,'0')+'M'+String(w.wspd).padStart(2,'0');
 const other=F.pairDep.find(e=>e!==F.rwyDep);
 const fd=F.wd.wet?F.flex+2:F.flex;const row=(e,wet,dv)=>{const vr=F.vr+dv,v1=wet?vr-6:vr,fx=fd-(wet?2:0)-(e===F.rwyDep?0:3);return `${q(e,4)} ${p(Math.round(MTOW),5)} ${p(fx,3)} ${q('1+F',5)} ${p(F.flaps,2)} ${p(v1,4)} ${p(vr,4)} ${p(vr+1,4)}  ${wet?'WET':'DRY'}`};
 const L=[];
 L.push(`[ OFP ]  CVIČNÝ LET – data jsou vygenerovaná pro trénink`);
 L.push(``);
 L.push(`OFP 1 ${F.fltNo}  ${F.from}-${F.to}  ${F.date}  A320-251N  G-INEO`);
 L.push(`ATC C/S ${q(F.fltNo,8)} ${F.from}/${F.A.i}  ${F.to}/${F.B.i}   CI ${F.ci}`);
 L.push(`STD ${F.offT} STA ${F.onT}   GND DIST ${F.dist}   AIR DIST ${F.dist-F.wc}`);
 L.push(``);
 L.push(`                     ZFW     TOW     LAW`);
 L.push(`MAXIMUM          ${p(MZFW,6)}  ${p(MTOW,6)}  ${p(MLW,6)}     AVG W/C ${wcS}`);
 L.push(`ESTIMATED        ${p(F.zfw,6)}  ${p(F.tow,6)}  ${p(F.lw,6)}`);
 L.push(``);
 L.push(`ALTN ${F.altn}   FL STEPS ${F.from}/0${String(F.fl).padStart(3,'0')}/${F.to}`);
 L.push(``);
 L.push(`--------------------------------------------------------------`);
 L.push(`PLANNED FUEL`);
 L.push(`FUEL          ARPT  FUEL   TIME`);
 L.push(`TRIP          ${F.to}  ${p(F.trip,5)}  ${hh(F.tripT)}`);
 L.push(`CONT 15 MIN         ${p(F.cont,5)}  0015`);
 L.push(`ALTN          ${F.altn}  ${p(F.altF,5)}  ${hh(F.altT)}`);
 L.push(`FINRES              ${p(F.fin,5)}  0030`);
 L.push(`EXTRA               ${p(F.extra,5)}`);
 L.push(`T/OFF FUEL          ${p(F.block-F.taxi,5)}`);
 L.push(`TAXI          ${F.from}  ${p(F.taxi,5)}`);
 L.push(`BLOCK FUEL          ${p(F.block,5)}`);
 L.push(`FINRES+ALTN         ${p(F.fin+F.altF,5)}`);
 L.push(``);
 L.push(`WEIGHTS           EST     MAX`);
 L.push(`PAX    ${p(F.pax,3)}`);
 L.push(`BAG/CARGO      ${p(((F.bag+F.cargo)/1000).toFixed(1),5)}`);
 L.push(`PAYLOAD        ${p((F.payload/1000).toFixed(1),5)}`);
 L.push(`ZFW            ${p((F.zfw/1000).toFixed(1),5)}   ${(MZFW/1000).toFixed(1)}`);
 L.push(`FUEL           ${p((F.block/1000).toFixed(1),5)}`);
 L.push(`STAB TRIM ......`);
 L.push(``);
 L.push(`--------------------------------------------------------------`);
 L.push(`ROUTE`);
 L.push(F.route);
 L.push(``);
 L.push(`--------------------------------------------------------------`);
 L.push(`RUNWAY ANALYSIS                 BEW/CG ${BEW}/.....`);
 L.push(``);
 L.push(`TAKEOFF DATA`);
 L.push(`APT  PRWY  POAT   PWIND   PQNH  FLP  MT  V1  VR  V2   PTOW`);
 L.push(`${F.from} ${q(F.rwyDep,4)} ${p(oatS(F.wd.oat),5)}  ${wnd(F.wd)}  ${F.wd.qnh}   ${F.flaps}  ${p(F.flex,3)} ${F.v1} ${F.vr} ${F.v2}  ${F.tow}`);
 L.push(`RMKS FLEX ${F.flex}   ${F.wd.wet?'WET RWY':'DRY RWY'}   BLEEDS ON${F.icing?'   ENG A/I ON':''}`);
 L.push(``);
 L.push(`DRY RWY - PTOW - CALM WIND`);
 L.push(`RWY   MTOW   MT CONFG FLP   V1   VR   V2`);
 L.push(row(F.rwyDep,false,0));L.push(row(other,false,1));
 L.push(`WET RWY - PTOW - CALM WIND`);
 L.push(row(F.rwyDep,true,0));L.push(row(other,true,1));
 L.push(``);
 L.push(`LANDING DATA`);
 L.push(`APT  PRWY  POAT   PWIND   PQNH  FLP   PLDW`);
 L.push(`${F.to} ${q(F.rwyArr,4)} ${p(oatS(F.wa.oat),5)}  ${wnd(F.wa)}  ${F.wa.qnh}  FULL  ${F.lw}`);
 L.push(``);
 L.push(`--------------------------------------------------------------`);
 L.push(`CHART INFO (cvičné)`);
 L.push(`${F.to} ${F.appr}  LOC ${F.apprs[F.rwyArr].f}  CRS ${String(F.apprs[F.rwyArr].crs).padStart(3,'0')}  DA ${F.apprs[F.rwyArr].da} FT  ELEV ${F.B.el}`);
 L.push(`${F.from} VOR ${F.vorDep.id} ${F.vorDep.f.toFixed(2)}    ${F.to} VOR ${F.vorArr.id} ${F.vorArr.f.toFixed(2)}`);
 L.push(``);
 L.push(`WX`);
 L.push(`DEP  ${metar(F.from,F.wd)}`);
 L.push(`DEST ${metar(F.to,F.wa)}`);
 L.push(`ALTN ${metar(F.altn,F.wl)}`);
 return L.join('\n');
}
if(typeof module!=='undefined')module.exports={generate,ofpText,APTS};

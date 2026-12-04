/* ===== MCDU škola – cvičné MCDU A320 s náhodnými lety ===== */
'use strict';
{
const $=id=>document.getElementById(id);
const LBS=2.20462,TAB_PAX_LBS=150,BEW=42500;
const load=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
const store=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* ================= LET ================= */
let seed=load('mcdu-seed',null);if(seed==null)seed=Math.floor(Math.random()*1e9);
let lvl=load('mcdu-lvl','beg');
let F=generate(seed,lvl);
{const c=load('mcdu-chg',null);if(c&&c.seed===seed&&c.chg)F.chg=c.chg}
const blankT=()=>({pax:0,cargo:0,fuel:0,loaded:null});
const blank=()=>({page:'MENU',sp:'',msg:null,msgC:'w',
 from:null,to:null,altn:null,flt:null,ci:null,fl:null,flTemp:null,tropo:36090,
 rwy:null,sid:null,appr:null,star:null,ins:false,disc:true,tmp:null,scroll:0,
 vor1:null,vor2:null,crs1:null,crs2:null,ilsMan:null,ilsCrs:null,adf1:null,adf2:null,
 taxi:200,taxiE:false,zfw:null,zfwcg:null,block:null,rsvF:null,rsvP:5,altnF:null,finF:null,finT:30,minDest:null,tw:0,twE:false,fobMan:null,
 v1:null,vr:null,v2:null,taE:false,ta:null,thrE:false,thr:null,acc:null,flaps:null,ths:null,flex:null,
 qnh:null,temp:null,wdir:null,wspd:null,vappMan:null,baro:null,radio:null,ldg:'FULL',phase:'TO',eng:false,air:false,t0:Date.now(),evald:false});
let S=Object.assign(blank(),load('mcdu-state',{}),{msg:null,sp:''});
let T=Object.assign(blankT(),load('mcdu-tablet',{}));
if(load('mcdu-state-seed',null)!==seed){S=blank();T=blankT()}
const R0=rngOf(seed^0x5bd1e995),initFuel=Math.round((2500+R0()*6000)/10)*10;
let hints=load('mcdu-hints',true),tab='help';
let LS=Object.assign({on:false,i:0},load('mcdu-lesson',{}));
let EXAM=false;
const TD=()=>F.chg?Object.assign({},F,F.chg):F;
const H_ON=()=>lvl!=='exp'&&hints&&!EXAM;
const save=()=>{store('mcdu-chg',{seed,chg:F.chg||null});store('mcdu-state',S);store('mcdu-tablet',T);store('mcdu-seed',seed);store('mcdu-state-seed',seed);store('mcdu-hints',hints);store('mcdu-lvl',lvl);store('mcdu-lesson',LS)};
function newFlight(s){seed=s!=null?s:Math.floor(Math.random()*1e9);F=generate(seed,lvl);S=blank();T=blankT();draw()}

/* ================= VÝPOČTY ================= */
const t1=kg=>kg==null?null:(Math.round(kg/100)/10).toFixed(1);
const hhmm=m=>{m=Math.max(0,Math.round(m));return String(Math.floor(m/60)%24).padStart(2,'0')+String(m%60).padStart(2,'0')};
const complete=()=>S.ins&&S.sid&&S.star&&S.appr&&!S.disc&&S.from===F.from&&S.to===F.to;
const planOK=()=>S.from&&S.zfw!=null&&S.block!=null;
const gcFT=()=>S.from&&S.to?gcNm(APTS[S.from],APTS[S.to]):0;
function trip(){if(!planOK())return null;const wf=1-(S.tw)/450;
 if(complete())return Math.round(F.trip*(1-(S.tw-F.wc)/450)+(S.zfw-F.zfw)*0.012*F.dist/150);return Math.round((330+5.97*gcFT())*wf)}
function tripT(){if(complete())return Math.round(F.tripT*(1-(S.tw-F.wc)/450));return Math.round((10+0.157*gcFT())*(1-S.tw/450))}
const tlbsKg=()=>T.loaded?{pay:(T.loaded.pax*TAB_PAX_LBS+T.loaded.cargo)/LBS,fuel:T.loaded.fuel/LBS}:null;
const tabCG=()=>{const l=T.loaded;if(!l)return null;return Math.round((26.6-l.pax*0.013+l.cargo/14000)*10)/10};
const tow=()=>planOK()?S.zfw+S.block-S.taxi:null;
const lw=()=>{const a=tow(),b=trip();return a==null||b==null?null:a-b};
function rsv(){const tr=trip();if(S.rsvF!=null)return S.rsvF;return tr==null?null:tr*S.rsvP/100}
function rsvPct(){const tr=trip(),r=rsv();if(S.rsvF==null)return S.rsvP;return tr?r/tr*100:null}
function altnFuel(){if(!S.altn)return null;if(S.altnF!=null)return S.altnF;if(!planOK())return null;if(S.altn===F.altn&&S.to===F.to)return F.altF;return Math.round(560+4.6*gcNm(APTS[S.to],APTS[S.altn])*1.1)}
function altnTime(){if(S.altn===F.altn&&S.to===F.to)return F.altT;return S.altn&&S.to?Math.round(14+0.135*gcNm(APTS[S.to],APTS[S.altn])*1.1):0}
function fin30(){const l=lw();return l==null?null:l*0.01408}
function finFuel(){if(S.finF!=null)return S.finF;const f=fin30();return f==null?null:f*S.finT/30}
function finTime(){if(S.finF==null)return S.finT;const f=fin30();return f?S.finF/f*30:null}
function minDest(){if(S.minDest!=null)return S.minDest;const a=altnFuel(),f=finFuel();if(f==null)return null;return (a||0)+f}
function tankFuel(){const t=tlbsKg();return t?Math.round(t.fuel):initFuel}
function fob(){if(!S.eng)return null;if(S.fobMan!=null)return S.fobMan;return S.air?tankFuel()-S.taxi:tankFuel()}
function extra(){const b=S.eng?fob():S.block,tr=trip(),r=rsv(),m=minDest();if(b==null||tr==null||m==null)return null;return b-(S.air?0:S.taxi)-tr-(S.air?0:(r||0))-m}
function extraT(){const e=extra(),f=fin30();return e==null||!f?null:e/(f/30)}
const sq=(w,ref)=>Math.sqrt(w/ref);
function fso(wkg){if(wkg==null)return null;const w=wkg/1000;return{F:Math.round(131*sq(w,46.6)),S:Math.round(164*sq(w,46.6)),O:Math.round(179*sq(w,46.6))}}
function vls(){const l=lw();if(l==null)return null;return Math.round(125*sq(l/1000,56.4))+(S.ldg==='CONF3'?5:0)}
function vapp(){if(S.vappMan!=null)return S.vappMan;const v=vls();if(v==null)return null;let add=5;if(S.wdir!=null&&S.appr){const hw=S.wspd*Math.cos((S.wdir-parseInt(S.appr.slice(3))*10)*Math.PI/180);add=Math.min(15,Math.max(5,hw/3))}return Math.round(v+add)}
const elevOf=ic=>ic&&APTS[ic]?APTS[ic].el:0;
const taDef=()=>F.taDep,thrDef=()=>Math.round((elevOf(S.from)+1000)/10)*10;

/* ================= DISPLEJ ================= */
let G;
function clr(){G=Array.from({length:14},()=>Array.from({length:24},()=>({ch:' ',c:'w',s:false})))}
function put(r,t,o={}){t=String(t);let x=o.x!=null?o.x:(o.a==='r'?24-t.length:o.a==='c'?Math.floor((24-t.length)/2):0);for(let i=0;i<t.length;i++){const X=x+i;if(X>=0&&X<24)G[r][X]={ch:t[i],c:o.c||'w',s:!!o.s}}}
const L=(r,t,c='w',s=false)=>put(r,t,{c,s}),R=(r,t,c='w',s=false)=>put(r,t,{c,s,a:'r'}),C=(r,t,c='w',s=false)=>put(r,t,{c,s,a:'c'});
const esc=ch=>ch==='<'?'&lt;':ch==='>'?'&gt;':ch==='&'?'&amp;':ch;
function draw(){clr();(PAGES[S.page]||PAGES.MENU).r();
 put(13,S.msg!=null?S.msg:S.sp,{c:S.msg!=null?S.msgC:'w'});
 $('screen').innerHTML=G.map(row=>'<div class="row">'+row.map(z=>z.ch==='#'?'<span class="box"></span>':'<span class="'+z.c+(z.s?' s':'')+'">'+esc(z.ch)+'</span>').join('')+'</div>').join('');
 document.querySelectorAll('.k.pg').forEach(b=>b.classList.toggle('on',b.dataset.p===pageKey()));
 lessonTick();renderSide();hlTargets();lvlUI();save()}
function pageKey(){const p=S.page;if(p.startsWith('INIT')||p==='ROUTE')return 'INIT';if(['FPLN','DEP','ARR'].includes(p))return 'FPLN';if(p==='PERF')return 'PERF';return p}
const say=(m,c='w')=>{S.msg=m;S.msgC=c};
const take=()=>{const v=S.sp;S.sp='';return v};
const F1=/^\d{1,2}(\.\d)?$/,kgOf=s=>Math.round(parseFloat(s)*1000);

/* ================= STRÁNKY ================= */
const PAGES={};
PAGES.MENU={r(){C(0,'MCDU MENU');L(2,'<FMGC','g');L(4,'<ATSU');L(6,'<AIDS');L(8,'<CFDS');C(12,'SELECT DESIRED SYSTEM','w',true)},l(k){if(k==='L1')S.page='INITA';else say('NOT ALLOWED')}};
PAGES.INITA={r(){C(0,'INIT');put(0,'←→',{x:21});
 L(1,' CO RTE','w',true);R(1,'FROM/TO  ','w',true);L(2,S.from?'NONE':'##########',S.from?'c':'w');R(2,S.from?S.from+'/'+S.to:'####/####',S.from?'c':'w');
 L(3,'ALTN/CO RTE','w',true);L(4,S.altn?S.altn+'/NONE':'----/----------',S.altn?'c':'w');R(3,'INIT ','w',true);R(4,'REQUEST*','a');
 L(5,'FLT NBR','w',true);L(6,S.flt||'########',S.flt?'c':'w');R(6,'IRS INIT>');
 L(9,'COST INDEX','w',true);L(10,S.ci!=null?String(S.ci):(S.from?'###':'---'),S.ci!=null?'c':'w');R(10,'WIND/TEMP>');
 L(11,'CRZ FL/TEMP','w',true);R(11,'TROPO','w',true);
 if(S.fl!=null){L(12,'FL'+String(S.fl).padStart(3,'0'),'c');const tt=S.flTemp!=null?S.flTemp:Math.round(15-2*S.fl/10);put(12,'/'+(tt>0?'+':'')+tt+'°',{x:5,c:'c',s:S.flTemp==null})}else L(12,S.from?'#####/###°':'-----/---°');
 R(12,String(S.tropo),'c',true)},
 l(k){const v=S.sp;
  if(k==='R1'){if(v==='CLR'){take();Object.assign(S,{from:null,to:null,altn:null,rwy:null,sid:null,appr:null,star:null,ins:false,disc:true});return}
   const m=v.match(/^([A-Z]{4})\/([A-Z]{4})$/);if(!m)return say('FORMAT ERROR');if(!APTS[m[1]]||!APTS[m[2]])return say('NOT IN DATABASE');
   take();Object.assign(S,{from:m[1],to:m[2],rwy:null,sid:null,appr:null,star:null,ins:false,disc:true,page:'ROUTE'});return}
  if(k==='L1'){if(v)say('NOT IN DATABASE');return}
  if(k==='L2'){if(!S.from)return say('NOT ALLOWED');if(v==='CLR'){take();S.altn=null;S.altnF=null;return}
   const a=v.replace(/\/.*$/,'');if(!/^[A-Z]{4}$/.test(a))return say('FORMAT ERROR');if(!APTS[a])return say('NOT IN DATABASE');take();S.altn=a;return}
  if(k==='L3'){if(v==='CLR'){take();S.flt=null;return}if(!/^[A-Z0-9]{1,8}$/.test(v))return say('FORMAT ERROR');take();S.flt=v;return}
  if(k==='L5'){if(!S.from)return say('NOT ALLOWED');if(!/^\d{1,3}$/.test(v))return say('FORMAT ERROR');take();S.ci=+v;return}
  if(k==='L6'){if(!S.from)return say('NOT ALLOWED');if(v==='CLR'){take();S.fl=null;S.flTemp=null;return}
   const m=v.match(/^(?:FL)?(\d{1,3})?(?:\/([+-]?\d{1,2}))?$/);if(!m||(!m[1]&&m[2]==null))return say('FORMAT ERROR');
   if(m[1]){const f=+m[1];if(f<10||f>398)return say('ENTRY OUT OF RANGE');S.fl=f}
   if(m[2]!=null){if(S.fl==null)return say('NOT ALLOWED');S.flTemp=+m[2]}take();return}
  if(k==='R6'){if(!/^\d{4,5}$/.test(v))return say('FORMAT ERROR');const t=+v;if(t<1000||t>60000)return say('ENTRY OUT OF RANGE');take();S.tropo=t;return}
  if(k==='R2'){if(lvl==='exp'||LS.on||EXAM)return say('NOT ALLOWED');return initRequest()}
  if(k==='R3'||k==='R5')return say('NOT AVAILABLE');
  say('NOT ALLOWED')},
 slew(){S.page=S.eng?'FUEL':'INITB'}};
PAGES.ROUTE={r(){C(0,S.from+'/'+S.to);C(2,'NONE','g');L(12,'<RETURN')},l(k){if(k==='L6')S.page='INITA'}};

function fuelRows(fp){
 const tr=trip(),a=altnFuel(),ff=finFuel(),md=minDest();
 L(5,'RTE RSV/%','w',true);
 if(fp&&S.air)L(6,'---.-/--.-');else{const r=rsv(),p=rsvPct();L(6,(r==null?'---.-':t1(r))+'/'+(p==null?'--.-':p.toFixed(1)),'c',S.rsvF==null)}
 L(7,'ALTN /TIME','w',true);L(8,a==null?'---.-/----':t1(a)+'/'+(S.altnF!=null?'----':hhmm(altnTime())),a==null?'w':'c',S.altnF==null);
 L(9,'FINAL/TIME','w',true);{const ft=finTime();L(10,(ff==null?' -.-':t1(ff))+'/'+(ft==null?'----':hhmm(ft)),'c',!(S.finF!=null||S.finT!==30))}
 L(11,'MIN DEST FOB','w',true);L(12,md==null?'---.-':t1(md),md==null?'w':'c',S.minDest==null);return tr}
const xtraStr=()=>{const e=extra();return[e==null?'---.-/----':(e<-50?'-':'')+t1(Math.abs(e))+'/'+(e<0?'----':hhmm(extraT())),e==null?'w':(e<-50?'a':'g')]};
PAGES.INITB={r(){C(0,'INIT FUEL PREDICTION');put(0,'←→',{x:22});
 L(1,'TAXI','w',true);L(2,t1(S.taxi),'c',!S.taxiE);
 const tr=trip();L(3,'TRIP /TIME','w',true);L(4,tr==null?'---.-/----':t1(tr)+'/'+hhmm(tripT()),tr==null?'w':'g');
 fuelRows(false);
 R(1,'ZFW/ZFWCG','w',true);if(S.zfw==null&&S.zfwcg==null)R(2,'##.#/##.#');else R(2,(S.zfw==null?'##.#':t1(S.zfw))+'/'+(S.zfwcg==null?'##.#':S.zfwcg.toFixed(1)),'c');
 R(3,'BLOCK','w',true);R(4,S.block==null?'##.#':t1(S.block),'c');
 R(7,'TOW/    LW','w',true);{const a=tow(),b=lw();R(8,(a==null?'---.-':t1(a))+'/ '+(b==null?'---.-':t1(b)),a==null?'w':'g')}
 R(9,'TRIP WIND','w',true);R(10,(S.tw<0?'HD':'TL')+String(Math.abs(S.tw)).padStart(3,'0'),'c',!S.twE);
 R(11,'EXTRA/TIME','w',true);const [xs,xc]=xtraStr();R(12,xs,xc)},
 l(k){fuelLsk(k,false)},slew(){S.page='INITA'}};
function fuelLsk(k,fp){const v=S.sp;
 if(k==='L1'&&!fp){if(v==='CLR'){take();S.taxi=200;S.taxiE=false;return}if(!F1.test(v))return say('FORMAT ERROR');take();S.taxi=kgOf(v);S.taxiE=true;return}
 if(k==='L3'){if(S.air&&fp)return say('NOT ALLOWED');if(v==='CLR'){take();S.rsvF=null;S.rsvP=5;return}let m;
  if((m=v.match(/^\/(\d{1,2}(\.\d)?)$/))){const p=+m[1];if(p>15)return say('ENTRY OUT OF RANGE');take();S.rsvF=null;S.rsvP=p;return}
  if(F1.test(v)){const f=kgOf(v);if(f>10000)return say('ENTRY OUT OF RANGE');take();S.rsvF=f;return}return say('FORMAT ERROR')}
 if(k==='L4'){if(!S.altn)return say('NOT ALLOWED');if(v==='CLR'){take();S.altnF=null;return}const a=v.replace(/\/.*/,'');if(!F1.test(a))return say('FORMAT ERROR');take();S.altnF=kgOf(a);return}
 if(k==='L5'){if(v==='CLR'){take();S.finF=null;S.finT=30;return}let m;
  if((m=v.match(/^\/(\d{1,4})$/))){let t=+m[1];if(m[1].length>=3)t=Math.floor(+m[1]/100)*60+(+m[1]%100);if(t>90)return say('ENTRY OUT OF RANGE');take();S.finF=null;S.finT=t;return}
  if(F1.test(v)){take();S.finF=kgOf(v);return}return say('FORMAT ERROR')}
 if(k==='L6'){if(v==='CLR'){take();S.minDest=null;return}if(!F1.test(v))return say('FORMAT ERROR');take();S.minDest=kgOf(v);return}
 if(k===(fp?'R3':'R1')){if(v==='CLR')return say('NOT ALLOWED');const m=v.match(/^(\d{1,2}(?:\.\d)?)?(?:\/(\d{1,2}(?:\.\d)?))?$/);if(!m||(!m[1]&&!m[2]))return say('FORMAT ERROR');
  if(m[1]){const z=kgOf(m[1]);if(z<35000||z>70000)return say('ENTRY OUT OF RANGE')}if(m[2]){const c=+m[2];if(c<8||c>50)return say('ENTRY OUT OF RANGE')}
  take();if(m[1])S.zfw=kgOf(m[1]);if(m[2])S.zfwcg=+m[2];return}
 if(k==='R2'&&!fp){if(v==='CLR')return say('NOT ALLOWED');if(!F1.test(v))return say('FORMAT ERROR');const b=kgOf(v);if(b>19000)return say('ENTRY OUT OF RANGE');take();S.block=b;return}
 if(k==='R4'&&fp){if(v==='CLR'){take();S.fobMan=null;return}if(/^\/(FF|FQ|FF\+FQ)$/.test(v))return say('NOT AVAILABLE');if(!F1.test(v))return say('FORMAT ERROR');take();S.fobMan=kgOf(v);return}
 if(k==='R5'&&!fp){if(v==='CLR'){take();S.tw=0;S.twE=false;return}const m=v.match(/^(HD|TL|H|T|\+|-)?(\d{1,3})$/);if(!m)return say('FORMAT ERROR');const n=+m[2];if(n>250)return say('ENTRY OUT OF RANGE');
  take();S.tw=(m[1]==='HD'||m[1]==='H'||m[1]==='-')?-n:n;S.twE=true;return}
 say('NOT ALLOWED')}
PAGES.FUEL={r(){C(0,'FUEL PRED');L(1,'AT','w',true);C(1,S.air?' UTC':'TIME','w',true);R(1,'EFOB','w',true);
 R(5,'ZFW/ZFWCG','w',true);R(7,'FOB    ','w',true);R(9,'GW/    CG','w',true);R(11,'EXTRA/TIME','w',true);
 if(!S.eng){L(2,S.to||'----',S.to?'g':'w');C(2,'----');R(2,'----');L(4,S.altn||'----',S.altn?'g':'w');C(4,'----');R(4,'--.-');
  L(5,'RTE RSV/%','w',true);L(6,'---');L(7,'ALTN /TIME','w',true);L(8,'---.-/----');L(9,'FINAL/TIME','w',true);
  L(11,'MIN DEST FOB','w',true);const md=minDest();L(12,md==null?'---.-':t1(md),md==null?'w':'c',true);return}
 const tr=fuelRows(true),fo=fob(),md=minDest(),a=altnFuel();
 if(tr!=null&&S.to){const ef=fo-(S.air?0:S.taxi)-tr,et=S.air?F.offMin+tripT():tripT();
  L(2,S.to+(S.appr?S.appr.slice(3):''),'g');C(2,hhmm(et));R(2,t1(ef),md!=null&&ef<md?'a':'g');
  if(S.altn&&a!=null){L(4,S.altn,'g');C(4,hhmm(et+altnTime()));R(4,t1(ef-a),'g')}else{L(4,'----');C(4,'----');R(4,'--.-')}}
 else{L(2,'----');C(2,'----');R(2,'--.-');L(4,'----');C(4,'----');R(4,'--.-')}
 if(S.zfw==null||S.zfwcg==null)R(6,'##.#/##.#');else R(6,t1(S.zfw)+'/'+S.zfwcg.toFixed(1),'c');
 R(8,t1(fo)+'/FF+FQ','c');
 R(10,S.zfw==null?'---.-/--.-':t1(S.zfw+fo)+'/ '+(S.zfwcg!=null?S.zfwcg.toFixed(1):'--.-'),S.zfw==null?'w':'g');
 const [xs,xc]=xtraStr();R(12,xs,xc,true)},
 l(k){if(!S.eng)return say('NOT ALLOWED');fuelLsk(k,true)},slew(){S.page='INITA'}};

/* ---- F-PLN ---- */
const sidsOf=()=>S.from===F.from?F.sids:{},starsOf=()=>S.to===F.to?F.stars:{};
function legs(){const a=[];if(!S.from)return a;const pt=complete()?1:0;
 a.push({id:S.from+(S.rwy||''),t:0,k:'org'});
 if(S.sid){const sd=Object.values(sidsOf()).find(x=>x.name===S.sid);if(sd)sd.legs.forEach(([n,t])=>a.push({id:n,via:S.sid,t}))}
 if(S.disc)a.push({k:'disc'});
 if(S.star){const st=Object.values(starsOf()).find(x=>x.name===S.star);if(st)st.legs.forEach(([n,t],i)=>a.push({id:n,via:i===0&&!S.disc?'DCT':S.star,t}))}
 a.push({id:S.to+(S.appr?S.appr.slice(3):''),via:S.appr||'',t:tripT(),k:'dest'});
 a.push({k:'end',txt:'---- END OF F-PLN -----'});
 if(S.altn){a.push({id:S.altn,t:tripT()+altnTime(),k:'altn'});a.push({k:'end',txt:'- END OF ALTN F-PLN --'})}
 return a}
PAGES.FPLN={r(){const a=legs();L(0,' FROM','w',true);R(0,(S.flt||'')+' ');
 if(!S.from){C(6,'------ NO F-PLN ------');return}
 const pred=planOK();S.scroll=Math.max(0,Math.min(S.scroll,Math.max(0,a.length-5)));put(1,'TIME  SPD/ALT',{x:9,s:true});
 a.slice(S.scroll,S.scroll+5).forEach((g,i)=>{const r=2+i*2;
  if(g.k==='disc'){C(r,'- F-PLN DISCONTINUITY -');return}if(g.k==='end'){C(r,g.txt);return}
  if(i>0&&g.via)L(r-1,' '+g.via,'w',true);
  const col=g.k==='altn'?'c':(g.k==='org'?'w':'g');L(r,g.id,col);put(r,pred?hhmm(g.t):'----',{x:9,c:col,s:true});
  R(r,g.k==='org'?'---/ '+elevOf(S.from):(g.k==='dest'||g.k==='altn'?'---/-----':' ---/FL'+String(S.fl||'---').padStart(3,'0')),col,true)});
 L(11,'DEST    TIME  DIST EFOB','w',true);const tr=trip();
 L(12,S.to+(S.appr?S.appr.slice(3):''));put(12,pred?hhmm(tripT()):'----',{x:9});put(12,String(complete()?F.dist:Math.round(gcFT())),{x:15});
 const md=minDest();if(tr!=null){const ef=(S.eng?fob():S.block)-(S.air?0:S.taxi)-tr;R(12,t1(ef),md!=null&&ef<md?'a':'w')}else R(12,'--.-')},
 l(k){const a=legs(),i=+k[1]-1;
  if(k==='L6'){if(!S.from)return say('NOT ALLOWED');S.page='ARR';S.tmp={appr:S.appr,star:S.star};return}
  const g=a[S.scroll+i];if(!g)return;
  if(S.sp==='CLR'){if(g.k==='disc'){take();S.disc=false;return}return say('NOT ALLOWED')}
  if(k[0]!=='L')return say('NOT ALLOWED');
  if(g.k==='org'){S.page='DEP';S.tmp={rwy:S.rwy,sid:S.sid};return}
  if(g.k==='dest'){S.page='ARR';S.tmp={appr:S.appr,star:S.star};return}
  say('NOT ALLOWED')},
 up(){S.scroll++},down(){S.scroll=Math.max(0,S.scroll-1)}};
const ends=ic=>APTS[ic].rw.flat();
PAGES.DEP={r(){const t=S.tmp;C(0,'DEPARTURES FROM '+S.from);
 L(1,' RWY      SID     TRANS','w',true);L(2,t.rwy||'---',t.rwy?(t.rwy===S.rwy?'g':'y'):'w');put(2,t.sid||'------',{x:8,c:t.sid?(t.sid===S.sid?'g':'y'):'w'});R(2,'------');
 if(!t.rwy){C(3,'AVAILABLE RUNWAYS','w',true);ends(S.from).slice(0,4).forEach((e,i)=>{L(4+i*2,'<'+e,'c');const il=S.from===F.from?F.depIls.find(x=>x.e===e):null;R(4+i*2,il?il.ident+il.f:'','c',true)})}
 else{C(3,'SIDS    AVAILABLE','w',true);const sd=sidsOf()[t.rwy];['NO SID',...(sd?[sd.name]:[])].forEach((s,i)=>L(4+i*2,'<'+s,'c'))}
 if(t.rwy&&(t.rwy!==S.rwy||t.sid!==S.sid)){L(12,'<ERASE','a');R(12,'INSERT*','a')}else L(12,'<RETURN')},
 l(k){const t=S.tmp,i=+k[1]-2;
  if(k==='L1'&&t.rwy){t.rwy=null;t.sid=null;return}
  if(k==='L6'){if(t.rwy&&(t.rwy!==S.rwy||t.sid!==S.sid)){S.tmp={rwy:S.rwy,sid:S.sid};return}S.page='FPLN';return}
  if(k==='R6'){if(t.rwy&&(t.rwy!==S.rwy||t.sid!==S.sid)){if(t.sid!==S.sid)S.disc=true;const rc=S.rwy&&t.rwy!==S.rwy&&(S.v1!=null||S.vr!=null||S.v2!=null);S.rwy=t.rwy;S.sid=t.sid;S.ins=true;S.page='FPLN';if(rc){S.v1=S.vr=S.v2=null;say('CHECK TAKE OFF DATA','a')}}return}
  if(k[0]!=='L'||i<0)return;
  if(!t.rwy){const e=ends(S.from)[i];if(e){t.rwy=e;t.sid=null}return}
  const sd=sidsOf()[t.rwy],list=['NO SID',...(sd?[sd.name]:[])],s=list[i];if(s)t.sid=s==='NO SID'?null:s}};
PAGES.ARR={r(){const t=S.tmp;C(0,'ARRIVAL TO '+S.to);
 L(1,' APPR     VIA','w',true);R(1,'STAR ','w',true);
 L(2,t.appr||'------',t.appr?(t.appr===S.appr?'g':'y'):'w');put(2,'------',{x:9});R(2,t.star||'------',t.star?(t.star===S.star?'g':'y'):'w');
 if(!t.appr){C(3,'APPR AVAILABLE','w',true);ends(S.to).slice(0,4).forEach((e,i)=>{L(4+i*2,'<ILS'+e,'c');const ap=S.to===F.to?F.apprs[e]:null;R(4+i*2,ap?ap.f:'','c',true)})}
 else{C(3,'STARS   AVAILABLE','w',true);const st=starsOf()[t.appr.slice(3)];['NO STAR',...(st?[st.name]:[])].forEach((s,i)=>R(4+i*2,s+'>','c'));L(4,'<APPR','c',true)}
 if(t.appr&&(t.appr!==S.appr||t.star!==S.star)){L(12,'<ERASE','a');R(12,'INSERT*','a')}else L(12,'<RETURN')},
 l(k){const t=S.tmp,i=+k[1]-2;
  if(k==='L6'){if(t.appr&&(t.appr!==S.appr||t.star!==S.star)){S.tmp={appr:S.appr,star:S.star};return}S.page='FPLN';return}
  if(k==='R6'){if(t.appr&&(t.appr!==S.appr||t.star!==S.star)){if(t.star!==S.star)S.disc=true;S.appr=t.appr;S.star=t.star;S.ins=true;S.page='FPLN'}return}
  if(i<0)return;
  if(!t.appr){if(k[0]!=='L')return;const e=ends(S.to)[i];if(e){t.appr='ILS'+e;t.star=null}return}
  if(k==='L2'){t.appr=null;t.star=null;return}
  if(k[0]==='R'){const st=starsOf()[t.appr.slice(3)],list=['NO STAR',...(st?[st.name]:[])],s=list[i];if(s)t.star=s==='NO STAR'?null:s}}};

/* ---- RAD NAV ---- */
const NAV=()=>({[F.vorDep.id]:F.vorDep.f,[F.vorArr.id]:F.vorArr.f});
function ilsAuto(){if(S.ilsMan)return null;
 if(!S.air&&S.rwy&&S.from===F.from){const d=F.depIls.find(x=>x.e===S.rwy);if(d)return{id:d.ident,f:d.f,crs:d.crs}}
 if(S.air&&S.appr&&S.to===F.to){const a=F.apprs[S.appr.slice(3)];if(a)return{id:a.ident,f:a.f,crs:a.crs}}return null}
PAGES.RAD={r(){C(0,'RADIO NAV');L(1,'VOR1/FREQ','w',true);R(1,'FREQ/VOR2','w',true);
 L(2,S.vor1?(S.vor1.id||'')+'/'+S.vor1.f.toFixed(2):'[  ]/[  .  ]','c');R(2,S.vor2?S.vor2.f.toFixed(2)+'/'+(S.vor2.id||''):'[  .  ]/[  ]','c');
 L(3,'CRS','w',true);R(3,'CRS','w',true);L(4,S.crs1!=null?String(S.crs1).padStart(3,'0'):'[ ]','c');R(4,S.crs2!=null?String(S.crs2).padStart(3,'0'):'[ ]','c');
 L(5,'ILS /FREQ','w',true);const au=ilsAuto();
 if(S.ilsMan)L(6,(S.ilsMan.id||'')+'/'+S.ilsMan.f,'c');else if(au)L(6,au.id+'/'+au.f,'c',true);else L(6,'[  ]/[    ]','c');
 L(7,'CRS','w',true);const ic=S.ilsCrs!=null?S.ilsCrs:(au?au.crs:null);L(8,ic!=null?String(ic).padStart(3,'0'):'[ ]','c',S.ilsCrs==null&&ic!=null);
 L(9,'ADF1/FREQ','w',true);R(9,'FREQ/ADF2','w',true);L(10,S.adf1?'/'+S.adf1.toFixed(1):'[  ]/[    .]','c');R(10,S.adf2?S.adf2.toFixed(1)+'/':'[    .]/[  ]','c')},
 l(k){const v=S.sp,db=NAV();
  const navIn=()=>{if(v==='CLR'){take();return 'clr'}
   if(/^[A-Z]{2,3}$/.test(v)){if(db[v]==null){say('NOT IN DATABASE');return null}take();return{id:v,f:db[v]}}
   const m=v.match(/^\/?(\d{3}\.\d{1,2})\/?$/);if(!m){say('FORMAT ERROR');return null}const f=+m[1];if(f<108||f>117.95){say('ENTRY OUT OF RANGE');return null}take();return{id:null,f}};
  const crsIn=()=>{if(v==='CLR'){take();return 'clr'}if(!/^\d{1,3}$/.test(v)){say('FORMAT ERROR');return undefined}const c=+v;if(c>360){say('ENTRY OUT OF RANGE');return undefined}take();return c};
  if(k==='L1'||k==='R1'){const r=navIn();if(r==='clr')S[k==='L1'?'vor1':'vor2']=null;else if(r)S[k==='L1'?'vor1':'vor2']=r;return}
  if(k==='L2'||k==='R2'){const c=crsIn();if(c==='clr')S[k==='L2'?'crs1':'crs2']=null;else if(c!==undefined)S[k==='L2'?'crs1':'crs2']=c;return}
  if(k==='L3'){if(v==='CLR'){take();S.ilsMan=null;S.ilsCrs=null;return}
   const all=[...F.depIls.map(x=>({id:x.ident,f:x.f,crs:x.crs})),...Object.values(F.apprs).map(x=>({id:x.ident,f:x.f,crs:x.crs}))];
   if(/^[A-Z]{2,4}$/.test(v)){const h=all.find(x=>x.id===v);if(!h)return say('NOT IN DATABASE');take();S.ilsMan={id:h.id,f:h.f};S.ilsCrs=h.crs;return}
   const m=v.match(/^\/?(1(?:0[89]|1[01])\.\d{1,2})$/);if(!m)return say('FORMAT ERROR');const f=+m[1];
   if(f<108.1||f>111.95||Math.floor(f*10)%2===0)return say('ENTRY OUT OF RANGE');take();S.ilsMan={id:'',f:f.toFixed(2)};return}
  if(k==='L4'){if(v==='CLR'){take();S.ilsCrs=null;return}const m=v.match(/^([FB])?(\d{1,3})$/);if(!m)return say('FORMAT ERROR');if(m[1]==='B')return say('NOT AVAILABLE');const c=+m[2];if(c>360)return say('ENTRY OUT OF RANGE');take();S.ilsCrs=c;return}
  if(k==='L5'||k==='R5'){if(v==='CLR'){take();S[k==='L5'?'adf1':'adf2']=null;return}if(/^[A-Z]{1,3}$/.test(v))return say('NOT IN DATABASE');
   const m=v.match(/^\/?(\d{3,4}(?:\.\d)?)\/?$/);if(!m)return say('FORMAT ERROR');const f=+m[1];if(f<190||f>1750)return say('ENTRY OUT OF RANGE');take();S[k==='L5'?'adf1':'adf2']=f;return}
  say('NOT ALLOWED')}};

/* ---- PERF ---- */
const PH=['TO','CLB','CRZ','DES','APPR'];
PAGES.PERF={r(){({TO:perfTO,CLB:()=>perfSimple('CLB'),CRZ:()=>perfSimple('CRZ'),DES:()=>perfSimple('DES'),APPR:perfAPPR})[S.phase]()},
 l(k){if(k==='R6'){const i=PH.indexOf(S.phase);if(i<PH.length-1)S.phase=PH[i+1];return}
  if(k==='L6'&&S.phase!=='TO'){S.phase=PH[PH.indexOf(S.phase)-1];return}
  if(S.phase==='TO')return toLsk(k);if(S.phase==='APPR')return apprLsk(k);say('NOT ALLOWED')}};
const fsoRows=(f,x0)=>{['F','S','O'].forEach((n,i)=>{const r=2+i*2;put(r,n+'='+(f?f[n]:'---'),{x:x0});if(f)put(r,String(f[n]),{x:x0+2,c:'g'})})};
function perfTO(){C(0,'TAKE OFF RWY '+(S.rwy||'   '));if(S.rwy)put(0,S.rwy.padEnd(3),{x:17,c:'g'});
 const f=fso(tow()),ta=S.taE?S.ta:taDef(),thr=S.thrE?S.thr:thrDef(),acc=S.thrE?S.acc:thrDef();
 L(1,' V1','w',true);put(1,'FLP RETR',{x:6,s:true});L(2,S.v1!=null?String(S.v1):'###',S.v1!=null?'c':'w');
 L(3,' VR','w',true);put(3,'SLT RETR',{x:6,s:true});L(4,S.vr!=null?String(S.vr):'###',S.vr!=null?'c':'w');
 L(5,' V2','w',true);put(5,'CLEAN',{x:8,s:true});R(5,'FLAPS/THS','w',true);L(6,S.v2!=null?String(S.v2):'###',S.v2!=null?'c':'w');fsoRows(f,7);
 R(6,(S.flaps!=null?String(S.flaps):'[ ]')+'/'+(S.ths!=null?S.ths:'[    ]'),'c');
 L(7,'TRANS ALT','w',true);R(7,'FLEX TO TEMP','w',true);L(8,String(ta),'c',!S.taE);R(8,(S.flex!=null?S.flex:'[ ]')+'°','c');
 L(9,'THR RED/ACC','w',true);R(9,'ENG OUT ACC','w',true);L(10,thr+'/'+acc,'c',!S.thrE);R(10,String(thrDef()),'c',true);
 R(11,'NEXT ','w',true);R(12,'PHASE>')}
function toLsk(k){const v=S.sp;
 const vs=key=>{if(v==='CLR'){take();S[key]=null;return}if(!/^\d{2,3}$/.test(v))return say('FORMAT ERROR');const n=+v;if(n<90||n>350)return say('ENTRY OUT OF RANGE');take();S[key]=n;
  if(S.v1!=null&&S.vr!=null&&S.v2!=null&&!(S.v1<=S.vr&&S.vr<=S.v2))say('V1/VR/V2 DISAGREE','a')};
 if(k==='L1')return vs('v1');if(k==='L2')return vs('vr');if(k==='L3')return vs('v2');
 if(k==='L4'){if(!/^\d{4,5}$/.test(v))return say('FORMAT ERROR');const t=+v;if(t<1000||t>39000)return say('ENTRY OUT OF RANGE');take();S.ta=t;S.taE=true;return}
 if(k==='L5'){const m=v.match(/^(\d{3,5})?(?:\/(\d{3,5}))?$/);if(!m||(!m[1]&&!m[2]))return say('FORMAT ERROR');take();if(!S.thrE){S.thr=thrDef();S.acc=thrDef()}if(m[1])S.thr=+m[1];if(m[2])S.acc=+m[2];S.thrE=true;return}
 if(k==='R3'){if(v==='CLR'){take();S.flaps=null;S.ths=null;return}const m=v.match(/^([123])?(?:\/((?:UP|DN)\d(?:\.\d)?))?$/);if(!m||(!m[1]&&!m[2]))return say('FORMAT ERROR');
  if(m[2]&&parseFloat(m[2].slice(2))>4)return say('ENTRY OUT OF RANGE');take();if(m[1])S.flaps=+m[1];if(m[2])S.ths=m[2].slice(0,2)+parseFloat(m[2].slice(2)).toFixed(1);return}
 if(k==='R4'){if(v==='CLR'){take();S.flex=null;return}if(!/^\+?\d{1,2}$/.test(v))return say('FORMAT ERROR');take();S.flex=+v;return}
 say('NOT ALLOWED')}
function perfSimple(n){C(0,n);L(1,' ACT MODE','w',true);L(2,'MANAGED','g');L(3,' CI','w',true);L(4,S.ci!=null?String(S.ci):'---','c');
 if(n==='CRZ'){L(5,' CRZ','w',true);L(6,S.fl!=null?'FL'+String(S.fl).padStart(3,'0'):'-----','c')}
 C(8,'(ZJEDNODUSENA STRANKA)','w',true);L(11,' PREV','w',true);L(12,'<PHASE');R(11,'NEXT ','w',true);R(12,'PHASE>')}
function perfAPPR(){C(0,'APPR');const f=fso(lw()),vl=vls(),va=vapp();
 L(1,' QNH','w',true);put(1,'FLP RETR',{x:8,s:true});R(1,'FINAL ','w',true);
 L(2,S.qnh!=null?String(S.qnh):'[    ]','c');R(2,S.appr||'-----',S.appr?'g':'w');
 L(3,' TEMP','w',true);put(3,'SLT RETR',{x:8,s:true});R(3,'BARO ','w',true);L(4,S.temp!=null?S.temp+'°':'[ ]°','c');R(4,S.baro!=null?String(S.baro):'[    ]','c');
 L(5,'MAG WIND','w',true);put(5,'CLEAN',{x:10,s:true});R(5,'RADIO ','w',true);
 L(6,S.wdir!=null?String(S.wdir).padStart(3,'0')+'°/'+String(S.wspd).padStart(3,'0'):'[ ]°/[ ]','c');R(6,S.radio!=null?String(S.radio):'[   ]','c');
 [['F',2,9],['S',4,9],['O',6,12]].forEach(([n,r,x])=>{put(r,n+'='+(f?f[n]:'---'),{x});if(f)put(r,String(f[n]),{x:x+2,c:'g'})});
 L(7,'TRANS ALT','w',true);R(7,'LDG CONF','w',true);L(8,String(F.taArr),'c',true);R(8,S.ldg==='CONF3'?'CONF3 ':'CONF3*','c',S.ldg!=='CONF3');
 L(9,' VAPP','w',true);put(9,'VLS',{x:11,s:true});L(10,va!=null?String(va):'---','c',S.vappMan==null);put(10,vl!=null?String(vl):'---',{x:11,c:vl!=null?'g':'w'});R(10,S.ldg==='FULL'?'FULL ':'FULL*','c',S.ldg!=='FULL');
 L(11,' PREV','w',true);L(12,'<PHASE');R(11,'NEXT ','w',true);R(12,'PHASE>')}
function apprLsk(k){const v=S.sp;
 if(k==='L1'){if(v==='CLR'){take();S.qnh=null;return}if(/^\d{3,4}$/.test(v)){const q=+v;if(q>=745&&q<=1100){take();S.qnh=q;return}if(q>=2200&&q<=3248){take();S.qnh=(q/100).toFixed(2);return}return say('ENTRY OUT OF RANGE')}
  if(/^\d{2}\.\d{2}$/.test(v)){take();S.qnh=v;return}return say('FORMAT ERROR')}
 if(k==='L2'){if(v==='CLR'){take();S.temp=null;return}if(!/^[+-]?\d{1,2}$/.test(v))return say('FORMAT ERROR');take();S.temp=+v;return}
 if(k==='L3'){if(v==='CLR'){take();S.wdir=S.wspd=null;return}const m=v.match(/^(\d{1,3})\/(\d{1,3})$/);if(!m)return say('FORMAT ERROR');const d=+m[1],s=+m[2];if(d>360||s>200)return say('ENTRY OUT OF RANGE');take();S.wdir=d;S.wspd=s;return}
 if(k==='L5'){if(v==='CLR'){take();S.vappMan=null;return}if(!/^\d{2,3}$/.test(v))return say('FORMAT ERROR');const n=+v;if(n<90||n>350)return say('ENTRY OUT OF RANGE');take();S.vappMan=n;return}
 if(k==='R2'){if(v==='CLR'){take();S.baro=null;return}if(!/^\d{1,5}$/.test(v))return say('FORMAT ERROR');const n=+v;if(n>9999)return say('ENTRY OUT OF RANGE');take();S.baro=n;S.radio=null;return}
 if(k==='R3'){if(v==='CLR'){take();S.radio=null;return}if(v==='NO'){take();S.radio='NO';S.baro=null;return}if(!/^\d{1,3}$/.test(v))return say('FORMAT ERROR');const n=+v;if(n>700)return say('ENTRY OUT OF RANGE');take();S.radio=n;S.baro=null;return}
 if(k==='R4'){S.ldg='CONF3';return}if(k==='R5'){S.ldg='FULL';return}say('NOT ALLOWED')}
const NAK={DIR:'DIR',PROG:'PROG',DATA:'DATA',SEC:'SEC F-PLN',ATC:'ATC COMM',APT:'AIRPORT'};
PAGES.NA={r(){C(0,(NAK[S.naKey]||'')+' NEDOSTUPNE');C(4,'ZMACKL JSI '+(NAK[S.naKey]||'?'),'a');C(6,'TATO STRANKA');C(7,'NENI V CVICNEM MCDU');C(10,'POUZIJ INIT, F-PLN,','w',true);C(11,'RAD NAV, PERF, FUEL PRED','w',true)},l(){}};
function initRequest(){if(!(S.from===F.from&&S.to===F.to))return say('NOT ALLOWED');
 Object.assign(S,{altn:F.altn,flt:F.fltNo,ci:F.ci,fl:F.fl,flTemp:F.crzTemp,rwy:F.rwyDep,sid:F.sid,appr:F.appr,star:F.star,ins:true,disc:false,
  taxi:F.taxi,taxiE:true,zfw:F.zfw,block:F.block,rsvF:F.cont,altnF:null,finF:F.fin,tw:F.wc,twE:true});say('INIT B NEEDS ZFWCG','a')}

/* ================= OVLÁDÁNÍ ================= */
function add(ch){if(S.sp==='CLR')S.sp='';if(S.sp.length<22)S.sp+=ch;draw()}
function press(key){const hadMsg=S.msg!=null;S.msg=null;
 if(key==='CLR'){if(hadMsg){}else if(S.sp==='')S.sp='CLR';else S.sp=S.sp==='CLR'?'':S.sp.slice(0,-1);return draw()}
 if(key==='SP')return add(' ');
 if(key==='+/-'){if(S.sp.endsWith('-'))S.sp=S.sp.slice(0,-1)+'+';else if(S.sp.endsWith('+'))S.sp=S.sp.slice(0,-1)+'-';else return add('-');return draw()}
 add(key)}
function lsk(k){const p=PAGES[S.page];S.msg=null;if(p&&p.l)p.l(k);draw()}
function goPage(p){S.msg=null;
 if(p==='INIT')S.page=S.page==='INITA'?(S.eng?'FUEL':'INITB'):'INITA';
 else if(p==='FPLN'){S.page='FPLN';S.scroll=0}else if(p==='RAD')S.page='RAD';else if(p==='FUEL')S.page='FUEL';
 else if(p==='PERF'){S.page='PERF';S.phase=S.air?'CLB':'TO'}else if(p==='MENU')S.page='MENU';else{if(S.page!=='NA')S.prevPage=S.page;S.page='NA';S.naKey=p}draw()}
function slew(d){const p=PAGES[S.page];S.msg=null;
 if((d==='L'||d==='R')&&p.slew)p.slew();else if(d==='U'&&p.up)p.up();else if(d==='D'&&p.down)p.down();draw()}

const lL=$('lskL'),lR=$('lskR');
for(let i=1;i<=6;i++)for(const [el,s] of [[lL,'L'],[lR,'R']]){const b=document.createElement('button');b.className='lsk';b.setAttribute('aria-label','Tlačítko '+i+s);b.onclick=()=>{flash(b);lsk(s+i)};el.appendChild(b)}
const pg=[['DIR','DIR'],['PROG','PROG'],['PERF','PERF'],['INIT','INIT'],['DATA','DATA'],['',''],['F-PLN','FPLN'],['RAD<br>NAV','RAD'],['FUEL<br>PRED','FUEL'],['SEC<br>F-PLN','SEC'],['ATC<br>COMM','ATC'],['MCDU<br>MENU','MENU'],['AIR<br>PORT','APT'],['',''],['←','sL'],['↑','sU'],['',''],['',''],['',''],['',''],['→','sR'],['↓','sD'],['',''],['','']];
$('keys').innerHTML='<div class="krow">'+pg.map(([t,p])=>p?`<button class="k pg${['DIR','PROG','DATA','SEC','ATC','APT'].includes(p)?' off':''}" data-p="${p}">${t}</button>`:'<span></span>').join('')+'</div>'+
 '<div class="pad"><div class="nums">'+['1','2','3','4','5','6','7','8','9','.','0','+/-'].map(n=>`<button class="k num" data-k="${n}">${n}</button>`).join('')+'</div>'+
 '<div class="alpha">'+'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').concat(['/','SP','OVFY','CLR']).map(a=>`<button class="k al${a.length>1?' wide':''}" data-k="${a}">${a==='OVFY'?'Δ':a}</button>`).join('')+'</div></div>';
$('keys').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;flash(b);
 if(b.dataset.p){const p=b.dataset.p;if(p[0]==='s'&&p.length===2)return slew(p[1]);return goPage(p)}const k=b.dataset.k;if(k!=='OVFY')press(k)});
function flash(b){b.classList.add('hit');setTimeout(()=>b.classList.remove('hit'),120)}
document.addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea,select'))return;if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.key;
 if(/^[a-zA-Z0-9]$/.test(k))press(k.toUpperCase());else if(k==='.'||k==='/')press(k);else if(k==='-'||k==='+')add(k);else if(k===' ')press('SP');
 else if(k==='Backspace')press('CLR');else if(k==='Delete'){S.sp='';S.msg=null;draw()}
 else if(k==='ArrowLeft')slew('L');else if(k==='ArrowRight')slew('R');else if(k==='ArrowUp')slew('U');else if(k==='ArrowDown')slew('D');else return;e.preventDefault()});

$('bEng').onclick=()=>{S.eng=!S.eng;if(!S.eng)S.air=false;if(S.page==='INITB'&&S.eng)S.page='FUEL';draw()};
$('bTo').onclick=()=>{if(!S.eng)return;S.air=!S.air;if(S.page==='PERF')S.phase=S.air?'CLB':'TO';draw()};
$('bReset').onclick=()=>{S=blank();T=blankT();draw()};
$('bNew').onclick=()=>newFlight();

/* ================= BOČNÍ PANEL ================= */
const v=(x)=>H_ON()?`<code>${x}</code>`:'<span class="note">najdi v OFP</span>';
const kt=n=>(n/1000).toFixed(1);
function help(){const p=S.page,hw=F.wc<0?'HD'+String(-F.wc).padStart(3,'0'):'TL'+String(F.wc).padStart(3,'0');
 const tbl=(h,rows)=>`<table class="stack"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
 const H={
 MENU:['MCDU MENU','<p>Po zapnutí MCDU ukáže menu systémů. Zmáčkni <b>1L</b> u <code>&lt;FMGC</code> → INIT A.</p>'],
 ROUTE:['Výběr trasy','<p>Firemní trasa není (NONE). Zmáčkni <b>6L &lt;RETURN</b>.</p>'],
 INITA:['INIT A – kdo, odkud, kam',tbl(['LSK','Pole','Napiš','Kde v OFP'],[
  ['1R','FROM/TO',v(F.from+'/'+F.to),'hlavička – ATC C/S řádek'],['2L','ALTN',v(F.altn),'řádek ALTN'],['3L','FLT NBR',v(F.fltNo),'ATC C/S'],
  ['5L','COST INDEX',v(F.ci),'CI na řádku ATC C/S'],['6L','CRZ FL/TEMP',v(String(F.fl).padStart(3,'0')+'/'+(F.crzTemp>0?'+':'')+F.crzTemp),'FL STEPS …/0'+String(F.fl).padStart(3,'0')+'/…'],['2R','INIT REQUEST','–','zkratka – na cvičení nepoužívej']])+'<p class="note">Šipky ← → přepínají INIT A / INIT B.</p>'],
 INITB:['INIT B – váha a palivo (před motory)','<div class="tip"><b>ZFW</b> = prázdné letadlo + lidé a kufry (bez paliva). Řádek <b>ESTIMATED</b>, ne MAXIMUM a ne BEW.</div>'+tbl(['LSK','Pole','Napiš','Kde v OFP'],[
  ['1R','ZFW/ZFWCG',v(kt(F.zfw)+'/CG'),'ESTIMATED ZFW · CG z tabletu'],['2R','BLOCK',v(kt(F.block)),'BLOCK FUEL'],['1L','TAXI',v(kt(F.taxi)),'TAXI'],
  ['3L','RTE RSV',v(kt(F.cont)),'CONT 15 MIN'],['4L','ALTN',v(kt(F.altF)),'ALTN '+F.altn],['5L','FINAL',v(kt(F.fin)),'FINRES'],['5R','TRIP WIND',v(hw),'AVG W/C (M = proti = HD, P = do zad = TL)']])+
  '<p class="note">Kontrola: TOW má sedět s ESTIMATED TOW, EXTRA ≈ EXTRA z OFP. TRIP se spočítá přesně až po vložení celé trasy bez diskontinuity.</p>'],
 FUEL:['FUEL PRED – kontrola paliva','<p>Před nahozením motorů je prázdná. Po nahození nahradí INIT B a bere <b>skutečné palivo z nádrží</b> – tedy to, co jsi naložil v tabletu. Když v tabletu nic nenaložíš, je v nádržích náhodné množství z minula!</p>'+tbl(['Řádek','Co','Pozor když'],[
  ['1L–1R','Cíl · čas · EFOB','EFOB je <b class="mid">oranžové</b> = pod MIN DEST FOB → nevzlétat'],['6L','MIN DEST FOB = ALTN + FINAL','–'],['4R','FOB z nádrží','nesedí s BLOCK → špatně natankováno'],['6R','EXTRA','záporné = chybí palivo']])],
 FPLN:['F-PLN – kudy','<ol><li>1L u '+(S.from||'odletu')+' → dráha a SID → <b>6R INSERT</b>.</li><li>6L u cíle → přiblížení, pak vpravo STAR → <b>6R INSERT</b>.</li><li><b>CLR</b> + boční tlačítko u <b>F-PLN DISCONTINUITY</b> → DCT.</li></ol>'+(H_ON()?`<p>Trasa: <code>${F.route}</code></p>`:'<p class="note">Dráhu, SID a STAR najdeš v OFP v sekci ROUTE.</p>')],
 DEP:['Odlety',`<p>Vyber dráhu podle OFP (ROUTE / TAKEOFF DATA), pak SID. Žlutě = dočasné, potvrď <b>6R INSERT</b>.</p>`],
 ARR:['Přílety','<p>Vlevo přiblížení (ILS + dráha z ROUTE), pak <b>vpravo</b> STAR, nakonec <b>6R INSERT</b>.</p>'],
 RAD:['RAD NAV – majáky',tbl(['LSK','Pole','Napiš','Pozn.'],[['1L/1R','VOR',v(F.vorDep.id),'CHART INFO v OFP'],['3L','ILS','nic','po výběru dráhy se naladí samo'],['5L/5R','ADF','<code>/350</code>','kHz 190–1750']])],
 PERF:['PERF – vzlet a přiblížení','<div class="tip">V OFP ber <b>řádek TAKEOFF DATA</b> pro tvou dráhu. Tabulky DRY/WET pod ním jsou i pro opačný směr dráhy – past!</div>'+tbl(['LSK','Pole','Napiš','Kde v OFP'],[
  ['1L 2L 3L','V1 VR V2',v(F.v1+' '+F.vr+' '+F.v2),'TAKEOFF DATA'],['3R','FLAPS/THS',v(F.flaps+'/UP0.5'),'FLP · trim podle CG'],['4R','FLEX',v(F.flex),'MT / RMKS FLEX'],
  ['APPR 1L','QNH',v(F.wa.qnh),'LANDING DATA PQNH'],['APPR 2L','TEMP',v(F.wa.oat),'POAT'],['APPR 3L','MAG WIND',v(String(F.wa.wdir).padStart(3,'0')+'/'+String(F.wa.wspd).padStart(2,'0')),'PWIND (M = magneticky)'],
  ['APPR 2R','BARO',v(F.apprs[F.rwyArr].da),'CHART INFO – DA'],['APPR 5R','LDG CONF','FULL','vybrané = bez hvězdičky']])+'<p class="note">APPR = 6R NEXT PHASE 4×. F/S/O a VLS jsou orientační výpočet z hmotnosti.</p>'],
 NA:['Nedostupná stránka','<p>V cvičném MCDU jsou INIT, F-PLN, RAD NAV, PERF a FUEL PRED.</p>']};
 const h=H[p]||H.NA;return `<h2>${h[0]}</h2>${h[1]}${lvl==='exp'?'<p class="note">Úroveň Expert: nápověda bez hodnot, INIT REQUEST zakázán, kontrola až po vyhodnocení.</p>':`<label class="chk"><input type="checkbox" id="hintT" ${hints?'checked':''}> Ukazovat hodnoty z OFP v nápovědě</label>`}<h3>Ovládání</h3><p class="note">CLR maže znak; při prázdném scratchpadu napíše „CLR“ a boční tlačítko pak pole vymaže. Na PC piš z klávesnice (Backspace = CLR, šipky = ← → ↑ ↓).</p>`}
function tabletPane(){const l=T.loaded,pay=T.pax*TAB_PAX_LBS+T.cargo,zf=Math.round(BEW*LBS)+pay,cg=tabCG();
 return `<h2>Tablet – Payload & Fuel</h2><p class="note">Zjednodušený tablet podle výchozího A320neo v MSFS 2024: počítá v <b>librách</b> a <b>150 lbs na cestujícího</b> (včetně zavazadel). Chybějící náklad dorovnej v Cargo.</p>
 <div class="tab-form"><label>Passengers (max 180)<input id="tPax" type="number" inputmode="numeric" min="0" max="180" value="${T.pax}"></label>
 <label>Cargo (lbs)<input id="tCargo" type="number" inputmode="numeric" min="0" max="20000" value="${T.cargo}"></label>
 <label>Block fuel (lbs)<input id="tFuel" type="number" inputmode="numeric" min="0" max="41000" value="${T.fuel}"></label></div>
 <table><tbody><tr><td>Empty weight</td><td class="n">${Math.round(BEW*LBS).toLocaleString('cs')} lbs</td></tr><tr><td>Total payload</td><td class="n">${pay.toLocaleString('cs')} lbs</td></tr><tr><td><b>Zero fuel weight</b></td><td class="n"><b>${zf.toLocaleString('cs')} lbs</b> = ${(zf/LBS/1000).toFixed(2)} t</td></tr><tr><td>Est. takeoff weight</td><td class="n">${(zf+T.fuel).toLocaleString('cs')} lbs</td></tr></tbody></table>
 <button class="btn pri" id="tLoad">LOAD AIRCRAFT</button>
 <p>${l?`<span class="ok">Naloženo:</span> ${l.pax} pax · cargo ${l.cargo} lbs · palivo ${l.fuel} lbs (${(l.fuel/LBS).toFixed(0)} kg)<br>Mass and balance → <b>Center of gravity ${cg.toFixed(1)} % MAC</b>`:'<span class="bad">Zatím nic nenaloženo</span> – v nádržích je zbytek paliva z minula.'}</p>
 <p class="note">Převod: kg × 2,2046 = lbs. Kolik lbs potřebuješ? Payload z OFP ${H_ON()?`(${(F.payload).toLocaleString('cs')} kg = ${Math.round(F.payload*LBS).toLocaleString('cs')} lbs)`:''} · palivo BLOCK FUEL ${H_ON()?`(${F.block} kg = ${Math.round(F.block*LBS).toLocaleString('cs')} lbs)`:''}</p>`}
const near=(a,b,t)=>a!=null&&b!=null&&Math.abs(a-b)<=t;
function checks(){const t=tlbsKg(),cg=tabCG(),efob=(()=>{const tr=trip(),fo=S.eng?fob():S.block;return tr==null||fo==null?null:fo-(S.air?0:S.taxi)-tr})();
 return[
 ['INIT A','FROM/TO',F.from+'/'+F.to,S.from===F.from&&S.to===F.to],['INIT A','ALTN',F.altn,S.altn===F.altn],['INIT A','FLT NBR',F.fltNo,S.flt===F.fltNo],
 ['INIT A','COST INDEX',F.ci,S.ci===F.ci],['INIT A','CRZ FL','FL'+String(F.fl).padStart(3,'0'),S.fl===F.fl],
 ['F-PLN','Dráha + SID',TD().rwyDep+' / '+TD().sid,S.rwy===TD().rwyDep&&S.sid===TD().sid],['F-PLN','APPR + STAR',F.appr+' / '+F.star,S.appr===F.appr&&S.star===F.star],['F-PLN','Diskontinuita','smazaná',S.ins&&!S.disc],
 ['Tablet','Náklad (payload)',Math.round(F.payload*LBS).toLocaleString('cs')+' lbs',t&&near(t.pay,F.payload,150),t&&t.pay<F.payload-150?`Chybí ${Math.round(F.payload-t.pay)} kg nákladu – dorovnej v Cargo.`:''],
 ['Tablet','Palivo',Math.round(F.block*LBS).toLocaleString('cs')+' lbs',t&&near(t.fuel,F.block,100),t&&t.fuel<F.block-100?`Chybí ${Math.round(F.block-t.fuel)} kg paliva!`:''],
 ['INIT B','ZFW',kt(F.zfw),near(S.zfw,F.zfw,150),S.zfw!=null&&near(S.zfw,BEW,300)?'Zadal jsi prázdné letadlo (BEW 42 500)!':S.zfw!=null&&near(S.zfw,62800,100)?'Zadal jsi MAXIMUM ZFW!':''],
 ['INIT B','ZFWCG',cg!=null?cg.toFixed(1)+' (tablet)':'z tabletu',S.zfwcg!=null&&(cg==null||near(S.zfwcg,cg,0.3))],
 ['INIT B','BLOCK',kt(F.block),near(S.block,F.block,60)],['INIT B','TAXI',kt(F.taxi),S.taxiE&&near(S.taxi,F.taxi,60)],['INIT B','RTE RSV',kt(F.cont),near(rsv(),F.cont,70)],
 ['INIT B','ALTN fuel',kt(F.altF),near(altnFuel(),F.altF,70)],['INIT B','FINAL',kt(F.fin)+' / 0030',near(finFuel(),F.fin,70)],
 ['INIT B','TRIP WIND',(F.wc<0?'HD':'TL')+String(Math.abs(F.wc)).padStart(3,'0'),S.tw===F.wc],['INIT B','TOW (kontrola)','≈ '+kt(F.tow),near(tow(),F.tow,300)],
 ['PERF TO','V1 / VR / V2',TD().v1+' / '+TD().vr+' / '+TD().v2,S.v1===TD().v1&&S.vr===TD().vr&&S.v2===TD().v2],['PERF TO','FLAPS/THS',F.flaps+'/UP… nebo DN…',S.flaps===F.flaps&&S.ths!=null],['PERF TO','FLEX',TD().flex,S.flex===TD().flex],
 ['PERF APPR','QNH',F.wa.qnh,String(S.qnh)===String(F.wa.qnh)],['PERF APPR','TEMP',F.wa.oat,S.temp===F.wa.oat],['PERF APPR','MAG WIND',String(F.wa.wdir).padStart(3,'0')+'/'+String(F.wa.wspd).padStart(2,'0'),S.wdir===F.wa.wdir&&S.wspd===F.wa.wspd],
 ['PERF APPR','BARO (DA)',F.apprs[F.rwyArr].da,near(S.baro,F.apprs[F.rwyArr].da,10)],['PERF APPR','LDG CONF','FULL',S.ldg==='FULL'],
 ['Bezpečnost','EFOB ≥ MIN DEST FOB','po nahození motorů',S.eng&&efob!=null&&minDest()!=null&&efob>=minDest()-50,S.eng&&efob!=null&&minDest()!=null&&efob<minDest()-50?'EFOB je oranžové – s tímhle palivem nevzlétej!':'']]}
function chkPane(){const c=checks(),ok=c.filter(x=>x[3]).length,hist=load('mcdu-hist',[]);
 const histT=hist.length?`<h3>Historie</h3><table class="stack"><thead><tr><th>Datum</th><th>Let</th><th>Úroveň</th><th>Body</th><th>Čas</th></tr></thead><tbody>${hist.map(h=>`<tr><td>${h.d}</td><td>${h.r}</td><td>${LVN[h.l]}</td><td class="n">${h.s}/${h.n}</td><td class="n">${h.t}</td></tr>`).join('')}</tbody></table>`:'';
 if(EXAM)return `<h2>Kontrola</h2><p>Probíhá <b>přezkoušení</b> – výsledek uvidíš až po vyhodnocení v liště přezkoušení nahoře.</p>`;
 const evb=`<button class="btn pri" id="bEval">${S.evald?'Vyhodnoceno ✓ (uložit znovu)':'Vyhodnotit let'}</button>`;
 if(lvl==='exp'&&!S.evald)return `<h2>Kontrola</h2><p>Na úrovni <b>Expert</b> uvidíš výsledek až po dokončení přípravy. Až budeš mít hotovo (ideálně i po nahození motorů), zmáčkni:</p>${evb}${histT}`;
 return `<h2>Kontrola podle OFP</h2>${evb}<div class="score ${ok===c.length?'ok':ok>c.length*0.6?'mid':'bad'}">${ok} / ${c.length}</div><p class="note">Obnovuje se průběžně.</p>
 <table class="stack"><thead><tr><th>Kde</th><th>Pole</th><th>Má být</th><th>Stav</th></tr></thead><tbody>${c.map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td><code>${x[2]}</code></td><td class="${x[3]?'ok':'bad'}">${x[3]?'✓ správně':'✗ chybí / špatně'}${x[4]?`<br><span class="bad" style="font-weight:400">${x[4]}</span>`:''}</td></tr>`).join('')}</tbody></table>${histT}`}
function ofpPane(){return `<h2>OFP – ${F.fltNo} ${F.from} → ${F.to}</h2><p class="note">Letiště a dráhy jsou skutečné, procedury, frekvence a počasí jsou vymyšlené pro trénink. Not for real world navigation.</p><button class="btn" id="cpy">Kopírovat OFP</button><pre class="ofp">${ofpText(F).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</pre>`}
function renderSide(){
 $('bEng').textContent=S.eng?'Vypnout motory':'Nahodit motory';$('bTo').disabled=!S.eng;$('bTo').textContent=S.air?'Zpět na zem':'Vzlet';
 $('status').innerHTML=`${LVN[lvl]} · čas <span id="timer">${elapsed()}</span> · `+(S.air?'Ve vzduchu – RTE RSV se přesunula do EXTRA':S.eng?'Motory běží – INIT B je teď FUEL PRED (palivo z nádrží)':'Motory vypnuté – letadlo na stojánce');
 $('fltTitle').textContent=`${F.fltNo} · ${F.A.n} (${F.from}) → ${F.B.n} (${F.to})`;
 $('fltSub').textContent=`${F.dist} NM · FL${String(F.fl).padStart(3,'0')} · ${F.pax} pax · odlet dráha ${F.rwyDep}${F.wd.wet?' (mokrá)':''} · let č. ${F.seed}`;
 const p=$('pane');const ae=document.activeElement,aid=ae&&ae.id;
 if(tab==='help')p.innerHTML=help();else if(tab==='ofp')p.innerHTML=ofpPane();else if(tab==='tab')p.innerHTML=tabletPane();else p.innerHTML=chkPane();
 const h=$('hintT');if(h)h.onchange=()=>{hints=h.checked;draw()};
 const c=$('cpy');if(c)c.onclick=()=>{try{navigator.clipboard.writeText(ofpText(F)).then(()=>{c.textContent='Zkopírováno ✓'},()=>{c.textContent='Kopírování nejde'})}catch(e){c.textContent='Kopírování nejde'}};
 for(const [id,key] of [['tPax','pax'],['tCargo','cargo'],['tFuel','fuel']]){const el=$(id);if(el){el.onchange=()=>{draw()};el.oninput=()=>{let n=Math.max(0,Math.round(+el.value||0));if(key==='pax')n=Math.min(180,n);T[key]=n;renderSide();const e2=$(id);if(e2){e2.focus();const L=e2.value.length;try{e2.setSelectionRange(L,L)}catch(_){}}save()}}}
 const tl=$('tLoad');if(tl)tl.onclick=()=>{T.loaded={pax:T.pax,cargo:T.cargo,fuel:T.fuel};draw()};
 const be=$('bEval');if(be)be.onclick=evaluate;
 if(aid&&$(aid)&&aid[0]==='t'&&aid!=='tLoad'){}}
/* ================= ÚROVNĚ, VÝUKA, VYHODNOCENÍ ================= */
const LVN={beg:'Začátečník',mid:'Pokročilý',exp:'Expert'};
const lbs=kg=>Math.round(kg*LBS);
const pad3=n=>String(n).padStart(3,'0');
function lessonSteps(){
 const hw=(F.wc<0?'HD':'TL')+pad3(Math.abs(F.wc)),dep=ends(F.from).indexOf(F.rwyDep),arr=ends(F.to).indexOf(F.rwyArr),cg=tabCG(),cgS=cg!=null?cg.toFixed(1):'CG';
 const tp=F.pax*TAB_PAX_LBS,cargoNeed=Math.max(0,lbs(F.payload)-tp);
 return[
 {t:'Zapni letový počítač',d:'MCDU po zapnutí ukáže menu systémů. Ty budeš programovat FMGC – letový počítač, který řídí navigaci a výkony.',a:'Zmáčkni boční tlačítko <b>1L</b> u <code>&lt;FMGC</code>.',h:['L1'],c:()=>S.page!=='MENU'},
 {t:'Odkud a kam',d:'Letiště se zadávají 4písmennými kódy ICAO, odlet a cíl odděluje lomítko.',o:'hlavička OFP – řádek ATC C/S',a:`Napiš <code>${F.from}/${F.to}</code> a zmáčkni <b>1R</b>.`,h:['R1'],c:()=>S.from===F.from&&S.to===F.to},
 {t:'Firemní trasa',d:'MCDU nabídne uložené firemní trasy. Žádnou nemáme, trasu poskládáme ručně.',a:'Zmáčkni <b>6L &lt;RETURN</b>.',h:['L6'],c:()=>S.from&&S.page!=='ROUTE'},
 {t:'Náhradní letiště',d:'Kam poletíš, když v cíli nepůjde přistát (počasí, zavřená dráha). Počítač podle něj spočítá palivo na odlet.',o:'řádek ALTN',a:`Napiš <code>${F.altn}</code> → <b>2L</b>.`,h:['L2'],c:()=>S.altn===F.altn},
 {t:'Číslo letu',d:'Jen identifikace letu – na výpočty nemá vliv.',o:'ATC C/S',a:`Napiš <code>${F.fltNo}</code> → <b>3L</b>.`,h:['L3'],c:()=>S.flt===F.fltNo},
 {t:'Cost Index',d:'Kompromis mezi rychlostí a spotřebou: 0 = nejúspornější, vyšší číslo = rychlejší let a vyšší spotřeba.',o:'CI na řádku ATC C/S',a:`Napiš <code>${F.ci}</code> → <b>5L</b>.`,h:['L5'],c:()=>S.ci===F.ci},
 {t:'Letová hladina',d:`Cestovní výška ve stovkách stop: FL${pad3(F.fl)} = ${F.fl*100} ft. Teplotu v hladině počítač odhadne sám, nebo ji zadáš za lomítko.`,o:`FL STEPS …/0${pad3(F.fl)}/…`,a:`Napiš <code>${pad3(F.fl)}</code> → <b>6L</b>.`,h:['L6'],c:()=>S.fl===F.fl},
 {t:'Letový plán',d:'Teď počítači řekneš, KUDY poletíš.',a:'Zmáčkni klávesu <b>F-PLN</b>.',h:['k:FPLN'],c:()=>['FPLN','DEP','ARR'].includes(S.page)||S.sid},
 {t:'Odlety',d:'Boční tlačítko u letiště odletu otevře seznam drah a odletových tratí.',a:`Zmáčkni <b>1L</b> u <code>${F.from}</code>.`,h:['L1'],c:()=>S.page==='DEP'||S.sid},
 {t:'Dráha odletu',d:'Startuje se proti větru, proto dráhu určuje vítr. V reálu ji přidělí ATC.',o:`ROUTE: ${F.from}/${F.rwyDep}`,a:`Vyber dráhu <code>${F.rwyDep}</code> – tlačítko <b>${dep+2}L</b>.`,h:['L'+(dep+2)],c:()=>(S.page==='DEP'&&S.tmp&&S.tmp.rwy===F.rwyDep)||S.rwy===F.rwyDep},
 {t:'Odletová trať (SID)',d:'SID je předepsaná cesta z dráhy na první bod trati. Žlutá barva = zatím jen dočasný výběr.',o:`ROUTE: ${F.sid}`,a:`Zmáčkni <b>3L</b> u <code>${F.sid}</code>.`,h:['L3'],c:()=>(S.page==='DEP'&&S.tmp&&S.tmp.sid===F.sid)||S.sid===F.sid},
 {t:'Vlož odlet',d:'Dokud nezmáčkneš INSERT, nic se neuloží.',a:'Zmáčkni <b>6R INSERT*</b>.',h:['R6'],c:()=>S.sid===F.sid&&S.rwy===F.rwyDep},
 {t:'Přílety',d:'Teď cíl: přiblížení na dráhu a příletová trať (STAR).',a:`Zmáčkni <b>6L</b> u cíle <code>${F.to}</code> (dole).`,h:['L6'],c:()=>S.page==='ARR'||S.star},
 {t:'Přiblížení',d:'ILS je přesné přístrojové přiblížení – vede letadlo po kurzu i po sestupové rovině až k dráze.',o:`ROUTE: …${F.to}/${F.rwyArr}`,a:`Vyber <code>${F.appr}</code> – tlačítko <b>${arr+2}L</b>.`,h:['L'+(arr+2)],c:()=>(S.page==='ARR'&&S.tmp&&S.tmp.appr===F.appr)||S.appr===F.appr},
 {t:'Příletová trať (STAR)',d:'STAR vede z trati k přiblížení. Seznam STAR je na pravé straně.',o:`ROUTE: ${F.star}`,a:`Zmáčkni <b>3R</b> u <code>${F.star}</code>.`,h:['R3'],c:()=>(S.page==='ARR'&&S.tmp&&S.tmp.star===F.star)||S.star===F.star},
 {t:'Vlož přílet',d:'',a:'Zmáčkni <b>6R INSERT*</b>.',h:['R6'],c:()=>S.star===F.star&&S.appr===F.appr},
 {t:'Diskontinuita',d:`Mezi koncem SID (${F.exitFix}) a začátkem STAR (${F.entryFix}) počítač neví, jak letět. V OFP je mezi nimi DCT = přímo. Smazáním diskontinuity vznikne přímý let.`,o:`ROUTE: ${F.exitFix} DCT ${F.entryFix}`,a:'Zmáčkni <b>CLR</b> (ve scratchpadu se objeví CLR), pak boční tlačítko u <b>F-PLN DISCONTINUITY</b>.',h:['k:CLR','disc'],c:()=>S.ins&&!S.disc&&S.sid===F.sid&&S.star===F.star},
 {t:'Tablet – lidé a náklad',d:`Než začneš počítat hmotnosti, musíš letadlo naložit. Tablet počítá v librách a 150 lbs na cestujícího. OFP chce payload ${F.payload.toLocaleString('cs')} kg × 2,2046 = <b>${lbs(F.payload).toLocaleString('cs')} lbs</b>. ${F.pax} pax × 150 = ${tp.toLocaleString('cs')} lbs → zbytek <b>${cargoNeed.toLocaleString('cs')} lbs</b> dej do Cargo.`,o:'WEIGHTS: PAX a PAYLOAD',a:`Otevři záložku <b>Tablet</b>: Passengers <code>${F.pax}</code>, Cargo <code>${cargoNeed}</code>.`,h:['tab:tab'],c:()=>T.pax===F.pax&&Math.abs(tp+T.cargo-lbs(F.payload))<330},
 {t:'Tablet – palivo',d:`BLOCK FUEL ${F.block.toLocaleString('cs')} kg × 2,2046 = <b>${lbs(F.block).toLocaleString('cs')} lbs</b>.`,o:'PLANNED FUEL → BLOCK FUEL',a:`Block fuel <code>${lbs(F.block)}</code>, pak <b>LOAD AIRCRAFT</b>.`,h:['tab:tab','#tLoad'],c:()=>{const t=tlbsKg();return t&&Math.abs(t.fuel-F.block)<=100&&Math.abs(t.pay-F.payload)<=150}},
 {t:'Stránka INIT B',d:'Na INIT B počítači řekneš hmotnost a palivo. Z nich spočítá spotřebu, rezervy a rychlosti.',a:'Zmáčkni <b>INIT</b> a pak šipku <b>→</b>.',h:['k:INIT','k:sR'],c:()=>S.page==='INITB'||S.page==='FUEL'},
 {t:'ZFW a těžiště',d:'ZFW = prázdné letadlo + lidé + kufry, BEZ paliva. Pozor na pasti: BEW 42 500 je prázdné letadlo a MAXIMUM je limit. Těžiště (CG) v OFP není, je v tabletu.',o:`ESTIMATED ZFW ${F.zfw} · CG z tabletu`,a:`Napiš <code>${kt(F.zfw)}/${cgS}</code> → <b>1R</b>.`,h:['R1'],c:()=>near(S.zfw,F.zfw,150)&&S.zfwcg!=null},
 {t:'Palivo celkem (BLOCK)',d:'Všechno palivo v nádržích při odjezdu od stojánky.',o:'BLOCK FUEL',a:`Napiš <code>${kt(F.block)}</code> → <b>2R</b>.`,h:['R2'],c:()=>near(S.block,F.block,60)},
 {t:'Pojíždění (TAXI)',d:'Palivo spotřebované při pojíždění na dráhu.',o:'TAXI',a:`Napiš <code>${kt(F.taxi)}</code> → <b>1L</b>.`,h:['L1'],c:()=>S.taxiE&&near(S.taxi,F.taxi,60)},
 {t:'Traťová rezerva',d:'Rezerva na nečekané věci (objížďky, vítr). V OFP jako CONT 15 MIN. Bez ní počítač dosadí jen 5 % tripu.',o:'CONT 15 MIN',a:`Napiš <code>${kt(F.cont)}</code> → <b>3L</b>.`,h:['L3'],c:()=>near(rsv(),F.cont,70)},
 {t:'Palivo na náhradní letiště',d:'Kolik paliva potřebuješ na přelet z cíle na náhradní letiště.',o:`ALTN ${F.altn}`,a:`Napiš <code>${kt(F.altF)}</code> → <b>4L</b>.`,h:['L4'],c:()=>near(altnFuel(),F.altF,70)&&S.altnF!=null},
 {t:'Finální rezerva',d:'30 minut kroužení. Na tu se nesahá, s ní musíš vždy přistát.',o:'FINRES',a:`Napiš <code>${kt(F.fin)}</code> → <b>5L</b>.`,h:['L5'],c:()=>near(finFuel(),F.fin,70)&&S.finF!=null},
 {t:'Vítr na trati',d:'Průměrná složka větru na trati. V OFP: M = proti (headwind → HD), P = do zad (tailwind → TL).',o:`AVG W/C ${(F.wc>=0?'P':'M')+pad3(Math.abs(F.wc))}`,a:`Napiš <code>${hw}</code> → <b>5R</b>.`,h:['R5'],c:()=>S.tw===F.wc},
 {t:'Kontrola hmotností',m:1,d:'TOW (vzletová hmotnost) vpravo na 4R musí sedět s OFP. Když nesedí, máš chybu v ZFW nebo v BLOCK. EXTRA vpravo dole má být zhruba jako EXTRA v OFP.',o:`ESTIMATED TOW ${F.tow}`,a:'Porovnej TOW s OFP a zmáčkni <b>Dál</b>.',h:[]},
 {t:'Rádia',m:1,d:'Na RAD NAV se po výběru dráhy ILS naladí sám (malé písmo = automaticky). VOR můžeš zadat pro kontrolu.',a:'Zmáčkni <b>RAD NAV</b>, prohlédni si ji a zmáčkni <b>Dál</b>.',h:['k:RAD']},
 {t:'PERF – vzlet',d:'Stránka TAKE OFF: vzletové rychlosti, klapky, trim a snížený tah (FLEX).',a:'Zmáčkni <b>PERF</b>.',h:['k:PERF'],c:()=>S.page==='PERF'&&S.phase==='TO'},
 {t:'V1',d:'Rychlost rozhodnutí. Do V1 můžeš vzlet přerušit, po ní už letíš vždy. Ber řádek TAKEOFF DATA pro TVOU dráhu, ne tabulky pod ním!',o:'TAKEOFF DATA → V1',a:`Napiš <code>${F.v1}</code> → <b>1L</b>.`,h:['L1'],c:()=>S.v1===F.v1},
 {t:'VR',d:'Rotace – při ní zvedáš příď.',o:'TAKEOFF DATA → VR',a:`Napiš <code>${F.vr}</code> → <b>2L</b>.`,h:['L2'],c:()=>S.vr===F.vr},
 {t:'V2',d:'Bezpečná rychlost stoupání, i kdyby vysadil motor.',o:'TAKEOFF DATA → V2',a:`Napiš <code>${F.v2}</code> → <b>3L</b>.`,h:['L3'],c:()=>S.v2===F.v2},
 {t:'Klapky a trim',d:`Klapky z OFP (FLP ${F.flaps}). Za lomítkem je trim výškovky (THS) podle těžiště: UP = nos nahoru, DN = dolů. Na cvičení stačí třeba UP0.5.`,o:'TAKEOFF DATA → FLP',a:`Napiš <code>${F.flaps}/UP0.5</code> → <b>3R</b>.`,h:['R3'],c:()=>S.flaps===F.flaps&&S.ths!=null},
 {t:'FLEX',d:'„Předstíraná“ teplota – motory dají jen tolik tahu, kolik je potřeba. Šetří motory.',o:'TAKEOFF DATA → MT / RMKS FLEX',a:`Napiš <code>${F.flex}</code> → <b>4R</b>.`,h:['R4'],c:()=>S.flex===F.flex},
 {t:'Nahoď motory',d:'Po spuštění motorů se INIT B změní na FUEL PRED. Ta už bere skutečné palivo z nádrží – tedy to, co jsi naložil v tabletu.',a:'Zmáčkni <b>Nahodit motory</b> pod MCDU.',h:['#bEng'],c:()=>S.eng},
 {t:'FUEL PRED',d:'Teď zkontroluješ, jestli palivo stačí.',a:'Zmáčkni <b>FUEL PRED</b>.',h:['k:FUEL'],c:()=>S.page==='FUEL'},
 {t:'Stačí palivo?',m:1,d:'EFOB (palivo v cíli) na 1R musí být zelené, tedy aspoň MIN DEST FOB (6L). Oranžové EFOB nebo záporné EXTRA = nevzlétat!',a:'Zkontroluj EFOB a EXTRA a zmáčkni <b>Dál</b>.',h:[]},
 {t:'Vzlet',d:'Po vzletu se rezerva RTE RSV přesune do EXTRA – na FUEL PRED to uvidíš.',a:'Zmáčkni <b>Vzlet</b>.',h:['#bTo'],c:()=>S.air},
 {t:'Příprava přiblížení',d:'Přistání se připravuje v klesání podle aktuálního počasí v cíli (ATIS). My použijeme LANDING DATA z OFP.',a:'Zmáčkni <b>PERF</b> a pak <b>6R NEXT PHASE</b>, dokud neuvidíš APPR.',h:['k:PERF','R6'],c:()=>S.page==='PERF'&&S.phase==='APPR'},
 {t:'QNH',d:'Tlak vzduchu v cíli – podle něj ukazuje výškoměr správnou výšku nad mořem.',o:'LANDING DATA → PQNH',a:`Napiš <code>${F.wa.qnh}</code> → <b>1L</b>.`,h:['L1'],c:()=>String(S.qnh)===String(F.wa.qnh)},
 {t:'Teplota',d:'Teplota v cíli (záporná se píše s mínusem, klávesa +/-).',o:'LANDING DATA → POAT',a:`Napiš <code>${F.wa.oat}</code> → <b>2L</b>.`,h:['L2'],c:()=>S.temp===F.wa.oat},
 {t:'Vítr',d:'Magnetický směr a síla větru. Počítač z něj spočítá přirážku k rychlosti přiblížení.',o:'LANDING DATA → PWIND (M = magneticky)',a:`Napiš <code>${pad3(F.wa.wdir)}/${String(F.wa.wspd).padStart(2,'0')}</code> → <b>3L</b>.`,h:['L3'],c:()=>S.wdir===F.wa.wdir&&S.wspd===F.wa.wspd},
 {t:'Minima (BARO)',d:'Výška, ve které musíš vidět dráhu – jinak nepřistáváš a jdeš na okruh. Je na mapě přiblížení.',o:'CHART INFO → DA',a:`Napiš <code>${F.apprs[F.rwyArr].da}</code> → <b>2R</b>.`,h:['R2'],c:()=>near(S.baro,F.apprs[F.rwyArr].da,10)},
 {t:'Konfigurace přistání',d:'FULL = plné klapky. Vybraná volba je bez hvězdičky, ta s hvězdičkou se dá vybrat.',o:'LANDING DATA → FLP FULL',a:'Ujisti se, že FULL je bez hvězdičky (jinak zmáčkni <b>5R</b>).',h:['R5'],c:()=>S.ldg==='FULL'&&S.baro!=null},
 {t:'Hotovo! 🎉',m:1,end:1,d:'MCDU je kompletně připravené. V záložce Kontrola uvidíš výsledek. Pak zkus stejný postup bez výuky, nebo vyšší úroveň.',a:'Zmáčkni <b>Dokončit</b>.',h:[]}]}
function lessonTick(){if(!LS.on)return;const st=lessonSteps();let g=0;while(LS.i<st.length&&!st[LS.i].m&&st[LS.i].c&&st[LS.i].c()&&g++<60)LS.i++;if(LS.i>=st.length)LS.i=st.length-1}
function hlTargets(){document.querySelectorAll('.hl').forEach(e=>e.classList.remove('hl'));const bar=$('lessonBar');
 if(!LS.on){bar.hidden=true;return}const st=lessonSteps(),s=st[LS.i];bar.hidden=false;
 bar.innerHTML=`<div class="lb-top"><span class="lb-n">Výuka · krok ${LS.i+1}/${st.length}</span><div class="lb-prog"><i style="width:${Math.round(LS.i/(st.length-1)*100)}%"></i></div></div>
 ${S.page==='NA'?`<p class="lb-w">⚠️ Zmáčkl jsi klávesu <b>${NAK[S.naKey]||''}</b> – ta v cvičném MCDU není. <button class="btn" id="lBack">↩ Vrátit se</button></p>`:''}<b class="lb-t">${s.t}</b><p class="lb-a">${s.a}</p>${s.d?`<p class="lb-d">${s.d}</p>`:''}${s.o?`<p class="lb-o">📄 V OFP: ${s.o}</p>`:''}
 <div class="lb-btn"><button class="btn" id="lPrev" ${LS.i?'':'disabled'}>◀ Zpět</button><button class="btn ${s.m?'pri':''}" id="lNext">${s.end?'Dokončit':s.m?'Dál ▶':'Přeskočit'}</button><button class="btn" id="lStop">Ukončit výuku</button></div>`;
 $('lPrev').onclick=()=>{LS.i=Math.max(0,LS.i-1);draw()};
 $('lNext').onclick=()=>{if(s.end){LS.on=false;tab='chk';selTab();typeof BADGE!=='undefined'&&BADGE.award('mcdu')}else LS.i++;draw()};
 $('lStop').onclick=()=>{LS.on=false;draw()};
 const lb=$('lBack');if(lb)lb.onclick=()=>{S.page=S.prevPage||'MENU';draw()};
 for(const h of s.h||[]){let el=null;
  if(/^[LR][1-6]$/.test(h))el=document.querySelector(`#lsk${h[0]} .lsk:nth-child(${h[1]})`);
  else if(h.startsWith('k:'))el=document.querySelector(`button[data-p="${h.slice(2)}"],button[data-k="${h.slice(2)}"]`);
  else if(h.startsWith('tab:'))el=$('t-'+h.slice(4));
  else if(h==='disc'){const a=legs(),di=a.findIndex(x=>x.k==='disc')-S.scroll;if(S.page==='FPLN'&&di>=0&&di<5)el=document.querySelector(`#lskL .lsk:nth-child(${di+1})`)}
  else el=document.querySelector(h);
  if(el)el.classList.add('hl')}}
function selTab(){document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',b.id==='t-'+tab))}
function elapsed(){const s=Math.floor((Date.now()-S.t0)/1000);return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function evaluate(){const c=checks(),ok=c.filter(x=>x[3]).length,h=load('mcdu-hist',[]),d=new Date();
 h.unshift({d:d.getDate()+'. '+(d.getMonth()+1)+'. '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'),r:F.from+'→'+F.to+(S.lesson?' 🎓':''),l:lvl,s:ok,n:c.length,t:elapsed()});store('mcdu-hist',h.slice(0,20));S.evald=true;draw()}
function lvlUI(){document.querySelectorAll('.lvl button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lvl))}
document.querySelectorAll('.lvl button').forEach(b=>b.onclick=()=>{if(b.dataset.l===lvl)return;lvl=b.dataset.l;LS.on=false;newFlight()});
$('bLearn').onclick=()=>{lvl=lvl==='exp'?'beg':lvl;LS={on:true,i:0};newFlight();S.lesson=true;save();window.scrollTo({top:0,behavior:'smooth'})};
setInterval(()=>{const t=$('timer');if(t)t.textContent=elapsed()},1000);
for(const [id,t] of [['t-help','help'],['t-ofp','ofp'],['t-tab','tab'],['t-chk','chk']])$(id).onclick=()=>{tab=t;selTab();renderSide();hlTargets()};
$('mcdu').addEventListener('dblclick',e=>e.preventDefault(),{passive:false});
{let last=0;$('mcdu').addEventListener('touchend',e=>{const n=Date.now();if(n-last<350&&e.target.closest('button')){e.preventDefault();e.target.closest('button').click()}last=n},{passive:false})}
draw();
/* ===== most pro kokpit a přezkoušení ===== */
function autofill(){const cg=26.6-F.pax*0.013,need=Math.max(0,lbs(F.payload)-F.pax*TAB_PAX_LBS);
 T={pax:F.pax,cargo:need,fuel:lbs(F.block),loaded:{pax:F.pax,cargo:need,fuel:lbs(F.block)}};
 Object.assign(S,{from:F.from,to:F.to,altn:F.altn,flt:F.fltNo,ci:F.ci,fl:F.fl,rwy:F.rwyDep,sid:F.sid,appr:F.appr,star:F.star,ins:true,disc:false,tmp:null,
  zfw:F.zfw,zfwcg:tabCG(),block:F.block,taxi:F.taxi,taxiE:true,rsvF:F.cont,altnF:F.altF,finF:F.fin,tw:F.wc,twE:true,
  v1:F.v1,vr:F.vr,v2:F.v2,flaps:F.flaps,ths:'UP0.5',flex:F.flex,qnh:F.wa.qnh,temp:F.wa.oat,wdir:F.wa.wdir,wspd:F.wa.wspd,baro:F.apprs[F.rwyArr].da,ldg:'FULL',page:'INITA'});draw()}
function runwayChange(){const o=F.pairDep.find(e=>e!==F.rwyDep);if(!o||!F.sids[o])return null;const fd=F.wd.wet?F.flex+2:F.flex,wet=F.wd.wet,vr=F.vr+1;
 F.chg=Object.assign(F.chg||{},{rwyDep:o,sid:F.sids[o].name,vr,v1:wet?vr-6:vr,v2:vr+1,flex:fd-(wet?2:0)-3});save();draw();return F.chg}
window.MCDU={get F(){return F},TD,runwayChange,chg(o){F.chg=Object.assign(F.chg||{},o);save();draw()},get S(){return S},get T(){return T},checks,lvl:()=>lvl,elapsed,autofill,
 exam(on){EXAM=!!on;LS.on=false;draw()},newExam(l){lvl=l;LS.on=false;newFlight();S.lesson=false;save()},
 setTablet(t){T=Object.assign(blankT(),t);draw()},tankKg:()=>{const t=tlbsKg();return t?Math.round(t.fuel):null},
 setEng(on){if(S.eng===!!on)return;S.eng=!!on;if(!S.eng)S.air=false;if(S.page==='INITB'&&S.eng)S.page='FUEL';if(S.page==='FUEL'&&!S.eng)S.page='INITB';draw()},
 perfReady:()=>S.v1!=null&&S.vr!=null&&S.v2!=null&&S.flaps!=null&&S.ths!=null&&S.from===F.from,
 thsNum:()=>S.ths?(S.ths.startsWith('UP')?1:-1)*parseFloat(S.ths.slice(2)):null};
if('serviceWorker' in navigator&&location.protocol==='https:'){try{const had=!!navigator.serviceWorker.controller;let rl=false;
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update().catch(()=>{})}).catch(()=>{});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!rl){rl=true;location.reload()}})}catch(e){}}
}

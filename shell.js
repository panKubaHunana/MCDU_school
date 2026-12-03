/* ===== Úvod, menu, přepínání pohledů, zvuk ===== */
'use strict';
{
const $=id=>document.getElementById(id);
const TITLES={menu:'MCDU škola',ovh:'Cold & dark – overhead',mcdu:'Příprava FMS – MCDU',ped:'Pedestal a před startem',exam:'Přezkoušení'};
function show(v){if(!TITLES[v])v='menu';document.querySelectorAll('.view').forEach(e=>e.hidden=e.id!=='v-'+v);
 $('topbar').hidden=v==='menu';$('topTitle').textContent=TITLES[v];if(v==='ovh')OVH.render();if(v==='ped')PED.render();if(v==='exam')EXAM.render();
 if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);window.scrollTo(0,0)}
function go(v){if(v==='ovh-learn'){show('ovh');$('ovhLearn').click();return}if(v==='mcdu-learn'){show('mcdu');$('bLearn').click();return}if(v==='ped-learn'){show('ped');PED.startLesson();return}show(v)}
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{SND.unlock();SND.click();go(b.dataset.go)});
$('bMenu').onclick=()=>{SND.click();show('menu')};
const sb=$('bSnd');const sUI=()=>{sb.textContent=SND.on?'🔊 Zvuk':'🔇 Zvuk';sb.setAttribute('aria-pressed',SND.on)};sUI();
sb.onclick=()=>{SND.set(!SND.on);sUI();SND.unlock();SND.click()};
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
// zvuky MCDU
$('mcdu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SND.unlock();if(b.classList.contains('lsk'))SND.click();else SND.key()});
document.addEventListener('pointerdown',()=>SND.unlock(),{once:true});
OVH.init();PED.init();EXAM.init();
// úvod
const sp=$('splash');let seen=false;try{seen=sessionStorage.getItem('mcdu-splash')==='1'}catch(e){}
const close=()=>{if(sp.classList.contains('out'))return;sp.classList.add('out');try{sessionStorage.setItem('mcdu-splash','1')}catch(e){}setTimeout(()=>sp.remove(),600)};
if(seen)sp.remove();else{sp.onclick=()=>{SND.unlock();SND.chime(1);close()};setTimeout(close,2600)}
show(location.hash.slice(1)||'menu');
}

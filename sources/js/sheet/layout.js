const COLK='dnd5e-collapsed';let COL=new Set();try{COL=new Set(JSON.parse(localStorage.getItem(COLK))||[])}catch(e){}
function fit(t){if(!t.offsetParent||t.closest('.modal'))return;t.style.height='auto';t.style.height=(t.scrollHeight+2)+'px'}
function pvText(t){const pv=t.parentNode.querySelector('.pv');if(!pv)return;const ls=(t.value||'').split('\n').map(x=>x.trim()).filter(Boolean),more=ls.length-1;pv.innerHTML='<span class="t"></span><span class="n"></span>';pv.firstChild.textContent=ls.length?ls[0]+(more>0?' …':''):'Empty';pv.lastChild.textContent='';pv.classList.toggle('e',!ls.length);const x=t.parentNode.querySelector(':scope>.ftx');if(x)x.innerHTML=rtLink(t.value||'')}
function syncTA(){document.querySelectorAll('textarea[data-f]').forEach(t=>{pvText(t);fit(t)})}
function toggleBox(box){const f=box.querySelector('textarea[data-f]').dataset.f;const c=!box.classList.contains('col');box.classList.toggle('col',c);c?COL.add(f):COL.delete(f);try{localStorage.setItem(COLK,JSON.stringify([...COL]))}catch(e){}box.querySelector('.tlb').setAttribute('aria-expanded',String(!c));if(!c)fit(box.querySelector('textarea[data-f]'))}
document.addEventListener('input',e=>{if(e.target.matches('textarea[data-f]')){fit(e.target);pvText(e.target)}});
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(syncTA,150)});
let lastTab=null;
function route(){const t=(location.hash||'#character').slice(1);if(lastTab!==null&&lastTab!==t&&Object.values(ui.ed).some(Boolean)){document.activeElement&&document.activeElement.blur&&document.activeElement.blur();ui.ed={};render();applyEd()}lastTab=t;const v=['character','details','spells','compendium','settings'].includes(t)?t:'character';if(v==='compendium')queueMicrotask(()=>renderComp());document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!=='p-'+v);document.querySelectorAll('[data-tab]').forEach(a=>a.toggleAttribute('aria-current',a.dataset.tab===v));startSync();syncTA()}
addEventListener('hashchange',route);

const COLK='dnd5e-collapsed';let COL=new Set();try{COL=new Set(JSON.parse(localStorage.getItem(COLK))||[])}catch(e){}
function fit(t){if(!t.offsetParent||t.closest('.modal'))return;t.style.height='auto';t.style.height=(t.scrollHeight+2)+'px'}
function pvText(t){const pv=t.parentNode.querySelector('.pv');if(!pv)return;const ls=(t.value||'').split('\n').map(x=>x.trim()).filter(Boolean),more=ls.length-1;pv.innerHTML='<span class="t"></span><span class="n"></span>';pv.firstChild.textContent=ls.length?ls[0]+(more>0?' …':''):'Empty';pv.lastChild.textContent='';pv.classList.toggle('e',!ls.length);const x=t.parentNode.querySelector(':scope>.ftx');if(x)x.innerHTML=rtLink(typeof tblStrip==='function'?tblStrip(t.value||''):t.value||'')}
function syncTA(){document.querySelectorAll('textarea[data-f]').forEach(t=>{pvText(t);fit(t)})}
function toggleBox(box){const f=box.querySelector('textarea[data-f]').dataset.f;const c=!box.classList.contains('col');box.classList.toggle('col',c);c?COL.add(f):COL.delete(f);try{localStorage.setItem(COLK,JSON.stringify([...COL]))}catch(e){}box.querySelector('.tlb').setAttribute('aria-expanded',String(!c));if(!c)fit(box.querySelector('textarea[data-f]'))}
document.addEventListener('input',e=>{if(e.target.matches('textarea[data-f]')){fit(e.target);pvText(e.target)}});
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(syncTA,150)});
let lastTab=null;
function route(){const t=(location.hash||'#character').slice(1);if(lastTab!==null&&lastTab!==t&&Object.values(ui.ed).some(Boolean)){document.activeElement&&document.activeElement.blur&&document.activeElement.blur();ui.ed={};render();applyEd()}lastTab=t;const v=['character','details','spells','compendium','settings'].includes(t)?t:'character';if(v==='compendium')queueMicrotask(()=>renderComp());document.querySelectorAll('.page').forEach(p=>p.hidden=p.id!=='p-'+v);document.querySelectorAll('[data-tab]').forEach(a=>a.toggleAttribute('aria-current',a.dataset.tab===v));startSync();syncTA()}
addEventListener('hashchange',route);

// one search box for any list: fltBox(key) inside a [data-fltr] root filters its [data-fi] items by name (data-fi, else their text); [data-fg] groups hide when empty, and a <details> group opens while it has matches, then goes back as it was
var FLTQ={};
function fltBox(key,ph){return`<input type="search" class="flt" data-flt="${esc(key)}" value="${esc(FLTQ[key]||'')}" placeholder="${esc(ph||'Search…')}" aria-label="${esc(ph||'Search')}" autocomplete="off">`}
function fltRun(inp){const q=(FLTQ[inp.dataset.flt]=inp.value).trim().toLowerCase(),root=inp.closest('[data-fltr]')||inp.parentNode;if(!root)return;let n=0;
  root.querySelectorAll('[data-fi]').forEach(e=>{const on=!q||(e.dataset.fi||e.textContent).toLowerCase().includes(q);e.hidden=!on;if(on)n++});
  root.querySelectorAll('[data-fg]').forEach(g=>{const any=[...g.querySelectorAll('[data-fi]')].some(e=>!e.hidden);g.hidden=!!q&&!any;if(g.tagName!=='DETAILS')return;if(q){if(g.dataset.fo==null)g.dataset.fo=g.open?1:0;if(any)g.open=true}else if(g.dataset.fo!=null){const o=g.dataset.fo==='1';delete g.dataset.fo;g.open=o}});
  let m=root.querySelector('.fltnone');if(q&&!n){if(!m){m=document.createElement('p');m.className='note fltnone';m.textContent='Nothing matches.';inp.insertAdjacentElement('afterend',m)}m.hidden=false}else if(m)m.hidden=true}
function fltAll(r){(r||document).querySelectorAll('input[data-flt]').forEach(i=>{if(i.value)fltRun(i)})}
document.addEventListener('input',e=>{const t=e.target;if(t&&t.matches&&t.matches('input[data-flt]'))fltRun(t)});

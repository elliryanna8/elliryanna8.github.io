/* start-up: runs after every sheet file has loaded, in the same order the single script used to run these */
let R=null;
try{R=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!R||!R.chars){R={cur:null,chars:{}};try{const o=JSON.parse(localStorage.getItem(OLD));if(o&&o.abil&&!o.isSample){const c=norm({...o,id:'v1'});R.chars[c.id]=c;R.cur=c.id}}catch(e){}}
for(const k in R.chars){if(R.chars[k]&&R.chars[k].isSample)delete R.chars[k];else R.chars[k]=norm(R.chars[k])}
if(!R.chars[R.cur])R.cur=Object.keys(R.chars)[0]||null;
for(const k of['del','metaT','libSeen','libDel','picUp'])delete R[k];
let S=R.cur?R.chars[R.cur]:noChar();
const LIBREADY=LIBDB.load().then(v=>{if(v){const leg=R.lib||{};R.lib=v.lib||{};for(const k in leg)for(const d of leg[k]||[])if(!(R.lib[k]||[]).some(x=>x.n.toLowerCase()===d.n.toLowerCase()))(R.lib[k]=R.lib[k]||[]).push(d)}LIBDB.ready=LIBDB.ok;persist();try{mergeLib();render()}catch(e){}});
document.querySelectorAll('textarea[data-f]').forEach(t=>{t.rows=1;const box=t.closest('.box');const lb=[...box.children].find(x=>x.classList.contains('lb'));if(!lb)return;lb.classList.add('tlb');lb.setAttribute('role','button');lb.tabIndex=0;const pv=document.createElement('div');pv.className='pv';pv.title='Click to expand';t.parentNode.insertBefore(pv,t);

document.querySelectorAll('textarea[data-f]').forEach(t=>{if(t.closest('.modal'))return;t.classList.add('ef');const box=t.closest('.box');if(!box||box.closest('.pnl'))return;box.classList.add('pnl');box.dataset.p='tx:'+t.dataset.f;const b=document.createElement('button');b.className='pedit';b.dataset.a='pedit';b.dataset.k='tx:'+t.dataset.f;b.textContent='✎';box.appendChild(b)});
applyEd();
  const go=()=>toggleBox(box);lb.addEventListener('click',go);pv.addEventListener('click',go);lb.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}});
  const c=COL.has(t.dataset.f);box.classList.toggle('col',c);lb.setAttribute('aria-expanded',String(!c))});
route();
render();
// auto traits/resources need class levels and race/background data; load both now, not only when a picker opens (a reload otherwise left level changes unsynced)
Promise.all([lvlData(),rbData()]).then(()=>{try{render()}catch(e){}});
Promise.all([DL.json('data/spells.json'),DL.json('data/spells24.json').catch(()=>[])]).then(([a,b])=>{const d=a.concat(b);SPL=d;SP=Object.fromEntries(d.map(s=>[s.n,s]));mergeLib();spellsOk();renderSpells();hits()}).catch(()=>{$('hits').innerHTML='<p class="note">The spell list could not load. Reload the page to try again.</p>'});
if(!R.charHomebrewExcluded)for(const ch of Object.values(R.chars))for(const inf of[ch.raceInfo,ch.bgInfo])if(inf&&inf.def&&inf.def.custom&&inf.def.n&&!(R.lib&&(R.lib[inf.def.k]||[]).some(x=>x.n.toLowerCase()===inf.def.n.toLowerCase())))libPut(inf.def,true);
for(const k of['cpLines','doCast','tags','howSpell']){const f=window[k];if(typeof f==='function')window[k]=(sp,...a)=>withAb(sp,()=>f(sp,...a))}
{const f=castPanel;castPanel=n=>withAb(spell(n),()=>f(n))}
// Offline support: service workers require HTTPS (or localhost). The app remains usable
// without one when served locally, but won't be installable/offline-cached automatically.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(err => console.warn('Offline support could not be registered:', err)));
}
// Ask the browser to keep saved characters even when storage runs low or the site goes unused for a while.
if(navigator.storage&&navigator.storage.persist)navigator.storage.persisted().then(p=>p||navigator.storage.persist()).catch(()=>{});
document.getElementById('picf').addEventListener('change',e=>picLoad(e.target.files));{const b=document.getElementById('apbox');b.addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files')){e.preventDefault();b.classList.add('picdrop')}});b.addEventListener('dragleave',()=>b.classList.remove('picdrop'));b.addEventListener('drop',e=>{const f=e.dataTransfer.files;b.classList.remove('picdrop');if(f.length){e.preventDefault();picLoad(f)}})}


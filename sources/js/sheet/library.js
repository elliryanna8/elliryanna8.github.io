function libPut(d,quiet){R.lib=R.lib||{};const L=R.lib[d.k]=R.lib[d.k]||[];const c=JSON.parse(JSON.stringify(d));delete c.on;delete c.own;c.custom=1;if(!quiet||!c._t)c._t=Date.now();const i=L.findIndex(x=>x.n.toLowerCase()===c.n.toLowerCase());if(i>=0)L[i]=c;else L.push(c);if(!quiet)saveMeta();else persist()}

let SCAN=null;
function mergeLib(){if(!SP)return;if(!SPLBASE)SPLBASE=SPL.filter(s=>!s.lib).slice();SPL=SPLBASE.slice();SP=Object.fromEntries(SPL.map(s=>[s.n,s]));for(const sp of(R.lib&&R.lib.spell)||[]){const c={...sp,lib:1,cl:sp.cl||[]},i=SPL.findIndex(s=>s.n===c.n);if(i>=0)SPL[i]=c;else SPL.push(c);SP[c.n]=c}}
function packOut(src){const L=R.lib||{};return JSON.stringify({format:'dnd5e-pack',version:1,...Object.fromEntries(['race','bg','spell','monster','item','magicitem','feat','class','subclass'].map(k=>[k,(L[k]||[]).filter(d=>src==null||(d.src||'')===src)]))},null,1)}
const LIBK=['race','bg','spell','monster','item','magicitem','feat','class','subclass','table'];let SRCG=[];
function srcGroups(){const L=R.lib||{},g=new Map();for(const k of LIBK)for(const d of L[k]||[]){const s=d.src||'';if(!g.has(s))g.set(s,[]);g.get(s).push({k,d})}return[...g.entries()].sort((a,b)=>(!a[0])-(!b[0])||a[0].localeCompare(b[0]))}
function srcView(m={}){const G=srcGroups();SRCG=G.map(x=>x[0]);const KN=k=>DL.KINDS[k]||k;
 openM(`<h3>Custom sources</h3>`+(G.length?G.map(([s,es],i)=>{const by=LIBK.map(k=>[k,es.filter(e=>e.k===k)]).filter(x=>x[1].length);
  const act=m.conf===i?`<span>Remove all ${es.length} entr${es.length>1?'ies':'y'}?</span><button class="bad" data-a="srcdel" data-k="${i}">Remove</button><button data-a="srcview">Cancel</button>`
   :m.ren===i?`<input id="srcnm" value="${esc(s)}" aria-label="Source name" style="flex:1 1 160px;width:auto"><button class="go" data-a="srcrenok" data-k="${i}">Save</button><button data-a="srcview">Cancel</button>`
   :`<button data-a="srcshow" data-k="${i}">Show in compendium</button><button data-a="srcren" data-k="${i}">${s?'Rename':'Name it'}</button><button data-a="srcedit" data-k="${i}">Edit</button><button data-a="srcpack" data-k="${i}">Export</button><button data-a="srcask" data-k="${i}">Remove</button>`;
  return`<div class="srcg"><details><summary><b>${esc(s||'No source')}</b> <span class="note">${by.map(([k,a])=>a.length+' '+esc(KN(k))).join(' · ')}</span></summary>${by.map(([k,a])=>`<div class="srck"><b>${esc(KN(k))}:</b> ${a.map(e=>esc(e.d.n)).join(', ')}</div>`).join('')}</details><div class="row srca">${act}</div></div>`}).join(''):'<p class="note">Nothing imported or created yet.</p>'));if(m.ren!=null){const e=$('srcnm');e&&e.focus()}}
function srcRefresh(){saveMeta();mergeLib();renderComp();const h=$('mb').querySelector('h3');if(!$('ov').hidden&&h&&h.textContent==='Custom sources')srcView()}
// only one import at a time: ask before replacing one that's still open
function impChip(){const c=$('impc');if(!c)return;if(!IMP||!IMP.min){c.hidden=true;return}c.hidden=false;
  c.innerHTML=IMP.ask?`<span>Discard this import?</span><button data-a="impdis">Discard</button><button data-a="impkeep">Keep</button>`:`<button class="impo" data-a="impopen">${IMP.reading?`Importing ${esc(IMP.nm)} · ${IMP.n?`page ${IMP.v+1} of ${IMP.n}`:esc(IMP.t)}`:`${esc(IMP.nm)} · ready to review`}</button><button class="ico" data-a="impx" aria-label="Discard import" title="Discard import">✕</button>`}
// the book importer lives in importer.js and loads the first time it's needed
let IMPL=null,CCL=null;function ccOpen(){(CCL||(CCL=new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/creator.js';s.onload=ok;s.onerror=()=>{CCL=null;no()};document.head.appendChild(s)}))).then(()=>ccOpenI()).catch(()=>toast('Couldn’t load the Character Creator. Check your connection and try again.',false))}function impLoad(){return IMPL||(IMPL=new Promise((ok,no)=>{const s=document.createElement('script');s.src='js/importer.js';s.onload=ok;s.onerror=()=>{IMPL=null;no()};document.head.appendChild(s)}))}
function loadBook(f){impLoad().then(()=>loadBookI(f)).catch(()=>toast('The book importer couldn’t load. Check your connection and try again.',false))}
let IMP=null;

/* ---------- Data layer: SRD datasets (bundled, synced at build time from 5e-bits) + your own homebrew ---------- */
const DL=(()=>{const mem=new Map(),st={},IDB='dnd5e-data';let man=null,manP=null,dbP=null;
  const idb=()=>dbP||(dbP=new Promise(ok=>{try{const r=indexedDB.open(IDB,1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>ok(null)}catch(e){ok(null)}}));
  const iget=async k=>{const d=await idb();if(!d)return null;return new Promise(ok=>{try{const q=d.transaction('f').objectStore('f').get(k);q.onsuccess=()=>ok(q.result||null);q.onerror=()=>ok(null)}catch(e){ok(null)}})};
  const iput=async(k,v)=>{const d=await idb();if(!d)return;try{d.transaction('f','readwrite').objectStore('f').put(v,k)}catch(e){}};
  async function net(file,tries=3){let err;for(let i=0;i<tries;i++){try{const r=await fetch(file,{cache:i?'reload':'default'});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}catch(e){err=e;await new Promise(z=>setTimeout(z,300*3**i))}}throw err}
  // json(file, ver): memory → IndexedDB (same version) → network with retries → stale IndexedDB copy → error
  async function json(file,ver=''){const k=file;if(mem.has(k)&&mem.get(k).ver===ver)return mem.get(k).data;
    const c=await iget(k);if(c&&ver&&c.ver===ver){mem.set(k,c);st[k]='cached';return c.data}
    try{const data=await net(file);const v={ver,data,at:Date.now()};mem.set(k,v);iput(k,v);st[k]=c&&c.ver!==ver?'updated':'fresh';return data}
    catch(e){if(c){mem.set(k,c);st[k]='offline copy';return c.data}st[k]='unavailable';throw e}}
  function manifest(){return manP||(manP=json('data/manifest.json').catch(()=>null).then(m=>man=m))}
  const KINDS={spell:'Spells',monster:'Monsters',item:'Equipment',magicitem:'Magic items',feat:'Feats',condition:'Conditions',race:'Races & species',bg:'Backgrounds',class:'Classes',subclass:'Subclasses',table:'Tables'};
  async function srd(kind){if(kind==='subclass'||kind==='table')return[];if(kind==='spell'){await spellsReady;return SPL.filter(s=>!s.lib)}
    if(kind==='race'||kind==='bg')return(await rbData()).filter(d=>d.k===kind);
    const m=await manifest(),ds=m&&m.datasets&&m.datasets[kind];if(!ds||!ds.file){st[kind]='missing';return[]}
    try{const rows=await json(ds.file,ds.hash||m.version);st[kind]=st[ds.file];return rows}catch(e){st[kind]='unavailable';return[]}}
  const own=kind=>((R.lib&&R.lib[kind])||[]).map(d=>({...d,own:1}));
  async function load(kind){const a=await srd(kind);return[...own(kind),...a]}
  // query(kind|'all', {q, src:'all'|'2014'|'2024'|'own', where:fn, limit})
  async function query(kind,o={}){const ks=Array.isArray(kind)?kind:kind==='all'?Object.keys(KINDS):[kind];const srcOk=(r,mine,x)=>x==='own'?mine:x.startsWith('own:')?mine&&(r.src||'')===x.slice(4):String(r.v===2024?2024:2014)===x&&!mine;const q=(o.q||'').trim().toLowerCase(),out=[];
    for(const k of ks){const rows=await load(k);for(const r of rows){if(q&&!r.n.toLowerCase().includes(q))continue;const mine=r.own||r.lib||r.custom;if(Array.isArray(o.src)?!o.src.some(x=>srcOk(r,mine,x)):o.src&&o.src!=='all'&&!srcOk(r,mine,o.src))continue;if(o.where&&!o.where(r,k))continue;out.push({k,r})}}
    out.sort((a,b)=>{const x=a.r.n.toLowerCase(),y=b.r.n.toLowerCase();return(q?(x.startsWith(q)?0:1)-(y.startsWith(q)?0:1):0)||x.localeCompare(y)||(a.r.v||0)-(b.r.v||0)});return o.limit?out.slice(0,o.limit):out}
  async function get(kind,name,v){const rows=await load(kind);return rows.find(r=>r.n===name&&(v==null||r.v==v))||null}
  function status(){return{manifest:man?{version:man.version,source:man.source}:null,datasets:Object.fromEntries(Object.keys(KINDS).map(k=>[k,st[k]||'not loaded']))}}
  function retry(){manP=null;for(const k in st)if(st[k]==='unavailable'||st[k]==='missing')delete st[k]}
  return{json,load,query,get,status,retry,KINDS}})();
let spellsOk;const spellsReady=new Promise(r=>spellsOk=r);

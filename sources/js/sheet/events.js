function resDesc(r){if(r.desc)return{text:r.desc};if(r.af){const a=featAutoRows().find(x=>x.key===r.af);if(a)return{text:a.t,from:`${a.n} (${a.src})`}}const lf=r.feat&&S.feats.find(f=>f.id===r.feat);if(lf)return{text:lf.text,from:`${lf.title||'untitled'} feature${lf.source?' ('+lf.source+')':''}`};const n=(r.name||'').toLowerCase().trim();if(!n)return{text:''};
  const fh=S.feats.find(f=>f.title.toLowerCase()===n)||S.feats.find(f=>(f.title+' '+f.text).toLowerCase().includes(n));if(fh)return{text:fh.text,from:`${fh.title} feature`};
  const ps=(S.addFeatures||'').split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);const hit=ps.find(p=>p.toLowerCase().includes(n));return hit?{text:hit,from:'Additional Features & Traits'}:{text:''}}
function setPath(p,v){const k=p.split('.');if(k[0]==='res'){const r=S.res.find(r=>r.id===k[1]);if(r){r[k[2]]=v;const f=r.feat&&S.feats.find(f=>f.id===r.feat);if(f&&f.grant)f.grant[k[2]]=v}return}if(k[0]==='feat'){const f=S.feats.find(f=>f.id===k[1]);if(f)f[k[2]]=v;return}if(k[0]==='atk'){const a=S.attacks.find(r=>r.id===k[1]);if(a){a[k[2]]=v;if(k[2]==='bonus'||k[2]==='dmg')a.auto=0}return}if(k[0]==='item'){const t=S.items.find(r=>r.id===k[1]);if(t)t[k[2]]=k[2]==='wt'?(w=>S.wu==='kg'?+(w/KG).toFixed(3):w)(Math.max(0,parseFloat(String(v).replace(',','.'))||0)):k[2]==='qty'?Math.max(0,parseInt(v,10)||0):v;if(k[2]==='wt'||k[2]==='qty')$('itwt').innerHTML=wtTotal();if(k[2]==='qty'){if(t&&t.qty===0&&(t.eq||!t.off)){const wa=t.eq&&armorOf(t);t.eq=0;t.off=1;if(wa&&ST('equip'))S.ac=acCalc().ac;setTimeout(()=>{render();toast(`${t.name}: none left, so it’s now unequipped and not carried.`,true)},0)}else setTimeout(renderItems,0)}return}let o=S;for(let i=0;i<k.length-1;i++)o=o[k[i]];o[k[k.length-1]]=v}
function applyClass(c){const m=!CL[c]&&myCls(c);if(m){S.cls=c;S.hd=m.hd||8;S.saves=[...(m.sv||[])];S.prog=m.prog||'none';S.castAb=m.ab||S.castAb;return}const[h,sv,pr,ca]=CL[c];S.cls=c;S.hd=h;S.saves=[...sv];S.prog=pr;S.castAb=ca}
const DERIVED=/^(abil\.|bon\.|hp\.|ac$|castAb$|prog$|name$)/;
document.addEventListener('change',e=>{const t=e.target,f=t.dataset.f;if(!f)return;let v=t.value;
  if(f==='cls'){const had=S.sub&&S.cls!==v;act(`Class set to ${v}: saves, hit die and spellcasting updated${had?'. Subclass cleared':''}`,()=>{if(S.cls!==v)S.sub='';applyClass(v)});return}
  if(/^feat\..*\.title$/.test(f)){const id=f.split('.')[1],d=featDup(v,id);if(d){const o=S.feats.find(x=>x.id===id);t.value=o?o.title:'';toast(featDupMsg(d),false);return}}
  if(t.type==='number'){v=f.endsWith('.wt')?parseFloat(v):parseInt(v,10);if(isNaN(v))v=0;if(f.startsWith('abil.'))v=Math.max(1,Math.min(30,v))}
  if(f==='exh')v=Math.max(0,Math.min(6,v));
  const hpOld=f==='hp.cur'?S.hp.cur:f==='hp.temp'?S.hp.temp:null;
  snap('f:'+f);
  if(/^res\..*\.cur$/.test(f)){const r=S.res.find(r=>r.id===f.split('.')[1]);v=Math.max(0,Math.min(r?r.max:v,v))}
  setPath(f,v);
  if(hpOld!=null&&v<hpOld&&S.conc!=null&&ST('condAuto')){const n=S.conc;if(f==='hp.cur'&&v<=0){S.conc=null;renderCond();toast(`Concentration${n?' on '+n:''} ended at 0 hit points.`,true)}else toast(`Concentration check: Constitution save, DC ${Math.max(10,Math.floor((hpOld-v)/2))}.`,false)}
  if(f==='exh')renderCond();
  save();if(/^res\./.test(f)){renderRes();return}
  if(DERIVED.test(f))render();else if(f==='sub')renderSpells();else if(/^feat\..*\.title$/.test(f))renderRes();
  document.querySelectorAll('[data-f]').forEach(o=>{if(o!==t&&o.dataset.f===f)o.value=v})});
document.addEventListener('input',e=>{if(e.target.id==='q')hits();if(e.target.id==='whofilter')updateWhoFilter()});
$('onlycls').addEventListener('change',hits);
function scanSpSave(f,done){const i=+f.dataset.scani,o=SCAN&&SCAN.spell[i];if(!o)return;const c=cfRead(f);SCAN.spell[i]={...o,...c,k:'spell',lib:1,custom:1,_off:o._off,_pg:o._pg};if(done)Object.assign(SCAN.spell[i],{_chk:undefined,_was:undefined,_fx:undefined,_fxp:undefined,_ok:1})}
document.addEventListener('submit',e=>{if(e.target.id!=='cform')return;e.preventDefault();if(e.target.dataset.scani!=null){if(!cfRead(e.target).n)return;scanSpSave(e.target,1);scanReview();return}const c=cfRead(e.target),n=c.n;if(!n)return;const old=e.target.dataset.old;
  act(`Saved custom spell ${n}`,()=>{S.custom=(S.custom||[]).filter(x=>x.n!==old&&x.n!==n);S.custom.push(c);const s=old&&S.spells.find(s=>s.n===old);if(s)s.n=n;else if(!S.spells.some(s=>s.n===n))S.spells.push({n,p:1})});info(n)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&tblX())return;if(e.key==='Escape'){const pf=$('picfs');if(pf){pf.remove();return}}if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if($('picfs')){picMove(e.key==='ArrowLeft'?-1:1);return}}if(e.key==='Escape'){if(!$('ov').hidden)closeM();$('menu').hidden=true;$('menub').setAttribute('aria-expanded','false')}});
// the creator only closes with its X or Esc: a stray click outside would lose the picks
$('ov').addEventListener('click',e=>{if(e.target===$('ov')&&!$('ccw'))closeM()});$('ov2').addEventListener('click',e=>{if(e.target===$('ov2'))tblX()});
$('fjson').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{importChar(/\.zip$/i.test(f.name)||f.type.includes('zip')?await fromZip(await f.arrayBuffer()):fromJSON(await f.text()),`Loaded ${f.name}`)}catch(err){toast('That file is not a character from this sheet.',false)}});
$('fbackup').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{previewFullBackup(await readFullBackup(await f.arrayBuffer()))}catch(err){console.error(err);toast('That file is not a complete Character Sheet Pro backup.',false)}});
let cT;document.addEventListener('input',e=>{if(e.target.id==='cq'){clearTimeout(cT);cT=setTimeout(()=>{CQ={...CQ,q:e.target.value};renderComp()},150)}});

$('fdir').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;const root=(fs[0].webkitRelativePath||'').split('/')[0]||'folder';impLoad().then(()=>loadDataI(ftFolderFiles(fs),root)).catch(()=>toast('The book importer couldn’t load. Check your connection and try again.',false))});
$('fbook').addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(!fs.length)return;if(fs.length===1&&/\.zip$/i.test(fs[0].name)){const z=fs[0];impLoad().then(async()=>{let F;try{F=await ftZipFiles(z)}catch(e){toast('That .zip couldn’t be opened.',false);return}loadDataI(F,z.name)}).catch(()=>toast('The book importer couldn’t load. Check your connection and try again.',false));return}const js=fs.filter(f=>/\.json$/i.test(f.name)||f.type.includes('json'));if(fs.length>1&&js.length<fs.length)toast('Pick one PDF at a time. Several files can be picked together only when they’re all .json files.',false);else loadBook(fs.length>1?fs:fs[0])});
$('fpdf').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;toast('Reading the PDF…',false);try{const F=await readPdf(new Uint8Array(await f.arrayBuffer()));if(!Object.keys(F).length){loadBook(f);return}const [items,magicitems]=await Promise.all([DL.json('data/item.json').catch(()=>[]),DL.json('data/magicitem.json').catch(()=>[]),lvlData(),rbData().catch(()=>null)]);const catalogs={items:[...((R.lib&&R.lib.item)||[]),...(items||[])],magicitems:[...((R.lib&&R.lib.magicitem)||[]),...(magicitems||[])]};const pc=fromPdf(F,catalogs);let link=null;try{link=pdfLink(pc)}catch(err){console.warn('PDF import: linking traits and attacks failed; keeping them as custom.',err)}pdfImportPreview(pc,`Imported ${f.name}. Compendium matches were linked where available; unmatched equipment and spells were preserved as custom entries.`,link)}catch(err){console.error('PDF character import failed:',err);toast('Could not import this PDF. It may not be a supported fillable character sheet.',false)}});
function fgrantM(id,suggest=false){const f=S.feats.find(f=>f.id===id);if(!f)return;const d=suggest?ResourceDetector.detect(f.title,f.text):null;const g=f.grant||(d&&d.resource)||{mt:'fixed',max:1,reset:'long'};openM(`<h3>Resource from ${esc(f.title||'this feature')}</h3><p class="note">The resource appears under Resources, and its ⓘ shows this feature's text.</p><label class="row" style="margin-top:10px;font-size:16px"><input type="checkbox" id="gon" style="width:auto" checked> This feature grants a resource</label><div class="fgrid"><label class="w">Resource name<input id="gnm" value="${esc(g.name||'')}" placeholder="${esc(f.title||'Name')}"></label>${usesFields(g)}</div><div class="row" style="margin-top:10px"><button class="go" data-a="fgrantok" data-k="${f.id}">Save</button></div>`)}
let pendDel=null;
function updateWhoFilter(){const q=($('whofilter')?.value||'').trim().toLowerCase(),rows=[...$('wholist').querySelectorAll('.who-r')];let shown=0;rows.forEach(r=>{const match=!q||r.dataset.search.includes(q);r.hidden=!match;if(match)shown++});$('whocount').textContent=q?`${shown} of ${rows.length}`:`${rows.length}`;const empty=$('whoempty');if(empty){empty.textContent=rows.length?'No matching characters.':'No saved characters yet.';empty.hidden=shown>0}}
function renderWho(){const cs=Object.values(R.chars).sort((a,b)=>(a.name||'').localeCompare(b.name||''));$('wholist').innerHTML=cs.map(c=>{const search=esc([c.name,c.race,c.sub,c.cls,`level ${c.level}`].filter(Boolean).join(' ').toLowerCase());return pendDel===c.id?`<div class="who-r del" data-search="${search}"><span style="flex:1;padding:6px 8px">Remove <b>${esc(c.name||'Unnamed')}</b>? This can't be undone.</span><button class="go" data-a="cdelyes" data-k="${esc(c.id)}" title="Permanently remove this character">Remove</button><button data-a="cdelno" title="Keep this character">Cancel</button></div>`:`<div class="who-r${c.id===S.id?' cur':''}" data-search="${search}"><button class="who-n" data-a="pick" data-k="${esc(c.id)}" title="Open ${esc(c.name||'Unnamed')}"><b>${esc(c.name||'Unnamed')}</b><span>${esc([c.race,c.sub,c.cls].filter(Boolean).join(' '))} · level ${c.level}</span></button><button class="ico" data-a="cdelask" data-k="${esc(c.id)}" aria-label="Remove ${esc(c.name||'character')}" title="Remove ${esc(c.name||'character')}">✕</button></div>`}).join('');updateWhoFilter()}
function saveFile(name,data,type='application/octet-stream'){const blob=data instanceof Blob?data:new Blob([data],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}

document.addEventListener('click',async e=>{if(!e.target.closest('#savem')){$('menu').hidden=true;$('menub').setAttribute('aria-expanded','false')}if(!e.target.closest('#whom'))pendDel=null;if(e.target.closest('[data-tab]')){$('menu').hidden=true;$('menub').setAttribute('aria-expanded','false')}
  const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a,k=b.dataset.k;const RS=()=>S.res.find(r=>r.id===k);
  if(b.closest('#menu')&&!['cdelask','cdelno'].includes(a)){$('menu').hidden=true;$('menub').setAttribute('aria-expanded','false')}
  switch(a){
  case'pick':if(k!==S.id)switchTo(k);break;
  case'cdelask':pendDel=k;renderWho();break;
  case'cdelno':pendDel=null;renderWho();break;
  case'cdelyes':{const c=R.chars[k];delete R.chars[k];saveMeta();pendDel=null;if(k===S.id)openCur();else{persist();render()}renderWho();toast(`Removed ${c&&c.name||'character'}`,false);break}
  case'subpick':{const p=b.nextElementSibling,open=p.hidden,i=b.dataset.i;document.querySelectorAll('.cfp').forEach(x=>x.hidden=true);if(!open)break;lvlData().then(D=>{p.innerHTML=subMenu(D,i);p.hidden=false;fitPop(p)});break}
  case'subset':{const i=b.dataset.i;document.querySelectorAll('.subp').forEach(x=>x.hidden=true);act(k?`Subclass set to ${k}`:'Subclass cleared',()=>{if(i!=null&&i!==''&&S.mc[+i])S.mc[+i].sub=k;else S.sub=k});break}
  case'cfm':{if(k==='spf')spfRender();const p=$(k+'p'),open=p.hidden;document.querySelectorAll('.cfp').forEach(x=>x.hidden=true);p.hidden=!open;b.setAttribute('aria-expanded',String(open));fitPop(p);break}
  case'menu':$('menu').hidden=!$('menu').hidden;fitPop($('menu'));b.setAttribute('aria-expanded',String(!$('menu').hidden));break;
  case'new':addChar(blank(),'New character created');break;
  case'demo':openDemo();break;
  case'demoend':openCur();break;
  case'ccw':$('menu').hidden=true;ccOpen();break;
  case'dup':{const c=JSON.parse(JSON.stringify(S));c.id=nid();c.name=(c.name||'Character')+' (copy)';addChar(c,'Duplicated');break}
  case'del':openM(`<h3>Delete ${esc(S.name||'this character')}?</h3><p>This removes the character from this sheet. Save it to a file first if you might want it back.</p><div class="row"><button class="go" data-a="delyes">Delete</button><button data-a="close">Cancel</button></div>`);break;
  case'delyes':{const id=S.id;delete R.chars[id];closeM();R.cur=null;openCur();toast('Character deleted',false);break}
  case'export':{const zp=picsOf().some(id=>PICM.has(id)),fn=((S.name||'character').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')||'character')+(zp?'.zip':'.json');saveFile(fn,zp?packZip(S):pack(S),zp?'application/zip':'application/json');toast('Saved '+fn,false);break}
  case'backupall':backupOptions();break;
  case'backupdownload':try{const d=new Date().toISOString().slice(0,10),f=`character-sheet-backup-${d}.zip`,include=!!$('backupHomebrew')?.checked;closeM();saveFile(f,await fullBackupZip(include),'application/zip');toast('Saved '+f,false)}catch(err){console.error(err);toast(err.message||'Could not create a local backup.',false)}break;
  case'restoreall':$('fbackup').click();break;
  case'backupmerge':case'backupreplace':try{await restoreFullBackup(a==='backupreplace')}catch(err){console.error(err);toast(err.message||'Could not restore this backup.',false)}break;
  case'importfile':$('fjson').click();break;
  case'importpdf':$('fpdf').click();break;
  case'pdfout':pdfOutOpen();break;
  case'pdfoutpick':$('fsheet').click();break;
  case'pdfoutgo':pdfOutGo();break;
  case'pdfimportconfirm':{const p=pendingPdfCharacter;pendingPdfCharacter=null;closeM();if(p)importChar(p.c,p.msg);break;}
  case'importbook':openM(`<h3>Import homebrew</h3><div class="impms"><button class="impm" data-a="impfiles"><span><b>Pick files</b></span><span>A book or homebrew PDF, a homebrew pack, or 5e.tools .json files (pick several at once), or a .zip of a 5e.tools data folder.</span></button><button class="impm" data-a="impdir"><span><b>Pick a folder</b></span><span>A 5e.tools data folder. Every race, class, subclass, spell, feat, item, monster and name list in it is read in one go. On a phone, zip the folder and use Pick files.</span></button></div>`);break;
  case'impfiles':closeM();$('fbook').click();break;case'impdir':closeM();$('fdir').click();break;
  case'bigall':bigAll(true);break;case'bignone':bigAll(false);break;
  case'srcview':srcView();break;
  case'addc':acOpen();break;
  case'acgo':acGo(k==='blank');break;
  case'spxclr':SPX={l:'all',sc:'all',ct:'all',co:'any',ri:'any',nc:[]};spxRender();hits();break;
  case'impopen':if(IMP&&IMP.reading)bkOpen();else scanReview();break;
  case'impx':IMP.ask=1;impChip();break;
  case'impkeep':IMP.ask=0;impChip();break;
  case'ocrgo':ocrGo();break;
  case'impquick':bookQuick();break;
  case'impcur':IMPNEXT=null;closeM();if(IMP){IMP.min=0;if(IMP.reading||IMP.choose||IMP.ocrAsk)bkOpen();else scanReview()}break;
  case'impswap':{const f=IMPNEXT;IMPNEXT=null;pgClose();if(IMP)IMP.cancel=1;IMP=null;SCAN=null;impChip();closeM();if(f)loadBook0(f);break}
  case'impnx':IMPNEXT=null;closeM();break;
  case'impocr':{const c=IMP&&IMP.choose;if(!c)break;scanRangeRead();const r=c.range||{from:1,to:c.n};delete IMP.choose;IMP.ocrAsk={from:r.from,to:r.to,n:c.n,PB:c.PB,fn:c.fn,title:c.title,noText:c.cpp<20,rangeDetected:!!r.detected};IMP.t='choose pages to read';ocrAskOpen();break}
  case'chroll':{if(!ST('dice'))break;const bx=[...document.querySelectorAll(`#mb [data-rbcs^="${k}:"]`)];bx.forEach(c=>c.checked=false);const n=Math.min(CHN[k][2],bx.length),pick=new Set();while(pick.size<n)pick.add(Math.floor(Math.random()*bx.length));pick.forEach(i=>bx[i].checked=true);break}
  case'pgopen':if(IMP)IMP.pgOff=0;pgOpen(+k);break;
  case'pgtog':if($('pgv')&&PGV&&PGV.p===+k){pgClose();if(IMP)IMP.pgOff=1}else{if(IMP)IMP.pgOff=0;pgOpen(+k)}break;
  case'pgchk':pgCheck();break;
  case'pgrep':pgReplace($('pgtx').value);break;
  case'pgnew':pgNew($('pgnk').value,$('pgtx').value);break;
  case'pgmv':if(PGV)pgOpen(PGV.p+(+k));break;
  case'pgz':pgZoomBy(+k);break;
  case'pgfld':{const f=PGV&&PGV.zEl;if(!f||!f.isConnected){toast('That box is no longer open.',false);break}let v=$('pgtx').value.trim();const ti=f.dataset.rbtt!=null?document.querySelector(`[data-rbtn="${f.dataset.rbtt}"]`):f.dataset.cet!=null?document.querySelector(`[data-cen="${f.dataset.cet}"]`):null;if(ti&&ti.value.trim()){const nm=ti.value.trim().toLowerCase();const k=v.toLowerCase().indexOf(nm);if(k>=0&&k<4){v=v.slice(k+nm.length).replace(/^[\s.:]+/,'')}}f.value=f.tagName==='TEXTAREA'?v:v.replace(/\s*\n\s*/g,' ');f.dispatchEvent(new Event('input',{bubbles:true}));toast('Replaced the box’s text.',false);break}
  case'bkpg':bookSide(b.dataset.src,+k);break;
  case'rimopen':{const x=$('rimbox');if(x){x.hidden=!x.hidden;if(!x.hidden)$('rimt').focus()}break}
  case'rimchk':impLoad().then(()=>pgCheck('rimt'));break;
  case'rimfix':(async()=>{if(!$('pgv')){const b=$('bkpgb')||document.querySelector('#mb [data-a=pgtog]');if(b)b.click();for(let i=0;i<40&&!(typeof PGV!=='undefined'&&PGV&&PGV.doc&&$('pgv'));i++)await new Promise(r=>setTimeout(r,200));await new Promise(r=>setTimeout(r,400))}if(typeof entryFix==='function')entryFix()})();break;
  case'rimgo':rimPrep().then(()=>reimp($('rimt').value));break;
  case'rimclip':(async()=>{let t='';try{t=await navigator.clipboard.readText()}catch(e){}if(t&&t.trim()){await rimPrep();reimp(t);return}const x=$('rimbox');if(x){x.hidden=false;$('rimt').dataset.auto='1';$('rimt').focus()}toast('Paste into the box (Ctrl+V or long-press) and it imports right away.',false)})();break;
  case'chknx':{const n=b.closest('.chkn');if(n)n.remove();break}
  case'pgrim':rimPrep().then(()=>reimp($('pgtx').value));break;
  case'pgx':pgClose();if(IMP)IMP.pgOff=1;break;
  case'pgoutx':$('pgout').hidden=true;$('pgout').innerHTML='';$('pgr').hidden=true;break;
  case'pgcopy':{const t=$('pgtx').value;try{await navigator.clipboard.writeText(t);toast('Copied.',false)}catch(e){$('pgtx').select();document.execCommand&&document.execCommand('copy');toast('Copied.',false)}break}
  case'pgins':{const f=LASTF,t=$('pgtx').value;if(!f||!f.isConnected){toast('Click a field in the editor first.',false);break}if(f.tagName==='TEXTAREA'){const a=f.selectionStart??f.value.length,z=f.selectionEnd??a;f.value=f.value.slice(0,a)+t+f.value.slice(z)}else f.value=t.replace(/\s*\n\s*/g,' ');f.dispatchEvent(new Event('input',{bubbles:true}));f.focus();break}
  case'pgfill':pgFill($('pgtx').value);break;
  case'impdis':pgClose();if(IMP)IMP.cancel=1;IMP=null;SCAN=null;impChip();toast('Import discarded.',false);break;
  case'ceadd':{ceRead();const l=CE.fl.length?CE.fl[CE.fl.length-1].L.slice(-1):[1];CE.fl.push({L:l,n:'',t:'',g:null});$('cefl').innerHTML=ceRows();const e=document.querySelector(`[data-cen="${CE.fl.length-1}"]`);e&&e.focus();break}
  case'cedel':ceRead();CE.fl.splice(+k,1);$('cefl').innerHTML=ceRows();break;
  case'ceok':ceOk();break;
  case'ceuse':ceUse();break;
  case'ceback':CE=null;scanReview();break;
  case'srcask':srcView({conf:+k});break;
  case'srcclr':srcView({clr:1});break;
  case'picadd':$('picf').value='';$('picf').click();break;
  case'picdel':act('Picture removed',()=>{const a=picsOf();a.splice(S.picI,1);S.picI=Math.max(0,Math.min(S.picI,a.length-1));if(!a.length)delete S.pics});break;
  case'picmv':picMove(+k);break;
  case'sfsave':if(SF)SF.save();break;
  case'sfdisc':SF=null;closeM();toast('Changes discarded.',false);break;
  case'resgo':{const r=S.res.find(x=>x.id===k);if(!r)break;hideTip&&hideTip();let el=null;const f=r.feat&&S.feats.find(x=>x.id===r.feat)||!r.af&&S.feats.find(x=>fbase(x.title)===fbase(r.name));
    if(f){COL.delete('feat.'+f.id+'.text');try{localStorage.setItem(COLK,JSON.stringify([...COL]))}catch(e){}renderFeats();el=document.querySelector(`#feats .ft[data-id="${f.id}"]`)}
    else{let rows=[];try{rows=featAutoRows()}catch(e){}const a=rows.find(x=>x.key===r.af)||rows.find(x=>fbase(x.n)===fbase(r.name));if(a){AFO.add(a.key);renderFeats();await new Promise(q=>setTimeout(q,0));el=[...document.querySelectorAll('.af')].find(b=>b.querySelector(`[data-k="${CSS.escape(a.key)}"]`))}}
    if(!el){toast('This resource isn’t linked to a feature card.',false);break}el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1800);break}
  case'resto':{hideTip&&hideTip();const li=document.querySelector(`#res li[data-ord="${CSS.escape(k)}"]`);if(li&&li.classList.contains('afhid')&&!ui.ed.res){toast('That resource is hidden. In ✎ mode on Resources, the eye shows it again.',false);break}if(!li){toast('That resource isn’t in the Resources box anymore.',false);break}li.scrollIntoView({behavior:'smooth',block:'center'});li.classList.remove('flash');void li.offsetWidth;li.classList.add('flash');setTimeout(()=>li.classList.remove('flash'),1800);const inp=li.querySelector('.rcur');if(inp){inp.focus({preventScroll:true});try{inp.select()}catch(e){}}break}
  case'trnd':{const d=bgChar(),ck=(TSUG.find(x=>x[0]===k)||[])[1],cur=String(S[k]||''),L=((d&&d.ch[ck])||[]).filter(x=>!cur.includes(x));if(!L.length){toast('You already have all of them.',false);break}traitAdd(k,L[rnd(L.length)-1]);break}
  case'unit':{const f=k;if(!UN[f])break;const u=unitOf(f),nu=u==='met'?'imp':'met',v=uParse(f,S[f],u);act('',()=>{S[UN[f].k]=nu;if(v!=null)S[f]=uFmt(f,v,nu)},false);break}
  case'picroll':{const N=picsOf().length;if(N<2||!ST('dice'))break;const r=rnd(N);S.picI=r-1;save();renderPic();toast(`Rolled ${r} on 1d${N}.`,false);break}
  case'picfull':picFull();break;
  case'srcedit':{const s=SRCG[+k];try{await impLoad()}catch(e){toast('Couldn’t load the importer.',false);break}srcEditI(s);break}
  case'srcren':srcView({ren:+k});break;
  case'srcrenok':{const o=SRCG[+k],v=$('srcnm').value.trim();for(const kd of LIBK)for(const d of(R.lib&&R.lib[kd])||[])if((d.src||'')===o){if(v)d.src=v;else delete d.src}srcRefresh();pdfMove(o,v);toast(v?`Renamed to ${v}.`:'Source name cleared.',false);break}
  case'srcshow':{const s=SRCG[+k];closeM();CQ={...CQ,src:['own:'+s],k:'all'};renderComp();break}
  case'srcpack':{const s=SRCG[+k],fn=(s||'homebrew').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-').toLowerCase()+'-pack.json',t=packOut(s);saveFile(fn,t,'application/json');toast('Saved '+fn,false);break}
  case'srcclrok':{const L=R.lib||{},gone={},ss=SRCG.filter(Boolean);let n=0;for(const kd of LIBK){const a=L[kd]||[];gone[kd]=a.filter(d=>d.src);n+=gone[kd].length;L[kd]=a.filter(d=>!d.src)}srcRefresh();toast(`Cleared ${ss.length} custom source${ss.length>1?'s':''} (${n}). Characters keep what they added.`,true);LIBU=gone;setTimeout(()=>{if(LIBU!==gone)for(const s of ss)if(!LIBK.some(kd=>((R.lib||{})[kd]||[]).some(d=>(d.src||'')===s)))pdfDel(s)},6500);break}
  case'srcdel':{const s=SRCG[+k],L=R.lib||{},gone={};let n=0;for(const kd of LIBK){const a=L[kd]||[];gone[kd]=a.filter(d=>(d.src||'')===s);n+=gone[kd].length;L[kd]=a.filter(d=>(d.src||'')!==s)}srcRefresh();toast(`Removed ${s||'unsourced entries'} (${n}). Characters keep what they added.`,true);LIBU=gone;setTimeout(()=>{if(LIBU!==gone&&!LIBK.some(kd=>((R.lib||{})[kd]||[]).some(d=>(d.src||'')===s)))pdfDel(s)},6500);break}
  case'exportpack':{const fn='homebrew-pack.json',t=packOut();saveFile(fn,t,'application/json');toast('Saved '+fn,false);break}
  case'scanok':scanOk();break;
  case'cshow':cShow(k);break;
  case'cadd':cAdd(k);break;
  case'cretry':DL.retry();renderComp();break;
  case'csrcsave':{const{k:kd,r}=CRES[+k];const L=(R.lib&&R.lib[kd])||[];const d=L.find(x=>x.n===r.n);const v=$('csrcin').value.trim();if(d){d.src=v;saveMeta();if(kd==='spell')mergeLib()}closeM();renderComp();toast(v?`Source set to ${v}.`:'Source cleared.',false);break}
  case'scanedit':{scanRead();const[kd,i]=k.split(':');scanEdit(kd,+i);break}
  case'lvl':{const d=+b.dataset.d,nl=S.level+d;if(nl<1||nl>20)return;if(ST('lvlPop')){d>0?lvlM(nl):lvlDn(nl);break}
    act(`Level ${nl}`,()=>{if(d<0&&classes()[0].lv<=1&&S.mc.length){const m=S.mc[S.mc.length-1];m.lv--;if(m.lv<1)S.mc.pop()}S.level=nl;lvClamp(nl)});break}
  case'ldok':ldOk();break;
  case'luroll':{const v=1+crypto.getRandomValues(new Uint32Array(1))[0]%((LU&&LU.hd)||S.hd);$('luroll').value=v;luTot();break}
  case'luok':luOk();break;
  case'rbpick':rbPick(k);break;
  case'rblibdel':{const[kd,i]=k.split(':');const d=R.lib[kd].splice(+i,1)[0];saveMeta();rbPick(kd);toast(`Removed ${d.n} from your list. Characters using it keep it.`,false);break}
  case'rbsel':rbEdit(k.startsWith('lib:')?JSON.parse(JSON.stringify(R.lib[b.dataset.kind][+k.slice(4)])):k==='new'?{k:b.dataset.kind,n:'',custom:1,ab:{},sk:[],tl:[],lang:[],eq:[],gp:0,note:[],t:[]}:k==='cur'?JSON.parse(JSON.stringify((b.dataset.kind==='race'?S.raceInfo:S.bgInfo).def)):JSON.parse(JSON.stringify(RBD[+k])));break;
  case'rbfill':{const d=parseRB($('rbpaste').value,RBE.k);if(!d){toast('Nothing recognisable in that text.',false);break}rbRead();const cur=RBE;RBE={...cur,...d,n:d.n||cur.n,custom:1};rbEdit(RBE);toast('Filled in from the pasted text. Check it over.',false);break}
  case'rbtadd':rbRead();RBE.t.push(['','']);rbEdit(RBE);break;
  case'rbtdel':rbRead();RBE.t.splice(+k,1);rbEdit(RBE);break;
  case'rbok':rbOk();break;
  case'insp':act('',()=>S.insp=S.insp?0:1,false);break;
  case'save':act('',()=>{const i=S.saves.indexOf(k);i<0?S.saves.push(k):S.saves.splice(i,1)},false);break;
  case'skill':act('',()=>{S.skills[k]=((S.skills[k]||0)+1)%3},false);break;
  case'ds':act('',()=>{const i=+b.dataset.i;S.ds[k]=S.ds[k]===i+1?i:i+1},false);break;
  case'hpd':{const k=b.dataset.k,d=+b.dataset.d;act('',()=>{S.hp[k]=(S.hp[k]||0)+d},false);break}
  case'hdd':act('',()=>{S.hdUsed-=+b.dataset.d},false);break;
  case'iadd':{const v=$('itemnew').value.trim();if(!v){$('itemnew').focus();break}$('itemnew').value='';addItem({name:v});break}
  case'ipaste':openM(`<h3>Paste item text</h3><p class="note">Paste an item's full text. The first line becomes its name and the rest goes in its details. Weapons also get an attack.</p><textarea id="ittext" style="width:100%;min-height:220px" placeholder="Quarterstaff&#10;Simple Weapon, Melee Weapon&#10;1d6 Bludgeoning&#10;Versatile (1d8)&#10;…"></textarea><div class="row" style="margin-top:8px"><button class="go" data-a="ipasteok">Add item</button></div>`);$('ittext').focus();break;
  case'ipasteok':{const t=$('ittext').value.trim();if(!t){toast('Paste some item text first.',false);break}closeM();addItem(parseItem(t));break}
  case'iinfo':{const t=S.items.find(x=>x.id===k);if(!t)break;const as=S.attacks.filter(x=>t.atk.includes(x.id));openM(`<h3>${esc(t.name)}</h3><p class="note" style="margin:2px 0 8px">Edit the source and tooltip text for this item.</p><label class="note" style="display:block">Source<input data-f="item.${t.id}.src" value="${esc(t.src||'')}" style="width:100%"></label>${as.map(a=>`<p class="note">${esc(a.name)}: ${esc(a.bonus)} to hit, ${esc(a.dmg)}</p>`).join('')}<label class="note" style="display:block;margin-top:8px">Tooltip text<textarea data-f="item.${t.id}.text" style="width:100%;height:240px;min-height:240px">${esc(t.text)}</textarea></label>`);break}
  case'idel':{const t=S.items.find(x=>x.id===k);if(!t)break;const n=S.attacks.filter(x=>t.atk.includes(x.id)).length;act(`Removed ${t.name||'item'}${n?` and its attack${n>1?'s':''}`:''}`,()=>{S.items=S.items.filter(x=>x.id!==k);S.attacks=S.attacks.filter(x=>!t.atk.includes(x.id))});break}
  case'aftog':AFO.has(k)?AFO.delete(k):AFO.add(k);renderAutoFeats();applyEd();break;
  case'fchall':FCA.has(k)?FCA.delete(k):FCA.add(k);renderFeats();break;
  case'fchx':act('',()=>{const a=(S.fch||{})[k];if(a){a.splice(+b.dataset.i,1);if(!a.length)delete S.fch[k]}},false);break;
  case'afhide':act('',()=>{const h=new Set(S.featHide||[]);h.has(k)?h.delete(k):h.add(k);S.featHide=[...h]},false);break;
  case'afcopy':{const r=featAutoRows().find(x=>x.key===k);if(r){act(`${r.n}: the automatic entry is hidden and your own copy is in its place.`,()=>{const id=nid(),rs=S.res.find(x=>x.af===k),c={id,title:r.n,source:r.src,text:r.t,grant:null,from:k};if(rs){c.grant={name:rs.name,mt:'fixed',max:rs.max,ma:0,reset:rs.reset};delete rs.af;rs.feat=id}S.feats.push(c);S.featHide=[...new Set([...(S.featHide||[]),k])];const O=ordNow('feats'),i=O.indexOf('a:'+k);O.splice(i<0?O.length:i+1,0,'f:'+id);S.fOrder=O})}break}
  case'expack':act('',()=>{S.expAck=(S.expAck||0)+1},false);break;
  case'ammouse':case'throw':{const a=S.attacks.find(x=>x.id===k);if(!a)break;const t=b.dataset.a==='throw'?atkItem(a):(S.items.find(x=>x.id===(($('mb').querySelector('[data-ammo]')||{}).value))||(ammoFor(a)||{}).pick);if(!t)break;act('',()=>{useItem(t)},false);toast(t.qty?`${t.name}: ${t.qty} left`:`Out of ${t.name}. It's now marked not carried.`,true);$('mb').innerHTML=`<h3>${esc(a.name||'Attack')}</h3>${howAttack(a)}`;break}
  case'trroll':{const a=trAtkRows().find(x=>x.n===k);if(a){const m=a.atk?mod(a.ab):0;showRoll({title:`${a.n}: damage`,parts:exprParts(a.die+(m?(m>0?'+':'')+m:'')),dmg:true,min:0})}break}
  case'tratk':{const a=trAtkRows().find(x=>x.n===k);if(a)showRoll(d20spec(`${a.n}: attack`,[{label:'Prof. bonus',v:pb()},{label:ABN[a.ab]+' mod',v:mod(a.ab)}],{atk:true}));break}
  case'truse':{const r=S.res.find(x=>x.id===k);if(r&&r.cur>0){act(`${r.name}: ${r.cur-1} left`,()=>{r.cur--},true);const h=$('mb').querySelector('h3');if(h)trPop(h.textContent)}break}
  case'sphide':act('',()=>{const h=new Set(S.spHide||[]);h.has(k)?h.delete(k):h.add(k);S.spHide=[...h]},false);break;
  case'pedit':ui.ed[k]=!ui.ed[k];if(k.startsWith('tx:')&&ui.ed[k]){const bx=b.closest('.box');if(bx.classList.contains('col'))bx.querySelector('.tlb')?.click();setTimeout(()=>bx.querySelector('textarea')?.focus(),0)}if(['abil','saves','skills'].includes(k))render();applyEd();{const pn=b.closest('.pnl');if(pn)ftFit(pn)}if(ui.ed[k]){const f=b.closest('.pnl').querySelector('.eo input:not([type=checkbox]),input.ef');if(k==='items')$('itemnew').focus();}break;
  case'atkadd':act('',()=>S.attacks.push({id:nid(),name:'',bonus:'',dmg:''}),false);break;
  case'atkdel':{const a=S.attacks.find(x=>x.id===k),it=a&&atkItem(a);if(it){if(ST('equip'))act(`Unequipped ${it.name}`,()=>{it.eq=0});else act(`${a.name} hidden`,()=>{a.hid=1})}else act('Attack removed',()=>S.attacks=S.attacks.filter(x=>x.id!==k));break}
  case'atkhide':act('',()=>{const a=S.attacks.find(x=>x.id===k);if(a)a.hid=a.hid?0:1},false);break;
  case'atkcopy':{const a=S.attacks.find(x=>x.id===k);if(a)act(`${a.name}: the weapon's entry is hidden and your own copy is in its place.`,()=>{atkLive(a);const id=nid(),c={id,name:a.name,bonus:a.bonus,dmg:a.dmg,from:a.id};const i=S.attacks.indexOf(a);S.attacks.splice(i+1,0,c);a.hid=1;const O=ordNow('atk'),j=O.indexOf('m:'+a.id);O.splice(j<0?O.length:j+1,0,'m:'+id);S.aOrder=O});break}
  case'rd':act('',()=>{const r=RS();r.cur=Math.max(0,Math.min(r.max,r.cur+ +b.dataset.d))},false);break;
  case'rpip':act('',()=>{const r=RS(),i=+b.dataset.i;r.cur=r.cur===i+1?i:i+1},false);break;
  case'radd':openM(`<h3>New resource</h3><div class="fgrid"><label class="w">Name<input id="ren" placeholder="e.g. Rage, Ki points, Wand charges"></label>${usesFields({mt:'fixed',max:1,reset:'long'})}<label class="w">Description<textarea id="red" placeholder="What it does, how to use it. Shown in its tooltip."></textarea></label></div><div class="row" style="margin-top:10px"><button class="go" data-a="raddok">Add</button></div>`);$('ren').focus();break;
  case'raddok':{const nm=$('ren').value.trim();if(!nm){$('ren').focus();break}const u=readUses(),ds=$('red').value.trim();closeM();act(`Added ${nm}`,()=>{const mx=effMax(u);S.res.push({id:nid(),name:nm,...u,max:mx,cur:mx,desc:ds})});break}
  case'redit':{const r=RS();if(r.feat){fgrantM(r.feat);break}openM(`<h3>Edit ${esc(r.name)}</h3><div class="fgrid"><label class="w">Name<input id="ren" value="${esc(r.name)}"></label>${usesFields(r)}<label class="w">Description<textarea id="red" placeholder="What it does, how to use it.">${esc(r.desc!=null?r.desc:resDesc(r).text)}</textarea></label></div><div class="row" style="margin-top:10px"><button class="go" data-a="reditok" data-k="${r.id}">Save</button></div>`);break}
  case'rinfo':{const r=RS(),d=resDesc(r);openM(`<h3>${esc(r.name)}</h3><p class="note" style="margin:4px 0 10px">${r.cur}/${r.max} left · resets on a ${r.reset==='short'?'short or long':'long'} rest${d.from?' · from your '+esc(d.from):''}</p><div class="desc">${d.text?d.text.split(/\n\s*\n/).map(p=>`<p>${md(p)}</p>`).join(''):'<p class="note">No description yet. Click Edit to add one.</p>'}</div><div class="row"><button data-a="redit" data-k="${r.id}">Edit</button></div>`);break}
  case'reditok':{const nm=$('ren').value.trim(),u=readUses(),ds=$('red').value.trim();act('',()=>{const r=RS();if(nm)r.name=nm;const full=r.cur>=r.max;Object.assign(r,u);r.max=effMax(u);r.cur=full?r.max:Math.min(r.cur,r.max);r.desc=ds},false);closeM();break}
  case'fpaste':openM(`<h3>Paste feature text</h3><p class="note">Paste a feature or trait. The first line becomes the title and source, and the rest becomes the text. You can edit the card afterwards.</p><textarea id="fttext" style="width:100%;min-height:220px" placeholder="Level 1: Druidic PHB'24 p80&#10;&#10;You know Druidic, the secret language of Druids…"></textarea><div class="row" style="margin-top:8px"><button class="go" data-a="fpasteok">Add feature</button></div>`);$('fttext').focus();break;
  case'fpasteok':{const t=$('fttext').value.trim();if(!t){toast('Paste some feature text first.',false);break}const f=parseFeat(tblNorm(t));if(!f.title){toast('The first line should be the trait’s name.',false);break}if(featAdd(f,`Added ${f.title}. Check the title and source.`))closeM();break}
  case'fadd':fcustOpen();break;
  case'fcustok':fcustOk();break;
  case'fcomp':fcOpen();break;
  case'fcadd':fcAdd(k);break;
  case'fcshow':if(FC){FC.x.has(+k)?FC.x.delete(+k):FC.x.add(+k);fcList()}break;
  case'fdel':{const f=S.feats.find(f=>f.id===k);act(`Deleted ${f.title||'feature'}`,()=>{S.feats=S.feats.filter(x=>x.id!==k)});break}
  case'ftog':{const box=b.closest('.ft'),key='feat.'+k+'.text',c=!box.classList.contains('col');box.classList.toggle('col',c);c?COL.add(key):COL.delete(key);try{localStorage.setItem(COLK,JSON.stringify([...COL]))}catch(e){}const ch=box.querySelector('.chev');ch.textContent=c?'▸':'▾';ch.setAttribute('aria-expanded',String(!c));if(!c)fit(box.querySelector('textarea'));break}
  case'fgrant':fgrantM(k);break;
  case'fgrantSuggest':fgrantM(k,true);break;
  case'fgrantok':{const on=$('gon').checked,nm=$('gnm').value.trim(),u=readUses();act(on?'Resource updated':'Resource removed',()=>{const f=S.feats.find(f=>f.id===k);f.grant=on?{name:nm,...u}:null;f.resourceIgnored=!on});closeM();break}
  case'impreplace':{const p=pendImp;pendImp=null;closeM();if(p){if(R.chars[p.c.id])hist.length=0;addChar(p.c,p.msg+' (replaced)',true)}break}
  case'impboth':{const p=pendImp;pendImp=null;closeM();if(p)addChar(p.c,p.msg);break}
  case'rdel':{const r=RS();act(`Removed ${r.name}`,()=>{if(r.af){S.resOff=[...new Set([...(S.resOff||[]),r.af])];S.resOffV=1}S.res=S.res.filter(x=>x.id!==k)});break}
  case'rhide':{const r=RS();if(!r||!r.af)break;act('',()=>{const h=new Set(S.resOff||[]);h.has(r.af)?h.delete(r.af):h.add(r.af);S.resOff=[...h];S.resOffV=1},false);break}
  case'rcopy':{const r=RS();if(!r||!r.af)break;act(`${r.name}: the automatic entry is hidden and your own editable copy is in its place.`,()=>{const key=r.af,d=resDesc(r);r.desc=r.desc||d.text||'';delete r.af;S.resOff=[...new Set([...(S.resOff||[]),key])];S.resOffV=1});break}
  case'spip':{const l=+k,i=+b.dataset.i,n=slotMax()[l-1];act('',()=>{const av=n-S.used[l];S.used[l]=n-(av===i+1?i:i+1)},false);break}
  case'ppip':{const i=+b.dataset.i,n=pact().n;act('',()=>{const av=n-S.pactUsed;S.pactUsed=n-(av===i+1?i:i+1)},false);break}
  case'short':{const n=S.res.filter(r=>r.reset==='short'&&!r.unl&&r.cur<r.max).length,p=pact()&&S.pactUsed>0;act(`Short rest: ${n||p?[n?`${n} resource${n>1?'s':''}`:'',p?'pact slots':''].filter(Boolean).join(' and ')+' restored':'nothing to restore'}`,()=>{S.res.forEach(r=>{if(r.reset==='short')r.cur=r.max});S.pactUsed=0})}break;
  case'long':act('Long rest: HP, spell slots, all resources and half your hit dice restored'+(ST('condAuto')&&S.exh>0?'. 1 exhaustion level removed':''),()=>{if(ST('condAuto')&&S.exh>0)S.exh--;S.res.forEach(r=>r.cur=r.max);S.used=[0,0,0,0,0,0,0,0,0,0];S.pactUsed=0;S.hp.cur=S.hp.max;S.hp.temp=0;S.ds={s:0,f:0};S.hdUsed=Math.max(0,S.hdUsed-Math.max(1,Math.floor(S.level/2)))});break;
  case'undo':if(LIBU){const g=LIBU;LIBU=null;R.lib=R.lib||{};for(const kd of LIBK)for(const d of g[kd]||[])libPut(d,1);srcRefresh();$('toast').hidden=true;toast('Restored',false);break}if(hist.length){fut.push(JSON.stringify(S));restore(hist.pop());$('toast').hidden=true;toast('Undone',false)}break;
  case'redo':if(fut.length){hist.push(JSON.stringify(S));restore(fut.pop());toast('Redone',false)}break;
  case'undocast':if(hist.length){fut.push(JSON.stringify(S));restore(hist.pop());toast('Slot refunded',false);closeM()}break;
  case'cast':castPanel(k);break;
  case'cdel':act('',()=>{if(k==='@conc')S.conc=null;else S.cond=(S.cond||[]).filter(x=>x!==k)});break;
  case'spduex':act('',()=>{S.spDue=null});break;
  case'tblroll':tblRoll(k,b.dataset.i);break;
  case'tbledit':tblEdit(k);break;
  case'tblshow':tblShow(k,b.dataset.src);break;
  case'tblx':tblX();break;
  case'clstbl':{const c=k||S.cls,sub=k?b.dataset.sub:S.sub;lvlData().then(()=>clsShow(c,sub));break}
  case'tblpdf':tblView(k,b.dataset.src,b.dataset.pg);break;
  case'tbvmv':if(TBV){TBV.p=Math.max(1,Math.min(TBV.doc.numPages,TBV.p+ +k));tbvDraw()}break;
  case'tblsave':{const T=tblParse($('tbtx').value),n=($('tbnm').value||'').trim()||TBV.name;if(!T||!T.r.length){toast('Add at least a header line and one row.',false);break}libPut({k:'table',n,src:TBV.book||'',h:T.h,r:T.r,pg:TBV.p||undefined});closeM();render();toast(`Saved the ${n} table.`,false);break}
  case'fxdel':act('',()=>fxDel(k));break;
  case'fxedit':fxEdit(k);break;
  case'fxok':{const g=i=>($('fxe-'+i)||{}).value.trim(),n=g('n');if(!n){$('fxe-n').focus();break}const e={};for(const q of['acSet','acMin','ac','spd','spdX','hpmax']){const v=parseFloat(g(q));if(v)e[q]=v}for(const q of['atk','sv','thp'])if(g(q))e[q]=g(q).replace(/^\+/,'');if(g('note'))e.note=g('note');const co=g('co');let m='';act('',()=>{const f=k&&(S.fx||[]).find(x=>x.id===k);if(f){const d=(+e.hpmax||0)-(f.hp||0);if(d){S.hp.max=(+S.hp.max||0)+d;S.hp.cur=Math.min((+S.hp.cur||0)+Math.max(d,0),S.hp.max)}f.n=n;f.e=e;f.co=co;f.hp=+e.hpmax||0}else m=fxAdd(n,e,co);S.fxSaved=(S.fxSaved||[]).filter(x=>x.n!==n).concat({n,e,co})});closeM();if(m)toast(n+':'+m,true);break}
  case'cpfxgo':{const sp=spell(k),L=parseInt(($('cpl')||{}).value,10)||sp.l||1,e=spFx(sp,L);if(!e)break;let m='';act('',()=>{if(fxCo(sp)){m=concMsg(sp);concSet(sp)}m=fxAdd(sp.n,e,fxCo(sp))+m});toast(`${sp.n} added to your conditions.`+m,true);break}
  case'cpspend':{const sp=spell(k),L=Math.max(sp.l,Math.min(9,parseInt($('cpl').value,10)||sp.l)),pact_=!!b.dataset.p;const fxo=$('cpfx')&&$('cpfx').checked?spFx(sp,L):null;let fxm='';act(`Cast ${sp.n} with a ${ORD[L]}-level ${pact_?'pact ':''}slot.`+concMsg(sp),()=>{if(pact_)S.pactUsed++;else S.used[L]++;concSet(sp);if(fxo)fxm=' Added to your conditions.'+fxAdd(sp.n,fxo,fxCo(sp))});if(fxm)toast(`Cast ${sp.n} with a ${ORD[L]}-level ${pact_?'pact ':''}slot.`+fxm,true);castPanel(sp.n);$('cpl').value=L;$('cpl').dispatchEvent(new Event('input',{bubbles:true}));break}
  case'castAt':doCast(spell(k),+b.dataset.s,b.dataset.r?'ritual':b.dataset.p?'pact':b.dataset.x?'free':'slot');break;
  case'info':info(k);break;
  case'rclose':$('rov').hidden=true;break;
  case'ragain':if(lastRoll)showRoll(Object.assign({},lastRoll,{crit:false}));break;
  case'rcrit':if(lastRoll)showRoll(Object.assign({},lastRoll,{crit:true,title:lastRoll.title.replace(/^(Critical: )?/,'Critical: ')}));break;
  case'rollsp':{const sp=spell(k),r=b.dataset.r,L=$('cpl')?Math.max(sp.l,Math.min(9,parseInt($('cpl').value,10)||sp.l)):(sp.l||1);if(r==='atk')withAb(sp,()=>showRoll(d20spec(`${sp.n}: spell attack`,[{label:'Proficiency',v:pb()},{label:`${ABN[cab()]} mod`,v:cmod()}],{atk:true})));else{const x=rollsAt(sp,L)[+r.slice(1)];if(x)showRoll({title:`${sp.n}: ${/heal/i.test(x.label)?'healing':(x.short?x.short+' damage':'damage')}`,parts:exprParts(x.expr,`${ABN[cab()]} mod`),dmg:!/heal/i.test(x.label),min:0})}break}
  case'atkauto':act('',()=>{const a=S.attacks.find(x=>x.id===k);if(a){a.auto=1;atkLive(a)}},false);break;
  case'rollatk':{const a=S.attacks.find(x=>x.id===k);if(!a)break;if(b.dataset.r==='atk'){const am=ammoFor(a),sel=$('mb').querySelector('[data-ammo]'),at=sel&&S.items.find(x=>x.id===sel.value)||(am&&am.pick);let used='';if(am&&at){act('',()=>useItem(at),false);used=at}const ti=a.thr&&thrOK(a)&&atkItem(a);if(ti&&!ti.off){act('',()=>useItem(ti),false);used=used||ti}if(used)setTimeout(()=>{if(document.querySelector('#mb .rl'))$('mb').innerHTML=`<h3>${esc(a.name||'Attack')}</h3>${howAttack(a)}`},0);const v=parseInt(String(a.bonus).replace('−','-'),10)||0;showRoll(d20spec(`${a.name}: attack`,[{label:'Attack bonus',v}],{atk:true}))}else{const m=String(a.dmg).match(/^[\dd\s+\-−]+/);const P=exprParts(m?m[0]:a.dmg);for(const x of xdList(a).filter(x=>x.on))P.push(...exprParts('+'+x.expr,x.label).map(p=>p.d?{...p,label:`${p.label} ${x.label}`}:p));const sv=savageDie(a,P);showRoll({title:`${a.name}: damage`,parts:P,dmg:true,min:0,...(sv?{sav:sv}:{})})}break}
  case'close':RESTOREBACKUP=null;closeM();break;
  case'custom':customForm(null);break;
  case'sadj':{const l=+k,d=+b.dataset.d;act(`${ORD[l]}-level slots ${d>0?'added':'removed'}`,()=>{S.slotAdj[l]=(S.slotAdj[l]||0)+d;const mx=slotMax()[l-1];S.used[l]=Math.min(S.used[l],mx)});break}
  case'padj':{const d=+b.dataset.d;act(`Pact slot ${d>0?'added':'removed'}`,()=>{S.pactAdj=(S.pactAdj||0)+d;S.pactUsed=Math.min(S.pactUsed,pact().n)});break}
  case'cpaste':openM(`<h3>Paste spell text</h3><p class="note">Paste a spell's full text: name, level and school, casting time, range, components, duration and description. The sheet fills in a custom spell form for you to check before saving.</p><textarea id="sptext" style="width:100%;min-height:240px" placeholder="Ice Knife&#10;1st-level conjuration&#10;Casting Time: 1 action&#10;Range: 60 feet&#10;Components: S, M (a drop of water or piece of ice)&#10;Duration: Instantaneous&#10;…"></textarea><div class="row" style="margin-top:8px"><button class="go" data-a="cpasteok">Fill in the form</button></div>`);$('sptext').focus();break;
  case'cpasteok':{const t=$('sptext').value.trim();if(!t){toast('Paste some spell text first.',false);break}const c=parseSpell(t);const ex=S.custom.find(x=>x.n===c.n);customForm(ex?ex.n:null,c);if(ex)toast(`${c.n} already exists. Saving will update it.`,false);break}
  case'rradd':$('rrows').insertAdjacentHTML('beforeend',rollRow({}));cfUpdate($('cform'));break;
  case'rrdel':b.closest('.rrow').remove();break;
  case'cedit':customForm(k);break;
  case'cdel':act(`Deleted ${k}`,()=>{S.custom=S.custom.filter(x=>x.n!==k);S.spells=S.spells.filter(s=>s.n!==k)});closeM();break;
  case'srt':srtGo(b.dataset.l,b.dataset.c);break;
  case'carry':if(Date.now()-prepT<600)break;{let m='';act('',()=>{const t=S.items.find(x=>x.id===k);if(!t)return;const c=itSt(t),n=!ST('equip')?(c?0:1):c===1?(canEq(t)?2:0):c===2?0:1;m=itemState(t,n)});if(m)toast(m,true)}break;
  case'prep':if(Date.now()-prepT<600)break;act('',()=>{const s=S.spells.find(s=>s.n===k);s.p=s.p?0:1},false);break;
  case'sadd':addSpellN(k);hits();if(!$('ov').hidden)info(k);break;
  case'sdel':act(`Removed ${k}`,()=>S.spells=S.spells.filter(s=>s.n!==k));break;
  }});

/* Export onto the official 2014 fillable sheet: the player picks their own copy of Wizards' free sheet (never bundled
   with the app), js/lib/sheetPdf.js fills its fields with a snapshot of the open character, and the filled, still
   editable PDF downloads. The picked sheet is kept on this device so it's only picked once. */
const SHEETK='sheet:wotc2014',SHEETURL='https://www.dndbeyond.com/resources/1779-d-d-character-sheet';
let PDFL=null,SHEETMEM=null;
function loadPdfLib(){return PDFL?Promise.resolve(PDFL):window.PDFLib?Promise.resolve(PDFL=window.PDFLib):new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/pdflib/pdf-lib.min.js';s.onload=()=>{PDFL=window.PDFLib;PDFL?ok(PDFL):no(new Error('pdf-lib missing'))};s.onerror=()=>no(new Error('pdf-lib could not load'));document.head.appendChild(s)})}
async function sheetGet(){if(SHEETMEM)return SHEETMEM;const v=await pdfOp('readonly',st=>st.get(SHEETK));if(v&&v.bytes)SHEETMEM=v;return SHEETMEM}
async function sheetPut(v){SHEETMEM=v;return pdfOp('readwrite',st=>st.put(v,SHEETK))}
function pdfOutMsg(h,bad){const m=$('pdfoutmsg');if(m){m.innerHTML=h;m.className='note'+(bad?' pdfbad':'')}}
async function pdfOutStatus(){const s=await sheetGet(),el=$('pdfoutsheet'),go=$('pdfoutgo');if(!el)return;
  el.innerHTML=s?`<p>Sheet: <b>${esc(s.name||'your 2014 sheet')}</b> <button class="sm2" data-a="pdfoutpick">Pick a different file</button></p>`:`<p><button data-a="pdfoutpick">Choose the sheet PDF…</button></p>`;if(go)go.disabled=!s}
function pdfOutOpen(){
  openM(`<h3>Export to the official 2014 sheet</h3><p>This fills the free 2014 fillable character sheet from Wizards of the Coast with <b>${esc(S.name||'this character')}</b>, as a PDF you can still edit in any PDF app or print for the table. It’s a snapshot: changes made in the PDF don’t come back here.</p>
  <p class="note">The sheet isn’t included with this app. Download it free from Wizards’ D&amp;D Beyond page, <a href="${SHEETURL}" target="_blank" rel="noopener">${SHEETURL}</a>, where it’s called “Fillable Character Sheet” (not the 2024 sheet). Then pick the downloaded file here. You only need to pick it once on this device.</p>
  <div id="pdfoutsheet"><p class="note">Checking for a sheet you picked before…</p></div><p id="pdfoutmsg" class="note" role="status"></p>
  <div class="row"><button class="go" data-a="pdfoutgo" id="pdfoutgo" disabled>Fill and download</button><button data-a="close">Cancel</button></div>`);
  pdfOutStatus()}
async function pdfOutPicked(f){if(!f)return;pdfOutMsg('Checking the PDF…');try{const L=await loadPdfLib(),bytes=new Uint8Array(await f.arrayBuffer()),r=await SheetPdf.inspect(L,bytes);
    if(!r.ok){pdfOutMsg(r.count?`That PDF doesn’t look like the 2014 fillable sheet: it has no fields named ${r.missing.slice(0,4).map(esc).join(', ')}. Pick the “Fillable Character Sheet” from the page above.`:'That PDF has no fillable fields, so it isn’t the 2014 fillable sheet. Pick the “Fillable Character Sheet” from the page above.',true);return}
    const ok=await sheetPut({bytes,name:f.name,at:Date.now()});pdfOutMsg(ok?'Got it. It’s kept on this device for next time.':'Got it. This browser couldn’t keep it, so you’ll pick it again next time.');pdfOutStatus()}catch(e){console.error(e);pdfOutMsg('Couldn’t read that PDF.',true)}}
// a plain snapshot of the open character, as the sheet shows it
async function pdfSnap(){for(let i=0;i<50&&!SP;i++)await new Promise(r=>setTimeout(r,200));try{featAutoRows()}catch(e){}
  const tx=x=>String(x??'').replace(/<[^>]+>/g,'').replace(/\*\*|__/g,'').trim(),sv=x=>sg(x);
  let ac=S.ac,speed=S.speed;try{const r=acEff();if(r)ac=r.v}catch(e){}try{const r=spdEff();if(r)speed=r.v}catch(e){}
  // attacks: weapons and custom rows, then trait attacks, then spells, as the attacks box lists them (hidden ones left out)
  const atks=[];S.attacks.filter(a=>{const t=atkItem(a);if(t&&a.hid)return false;if(!ST('equip'))return true;return!t||(t.eq&&!t.off)}).forEach(a=>atks.push({name:a.name,bonus:a.bonus,dmg:a.dmg}));
  try{for(const r of trAtkRows()){if(r.hid)continue;atks.push({name:r.n,bonus:r.atk?sv(pb()+mod(r.ab)):`DC ${r.dc}${r.save?' '+r.save.toUpperCase():''}`,dmg:`${r.die||''}${r.atk&&mod(r.ab)?(mod(r.ab)>0?'+':'')+mod(r.ab):''}${r.type?' '+r.type:''}`.trim()})}}catch(e){}
  try{for(const r of spAtkRows()){if(r.hid)continue;atks.push({name:r.n,bonus:withAb(r.sp,()=>r.sp.at?sv(atk()):r.sp.dc?`DC ${dc()} ${r.sp.dc}`:''),dmg:r.rs.map(x=>x.expr+(x.short?' '+x.short:'')).join(' / ')})}}catch(e){}
  // features: names on page 1 with what has uses; the full text goes in page 2's additional features
  const feats=[],seen=new Set(),addF=(n,t)=>{n=tx(n);const k=n.toLowerCase();if(!n||seen.has(k))return;seen.add(k);feats.push([n,tx(t)])};
  for(const r of(typeof AFLAST!=='undefined'?AFLAST:[]))if(!r.hid)addF(r.n,r.t);for(const f of S.feats)addF(f.title,f.text);
  const off=new Set(S.resOff||[]),uses=S.res.filter(r=>!(r.af&&off.has(r.af))).map(r=>`${r.name}: ${r.unl?'unlimited':`${r.cur}/${r.max}`}, ${r.reset==='short'?'short':'long'} rest`);
  const features=[feats.map(f=>f[0]).join('\n'),uses.length?'Uses\n'+uses.join('\n'):''].filter(Boolean).join('\n\n');
  const details=feats.filter(f=>f[1]).map(([n,t])=>`${n}. ${t}`).join('\n\n');
  // spells
  const spells=S.spells.map(s=>{const sp=spell(s.n);return{n:s.n,l:sp?+sp.l||0:1,p:!!s.p}}).sort((a,b)=>a.l-b.l||a.n.localeCompare(b.n));
  const mx=slotMax(),pk=pact(),caster=classes().filter(x=>x.prog&&x.prog!=='none');
  const slots=Array.from({length:9},(_,i)=>{const l=i+1,p=pk&&pk.l===l;return{l,total:(mx[i]||0)+(p?pk.n:0),used:(S.used[l]||0)+(p?S.pactUsed||0:0)}}).filter(x=>x.total);
  const cast=spells.length||slots.length?{cls:caster.map(x=>x.cls).join(' / ')||S.cls,ab:ABN[S.castAb],dc:String(dc()),atk:sv(atk())}:null;
  let image=null;try{const id=picsOf()[S.picI],d=id&&await picData(id);if(d&&String(d).startsWith('data:image/')){const type=d.slice(5,d.indexOf(';'));if(/jpe?g|png/.test(type))image={bytes:b64u8(d),type}}}catch(e){}
  return{name:S.name,playerName:S.playerName,classLevel:classes().map(x=>[x.sub,x.cls,x.lv].filter(Boolean).join(' ')).join(' / '),background:S.background,race:S.race,alignment:S.alignment,xp:S.xp,insp:S.insp,pb:sv(pb()),
    ac,init:sv(initV()),speed,hp:{max:S.hp.max,cur:S.hp.cur,temp:S.hp.temp},hdTotal:hdText(),hdLeft:S.level-S.hdUsed,passive:ppV(),ds:S.ds,
    abil:Object.fromEntries(AB.map(a=>[a,{score:S.abil[a],mod:sv(mod(a))}])),saves:Object.fromEntries(AB.map(a=>[a,{v:sv(saveV(a)),prof:S.saves.includes(a)}])),skills:SK.map(([n,a])=>({n,v:sv(skillV(n,a)),prof:!!S.skills[n]})),
    attacks:atks,atkNotes:S.atkNotes,coins:S.coins,profLang:S.profLang,equipment:[...S.items.map(t=>`${t.name}${(+t.qty||1)>1?' x'+t.qty:''}`),S.equipment].filter(x=>String(x||'').trim()).join('\n'),
    features,traits:S.traits,ideals:S.ideals,bonds:S.bonds,flaws:S.flaws,age:S.age,height:S.height,weight:S.weight,eyes:S.eyes,skin:S.skin,hair:S.hair,allies:S.allies,backstory:S.backstory,
    addFeatures:[S.addFeatures,details].filter(x=>String(x||'').trim()).join('\n\n'),treasure:S.treasure,cast,slots,spells,image}}
async function pdfOutGo(){const go=$('pdfoutgo');if(go)go.disabled=true;pdfOutMsg('Filling the sheet…');
  try{const s=await sheetGet();if(!s){pdfOutMsg('Pick the sheet PDF first.',true);return}const L=await loadPdfLib(),d=await pdfSnap(),r=await SheetPdf.fill(L,s.bytes,d);
    const fn=((S.name||'character').replace(/[^\w\- ]+/g,'').trim().replace(/\s+/g,'-')||'character')+'-2014-sheet.pdf';saveFile(fn,r.bytes,'application/pdf');closeM();
    toast(`Saved ${fn}${r.overflow.length?`. ${r.overflow.length} spell${r.overflow.length===1?'':'s'} didn’t fit on the spell page, so ${r.overflow.length===1?'it’s':'they’re'} listed on page 2`:''}`,false)}
  catch(e){console.error(e);pdfOutMsg(e&&e.code==='notSheet'?`The saved sheet doesn’t look like the 2014 fillable sheet (no ${e.missing.slice(0,3).map(esc).join(', ')}). Pick it again.`:'Couldn’t fill the sheet. Try picking the PDF again.',true)}finally{if($('pdfoutgo'))$('pdfoutgo').disabled=false}}
$('fsheet').addEventListener('change',e=>{const f=e.target.files[0];e.target.value='';pdfOutPicked(f)});

/* ---------- Compendium tab ---------- */
let CQ={q:'',k:'all',src:'all'},CRES=[];
// type and source filters: dropdowns of checkboxes ('all' = everything ticked)
const CKN={monster:'Monsters',spell:'Spells',item:'Equipment',magicitem:'Magic items',feat:'Feats',condition:'Conditions',race:'Races & species',bg:'Backgrounds',class:'Classes',subclass:'Subclasses',table:'Tables'};
function cfOpts(w){if(w==='ck')return Object.entries(CKN);const L=R.lib||{},all=Object.values(L).flat(),srcs=[...new Set(all.map(d=>d&&d.src).filter(Boolean))].sort();return[['2014','SRD 5.1 (2014)'],['2024','SRD 5.2 (2024)'],...srcs.map(x=>['own:'+x,x]),...(all.some(d=>d&&!d.src)?[['own:','No source']]:[])]}
function cfRender(){for(const w of['ck','cs']){const o=cfOpts(w),key=w==='ck'?'k':'src';let cur=CQ[key];if(typeof cur==='string'&&cur!=='all')cur=cur==='own'?o.map(x=>x[0]).filter(v=>v.startsWith('own:')):[cur];if(Array.isArray(cur)){cur=cur.filter(v=>o.some(x=>x[0]===v));if(cur.length===o.length)cur='all'}if(cur!==CQ[key])CQ={...CQ,[key]:cur};const on=v=>cur==='all'||cur.includes(v);
    const p=$(w+'p');if(p)p.innerHTML=`<label class="cfa"><input type="checkbox" data-cfall="${w}"${cur==='all'?' checked':''}> <b>${w==='ck'?'Everything':'All sources'}</b></label>`+o.map(([v,t],i)=>`${w==='cs'&&v.startsWith('own:')&&i&&!o[i-1][0].startsWith('own:')?'<hr class="cfsep">':''}<label><input type="checkbox" data-cf="${w}" value="${esc(v)}"${on(v)?' checked':''}> ${esc(t)}</label>`).join('');
    const n=cur==='all'?o.length:cur.length,lab=cur==='all'?(w==='ck'?'Everything':'All'):n===0?'None':n<=2?cur.map(v=>(o.find(x=>x[0]===v)||[,v])[1].replace(/^Homebrew · /,'')).join(', '):`${n} selected`;
    const b=$(w+'b');if(b)b.textContent=`${w==='ck'?'Type':'Source'}: ${lab} ▾`}}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset)return;const w=t.dataset.cf||t.dataset.cfall;if(!w||!(w==='ck'||w==='cs'))return;const key=w==='ck'?'k':'src',o=cfOpts(w);
  let v;if(t.dataset.cfall)v=t.checked?'all':[];else{v=[...document.querySelectorAll(`[data-cf="${w}"]`)].filter(x=>x.checked).map(x=>x.value);if(v.length===o.length)v='all'}
  CQ={...CQ,[key]:v};cfRender();renderComp()});
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.cf'))return;document.querySelectorAll('.cfp').forEach(p=>{if(!p.hidden){p.hidden=true;const b=p.previousElementSibling;if(b)b.setAttribute('aria-expanded','false')}})});
const SRCN=r=>r.own||r.lib||r.custom?'Homebrew'+(r.src?' · '+r.src:''):r.v===2024?'SRD 5.2 · 2024':'SRD 5.1 · 2014';
const CRF=c=>c==null?'—':({0.125:'1/8',0.25:'1/4',0.5:'1/2'}[c]||c);
const CSUM={spell:r=>`${r.l?ORD[r.l]+' level':'Cantrip'} ${(r.sc||'').toLowerCase()}`,monster:r=>`CR ${CRF(r.cr)} ${r.ty||''}`,item:r=>[r.cat,r.cost,r.wt?r.wt+' lb':''].filter(Boolean).join(' · '),magicitem:r=>[r.rar,r.att?'attunement':''].filter(Boolean).join(' · '),feat:r=>r.pre?'Prereq: '+r.pre:'',condition:()=>'',race:r=>Object.entries(r.ab||{}).map(([a,n])=>`+${n} ${a.toUpperCase()}`).join(' '),bg:r=>(r.sk||[]).join(', '),class:r=>r.own||r.custom?clsSum(r):`d${r.hd} hit die`,subclass:r=>subSum(r)};
// homebrew entry editor fields (compendium popup): every field of a homebrew spell, item, magic item or feat is editable
var RARS=['Common','Uncommon','Rare','Very rare','Legendary','Artifact'];
var CEDF={spell:[['n','Name'],['l','Level','lvl'],['sc','School','sch'],['ct','Casting time','dl',()=>CTS],['r','Range','dl',()=>RANGES],['ae','Area','t','e.g. 20-ft cone'],['c','Components','cmp'],['m','Material','t','e.g. a drop of water'],['du','Duration','dl',()=>DURS],['co','Concentration','chk'],['ri','Ritual','chk'],['cl','Classes','list','e.g. Wizard, Sorcerer'],['h','At higher levels','ta']],
  item:[['n','Name'],['cat','Category','t','e.g. Martial Melee'],['cost','Cost','t','e.g. 15 gp'],['wt','Weight (lb)','num'],['dmg','Damage','t','e.g. 1d8'],['dt','Damage type','t','e.g. slashing'],['two','Two-handed','t','e.g. 1d10'],['acs','Armor class','t','e.g. 11 + Dex modifier'],['pr','Properties','t','e.g. Finesse, Light']],
  magicitem:[['n','Name'],['cat','Category','t','e.g. Wondrous item'],['rar','Rarity','dl',()=>RARS],['att','Requires attunement','chk']],
  feat:[['n','Name'],['pre','Prerequisite','t','e.g. STR 13'],['ty','Category','t','e.g. Origin']]};
function cEdHTML(k,r){const F=CEDF[k];if(!F)return'';const id=f=>`id="cf_${f}" data-cf="${f}"`;
  return`<div id="cedf">${F.map(([f,lab,ty,x])=>{const v=r[f],sv=v==null?'':String(v);
    if(ty==='chk')return`<label class="rbr"><input type="checkbox" ${id(f)}${v&&v!=='0'?' checked':''}> ${lab}</label>`;
    if(ty==='cmp')return`<div class="rbr"><b>${lab}</b>${['V','S','M'].map(c=>`<label class="row" style="gap:4px"><input type="checkbox" data-cf="c:${c}" id="cf_c${c}"${sv.toUpperCase().includes(c)?' checked':''}> ${({V:'Verbal',S:'Somatic',M:'Material'})[c]}</label>`).join('')}</div>`;
    let inp;if(ty==='lvl')inp=`<select ${id(f)} style="width:auto">${ORD.map((o,i)=>`<option value="${i}"${i==(+v||0)?' selected':''}>${i?o+' level':'Cantrip'}</option>`).join('')}</select>`;
    else if(ty==='sch'){const L=SCHOOLS.slice();const cur=L.find(s=>s.toLowerCase()===sv.toLowerCase());if(sv&&!cur)L.push(sv);inp=`<select ${id(f)} style="width:auto"><option value=""${sv?'':' selected'}>None</option>${L.map(s=>`<option${s===(cur||sv)?' selected':''}>${esc(s)}</option>`).join('')}</select>`}
    else if(ty==='ta')inp=`<textarea ${id(f)} rows="2" style="flex:1 1 100%">${esc(sv)}</textarea>`;
    else if(ty==='num')inp=`<input type="number" min="0" step="any" ${id(f)} value="${esc(sv)}" style="width:110px">`;
    else if(ty==='dl')inp=`<input ${id(f)} value="${esc(sv)}" list="cfl_${f}"><datalist id="cfl_${f}">${x().map(o=>`<option value="${esc(o)}">`).join('')}</datalist>`;
    else inp=`<input ${id(f)} value="${esc(ty==='list'&&Array.isArray(v)?v.join(', '):sv)}"${f==='n'?' required':''}${x?` placeholder="${esc(x)}"`:''}>`;
    return`<div class="rbr"><b>${lab}</b>${inp}</div>`}).join('')}</div>`}
// read the form (V: field → string or boolean) into a patch; '' means "remove the field"
function cEdRead(k,V){const F=CEDF[k];if(!F)return{};const o={},S2=x=>String(x==null?'':x).trim();
  for(const[f,,ty]of F){if(ty==='cmp'){o.c=['V','S','M'].filter(c=>V['c:'+c]).join('');continue}const v=V[f];
    if(ty==='chk')o[f]=f==='att'?!!v:(v?1:0);else if(ty==='lvl')o[f]=Math.max(0,Math.min(9,parseInt(v,10)||0));else if(ty==='num'){const n=parseFloat(v);o[f]=isFinite(n)&&n>0?n:0}
    else if(ty==='list')o[f]=S2(v).split(/\s*,\s*/).filter(Boolean);else o[f]=S2(v)}
  if(k==='spell'&&!o.c.includes('M'))o.m='';return o}
function cEdApply(d,k,V){const p=cEdRead(k,V);for(const f in p){if(p[f]===''&&!['n','sc','ct','r','c','m','du'].includes(f))delete d[f];else d[f]=p[f]}return d}
function cEdVals(){const V={};document.querySelectorAll('#cedf [data-cf]').forEach(e=>{V[e.dataset.cf]=e.type==='checkbox'?e.checked:e.value});return V}
// a renamed or changed homebrew spell flows into characters that use it: their stored copy and their spell list
var CSPF=['n','l','sc','ct','r','ae','c','m','du','co','ri','cl','h','d','src','pg'];
function cSpSync(chars,old,d){let cnt=0;for(const ch of chars){let hit=0;for(const s of ch.spells||[])if(s.n===old){s.n=d.n;hit=1}
    for(const c of ch.custom||[])if(c.n===old){for(const f of CSPF){if(d[f]==null)delete c[f];else c[f]=Array.isArray(d[f])?d[f].slice():d[f]}hit=1}
    if(hit){cnt++;ch.savedAt=Date.now()}}return cnt}
// save a homebrew compendium entry from the popup: all fields, source, description. on = its name when the popup opened
function cSave(k,r,on){const L=(R.lib&&R.lib[k])||[],d0=L.find(x=>x.n===on),dfl=k==='spell'?'d':'text';const V=$('cedf')?cEdVals():null;
  const d=JSON.parse(JSON.stringify(d0||{...r,k}));delete d.own;delete d.lib;delete d._on;delete d._new;if(V)cEdApply(d,k,V);d.k=k;
  if(!d.n){toast('Give it a name first.',false);return false}
  if(d.n!==on&&L.some(x=>x!==d0&&x.n.toLowerCase()===d.n.toLowerCase())){toast(`There's already a homebrew entry called ${d.n}.`,false);return false}
  d.src=$('csrcin')?$('csrcin').value.trim():d.src||'';if($('cdesc'))d[dfl]=tblNorm($('cdesc').value);d._t=Date.now();
  if(d0){const j=L.indexOf(d0);L[j]={...d,custom:1};saveMeta()}else libPut(d);
  let nc=0;if(k==='spell'){mergeLib();nc=cSpSync(Object.values(R.chars||{}),on,d);if(nc)persist();try{renderSpells()}catch(e){}try{render()}catch(e){}}
  closeM();renderComp();toast(`Saved ${d.n}.`+(nc?` Updated ${nc} character${nc>1?'s':''} using it.`:''),false)}
async function renderComp(){const box=$('cres');if(!box)return;cfRender();box.innerHTML='<p class="note">Loading…</p>';const want=CQ;
  CRES=(Array.isArray(CQ.k)&&!CQ.k.length)||(Array.isArray(CQ.src)&&!CQ.src.length)?[]:await DL.query(CQ.k,{q:CQ.q,src:CQ.src,limit:CQ.q?200:120});if(want!==CQ)return;
  box.innerHTML=CRES.length?CRES.map(({k,r},i)=>`<div class="hit"><button class="lnk nm" data-a="cshow" data-k="${i}">${esc(r.n)}</button><span class="tag">${esc(DL.KINDS[k]||k)}</span><span class="note">${esc((CSUM[k]||(()=>''))(r))}</span><span class="tag ${r.own||r.lib||r.custom?'':r.v===2024?'v24':'v14'}">${SRCN(r)}</span></div>`).join('')+(CRES.length>=(CQ.q?200:120)?'<p class="note">Showing the first results. Type to narrow it down.</p>':''):'<p class="note">Nothing matches.</p>';
  const s=DL.status(),bad=Object.entries(s.datasets).filter(([,v])=>/unavailable|missing|offline/.test(v));
  $('cstat').innerHTML=`${s.manifest?`SRD data from ${esc(s.manifest.source)}, synced ${esc(String(s.manifest.version).replace(/^(\d{4})(\d\d)(\d\d).*/,'$1-$2-$3'))}.`:''} ${bad.length?bad.map(([k,v])=>`${esc(DL.KINDS[k])}: ${esc(v)}`).join(' · ')+' <button class="sm2" data-a="cretry">Retry</button>':''}`}
function monBlock(m){const md=x=>Math.floor((x-10)/2),L=(t,a)=>a&&a.length?`<h4 class="luh">${t}</h4>`+a.map(([n,d])=>`<p><b>${esc(n)}.</b> ${rtLink(d)}</p>`).join(''):'';const row=(k,v)=>v?`<div><b>${k}</b> ${esc(String(v))}</div>`:'';
  return`<p class="note" style="margin:2px 0 8px">${esc([m.sz,m.ty].filter(Boolean).join(' '))}${m.al?', '+esc(m.al):''}</p>${row('Armor Class',m.ac+(m.acn?` (${m.acn})`:''))}${row('Hit Points',m.hp+(m.hd?` (${m.hd})`:''))}${row('Speed',m.sp)}
  <div class="mab">${['STR','DEX','CON','INT','WIS','CHA'].map((a,i)=>`<div><b>${a}</b>${m.ab[i]} (${sg(md(m.ab[i]))})</div>`).join('')}</div>
  ${row('Saving Throws',m.sv)}${row('Skills',m.sk)}${row('Damage Vulnerabilities',m.vul)}${row('Damage Resistances',m.res)}${row('Damage Immunities',m.imm)}${row('Condition Immunities',m.cim)}${row('Senses',m.sen)}${row('Languages',m.lang)}${row('Challenge',m.cr!=null?CRF(m.cr)+(m.xp?` (${m.xp} XP)`:''):'')}
  ${L('Traits',m.tr)}${L('Actions',m.act)}${L('Bonus Actions',m.bon)}${L('Reactions',m.rea)}${L('Legendary Actions',m.leg)}`}
function cShow(i){cShow0(i);try{bookBtn(CRES[+i])}catch(e){}try{rimBtn(+i)}catch(e){}}
document.addEventListener('change',e=>{if(e.target.id==='rimk')rimType(e.target.value)});
document.addEventListener('input',e=>{const a=e.target;if(a&&a.id==='cdesc'){if(a.value.includes('\t')){const v=tblNorm(a.value);if(v!==a.value)a.value=v}const b=$('ctbl');if(b)b.innerHTML=tblFor('',a.value,'')}});
document.addEventListener('paste',e=>{const a=e.target;if(a&&a.id==='rimt'&&a.dataset.auto&&!a.value.trim()){delete a.dataset.auto;rimPrep().then(()=>reimp(a.value))}},true);
var RIM=null,RIMK=['race','bg','spell','item','magicitem','feat','class','subclass'];
function rimHTML(){return `<button class="sm2 go" id="rimfx" hidden style="margin-left:4px" data-a="rimfix" title="Find this entry on the book page, read it, check it and re-import it">Fix from book</button><button class="sm2" id="rimcb" style="margin-left:4px" data-a="rimclip" title="Rebuild this entry from the text you copied (Select text → Check → Copy works well)">Import from clipboard</button><button class="sm2" id="rimb" style="margin-left:4px" data-a="rimopen" title="Paste text to rebuild this entry from">Paste text</button><div id="rimbox" hidden><textarea id="rimt" rows="6" placeholder="Paste the entry’s text here, or open the book page and use Select text" aria-label="Text to re-import"></textarea><div class="row" style="gap:6px;margin-top:6px"><button class="sm2" data-a="rimchk" title="Fix obvious misreads and stray line breaks">Check</button><button class="sm2 go" data-a="rimgo">Re-import</button></div></div>`}
function clsRe(x,F){const keep={};for(const L in x.lv||{}){const e=x.lv[L],o={};if((e.sp||[]).length)o.sp=e.sp;if(e.c!=null)o.c=e.c;if(e.k!=null)o.k=e.k;if(Object.keys(o).length)keep[L]=o}x.lv={};for(const L in keep)x.lv[L]={f:[],...keep[L]};for(const f of F)(x.lv[f.L]=x.lv[f.L]||{f:[]}).f.push([f.n,f.t]);return x}
function rimBtn(i){RIM=null;const x=CRES[i];if(!x)return;const r=x.r;if(!(r.own||r.lib||r.custom)||!RIMK.includes(x.k))return;RIM={i,k:x.k,n:r.n,on:()=>!$('ov').hidden&&!!RIM};const h=$('mb').querySelector('h3');if(!h||$('rimb'))return;h.insertAdjacentHTML('afterend',rimHTML()+`<div class="rbr" style="margin-top:6px"><b>Type</b><select id="rimk" style="width:auto" aria-label="Type">${Object.entries(KINDN).map(([v,l])=>`<option value="${v}"${v===x.k?' selected':''}>${l}</option>`).join('')}</select></div>`)}
// subclass text → features [{L,n,t}]: headings are short lines without a full stop; level from "at 3rd level"
var KINDN={race:'Race',bg:'Background',class:'Class',subclass:'Subclass',spell:'Spell',item:'Item',magicitem:'Magic item',feat:'Feat'};
function kindConv(x,ok,nk){const fe=o=>{if(o.lv){const f=[];for(const L of Object.keys(o.lv).map(Number).sort((a,b)=>a-b))for(const[n,t]of o.lv[L].f||[])f.push([n,t,L]);return f}return(o.t||[]).map(([n,t])=>[n,t])};
  const F=['race','bg','class','subclass'].includes(ok)?fe(x):[],tx=ok==='spell'?x.d||'':['item','magicitem','feat'].includes(ok)?x.text||'':[x.desc||'',...F.map(f=>f[0]+'. '+f[1])].filter(Boolean).join('\n\n');
  const keep={n:x.n,src:x.src,...(x.pg?{pg:x.pg}:{}),k:nk};const desc=F.length?x.desc:(x.desc||tx);let y;
  if(['race','bg'].includes(ok)&&['race','bg'].includes(nk))y={...x};
  else if(['class','subclass'].includes(ok)&&['class','subclass'].includes(nk)){y=nk==='class'?{hd:8,sv:[],prog:'none',ab:'',prep:'',prof:'',lv:{}}:{cls:'',lv:{}};for(const L in x.lv||{})if((x.lv[L].f||[]).length)y.lv[L]={f:x.lv[L].f};if(x.desc)y.desc=x.desc}
  else if(nk==='race'||nk==='bg')y={ab:{},sk:[],tl:[],lang:[],note:[],t:F.map(f=>[f[0],f[1]]),...(nk==='bg'?{eq:[],gp:0}:{}),...(desc?{desc}:{})};
  else if(nk==='class'||nk==='subclass'){const L0=nk==='class'?1:3,lv={};for(const f of F){const L=f[2]||L0;(lv[L]=lv[L]||{f:[]}).f.push([f[0],f[1]])}y={...(nk==='class'?{hd:8,sv:[],prog:'none',ab:'',prep:'',prof:''}:{cls:''}),lv,...(desc?{desc}:{})}}
  else if(nk==='spell')y={l:1,sc:'',ct:'',r:'',c:'',du:'',d:tx};
  else y={text:tx};
  return Object.assign(y,keep)}
function rimType(nk){if(!RIM||nk===RIM.k)return;const{i,k:ok,n:on}=RIM;let x;
  if(CE&&$('cen'))x=JSON.parse(JSON.stringify(ceRead()));else if(RBE&&$('rbn'))x=JSON.parse(JSON.stringify(rbRead()));else{x=JSON.parse(JSON.stringify(CRES[i].r));x.src=$('csrcin')?$('csrcin').value.trim():x.src;if($('cedf'))cEdApply(x,ok,cEdVals());if($('cdesc'))x[ok==='spell'?'d':'text']=$('cdesc').value}
  const nw=!!(CRES[i]&&CRES[i].r._new);delete x.on;delete x.own;delete x._new;const y=kindConv(x,ok,nk);CRES[i]={k:nk,r:{...y,own:1,custom:1,...(nw?{_new:1}:{})}};cShow(i);
  const s0=SF&&SF.save;SF={el:SF?SF.el:'cen',save:()=>{const r0=s0&&s0();if(r0===false||!$('ov').hidden)return r0;const O=(R.lib&&R.lib[ok])||[];const j=nw?-1:O.findIndex(e=>e.n===on);if(j>=0){O.splice(j,1);saveMeta();try{mergeLib()}catch(e){}renderComp()}return r0}};sfShow();toast(`Changed to ${KINDN[nk]}. Check it, then Save changes.`,false)}
function rimPrep(){return impLoad().then(()=>WORDS.load()).catch(()=>{})}
function rimSet(o,v){return v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)}
function reimp(t){if(typeof scanCur==='function'&&scanCur()){if((t||'').trim())pgReplace(t.trim());return}if(!RIM||!(t=(t||'').trim())){toast('Paste or select some text first.',false);return}const {i,k,n}=RIM;t=tblNorm(t);
  if(k==='subclass'||k==='class'){const F=subParse(t,n);if(!F.length&&!F.name&&!F.desc){toast('Couldn’t find a name or any features in that text.',false);return}ceRead();const x=F.length?clsRe(CE.d,F):CE.d,ctx=CE.ctx,keep=SF;if(F.name)x.n=F.name;if(F.desc)x.desc=F.desc;clsEdit(x,ctx);SF=keep;if(SF)sfShow();rimBtn(i);toast(F.length?`Re-imported ${F.length} feature${F.length>1?'s':''}. Check them, then Save changes.`:`Updated the name and description. No features in that text, so they’re unchanged.`,false);return}
  if(k==='race'||k==='bg'){const p=parseRB(t,k);if(!p){toast('Couldn’t read that text.',false);return}const cur=rbRead(),keep=SF,pn=(p.n||'').replace(/\s+(traits|features)$/i,'').trim(),m={...p,n:pn&&pn.length<40?(pn===pn.toUpperCase()?pn.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()):pn):cur.n,src:cur.src,pg:cur.pg,k};rbEdit(m);SF=keep;if(SF)sfShow();rimBtn(i);toast('Re-imported. Check it, then Save changes.',false);return}
  const L=(R.lib&&R.lib[k])||[],d=CRES[i]&&CRES[i].r._new?CRES[i].r:L.find(e=>e.n===n);if(!d){toast('Couldn’t find that entry.',false);return}let p={};
  if(k==='spell')p=parseSpell(t)||{};
  else if(k==='feat'){let T=t.split('\n');if(T[0].trim().toLowerCase().replace(/[^a-z]/g,'')===n.toLowerCase().replace(/[^a-z]/g,''))T.shift();T=T.join('\n').trim();const pm=T.match(/^Prerequisites?:\s*(.+)\n?/i);p={text:pm?T.slice(pm[0].length).trim():T};if(pm)p.pre=pm[1].trim()}
  else{let T=t.split('\n');if(T[0].trim().toLowerCase()===n.toLowerCase())T.shift();const q=k==='item'?(parseItem(t)||{}):{};p={text:T.join('\n').trim()};for(const f of['cost','wt'])if(q[f])p[f]=q[f]}
  const d2=JSON.parse(JSON.stringify(d));for(const f in p)if(f!=='n'&&f!=='src'&&rimSet(f,p[f]))d2[f]=p[f];{const nn=k==='spell'?p.n:t.split('\n').map(x=>x.trim()).find(Boolean);if(nn&&nn.length<40&&!/[.:]$/.test(nn))d2.n=nn===nn.toUpperCase()?nn.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/ (Of|The|And|A|An|To|In|On)\b/g,w=>w.toLowerCase()):nn}
  const x=CRES[i];CRES[i]={k,r:{...x.r,...d2,_on:n}};cShow(i);sfShow();toast('Re-imported. Check it, then Save changes.',false)}
function bookBtn(x){if(!x)return;const r=x.r;if(!(r.own||r.lib||r.custom)||!r.src)return;pdfOp('readonly',st=>st.getKey('pdf:'+r.src)).then(v=>{if(!v)return;const h=$('mb')&&$('mb').querySelector('h3');if(!h||$('bkpgb'))return;if($('rimfx'))$('rimfx').hidden=false;h.insertAdjacentHTML('afterend',`<button class="sm2" id="bkpgb" data-a="bkpg" data-k="${r.pg||1}" data-src="${esc(r.src)}" title="Show the book page beside this entry">${r.pg?'Book page '+r.pg:'Open the book'}</button>`)})}
async function bookSide(book,p){const v=await pdfGet(book);if(!v||!v.bytes){toast('That book’s PDF isn’t saved on this device.',false);return}await impLoad();BKV={book,buf:v.bytes};if(IMP===undefined||IMP===null){}pgOpen(p)}
var BKZ=null;async function bookPage(book,p){let z=$('bkz');if(!BKZ||BKZ.book!==book){const v=await pdfGet(book);if(!v||!v.bytes){toast('That book’s PDF isn’t saved on this device.',false);return}const lib=await loadPdf();BKZ={book,doc:await lib.getDocument({data:v.bytes.slice?v.bytes.slice(0):v.bytes}).promise}}
  const doc=BKZ.doc;p=Math.max(1,Math.min(doc.numPages,+p||1));if(!z){z=document.createElement('div');z.id='bkz';z.setAttribute('role','dialog');document.body.appendChild(z)}z.dataset.p=p;
  z.innerHTML=`<div class="bkzh"><span><button data-bz="-1" aria-label="Previous page"${p<=1?' disabled':''}>‹</button> <b>${esc(book)} · page ${p} of ${doc.numPages}</b> <button data-bz="1" aria-label="Next page"${p>=doc.numPages?' disabled':''}>›</button></span><button data-bz="x" aria-label="Close">✕ Close</button></div><canvas></canvas>`;
  try{const pg=await doc.getPage(p),v=pg.getViewport({scale:1}),dp=devicePixelRatio||1,sc=Math.min((innerWidth-24)/v.width,1.6)*dp,vp=pg.getViewport({scale:sc}),cv=z.querySelector('canvas');if(z.dataset.p!=String(p))return;cv.width=vp.width;cv.height=vp.height;cv.style.width=vp.width/dp+'px';await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}catch(e){}}
document.addEventListener('click',e=>{const z=$('bkz');if(!z||!e.target.closest)return;const b=e.target.closest('#bkz [data-bz]');if(b){e.stopPropagation();if(b.dataset.bz==='x')z.remove();else bookPage(BKZ.book,+z.dataset.p+ +b.dataset.bz);return}if(e.target===z)z.remove()},true);
document.addEventListener('keydown',e=>{const z=$('bkz');if(!z)return;if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();z.remove()}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();bookPage(BKZ.book,+z.dataset.p+(e.key==='ArrowRight'?1:-1))}},true);
function cShow0(i){const x=CRES[+i];if(!x)return;const{k,r}=x;const mine=r.own||r.lib||r.custom;if((k==='class'||k==='subclass')&&mine){const c=JSON.parse(JSON.stringify(r));delete c.own;SF=null;delete c._new;clsEdit(c,{lib:1,old:r._new?'':r.n,nw:r._new?1:0});SF={save:ceOk,el:'cen'};return}if(k==='spell'&&!mine){info(r.n);return}if(k==='race'||k==='bg'){SF=null;rbEdit(JSON.parse(JSON.stringify({...r,k})));if(mine){const old=r._new?'':r.n;SF={el:'rbn',save:()=>{const d=rbRead();if(!d.n){toast('Give it a name first.',false);return}delete d.on;delete d._new;const L=R.lib[k]=R.lib[k]||[];if(d.n!==old&&L.some(e=>e.n.toLowerCase()===d.n.toLowerCase())){toast(`There's already a homebrew entry called ${d.n}.`,false);return false}if(old!==d.n){const j=L.findIndex(e=>e.n===old);if(j>=0)L.splice(j,1)}libPut(d);const nc=libSync(k,r,d);closeM();if(nc)save();render();renderComp();toast(`Saved ${d.n}.`+(nc?` Updated ${nc} character${nc>1?'s':''} using it.`:''),false)}}}return}
  const P=t=>mine&&k!=='monster'?'':`<p>${rtLink(tblStrip(t||''),{self:k==='spell'?'s:'+rtBase(r.n):k==='condition'?'c:'+r.n:''})}</p>${tblFor('',t||'','')}`;let body='',btn='';const dfl=k==='spell'?'d':'text';
  if(k==='monster')body=monBlock(r);
  else if(k==='item'){body=`<p class="note">${esc([r.cat,r.cost,r.wt?r.wt+' lb':''].filter(Boolean).join(' · '))}</p>${r.dmg?`<p><b>Damage</b> ${esc(r.dmg)} ${esc(r.dt)}${r.two?` (${esc(r.two)} two-handed)`:''}</p>`:''}${r.acs?`<p><b>Armor</b> ${esc(r.acs)}</p>`:''}${r.pr?`<p><b>Properties</b> ${esc(r.pr)}</p>`:''}${P(r.text)}`;btn='Add to equipment'}
  else if(k==='magicitem'){body=`<p class="note">${esc([r.cat,r.rar,r.att?'requires attunement':''].filter(Boolean).join(' · '))}</p>${P(r.text)}`;btn='Add to equipment'}
  else if(k==='feat'){body=`${r.pre?`<p class="note">Prerequisite: ${esc(r.pre)}</p>`:''}${P(r.text)}`;btn='Add to features'}
  else if(k==='class')body=`<p><b>Hit die</b> d${r.hd}</p><p><b>Saving throws</b> ${esc(r.sv)}</p><p><b>Proficiencies</b> ${esc(r.pf)}</p>${r.sc?`<p><b>Spellcasting</b> ${esc(r.sc)}</p>`:''}${r.sub?`<p><b>SRD subclass</b> ${esc(r.sub)}</p>`:''}${r.v!==2024&&CL[r.n]?`<p>${clsBtn(r.n,'',`${r.n} table`)}</p>`:''}`;
  else if(k==='spell'){body=`<p class="note">${r.l?ORD[r.l]+'-level '+(r.sc||'').toLowerCase():(r.sc||'')+' cantrip'}${r.ri?' (ritual)':''}</p><dl class="meta"><dt>Casting time</dt><dd>${esc(r.ct||'')}</dd><dt>Range</dt><dd>${esc(r.r||'')}${r.ae?' ('+esc(r.ae)+')':''}</dd><dt>Components</dt><dd>${esc((r.c||'').split('').join(', '))}${r.m?' ('+esc(r.m)+')':''}</dd><dt>Duration</dt><dd>${r.co?'Concentration, ':''}${esc(r.du||'')}</dd>${r.cl&&r.cl.length?`<dt>Classes</dt><dd>${esc(r.cl.join(', '))}</dd>`:''}</dl>${P(r.d)}${r.h?`<p><b>At higher levels.</b> ${esc(r.h)}</p>`:''}`;btn=S.spells.some(s=>s.n===r.n)||r._new?'':'Add to my spells'}
  else body=P(r.text);
  if(mine&&CEDF[k])body=cEdHTML(k,r);
  openM(`<h3>${esc(r.n)}</h3><p class="note" style="margin:0">${SRCN(r)}</p><div class="ctext">${body}</div>${mine?`<div class="rbr" style="margin-top:8px"><b>Source</b><input id="csrcin" value="${esc(r.src||'')}" placeholder="Book or homebrew name" aria-label="Source"></div>${k!=='monster'?`<div class="rbr"><b>Description</b><textarea id="cdesc" rows="6" aria-label="Description">${esc(r[dfl]||'')}</textarea></div><div id="ctbl">${tblFor('',r[dfl]||'','')}</div>`:''}`:''}${btn?`<div class="row" style="margin-top:10px"><button class="go" data-a="cadd" data-k="${i}">${btn}</button></div>`:''}`);if(mine)SF={el:'csrcin',save:()=>cSave(k,r,r._new?'':r._on||r.n)};if(r._new){const h=$('mb').querySelector('h3');if(h&&!r.n)h.textContent='New '+(KINDN[k]||k).toLowerCase()}}
function cAdd(i){const{k,r}=CRES[+i];closeM();if(k==='spell'){addSpellN(r.n);return}if(k==='feat'){featAdd({title:r.n,source:featSrc(r),text:r.text||''},`Added ${r.n} to features`);return}
  if(k==='item'&&packOf(r)){packAdd(r);return}addItem(itemOf(k,r))}
function itemOf(k,r){const it={name:r.n,cost:r.cost||'',wt:r.wt||0,src:r.own?'Homebrew':r.v===2024?'SRD 5.2':'SRD 5.1',text:[k==='magicitem'?[r.rar,r.att?'requires attunement':''].filter(Boolean).join(', '):'',r.dmg?`${r.dmg} ${r.dt}${r.two?`, ${r.two} two-handed`:''}`:'',r.pr,r.acs,r.text].filter(Boolean).join('\n')};
  const w=r.dmg?{dmg:r.dmg,type:r.dt,vers:r.two||'',fin:/finesse/i.test(r.pr||''),ranged:/ranged/i.test(r.cat||'')}:null;
  if(w)it.w={dmg:r.dmg,type:r.dt,kind:w.fin?'f':w.ranged?'r':'',vers:w.vers};return it}

function addSpellN(k){if(S.spells.some(s=>s.n===k))return;act(`Added ${k}`,()=>{{const d=S.spDue,L0=spell(k)||(SP&&SP[k]);if(d&&L0){if(+L0.l>0){if(d.k>0)d.k--}else if(d.c>0)d.c--;if(!(d.c>0||d.k>0))S.spDue=null}}const L=SP&&SP[k];if(L&&L.lib&&!(S.custom||[]).some(x=>x.n===k)){const c={...L};delete c.lib;delete c.k;delete c.own;S.custom=[...(S.custom||[]),c]}S.spells.push({n:k,p:1})})}

// "Add to compendium": paste an entry's text (type worked out from it, or picked) or start a blank entry of any type, then edit and save it in the homebrew library
var ACK=['spell','race','bg','class','subclass','item','magicitem','feat'];
function acOpen(){const L=R.lib||{},srcs=[...new Set(Object.values(L).flat().map(d=>d&&d.src).filter(Boolean))].sort();
  openM(`<h3>Add to compendium</h3><p class="note">Paste an entry’s text and the sheet works out what it is, or pick a type and start with a blank entry to fill in yourself. You can check and change everything before saving.</p>
<div class="rbr"><b>Type</b><select id="ack" style="width:auto"><option value="">Work it out from the text</option>${ACK.map(k=>`<option value="${k}">${KINDN[k]}</option>`).join('')}</select></div>
<div class="rbr"><b>Source</b><input id="acsrc" list="acsrcl" placeholder="Book or homebrew name (optional)" aria-label="Source"><datalist id="acsrcl">${srcs.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></div>
<textarea id="act" rows="10" style="width:100%" placeholder="Paste a spell, race, background, class, subclass, item, magic item or feat here…" aria-label="Text to add"></textarea>
<div class="row" style="gap:8px;margin-top:8px"><button class="go" data-a="acgo">Read the text</button><button data-a="acgo" data-k="blank">Start blank</button></div>`);$('act').focus()}
function acTc(s){s=(s||'').trim();return s&&s===s.toUpperCase()?s.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/ (Of|The|And|A|An|To|In|On)\b/g,w=>w.toLowerCase()):s}
// what kind of entry a pasted text is
function acKind(t){const T=t||'',h=T.split('\n').map(x=>x.trim()).filter(Boolean).slice(0,4).join('\n');
  if(/casting time\s*:/i.test(T)||/^(\d)(st|nd|rd|th)[- ]level \w+|^\w+ cantrip\b|^level \d \w+ \(/im.test(h))return'spell';
  if(/hit dice\s*:|hit points at 1st level|hit point die/i.test(T))return'class';
  if(/skill proficiencies\s*:/i.test(T))return'bg';
  if(/ability score increase|creature type\s*[.:]|^size\s*[.:]|^speed\s*[.:]|\btraits$/im.test(T))return'race';
  if(/requires attunement|\b(wondrous item|potion|ring|wand|staff|rod|scroll)\b.*\b(common|uncommon|rare|very rare|legendary|artifact)\b|\b(armor|weapon)\s*\([^)]*\)\s*,\s*(common|uncommon|rare|very rare|legendary|artifact)\b/i.test(h))return'magicitem';
  if(/^prerequisites?\s*:/im.test(T)||/\bfeat\b/i.test(h))return'feat';
  if(/\b(\d+(st|nd|rd|th))[- ]level (\w+ )?feature|\b(starting|beginning) at \d+(st|nd|rd|th) level|^(way|college|circle|domain|oath|path|school|tradition|archetype|patron|conclave|order|the) of\b/im.test(T))return'subclass';
  if(/\b[\d,.]+\s*(gp|sp|cp|pp)\b|\b[\d.\/]+\s*lbs?\b|\b\d+d\d+\s+(bludgeoning|piercing|slashing)\b/i.test(h))return'item';
  return'feat'}
// an entry of kind k from text t ('' = blank)
function acBuild(k,t){t=(t||'').replace(/\r/g,'').trim();const L=t.split('\n').map(x=>x.trim()).filter(Boolean),n0=acTc(L[0]||''),d={k};
  if(k==='spell'){const c=t?parseSpell(t)||{}:{};Object.assign(d,{n:'',l:1,sc:'',ct:'1 action',r:'',c:'VS',m:'',du:'Instantaneous',co:0,ri:0,d:'',h:'',cl:[]},c,{k});delete d.custom;d.n=acTc(d.n||'');return d}
  if(k==='race'||k==='bg'){const p=t?parseRB(t,k):null;Object.assign(d,{ab:{},sk:[],tl:[],lang:[],note:[],t:[]},k==='bg'?{eq:[],gp:0}:{},p||{},{k});d.n=acTc((d.n||'').replace(/\s+(traits|features)$/i,''));if(d.n.length>40)d.n='';return d}
  if(k==='class'||k==='subclass'){Object.assign(d,k==='class'?{hd:8,sv:[],prog:'none',ab:'',prep:'',prof:''}:{cls:''},{lv:{}});if(!t){d.n='';return d}const F=subParse(t,L[0]);clsRe(d,F);d.n=F.name||(n0.length<=40?n0:'');if(F.desc)d.desc=F.desc;
    if(k==='class'){const m=t.match(/hit dice\s*:\s*1d(\d+)|hit point die\s*:?\s*d(\d+)/i);if(m)d.hd=+(m[1]||m[2])}
    if(k==='subclass'){const c=Object.keys(typeof CL!=='undefined'?CL:{}).find(c=>new RegExp('\\b'+c+'\\b','i').test(t));if(c)d.cls=c}return d}
  const head=n0.length<=40&&!/[.:]$/.test(n0),rest=head?L.slice(1):L;d.n=head?n0:'';
  if(k==='item'){if(!t)return{...d,text:''};const q=parseItem(t);d.n=acTc(q.name);if(d.n.length>40)d.n='';Object.assign(d,{cost:q.cost||'',wt:q.wt||0,text:q.text||''});if(q.w&&q.w.dmg)Object.assign(d,{dmg:q.w.dmg,dt:q.w.type||'',two:q.w.vers||''});return d}
  if(k==='magicitem'){let i=0;const l1=rest[0]||'',RR=/\b(very rare|uncommon|common|rare|legendary|artifact)\b/i;if(l1&&RR.test(l1)&&l1.length<120){const r=l1.match(RR)[1];d.rar=r[0].toUpperCase()+r.slice(1).toLowerCase();d.cat=l1.split(/,/)[0].replace(RR,'').replace(/\(.*$/,'').trim();d.cat=d.cat&&d.cat[0].toUpperCase()+d.cat.slice(1);if(/attunement/i.test(l1))d.att=true;i=1}d.text=rest.slice(i).join('\n');return d}
  {let i=0;const m=(rest[0]||'').match(/^prerequisites?\s*:\s*(.+)/i);if(m){d.pre=m[1].trim();i=1}d.text=rest.slice(i).join('\n');return d}}
function acGo(blank){const t=blank?'':tblNorm($('act').value).trim(),src=$('acsrc').value.trim();let k=$('ack').value;
  if(!blank&&!t){toast('Paste some text first, or pick a type and Start blank.',false);return}
  if(blank&&!k){toast('Pick a type first.',false);$('ack').focus();return}
  const auto=!k;if(!k)k=acKind(t);let d;try{d=acBuild(k,t)}catch(e){console.warn('Add to compendium: could not read text',e);d=acBuild(k,'');if(k==='spell')d.d=t;else if(k==='race'||k==='bg'||k==='class'||k==='subclass')d.desc=t;else d.text=t}
  if(src)d.src=src;const r={...d,own:1,custom:1,_new:1};delete r.k;CRES.push({k,r});SF=null;cShow(CRES.length-1);if(SF)sfShow();
  if(t)toast(`${auto?'Read it as a':'Filled in a'} ${(KINDN[k]||k).toLowerCase()}. Check it${auto?' (change Type if that’s wrong)':''}, then save.`,false)}

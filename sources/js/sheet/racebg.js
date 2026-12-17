let RBD=null,RBE=null,RBEBASE=null,RBP=null,RBI=null;
function rbData(){return RBD?Promise.resolve(RBD):RBP||(RBP=Promise.all(['data/races.json','data/backgrounds.json','data/item.json'].map(f=>DL.json(f).catch(()=>[]))).then(([a,b,c])=>(RBI=c,RBD=[...a,...b])))}
// a background's equipment line as a sheet item: '2 Daggers' = 2 x Dagger, 'Book (prayers)' keeps its name but takes Book's cost and weight; same-edition items first
function rbItem(s,v){let n=String(s).trim(),q=null;const m=n.match(/^(\d+)\s*(?:[×x]\s*)?(\D.*)$/i)||n.match(/^(.+?)\s*[×x]\s*(\d+)$/i);if(m){const a=/^\d+$/.test(m[1]);q=+(a?m[1]:m[2]);n=(a?m[2]:m[1]).trim()}
  const I=[...((R.lib||{}).item||[]).map(x=>({...x,own:1})),...(RBI||[])],f=(k,o)=>{k=k.toLowerCase();return I.find(x=>x.n&&x.n.toLowerCase()===k&&(!o||x.own||x.v===v))},C=[n,n.replace(/e?s$/i,''),n.replace(/s$/i,''),n.replace(/\s*\([^)]*\)\s*$/,''),n.replace(/^(.+?)\s+clothes$/i,'Clothes, $1')];
  let r=null,j=0;for(const o of[1,0]){for(j=0;j<C.length&&!(r=f(C[j],o));j++);if(r)break}const it=r?itemOf('item',r):{name:n};if(r&&(j===0||j>2))it.name=n;
  if(q){it.qty=q;if(r&&/ammunition/i.test(r.cat||''))it.wt=+((+it.wt||0)/q).toFixed(3)}return it}
const RBN={race:'Race',bg:'Background'};
function migrateRaceVariants(){const L=R.lib&&R.lib.race||[];let changed=false;for(let i=L.length-1;i>=0;i--){const d=L[i],m=String(d.n||'').match(/^(.*?)\s+\(Variant\)$/i);if(!m)continue;const base=L.find(x=>x!==d&&String(x.n||'').toLowerCase()===m[1].toLowerCase()&&(x.src||'')===(d.src||''));if(!base)continue;base.variants=base.variants||[];if(!base.variants.some(v=>String(v.n).toLowerCase()==='variant'))base.variants.push({n:'Variant',ab:d.ab||{},sp:d.sp,sk:d.sk||[],tl:d.tl||[],lang:d.lang||[],note:d.note||[],t:d.t||[]});L.splice(i,1);changed=true}if(changed)saveMeta()}
const CHN={pt:['Personality traits','traits',2],id:['Ideals','ideals',1],bo:['Bonds','bonds',1],fl:['Flaws','flaws',1]};
function chHtml(d){const ch=d.ch||{};
  if(d._scanI!=null)return`<h4 class="luh">Characteristics</h4>`+Object.entries(CHN).map(([k,[l]])=>`<div class="rbr"><b>${l}</b><textarea data-rbch="${k}" placeholder="One per line" style="flex:1;min-height:60px">${esc((ch[k]||[]).join('\n'))}</textarea></div>`).join('');
  const ks=Object.keys(CHN).filter(k=>(ch[k]||[]).length);if(!ks.length)return'';
  return`<h4 class="luh">Characteristics</h4>`+ks.map(k=>`<div class="chg"><div class="row" style="align-items:center;gap:6px;margin-top:6px"><b>${CHN[k][0]}</b><span class="note">pick ${CHN[k][2]}</span>${ST('dice')?`<button class="sm2" data-a="chroll" data-k="${k}" aria-label="Roll ${CHN[k][0]}">🎲</button>`:''}</div>${ch[k].map((t,i)=>`<label class="lur"><input type="checkbox" data-rbcs="${k}:${i}"> ${esc(t)}</label>`).join('')}</div>`).join('')}
function chEnd(t){const m=t.match(/[.!?]["”]?(?:\s*\([A-Za-z ,]+\))?(?=\s|$)/);return m?m.index+m[0].length:t.length}
function chRuns(T){const M=[...T.matchAll(/(?:^|\s)([1-8S])\s+(?=[A-Z"“'(])/g)].map(m=>({n:m[1]==='S'?5:+m[1],at:m.index+m[0].length,st:m.index+(m[0].length-m[0].trimStart().length)}));
  const runs=[];let cur=null;for(const m of M){if(m.n===1){if(cur&&cur.length>=4)runs.push(cur);cur=[m];continue}if(cur&&(m.n===cur[cur.length-1].n+1||m.n===cur[cur.length-1].n+2&&m.n<=8))cur.push(m)}if(cur&&cur.length>=4)runs.push(cur);
  if(runs.length<2)return{rest:T};
  const items=runs.map((r,ri)=>{const nextSt=ri+1<runs.length?runs[ri+1][0].st:T.length;let end=0;const v=r.map((m,j)=>{const e=j+1<r.length?r[j+1].st:m.at+chEnd(T.slice(m.at,nextSt));end=e;return T.slice(m.at,e).replace(/\s+/g,' ').trim()}).filter(Boolean);return{v,st:r[0].st,end}});
  const isId=v=>v.filter(x=>/^(?!I\b|My\b)[A-Z][\w-]+(?: [A-Z][\w-]+)?\.\s/.test(x)).length*2>v.length;
  const ii=items.findIndex(x=>isId(x.v));let pi=-1;for(let k=(ii>=0?ii:items.length)-1;k>=0;k--){if(items[k].v.length>=7||pi<0&&k===(ii>=0?ii:items.length)-1){pi=k;if(items[k].v.length>=7)break}}
  const ch={},used=[];if(pi>=0){ch.pt=items[pi].v;used.push(pi)}if(ii>=0){ch.id=items[ii].v;used.push(ii)}const after=items.map((x,k)=>k).filter(k=>k>Math.max(pi,ii)&&!used.includes(k));if(after[0]!=null){ch.bo=items[after[0]].v;used.push(after[0])}if(after[1]!=null){ch.fl=items[after[1]].v;used.push(after[1])}
  if(Object.keys(ch).length<2)return{rest:T};const lo=Math.min(...used.map(k=>items[k].st)),hi=Math.max(...used.map(k=>items[k].end));
  return{ch,rest:T.slice(0,lo)+T.slice(hi)}}
function chParse(T){const H=/\bd(4|6|8|10|12|20)\s*\|?\s*(Personality Traits?|Ideals?|Bonds?|Flaws?)\b\s*\|?/gi;const hs=[...T.matchAll(H)];if(!hs.length){const r=chRuns(T);if(r.ch)r.rest=r.rest.replace(/^.*Suggested Characteristics.*$/gim,'');return r}const ch={};let rest=T.slice(0,hs[0].index);
  const num=k=>new RegExp('(?:^|[\\s|])'+k+'\\s*\\|?\\s+(?=\\S)');
  hs.forEach((h,j)=>{const end=j+1<hs.length?hs[j+1].index:T.length,seg=T.slice(h.index+h[0].length,end),n=+h[1],items=[];let pos=0;
    for(let k=1;k<=n;k++){const m=seg.slice(pos).match(num(k));if(!m)break;const st=pos+m.index+m[0].length;let nx=seg.length;if(k<n){const m2=seg.slice(st).match(num(k+1));if(m2)nx=st+m2.index}else nx=st+chEnd(seg.slice(st));items.push(seg.slice(st,nx).replace(/\s+/g,' ').replace(/\s*\|\s*$/,'').trim());pos=nx}
    const key=/^p/i.test(h[2])?'pt':/^i/i.test(h[2])?'id':/^b/i.test(h[2])?'bo':'fl';if(items.filter(Boolean).length>=2)ch[key]=items.filter(Boolean);
    if(j===hs.length-1)rest+=seg.slice(pos)});
  return{ch:Object.keys(ch).length?ch:null,rest:rest.replace(/^.*Suggested Characteristics.*$/gim,'')}}
function rbPick(kind){rbData().then(D=>{if(kind==='race')migrateRaceVariants();const cur=kind==='race'?S.raceInfo:S.bgInfo;const L=v=>D.map((d,i)=>[d,i]).filter(([d])=>d.k===kind&&d.v===v).map(([d,i])=>`<button data-a="rbsel" data-k="${i}" data-fi="${esc(d.n)}">${esc(d.n)}</button>`).join('');
  openM(`<h3>${RBN[kind]}</h3>${cur?`<div class="rbl"><button class="go" data-a="rbsel" data-k="cur" data-kind="${kind}">Edit ${esc(cur.def.n)}</button></div>`:''}<div data-fltr>${fltBox('rb-'+kind,kind==='race'?'Search races…':'Search backgrounds…')}${(R.lib&&R.lib[kind]||[]).length?`<div data-fg><h4 class="luh">Homebrew</h4><div class="rbl">${R.lib[kind].map((d,i)=>`<span class="rbo" data-fi="${esc(d.n)}"><button data-a="rbsel" data-k="lib:${i}" data-kind="${kind}">${esc(d.n)}</button><button class="ico" data-a="rblibdel" data-k="${kind}:${i}" aria-label="Remove ${esc(d.n)} from your list" title="Remove from your list">✕</button></span>`).join('')}</div></div>`:''}<div data-fg><h4 class="luh">SRD 5.1 (2014)</h4><div class="rbl">${L(2014)}</div></div><div data-fg><h4 class="luh">SRD 5.2 (2024)</h4><div class="rbl">${L(2024)}</div></div></div><div class="rbl"><button data-a="rbsel" data-k="new" data-kind="${kind}">+ Create your own</button></div>`);fltAll($('mb'));const q=$('mb').querySelector('input[data-flt]');if(q&&!('ontouchstart' in window))q.focus()})}
function rbEffective(d){const v=(d.variants||[]).find(x=>x.n===d.variant);return v?{...d,...v,n:d.n,variants:d.variants,variant:v.n}:d}
function rbEdit(base){RBEBASE=JSON.parse(JSON.stringify(base));const d=base.variant?rbEffective(JSON.parse(JSON.stringify(base))):base;RBE=d;d.t=d.t||[];const race=d.k==='race',ab=d.ab||{};
  const abIn=AB.map(a=>`<label>${a.toUpperCase()}<input type="number" data-rbab="${a}" value="${ab[a]||''}" placeholder="0"></label>`).join('');
  const notes=[...(d.note||[]),...(d.abc&&d.abc.length?[`Ability scores: +2 and +1, or +1 to all three, among ${d.abc.map(a=>ABN[a]).join(', ')}`]:[]),...(d.alt?[d.alt]:[]),...(d.sz?[`Size: ${d.sz}`]:[])];
  const row=(id,label,val,on=true)=>`<div class="rbr"><input type="checkbox" id="rbc-${id}"${on?' checked':''} aria-label="Apply ${label}"><b>${label}</b><input id="rbv-${id}" value="${esc(val)}" aria-label="${label}"></div>`;
  const prev=race?S.raceInfo:S.bgInfo,mine=new Set(((prev&&prev.applied.feats)||[])),have=new Set(S.feats.filter(f=>!mine.has(f.id)).map(f=>(f.title||'').toLowerCase()));
  openM(`<h3>${d.n?esc(d.n):'Create your own'}</h3>${d.v?`<p class="note" style="margin:2px 0 0">SRD ${d.v===2024?'5.2 (2024)':'5.1 (2014)'}</p>`:''}
<div class="lu">${d.custom&&d._scanI==null?`<div class="rbr"><textarea id="rbpaste" placeholder="Paste ${race?'race or species':'background'} text here to fill this in" style="flex:1;min-height:70px!important"></textarea><button data-a="rbfill">Fill in</button></div>`:''}
<div class="rbr"><b>Name</b><input id="rbn" value="${esc(d.n||'')}" aria-label="Name"></div>${race&&!d._scanI&&(d.variants||[]).length?`<div class="rbr"><b>Variant</b><select id="rbvar" aria-label="Optional race variant"><option value="">Base ${esc(d.n)}</option>${d.variants.map(v=>`<option value="${esc(v.n)}"${d.variant===v.n?' selected':''}>${esc(v.n)}</option>`).join('')}</select><span class="note">Applies the variant changes; traits with matching names replace the base version.</span></div>`:''}${d._scanI!=null?catSel(d.k):''}${d.custom?`<div class="rbr"><b>Source</b><input id="rbsrc" value="${esc(d.src||(d._scanI!=null&&SCAN?SCAN.book:'')||'')}" placeholder="Book or homebrew name" aria-label="Source"></div>`:''}${d.custom||d.desc?`<div class="rbr"><b>Description</b><textarea id="rbdesc" rows="3" placeholder="Flavor text that comes before the traits" aria-label="Description">${esc(d.desc||'')}</textarea></div>`:''}
<div class="rbr"><input type="checkbox" id="rbc-ab"${Object.values(ab).some(Boolean)||d.abc&&d.abc.length?' checked':''} aria-label="Apply ability scores"><b>Ability scores</b><div class="rbab">${abIn}</div></div>
${race?row('sp','Speed',d.sp??''):''}
${row('sk','Skills',(d.sk||[]).join(', '))}
${row('tl','Proficiencies',(d.tl||[]).join(', '))}
${row('lang','Languages',(d.lang||[]).join(', '))}
${race?'':row('eq','Equipment',(d.eq||[]).join('; '))+row('gp','Gold (gp)',d.gp||'')}
${notes.length?`<ul class="luck">${notes.map(n=>`<li>${esc(n)}</li>`).join('')}</ul>`:''}
<h4 class="luh">Traits</h4>${d.t.map(([n,t],i)=>`<div class="rbt"><div class="fth"><input type="checkbox" data-rbt="${i}"${have.has((n||'').toLowerCase())?'':' checked'} aria-label="Add this trait"><input type="text" data-rbtn="${i}" value="${esc(n)}" placeholder="Trait name" aria-label="Trait name">${have.has((n||'').toLowerCase())?'<span class="note">already on sheet</span>':''}<button class="ico" style="width:26px;min-height:26px" data-a="rbtdel" data-k="${i}" aria-label="Remove trait">✕</button></div><textarea data-rbtt="${i}" aria-label="Trait text">${esc(t)}</textarea></div>`).join('')}
<button data-a="rbtadd">+ Add trait</button>${race?'':chHtml(d)}</div>
${prev&&d._scanI==null?`<p class="note">Replaces ${esc(prev.def.n)}: what it added comes off first.</p>`:''}<div class="row" style="margin-top:10px"><button class="go" data-a="rbok">${d._scanI!=null?'Done':'Add to character sheet'}</button></div>`)}
function rbRead(){const d=RBE,v=id=>($('rbv-'+id)||{}).value||'',L=x=>x.split(/[,;]\s*/).map(y=>y.trim()).filter(Boolean);
  d.n=$('rbn').value.trim();if($('rbsrc'))d.src=$('rbsrc').value.trim();if($('rbdesc')){const v=$('rbdesc').value.trim();if(v)d.desc=v;else delete d.desc}d.ab={};document.querySelectorAll('[data-rbab]').forEach(e=>{const n=parseInt(e.value);if(n)d.ab[e.dataset.rbab]=n});
  if($('rbv-sp'))d.sp=parseInt(v('sp'))||'';d.sk=L(v('sk'));d.tl=L(v('tl'));d.lang=L(v('lang'));if($('rbv-eq')){d.eq=v('eq').includes(';')||v('eq').includes('\n')?v('eq').split(/\s*[;\n]\s*/).map(x=>x.trim()).filter(Boolean):L(v('eq'));d.gp=parseInt(v('gp'))||0}
  d.t=d.t.map((_,i)=>[($('mb').querySelector(`[data-rbtn="${i}"]`)||{}).value||'',($('mb').querySelector(`[data-rbtt="${i}"]`)||{}).value||'']);
  if(document.querySelector('#mb [data-rbch]')){d.ch={};document.querySelectorAll('#mb [data-rbch]').forEach(e=>{const v=e.value.split('\n').map(x=>x.trim()).filter(Boolean);if(v.length)d.ch[e.dataset.rbch]=v});if(!Object.keys(d.ch).length)delete d.ch}
  const och={};document.querySelectorAll('#mb [data-rbcs]').forEach(e=>{if(e.checked){const[k,i]=e.dataset.rbcs.split(':');(och[k]=och[k]||[]).push(+i)}});
  d.on={ch:och,ab:$('rbc-ab').checked,sp:$('rbc-sp')?.checked,sk:$('rbc-sk').checked,tl:$('rbc-tl').checked,lang:$('rbc-lang').checked,eq:$('rbc-eq')?.checked,gp:$('rbc-gp')?.checked,t:d.t.map((_,i)=>$('mb').querySelector(`[data-rbt="${i}"]`)?.checked)};d.variant=$('rbvar')?.value||'';return d}
document.addEventListener('change',e=>{if(e.target.id==='rbvar'&&RBEBASE)rbEdit({...RBEBASE,variant:e.target.value})});
function rbUndo(info){const a=info.applied||{};for(const k in a.ab||{})S.abil[k]-=a.ab[k];const o=info===S.raceInfo?S.bgInfo:S.raceInfo,ok=new Set(((o&&o.view&&o.view.sk)||[]).map(x=>String(x).toLowerCase()));
  for(const n of a.sk||[])if(S.skills[n]===1){if(ok.has(n.toLowerCase())&&o.applied){(o.applied.sk=o.applied.sk||[]).push(n);continue}delete S.skills[n]}// a skill the other one (race/background) also gives passes to it
  if(a.pl)S.profLang=S.profLang.split('\n').filter(l=>!a.pl.includes(l)).join('\n');const fi=new Set(a.feats||[]);if(a.hid&&S.featHide){const hh=new Set(a.hid);S.featHide=S.featHide.filter(k=>!hh.has(k))}S.res=S.res.filter(r=>!fi.has(r.feat));S.feats=S.feats.filter(f=>!fi.has(f.id));
  const ii=new Set(a.items||[]);const atk=new Set(S.items.filter(i=>ii.has(i.id)).flatMap(i=>i.atk||[]));S.attacks=S.attacks.filter(x=>!atk.has(x.id));S.items=S.items.filter(i=>!ii.has(i.id));if(a.gp)S.coins.gp=Math.max(0,(+S.coins.gp||0)-a.gp);if(a.sp!=null)S.speed=a.sp;for(const f in a.ch||{})S[f]=String(S[f]||'').split('\n').filter(l=>!a.ch[f].includes(l.trim())).join('\n')}
function rbOk(){const d=rbRead(),race=d.k==='race',on=d.on;if(!d.n){toast('Give it a name first.',false);$('rbn').focus();return}
  if(d._scanI!=null){delete d._scanI;delete d.on;delete d._chk;delete d._was;delete d._fx;delete d._fxp;d._ok=1;d.t=d.t.filter((_,i)=>on.t[i]);scanReview();return}
  const src=race?(d.variant?`${d.n} (${d.variant})`:d.n):`${d.n} (background)`;delete d.on;const def=JSON.parse(JSON.stringify(RBEBASE||d));if(d.custom){const target=d.variant?(def.variants||[]).find(v=>v.n===d.variant):def;if(target)for(const k of['ab','sp','sk','tl','lang','note','t'])if(d[k]!==undefined)target[k]=JSON.parse(JSON.stringify(d[k]));def.n=d.n;if(d.src)def.src=d.src;if(d.desc)def.desc=d.desc}def.variant=d.variant||'';
  closeM();act(`${RBN[d.k]} set to ${d.n}`,()=>rbApply(d,on,def,src,race))}
function rbApply(d,on,def,src,race,noLib){const prev=race?S.raceInfo:S.bgInfo;if(prev)rbUndo(prev);const a={ab:{},sk:[],pl:[],feats:[],items:[],gp:0};
    if(on.ab)for(const k in d.ab){S.abil[k]=(+S.abil[k]||0)+d.ab[k];a.ab[k]=d.ab[k]}
    if(on.sp&&d.sp){a.sp=S.speed;S.speed=String(d.sp)}
    if(on.sk)for(const n of d.sk){const m=SK.find(x=>x[0].toLowerCase()===n.toLowerCase());if(m&&!S.skills[m[0]]){S.skills[m[0]]=1;a.sk.push(m[0])}}
    const pl=[];if(on.tl&&d.tl.length)pl.push(`${d.n}: ${d.tl.join(', ')}`);if(on.lang&&d.lang.length)pl.push(`Languages (${d.n}): ${d.lang.join(', ')}`);
    if(pl.length){S.profLang=[S.profLang.trim(),...pl].filter(Boolean).join('\n');a.pl=pl}
    if(on.eq)for(const n of d.eq){const it=rbItem(n,d.v);pushItem(it);a.items.push(it.id)}
    if(on.gp&&d.gp){S.coins.gp=(+S.coins.gp||0)+d.gp;a.gp=d.gp}
    if(ST('autoFeat')){a.hid=[];const h=new Set(S.featHide||[]);d.t.forEach(([n],i)=>{const k=src+'|'+n;if(!on.t[i]&&n&&!h.has(k)){h.add(k);a.hid.push(k)}});S.featHide=[...h]}else d.t.forEach(([n,t],i)=>{if(on.t[i]&&(n||t)){const id=nid();S.feats.push({id,title:n,source:src,text:t,grant:null});a.feats.push(id)}});
    a.ch={};for(const k in on.ch||{}){const f=CHN[k]&&CHN[k][1],add=on.ch[k].map(i=>((d.ch||{})[k]||[])[i]).filter(Boolean);if(f&&add.length){S[f]=[String(S[f]||'').trim(),...add].filter(Boolean).join('\n');a.ch[f]=add}}
    if(race)S.race=def.variant?`${d.n} (${def.variant})`:d.n;else S.background=d.n;if(def.custom&&!noLib)libPut(def);
    const info={def,view:JSON.parse(JSON.stringify(d)),applied:a};if(race)S.raceInfo=info;else S.bgInfo=info}

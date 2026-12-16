function howSpell(sp){const ab=ABN[cab()]||'casting',cm=cmod(),L=[];const l=sp.l||0;
  L.push(`<p class="note">${sp.l?ORD[sp.l]+' level':'Cantrip'} ${esc((sp.sc||'').toLowerCase())} · ${esc(sp.ct||'')} · ${esc(sp.r||'')} · ${esc(sp.du||'')}${sp.co?' · <b>Concentration</b>':''}</p>`);
  let n=1;const step=h=>L.push(`<div class="how"><span class="hn">${n++}</span><div>${h}</div></div>`);
  if(l>0)step(`<b>Spend a spell slot</b> of ${ORD[l]} level or higher (use <b>Cast</b> below to mark it). Casting it with a higher slot may make it stronger.`);
  if(sp.at)step(`<b>Roll to hit:</b> d20 <b>${sg(atk())}</b>. That's your proficiency bonus (${sg(pb())}) + your ${ab} modifier (${sg(cm)}), because it's a ${sp.at} spell attack.<br>Tell the DM the total. It hits if it equals or beats the target's AC. A natural 20 is a critical hit: roll all the damage dice twice.`);
  if(sp.dc){const half=sp.ds==='half'?' On a success they take <b>half</b> damage.':sp.ds==='none'?' On a success the spell has no effect on them.':'';step(`<b>Ask the DM for a saving throw:</b> say "Make a <b>${esc(String(sp.dc).toUpperCase())}</b> save, DC <b>${dc()}</b>." The DC is 8 + proficiency (${sg(pb())}) + your ${ab} modifier (${sg(cm)}). The target rolls, not you.${half}`)}
  const rs=rollsAt(sp,l||1),both=sp.at&&sp.dc&&rs.length>1;rs.forEach(r=>{const heal=/heal/i.test(r.label);const lab=heal?'healing':(r.label&&!/^damage/i.test(r.label)?r.label.charAt(0).toLowerCase()+r.label.slice(1):'damage');step(`<b>Roll ${esc(lab)}:</b> <b>${esc(r.expr)}</b>${r.short&&!lab.includes(r.short)?' '+esc(r.short):''}${both||heal?'':sp.at?' if it hits':sp.dc?(sp.ds==='half'?' on a failed save (half on a success)':' on a failed save'):''}.${l===0&&sp.ds_c?' Cantrip damage grows at levels 5, 11 and 17.':''}`)});
  if(!sp.at&&!sp.dc&&!rs.length)step('No roll needed. Read the description and tell the DM what you do.');
  return L.join('')}
// extra damage sources the character has, for weapon attacks
const XDON={};
function xdList(a){if(!ST('xdmg'))return[];let auto=[];try{auto=featAutoRows().filter(r=>!r.hid).map(r=>r.n)}catch(e){}const F=new Set([...S.feats.map(f=>f.title),...auto,...Object.values(S.fch||{}).flat()].map(fbase)),has=n=>F.has(n),lv=c=>(classes().find(x=>x.cls===c)||{}).lv||0,sp=n=>S.spells.some(x=>x.n.toLowerCase().startsWith(n));
  const k=(a.w&&a.w.kind)||'',rng=k==='r'||/\b(bow|crossbow|sling|dart|javelin|net|blowgun)\b/i.test(a.name||''),o=[];
  const add=(key,label,expr,note,def)=>o.push({key,label,expr,note,on:XDON[key]??!!def});
  if(has('sneak attack')){const L=lv('Rogue')||S.level;add('sa','Sneak Attack',`${Math.ceil(L/2)}d6`,'once per turn; finesse or ranged weapon, with advantage or an ally next to the target')}
  if(has('rage')&&!rng){const L=lv('Barbarian')||S.level;add('rage','Rage',String(L>=16?4:L>=9?3:2),'while raging, Strength melee attacks')}
  if(has('divine smite')&&!rng)add('smite','Divine Smite','2d8','radiant; spend a spell slot, +1d8 per slot level above 1st, +1d8 vs undead or fiends');
  if(has('improved divine smite')&&!rng)add('ismite','Improved Divine Smite','1d8','radiant, every melee weapon hit',1);
  if(has('divine strike')){const L=lv('Cleric')||S.level;add('dstrike','Divine Strike',L>=14?'2d8':'1d8','once per turn')}
  if(has('colossus slayer'))add('colossus','Colossus Slayer','1d8','once per turn, target below its max HP');
  if(sp("hunter's mark")||sp('hunter’s mark'))add('hmark','Hunter’s Mark','1d6','marked target');
  if(sp('hex'))add('hex','Hex','1d6','necrotic, cursed target');
  return o}
// ammunition and thrown weapons
const AMMO=[[/crossbow/i,/bolt/i],[/\bbow\b|longbow|shortbow/i,/arrow/i],[/sling/i,/bullet/i],[/blowgun/i,/needle/i]];
function atkItem(a){return S.items.find(i=>i.atk.includes(a.id))}
function ammoFor(a){const n=a.name||'',pr=AMMO.find(x=>x[0].test(n));if(!pr&&!(a.w&&a.w.kind==='r'&&!/dart|net/i.test(n)))return null;const L=S.items.filter(t=>!t.off&&(t.qty??1)>0&&/arrow|bolt|bullet|needle|ammunition|ammo/i.test(t.name)&&!t.atk.length);
  const pick=L.find(t=>t.id===a.ammo)||(pr&&L.find(t=>pr[1].test(t.name)))||L[0];return{L,pick}}
const isThrown=a=>/\b(dagger|handaxe|javelin|light hammer|spear|trident|dart|net)\b/i.test(a.name||'');
function useItem(t){t.qty=Math.max(0,(t.qty??1)-1);if(t.qty===0){t.off=1;t.eq=0}}
function xdExpr(a){const on=xdList(a).filter(x=>x.on);return on.map(x=>`+ ${x.expr}`).join(' ')}
// expertise granted by class levels (SRD + homebrew "Expertise" features) vs skills marked as expertise
function expDue(){let D=null;try{D=LVD}catch(e){}if(!D){lvlData().then(d=>d&&renderExpW());return 0}const M=clsMerge(D),W={one:1,two:2,three:3,four:4};let n=0;
  for(const x of classes()){const C=M.cls[x.cls];if(!C)continue;for(let L=1;L<=x.lv;L++)for(const f of(C[L]||{}).f||[])if(/^expertise\b/i.test(f[0])){const m=String(f[1]||'').match(/choose (one|two|three|four)\b/i);n+=m?W[m[1].toLowerCase()]:2}}return n}
function renderExpW(){const el=$('expw');if(!el)return;const due=expDue(),got=Object.values(S.skills).filter(v=>v===2).length,left=due-got-(S.expAck||0);
  el.innerHTML=left>0?`<div class="expw" data-tip="expw">Unspent expertise: ${left} <button class="ico" data-a="expack" aria-label="Dismiss" title="I spent it elsewhere (e.g. thieves’ tools)">✕</button></div>`:''}
function howAttack(a){const b=(a.bonus||'').trim(),o=[];const why=t=>` <span class="note">(${t})</span>`;
  const RB=r=>ST('dice')?`<button class="rbtn" data-a="rollatk" data-k="${a.id}" data-r="${r}" title="Roll it">🎲</button>`:'';
  const am=ammoFor(a);if(am)o.push(`<div class="rl"><b>Expend ammo:</b> ${am.L.length?`<select data-ammo="${a.id}">${am.L.map(t=>`<option value="${t.id}"${am.pick===t?' selected':''}>${esc(t.name)} (${t.qty??1})</option>`).join('')}</select> <button data-a="ammouse" data-k="${a.id}">Use 1</button>${ST('dice')?' <span class="note">(rolling the attack uses one)</span>':''}`:'<span class="note">No ammunition carried. Add arrows, bolts or bullets to your equipment.</span>'}</div>`);
  const ti=thrOK(a)&&atkItem(a);if(ti)o.push(`<div class="rl"><b>Thrown:</b> ${esc(ti.name)} (${ti.qty??1} left) <button data-a="throw" data-k="${a.id}"${(ti.qty??1)<1||ti.off?' disabled':''}>Throw 1</button>${ST('dice')?' <span class="note">or tick to use one when rolling</span> <input type="checkbox" data-thr="'+a.id+'"'+(a.thr?' checked':'')+'>':''}</div>`);
  if(b&&b!=='-')o.push(`<div class="rl">${RB('atk')}<b>Make an attack:</b> <span class="dx">1d20 ${esc(b)}</span>${why('prof. bonus + Str or Dex mod')}</div>`);
  const xd=a.dmg?xdList(a):[],xon=xd.filter(x=>x.on);
  if(a.dmg)o.push(`<div class="rl onhit"><span class="ohl">On hit</span>${RB('dmg')}<b>Roll damage:</b> <span class="dx">${esc(a.dmg)}${xon.map(x=>` + ${esc(x.expr)}`).join('')}</span>${why((xon.length?xon.map(x=>x.label).join(', ')+'; ':'')+'roll the dice twice on a natural 20')}</div>`);
  if(xd.length)o.push(`<div class="xd onhit">${xd.map(x=>`<label title="${esc(x.note)}"><input type="checkbox" data-xd="${x.key}" data-k="${a.id}"${x.on?' checked':''}> ${esc(x.label)} <span class="note">+${esc(x.expr)}</span></label>`).join('')}</div>`);
  if(!o.length)o.push('<div class="rl">Fill in the attack bonus and damage with ✎.</div>');return o.join('')}
function atkPop(name,id){const sp=spell(name);if(sp){castPanel(sp.n);return;openM(`<h3>${esc(sp.n)}</h3>${howSpell(sp)}<div class="row" style="margin-top:12px">${sp.l?`<button class="go" data-a="cast" data-k="${esc(sp.n)}">Cast (spend a slot)</button>`:''}<button data-a="info" data-k="${esc(sp.n)}">ⓘ Full description</button></div>`);return}
  for(const k in XDON)if(k!=='rage'&&k!=='ismite')delete XDON[k];const a=S.attacks.find(x=>x.id===id);if(a)openM(`<h3>${esc(a.name||'Attack')}</h3>${howAttack(a)}`)}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset&&t.dataset.tsug){const v=t.value;t.value='';traitAdd(t.dataset.tsug,v);return}if(t.dataset&&t.dataset.picroll!=null){act('',()=>{S.picRoll=t.checked?1:0},false);return}if(t.dataset&&t.dataset.gch!=null){const d=t.dataset,v=t.value;act('',()=>gcSet(d.gch,d.p,+d.i,v),false);return}if(t.dataset&&t.dataset.fsk!=null){const d=t.dataset,v=t.value;act('',()=>fskSet(d.fsk,+d.i,+d.n,v),false);return}if(t.dataset&&t.dataset.fch!=null){const k=t.dataset.fch,i=+t.dataset.i,v=t.value;act('',()=>{S.fch=S.fch||{};const a=S.fch[k]=S.fch[k]||[];if(v)a[i]=v;else a.splice(i,1);if(!a.length)delete S.fch[k]},false);return}if(t.dataset&&t.dataset.ammo){const a=S.attacks.find(x=>x.id===t.dataset.ammo);if(a){a.ammo=t.value;save()}return}if(t.dataset&&t.dataset.thr){const a=S.attacks.find(x=>x.id===t.dataset.thr);if(a){a.thr=t.checked?1:0;save()}return}if(!t.dataset||!t.dataset.xd)return;XDON[t.dataset.xd]=t.checked;const a=S.attacks.find(x=>x.id===t.dataset.k);if(a&&document.querySelector('#mb .rl'))$('mb').innerHTML=`<h3>${esc(a.name||'Attack')}</h3>${howAttack(a)}`});
document.addEventListener('click',e=>{const tr=e.target.closest('tr.atr');if(!tr||e.target.closest('button')||tr.closest('.pnl.editing'))return;hideTip();if(tr.dataset.tr)trPop(tr.dataset.tr);else if(tr.dataset.sp)atkPop(tr.dataset.sp);else{const a=S.attacks.find(x=>x.id===tr.dataset.k);if(a)atkPop(a.name.trim(),a.id)}});

function cpLines(sp,L){const fxr=cpFx(sp,L);return fxr+cpLines0(sp,L)}
function cpFx(sp,L){const e=spFx(sp,L);if(!e)return'';const s=fxSum(e)||e.note||'';const self=/^(self|touch)/i.test(sp.r||'');return sp.l&&+sp.l?`<label class="row cpfx"><input type="checkbox" id="cpfx"${self?' checked':''}> Add to my conditions <span class="note">(${esc(s.length>80?s.slice(0,80)+'…':s)})</span></label>`:`<div class="row cpfx"><button data-a="cpfxgo" data-k="${esc(sp.n)}">Add to my conditions</button> <span class="note">${esc(s.length>80?s.slice(0,80)+'…':s)}</span></div>`}
function cpLines0(sp,L){const ab=ABN[cab()]||'casting',o=[];const why=t=>` <span class="note">(${t})</span>`;
  const RB=(r)=>ST('dice')?`<button class="rbtn" data-a="rollsp" data-k="${esc(sp.n)}" data-r="${r}" title="Roll it">🎲</button>`:'';
  if(sp.at)o.push(`<div class="rl">${RB('atk')}<b>Make a ${esc(sp.at)} spell attack:</b> <span class="dx">1d20 ${sg(atk())}</span>${why(`prof. bonus + ${ab} mod`)}</div>`);
  if(sp.dc)o.push(`<div class="rl"><b>Ask for a ${esc(String(sp.dc).toUpperCase())} save:</b> <span class="dx">DC ${dc()}</span>${why(`8 + prof. bonus + ${ab} mod${sp.ds==='half'?'; half damage on a success':sp.ds==='none'?'; no effect on a success':''}`)}</div>`);
  rollsAt(sp,L).forEach((r,ri)=>{const heal=/heal/i.test(r.label);o.push(`<div class="rl">${RB('d'+ri)}<b>Roll ${heal?'healing':'damage'}:</b> <span class="dx">${esc(r.expr)}</span> ${esc(heal?'':(r.short?r.short+' damage':'damage'))}${r.label&&!/^(damage|healing)/i.test(r.label)?why(esc(r.label)):''}</div>`)});
  if(!o.length)o.push(`<div class="rl">No roll needed. See the description.</div>`);return o.join('')}
function cpSlots(sp,L){const mx=slotMax(),pk=pact(),m=mx[L-1]||0,left=m-(S.used[L]||0),pl=pk&&pk.l>=sp.l?pk.n-S.pactUsed:0;
  return`${m?`<button class="go" data-a="cpspend" data-k="${esc(sp.n)}" ${left<1?'disabled':''}>Spend a ${ORD[L]}-level slot (${Math.max(0,left)}/${m} left)</button>`:`<span class="note">No ${ORD[L]}-level slots.</span>`}${pk&&pk.l===L&&pk.l>=sp.l?`<button data-a="cpspend" data-k="${esc(sp.n)}" data-p="1" ${pl<1?'disabled':''}>Use a pact slot (${pl}/${pk.n})</button>`:''}`}
function castPanel(n){const sp=spell(n);if(!sp)return;const L0=sp.l||0;
  openM(`<h3>${esc(sp.n)}</h3><p class="note" style="margin:2px 0 10px">${esc(sp.ct||'')} · ${esc(sp.r||'')} · ${esc(sp.du||'')}${sp.co?' · Concentration':''}${sp.ri?' · Ritual':''}</p>${S.spells.some(s=>s.n===sp.n)?'':`<p class="note" style="margin:0 0 10px;color:#c62828">${esc(sp.n)} isn’t in your spell list.</p>`}${L0?`<label class="row cplv">Cast at level <input id="cpl" type="number" min="${L0}" max="9" value="${L0}" data-k="${esc(sp.n)}" aria-label="Spell slot level"></label>`:''}<div id="cplines">${cpLines(sp,L0||1)}</div><div class="row" style="margin-top:12px" id="cpbtn">${L0?cpSlots(sp,L0):''}<button data-a="info" data-k="${esc(sp.n)}">ⓘ Description</button></div>`)}
document.addEventListener('input',e=>{if(e.target.id!=='cpl')return;const sp=spell(e.target.dataset.k);let L=parseInt(e.target.value,10);if(!sp||isNaN(L))return;L=Math.max(sp.l,Math.min(9,L));$('cplines').innerHTML=cpLines(sp,L);const b=$('cpbtn');b.innerHTML=cpSlots(sp,L)+'<button data-a="info" data-k="'+esc(sp.n)+'">ⓘ Description</button>'});

document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey))return;const k=e.key.toLowerCase();if(k!=='z'&&k!=='y')return;const t=e.target;if(t.matches&&t.matches('input:not([readonly]):not([type=checkbox]),textarea:not([readonly]),select'))return;e.preventDefault();const red=k==='y'||e.shiftKey;const b=$(red?'redob':'undob');if(b&&!b.disabled)b.click()});

function rnd(n){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n+1}
function exprParts(expr,lab){const P=[];const e=String(expr).replace(/−/g,'-');const re=/([+-])?\s*(\d*)d(\d+)|([+-])?\s*(\d+)/g;let m;while((m=re.exec(e))){if(m[3])P.push({label:`${m[2]||1}d${m[3]}`,n:+(m[2]||1),d:+m[3],sg:m[1]==='-'?-1:1});else P.push({label:lab||'Modifier',v:(m[4]==='-'?-1:1)*+m[5]})}return P}
let lastRoll=null;
// Savage Attacks (2014 half-orc): a melee weapon crit rolls one more weapon die
function savageDie(a,P){const f=trTexts().find(([n,t])=>/critical hit with a melee weapon attack, you can roll one of the weapon.s damage dice one additional time/i.test(t));if(!f)return null;
  const w=wpnLookup(String(a.name||'').replace(/\s*\((?:1h|2h|thrown|melee|ranged)\)\s*$/i,''));if(/\(thrown\)|\(ranged\)/i.test(a.name||'')||w&&w.kind==='r'||!w&&!/melee/i.test(a.name||''))return null;const d=P.find(p=>p.d);return d?{d:d.d,n:f[0]}:null}
function showRoll(spec){lastRoll=spec;let tot=0,nat=null,rows=[];
  for(const p of spec.parts){if(p.d){const r=Array.from({length:p.n*(spec.crit?2:1)},()=>rnd(p.d));const v=r.reduce((a,b)=>a+b,0)*(p.sg||1);tot+=v;if(p.d===20&&p.n===1&&!spec.crit)nat=r[0];rows.push(`<tr><td>${spec.crit?p.n*2+'d'+p.d:esc(p.label)}</td><td class="rr">${r.length>1?`[${r.join(', ')}] `:''}<b>${v}</b></td></tr>`)}else if(p.v){tot+=p.v;rows.push(`<tr><td>${esc(p.label)}</td><td class="rr"><b>${sg(p.v)}</b></td></tr>`)}}
  if(spec.crit&&spec.sav){const v=rnd(spec.sav.d);tot+=v;rows.push(`<tr><td>1d${spec.sav.d} ${esc(spec.sav.n)}</td><td class="rr"><b>${v}</b></td></tr>`)}
  if(spec.min!=null)tot=Math.max(spec.min,tot);
  const note=nat===20&&spec.d20?'<p class="nat n20">Natural 20!'+(spec.atk?' Critical hit: roll damage with double dice.':'')+'</p>':nat===1&&spec.d20?'<p class="nat n1">Natural 1.'+(spec.atk?' Automatic miss.':'')+'</p>':'';
  $('rmb').innerHTML=`<h3>${esc(spec.title)}</h3><div class="rtot">${tot}</div>${spec.after?`<p class="note" style="text-align:center">${spec.after(tot,nat)}</p>`:''}${note}<table class="rtab">${rows.join('')}<tr class="rsum"><td>Total</td><td class="rr"><b>${tot}</b></td></tr></table><div class="row" style="margin-top:10px;justify-content:center">${spec.again===false?'':'<button data-a="ragain">🎲 Roll again</button>'}${spec.dmg&&!spec.crit?'<button data-a="rcrit">Critical (double dice)</button>':''}</div>`;$('rov').hidden=false;return{tot,nat}}
function d20spec(title,parts,extra){let X=[];try{X=(extra&&extra.atk)||/attack/i.test(title)?fxDice('atk'):/saving throw/i.test(title)?fxDice('sv'):[]}catch(e){}return Object.assign({title,d20:true,parts:[{label:'d20',n:1,d:20},...parts.filter(p=>p.v),...X]},extra||{})}
function rollFor(key){const [t,k]=key.split(':');
  if(t==='sk'){const a=(SK.find(x=>x[0]===k)||[])[1],p=S.skills[k]||0;showRoll(d20spec(`${k} check`,[{label:`${ABN[a]} mod`,v:mod(a)},{label:p==2?'Proficiency ×2 (expertise)':'Proficiency',v:pb()*p},{label:'Misc bonus',v:bn('sk',k)}]))}
  else if(t==='sv'){const p=S.saves.includes(k);showRoll(d20spec(`${ABN[k]} saving throw`,[{label:`${ABN[k]} mod`,v:mod(k)},{label:'Proficiency',v:p?pb():0},{label:'Misc bonus',v:bn('sv',k)}]))}
  else if(t==='ab')showRoll(d20spec(`${ABN[k]} check`,[{label:`${ABN[k]} mod`,v:mod(k)}]));
  else if(t==='ds'){const r=showRoll({title:'Death saving throw',d20:true,again:false,parts:[{label:'d20',n:1,d:20}]});const v=r.tot;let msg;
    act('',()=>{if(v===20){S.hp.cur=Math.max(1,S.hp.cur);S.ds={s:0,f:0};msg='Natural 20: you regain 1 hit point and wake up.'}else if(v===1){S.ds.f=Math.min(3,S.ds.f+2);msg='Natural 1: two failures.'}else if(v>=10){S.ds.s=Math.min(3,S.ds.s+1);msg='Success, marked.'}else{S.ds.f=Math.min(3,S.ds.f+1);msg='Failure, marked.'}
      if(S.ds.s>=3)msg+=' Three successes: you are stable.';if(S.ds.f>=3)msg+=' Three failures: your character dies.'});
    $('rmb').querySelector('.rtot').insertAdjacentHTML('afterend',`<p class="note" style="text-align:center">${msg}</p>`)}
  else if(t==='hd'){const left=S.level-S.hdUsed;if(left<=0){toast('No hit dice left. A long rest gets some back.');return}const ds=classes().map(c=>+c.hd).filter(Boolean),d=ds.length?Math.max(...ds):8;
    const r=showRoll({title:'Spend a hit die',again:false,min:0,parts:[{label:'d'+d,n:1,d},{label:'Constitution mod',v:mod('con')}]});let g=0;
    act('',()=>{S.hdUsed++;const mx=+S.hp.max||0,c=+S.hp.cur||0;g=Math.max(0,Math.min(r.tot,mx-c));S.hp.cur=c+g});
    $('rmb').querySelector('.rtot').insertAdjacentHTML('afterend',`<p class="note" style="text-align:center">+${g} hit points (${S.hp.cur} / ${S.hp.max}). ${S.level-S.hdUsed} hit dice left.${ds.length>1&&new Set(ds).size>1?` Rolled your largest die (d${d}).`:''}</p>`)}}
document.addEventListener('click',e=>{if(!ST('dice'))return;const el=e.target.closest('[data-roll],li[data-tip^="sk:"],li[data-tip^="sv:"]');if(!el||e.target.closest('button,input,select,textarea'))return;if(ui.ed.abil&&el.matches('.ab'))return;hideTip();rollFor(el.dataset.roll||el.dataset.tip)});

document.addEventListener('keydown',e=>{const n=e.target.closest&&e.target.closest('.spr .nm[data-a]');if(n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();n.click()}});

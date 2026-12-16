function renderSpells(){queueMicrotask(applyEd);try{renderSpDue()}catch(e){}renderSpAtk();renderSettings();
  $('scls').value=[S.sub,S.cls].filter(Boolean).join(' ');
  $('sinfo').innerHTML=`<div><select data-f="castAb" aria-label="Spellcasting ability">${AB.map(a=>`<option value="${a}"${a===S.castAb?' selected':''}>${ABN[a]}</option>`).join('')}</select><span class="lb">Spellcasting ability</span></div><div><b>${dc()}</b><span class="lb">Spell save DC</span></div><div><b>${sg(atk())}</b><span class="lb">Spell attack bonus</span></div><div><b>${S.spells.filter(s=>{const sp=spell(s.n);return s.p&&sp&&sp.l>0}).length}${prepLim()?` / ${prepLim()}`:''}</b><span class="lb">Prepared spells</span></div><div><select data-f="prog" aria-label="Slot progression">${Object.entries(PROG).map(([k,v])=>`<option value="${k}"${k===S.prog?' selected':''}>${v}</option>`).join('')}</select><span class="lb">Slot progression</span></div>`;
  const mx=slotMax(),pk=pact();const by=Array.from({length:10},()=>[]);
  S.spells.forEach(s=>{const c=spCan(s.n);if(c!==s.n&&!S.spells.some(x=>x.n===c))s.n=c;});S.spells.forEach(s=>{const sp=spell(s.n);by[sp?sp.l:1].push([s,sp])});
  const blk=l=>{const arr=by[l].sort((a,b)=>a[0].n.localeCompare(b[0].n));const n=mx[l-1]||0,u=S.used[l]||0,isP=pk&&pk.l===l;
    const head=l===0?`<div class="lvh"><span class="n">0</span><span class="t"><b class="lb" style="text-align:left">Cantrips</b></span></div>`:
    `<div class="lvh"><span class="n">${l}</span><span class="tot"><span class="adj"><button data-a="sadj" data-k="${l}" data-d="-1" aria-label="Remove a ${ORD[l]} level slot" ${n<1?'disabled':''}>−</button><b title="${S.slotAdj[l]?`${baseSlots()[l-1]||0} from your class, ${sg(S.slotAdj[l])} adjusted`:'From your class and level'}">${n}${S.slotAdj[l]?'*':''}</b><button data-a="sadj" data-k="${l}" data-d="1" aria-label="Add a ${ORD[l]} level slot">+</button></span>${isP?`<span class="adj" style="font-size:11px"><button data-a="padj" data-d="-1" aria-label="Remove a pact slot" ${pk.n<1?'disabled':''}>−</button><small>${pk.n} pact${S.pactAdj?'*':''}</small><button data-a="padj" data-d="1" aria-label="Add a pact slot">+</button></span>`:''}<span class="lbm" style="font-size:10px">Slots total</span></span><span class="t"><span class="pips">${Array.from({length:n},(_,j)=>`<button class="pip spip${j<n-u?' on':''}" data-a="spip" data-k="${l}" data-i="${j}" aria-label="${ORD[l]} level slot ${j+1}"></button>`).join('')}${isP?Array.from({length:pk.n},(_,j)=>`<button class="pip${j<pk.n-S.pactUsed?' on':''}" data-a="ppip" data-i="${j}" aria-label="Pact slot ${j+1}" style="border-radius:50%"></button>`).join(''):''}</span><span class="lbm" style="font-size:11px">${n||isP?'Slots available, click to mark':'No slots at this level'}</span></span>${arr.length?`<span class="prepc" data-tip="prepl"><b>${arr.filter(([s])=>s.p).length}/${arr.length}</b><span>prepared</span></span>`:''}</div>`;
    const rows=arr.map(([s,sp])=>`<div class="spr">${l?`<button class="prep${s.p?' on':''}" data-a="prep" data-k="${esc(s.n)}" aria-label="Prepared"></button>`:''}<span class="nm"${sp?` data-a="cast" data-k="${esc(s.n)}" data-tip="spd:${esc(s.n)}" role="button" tabindex="0"`:''}>${esc(s.n)}${sp?`<span class="tg">${esc(tags(sp,l||1).join(' · '))}</span>`:'<span class="tg">Loading…</span>'}</span><button class="ico eo" data-a="sdel" data-k="${esc(s.n)}" aria-label="Remove ${esc(s.n)}">✕</button></div>`).join('');
    const pad=Math.max(0,(l===0?4:l<=2?5:3)-arr.length);
    return`<div class="lvb">${head}${rows}${'<div class="empty"></div>'.repeat(pad)}</div>`};
  $('scols').innerHTML=`<div>${blk(0)}${blk(1)}${blk(2)}</div><div>${blk(3)}${blk(4)}${blk(5)}</div><div>${blk(6)}${blk(7)}${blk(8)}${blk(9)}</div>`;
}
function tags(sp,slot){const t=[];if(sp.at)t.push(`${sp.at} atk ${sg(atk())}`);if(sp.dc)t.push(`DC ${dc()} ${sp.dc}`);rollsAt(sp,slot).forEach(r=>t.push(r.expr+(r.short?' '+r.short:'')));if(sp.co)t.push('Conc.');if(sp.ri)t.push('Ritual');if(sp.custom)t.push('Custom');return t}
function pick(tbl,k){const ks=Object.keys(tbl).map(Number).filter(x=>x<=k).sort((a,b)=>a-b);return ks.length?tbl[ks[ks.length-1]]:tbl[Object.keys(tbl)[0]]}
const fixMod=d=>d.replace(/\s*\+\s*MOD/,()=>' '+(cmod()<0?'− ':'+ ')+Math.abs(cmod())).replace(/ \+ 0$/,'');
function addDice(base,up,t){if(!up||t<=0)return base;const m=/^(\d+)d(\d+)(.*)$/.exec(base.trim()),u=/^(\d+)d(\d+)$/.exec(up.trim());if(m&&u&&m[2]===u[2])return`${+m[1]+t*u[1]}d${m[2]}${m[3]}`;if(u)return`${base} + ${t*u[1]}d${u[2]}`;return`${base} + ${up} ×${t}`}
function rollsAt(sp,slot){
  if(sp.custom)return(sp.rolls||[]).filter(r=>r.dice).map(r=>({label:r.label||'Roll',expr:fixMod(sp.l===0?addDice(r.dice,r.up,[5,11,17].filter(x=>S.level>=x).length):addDice(r.dice,r.up,slot-sp.l)),short:r.type==='healing'?'heal':(r.type||'')}));
  let d=null,label='',short='';if(sp.ds_c)d=pick(sp.ds_c,S.level);else if(sp.ds_l)d=pick(sp.ds_l,slot);else if(sp.hl){d=pick(sp.hl,slot);label='Healing';short='heal'}
  if(!d)return[];if(!label){label=`Damage${sp.dt?' ('+sp.dt.toLowerCase()+')':''}`;short=sp.dt?sp.dt.toLowerCase():''}return[{label,expr:fixMod(d),short}]}
function slotsLeft(l){const mx=slotMax();let n=0;for(let i=l;i<=9;i++)n+=Math.max(0,(mx[i-1]||0)-S.used[i]);const pk=pact();if(pk&&pk.l>=l)n+=pk.n-S.pactUsed;return n}

// spell search filters (level, school, casting time, concentration, ritual, components); 'all'/'any' = no filter; not remembered between visits
var SPX={l:'all',sc:'all',ct:'all',co:'any',ri:'any',nc:[]};
var SPXD={l:['Level',()=>ORD.map((o,i)=>[String(i),i?o+' level':'Cantrip'])],sc:['School',()=>SCHOOLS.map(x=>[x,x])],ct:['Casting time',()=>[['a','Action'],['b','Bonus action'],['r','Reaction'],['l','Longer (minutes or hours)']]]};
function spxCt(s){const c=(s.ct||'').toLowerCase();return/bonus/.test(c)?'b':/reaction/.test(c)?'r':/^1 action|^action/.test(c)?'a':'l'}
function spxOn(){return SPX.l!=='all'||SPX.sc!=='all'||SPX.ct!=='all'||SPX.co!=='any'||SPX.ri!=='any'||SPX.nc.length>0}
function spxOk(s){const sc=(SCHOOLS.find(x=>x.toLowerCase()===(s.sc||'').toLowerCase())||s.sc||'');
  return(SPX.l==='all'||SPX.l.includes(String(+s.l||0)))&&(SPX.sc==='all'||SPX.sc.includes(sc))&&(SPX.ct==='all'||SPX.ct.includes(spxCt(s)))
    &&(SPX.co==='any'||(SPX.co==='yes')===!!+s.co)&&(SPX.ri==='any'||(SPX.ri==='yes')===!!+s.ri)&&!SPX.nc.some(c=>(s.c||'').toUpperCase().includes(c))}
function spxLab(k){const o=SPXD[k][1](),v=SPX[k];return v==='all'?'All':!v.length?'None':v.length<=2?v.map(x=>(o.find(y=>y[0]===x)||[,x])[1].replace(' level','').replace(/ \(.*/,'')).join(', '):`${v.length} picked`}
function spxRender(){const box=$('spx');if(!box)return;const open=[...box.querySelectorAll('.cfp')].filter(p=>!p.hidden).map(p=>p.id);
  const dd=k=>{const[t,f]=SPXD[k],v=SPX[k],on=x=>v==='all'||v.includes(x);return`<div class="menu cf"><button data-a="cfm" data-k="spx${k}" aria-haspopup="true" aria-expanded="false" id="spx${k}b"${v!=='all'?' class="on"':''}>${t}: ${esc(spxLab(k))} ▾</button><div id="spx${k}p" class="cfp" hidden><label class="cfa"><input type="checkbox" data-spxall="${k}"${v==='all'?' checked':''}> <b>Any</b></label>${f().map(([x,l])=>`<label><input type="checkbox" data-spx="${k}" value="${esc(x)}"${on(x)?' checked':''}> ${esc(l)}</label>`).join('')}</div></div>`};
  const tri=(k,t)=>`<div class="spx3"><b>${t}</b>${[['any','Any'],['yes','Only'],['no','None']].map(([v,l])=>`<label><input type="radio" name="spx${k}" data-spxr="${k}" value="${v}"${SPX[k]===v?' checked':''}> ${l}</label>`).join('')}</div>`;
  const mo=(SPX.co!=='any')+(SPX.ri!=='any')+SPX.nc.length;
  box.innerHTML=dd('l')+dd('sc')+dd('ct')+`<div class="menu cf"><button data-a="cfm" data-k="spxm" aria-haspopup="true" aria-expanded="false" id="spxmb"${mo?' class="on"':''}>More${mo?` (${mo})`:''} ▾</button><div id="spxmp" class="cfp" hidden>${tri('co','Concentration')}${tri('ri','Ritual')}<div class="spx3"><b>Leave out spells needing</b>${[['V','Verbal'],['S','Somatic'],['M','Material']].map(([c,l])=>`<label><input type="checkbox" data-spxnc value="${c}"${SPX.nc.includes(c)?' checked':''}> ${l}</label>`).join('')}</div></div></div>`+(spxOn()?'<button class="sm2" data-a="spxclr">Clear filters</button>':'');
  for(const id of open){const p=$(id);if(p){p.hidden=false;const b=p.previousElementSibling;if(b)b.setAttribute('aria-expanded','true')}}}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.closest||!t.closest('#spx'))return;const d=t.dataset;
  if(d.spxall)SPX[d.spxall]=t.checked?'all':[];
  else if(d.spx){const k=d.spx,o=SPXD[k][1](),v=[...document.querySelectorAll(`[data-spx="${k}"]`)].filter(x=>x.checked).map(x=>x.value);SPX[k]=v.length===o.length?'all':v}
  else if(d.spxr)SPX[d.spxr]=t.value;
  else if('spxnc' in d)SPX.nc=[...document.querySelectorAll('[data-spxnc]')].filter(x=>x.checked).map(x=>x.value);
  else return;spxRender();hits()});
function hits(){try{spfRender()}catch(e){}try{if(!$('spx').firstChild)spxRender()}catch(e){}const q=$('q').value.trim().toLowerCase(),fl=spxOn();if(!SP||!q&&!fl){$('hits').innerHTML=(q||fl)&&!SP?'<p class="note">Loading spells…</p>':'';return}
  const have=new Set(S.spells.map(s=>s.n)),oc=$('onlycls').checked,MAX=60;
  const ed=SPF;const all=SPL.filter(s=>(!q||s.n.toLowerCase().includes(q))&&(!oc||s.lib&&!s.cl.length||classes().some(x=>s.cl.includes(x.cls)))&&(ed==='all'||ed.includes(spfKey(s)))&&spxOk(s)).map(s=>{const l=s.n.toLowerCase();return[!q?+s.l||0:l.startsWith(q)?0:new RegExp('\\b'+reEsc(q)).test(l)?1:2,s]}).sort((x,y)=>x[0]-y[0]||x[1].n.replace(' (2024)','').localeCompare(y[1].n.replace(' (2024)',''))||(x[1].v||0)-(y[1].v||0)).map(x=>x[1]),r=all.slice(0,MAX);
  $('hits').innerHTML=r.length?r.map(sp=>`<div class="hit"><button class="lnk nm" data-a="info" data-k="${esc(sp.n)}" data-tip="spi:${esc(sp.n)}">${esc(sp.n)}</button><span class="tag">${sp.l?ORD[sp.l]+' level':'Cantrip'}</span><span class="tag">${esc(sp.sc)}</span>${+sp.co?'<span class="tag" title="Concentration">C</span>':''}${+sp.ri?'<span class="tag" title="Ritual">R</span>':''}${sp.lib?`<span class="tag" title="Homebrew">${esc(sp.src||'Homebrew')}</span>`:`<span class="tag ${sp.v===2024?'v24':'v14'}">${sp.v===2024?'SRD 5.2 · 2024':'SRD 5.1 · 2014'}</span>`}${have.has(sp.n)?'<span class="tag">Added</span>':`<button data-a="sadd" data-k="${esc(sp.n)}">Add</button>`}</div>`).join('')+(all.length>MAX?`<p class="note">Showing ${MAX} of ${all.length}. Type or filter to narrow it down.</p>`:''):`<p class="note">No spells match${SPF!=='all'||fl?' the filters picked':''}${oc?` for ${esc(classes().map(x=>x.cls).join(' or '))} (untick “Only my class” to search all)`:''}. You can add it on the Compendium tab with “Add to compendium”.</p>`}

function md(t){return esc(t).replace(/\*\*\*(.+?)\*\*\*/g,'<b>$1</b>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')}
function openM(h){$('ov').dataset.imp='';$('ov').querySelector('.modal').classList.remove('mwide');$('mb').innerHTML=h;if(SF)queueMicrotask(()=>{if(SF&&!$(SF.el))SF=null;else if(SF&&SF.dirty)sfShow()});$('ov').hidden=false;$('ov').querySelector('.x').focus({preventScroll:true})}
function closeM(){
  SF=null;const im=$('ov').dataset.imp;let returnToScan=false;
  if(im&&SCAN){try{
    if(document.querySelector('#mb [data-scan]'))scanRead();
    else if($('cform')&&$('cform').dataset.scani!=null){scanSpSave($('cform'));returnToScan=true}
    else if(CE&&CE.ctx&&CE.ctx.scan&&$('cen')){const x=ceRead(),[k,i]=CE.ctx.scan,o=SCAN[k][i];SCAN[k][i]={...x,_off:o._off,_pg:o._pg,_chk:o._chk,_was:o._was,_fx:o._fx,_fxp:o._fxp,_ok:o._ok};CE=null;returnToScan=true}
    else if(RBE&&RBE._scanI!=null&&$('rbn')){rbRead();delete RBE._scanI;RBE=null;returnToScan=true}
  }catch(e){console.warn('Could not preserve homebrew edit before returning to import review:',e)}}
  $('ov').hidden=true;$('ov').dataset.imp='';$('ov').querySelector('.modal').classList.remove('mwide');
  if(im&&IMP){IMP.min=returnToScan?0:1;if(returnToScan)IMP.ask=0;impChip()}
  if(returnToScan)scanReview();
}
function info(n){const sp=spell(n);if(!sp)return;const mine=S.spells.some(s=>s.n===n);openM(`<h3>${esc(sp.n)}</h3><p class="note" style="margin:4px 0 0">${sp.l?ORD[sp.l]+'-level ':''}${esc((sp.sc||'').toLowerCase())}${sp.l?'':' cantrip'}${sp.ri?' (ritual)':''}${sp.custom?' · custom spell':''}</p>
<dl class="meta"><dt>Casting time</dt><dd>${esc(sp.ct)}</dd><dt>Range</dt><dd>${esc(sp.r)}${sp.ae?' ('+esc(sp.ae)+')':''}</dd><dt>Components</dt><dd>${esc((sp.c||'').split('').join(', '))}${sp.m?' ('+esc(sp.m)+')':''}</dd><dt>Duration</dt><dd>${sp.co?'Concentration, ':''}${esc(sp.du)}</dd>${sp.cl&&sp.cl.length?`<dt>Classes</dt><dd>${esc(sp.cl.join(', '))}</dd>`:''}</dl>
<div class="desc">${(sp.d||'').split('\n\n').map(p=>`<p>${rtLink(p,{md:true,self:'s:'+rtBase(sp.n)})}</p>`).join('')}${sp.h?`<p><b>At higher levels.</b> ${rtLink(sp.h,{md:true,self:'s:'+rtBase(sp.n)})}</p>`:''}</div>
<div class="row"><button class="sp-b" data-a="cast" data-k="${esc(n)}">Cast ${esc(n)}</button>${mine?'':`<button data-a="sadd" data-k="${esc(n)}">Add to my spells</button>`}${sp.custom?`<button data-a="cedit" data-k="${esc(n)}">Edit custom spell</button>`:''}</div>`)}
function castMenu(n){const sp=spell(n);if(!sp)return;if(!sp.l){doCast(sp,0,'cantrip');return}
  const mx=slotMax(),pk=pact();let o='';
  for(let i=sp.l;i<=9;i++){const m=mx[i-1]||0;if(!m)continue;const left=m-S.used[i];o+=`<button data-a="castAt" data-k="${esc(n)}" data-s="${i}" ${left<1?'disabled':''}><span><b>${ORD[i]} level</b>${i>sp.l?' (upcast)':''}</span><span class="tag">${left}/${m} left</span></button>`}
  if(pk&&pk.l>=sp.l)o+=`<button data-a="castAt" data-k="${esc(n)}" data-s="${pk.l}" data-p="1" ${pk.n-S.pactUsed<1?'disabled':''}><span><b>Pact slot</b> (${ORD[pk.l]} level)</span><span class="tag">${pk.n-S.pactUsed}/${pk.n} left</span></button>`;
  if(sp.ri)o+=`<button data-a="castAt" data-k="${esc(n)}" data-s="${sp.l}" data-r="1"><span><b>As a ritual</b> (no slot, +10 minutes)</span><span class="tag">Free</span></button>`;
  o+=`<button data-a="castAt" data-k="${esc(n)}" data-s="${sp.l}" data-x="1"><span>Without a slot (scroll, item or feature)</span><span class="tag">Free</span></button>`;
  openM(`<h3>Cast ${esc(sp.n)}</h3><p class="note">Choose the slot level to spend.</p><div class="opts">${o}</div>`)}
function doCast(sp,slot,how){
  const L=slot||sp.l,spent=how==='slot'||how==='pact';
  if(spent)act(`Cast ${sp.n} with a ${ORD[slot]}-level ${how==='pact'?'pact ':''}slot.`+concMsg(sp),()=>{if(how==='slot')S.used[slot]++;else S.pactUsed++;concSet(sp)});else if(sp.co&&ST('condAuto')&&S.conc!==sp.n){const m=concMsg(sp);act(`Concentrating on ${sp.n}.`+m,()=>concSet(sp))}
  const lines=[];
  if(sp.at)lines.push(rl(`Make a ${sp.at} spell attack`,`1d20 + ${atk()}`));
  if(sp.dc)lines.push(`<div class="rl"><b>Targets make a ${ABN[sp.dc.toLowerCase()]||esc(sp.dc)} saving throw against DC ${dc()}.</b>${sp.ds==='half'?'<br>On a success they take half damage.':sp.ds==='none'?'<br>On a success the spell has no effect on them.':''}</div>`);
  const rs=rollsAt(sp,L);rs.forEach(r=>lines.push(rl(r.label,r.expr)));
  if(!sp.at&&!sp.dc&&!rs.length)lines.push(`<div class="rl">No roll needed. Open ⓘ for the full effect.</div>`);
  if(L>sp.l&&sp.h&&!sp.ds_l&&!sp.hl&&!(sp.custom&&(sp.rolls||[]).some(r=>r.up)))lines.push(`<div class="rl"><b>Upcast at ${ORD[L]} level.</b> ${md(sp.h)}</div>`);
  if(sp.co)lines.push(`<div class="rl"><b>Concentration.</b> Casting this ends any other concentration spell you're holding.</div>`);
  if(sp.l>0&&/wild magic/i.test(S.sub)&&S.cls==='Sorcerer')lines.push(rl('Wild Magic Surge check if your DM asks (surge on a 1)','1d20'));
  openM(`<h3>${esc(sp.n)}${sp.l?` at ${ORD[L]} level`:''}</h3><p class="note">${how==='ritual'?'Cast as a ritual, no slot spent. ':how==='free'?'No slot spent. ':how==='cantrip'?'Cantrip, no slot spent. ':`Slot spent. ${slotsLeft(1)} slot${slotsLeft(1)===1?'':'s'} left in total. `}${esc(sp.ct)} · ${esc(sp.r)}${sp.ae?' · '+esc(sp.ae):''} · ${esc(sp.du)}</p>${lines.join('')}<div class="row" style="margin-top:12px"><button data-a="info" data-k="${esc(sp.n)}">ⓘ Full description</button>${spent?'<button data-a="undocast">Undo, refund the slot</button>':''}</div>`)}
function rl(label,expr){return`<div class="rl"><b>${esc(label)}:</b> <span style="font-size:18px">${esc(expr)}</span> </div>`}

const SCHOOLS=['Abjuration','Conjuration','Divination','Enchantment','Evocation','Illusion','Necromancy','Transmutation'];
const CTS=['1 action','1 bonus action','1 reaction','1 minute','10 minutes','1 hour','8 hours','12 hours','24 hours'];
const RANGES=['Self','Touch','5 feet','10 feet','15 feet','30 feet','60 feet','90 feet','100 feet','120 feet','150 feet','300 feet','500 feet','1 mile','Sight','Unlimited'];
const AOES=['cone','cube','cylinder','emanation','line','sphere'];
const DURS=['Instantaneous','1 round','1 minute','10 minutes','1 hour','8 hours','24 hours','7 days','Until dispelled','Special'];
const DTYPES=['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'];
const DIE=[4,6,8,10,12,20];
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const opts=(list,val,lab=x=>x)=>list.map(x=>`<option value="${esc(x)}"${String(x)===String(val)?' selected':''}>${esc(lab(x))}</option>`).join('');
function selOther(name,list,val){const has=list.includes(val)||!val;return`<select name="${name}">${opts(list,has?(val||list[0]):'')}<option value="__o"${has?'':' selected'}>Other…</option></select><input name="${name}_o" placeholder="Type it in" value="${has?'':esc(val)}"${has?' hidden':''}>`}
const chip=(name,label,on)=>`<label class="chip"><input type="checkbox" name="${name}"${on?' checked':''}>${label}</label>`;
function parseRoll(r){if(r.n)return r;const o={n:1,die:6,bonus:0,mod:false,type:'',lab:r.label||'',un:0,ud:6};const m=/^(\d+)d(\d+)\s*(.*)$/.exec((r.dice||'').trim());if(m){o.n=+m[1];o.die=+m[2];o.mod=/MOD/.test(m[3]);const b=m[3].replace(/[+]?\s*MOD/,'').replace(/\s/g,'');o.bonus=parseInt(b,10)||0}const u=/^(\d+)d(\d+)$/.exec((r.up||'').trim());if(u){o.un=+u[1];o.ud=+u[2]}const t=DTYPES.find(t=>(r.label||'').toLowerCase().startsWith(t));if(t){o.type=t;o.lab=(r.label||'').replace(new RegExp('^'+t+'( damage)?\\s*','i'),'').replace(/^\((.*)\)$/,'$1')}else if(/^heal/i.test(r.label||'')){o.type='healing';o.lab=''}return o}
let rIdx=0;
function rollRow(r){const o=parseRoll(r||{}),i=rIdx++;return`<div class="rrow" data-i="${i}"><div class="dice"><input name="n${i}" type="number" min="1" value="${o.n}" aria-label="Number of dice"><select name="d${i}" aria-label="Die">${opts(DIE,o.die,d=>'d'+d)}</select><span>+</span><input name="b${i}" type="number" value="${o.bonus||''}" placeholder="0" aria-label="Flat bonus">${chip('m'+i,'+ casting modifier',o.mod)}</div>
<div class="dice"><select name="t${i}" aria-label="Damage type"><option value="">No damage type</option>${opts(DTYPES,o.type,x=>cap(x)+' damage')}<option value="healing"${o.type==='healing'?' selected':''}>Healing</option></select><input name="l${i}" value="${esc(o.lab)}" placeholder="When, e.g. on a hit (optional)" style="flex:1 1 160px"></div>
<div class="dice up"><span class="uplab">At higher levels, add</span><input name="un${i}" type="number" min="0" value="${o.un||''}" placeholder="0" aria-label="Extra dice"><select name="ud${i}" aria-label="Extra die">${opts(DIE,o.ud,d=>'d'+d)}</select><span class="upsuf">per slot level above</span><button type="button" class="sm2" data-a="rrdel" style="margin-left:auto">Remove roll</button></div></div>`}
function parseFeat(txt){const T=txt.replace(/\r/g,'').replace(/[‘’]/g,"'").trim();let L=T.split('\n');
  while(L.length&&!L[0].trim())L.shift();let head=(L.shift()||'').trim(),title=head,source='',lvl='';
  const lm=head.match(/^(?:level|lvl\.?)\s*(\d+)\s*[:.\-]\s*/i);if(lm){lvl=lm[1];title=head.slice(lm[0].length)}
  const bm=title.match(/\s+((?:[A-Z][A-Za-z&]{1,8}(?:'\d{2})?)\s*,?\s*(?:p(?:g|age)?\.?\s*\d+)|[A-Z]{2,8}'\d{2})\s*$/);if(bm){source=bm[1].trim();title=title.slice(0,bm.index)}
  const pm=title.match(/^(.*?)\s*\(([^)]+)\)\s*$/);if(pm&&!source){title=pm[1];source=pm[2]}
  let body=L.join('\n');
  if(!L.join('').trim()){const im=head.match(/^([^.:]{2,60})[.:]\s+(.+)$/s);if(im&&!lm){title=im[1];body=im[2]}}
  body=body.replace(/^\s*source\s*:\s*(.+)$/im,(m,x)=>{if(!source)source=x.trim();return''});
  const paras=body.split(/\n\s*\n/).map(p=>p.split('\n').map(x=>x.trim()).filter(Boolean).reduce((a,x)=>a&&!/^([•\-*]|\d+\.)\s/.test(x)?a+' '+x:(a?a+'\n':'')+x,'')).filter(Boolean);
  if(lvl)source='Level '+lvl+(source?', '+source:'');
  return{title:title.trim().replace(/[.:]$/,''),source,text:paras.join('\n\n')}}
function customForm(n,pre,si){const c=pre||(n?S.custom.find(x=>x.n===n):null)||{n:'',l:1,sc:'Evocation',ct:'1 action',r:'60 feet',c:'VS',du:'Instantaneous',co:0,ri:0,d:'',h:'',rolls:[{}]};
  let ct=c.ct||'1 action',trig='';const rm=/^1 reaction,?\s*(.*)$/.exec(ct);if(rm){ct='1 reaction';trig=rm[1]}
  const am=/^(\d+)-ft\.? (\w+)$/.exec(c.ae||'');const du=(c.du||'').replace(/^up to /i,m=>'').replace(/^./,x=>x.toUpperCase());const comp=c.c||'';
  rIdx=0;openM(`<h3>${si!=null?'Edit spell':n?'Edit custom spell':'New custom spell'}</h3>${si!=null?'':pre?'<p class="rl" style="margin:8px 0 0">Filled in from your text. Check each field, then save.</p>':n?'':'<p class="note"><button type="button" class="sm2" data-a="cpaste">Paste spell text to fill this in</button></p>'}<p class="note" id="cfprev"></p><form id="cform" class="fgrid" data-old="${esc(n||'')}"${si!=null?` data-scani="${si}"`:''}>
<div class="fsec">Basics</div>
<label class="w">Name<input name="n" required value="${esc(c.n)}" placeholder="e.g. Ice Knife"></label>
<label>Level<select name="l">${ORD.map((o,i)=>`<option value="${i}"${i==c.l?' selected':''}>${i?o+' level':'Cantrip'}</option>`).join('')}</select></label>
<label>School<select name="sc">${opts(SCHOOLS,SCHOOLS.find(s=>s.toLowerCase()===(c.sc||'').toLowerCase())||'Evocation')}</select></label>
<div class="fsec">Casting</div>
<label>Casting time${selOther('ct',CTS,ct)}</label>
<label data-show="trig">Reaction trigger<input name="trig" value="${esc(trig)}" placeholder="which you take when…"></label>
<label>Range${selOther('r',RANGES,c.r||'')}</label>
<label>Area<span class="dice"><select name="as"><option value="">None</option>${opts(AOES,am?am[2]:'',cap)}</select><input name="az" type="number" min="5" step="5" value="${am?am[1]:''}" placeholder="ft" aria-label="Area size in feet" style="width:80px"></span></label>
<label>Duration${selOther('du',DURS,du)}</label>
<div class="w"><span class="lbm" style="display:block;margin-bottom:4px">Components and tags</span><div class="dice">${chip('cV','Verbal',comp.includes('V'))}${chip('cS','Somatic',comp.includes('S'))}${chip('cM','Material',comp.includes('M'))}${chip('co','Concentration',c.co)}${chip('ri','Ritual',c.ri)}</div></div>
<label class="w" data-show="mat">Material components<input name="m" value="${esc(c.m||'')}" placeholder="e.g. a drop of water"></label>
<div class="fsec">How it affects targets</div>
<label>Spell attack<select name="at"><option value="">No attack roll</option><option value="ranged"${c.at==='ranged'?' selected':''}>Ranged spell attack</option><option value="melee"${c.at==='melee'?' selected':''}>Melee spell attack</option></select></label>
<label>Saving throw<select name="dc"><option value="">No saving throw</option>${AB.map(a=>`<option value="${a.toUpperCase()}"${c.dc===a.toUpperCase()?' selected':''}>${ABN[a]} save</option>`).join('')}</select></label>
<label class="w" data-show="ds">On a successful save<select name="ds"><option value="half"${c.ds==='half'?' selected':''}>They take half damage</option><option value="none"${c.ds==='none'?' selected':''}>The spell has no effect on them</option><option value="other"${c.ds==='other'?' selected':''}>Something else (see description)</option></select></label>
<div class="fsec">Dice to roll</div>
<div class="w" id="rrows">${(c.rolls&&c.rolls.length?c.rolls:[]).map(rollRow).join('')}</div>
<div class="w"><button type="button" data-a="rradd">+ Add a roll</button></div>
<div class="fsec">Description</div>
<label class="w">What the spell does<textarea name="d" placeholder="Describe the effect in your own words.">${esc(c.d)}</textarea></label>
<label class="w">At higher levels<textarea name="h" style="min-height:60px" placeholder="Optional">${esc(c.h)}</textarea></label>
<div class="w row"><button class="go">${si!=null?'Done':'Save spell'}</button>${n&&si==null?`<button type="button" data-a="cdel" data-k="${esc(n)}">Delete custom spell</button>`:''}</div></form>`);
  const f=$('cform');f.addEventListener('input',()=>cfUpdate(f));f.elements.co.addEventListener('change',()=>{if(f.elements.co.checked&&f.elements.du.value==='Instantaneous')f.elements.du.value='1 minute';cfUpdate(f)});f.addEventListener('change',()=>cfUpdate(f));cfUpdate(f)}
function cfVal(f,k){const s=f.elements[k];if(!s)return'';const v=s.value;return v==='__o'?(f.elements[k+'_o'].value||'').trim():v}
function cfUpdate(f){const E=f.elements;for(const k of['ct','r','du']){const o=E[k+'_o'];if(o)o.hidden=E[k].value!=='__o'}
  const show=(k,on)=>{const el=f.querySelector(`[data-show="${k}"]`);if(el)el.hidden=!on};
  show('trig',E.ct.value==='1 reaction');show('mat',E.cM.checked);show('ds',!!E.dc.value);
  const l=+E.l.value;f.querySelectorAll('.uplab').forEach(x=>x.textContent=l?'At higher levels, add':'At character levels 5, 11 and 17, add');f.querySelectorAll('.upsuf').forEach(x=>x.textContent=l?'per slot level above':'each time');
  const comps=['V','S','M'].filter(x=>E['c'+x].checked).join(', '),area=E.as.value&&E.az.value?` (${E.az.value}-ft ${E.as.value})`:'';
  $('cfprev').textContent=`${l?ORD[l]+'-level ':''}${E.sc.value.toLowerCase()}${l?'':' cantrip'} · ${cfVal(f,'ct')||'?'} · ${cfVal(f,'r')||'?'}${area} · ${comps||'no components'} · ${E.co.checked?(/^(instantaneous|special|until)/i.test(cfVal(f,'du'))?'Concentration, ':'Concentration, up to '):''}${E.co.checked?cfVal(f,'du').toLowerCase():cfVal(f,'du')||'?'}${E.ri.checked?' · ritual':''}`}
function cfRead(f){const E=f.elements,G=k=>(E[k]?.value||'').trim();const co=E.co.checked;let du=cfVal(f,'du');if(co&&!/^(instantaneous|special|until)/i.test(du))du='Up to '+du.replace(/^./,x=>x.toLowerCase());
  let ct=cfVal(f,'ct');if(ct==='1 reaction'&&G('trig'))ct+=', '+G('trig');
  const c={n:G('n'),l:+G('l'),sc:G('sc'),ct,r:cfVal(f,'r'),c:['V','S','M'].filter(x=>E['c'+x].checked).join(''),m:E.cM.checked?G('m'):'',du,co:co?1:0,ri:E.ri.checked?1:0,ds:G('ds'),d:G('d'),h:G('h'),custom:1,rolls:[]};
  if(E.as.value&&+E.az.value)c.ae=`${+E.az.value}-ft ${E.as.value}`;if(G('at'))c.at=G('at');if(G('dc'))c.dc=G('dc');
  f.querySelectorAll('.rrow').forEach(row=>{const i=row.dataset.i,n=Math.max(1,parseInt(G('n'+i),10)||1),die=+G('d'+i),bonus=parseInt(G('b'+i),10)||0,mod=E['m'+i].checked,type=G('t'+i),lab=G('l'+i),un=Math.max(0,parseInt(G('un'+i),10)||0),ud=+G('ud'+i);
    const base=type==='healing'?'Healing':type?cap(type)+' damage':'Roll';c.rolls.push({label:lab?(type?`${base} (${lab})`:lab):base,dice:`${n}d${die}`+(mod?' + MOD':'')+(bonus?(bonus>0?' + ':' - ')+Math.abs(bonus):''),up:un?`${un}d${ud}`:'',n,die,bonus,mod,type,lab,un,ud})});
  return c}
// spell search Source filter: SRD 2014, SRD 2024 and each imported source (several at once; all by default, remembered on this device)
let SPF=(()=>{try{const v=JSON.parse(localStorage.getItem('dnd5e-spsrc')||'"all"');return v==='all'||Array.isArray(v)?v:'all'}catch(e){return'all'}})();
const spfKey=s=>s.lib?'own:'+(s.src||''):s.v===2024?'2024':'2014';
function spfOpts(){const L=((R.lib||{}).spell||[]),srcs=[...new Set(L.map(d=>d.src||''))].sort();return[['2014','SRD 5.1 (2014)'],['2024','SRD 5.2 (2024)'],...srcs.map(x=>['own:'+x,x||'No source'])]}
function spfRender(){const o=spfOpts();if(Array.isArray(SPF)){const f=SPF.filter(v=>o.some(x=>x[0]===v));SPF=f.length===o.length?'all':f}const on=v=>SPF==='all'||SPF.includes(v);
  const p=$('spfp');if(p)p.innerHTML=`<label class="cfa"><input type="checkbox" data-spfall="1"${SPF==='all'?' checked':''}> <b>All sources</b></label>`+o.map(([v,t],i)=>`${v.startsWith('own:')&&i&&!o[i-1][0].startsWith('own:')?'<hr class="cfsep">':''}<label><input type="checkbox" data-spf value="${esc(v)}"${on(v)?' checked':''}> ${esc(t)}</label>`).join('');
  const n=SPF==='all'?o.length:SPF.length,lab=SPF==='all'?'All':n===0?'None':n<=2?SPF.map(v=>(o.find(x=>x[0]===v)||[,v])[1]).join(', '):`${n} selected`;const b=$('spfb');if(b)b.textContent=`Source: ${lab} ▾`}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!('spf' in t.dataset||t.dataset.spfall))return;const o=spfOpts();if(t.dataset.spfall)SPF=t.checked?'all':[];else{const v=[...document.querySelectorAll('[data-spf]')].filter(x=>x.checked).map(x=>x.value);SPF=v.length===o.length?'all':v}try{localStorage.setItem('dnd5e-spsrc',JSON.stringify(SPF))}catch(x){}spfRender();hits()});

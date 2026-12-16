function prepOne(c,L,m){switch(c){case'Cleric':case'Druid':case'Wizard':return Math.max(1,L+m);case'Paladin':return Math.max(1,Math.floor(L/2)+m);case'Artificer':return Math.max(1,Math.ceil(L/2)+m);default:{const c2=myCls(c);return c2&&c2.prep?Math.max(1,(c2.prep==='half'?Math.floor(L/2):L)+m):0}}}
function prepLim(list){if(!Array.isArray(list))list=classes();let n=0;for(const x of list)n+=prepOne(x.cls,x.lv,Math.max(0,mod(x.ab)));return n}

function lvClamp(nl){S.hdUsed=Math.min(S.hdUsed,nl);const mx=slotMax();for(let i=1;i<=9;i++)S.used[i]=Math.min(S.used[i],mx[i-1]||0);const pk=pact();S.pactUsed=pk?Math.min(S.pactUsed,pk.n):0}
let LVD=null,LU=null;
let LVP=null;function lvlData(){return LVD?Promise.resolve(LVD):LVP||(LVP=DL.json('data/lvl.json').then(d=>LVD=d).catch(()=>(LVP=null)))}
const ARW=(a,b)=>`${a} → ${b}`;
// ---- class entries: tidy text, guess limited uses, subclasses point at their base class
const DUPF=/^(hit points|hit dice|proficiencies|equipment|class features|quick build|multiclassing)$/i;
function leadStrip(t){let s=String(t||'');s=s.replace(/^\s*[\dIl]{1,2}(?:st|nd|rd|th)[- ]level [\w' ]{2,30}? feature\b\s*[:.]?\s*/i,'');s=s.replace(/^\s*(?:(?:starting|beginning) at|at|when you reach) [\dIl]{1,2}(?:st|nd|rd|th) level,\s*(?=you\b)/i,'');return s.replace(/^[a-z]/,c=>c.toUpperCase())}
function guessGrant(n,t){let g=guessGrant0(n,t)||guessGrantD(n,t);const tr=g&&typeof tblRef==='function'&&tblRef(t);if(tr){g={...g,mt:'table',tc:tr.tc,col:tr.col,tblChk:1}}const u=String(n||'').match(/\((\d+) uses?\)|\((\d+)\/rest\)/i);if(g&&u){g.mt='fixed';g.max=+(u[1]||u[2])}if(g&&(g.mt||'fixed')==='fixed'&&!g.st&&typeof ResourceDetector!=='undefined'){const st=ResourceDetector.levelSteps(String(t||'').replace(/\s+/g,' ').toLowerCase(),+g.max||1);if(st)g={...g,st}}return g}
// Phrasings the short rules above miss (dice pools, 'equals one plus your X modifier', half level, ×PB) come from ResourceDetector.
function guessGrantD(n,t){if(typeof ResourceDetector==='undefined')return null;const d=ResourceDetector.detect(n,t);if(d.confidence!=='high')return null;const{name,...g}=d.resource;return g}
function guessGrant0(n,t){const s=String(t||'').replace(/\s+/g,' ');const rm=s.match(/regain (?:all|every)\b[^.]{0,80}?finish (?:a|your) (short or long|short|long) rest/i)||s.match(/finish (?:a|your) (short or long|short|long) rest/i);const reset=/once per day/i.test(s)?'long':rm?(/short/i.test(rm[1])?'short':'long'):'';if(!reset)return null;
  const ab=s.match(/number of times equal to (?:1 \+ )?your (Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) modifier/i);if(ab)return{mt:'mod',max:1,ma:ab[1].slice(0,3).toLowerCase(),add:/equal to 1 \+/i.test(ab[0])?1:0,reset};
  if(/number of times equal to your proficiency bonus/i.test(s))return{mt:'pb',max:1,reset};
  const pm=s.match(/\b(?:number of|uses|times|dice|points|charges)\b[^.]{0,60}?\bequal to (twice|two times|three times) your proficiency bonus/i);if(pm)return{mt:'pb',max:1,mul:/three/i.test(pm[1])?3:2,reset};
  const s1=s.replace(/(?:^|\.\s+)(?:starting|beginning|when you reach|at) (?:at )?\d{1,2}(?:st|nd|rd|th) level[^.]*\./gi,'.');
  if(/\bonce you (?:use|do) (?:this|it|so)|can(?:'|no)t (?:do so|use (?:it|this (?:feature|trait)))(?: again)? until|rest (?:to|before you can) use (?:it|this|your [\w ]{2,30}) again/i.test(s1))return{mt:'fixed',max:1,reset};
  const W={once:1,twice:2,'two times':2,'three times':3,'four times':4};const m=s1.match(/\b(twice|two times|three times|four times)\b[^.]{0,60}\b(?:rest|between)/i);if(m)return{mt:'fixed',max:W[m[1].toLowerCase()],reset};
  if(/\bonce you (?:use|do) (?:this|it|so)|once per day|can(?:'|no)t (?:do so|use (?:it|this (?:feature|trait)))(?: again)? until/i.test(s))return{mt:'fixed',max:1,reset};return null}
function usesTxt(g){if(!g)return'';let n=g.mt==='table'?`${g.col||'?'} (${g.tc||'?'} table)`:g.mt==='fixed'?(+g.max||1):g.mt==='pb'?'prof. bonus':g.mt==='mod'?ABN[g.ma||'cha']+' mod':g.mt==='level'?'level':'half level';if(g.mt!=='fixed'){if(+g.mul>1)n=g.mul+' × '+n;if(+g.add)n=(+g.add>0?g.add+' + ':'')+n+(+g.add<0?' − '+(-g.add):'')}return`${n} per ${g.reset==='short'?'short':'long'} rest`}
function clsTidy(d,noGrant){if(!d||!d.lv)return d;delete d.subLv;delete d.subT;for(const L in d.lv){const e=d.lv[L];e.f=(e.f||[]).filter(x=>!(d.k==='class'&&DUPF.test(String(x[0]).trim()))).map(x=>{const t=leadStrip(x[1]);const g=x[2]||(noGrant?null:guessGrant(x[0],t));return g?[x[0],t,g]:[x[0],t]})}return d}
// subclasses that name this class as their base class: [{name,lv,min}]
function subsFor(D,c){const o=[];const lo=x=>{const k=Object.keys(x.lv||{}).filter(L=>((x.lv[L].f||[]).length||(x.lv[L].sp||[]).length)).map(Number);return k.length?Math.min(...k):1};for(const d of mySubs(c))o.push({name:d.n,lv:d.lv||{},min:lo(d)});const s=D&&D.sub&&D.sub[c];if(s&&!o.some(x=>x.name.toLowerCase()===s.name.toLowerCase()))o.push({name:s.name,lv:s.lv||{},min:lo(s)});return o}
// level up: cls = the class that gains the level (an existing one, or a new one for multiclassing)
function lvClsOpts(list,c,up){const have=list.map(x=>x.cls);let o=list.map(x=>`<option value="${esc(x.cls)}"${x.cls===c?' selected':''}${!up&&x.main&&x.lv<=1&&list.length>1?' disabled':''}>${esc(x.cls)} ${up?ARW(x.lv,x.lv+1):ARW(x.lv,x.lv-1)}</option>`).join('');
  if(up){const all=[...Object.keys(CL),...((R.lib&&R.lib.class)||[]).map(d=>d.n).filter(n=>!CL[n])].filter(n=>!have.includes(n));if(all.length)o+=`<optgroup label="Add a new class">${all.map(n=>`<option value="${esc(n)}"${n===c?' selected':''}>${esc(n)} 1</option>`).join('')}</optgroup>`}
  return`<div class="lul"><select id="lucls" data-up="${up?1:0}" aria-label="Class that ${up?'gains':'loses'} the level">${o}</select></div>`}
document.addEventListener('change',e=>{if(e.target.id==='lusub'&&LU){lvlM(LU.nl,LU.cls,e.target.value);return}if(e.target.id!=='lucls'||!LU)return;const nl=LU.nl;e.target.dataset.up==='1'?lvlM(nl,e.target.value):lvlDn(nl,e.target.value)});
function lvlM(nl,cls,psub){lvlData().then(D=>{D=clsMerge(D);
  const list0=classes(),last=(S.lvLog||[]).slice(-1)[0],c=cls||(last&&list0.some(x=>x.cls===last)?last:S.cls);
  const cur=list0.find(x=>x.cls===c),cl=(cur?cur.lv:0)+1,list1=withLv(list0,c,1),multi=list1.length>1;
  const subs=cur&&cur.sub?[]:subsFor(D,c).filter(x=>x.min<=cl),sub=cur&&cur.sub?cur.sub:(psub||''),hd=cur?cur.hd:clsInfo(c).hd;
  const C=D&&D.cls[c],e=C&&C[cl],p=(C&&C[cl-1])||{},sd=subOf(D,c,sub);
  const srd=subHit(sd,sub),se=srd&&sd.lv[cl],seAll=srd&&psub?Object.keys(sd.lv).map(Number).filter(L=>L<=cl).sort((a,b)=>a-b).flatMap(L=>(sd.lv[L].f||[]).map(x=>[x[0],x[1],x[2]||null,L])):null;
  const cm=mod('con'),avg=Math.floor(hd/2)+1,have=new Set(S.feats.map(f=>(f.title||'').toLowerCase()));
  const asi=!!(e&&e.asi>(p.asi||0));
  const base=x=>String(x||'').replace(/\s*\([^)]*\)\s*$/,'').trim().toLowerCase(),upd=n=>{const b=base(n);const o=S.feats.find(x=>base(x.title)===b);return o?o.id:null};
  const f=[];if(e)for(const[n,t0,g]of e.f){const t=leadStrip(t0);if(!(asi&&/^Ability Score Improvement/.test(n))&&!have.has(n.toLowerCase()))f.push([n,t,`${c} ${cl}`,g||guessGrant(n,t),upd(n)])}
  for(const[n,t0,g,L]of seAll||(se?se.f.map(x=>[x[0],x[1],x[2]||null,cl]):[])){const t=leadStrip(t0);if(!have.has(n.toLowerCase()))f.push([n,t,`${sub} ${L}`,g||guessGrant(n,t)])}
  const sps=(seAll?Object.keys(sd.lv).map(Number).filter(L=>L<=cl).flatMap(L=>sd.lv[L].sp||[]):se&&se.sp?se.sp:[]).filter(n=>!S.spells.some(s=>s.n===n));
  LU={nl,f,sps,cm,avg,cls:c,hd,psub:psub||''};
  const sec=(t,b)=>b?`<div class="lus"><h4>${t}</h4>${b}</div>`:'';
  const hp=`<label class="lur"><input type="radio" name="luhp" value="a" checked> Average <b>+${Math.max(1,avg+cm)}</b> <span class="note">(${avg} ${cm<0?'−':'+'} ${Math.abs(cm)} Con)</span></label>
<label class="lur"><input type="radio" name="luhp" value="r"> Roll 1d${hd}: <input type="number" id="luroll" min="1" max="${hd}" placeholder="1–${hd}" aria-label="Your 1d${hd} roll"> ${cm<0?'−':'+'} ${Math.abs(cm)} Con = <b id="lutot">—</b>${ST('dice')?' <button data-a="luroll" aria-label="Roll it">🎲</button>':''}</label>`;
  const gen=[];const o=pb(),n=2+Math.floor((nl-1)/4);if(n!==o)gen.push(`Proficiency bonus ${ARW(sg(o),sg(n))}`);
  if(e)for(const k in e.x){const a=(p.x||{})[k];if(a!==undefined&&a!==e.x[k])gen.push(`${esc(k)} ${ARW(a,e.x[k])}`)}
  const ft=f.map(([n],i)=>ST('autoFeat')&&!f[i][4]?`<div class="lur" data-tip="lu:${i}"><span class="amg">${esc(n)}</span> <span class="note">${esc(f[i][2])} · added automatically</span></div>`:`<label class="lur" data-tip="lu:${i}"><input type="checkbox" data-luf="${i}" checked> ${esc(n)} <span class="note">${esc(f[i][2])}${f[i][3]?' · '+usesTxt(f[i][3]):''}${f[i][4]?' · replaces '+esc((S.feats.find(x=>x.id===f[i][4])||{}).title||''):''}</span></label>`).join('');
  const subp=subs.length?`<div class="lul"><select id="lusub" aria-label="Subclass"><option value="">Choose a subclass…</option>${subs.map(x=>`<option${x.name===psub?' selected':''}>${esc(x.name)}</option>`).join('')}</select></div>`:'';
  let subn='';if(!srd&&sd&&sub&&sd.lv[cl]&&(sd.lv[cl].f.length||sd.lv[cl].sp))subn=`<p class="note">Check ${esc(sub)} for anything new at level ${cl}.</p>`;
  const sl=[];if(e){const dc=(e.c||0)-(p.c||0),dk=(e.k||0)-(p.k||0);
    if(dc>0)sl.push(`Learn ${dc} cantrip${dc>1?'s':''} (${e.c} known)`);
    if(e.k!==undefined)sl.push(dk>0?`Learn ${dk} spell${dk>1?'s':''} (${e.k} known). You may also swap one.`:'You may swap one known spell.');
    if(c==='Wizard')sl.push('Add 2 spells to your spellbook');}
  let pk='';try{pk=luSpPick(c,e,p,p1x(list1,c))}catch(er){}
  const pa=prepLim(list0),pz=prepLim(list1);if(pz&&pz!==pa)sl.push(`Prepare up to ${pz} spells (was ${pa})`);
  const b0=baseSlots(list0),b1=baseSlots(list1),sd2=[];for(let i=0;i<9;i++)if((b1[i]||0)!==(b0[i]||0))sd2.push(`${ORD[i+1]} ${ARW(b0[i]||0,b1[i]||0)}`);
  if(sd2.length)sl.push('Spell slots: '+sd2.join(', '));
  const p0=pact(list0),p1=pact(list1);if(p1&&(!p0||p1.n!==p0.n||p1.l!==p0.l))sl.push(`Pact slots: ${p1.n} at ${ORD[p1.l]} level`);
  const spt=sl.map(x=>`<div class="lul">${x}</div>`).join('')+pk+sps.map((n,i)=>`<label class="lur"><input type="checkbox" data-lus="${i}" checked> Add ${esc(n)} <span class="note">(always prepared)</span></label>`).join('');
  const opt=`<option value="">—</option>`+AB.map(a=>`<option value="${a}">${ABN[a]} ${S.abil[a]}</option>`).join('');
  const as=asi?`<div class="lul">+1 <select id="lua1" aria-label="First ability">${opt}</select> +1 <select id="lua2" aria-label="Second ability">${opt}</select></div><p class="note">Same ability twice for +2 (max 20), or leave blank and take a feat.</p>`:'';
  const nw=cur?'':`<p class="note">Multiclassing usually needs 13 or more in the main ability of both classes, and gives only some of ${esc(c)}’s proficiencies.</p>`;
  const fb=e?'':`<p class="note">No SRD data for this level, so check by hand:</p><ul class="luck"><li>New class features</li><li>Subclass features</li><li>Cantrips, spells known or prepared, spell slots</li><li>Ability Score Improvement or feat</li><li>Resources that grow with level</li></ul>`;
  openM(`<h3>Level ${nl}${multi?'':' '+esc(c||'')}</h3><div class="lu">${sec('Class',lvClsOpts(list0,c,1)+nw+subp+(C?`<div class="lul">${clsBtn(c,sub,`${c} table`)}</div>`:''))}${sec('Hit points',hp)}${sec('General',gen.map(x=>`<div class="lul">${x}</div>`).join(''))}${sec('Ability Score Improvement',as)}${sec('Features',ft+subn)}${sec('Spells',spt)}${fb}</div><div class="row" style="margin-top:14px"><button class="go" data-a="luok">Level up</button></div>`);
  const r=$('luroll');r.addEventListener('input',luTot);r.addEventListener('focus',()=>document.querySelector('input[name=luhp][value=r]').checked=true);
})}

function p1x(list,c){const pk=pact(list);if(c==='Warlock'&&pk)return pk.l;const b=baseSlots(list);let m=0;for(let i=0;i<9;i++)if((b[i]||0)>0)m=i+1;return m}
function luSpPick(c,e,p,maxL){if(!e)return'';const dc=Math.max(0,(e.c||0)-(p.c||0)),dk=c==='Wizard'?2:Math.max(0,(e.k||0)-(p.k||0));if(!dc&&!dk)return'';
  const have=new Set(S.spells.map(s=>s.n)),pool=(SPL||[]).filter(s=>(s.cl||[]).includes(c)&&!have.has(s.n));const ed=pool.filter(s=>s.v!==2024);const P=ed.length?ed:pool;
  const sel=(t,l0,l1,i,lab)=>{const L=P.filter(s=>(+s.l||0)>=l0&&(+s.l||0)<=l1).sort((a,b)=>(a.l-b.l)||a.n.localeCompare(b.n));const g={};for(const s of L)(g[+s.l||0]=g[+s.l||0]||[]).push(s.n);
    return`<div class="lul"><select data-lup="${t}" aria-label="${lab} ${i+1}"><option value="">${lab} ${i+1}: choose later…</option>${Object.keys(g).map(l=>`<optgroup label="${+l?ORD[l]+' level':'Cantrips'}">${g[l].map(n=>`<option>${esc(n)}</option>`).join('')}</optgroup>`).join('')}</select></div>`};
  let h='';for(let i=0;i<dc;i++)h+=sel('c',0,0,i,'New cantrip');for(let i=0;i<dk;i++)h+=sel('k',1,Math.max(1,maxL),i,c==='Wizard'?'Spellbook spell':'New spell');
  return h+`<p class="note">Anything left on “choose later” shows as a reminder on the Spells page.</p>`}
document.addEventListener('change',e=>{const t=e.target;if(!t.matches||!t.matches('[data-lup]'))return;const S2=[...document.querySelectorAll('[data-lup]')];S2.forEach(o=>{for(const op of o.options)op.disabled=!!op.value&&op.value!==o.value&&S2.some(x=>x!==o&&x.value===op.value)})});
function renderSpDue(){const el=$('spdue');if(!el)return;const d=S.spDue;if(!d||!(d.c>0||d.k>0)){el.hidden=true;return}const p=[d.c>0?`${d.c} cantrip${d.c>1?'s':''}`:'',d.k>0?`${d.k} spell${d.k>1?'s':''}${d.bk?' for your spellbook':''}`:''].filter(Boolean).join(' and ');
  el.hidden=false;el.innerHTML=`<span>⚠ From levelling up: choose ${p}${d.cls?` (${esc(d.cls)})`:''}. Use the search below to add them.</span><button class="cx" data-a="spduex" aria-label="Dismiss">✕</button>`}
function luTot(){const v=parseInt($('luroll').value);document.querySelector('input[name=luhp][value=r]').checked=true;$('lutot').textContent=v>0?'+'+Math.max(1,v+LU.cm):'—'}
function luOk(){if(!LU)return;const{nl,f,sps,cm,avg,cls,hd,psub}=LU;let g=Math.max(1,avg+cm);
  if(document.querySelector('input[name=luhp][value=r]').checked){const v=parseInt($('luroll').value);if(!(v>=1&&v<=hd)){toast(`Enter your 1d${hd} roll (1 to ${hd}).`,false);$('luroll').focus();return}g=Math.max(1,v+cm)}
  const fi=[...document.querySelectorAll('[data-luf]')].filter(x=>x.checked).map(x=>f[+x.dataset.luf]);
  const si=[...document.querySelectorAll('[data-lus]')].filter(x=>x.checked).map(x=>sps[+x.dataset.lus]);
  const a1=$('lua1')?.value,a2=$('lua2')?.value;
  if($('lua1')&&!(a1&&a2)&&!LU.asiOk){LU.asiOk=1;toast(a1||a2?'Only one ability picked for the Ability Score Improvement. Pick a second one, or click Level up again to keep just +1.':'No Ability Score Improvement picked. Choose two abilities, or click Level up again if you’re taking a feat instead (add it under Features & traits).',false);$(a1?'lua2':'lua1').focus();return}
  const lp=[...document.querySelectorAll('[data-lup]')].map(x=>[x.dataset.lup,x.value]),lpc=lp.filter(x=>x[0]==='c'),lpk=lp.filter(x=>x[0]!=='c'),bk=cls==='Wizard';
  closeM();act(`Level ${nl}${cls!==S.cls||S.mc.length?` (${cls})`:''}: max HP +${g}`,()=>{if(cls&&cls!==S.cls){const m=S.mc.find(x=>x.cls===cls);if(m){m.lv++;if(psub&&!m.sub)m.sub=psub}else S.mc.push({cls,sub:psub||'',lv:1})}else if(psub&&!S.sub)S.sub=psub;
    S.level=nl;S.lvLog=[...(S.lvLog||[]),cls||S.cls].slice(-20);S.hp.max+=g;S.hp.cur+=g;S.hpGain={...(S.hpGain||{}),[nl]:g};S.hpDie={...(S.hpDie||{}),[nl]:Math.max(1,g-cm)};if(S.hpAuto!=null)S.hpAuto+=Math.max(1,g);lvClamp(nl);
    for(const[n,t,src,g,u]of fi){const gr=g?{name:'',mt:g.mt||'fixed',max:+g.max||1,ma:g.ma||'cha',mul:g.mul,add:g.add,reset:g.reset||'long'}:null;const o=u&&S.feats.find(x=>x.id===u);if(o)Object.assign(o,{title:n,source:src,text:t,grant:gr||o.grant});else S.feats.push({id:nid(),title:n,source:src,text:t,grant:gr})}
    for(const n of si)if(!S.spells.some(s=>s.n===n))S.spells.push({n,p:1});
    for(const[t,n]of lp)if(n&&!S.spells.some(s=>s.n===n)){const L=SP&&SP[n];if(L&&L.lib&&!(S.custom||[]).some(x=>x.n===n)){const q={...L};delete q.lib;delete q.k;delete q.own;S.custom=[...(S.custom||[]),q]}S.spells.push(t==='c'||bk?{n}:{n,p:1})}
    {const mc=lpc.filter(x=>!x[1]).length,mk=lpk.filter(x=>!x[1]).length;if(mc||mk){const d=S.spDue||{c:0,k:0};S.spDue={c:(d.c||0)+mc,k:(d.k||0)+mk,cls,bk}}}
    for(const a of[a1,a2])if(a)S.abil[a]=Math.min(20,S.abil[a]+1)});LU=null}

// level down: cls = the class that loses the level (by default the one that gained the last level)
function lvlDn(nl,cls){lvlData().then(D=>{D=clsMerge(D);
  const list0=classes(),ok=x=>x&&(!x.main||x.lv>1||list0.length===1);
  const last=(S.lvLog||[]).slice(-1)[0],lx=list0.find(x=>x.cls===last);
  const c=cls&&ok(list0.find(x=>x.cls===cls))?cls:ok(lx)?last:(list0.length>1?list0[list0.length-1].cls:S.cls);
  const cur=list0.find(x=>x.cls===c),L=S.level,cl=cur.lv,list1=withLv(list0,c,-1),multi=list0.length>1,sub=cur.sub;
  const C=D&&D.cls[c],e=C&&C[cl],p=(C&&C[cl-1])||{},sd=subOf(D,c,sub);
  const srd=subHit(sd,sub),se=srd&&sd.lv[cl];
  const cm=mod('con'),avg=Math.max(1,Math.floor(cur.hd/2)+1+cm),got=(S.hpGain||{})[L];
  const names=[...(e?e.f.map(x=>x[0]):[]),...(se?se.f.map(x=>x[0]):[])].map(x=>x.toLowerCase());
  const mine=src=>{const t=src.toLowerCase();return!multi||t.startsWith(c.toLowerCase())||(sub&&t.startsWith(sub.toLowerCase()))};
  const f=S.feats.filter(x=>{const src=(x.source||'').trim();return names.includes((x.title||'').toLowerCase())&&mine(src||c)||src!==''&&new RegExp(`\\b${cl}$`).test(src)&&mine(src)});
  const sps=se&&se.sp?se.sp.filter(n=>S.spells.some(s=>s.n===n)):[];
  LU={nl,f:f.map(x=>[x.title,x.text,x.source,x.id]),sps,cls:c};
  const sec=(t,b)=>b?`<div class="lus"><h4>${t}</h4>${b}</div>`:'';
  const hp=`<div class="lul">Max HP − <input type="number" id="ldhp" min="0" value="${got??avg}" aria-label="Hit points lost" style="width:70px"> <span class="note">${got!=null?`(what you gained at level ${L})`:`(average; use what you gained at level ${L} if different)`}</span></div>`;
  const gen=[];const o=pb(),n=2+Math.floor((nl-1)/4);if(n!==o)gen.push(`Proficiency bonus ${ARW(sg(o),sg(n))}`);
  if(e)for(const k in e.x){const a=(p.x||{})[k];if(a!==undefined&&a!==e.x[k])gen.push(`${esc(k)} ${ARW(e.x[k],a)}`)}
  const asi=e&&e.asi>(p.asi||0)?'<div class="lul">Undo the Ability Score Improvement or feat you took at this level.</div>':'';
  const ft=LU.f.map(([t,,src],i)=>`<label class="lur" data-tip="lu:${i}"><input type="checkbox" data-luf="${i}" checked> Remove ${esc(t)} <span class="note">${esc(src||'')}</span></label>`).join('');
  let subn='';if(!srd&&sd&&sub&&sd.lv[cl]&&(sd.lv[cl].f.length||sd.lv[cl].sp))subn=`<p class="note">Check ${esc(sub)} for anything gained at level ${cl}.</p>`;
  const sl=[];if(e){const dc=(e.c||0)-(p.c||0),dk=(e.k||0)-(p.k||0);
    if(dc>0)sl.push(`Forget ${dc} cantrip${dc>1?'s':''} (${p.c||0} known)`);
    if(dk>0)sl.push(`Forget ${dk} spell${dk>1?'s':''} (${p.k||0} known)`);
    if(c==='Wizard')sl.push('Remove the 2 spells added to your spellbook at this level');}
  const pa=prepLim(list0),pz=prepLim(list1);if(pa&&pz!==pa)sl.push(`Prepare up to ${pz} spells (was ${pa})`);
  const b0=baseSlots(list0),b1=baseSlots(list1),sd2=[];for(let i=0;i<9;i++)if((b1[i]||0)!==(b0[i]||0))sd2.push(`${ORD[i+1]} ${ARW(b0[i]||0,b1[i]||0)}`);
  if(sd2.length)sl.push('Spell slots: '+sd2.join(', '));
  const p0=pact(list0),p1=pact(list1);if(p0&&(!p1||p1.n!==p0.n||p1.l!==p0.l))sl.push(p1?`Pact slots: ${p1.n} at ${ORD[p1.l]} level`:'No more pact slots');
  const spt=sl.map(x=>`<div class="lul">${x}</div>`).join('')+sps.map((n,i)=>`<label class="lur"><input type="checkbox" data-lus="${i}" checked> Remove ${esc(n)}</label>`).join('');
  const fb=e?'':`<p class="note">No SRD data for this level, so check by hand:</p><ul class="luck"><li>Class and subclass features from level ${cl}</li><li>Cantrips, spells known or prepared, spell slots</li><li>Ability Score Improvement or feat</li><li>Resources that grow with level</li></ul>`;
  openM(`<h3>Level ${nl}${multi?'':' '+esc(c||'')}</h3><p class="note" style="margin:2px 0 0">Down from level ${L}</p><div class="lu">${multi?sec('Class',lvClsOpts(list0,c,0)):''}${sec('Hit points',hp)}${sec('General',gen.map(x=>`<div class="lul">${x}</div>`).join('')+asi)}${sec('Features',ft+subn)}${sec('Spells',spt)}${fb}</div><div class="row" style="margin-top:14px"><button class="go" data-a="ldok">Level down</button></div>`);
})}
function ldOk(){if(!LU)return;const{nl,f,sps,cls}=LU,g=Math.max(0,parseInt($('ldhp').value)||0);
  const fi=[...document.querySelectorAll('[data-luf]')].filter(x=>x.checked).map(x=>f[+x.dataset.luf][3]);
  const si=[...document.querySelectorAll('[data-lus]')].filter(x=>x.checked).map(x=>sps[+x.dataset.lus]);
  closeM();act(`Level ${nl}${S.mc.length?` (${cls} −1)`:''}${g?`: max HP −${g}`:''}`,()=>{if(cls&&cls!==S.cls){const i=S.mc.findIndex(x=>x.cls===cls);if(i>=0){S.mc[i].lv--;if(S.mc[i].lv<1)S.mc.splice(i,1)}}
    const li=(S.lvLog||[]).lastIndexOf(cls);if(li>=0)S.lvLog.splice(li,1);
    if(S.hpAuto!=null){const dv=(S.hpDie||{})[nl+1];S.hpAuto-=dv!=null?Math.max(1,dv+mod('con')):g}S.level=nl;S.hp.max=Math.max(1,S.hp.max-g);S.hp.cur=Math.min(S.hp.max,S.hp.cur-g);if(S.hpGain)delete S.hpGain[nl+1];if(S.hpDie)delete S.hpDie[nl+1];lvClamp(nl);
    if(fi.length){const ids=new Set(fi);S.res=S.res.filter(r=>!ids.has(r.feat));S.feats=S.feats.filter(x=>!ids.has(x.id))}
    S.spells=S.spells.filter(s=>!si.includes(s.n))});LU=null}
function fitPop(el){el.style.transform='';if(el.hidden)return;const r=el.getBoundingClientRect(),W=document.documentElement.clientWidth;let dx=0;if(r.left<8)dx=8-r.left;else if(r.right>W-8)dx=W-8-r.right;if(dx)el.style.transform=`translateX(${dx}px)`}
addEventListener('resize',()=>['menu','wholist'].forEach(i=>fitPop($(i))));

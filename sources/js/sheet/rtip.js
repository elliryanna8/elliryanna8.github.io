/* ---------- Clickable rules terms: tap a condition, spell or game term to pin its rules text in a tip.
   Terms inside a pinned tip are clickable too, opening a deeper tip on top (a stack). Loop rule: clicking a term
   that's already open closes everything on top of its first copy. Text: data/rules.json (SRD glossary), CONDT, SP. ---------- */
let RTD=null;const RTC=new Map();let RTX=null,RTXK='';
// one-word spell names that are also ordinary words: only linked as a spell next to "spell", "cantrip" or "cast"
const RTSPW=new Set('aid alarm augury awaken bane banishment bless blight blink blur clone command commune compulsion confusion contagion contingency creation darkness darkvision daylight divination dream earthquake fear fly foresight gate grease guidance hallow harm haste heal heroism identify imprisonment invisibility jump knock levitate light maze mending message mislead regenerate resistance resurrection sanctuary scrying seeming sending sequester shatter shield silence sleep slow suggestion symbol telekinesis teleport tongues web weird wish entangle'.split(' ').concat(['magic weapon']));
function rtLoad(){if(RTD)return;RTD=[];const k=()=>setTimeout(rtKick,60);try{DL.json('data/rules.json').then(d=>{RTD=Array.isArray(d)?d:[];k()}).catch(()=>{})}catch(e){}try{condLoad();DL.load('condition').then(k,()=>{})}catch(e){}try{spellsReady.then(k)}catch(e){}}
// data arrived after the sheet was drawn: draw it again so its terms get their links
function rtKick(){if(RTX&&rtSig()===RTXK)return;RTX=null;RTC.clear();try{if(typeof render==='function'&&typeof S!=='undefined'&&S)render()}catch(e){}}
const rtNorm=s=>String(s).toLowerCase().replace(/[’‘]/g,"'");
const rtBase=n=>String(n).replace(/ \(2024\)$/,'');
function rtSig(){let sp=0,cu='';try{sp=SPL.length}catch(e){}try{cu=(S.custom||[]).map(x=>x.n).join('|')}catch(e){}let c=0;try{c=CONDT?Object.keys(CONDT).length:0}catch(e){}return`${sp}|${cu}|${c}|${RTD?RTD.length:0}`}
// index: lower-cased phrase → candidates [{k, cs (exact case needed), sp (spell), ctx (spell needs "spell"/"cast" next to it)}]
function rtIdx(){rtLoad();const sig=rtSig();if(RTX&&sig===RTXK)return RTX;const M=new Map(),add=(ph,c)=>{const p=rtNorm(ph);if(!p.trim())return;if(!M.has(p))M.set(p,[]);const L=M.get(p);if(!L.some(x=>x.k===c.k&&x.cs===c.cs))L.push(c)};
  for(const r of RTD||[]){let x=null,y=null;try{x=r.x?new RegExp(r.x,'i'):null;y=r.y?new RegExp(r.y,'i'):null}catch(e){}for(const a of r.a||[])add(a,{k:'r:'+r.k,x,y});for(const a of r.c||[])add(a,{k:'r:'+r.k,cs:a,x,y})}
  let C=null;try{C=CONDT}catch(e){}if(C)for(const n of Object.keys(C)){add(n,{k:'c:'+n});if(n==='Exhaustion')add('exhausted',{k:'c:'+n})}
  let L=[];try{L=[...(SPL||[]),...((S&&S.custom)||[])]}catch(e){}
  for(const s of L){if(!s||!s.n)continue;const b=rtBase(s.n),lo=rtNorm(b),one=!/\s/.test(b);add(b,{k:'s:'+b,sp:1,ctx:RTSPW.has(lo)||(one&&!!(s.lib||s.custom))})}
  const ph=[...M.keys()].sort((a,b)=>b.length-a.length).map(p=>p.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/'/g,"['’]"));
  RTX={M,re:ph.length?new RegExp(`(?<![\\w'’-])(?:${ph.join('|')})(?![\\w'’-])`,'gi'):null};RTXK=sig;RTC.clear();return RTX}
// which term (if any) a match stands for: a spell named next to "spell"/"cast" first, then conditions and rules, then other spells
function rtPick(X,m,t,i){const L=X.M.get(rtNorm(m));if(!L)return null;const after=t.slice(i+m.length,i+m.length+10),before=t.slice(Math.max(0,i-14),i);
  const near=/^\s+(?:spells?|cantrips?)\b/i.test(after)||/\bcast(?:s|ing)?(?:\s+the)?\s+$/i.test(before);let r=null,s=null;
  for(const c of L){if(c.cs&&c.cs!==m||c.x&&c.x.test(t.slice(i+m.length,i+m.length+30))||c.y&&!c.y.test(t))continue;if(c.sp){if(near)return c.k;if(!c.ctx&&!s)s=c.k}else if(!r)r=c.k}return r||s}
// plain text → escaped HTML with clickable terms; each term linked once (first match), o.self never; o.md: **bold**; newlines → <br>
function rtLink(t,o={}){t=String(t??'');const ck=(o.self||'')+'\u0001'+(o.md?1:0)+'\u0001'+(o.br===false?0:1)+'\u0001'+t;const X=rtIdx();if(RTC.has(ck))return RTC.get(ck);
  const seen=new Set(o.self?[o.self]:[]),segs=o.md?t.split(/(\*\*\*?[^*\n]+?\*\*\*?)/):[t];
  let h=segs.map(g=>{const b=o.md&&/^\*\*.*\*\*$/.test(g);if(b)g=g.replace(/^\*+|\*+$/g,'');let out='',last=0;if(X.re)for(const m of g.matchAll(X.re)){const k=rtPick(X,m[0],g,m.index);if(!k||seen.has(k))continue;seen.add(k);out+=esc(g.slice(last,m.index))+`<span class="lk" role="button" tabindex="0" data-lk="${esc(k)}">${esc(m[0])}</span>`;last=m.index+m[0].length}out+=esc(g.slice(last));return b?`<b>${out}</b>`:out}).join('');
  if(o.br!==false)h=h.replace(/\n/g,'<br>');if(RTC.size>800)RTC.clear();RTC.set(ck,h);return h}
// edition to show first: the one most of the character's spells use
function rtEd(){let a=0,b=0;try{for(const x of S.spells){const s=spell(x.n);if(s&&s.v===2024)b++;else if(s)a++}}catch(e){}return b>a?2024:2014}
const rtTag=v=>v===2024?'2024 rules':v===2014?'2014 rules':'';
// a pinned tip's content for key k in edition v → {n, h, v, alt}
function rtBody(k,v){const ty=k.slice(0,2),n=k.slice(2),pick=(o,v)=>o[v]!=null?v:o[2014]!=null?2014:o[2024]!=null?2024:null;
  if(ty==='c:'){let C=null;try{C=CONDT}catch(e){}const t=C&&C[n];if(!t)return null;const u=pick(t,v);const x=String(t[u]).replace(/^- /gm,'• ');return{n,v:u,alt:t[u===2014?2024:2014]!=null?(u===2014?2024:2014):null,h:`<b>${esc(n)}</b> <span class="rtm">condition · ${rtTag(u)}</span><div class="rtb">${rtLink(x,{self:k,md:true})}</div>`}}
  if(ty==='s:'){const own=(()=>{try{return(S.custom||[]).find(x=>x.n===n)}catch(e){return null}})()||(SP&&SP[n]&&(SP[n].lib||SP[n].custom)?SP[n]:null);const E={2014:SP&&SP[n]&&!SP[n].lib?SP[n]:null,2024:SP&&SP[n+' (2024)']||null};const u=own?null:pick(E,v),sp=own||E[u];if(!sp)return null;
    const meta=`${sp.l?ORD[sp.l]+'-level ':''}${esc((sp.sc||'').toLowerCase())}${sp.l?'':' cantrip'}${sp.ri?' (ritual)':''}`,row=(a,b)=>b?`<div><i>${a}</i> ${b}</div>`:'';
    const d=String(sp.d||'').split(/\n\n+/).map(p=>`<p>${rtLink(p,{self:k,md:true})}</p>`).join('')+(sp.h?`<p><b>At higher levels.</b> ${rtLink(sp.h,{self:k,md:true})}</p>`:'');
    return{n,v:u,alt:u&&E[u===2014?2024:2014]?(u===2014?2024:2014):null,h:`<b>${esc(n)}</b> <span class="rtm">${meta}${u?' · '+rtTag(u):own?' · homebrew':''}</span><div class="rtb">${row('Casting time',esc(sp.ct||''))}${row('Range',esc(sp.r||'')+(sp.ae?' ('+esc(sp.ae)+')':''))}${row('Components',esc((sp.c||'').split('').join(', '))+(sp.m?' ('+esc(sp.m)+')':''))}${row('Duration',(sp.co?'Concentration, ':'')+esc(sp.du||''))}${d}</div>`}}
  if(ty==='r:'){const R0=(RTD||[]).filter(r=>r.k===n);if(!R0.length)return null;const E={};for(const r of R0)E[r.v]=r;const u=pick(E,v),r=E[u];return{n:r.n,v:u,alt:E[u===2014?2024:2014]?(u===2014?2024:2014):null,h:`<b>${esc(r.n)}</b> <span class="rtm">rules · ${rtTag(u)}</span><div class="rtb">${rtLink(r.t,{self:k,md:true})}</div>`}}
  if(ty==='t:'){const h=RTPIN&&RTPIN.k===n?RTPIN.h:'';return h?{n:'',v:null,alt:null,h:`<div class="rtb">${h}</div>`}:null}
  return null}
// the stack decision, kept pure for tests: open k from level lvl (-1 = the sheet) → how many tips to keep, and whether to add one
function rtStep(stack,k,lvl,same){const i=stack.findIndex(x=>x.k===k);if(i>=0)return same&&i===stack.length-1?{keep:i,push:false}:{keep:i+1,push:false};return{keep:lvl+1,push:true}}
const RTS=[];let RTPIN=null;
function rtCut(n){while(RTS.length>n){const x=RTS.pop();x.el.remove()}}
function rtPlace(el,r){const w=el.offsetWidth,hh=el.offsetHeight;let x=Math.min(Math.max(6,r.left+r.width/2-w/2),innerWidth-w-6),y=r.bottom+6;if(y+hh>innerHeight-6)y=r.top-hh-6;if(y<6)y=Math.max(6,Math.min(innerHeight-hh-6,r.bottom+6));el.style.left=x+'px';el.style.top=y+'px'}
function rtFill(x){const b=rtBody(x.k,x.v);if(!b)return false;x.v=b.v;x.el.setAttribute('aria-label',b.n||'Rules');x.el.innerHTML=`<button class="rtx" aria-label="Close">✕</button>${b.h}${b.alt?`<div class="rtf"><button class="sm2 rtv" data-v="${b.alt}">Show ${b.alt} rules</button></div>`:''}`;return true}
function rtOpen(k,anchor,v){const host=anchor.closest('.rtip'),lvl=host?RTS.findIndex(x=>x.el===host):-1,st=rtStep(RTS,k,lvl,RTS.some(x=>x.k===k&&x.anchor===anchor));rtCut(st.keep);if(!st.push){const t=RTS[RTS.length-1];if(t)t.el.focus();return}
  const r=anchor.getBoundingClientRect();if(anchor.closest('#tip'))try{hideTip()}catch(e){}
  const x={k,v:v??(lvl>=0?RTS[lvl].v:null)??rtEd(),anchor,el:document.createElement('div')};x.el.className='rtip';x.el.setAttribute('role','dialog');x.el.tabIndex=-1;x.el.style.zIndex=300+RTS.length;if(!rtFill(x))return;
  document.body.appendChild(x.el);RTS.push(x);rtPlace(x.el,r);x.el.focus({preventScroll:true})}
// pin the hover tip (click on it): it becomes the first tip of the stack, so its terms open on top of it
function rtPinTip(){const t=$('tip');if(!t||t.hidden||!RTPIN)return;const r=t.getBoundingClientRect(),a=tipEl;hideTip();rtCut(0);const x={k:'t:'+RTPIN.k,v:null,anchor:a||document.body,el:document.createElement('div')};x.el.className='rtip';x.el.setAttribute('role','dialog');x.el.tabIndex=-1;x.el.style.zIndex=300;if(!rtFill(x))return;document.body.appendChild(x.el);RTS.push(x);x.el.style.left=Math.max(6,Math.min(r.left,innerWidth-x.el.offsetWidth-6))+'px';x.el.style.top=Math.max(6,Math.min(r.top,innerHeight-x.el.offsetHeight-6))+'px';x.el.focus({preventScroll:true})}
document.addEventListener('click',e=>{const t=e.target;if(!(t instanceof Element))return;
  const tip=t.closest('.rtip');if(tip){const i=RTS.findIndex(x=>x.el===tip);if(t.closest('.rtx')){e.preventDefault();e.stopPropagation();const a=RTS[i]&&RTS[i].anchor;rtCut(i);if(a&&a.isConnected&&a.focus)a.focus({preventScroll:true});return}
    const sw=t.closest('.rtv');if(sw&&i>=0){e.preventDefault();e.stopPropagation();rtCut(i+1);RTS[i].v=+sw.dataset.v;rtFill(RTS[i]);return}}
  const lk=t.closest('.lk');if(lk&&!lk.closest('.col')){e.preventDefault();e.stopPropagation();rtOpen(lk.dataset.lk,lk);return}
  if(t.closest('#tip')){e.preventDefault();e.stopPropagation();rtPinTip();return}
  if(!tip&&RTS.length)rtCut(0)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&RTS.length){e.preventDefault();e.stopImmediatePropagation();const x=RTS[RTS.length-1];rtCut(RTS.length-1);if(x.anchor&&x.anchor.isConnected&&x.anchor.focus)x.anchor.focus({preventScroll:true});return}
  if((e.key==='Enter'||e.key===' ')&&e.target instanceof Element&&e.target.matches('.lk')){e.preventDefault();e.stopPropagation();rtOpen(e.target.dataset.lk,e.target)}},true);
addEventListener('scroll',e=>{if(RTS.length&&!(e.target instanceof Element&&e.target.closest('.rtip')))rtCut(0)},true);
addEventListener('resize',()=>rtCut(0));

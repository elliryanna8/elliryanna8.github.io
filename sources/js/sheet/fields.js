// height/weight units: S.hU / S.wU 'imp' (ft, lb) or 'met' (m, kg); the box keeps text, the button converts it
const UN={height:{k:'hU',imp:'ft',met:'m',impN:'feet and inches',metN:'meters'},weight:{k:'wU',imp:'lb',met:'kg',impN:'pounds',metN:'kilograms'}};
function unitOf(f){return S[UN[f].k]==='met'?'met':'imp'}
function uParse(f,t,u){t=String(t||'').trim().toLowerCase().replace(/[’′]/g,"'").replace(/[”″]/g,'"');if(!t)return null;let m;const N='(\\d+(?:[.,]\\d+)?)',n=x=>+String(x).replace(',','.');
  if(f==='height'){if(m=t.match(new RegExp('^'+N+"\\s*(?:'|ft\\.?|feet|foot)\\s*(?:"+N+'\\s*(?:"|\'\'|in\\.?|inch(?:es)?)?)?$')))return(n(m[1])*12+(m[2]?n(m[2]):0))*2.54;
    if(m=t.match(new RegExp('^'+N+'\\s*(?:"|in\\.?|inch(?:es)?)$')))return n(m[1])*2.54;if(m=t.match(new RegExp('^'+N+'\\s*cm$')))return n(m[1]);if(m=t.match(new RegExp('^'+N+'\\s*(?:m|meters?|metres?)$')))return n(m[1])*100;
    if(m=t.match(new RegExp('^'+N+'$'))){const v=n(m[1]);return u==='met'?(v<3?v*100:v):(v<10?v*30.48:v*2.54)}return null}
  if(m=t.match(new RegExp('^'+N+'\\s*(?:lbs?\\.?|pounds?)$')))return n(m[1])*0.45359237;if(m=t.match(new RegExp('^'+N+'\\s*(?:kgs?|kilos?|kilograms?)$')))return n(m[1]);
  if(m=t.match(new RegExp('^'+N+'$'))){const v=n(m[1]);return u==='met'?v:v*0.45359237}return null}
function uFmt(f,v,u){if(f==='height'){if(u==='met')return v>=100?(v/100).toFixed(2)+' m':Math.round(v)+' cm';const i=Math.round(v/2.54);return`${Math.floor(i/12)}'${i%12}"`}return u==='met'?(v<10?Math.round(v*10)/10:Math.round(v))+' kg':Math.round(v/0.45359237)+' lb'}
function uConv(f){const u=unitOf(f),v=uParse(f,S[f],u);return v==null?'':uFmt(f,v,u==='met'?'imp':'met')}
// next value for the ▴▾ arrows (shared with the character creator)
function uNext(f,t,u,d){if(f==='age'){t=String(t||'');const m=t.match(/\d+/),v=Math.max(0,(m?+m[0]:19)+d);return m?t.slice(0,m.index)+v+t.slice(m.index+m[0].length):String(v)}let v=uParse(f,t,u);if(v==null)v=f==='height'?(u==='met'?168:167.64):(u==='met'?68:150*0.45359237);
  if(f==='height')v=u==='met'?Math.max(1,Math.round(v)+d):Math.max(1,Math.round(v/2.54)+d)*2.54;else v=u==='met'?Math.max(0.5,Math.round(v)+d):Math.max(1,Math.round(v/0.45359237)+d)*0.45359237;return uFmt(f,v,u)}
function uStep(f,d){const u=f==='age'?'':unitOf(f);snap('ustep'+f);S[f]=uNext(f,S[f],u,d);save();const i=document.querySelector(`[data-f="${f}"]`);if(i)i.value=S[f]}
// +/- steppers: the mouse steps at once and repeats while held. A finger may be starting a scroll, so it steps on lift if it barely moved, or repeats once held still for 400ms; a scroll (pointercancel) or a move of 10px steps nothing
let UST=null;document.addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest('[data-us]');if(!b)return;const T=!!e.pointerType&&e.pointerType!=='mouse';if(!T)e.preventDefault();const f=b.dataset.us,d=+b.dataset.d,go=b.dataset.ccus!=null?()=>ccUStep(f,d):()=>uStep(f,d),x0=e.clientX,y0=e.clientY;let n=0;const g=()=>{n++;go()};if(!T)g();clearTimeout(UST);clearInterval(UST);UST=setTimeout(()=>{if(T)g();UST=setInterval(g,70)},400);
  const end=()=>{clearTimeout(UST);clearInterval(UST);UST=null;removeEventListener('pointerup',up);removeEventListener('pointercancel',end);removeEventListener('pointermove',mv);b.removeEventListener('pointerleave',end)},up=ev=>{const tap=T&&!n&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<10;end();if(tap)go()},mv=ev=>{if(T&&!n&&Math.hypot(ev.clientX-x0,ev.clientY-y0)>=10)end()};
  addEventListener('pointerup',up);addEventListener('pointercancel',end);addEventListener('pointermove',mv);b.addEventListener('pointerleave',end)});
function renderUnits(){for(const f in UN){const b=$('u-'+f);if(b)b.textContent=UN[f][unitOf(f)]}}
// one-line fields (attacks, items, features, resources): … when cut off, scroll the rest into view on hover
const ONESEL='#atk input,.spa .one,#items .itm input[data-f$=".name"],#items .itm input[data-f$=".cost"],.ft .ftt,.ft .fts,#res .one';
let ONEA=null;document.addEventListener('mouseover',e=>{if(!e.target.closest)return;const td=e.target.closest('td'),el=e.target.closest(ONESEL)||(td&&td.querySelector(ONESEL)),host=td&&td.contains(el)?td:el;if(!el||el.classList.contains('scr')||el===document.activeElement||el.closest('.ft.col'))return;el.classList.add('ONE');const max=el.scrollWidth-el.clientWidth;if(max<=1)return;el.classList.add('scr');let last=null;const step=ts=>{if(!el.classList.contains('scr'))return;if(last!=null)el.scrollLeft=Math.min(max,el.scrollLeft+(ts-last)*0.22);last=ts;if(el.scrollLeft<max)requestAnimationFrame(step)};requestAnimationFrame(step);const off=()=>{host.removeEventListener('mouseleave',off);el.classList.remove('scr');if(el!==document.activeElement)el.scrollLeft=0};host.addEventListener('mouseleave',off)});
// slide a cut-off line sideways to show the rest, at one speed everywhere (skill names, dropdowns): t moves d px
function slideX(t,d){t.style.transition=`transform ${Math.max(.25,d/220)}s linear`;t.style.transform=`translateX(${-d-2}px)`}
function slideBack(t){t.style.transition='transform .15s';t.style.transform=''}
// long skill names: one line with …, scroll to show the rest on hover
document.addEventListener('mouseover',e=>{const n=e.target.closest&&e.target.closest('.skn');if(!n||n.classList.contains('scr'))return;const t=n.firstElementChild,d=t.scrollWidth-n.clientWidth;if(d<=1)return;n.classList.add('scr');slideX(t,d);const off=()=>{n.removeEventListener('mouseleave',off);slideBack(t);setTimeout(()=>{if(!n.matches(':hover'))n.classList.remove('scr')},160)};n.addEventListener('mouseleave',off)});
// dropdowns keep one width (css --selw), so a long pick is cut off: on mouse hover it slides like skill names. A <select> can't move its own text, so a copy (.selm) sits over it, stopping short of the arrow; any press, key, scroll or re-render drops it. Mouse only: on a phone the picker shows the whole text
let SELM=null;function selmOff(){const m=SELM;if(!m)return;SELM=null;clearInterval(m.iv);m.el.remove();m.s.removeEventListener('pointerleave',selmOff)}
function selBg(el){for(;el&&el.nodeType===1;el=el.parentElement){const c=getComputedStyle(el).backgroundColor;if(c&&c!=='transparent'&&!/rgba\([^)]*,\s*0\)$/.test(c))return c}return getComputedStyle(document.body).backgroundColor||'#fff'}
document.addEventListener('pointerover',e=>{if(e.pointerType!=='mouse'||!e.target.closest)return;const s=e.target.closest('select');if(!s||s.multiple||s.size>1||(SELM&&SELM.s===s))return;selmOff();const o=s.selectedOptions[0],tx=o&&o.textContent.trim();if(!tx)return;
  const cs=getComputedStyle(s),r=s.getBoundingClientRect(),px=k=>parseFloat(cs[k])||0,l=px('borderLeftWidth')+px('paddingLeft'),arw=cs.appearance==='none'?0:Math.max(16,px('fontSize')*1.3),w=r.width-l-px('borderRightWidth')-px('paddingRight')-arw;if(w<16)return;
  const el=document.createElement('div'),t=document.createElement('span');el.className='selm';t.textContent=tx;el.appendChild(t);Object.assign(el.style,{left:r.left+l+'px',top:r.top+px('borderTopWidth')+'px',width:w+'px',height:r.height-px('borderTopWidth')-px('borderBottomWidth')+'px',font:cs.font,letterSpacing:cs.letterSpacing,textTransform:cs.textTransform,color:getComputedStyle(o).color||cs.color,background:selBg(s)});document.body.appendChild(el);const d=t.offsetWidth-w;if(d<=1){el.remove();return}
  SELM={s,el,iv:setInterval(()=>{if(!s.isConnected||!s.matches(':hover'))selmOff()},250)};s.addEventListener('pointerleave',selmOff);requestAnimationFrame(()=>{if(SELM&&SELM.el===el)slideX(t,d)})});
for(const ev of['pointerdown','keydown','change','wheel'])addEventListener(ev,selmOff,true);addEventListener('scroll',selmOff,true);addEventListener('blur',selmOff);
// personality boxes in ✎ mode: ideas from the background's characteristic tables (+ 🎲 with dice on), like the creator
const TSUG=[['traits','pt'],['ideals','id'],['bonds','bo'],['flaws','fl']];
function bgChar(){let d=S.bgInfo&&S.bgInfo.def;if(!(d&&d.ch)&&S.background){d=(((R.lib||{}).bg)||[]).find(x=>x.n===S.background)||(RBD||[]).find(x=>x.k==='bg'&&x.n===S.background)||d;if(!RBD)rbData().then(()=>render())}return d&&d.ch?d:null}
function renderTraitSug(){const d=bgChar();for(const[f,ck]of TSUG){const ta=document.querySelector(`#p-sheet textarea[data-f="${f}"],textarea[data-f="${f}"]`);if(!ta)continue;const box=ta.parentElement;let w=box.querySelector('.tsug');const L=d&&d.ch[ck]||[];if(!L.length){if(w)w.remove();continue}
  const cur=String(S[f]||'');const h=`<select data-tsug="${f}" aria-label="Ideas from ${esc(d.n)}"><option value="">Ideas from ${esc(d.n)}…</option>${L.map(x=>`<option${cur.includes(x)?' disabled':''}>${esc(x)}</option>`).join('')}</select>${ST('dice')?`<button class="sm2" data-a="trnd" data-k="${f}" title="Add a random one you don’t have yet">🎲</button>`:''}`;
  if(!w){w=document.createElement('div');w.className='tsug eo';ta.after(w)}if(w.dataset.h!==h){w.innerHTML=h;w.dataset.h=h}}}
function traitAdd(f,v){if(!v)return;act('',()=>{S[f]=[String(S[f]||'').trim(),v].filter(Boolean).join('\n')},false);const ta=document.querySelector(`textarea[data-f="${f}"]`);if(ta){ta.value=S[f];try{pvText(ta);fit(ta)}catch(e){}}}
// compendium editors: a "Save changes" footer appears once something in the popup is edited
var SF=null;function sfShow(){if(!SF||$('savef'))return;if(!$(SF.el)){SF=null;return}SF.dirty=1;const f=document.createElement('div');f.id='savef';f.className='row stickb savef';f.innerHTML='<span class="note" style="margin-right:auto">Unsaved changes</span><button data-a="sfdisc">Discard</button><button class="go" data-a="sfsave">Save changes</button>';$('mb').appendChild(f)}
['input','change'].forEach(ev=>document.addEventListener(ev,e=>{if(SF&&e.target.closest&&e.target.closest('#mb')&&!e.target.closest('#savef'))sfShow()}));
document.addEventListener('click',e=>{if(SF&&e.target.closest&&e.target.closest('#mb [data-a=ceadd],#mb [data-a=rbtadd],#mb [data-a=rbtdel],#mb [data-a^=cedel],#mb [data-a^=ce]')&&!e.target.closest('[data-a=ceok],[data-a=ceuse],[data-a=ceback]'))setTimeout(sfShow,0)},true);
// an edited own race/background flows into characters that use it: the stored copy, the name, and trait cards the player hasn't changed
function libSync(kind,o,n){let cnt=0;const chg=[];const ok=t=>String(t||'').trim();for(const ch of Object.values(R.chars||{})){const key=kind==='race'?'raceInfo':'bgInfo',fld=kind==='race'?'race':'background',inf=ch[key];
  const uses=inf&&inf.def&&inf.def.n===o.n||!inf&&ch[fld]===o.n;if(!uses)continue;cnt++;if(ch[fld]===o.n)ch[fld]=n.n;
  if(inf&&inf.def){const ot=inf.def.t||[];const src0=kind==='race'?o.n:`${o.n} (background)`,src1=kind==='race'?n.n:`${n.n} (background)`;
    for(const id of(inf.applied&&inf.applied.feats)||[]){const c=(ch.feats||[]).find(f=>f.id===id);if(!c)continue;const i=ot.findIndex(x=>x[0]===c.title);if(i<0||!n.t[i])continue;if(ok(c.text)===ok(ot[i][1])&&c.title===ot[i][0]){c.title=n.t[i][0];c.text=n.t[i][1]}if(c.source===src0)c.source=src1}
    inf.def=JSON.parse(JSON.stringify(n))}
  ch.savedAt=Date.now();chg.push(ch)}if(cnt)persist();return cnt}
function saveMeta(){persist()}
function snap(k){const t=Date.now();if(k&&k===snapK&&t-snapT<1500){snapT=t;return}snapK=k||'';snapT=t;hist.push(JSON.stringify(S));if(hist.length>100)hist.shift();fut.length=0;unre()}
function unre(){const u=document.getElementById('undob'),r=document.getElementById('redob');if(u)u.disabled=!hist.length;if(r)r.disabled=!fut.length}
function restore(j){S=JSON.parse(j);if(!memOnly())R.chars[S.id]=S;save();render();unre()}
function act(msg,fn,undoable=true){snap('');fn();save();render();if(msg)toast(msg,undoable)}
let tT,LIBU=null;function toast(m,u){LIBU=null;$('tmsg').textContent=m;$('toast').querySelector('button').hidden=!u;$('toast').hidden=false;clearTimeout(tT);tT=setTimeout(()=>$('toast').hidden=true,6000)}
function switchTo(id){R.cur=id;S=R.chars[id];hist.length=0;fut.length=0;unre();saveMeta();render()}
// open the current character, or the first one, or the start screen when there are none
function openCur(){if(!R.chars[R.cur])R.cur=Object.keys(R.chars)[0]||null;if(R.cur){switchTo(R.cur);return}S=noChar();hist.length=0;fut.length=0;unre();saveMeta();render()}
function openDemo(){S=sample();hist.length=0;fut.length=0;unre();render();if(location.hash&&location.hash!=='#character')location.hash='#character'}
let pendImp=null;function importChar(c,msg){c=norm(c);const ex=R.chars[c.id];if(ex&&!ex.isSample){pendImp={c,msg};openM(`<h3>${esc(ex.name||'This character')} is already on this sheet</h3><p>Replace the copy you have, or keep both?</p><div class="row"><button class="go" data-a="impreplace">Replace it</button><button data-a="impboth">Keep both</button></div>`);return}addChar(c,msg)}
function addChar(c,msg,replace){c=norm(c);if(!replace&&R.chars[c.id])c.id=nid();if(c.isSample)for(const id of c.pics||[])if(PICM.has(id))picStore(id,PICM.get(id));delete c.isSample;delete c.isBlank;R.chars[c.id]=c;S=c;R.cur=c.id;save();saveMeta();hist.length=0;fut.length=0;unre();render();toast(msg,false)}

function getPath(p){return p.split('.').reduce((o,k)=>o==null?o:o[k],S)}
function setF(){document.querySelectorAll('[data-f]').forEach(el=>{if(el.type==='checkbox'||el.closest('#atk,#res,#abil,#coins,#sinfo,#feats,#items'))return;const v=getPath(el.dataset.f);if(document.activeElement!==el)el.value=v??''});try{fxShow()}catch(e){}setTimeout(()=>document.querySelectorAll('#items input.iq').forEach(t=>{if(t.value===''&&(t.matches(':hover')||document.activeElement===t)){t.value='1';t.dataset.hv='1'}}),0)}
function hpColor(){const c=document.querySelector('[data-f="hp.cur"]'),t=document.querySelector('[data-f="hp.temp"]'),cv=parseInt(c.value,10),tv=parseInt(t.value,10);c.classList.toggle('hpov',cv>S.hp.max);c.classList.toggle('neg',cv<0);t.classList.toggle('neg',tv<0)}
document.addEventListener('input',e=>{if(e.target.matches('[data-f^="hp."]'))hpColor()});
document.addEventListener('change',e=>{if(e.target.id!=='hdl')return;const v=parseInt(e.target.value,10);act('',()=>{S.hdUsed=S.level-(isNaN(v)?0:v)},false)});

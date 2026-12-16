// drag to reorder: features (own + automatic), attacks (own + spell rows), equipment, resources
// attack columns: drag the edge between headers to resize (device setting, double-click resets)
var ACW=(()=>{try{const v=JSON.parse(localStorage.getItem('dnd5e-atkcols'));if(Array.isArray(v)&&v.length===3)return v}catch(e){}return null})();
var ICW=(()=>{try{const v=JSON.parse(localStorage.getItem('dnd5e-itcols'));if(v&&typeof v==='object')return v}catch(e){}return{}})();
function icwApply(){const b=$('items');if(!b)return;for(const c of['q','c','w'])b.style.setProperty('--i'+c+'w',ICW[c]?ICW[c]+'px':'')}
(()=>{let d=null;document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('[data-icol]');if(!h)return;e.preventDefault();e.stopImmediatePropagation();const c=h.dataset.icol,sp=h.parentElement,it=$('items').querySelector('.ith>span[style*="flex:1"]');d={h,c,x:e.clientX,w:sp.getBoundingClientRect().width,max:sp.getBoundingClientRect().width+(it?it.getBoundingClientRect().width-90:0)};h.classList.add('on')},true);
 document.addEventListener('pointermove',e=>{if(!d)return;ICW[d.c]=Math.round(Math.max(28,Math.min(d.max,d.w-(e.clientX-d.x))));icwApply()});
 const up=()=>{if(!d)return;d.h.classList.remove('on');d=null;try{localStorage.setItem('dnd5e-itcols',JSON.stringify(ICW))}catch(e){}};document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 document.addEventListener('dblclick',e=>{const h=e.target.closest&&e.target.closest('[data-icol]');if(h){delete ICW[h.dataset.icol];try{localStorage.setItem('dnd5e-itcols',JSON.stringify(ICW))}catch(e){}icwApply()}});icwApply()})();
function acwApply(){const t=document.querySelector('table.atk');if(!t)return;const w=ACW||[42,22,36];t.querySelectorAll('col').forEach((c,i)=>{if(i<3)c.style.width=w[i]+'%'})}
(()=>{let d=null;document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.colr[data-colr]');if(!h)return;e.preventDefault();e.stopPropagation();const t=h.closest('table'),i=+h.dataset.colr,ths=[...t.querySelectorAll('thead th')].slice(0,3),px=ths.map(x=>x.getBoundingClientRect().width),tot=px.reduce((a,b)=>a+b,0);d={h,i,x:e.clientX,px,tot};h.classList.add('on')},true);
 document.addEventListener('pointermove',e=>{if(!d)return;const{i,px,tot}=d,dx=e.clientX-d.x,min=tot*.12,a=Math.max(min,Math.min(px[i]+px[i+1]-min,px[i]+dx)),w=px.map(v=>v/tot*100);w[i]=a/tot*100;w[i+1]=(px[i]+px[i+1]-a)/tot*100;ACW=w.map(v=>Math.round(v*10)/10);acwApply()});
 const up=()=>{if(!d)return;d.h.classList.remove('on');d=null;try{localStorage.setItem('dnd5e-atkcols',JSON.stringify(ACW))}catch(e){}};document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up);
 document.addEventListener('dblclick',e=>{if(e.target.closest&&e.target.closest('.colr[data-colr]')){ACW=null;try{localStorage.removeItem('dnd5e-atkcols')}catch(e){}acwApply()}});
 document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.colr')){e.stopImmediatePropagation();e.preventDefault()}},true);acwApply()})();
// click a column header: sort once (undoable); same column again = reverse
var SRTL=null;function dAvg(t){t=String(t||'').split('/')[0];let v=0,hit=0;t.replace(/(\d*)d(\d+)/gi,(m,n,d)=>{v+=(+n||1)*(+d+1)/2;hit=1;return''}).replace(/[+-]\s*\d+(?![\d.]*\s*d)/g,m=>{v+=+m.replace(/\s/g,'');return''});if(!hit&&/^\s*\d+/.test(t)){v=parseInt(t);hit=1}return hit?v:-1e9}
function gpOf(t){const m=String(t||'').match(/([\d.,]+)\s*(pp|gp|ep|sp|cp)?/i);if(!m)return-1e9;return parseFloat(m[1].replace(/,/g,''))*({pp:10,gp:1,ep:.5,sp:.1,cp:.01}[(m[2]||'gp').toLowerCase()])}
var WP=null;function srtGo(l,c){const rows=[...$(ORDC[l]).querySelectorAll(':scope>[data-ord]')];let wp=-1;if(l==='items'&&c==='w'){if(WP==null)WP=S.wu==='kg'?1:-1;wp=WP=(WP+1)%4;const u=wp<2?'lb':'kg';if((S.wu||'lb')!==u){S.wu=u;save();renderItems()}if(rows.length<2){toast(`Weights in ${u}.`,false);return}}else WP=null;if(rows.length<2)return;
  const cell=(r,i)=>{const td=r.children[i];if(!td)return'';const sp=td.querySelector('.spn');if(sp)return sp.textContent;const inp=td.querySelector('input');return inp?inp.value:td.textContent};
  const it=r=>S.items.find(x=>x.id===r.dataset.ord)||{};
  const key=l==='atk'?{n:r=>cell(r,0).trim().toLowerCase(),b:r=>{const m=cell(r,1).trim().match(/^[+-]?\s*\d+/);return m?+m[0].replace(/\s/g,''):-1e9},d:r=>dAvg(cell(r,2))}[c]
   :{n:r=>(it(r).name||'').trim().toLowerCase(),q:r=>+(it(r).qty??1),c:r=>gpOf(it(r).cost),w:r=>+it(r).wt||0}[c];
  const id=l+'|'+c,rev=SRTL===id;SRTL=rev?null:id;const asc=wp>=0?wp%2===1:c==='n'?!rev:rev;
  const v=rows.map((r,i)=>({k:r.dataset.ord,v:key(r),i}));v.sort((a,b)=>{const x=typeof a.v==='string'?a.v.localeCompare(b.v):a.v===b.v?0:a.v<b.v?-1:1;return(x?(asc?x:-x):0)||a.i-b.i});
  const keys=v.map(x=>x.k);ordSet(l,keys);SRTL=rev?null:id;if(wp>=0){toast(`Sorted by weight in ${S.wu||'lb'}, ${asc?'lowest':'highest'} first.`,true);return}
  const nm={n:'name',b:'attack bonus',d:'average damage',q:'quantity',c:'cost',w:'weight'}[c];toast(`Sorted by ${nm}${c==='n'?(asc?' (A–Z)':' (Z–A)'):(asc?', lowest first':', highest first')}.`,true)}
const ORDC={feats:'feats',atk:'atk',items:'items',res:'res'};
function ordNow(l){const c=$(ORDC[l]);return c?[...c.querySelectorAll(':scope>[data-ord]')].map(x=>x.dataset.ord):[]}
function ordApply(l){const c=$(l==='feats'?'feats':'atk');if(!c)return;const src=l==='feats'?[...$('featsAuto').querySelectorAll(':scope>.ft'),...c.querySelectorAll(':scope>.ft')]:[...c.querySelectorAll(':scope>tr'),...$('spatk').querySelectorAll(':scope>tr')];
  const m=new Map(src.map(x=>[x.dataset.ord,x])),def=src.map(x=>x.dataset.ord),O=(l==='feats'?S.fOrder:S.aOrder)||[],out=O.filter(k=>m.has(k));for(let i=0;i<def.length;i++){const k=def[i];if(out.includes(k))continue;if(l==='feats'&&O.length&&k.startsWith('f:')){out.push(k);continue}let j=-1;for(let p=i-1;p>=0&&j<0;p--)j=out.indexOf(def[p]);out.splice(j+1,0,k)}
  for(const k of out)c.appendChild(m.get(k))}
function ordSet(l,keys){act('',()=>{if(l==='feats'){S.fOrder=keys;const ids=keys.filter(k=>k.startsWith('f:')).map(k=>k.slice(2)),mm=new Map(S.feats.map(f=>[f.id,f]));S.feats=ids.map(i=>mm.get(i)).filter(Boolean).concat(S.feats.filter(f=>!ids.includes(f.id)))}
  else if(l==='atk'){S.aOrder=keys;const ids=keys.filter(k=>k.startsWith('m:')).map(k=>k.slice(2)),mm=new Map(S.attacks.map(a=>[a.id,a]));S.attacks=ids.map(i=>mm.get(i)).filter(Boolean).concat(S.attacks.filter(a=>!ids.includes(a.id)))}
  else{const A=l==='items'?S.items:S.res,mm=new Map(A.map(x=>[x.id,x])),n=keys.map(i=>mm.get(i)).filter(Boolean).concat(A.filter(x=>!keys.includes(x.id)));if(l==='items')S.items=n;else S.res=n}},true)}
(()=>{let dr=null;
document.addEventListener('pointerdown',e=>{const h=e.target.closest('[data-drag]');if(!h||e.button)return;const row=h.closest('[data-ord]');if(!row)return;e.preventDefault();dr={row,l:h.dataset.drag,c:row.parentNode,k0:ordNow(h.dataset.drag).join('\n')};row.classList.add('dragging');try{h.releasePointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{if(!dr)return;e.preventDefault();const el=document.elementFromPoint(e.clientX,e.clientY),o=el&&el.closest('[data-ord]');if(!o||o===dr.row||o.parentNode!==dr.c)return;const r=o.getBoundingClientRect();dr.c.insertBefore(dr.row,e.clientY<r.top+r.height/2?o:o.nextSibling)},{passive:false});
const end=()=>{if(!dr)return;const d=dr;dr=null;d.row.classList.remove('dragging');const k=ordNow(d.l);if(k.join('\n')!==d.k0){SRTL=null;ordSet(d.l,k)}};
document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.drag')){e.stopImmediatePropagation();e.preventDefault()}},true);

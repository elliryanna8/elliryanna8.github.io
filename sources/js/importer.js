/* D&D 5e sheet: book importer (PDF scan, OCR, review). Loaded on demand by js/sheet/library.js. */
/* ---------- OCR clean-up for scanned books: SRD text (bundled) is the dictionary, plus words the book itself uses often ---------- */
const OCR=(()=>{let V=null,TOT=1,D=new Map();const C=new Map();
  const SUB=[['e','c'],['c','e'],['i','l'],['l','i'],['l','t'],['t','l'],['rn','m'],['m','rn'],['o','c'],['c','o'],['h','b'],['b','h'],['ii','u'],['li','h'],['f','t'],['n','u'],['u','n'],['s','e'],['a','o'],['o','a'],['lh','th'],['d','cl'],['cl','d'],['v','y'],['fl','ff'],['fi','ff'],['ll','lt'],['ln','in'],['i','r'],['j','i'],['j','l'],['o','d'],['tb','th'],['iu','in']];
  async function vocab(){if(V)return V;const M=new Map();const add=s=>{const m=String(s).toLowerCase().match(/[a-z]+/g);if(m)for(const w of m)M.set(w,(M.get(w)||0)+1)};
    const walk=o=>{if(o==null)return;if(typeof o==='string')add(o);else if(Array.isArray(o))o.forEach(walk);else if(typeof o==='object')for(const k in o)walk(o[k])};
    for(const f of['data/lvl.json','data/races.json','data/backgrounds.json'])try{walk(await DL.json(f))}catch(e){}
    try{walk(SPL.filter(s=>!s.lib))}catch(e){}
    for(const k of['monster','item','magicitem','feat','condition','class'])try{walk(await DL.load(k))}catch(e){}
    for(const w of['a','i','you','your','yours','the','of','to','and','or','in','on','at','by','for','with','as','is','it','be','an','if','so','no','up','we','us','he','she','they','them','their','this','that','these','those'])M.set(w,(M.get(w)||0)+50);
    for(const w of['born','was','were','are','has','have','had','not','but','from','into','which','while','would','can','must','each','its','also','when','where','then','than','there','who','been','being'])if((M.get(w)||0)<5)M.set(w,5);
    // the bundled text has its own typos ("thecreature", "savingthrow", "tbe"); words like that must not count as real words
    const FW=new Set(['the','your','you','and','from','while','that','this','which','would','has','must','can','into','where','with','each','its']),PFX=/^(in|un|re|dis|else|any|some|no|every|with)$/;
    for(const[w,n]of[...M])if(n<=2){let bad=false;if(w.length>=7)for(let i=2;i<=w.length-2&&!bad;i++){const a=w.slice(0,i),b=w.slice(i),ca=M.get(a)||0,cb=M.get(b)||0;if(!PFX.test(a)&&ca>=20&&cb>=20&&(FW.has(a)||FW.has(b)||(n<=1&&ca>=500&&cb>=500)))bad=true}
      if(!bad)for(const x of variants(w))if((M.get(x)||0)>=3000){bad=true;break}if(bad)M.delete(w)}
    V=M;TOT=[...M.values()].reduce((a,b)=>a+b,0);return V}
  function variants(w){const o=new Set();for(const[a,b]of SUB){let i=w.indexOf(a);while(i>=0){o.add(w.slice(0,i)+b+w.slice(i+a.length));i=w.indexOf(a,i+1)}}return o}
  function fix1(w){if(V.has(w))return w;if(C.has(w))return C.get(w);let best=null,bf=0;const v1=variants(w);
    for(const x of v1)if(V.has(x)&&V.get(x)>bf){best=x;bf=V.get(x)}
    if(!best&&w.length>3)for(const x of v1)for(const y of variants(x))if(V.has(y)&&V.get(y)>bf){best=y;bf=V.get(y)}
    if(!best&&(D.get(w)||0)>=3)best=w;C.set(w,best);return best}
  function seg(w){const n=w.length,B=new Array(n+1).fill(null);B[0]={s:0,p:[]};
    for(let i=1;i<=n;i++)for(let j=Math.max(0,i-18);j<i;j++){if(!B[j])continue;const p=w.slice(j,i);if(p.length===1&&p!=='a'&&p!=='i')continue;let f=V.has(p)?p:null,pen=0;if(!f&&p.length>=4){const x=fix1(p);if(x&&V.has(x)){f=x;pen=3}}if(!f)continue;const sc=B[j].s+Math.log(V.get(f)/TOT)-pen-1;if(!B[i]||sc>B[i].s)B[i]={s:sc,p:[...B[j].p,f]}}
    return B[n]&&B[n].p.length>1&&B[n].p.length<=5?B[n].p:null}
  const SMALL=new Set(['the','a','an','your','you','if','when','at','as','on','in','of','to','this','that','each','it','its','for','with','and','or']);
  const caseLike=(orig,r)=>orig.length>1&&orig===orig.toUpperCase()&&/[A-Z]/.test(orig)?r.toUpperCase():/^[A-Z]/.test(orig)?r[0].toUpperCase()+r.slice(1):r;
  function word(t){const lw=t.toLowerCase();if(V.has(lw))return t;const k='w:'+t;if(C.has(k))return C.get(k);let r=null;
    const dn=D.get(lw)||0;let kv=false;if(dn>=3){for(const x of variants(lw))if(V.has(x)&&V.get(x)>dn){kv=true;break}if(!kv){C.set(k,t);return t}}
    if(lw.length>=4&&/[a-z][A-Z]/.test(t)&&!/^(?:Mc|Mac|De|Di|Da|Du|La|Le|Van|Von|O)[A-Z]/.test(t)){const parts=t.split(/(?<=[a-z])(?=[A-Z])/).map(word);r=parts.join(' ')}
    if(!r){let s=lw.length>=4?seg(lw):null;if(s&&/^[A-Z][a-z]/.test(t)&&!SMALL.has(s[0]))s=null;if(s){let pos=0;r=s.map(p=>{const o=t.slice(pos,pos+p.length);pos+=p.length;return o.toLowerCase()===p?o:caseLike(o,p)}).join(' ')}}
    if(!r){const f=fix1(lw);if(f&&f!==lw)r=caseLike(t,f)}
    r=r||t;C.set(k,r);return r}
  function line(s){s=pre(s);return words(s)}
  function pre(s){return s.replace(/\b(\d{1,2})d([\dlIOo]{1,2})\b/g,(m,a,b)=>{const n=b.replace(/[lI]/g,'1').replace(/[Oo]/g,'0');return/^(4|6|8|10|12|20|100)$/.test(n)?a+'d'+n:m}).replace(/\b(\d{1,2})[1lI]h(?=\s*-?\s*le[vy]e)/g,(m,a)=>a==='1'?'11th':/[23]$/.test(a)&&!/1[23]$/.test(a)?m:a+'th').replace(/\bA[IlL1]\s+(?=\d{1,2}(?:st|nd|rd|th)\b)/g,'At ').replace(/(\d(?:st|nd|rd|th))(?=le[vy]e)/g,'$1 ').replace(/\ble[vy]e[iI1!](?=[\s.,;:]|$)/g,'level').replace(/\bleve [Il!]\b/g,'level').replace(/\bleve Is\b/g,'levels').replace(/\b(?:let|lst|Ist|1 st)(?=[ .-]?level)/g,'1st').replace(/\b([\dIlOS]{1,2})(st|nd|rd|th)\b/g,(m,a,b)=>{if(/^\d+$/.test(a))return m;const n=parseInt(a.replace(/[Il]/g,'1').replace(/O/g,'0').replace(/S/g,'5'));return n>=1&&n<=20?n+b:m}).replace(/\bU(?:[il1][!t]|!t)(?=[\s:]|$)/g,'Hit').replace(/\bUigher\b/g,'Higher').replace(/\bleve [Il!]\b/g,'level').replace(/\bAbi\w{1,3}ty Sc\w{2}e [Il1]n\w{2,4}ase/gi,'Ability Score Increase').replace(/\b(by|increases? by|increase by) I\b/g,'$1 1').replace(/\b[lI](st|d\d+)\b/g,'1$1').replace(/([A-Za-z])1(?=[a-z])/g,'$1l').replace(/\b1(?=[a-z]{2})(?!(?:st|nd|rd|th)\b)/g,'l').replace(/([a-z])0(?=[a-z])/g,'$1o').replace(/\b0&0\b|\bO&O\b/g,'D&D').replace(/\b(\d+)d[lI](\d)/g,'$1d1$2').replace(/\bI(?= (?:action|bonus action|reaction|minute|hour|round|day|mile|foot|inch|turn|week|year)s?\b)/g,'1').replace(/\b([A-Za-z]+)(\d+)\b/g,(m,a,b)=>V&&a.length>1&&V.has(a.toLowerCase())?a+' '+b:m).replace(/\b(\d)([a-z]{3,})\b/g,(m,a,b)=>V&&V.has(b)?a+' '+b:m)}
  function words(s){return s.replace(/[A-Za-z][A-Za-z']*/g,m=>{if(m.length<2)return m;const ap=m.match(/^(.*?)('[a-z]+)$/);if(ap)return word(ap[1])+ap[2];return word(m)})}
  // decide whether a document looks OCR'd and remember its own word counts
  function learn(texts){D=new Map();C.clear();let n=0,bad=0;for(const t of texts){const m=t.toLowerCase().match(/[a-z]+/g);if(!m)continue;for(const w of m){D.set(w,(D.get(w)||0)+1)}}
    for(const t of texts){const m=t.toLowerCase().match(/[a-z]{3,}/g);if(!m)continue;for(const w of m){n++;if(!V.has(w)){for(const x of variants(w))if(V.has(x)){bad++;break}}}}
    return n?bad/n:0}
  function join(a,b){const m=a.match(/([A-Za-z]+)$/),k=b.match(/^([a-z]+)/);if(m&&k&&V&&!V.has(m[1].toLowerCase())&&!V.has(k[1])&&V.has((m[1]+k[1]).toLowerCase()))return a+b;return a+' '+b}
  return{vocab,learn,line,pre,join,seg:w=>V?seg(String(w).toLowerCase()):null,vc:w=>V&&V.get(w)||0,has:w=>!!V&&V.has(w),cnt:w=>D.get(w)||0,fix:w=>{if(!V)return null;const f=fix1(w.toLowerCase());return f?caseLike(w,f):null},known:w=>!!V&&(V.has(w)||(D.get(w)||0)>=2)}})();
function fragFix(t){t=t.replace(/\b([A-Za-z]+)- ([A-Za-z]+)/g,'$1-$2');const w=t.split(' ');const SUF=/^(ing|ion|ions|ed|er|ers|ly|age|ness|ment)$/i;
  for(let i=0;i<w.length-1;i++){for(let k=Math.min(4,w.length-i);k>=2;k--){const ps=w.slice(i,i+k),la=ps[k-1].match(/^([A-Za-z]{2,})([,.;:!?)]*)$/);if(!la||!ps.slice(0,-1).every(x=>/^[A-Za-z]{2,}$/.test(x)))continue;
    const core=[...ps.slice(0,-1),la[1]],lo=core.map(x=>x.toLowerCase()),m=lo.join('');if(!OCR.known(m))continue;
    if(lo.some(x=>!OCR.has(x))||SUF.test(lo[k-1])||(k===2&&OCR.vc(m)>=5&&OCR.vc(m)>=OCR.vc(lo[1]))){w.splice(i,k,core[0]+lo.slice(1).join('')+la[2]);i--;break}}}for(let i=1;i<w.length;i++){if(/^[A-Za-z]$/.test(w[i])&&!/^(a|A|I)$/.test(w[i])&&/[A-Za-z]$/.test(w[i-1])&&OCR.known((w[i-1]+w[i]).toLowerCase())){w.splice(i-1,2,w[i-1]+w[i].toLowerCase());i--}}for(let i=0;i<w.length-1;i++){if(/^[A-Za-z]$/.test(w[i])&&!/^(a|A|I)$/.test(w[i])&&/^[A-Za-z]/.test(w[i+1])){const m=(w[i]+w[i+1]);if(OCR.known(m.toLowerCase())){w.splice(i,2,w[i]+w[i+1].toLowerCase());i--}}}return w.join(' ')}
function nmFix(t){const o=t;t=fragFix(t);t=t.replace(/\b(of|the|and)([a-z]{3,})\b/gi,(m,a,b)=>OCR.has(m.toLowerCase())||!OCR.known(b.toLowerCase())?m:a+' '+b);
  t=t.replace(/\b([A-Za-z]{2,}) ([A-Za-z])\b/g,(m,a,b)=>/^(a|i)$/i.test(b)||OCR.known(a.toLowerCase())||!OCR.known((a+b).toLowerCase())?m:a+b.toLowerCase());
  t=t.replace(/^([^()]+?) \(([^()]*) \(([^()]+)\)\)$/,(m,a,b,c)=>b.toLowerCase().includes(a.toLowerCase())?a+' ('+c+')':m);
  return t===o?t:titleCase(t)}
function titleCase(t){const sm=new Set(['of','the','and','a','an','in','on','to','for','with','at','by','or','from']);return t.toLowerCase().replace(/[a-z][a-z']*/g,(w,i)=>i>0&&sm.has(w)?w:w[0].toUpperCase()+w.slice(1)).replace(/(^|[(\-/])([a-z])/g,(m,a,b)=>a+b.toUpperCase())}
async function bookParas(buf,onp,opt){const lib=await loadPdf();const doc=await lib.getDocument({data:buf}).promise;let pages=[];let title='';try{title=((await doc.getMetadata()).info||{}).Title||''}catch(e){}
  if(opt&&opt.ocr)pages=await ocrPages(doc,opt.ocr.from,opt.ocr.to,opt.onr);else{const from=Math.max(1,opt&&opt.from||1),to=Math.min(doc.numPages,opt&&opt.to||doc.numPages),N=to-from+1;for(let p=from;p<=to;p++){if(onp&&onp(p-from+1,N)===false)throw'cancel';const pg=await doc.getPage(p),vp=pg.getViewport({scale:1}),tc=await pg.getTextContent();
    const it=tc.items.filter(i=>i.str!=null&&i.str!=='').map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width,z:Math.round(Math.hypot(i.transform[2],i.transform[3])*2)/2||Math.round(Math.hypot(i.transform[0],i.transform[1])*2)/2,f:i.fontName}));pages.push({W:vp.width,H:vp.height,it,pn:p-1});pg.cleanup&&pg.cleanup()}}
  const fc={};for(const pg of pages)for(const i of pg.it){const k=i.f+'|'+i.z;fc[k]=(fc[k]||0)+i.s.length}
  // body size = most common size by letters across all fonts (scans can name a new font per page); body font = most common font at that size
  const zt={};for(const k in fc){const z=k.slice(k.lastIndexOf('|')+1);zt[z]=(zt[z]||0)+fc[k]}const bz=(Object.entries(zt).sort((a,b)=>b[1]-a[1])[0]||['10'])[0];const body=+bz||10;
  const bf=((Object.entries(fc).filter(([k])=>k.endsWith('|'+bz)).sort((a,b)=>b[1]-a[1])[0]||['|'])[0]).replace(/\|[^|]*$/,'');
  const lines=[];pages.forEach((pg,pn)=>{if(pg.pn!=null)pn=pg.pn;const mid=pg.W/2;for(const col of[0,1]){const its=pg.it.filter(i=>(i.x<mid-2)===(col===0)&&i.s.trim()&&i.z>=body*0.65).sort((a,b)=>b.y-a.y||a.x-b.x);const G=[];
    for(const i of its){const g=G[G.length-1];if(g&&g.y0-i.y<Math.max(Math.min(i.z,g.mz),body)*0.5){g.items.push(i);if(i.s.trim().length>1||g.items.length===1){if(i.z>=g.mz){g.mz=i.z;g.y=i.y}}}else G.push({y0:i.y,y:i.y,mz:i.z,items:[i]})}
    for(const g of G){g.items.sort((a,b)=>a.x-b.x);let t='',end=null;for(const i of g.items){if(end!=null&&i.x-end>i.z*0.15&&!/\s$/.test(t)&&!/^\s/.test(i.s))t+=' ';t+=i.s;end=i.x+i.w}
      // line size = size of most of its letters (ignores OCR drop-caps and stray big glyphs)
      const zc={};for(const i of g.items){const n=i.s.replace(/\s/g,'').length;zc[i.z]=(zc[i.z]||0)+n}const z=+Object.entries(zc).sort((a,b)=>b[1]-a[1])[0][0];
      lines.push({t,y:g.y,z,pn,col,items:g.items,H:pg.H})}}});
  lines.forEach(l=>{l.t=l.t.replace(/\s+/g,' ').trim();if(!l.z)l.z=body});
  // scanned (OCR) books: repair common misreads using the SRD text as a dictionary
  window.__dbgLines=lines.map(l=>({t:l.t,y:l.y,z:l.z,col:l.col,pn:l.pn}));
  await OCR.vocab();
  // a word split at a line end ("spell-"/"casting", soft hyphen, "Half-"/"Elf", "1st-"/"level") is rejoined on the first line
  const hyJoin=(a,h,b)=>h==='\u00ad'?a+b:/\d/.test(a)||/^[A-Z]/.test(b)?a+'-'+b:OCR.has((a+b).toLowerCase())?a+b:OCR.has(a.toLowerCase())&&OCR.has(b)?a+'-'+b:a+b;
  const skipL=l=>!l.t||(l.H&&l.t.length<70&&(l.y<l.H*0.05||l.y>l.H*0.95))||/^\d{1,3}$/.test(l.t);
  for(let i=0;i<lines.length;i++){const a=lines[i];if(skipL(a))continue;const m=a.t.match(/(?:^|\s)([A-Za-z0-9]*[A-Za-z])([-\u00ad\u2010\u2011])$/)||a.t.match(/(?:^|\s)(\d+(?:st|nd|rd|th)?)(-)$/);if(!m)continue;let j=i+1;while(j<lines.length&&skipL(lines[j]))j++;const b=lines[j];if(!b||Math.abs(b.z-a.z)>0.6)continue;
    const k=b.t.match(/^([A-Za-z]+)([^\sA-Za-z]*)(?:\s+|$)/);if(!k)continue;const pre=a.t.slice(0,a.t.length-m[1].length-1);
    if(/^[A-Z]/.test(k[1])&&a.z>body*1.08){a.t=pre+m[1]+'-'+b.t;b.t='';continue}
    a.t=pre+hyJoin(m[1],m[2],k[1])+k[2];b.t=b.t.slice(k[0].length).trim()}
  const bad=OCR.learn(lines.map(l=>l.t));const ocr=bad>0.01;if(onp)onp(doc.numPages,doc.numPages,ocr);
  if(ocr)for(const l of lines)l.t=OCR.line(l.t);
  const rk=t=>t.replace(/^\d+(?:\s+\|?\s*|\s*\|\s*)|(?:\s*\|?\s+|\s*\|\s*)\d+$/g,'').trim();const seen={};lines.forEach(l=>{(seen[rk(l.t)]=seen[rk(l.t)]||new Set()).add(l.pn)});
  const junk=t=>{const w=t.split(' ');return w.filter(x=>x.replace(/[^A-Za-z]/g,'').length<=1).length*2>w.length||!/[A-Za-z]{3,}/.test(t)||t.replace(/[^A-Za-z]/g,'').length<t.length*0.5};
  // running headers/footers sit in the page's top/bottom margin band (OCR mangles them differently on each page, so the repeat check misses them)
  const marg=l=>l.H&&l.t.length<70&&(l.y<l.H*0.05||l.y>l.H*0.95);
  const keep=lines.filter(l=>l.t&&!marg(l)&&!(opt&&opt.ocr&&junk(l.t))&&!/^\d{1,3}$/.test(l.t)&&!(seen[rk(l.t)].size>=3&&l.t.length<60&&!/[:.]/.test(l.t)));
  const letters=t=>t.replace(/[^A-Za-z]/g,'');
  const caps=l=>{const a=letters(l.t);return a.length>=3&&a===a.toUpperCase()&&l.t.length<=60&&!/[.,;]$/.test(l.t)&&l.z>=body*0.65&&!/^\d/.test(l.t)&&!/^(STR|DEX|CON|INT|WIS|CHA)\b/.test(l.t)};
  const isH=l=>!(opt&&opt.ocr&&(/^\d+ |,/.test(l.t)))&&(caps(l)||(l.z>body*1.08&&l.t.length>2&&l.t.length<70&&/^[A-Z0-9]/.test(l.t)&&letters(l.t).length>=3&&!/[.,;]$/.test(l.t)));
  const lead=l=>{let t='';for(const i of l.items){if(i.f===bf&&Math.abs(i.z-body)<0.6)break;t+=i.s}t=t.trim();if(t.length>1&&t.length<50&&/[.:]$/.test(t))return true;const f0=l.items.find(i=>i.s.trim());return!!(f0&&f0.f!==bf&&/^[A-Z][\w'’-]*(?: [A-Za-z][\w'’()-]*){0,5}[.:](?:\s|$)/.test(l.t))};
  const FLD=/^(Casting Time|Range|Components?|Duration|Skill Proficiencies|Tool Proficiencies|Languages|Equipment|Feat|Feature|Ability Scores|Creature Type|Size|Speed|Hit Dice|Hit Point Die|Hit Points at 1st Level|Hit Points at Higher Levels|Armor|Weapons|Tools|Saving Throws|Skills|Prerequisite|Cost|Weight)\s*:/i;
  const paras=[];let P=null,prev=null;
  for(const l of keep){const h=isH(l);if(h)l.t=fragFix(caps(l)||(()=>{const a=letters(l.t);return a.length>=4&&a.replace(/[^A-Z]/g,'').length>=a.length*0.6})()?titleCase(l.t):l.t).replace(/(\w)- (\w)/g,'$1-$2');let brk=!P||h||P.h||lead(l)||FLD.test(l.t);
    if(!brk&&P.fld&&/^[A-Z]/.test(l.t)&&!/(?:,|\b(?:and|or|of|the|a|an|to|for|with|from))$/i.test(P.t))brk=true;
    if(!brk&&prev&&prev.pn===l.pn&&prev.col===l.col&&prev.y-l.y>Math.max(prev.z,body)*1.9)brk=true;
    if(brk){P={t:l.t,h,z:l.z,pn:l.pn,fld:FLD.test(l.t)};if(h){const fl={};for(const i of l.items){const n=i.s.replace(/\s/g,'').length;fl[i.f]=(fl[i.f]||0)+n}P.f=(Object.entries(fl).sort((a,b)=>b[1]-a[1])[0]||[''])[0];P.cp=caps(l)?1:0;P.y=Math.round(l.y);P.H=l.H;P.col=l.col}paras.push(P)}else{P.t=/[a-z]-$/.test(P.t)&&/^[a-z]/.test(l.t)?P.t.slice(0,-1)+l.t:ocr?OCR.join(P.t,l.t):P.t+' '+l.t}prev=l}
  // merge a heading split over two lines (same size, consecutive)
  for(let i=paras.length-1;i>0;i--){const a=paras[i-1],b=paras[i];if(a.h&&b.h&&a.pn===b.pn&&Math.abs(a.z-b.z)<0.3&&a.t.length+b.t.length<50&&(/^[a-z(]|^(of|the|and)\b/i.test(b.t)||/\b(of|the|and|a|an|to|for|in|with|from)$/i.test(a.t)||/[A-Za-z]-$/.test(a.t))&&!/^(Level \d|\d)/.test(b.t)){a.t=/-$/.test(a.t)?a.t+b.t:a.t+' '+b.t;paras.splice(i,1)}}
  if(opt&&opt.ocr)for(let i=paras.length-1;i>=0;i--){const p=paras[i];if(p.h)continue;const parts=p.t.split(/(?<=[.!?)]) (?=[A-Z][\w'’-]*(?: (?:[A-Z][\w'’-]*|of|the|and|to|in|a)){0,4}\. [A-Z])/);if(parts.length>1)paras.splice(i,1,...parts.map(t=>({...p,t})))}
  if(ocr)for(const p of paras)p.t=OCR.pre(p.t);
  paras.title=String(title).trim();paras.ocr=ocr;paras.chars=lines.reduce((a,l)=>a+l.t.length,0);paras.pages=doc.numPages;return paras}
function scanParas(paras){const out={race:[],bg:[],spell:[]};const until=(i,z)=>{let j=i+1;while(j<paras.length&&!(paras[j].h&&paras[j].z>=z-0.3))j++;return j};
  const txt=(a,b)=>{const o=[];for(const p of paras.slice(a,b)){if(o.length&&!p.h&&(/^[a-z(]/.test(p.t)||/[a-z,;]$/.test(o[o.length-1])&&!/^[A-Z][\w' ]{0,30}[.:]/.test(p.t)))o[o.length-1]+=' '+p.t;else o.push(p.t)}return o.join('\n')};
  const prevH=i=>{for(let j=i;j>=0;j--)if(paras[j].h)return j;return-1};
  // races: "<Name> Traits" headings
  const anyH=i=>{let j=i+1;while(j<paras.length&&!paras[j].h)j++;return j};
  // feat lines: "Prerequisite: ..." (2014) or "General Feat (Prerequisite: ...)" (2024)
  const FTL=/^(Origin|General|Fighting Style|Epic Boon|Racial|Dragonmark(?:ed)?)\s+Feat\b\s*(?:\((?:Prerequisites?\s*:\s*)?([^)]*)\))?\s*$/i,PRL=/^Prerequisites?\s*:\s*(.+)$/i;
  const featAt=i=>{for(let j=i+1;j<paras.length&&j<=i+2&&!paras[j].h;j++)if(FTL.test(paras[j].t)||PRL.test(paras[j].t))return true;return false};
  const asiAt=i=>{for(let j=i+1;j<paras.length&&j<i+8&&!paras[j].h;j++)if(/^Ability Score Increases?\s*[.:]/i.test(paras[j].t))return true;return false};
  const raceEnd=i=>{let j=i+1;for(;j<paras.length&&j<i+80;j++){const q=paras[j];if(!q.h)continue;if(q.z>=paras[i].z-0.3||asiAt(j)||/traits$/i.test(q.t))break}return j};
  const blocks=[];let lastBase=null,bz=0;paras.forEach((p,i)=>{if(!p.h)return;const m=/^core\s/i.test(p.t)?null:p.t.match(/^(.+?)\s+Traits$/i);if(!m){if(lastBase&&p.z>bz+0.3){lastBase=null;return}if(lastBase&&!featAt(i)){const e=anyH(i);let ok=false;for(let j=i+1;j<e&&j<i+8;j++)if(/^Ability Score Increases?\s*[.:]/i.test(paras[j].t)){ok=true;break}const b=txt(i+1,e);if(ok&&!/hit points|armor class/i.test(b))blocks.push({i,name:new RegExp(lastBase+'$','i').test(p.t.trim())?p.t.trim():p.t.trim()+' '+lastBase,body:b})}return}if(m){const e=raceEnd(i),body=txt(i+1,e),an=body.match(/As an? ([A-Za-z' -]+?),? you have (?:these|the following)/i);bz=p.z;blocks.push({i,name:(an?an[1]:m[1]).trim(),body});const nm=(an?an[1]:m[1]).trim().split(' ');if(nm.length===1)lastBase=nm[0]}});
  const TL=/^(Ability Score Increases?|Creature Type|Size|Speed|Languages|Age|Alignment|Darkvision)\s*[.:]/i;
  if(!blocks.length)paras.forEach((p,i)=>{if(!p.h||featAt(i))return;const e=anyH(i);let n=0;for(let j=i+1;j<e;j++)if(TL.test(paras[j].t))n++;const b=txt(i+1,e);if(n>=3&&/^(Ability Score Increases?|Creature Type)\s*[.:]/im.test(b)&&/^[A-Za-z' ()-]+$/.test(p.t)&&!/hit points|armor class/i.test(b))blocks.push({i,name:p.t,body:b})});
  // first pass (impProf): races only come from a races chapter when the book has one; a "Variant Human Traits" heading much smaller than the other "X Traits" headings is an alternative, so the base race is kept too
  const CH=ST('impProf')?hChapters(paras):null;if(CH&&CH.has('race'))for(let k=blocks.length-1;k>=0;k--)if(!CH.inK(blocks[k].i,'race'))blocks.splice(k,1);
  const trZ=(()=>{const z=blocks.filter(b=>/traits$/i.test(paras[b.i].t)).map(b=>paras[b.i].z).sort((x,y)=>x-y);return z.length?z[Math.floor(z.length/2)]:null})();
  const bases=[];for(const b of blocks){const w=b.name.split(' ');const base=w.length>1&&bases.find(x=>x.name.toLowerCase()===w[w.length-1].toLowerCase());if(base){(base.subs=base.subs||[]).push({...b,sub:w.slice(0,-1).join(' '),vr:!!CH&&(/^variant\b/i.test(b.name)||trZ!=null&&/traits$/i.test(paras[b.i].t)&&paras[b.i].z<trZ-2)})}else bases.push(b)}
  const clean=d=>{d.note=(d.note||[]).filter(n=>/^(size|creature type|ability scores|or instead|tool)/i.test(n));d.t=(d.t||[]).filter(t=>!/^(age|alignment)$/i.test(t[0]));return d};
  for(const b of bases){const d=parseRB(b.name+'\n'+b.body,'race');if(!d)continue;d.n=b.name;d._pg=paras[b.i].pn+1;const variants=[];
    if(b.subs)for(const s of b.subs){const e=parseRB(s.name+'\n'+s.body,'race')||{ab:{},t:[],sk:[],tl:[],lang:[],note:[]};const ab=s.vr?{}:{...d.ab};for(const k in e.ab)ab[k]=(ab[k]||0)+e.ab[k];
      const profile=clean({...d,k:'race',_pg:paras[s.i].pn+1,n:b.name,ab,sp:e.sp||d.sp,sk:[...d.sk,...e.sk],tl:[...d.tl,...e.tl],lang:[...d.lang,...e.lang],note:[...d.note,...e.note],t:[...d.t.filter(x=>!e.t.some(y=>y[0].toLowerCase()===x[0].toLowerCase())),...e.t]});
      if(s.vr)variants.push({n:s.sub,ab:profile.ab,sp:profile.sp,sk:profile.sk,tl:profile.tl,lang:profile.lang,note:profile.note,t:profile.t});else out.race.push(clean({...profile,n:`${b.name} (${s.sub})`}))}
    if(!b.subs||b.subs.every(s=>s.vr)||variants.length)out.race.push(clean({...d,k:'race',...(variants.length?{variants}:{})}))}
  // backgrounds
  const bgHs=[];paras.forEach((p,i)=>{if(/^Skill Proficiencies\s*:/i.test(p.t)){const h=prevH(i);if(h>=0&&!bgHs.includes(h))bgHs.push(h)}});
  paras.forEach((p,i)=>{if(!/^Skill Proficiencies\s*:/i.test(p.t))return;const h=prevH(i);if(h<0||out.bg.some(x=>x._h===h)||CH&&CH.has('bg')&&!CH.inK(h,'bg'))return;let e=until(h,paras[h].z);const nb=bgHs.find(x=>x>h);if(nb!=null&&nb<e)e=nb;const d=parseRB(paras[h].t+'\n'+txt(h+1,e),'bg');if(d){d.n=paras[h].t;d.k='bg';d._h=h;d._pg=paras[h].pn+1;out.bg.push(clean(d))}});
  const spName=n=>{const sq=s=>s.toLowerCase().replace(/[^a-z]/g,'');const s=sq(n);if(s.length<4||typeof SPL==='undefined')return n;let best=null,bd=99;for(const x of SPL){if(x.lib||x.v===2024)continue;for(const k of[sq(x.n),sq(x.n.replace(/^[A-Z]\w+'s /,''))]){if(k===s)return x.n;if(Math.abs(k.length-s.length)>3)continue;const d=lev(k,s);if(d<bd){bd=d;best=x.n}}}return best&&bd<=Math.max(1,Math.floor(s.length*0.2))?best:n};
  // spells
  const SCH=/abjur|conjur|divin|enchant|evoc|evoca|illus|iilus|ilus|ilius|necro|transm|cantrip|calltrip|ritual/;const isSch=t=>t.length<60&&(/^\s*[\dIl] ?(st|nd|rd|th)\b/i.test(t)&&t.length<45||/cantr|calltrip/i.test(t)&&t.length<40||SCH.test(t.toLowerCase().replace(/[^a-z]/g,''))&&/(level|leve|ievei|eve|cantrip|calltrip|\d)/i.test(t)||/^(casting time|range|components?|duration)\b/i.test(t));
  const spH=i=>{for(let j=i-1;j>=0&&i-j<6;j--){const q=paras[j];if(isSch(q.t))continue;return q.h?j:-1}return-1};
  const spHs=[];paras.forEach((p,i)=>{if(/^Casting Time\s*:/i.test(p.t)){const h=spH(i);if(h>=0&&spHs[spHs.length-1]!==h)spHs.push(h)}});
  const spEnd=h=>{const k=spHs.indexOf(h),nx=k>=0&&k+1<spHs.length?spHs[k+1]:paras.length;let e=until(h,paras[h].z);if(e<=h+2||e>nx)e=nx;e=Math.min(e,h+80);for(let j=h+1;j<e;j++)if(paras[j].h&&paras[j].z>paras[h].z+1.5){e=j;break}return e};
  paras.forEach((p,i)=>{if(!/^Casting Time\s*:/i.test(p.t))return;const h=spH(i);if(h<0||out.spell.some(x=>x._h===h))return;const e=spEnd(h);const c=parseSpell((paras[h].t+'\n'+txt(h+1,e)).replace(/ +(?=(?:Casting Time|Range|Components|Duration)\s*:)/g,'\n'));c.n=spName(paras[h].t);c._h=h;
    // Exact bundled 2014 spell matches are a reliable check when PDF layout
    // causes another spell's level/school (or the parser defaults) to attach.
    const canon=typeof SPL!=='undefined'&&SPL.find(x=>!x.lib&&x.v!==2024&&String(x.n).toLowerCase()===String(c.n).toLowerCase());
    if(canon&&(c.l!==canon.l||c.sc!==canon.sc)){c._canonFix=`Book metadata disagreed with the matching SRD spell; used ${canon.l?ORD[canon.l]+'-level '+canon.sc:'cantrip ('+canon.sc+')'}.`;c.l=canon.l;c.sc=canon.sc}
    if(c.du){const cc=c.du.match(/^(?!up to)[^,]{6,25}, up to (.*)$/is);if(cc&&/^c/i.test(c.du)){c.co=1;c.du='Up to '+cc[1]}c.du=duNorm(c.du)}if(c.du&&c.du.length>20){const m=c.du.match(/^(Ins\w{8,11}|Conc\w{5,11}[,.]? up to (?:\d+|one) \w+|Up to (?:\d+|one) \w+|\d+ (?:round|minute|hour|day)s?|Until dispelled(?: or triggered)?|Special|Permanent)\b\.?/i);if(m){const rest=c.du.slice(m[0].length).trim();c.du=m[0].replace(/^Ins\w+/i,'Instantaneous').replace(/\.$/,'');if(!c.d||c.d.length<rest.length){const hm=rest.match(/\s*At Higher Levels\.?\s*/i);if(hm&&!c.h){c.d=rest.slice(0,hm.index).trim();c.h=rest.slice(hm.index+hm[0].length).trim()}else c.d=rest}}}c._pg=paras[h].pn+1;
    const cm=txt(h+1,i).match(/\(([^)]+)\)/);c.cl=cm?cm[1].split(/,\s*/).map(x=>x.trim()).filter(x=>CL[x]):[];out.spell.push(c)});
  out.race=out.race.filter(d=>/^[A-Za-z' ()-]+$/.test(d.n)&&d.n.length<45&&!/^(racial|personality|character)\b/i.test(d.n));
  Object.assign(out,scanClasses(paras));delete out._an;const CR=out._cr||[];delete out._cr;Object.assign(out,scanItems(paras,CR,txt,until,out));for(const k in out)out[k].forEach(d=>{delete d._h;d.custom=1;if(typeof d.n==='string')d.n=nmFix(d.n);if(k==='race'&&/^[a-z]/.test(d.n))d.n=titleCase(d.n);if(d.cls)d.cls=nmFix(d.cls);if(k==='spell'){d.k='spell';d.lib=1}});if(HPROF&&ST('impProf'))out.prof=HPROF;return out}
// feats, magic items and equipment (paras inside a class chapter, a spell or a background are left alone)
function scanItems(paras,CR,txt,until,out){const R={feat:[],magicitem:[],item:[]};const inC=i=>CR.some(([a,b])=>i>=a&&i<b);
  const FTL=/^(Origin|General|Fighting Style|Epic Boon|Racial|Dragonmark(?:ed)?)\s+Feat\b\s*(?:\((?:Prerequisites?\s*:\s*)?([^)]*)\))?\s*$/i,PRL=/^Prerequisites?\s*:\s*(.+)$/i;
  const FSEC=/^(feats|feat descriptions|(?:origin|general|fighting style|epic boon|racial) feats)$/i;
  const NOTF=/invocations?|infusions?|maneuvers?|metamagic|pact boons?|options$|fighting styles$/i;
  const CLN=[...Object.keys(typeof CL!=='undefined'?CL:{}),...((out&&out.class)||[]).map(d=>d.n)].filter(Boolean).map(reEsc);const CLR=CLN.length?new RegExp('\\b(?:'+CLN.join('|')+')\\b','i'):null;
  const other=h=>{for(let j=h+1;j<paras.length&&j<=h+6&&!(paras[j].h&&j>h+1);j++)if(/^(Casting Time|Skill Proficiencies|Hit Dice|Hit Point Die)\s*:/i.test(paras[j].t))return true;return false};
  const parent=h=>{for(let j=h-1;j>=0;j--)if(paras[j].h&&paras[j].z>paras[h].z+0.3)return j;return-1};
  const endAt=(h,lim)=>Math.min(until(h,paras[h].z),lim==null?paras.length:lim);
  const body=(a,b,skip)=>txt(a,b).split('\n').filter((x,k)=>!(k===0&&skip)).join('\n');
  // feat headings: every heading of the first entry's size inside a "Feats" section, plus any heading followed by a feat line
  const F=new Map();
  paras.forEach((p,s)=>{if(!p.h||!FSEC.test(p.t.trim())||inC(s))return;const e=until(s,p.z);let fz=null;for(let j=s+1;j<e;j++){const q=paras[j];if(!q.h||FSEC.test(q.t.trim()))continue;if(fz==null)fz=q.z;if(Math.abs(q.z-fz)<0.3&&!F.has(j))F.set(j,e)}});
  paras.forEach((p,h)=>{if(!p.h||F.has(h)||inC(h))return;const q=paras[h+1];if(!q||q.h)return;const ft=FTL.test(q.t),pr=q.t.match(PRL);if(!ft&&!pr)return;
    if(!ft){if(/\bcantrip\b|\bpact of\b|\binvocation\b/i.test(pr[1])||CLR&&CLR.test(pr[1]))return;const pa=parent(h);if(pa>=0&&NOTF.test(paras[pa].t.trim()))return}F.set(h,null)});
  for(const[h,lim]of[...F].sort((a,b)=>a[0]-b[0])){const p=paras[h];if(other(h))continue;const e=endAt(h,lim);const q=paras[h+1]&&!paras[h+1].h?paras[h+1].t:'';const ft=q.match(FTL),pr=!ft&&q.match(PRL);
    const ty=ft?({origin:'origin',general:'general','fighting style':'fighting-style','epic boon':'epic-boon'})[ft[1].toLowerCase()]||'':'';
    R.feat.push({k:'feat',n:p.t.trim(),v:ft?2024:0,pre:((ft?ft[2]:pr?pr[1]:'')||'').trim(),ty,text:body(h+1,e,!!(ft||pr)).trim(),_pg:p.pn+1})}
  // magic items: a heading whose next line is "Wondrous item, rare (requires attunement)"
  const MIL=/^(Armor|Potion|Ring|Rod|Scroll|Staff|Wand|Weapon|Wondrous item|Ammunition)s?\b[^,]{0,60},\s*(common|uncommon|rare|very rare|legendary|artifact|rarity varies|varies)\b/i;
  paras.forEach((p,h)=>{if(!p.h||F.has(h)||inC(h))return;const q=paras[h+1];if(!q||q.h)return;const m=q.t.match(MIL);if(!m)return;const e=endAt(h);const c=m[1].toLowerCase();
    R.magicitem.push({k:'magicitem',n:p.t.trim(),v:0,cat:c==='wondrous item'?'Wondrous Items':m[1][0].toUpperCase()+c.slice(1),rar:m[2].toLowerCase()==='rarity varies'?'Varies':titleCase(m[2]),att:/requires attunement/i.test(q.t),text:(q.t+'\n'+body(h+2,e)).trim(),_pg:p.pn+1})});
  // equipment: 2024 lead-ins "Acid (25 GP). ..." and headings with a "Cost:" line
  const IL=/^([A-Z][A-Za-z' ,-]{1,40}?) \((\d[\d,]*\s*(?:cp|sp|ep|gp|pp))\)\.\s+(.+)$/i;
  paras.forEach((p,i)=>{if(inC(i))return;if(!p.h){const m=p.t.match(IL);if(m)R.item.push({k:'item',n:m[1].trim(),v:0,cat:'',cost:m[2],wt:0,text:m[3],_i:i,_pg:p.pn+1});return}
    if(F.has(i)||other(i))return;let c=null,w=0,j=i+1;const e=endAt(i);for(;j<e&&j<=i+3;j++){const t=paras[j].t;const cm=t.match(/^Cost\s*:\s*(.+?)\.?$/i),wm=t.match(/^Weight\s*:\s*([\d.\/]+)/i);if(cm)c=cm[1];else if(wm)w=+wm[1]||0;else break}
    if(c)R.item.push({k:'item',n:p.t.trim(),v:0,cat:'',cost:c,wt:w,text:txt(j,e),_i:i,_pg:p.pn+1})});
  R.item.sort((a,b)=>a._i-b._i).forEach(d=>delete d._i);
  // a name that is already a race, background or spell is not an item or feat
  const seen=new Set(['race','bg','spell'].flatMap(k=>((out&&out[k])||[]).map(d=>String(d.n).toLowerCase())));for(const k in R)R[k]=R[k].filter(d=>!seen.has(d.n.toLowerCase()));
  return R}
// what the first pass learned, for the review list (collapsed)
function profHTML(P){const K={class:'classes',race:'races',bg:'backgrounds',spell:'spells'};const ch=(P.chapters||[]).filter(c=>K[c.k]);const pt=z=>z==null?'?':z+' pt';
  return`<details class="note pfd"><summary>How this book was read</summary>${ch.length?`<p>Chapters used: ${ch.map(c=>`${esc(c.t)} (p. ${c.pg}, ${K[c.k]})`).join(' · ')}</p>`:'<p>No chapter headings found, so the whole book was searched.</p>'}${P.classZ!=null?`<p>Heading sizes: class titles ${pt(P.classZ)}, subclass sections ${pt(P.secZ)}, subclasses ${pt(P.subZ)}, their features ${pt(P.featZ)}${P.by==='font'?' (told apart by font)':''}.</p>`:''}${(P.classes||[]).length?`<p>${P.classes.map(c=>`${esc(c.n)} p. ${c.pg}${c.to?'–'+(c.to-1):''}${c.sec?`, subclasses after “${esc(c.sec)}” p. ${c.secPg}`:', no subclass section found'}${c.noHD?' (no Hit Dice line)':''}`).join('<br>')}</p>`:''}</details>`}
function scanReview(){if(!SCAN)return;if(!IMP)IMP={nm:SCAN.src};if(SCAN.big)return bigReview();const MS=scanMulti();const g=(k,t,sum)=>SCAN[k].length?`<h4 class="luh">${t}</h4>${scanOrd(k,MS).map(([d,i,h])=>`${h?`<div class="scgrp">${h===1?`<span class="scfb">${esc(scanFb())}</span>`:esc(h)}</div>`:''}<label class="lur"><input type="checkbox" data-scan="${k}:${i}"${d._off?'':' checked'}> <b>${esc(d.n)}</b> <span class="note">${esc(sum(d))}</span>${d._srd?' <span class="tag">in SRD</span>':''}${d._ok&&!(d._chk||d._was||d._fx)?` <button type="button" class="tag ok" data-a="scanedit" data-k="${k}:${i}" title="You checked this entry">checked</button>`:''}${d._chk||d._was||d._fx?` <button type="button" class="tag warn" data-a="scanedit" data-k="${k}:${i}" title="${esc(fxWhy(d).join('\n'))}">${d._chk?'check':'auto-fixed'}</button>`:''}${k==='race'||k==='bg'||k==='class'||k==='subclass'||k==='spell'?` <button class="sm2" data-a="scanedit" data-k="${k}:${i}">Edit</button>`:''}${d._pg&&SCAN.pdf?` <button class="sm2" data-a="pgopen" data-k="${d._pg}" title="Show this page of the PDF">p. ${d._pg}</button>`:''}</label>`).join('')}`:'';
  const abs=d=>Object.entries(d.ab||{}).map(([a,n])=>`+${n} ${a.toUpperCase()}`).join(' ');
  const KS=LIBK;for(const k of KS)SCAN[k]=SCAN[k]||[];const n=KS.reduce((a,k)=>a+SCAN[k].length,0);
  openM(`<h3>${SCAN.edit!=null?'Edit':'Found in'} ${esc(SCAN.src||'Homebrew')}</h3>${n?scanSrcHTML():''}${SCAN.refs?refsHTML(SCAN.refs):''}${SCAN.bad?`<p class="note">Couldn’t read ${esc(SCAN.bad.join(', '))} (not a 5e.tools or homebrew pack file).</p>`:''}${n&&SCAN.prof?profHTML(SCAN.prof):''}${SCAN.edit!=null?`<p class="note">Editing what you imported. Unticked entries are removed from this source when you save.${SCAN.pdf?'':' The original PDF isn’t kept on this device, so there is no page view.'}</p>`:''}${n?'':SCAN.noText?'<p>This PDF has no text in it, only pictures of the pages, so there is nothing to read. Run it through a text recognition (OCR) tool first, then import that copy.</p>':'<p>Nothing usable was recognised in this file.</p>'}<div class="lu">${g('race','Races & species',d=>[abs(d),d.sp?d.sp+' ft':'',`${d.t.length} traits`].filter(Boolean).join(' · '))}${g('bg','Backgrounds',d=>[d.sk.join(', '),`${d.t.length} feature${d.t.length===1?'':'s'}`,d.ch?'characteristics':''].filter(Boolean).join(' · '))}${g('spell','Spells',d=>`${d.l?ORD[d.l]+' level':'Cantrip'} ${(d.sc||'').toLowerCase()}`)}${g('monster','Monsters',d=>`CR ${d.cr??'—'} ${d.ty||''}`)}${g('item','Equipment',d=>d.cat||'')}${g('magicitem','Magic items',d=>d.rar||'')}${g('feat','Feats',d=>d.pre||'')}${g('class','Classes',clsSum)}${g('subclass','Subclasses',subSum)}</div>${n?`<div class="row stickb"><button class="go" data-a="scanok" id="scanokb">${esc(scanOkLab())}</button></div>`:''}`);impOwn()}
function scanTidy(g){for(const k of['class','subclass'])for(const d of(SCAN&&SCAN[k])||[])clsTidy(d,!g)}
async function srdMark(){scanTidy(1);for(const k of LIBK){const a=SCAN[k]||[];if(!a.length||k==='subclass')continue;try{const rows=await DL.load(k);const srd=rows.filter(r=>!(r.own||r.lib||r.custom)),N=new Set(srd.map(r=>r.n.toLowerCase().replace(/ \(2024\)$/,''))),N2=new Set(srd.map(r=>r.n.toLowerCase())),N24=new Set(srd.filter(r=>r.v===2024).map(r=>r.n.toLowerCase().replace(/ \(2024\)$/,'')));for(const d of a){const l=String(d.n||'').toLowerCase();if(N.has(l)||N2.has(l)||d.v24&&N24.has(l.replace(/ \(2024\)$/,''))){d._srd=1;d._off=1}}}catch(e){}}}
// where an entry will be filed: its own source, or the Source box for entries that came without one (same rule as scanOk)
function scanB(){return($('scansrc')?$('scansrc').value:SCAN.book||'').trim()}
function scanOwnS(d){return SCAN.edit==null&&d.src&&d.src!==SCAN.book0}
function scanFb(){return scanB()||'Homebrew'}
function scanDst(d){return scanOwnS(d)?d.src:(scanB()||d.src||'Homebrew')}
// sources the pack brings itself (null when nothing has its own source, so the popup looks as before)
function scanMulti(){if(!SCAN||SCAN.edit!=null)return null;const own=new Set();let fb=0;for(const k of LIBK)for(const d of SCAN[k]||[])if(scanOwnS(d))own.add(d.src);else fb++;return own.size?{own:[...own].sort((a,b)=>a.localeCompare(b)),fb}:null}
// rows in display order: [entry, index, heading] where heading is a source name, 1 for the Source-box group, or 0
function scanOrd(k,MS){const a=SCAN[k].map((d,i)=>[d,i]);if(!MS||MS.own.length+(MS.fb?1:0)<2)return a.map(x=>[...x,0]);const key=d=>scanOwnS(d)?d.src:'';const ord=x=>key(x[0])?MS.own.indexOf(key(x[0])):MS.own.length;a.sort((x,y)=>ord(x)-ord(y)||x[1]-y[1]);let last=null;return a.map(x=>{const kk=key(x[0]),h=kk===last?0:kk||1;last=kk;return[...x,h]})}
function scanSrcHTML(){const MS=scanMulti(),box=lab=>`<div class="rbr"><b>${lab}</b><input id="scansrc" value="${esc(SCAN.book||'')}" placeholder="Book or homebrew name" aria-label="Source name"></div>`;if(!MS)return box('Source');const nm=MS.own.length===1?`“${esc(MS.own[0])}”`:`${MS.own.length} sources`;return MS.fb?`<p class="note">Entries keep the source they were saved with (${nm}). The box below only names the ${MS.fb} that have none.</p>${box('Source for the rest')}`:`<p class="note">Each entry keeps the source it was saved with (${nm}).</p>`}
function scanOkLab(){const b=scanB();if(SCAN.edit==null&&scanMulti()){const D=new Set();for(const k of LIBK)(SCAN[k]||[]).forEach((d,i)=>{const c=document.querySelector(`[data-scan="${k}:${i}"]`);if(c?c.checked:!d._off)D.add(scanDst(d))});if(D.size!==1)return D.size?`Import selected into ${D.size} sources`:'Import selected';const one=[...D][0],have=LIBK.some(k=>((R.lib||{})[k]||[]).some(x=>x.src===one));return`Import selected into ${have?'source':'new source'} “${one}”`}if(SCAN.edit!=null)return`Save changes to “${b||'Homebrew'}”`;const have=b&&LIBK.some(k=>((R.lib||{})[k]||[]).some(x=>x.src===b));return b?`Import selected into ${have?'source':'new source'} “${b}”`:'Import selected into Homebrew'}
document.addEventListener('input',e=>{if(e.target.id!=='scansrc')return;document.querySelectorAll('.scfb').forEach(x=>x.textContent=scanFb());if($('scanokb'))$('scanokb').textContent=scanOkLab()});
document.addEventListener('change',e=>{if(SCAN&&!SCAN.big&&e.target.dataset&&e.target.dataset.scan&&$('scanokb'))$('scanokb').textContent=scanOkLab()});
function scanRead(){if($('scansrc'))SCAN.book=$('scansrc').value.trim();document.querySelectorAll('[data-scan]').forEach(c=>{const[k,i]=c.dataset.scan.split(':');SCAN[k][+i]._off=!c.checked})}
async function srcEditI(src){if(IMP&&SCAN){toast('Finish or discard the import in progress first.',false);IMP.min=0;impChip();scanReview();return}
  const v=await pdfGet(src),L=R.lib||{};SCAN={src,book:src,book0:src,edit:src,pdf:v&&v.bytes||null,ocrT:false};for(const k of LIBK)SCAN[k]=(L[k]||[]).filter(d=>(d.src||'')===src).map(d=>{const c=JSON.parse(JSON.stringify(d));if(c.pg)c._pg=c.pg;delete c.pg;if(k==='spell'){c.k='spell';c.lib=1}return c});
  IMP={nm:src};closeM();scanReview()}
function scanOk(){if(SCAN&&SCAN.big)return bigOk();scanRead();pgClose();let n=0;const ED=SCAN.edit,NS=SCAN.book||'';if(ED!=null){const L=R.lib||{};for(const k of LIBK)if(L[k])L[k]=L[k].filter(d=>(d.src||'')!==ED)}for(const k of LIBK)for(const d of SCAN[k]||[])if(!d._off){const c={...d};delete c._off;delete c._srd;delete c._scanI;delete c._canonFix;if(c._pg)c.pg=c._pg;delete c._pg;delete c._chk;delete c._miss;delete c._pf;delete c._re;delete c._was;delete c._fx;delete c._fxp;delete c._ok;if(!c.src||c.src===SCAN.book0)c.src=SCAN.book||c.src||'';libPut(c,true);n++}saveMeta();mergeLib();if(ED!=null){if(NS!==ED)pdfMove(ED,NS)}else if(SCAN.pdf&&ST('keepPdf')&&NS)pdfPut(NS,SCAN.pdf).then(r=>{if(!r)toast('The PDF couldn’t be kept (browser storage is full). Your entries were still added.',false)});const EDN=ED;SCAN=null;IMP=null;closeM();impChip();render();renderSpells();toast(EDN!=null?`Saved ${n} entr${n===1?'y':'ies'} in ${NS||'Homebrew'}.`:`Added ${n} to Homebrew. Find them in the Compendium, the Race and Background pickers and the spell search.`,false);if(!$('p-compendium').hidden)renderComp()}
// 5e.tools book/adventure file ({bookData:[{data:[…]}]}): its text becomes paragraphs with headings by depth, then the normal scanners read it; rules it only points to (statblock references) are listed in the review
const FTBZ=[18,15,13,11,10,9.5];
function ftBook(j){const B=(j.bookData||j.adventureData||[])[0]||{},M=(j.book||j.adventure||[])[0]||{};const P=[],refs={};let pn=0;
  const add=(t,h,z)=>{t=FT.tag(t).replace(/\s+/g,' ').trim();if(t)P.push({t,h,z,pn,...(h?{f:'',cp:0}:{})})};
  const walk=(e,d)=>{if(e==null)return;if(typeof e==='string'){add(e,false,9);return}if(Array.isArray(e)){e.forEach(x=>walk(x,d));return}if(typeof e!=='object')return;if(e.page)pn=e.page-1;const ty=e.type||'entries';
    if(ty==='statblock'){const k=e.tag||e.prop||'entry';(refs[k]=refs[k]||[]).push(e.name+(e.className?` (${e.className})`:''));return}
    if(/^(image|gallery|quote|hr|internal|flowchart)$/.test(ty))return;
    if(ty==='list'){for(const it of e.items||[]){if(typeof it==='string')add(it,false,9);else if(it&&it.name)add(it.name.replace(/[.:]?$/,'.')+' '+[it.entry,...(it.entries||[])].filter(x=>typeof x==='string').map(FT.tag).join(' '),false,9);else walk(it,d)}return}
    if(ty==='table'){if(e.caption)add(e.caption,false,9);for(const r of e.rows||[])add((Array.isArray(r)?r:r.row||[]).map(c=>typeof c==='object'&&c?(c.roll?(c.roll.exact??`${c.roll.min}–${c.roll.max}`):c.entry||''):c).join(' | '),false,9);return}
    if(ty==='item'&&e.name){add(e.name.replace(/[.:]?$/,'.')+' '+[e.entry,...(e.entries||[])].filter(x=>typeof x==='string').map(FT.tag).join(' '),false,9);return}
    if(e.name&&ty!=='item'){const hz=FTBZ[Math.min(d,FTBZ.length-1)];add(d===0?`Chapter ${P.filter(p=>p.h&&p.z===FTBZ[0]).length+1}: ${e.name}`:e.name,true,hz);walk(e.entries,d+1);return}
    walk(e.entries||e.items,d)};
  walk(B.data,0);P.title=M.name||B.name||B.id||'';P.ocr=false;P.chars=P.reduce((a,p)=>a+p.t.length,0);P.pages=pn+1;return{paras:P,refs,name:M.name||''}}
function refsHTML(R){const K={class:'classes',subclass:'subclasses',spell:'spells',item:'magic items',feat:'feats',optfeature:'optional features',race:'races',background:'backgrounds',creature:'creatures',hazard:'hazards'};const L=Object.entries(R&&R.left||{}),G=Object.entries(R&&R.got||{});if(!L.length&&!G.length)return'';const K1={class:'class',subclass:'subclass',spell:'spell',item:'magic item',feat:'feat',optfeature:'optional feature',race:'race',background:'background',creature:'creature',hazard:'hazard'};const li=a=>a.map(([k,v])=>{const n=Array.isArray(v)?v.length:v;return`<b>${n} ${esc((n===1?K1:K)[k]||k)}</b>`}).join(' · ');
  return`<div class="note">${G.length?`<p>Found in the data files you picked with the book: ${li(G)}.</p>`:''}${L.length?`<p>${G.length?'Still missing':'This is the book’s text file, so it only has the story and rules text. Its classes, subclasses, spells, items and feats are only named in it; their rules live in the other files of the same set (like class-artificer.json, spells-tce.json, items.json, feats.json). Pick those files together with this one to import them. Missing'}: ${li(L)}</p><details><summary>Show the missing names</summary><p>${L.map(([k,v])=>`<b>${esc(K[k]||k)}:</b> ${v.map(esc).join(', ')}`).join('<br>')}</p></details>`:''}</div>`}
// one 5e.tools / pack JSON file → partial SCAN
async function jsonScan1(f){const nm=f.name||'file',fn=nm.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim();let j;try{j=JSON.parse(await f.text())}catch(e){return null}let SCAN;if(j.format==='dnd5e-pack')SCAN={src:nm,book:fn,race:j.race||[],bg:j.bg||[],spell:(j.spell||[]).map(s=>({...s,k:'spell',lib:1})),monster:j.monster||[],item:j.item||[],magicitem:j.magicitem||[],feat:j.feat||[],class:j.class||[],subclass:j.subclass||[],table:(j.table||[]).map(t=>({...t,k:'table'}))};else if(j&&(j.bookData||j.adventureData)){bkProg(nm,'Reading the book text…',-1);await new Promise(r=>setTimeout(r,30));await OCR.vocab();const b=ftBook(j);SCAN={src:nm,book:b.name||fn,...scanParas(b.paras),refs:b.refs,bookN:SRCB[((j.bookData||j.adventureData)[0]||{}).source]};for(const k of['class','subclass'])for(const d of SCAN[k]||[])clsTidy(d,true)}else if(FT.is(j)){const c=FT.convert(j);SCAN={src:nm,book:c.book||fn,...c}}else return null;return SCAN}
const SRCB={PHB:'Player’s Handbook',DMG:'Dungeon Master’s Guide',MM:'Monster Manual',XGE:'Xanathar’s Guide to Everything',TCE:'Tasha’s Cauldron of Everything',VGM:'Volo’s Guide to Monsters',MTF:'Mordenkainen’s Tome of Foes',MPMM:'Mordenkainen Presents: Monsters of the Multiverse',SCAG:'Sword Coast Adventurer’s Guide',EGW:'Explorer’s Guide to Wildemount',FTD:'Fizban’s Treasury of Dragons',BMT:'The Book of Many Things',XPHB:'Player’s Handbook (2024)',XDMG:'Dungeon Master’s Guide (2024)',XMM:'Monster Manual (2024)',AAG:'Astral Adventurer’s Guide',BGG:'Bigby Presents: Glory of the Giants',SCC:'Strixhaven: A Curriculum of Chaos',VRGR:'Van Richten’s Guide to Ravenloft',GGR:'Guildmasters’ Guide to Ravnica',MOT:'Mythic Odysseys of Theros',ERLW:'Eberron: Rising from the Last War',AI:'Acquisitions Incorporated'};
// several JSON files picked together (a book's text file plus its data files) → one review
async function jsonScanAll(fs){const KS=['race','bg','spell','monster','item','magicitem','feat','class','subclass'];const S={src:fs.length>1?`${fs[0].name} + ${fs.length-1} more file${fs.length>2?'s':''}`:fs[0].name,book:''};KS.forEach(k=>S[k]=[]);let refs=null,ok=0,bad=[],bk='';
  for(const f of fs){const r=await jsonScan1(f);if(!r){bad.push(f.name);continue}ok++;for(const k of KS)S[k].push(...(r[k]||[]));if(r.refs){refs=refs||{};for(const k in r.refs)refs[k]=[...new Set([...(refs[k]||[]),...r.refs[k]])]}if(r.refs&&r.bookN)bk=r.bookN;if(!S.book||r.refs)S.book=r.book}
  if(!ok)throw 0;
  // a source code like "TCE" becomes the book's full name
  const codes={};for(const k of KS)for(const d of S[k])if(d.src)codes[d.src]=(codes[d.src]||0)+1;for(const k of KS)for(const d of S[k])if(SRCB[d.src])d.src=SRCB[d.src];
  const top=Object.entries(codes).sort((a,b)=>b[1]-a[1])[0];if(bk)S.book=bk;else if(top&&SRCB[top[0]]&&(/^(book|class|spells|items|feats|races|backgrounds|bestiary|optionalfeatures)\b/i.test(S.book)||/^[a-z]{2,5}$/i.test(S.book)))S.book=SRCB[top[0]];
  // dedupe by kind + name (a class file can repeat what another file has)
  for(const k of KS){const seen=new Set();S[k]=S[k].filter(d=>{const key=(d.n||d.name||'')+'|'+(d.cls||'');if(seen.has(key))return false;seen.add(key);return true})}
  if(refs){const have=new Set();for(const k of KS)for(const d of S[k]){const n=(d.n||d.name||'').toLowerCase();have.add(n);if(d.cls)have.add(`${n} (${String(d.cls).toLowerCase()})`)}
    const left={},got={};for(const k in refs){const a=refs[k].filter(n=>!have.has(n.toLowerCase()));if(a.length)left[k]=a;if(a.length<refs[k].length)got[k]=refs[k].length-a.length}S.refs={left,got}}
  if(bad.length)S.bad=bad;return S}
/* ---------- a 5e.tools data folder (or a zip of it): every rules file in one go ---------- */
// which files to read: rules data only (no fluff, art, Foundry or full book/adventure text)
const FTDIR=/(^|\/)(book|adventure|generated|img|js|css|lib|node_modules|scss|test|icon|font)s?\//i,FTNOT=/(^|\/)(fluff-|foundry|index\.json$|changelog|renderdemo|makebrew|makecards|converter|encounterbuilder|encounters|loot\.json|life\.json|msbcr|bookref|package)/i;
function ftWant(p){p=p.replace(/\\/g,'/');if(!/\.json$/i.test(p))return false;if(/gendata-spell-source-lookup\.json$/i.test(p)||/(^|\/)(books|adventures)\.json$/i.test(p))return true;if(FTDIR.test(p)||FTNOT.test(p))return false;return true}
// apply a 5e.tools "_mod" (the common modes) to a copied entry
function ftMod(o,mod){if(!mod)return;const arr=v=>Array.isArray(v)?v:[v];const nm=x=>x&&typeof x==='object'?x.name:x;
  const rep=(v,re,w)=>typeof v==='string'?v.replace(re,w):Array.isArray(v)?v.map(x=>rep(x,re,w)):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,k==='name'&&typeof x==='string'?x:rep(x,re,w)])):v;
  for(const[prop,ops]of Object.entries(mod))for(const op of arr(ops)){if(!op||typeof op!=='object')continue;try{const key=prop==='*'?null:prop;const cur=key?o[key]:null;
    switch(op.mode){case'replaceTxt':{const re=new RegExp(op.replace,op.flags||'g');if(key)o[key]=rep(cur,re,op.with);else for(const k of['entries','trait','action','bonus','reaction','legendary','mythic','spellcasting'])if(o[k])o[k]=rep(o[k],re,op.with);break}
      case'appendArr':o[key]=[...(cur||[]),...arr(op.items)];break;case'prependArr':o[key]=[...arr(op.items),...(cur||[])];break;
      case'insertArr':{const a=[...(cur||[])];a.splice(op.index??a.length,0,...arr(op.items));o[key]=a;break}
      case'replaceArr':case'replaceOrAppendArr':{const a=[...(cur||[])];const r=op.replace;const i=typeof r==='object'&&r&&r.index!=null?r.index:a.findIndex(x=>nm(x)===(typeof r==='object'&&r?r.name:r)||x===r);if(i>=0)a.splice(i,1,...arr(op.items));else if(op.mode==='replaceOrAppendArr')a.push(...arr(op.items));o[key]=a;break}
      case'removeArr':{const rm=arr(op.names||op.items).map(nm);o[key]=(cur||[]).filter(x=>!rm.includes(nm(x)));break}
      case'appendIfNotExistsArr':{const a=[...(cur||[])];for(const x of arr(op.items))if(!a.some(y=>JSON.stringify(y)===JSON.stringify(x)))a.push(x);o[key]=a;break}}}catch(e){}}}
// entries that copy another entry ("_copy") get the original's fields first
function ftCopyAll(J){for(const k in J){const A=J[k];if(!Array.isArray(A))continue;const idx=new Map();for(const x of A)if(x&&x.name)idx.set((x.name+'|'+(x.source||'')).toLowerCase(),x);
    const res=(x,d)=>{if(!x||!x._copy)return true;if(d>6)return false;const c=x._copy,b=idx.get((c.name+'|'+(c.source||'')).toLowerCase());if(!b||!res(b,d+1))return false;
      const o=JSON.parse(JSON.stringify(b));for(const f of['srd','srd52','basicRules','basicRules2024','reprintedAs','page','otherSources','additionalSources','hasFluff','hasFluffImages','_versions','fluff'])delete o[f];
      if(k==='subclass'&&!o.__f)o.__f={cn:b.className,cs:b.classSource,sh:b.shortName||b.name,src:b.source,n:b.name};for(const f in x)if(f!=='_copy'&&x[f]!==null)o[f]=x[f];ftMod(o,c._mod);for(const f in x)delete x[f];Object.assign(x,o);return true};
    J[k]=A.filter(x=>res(x,0))}}
async function ftData(files,nm){const KS=['race','subrace','background','feat','item','baseitem','optionalfeature','class','subclass','classFeature','subclassFeature','spell','monster'];const J={};KS.forEach(k=>J[k]=[]);
  let look=null;const names={},skipped=[],NM=[];let n=0;const want=files.filter(f=>ftWant(f.path));
  for(const f of want){n++;if(bkProg(nm,`Reading ${f.path.split('/').pop()} (${n} of ${want.length})`,n,want.length)===false)throw'cancel';if(n%8===0)await new Promise(r=>setTimeout(r,0));let j;try{j=JSON.parse(await f.text())}catch(e){skipped.push(f.path);continue}if(!j||typeof j!=='object')continue;
    const b=f.path.split('/').pop().toLowerCase();
    if(b==='gendata-spell-source-lookup.json'||/(^|\/)spells\/sources\.json$/i.test(f.path)){look=look||{};for(const[s,m]of Object.entries(j))for(const[sn,v]of Object.entries(m||{})){const cl=v&&v.class;const L=Array.isArray(cl)?cl.map(c=>c.name):cl&&typeof cl==='object'?Object.values(cl).flatMap(o=>Object.keys(o||{})):[];if(L.length){const key=(s+'|'+sn).toLowerCase();look[key]=[...new Set([...(look[key]||[]),...L])]}}continue}
    if(b==='books.json'||b==='adventures.json'){for(const x of[...(j.book||[]),...(j.adventure||[])])if(x.id&&x.name)names[x.id]=x.name;continue}
    if(Array.isArray(j._meta&&j._meta.sources))for(const s of j._meta.sources)if(s.json)names[s.json]=s.full||s.abbreviation||s.json;
    if(Array.isArray(j.name)&&j.name.some(x=>x&&Array.isArray(x.tables))){NM.push(...j.name);continue}
    let used=0;for(const k of KS)if(Array.isArray(j[k])){J[k].push(...j[k]);used=1}if(!used)skipped.push(f.path)}
  if(!KS.some(k=>J[k].length)&&!NM.length)return null;
  bkProg(nm,'Putting it together…',-1);await new Promise(r=>setTimeout(r,30));
  ftCopyAll(J);
  // 2024 rules books: most entries say edition "one"
  const ed={};for(const k of KS)for(const x of J[k]){if(!x||!x.edition)continue;const e=ed[x.source]=ed[x.source]||[0,0];e[x.edition==='one'?0:1]++}
  const is24=s=>/^X(PHB|DMG|MM)$/.test(s)||ed[s]&&ed[s][0]>ed[s][1];
  for(const s of J.spell){if(s.classes&&s.classes.fromClassList||!look)continue;const L=look[(s.source+'|'+s.name).toLowerCase()];if(L)s.classes={fromClassList:L.map(name=>({name}))}}
  const o=FT.convert(J);o.table=ftNames(NM);
  // same name in several books: 2024 versions get “(2024)”, other repeats their book code
  const KO=['race','bg','spell','monster','item','magicitem','feat','class','subclass','table'];
  for(const k of KO){const by={};for(const d of o[k]||[]){const key=(d.n+'|'+(d.cls||'')).toLowerCase();(by[key]=by[key]||[]).push(d)}
    for(const g of Object.values(by)){if(g.length<2)continue;const old=g.filter(d=>!is24(d.src)),n24=g.filter(d=>is24(d.src)),p=n24.find(d=>/^X/.test(d.src))||n24[0];for(const d of g){if(d===old[0])continue;d.n+=d===p?' (2024)':` (${d.src})`}}}
  const c24=new Set((o.class||[]).filter(d=>/ \(2024\)$/.test(d.n)).map(d=>d.n.replace(/ \(2024\)$/,'')));
  for(const d of o.subclass||[])if(c24.has(d.cls)&&is24(d._cs||d.src))d.cls+=' (2024)';
  for(const k of KO)for(const d of o[k]||[]){if(is24(d.src))d.v24=1;d.src=names[d.src]||SRCB[d.src]||d.src}
  const S={src:nm,book:'',big:1,skipped};for(const k of KO)S[k]=o[k]||[];return S}
// name lists (5e.tools names.json): one table per list, tagged with its race and list so the creator's 🎲 can find them
function ftNames(L){const out=[],tag=s=>String(s??'').replace(/\{@\w+ ([^|}]*)[^}]*\}/g,'$1').trim();
  for(const x of L){if(!x||!x.name||!Array.isArray(x.tables))continue;for(const t of x.tables){const rows=(t.table||[]).map(r=>[r.max==null||r.min===r.max?String(r.min??''):`${r.min}–${r.max}`,tag(r.result)]).filter(r=>r[1]);if(!rows.length)continue;
    out.push({k:'table',n:`${x.name} names: ${t.option||'Names'}`,src:x.source||'',pg:x.page||undefined,h:[t.diceExpression||'Roll','Name'],r:rows,nm:{race:String(x.name),opt:String(t.option||'')}})}}return out}
// files from a picked folder, or the .json files inside a zip
function ftFolderFiles(fl){return[...fl].map(f=>({path:(f.webkitRelativePath||f.name).replace(/\\/g,'/'),text:()=>f.text()}))}
async function ftZipFiles(f){const z=await zipRead(await f.arrayBuffer(),ftWant);const dec=new TextDecoder();return Object.entries(z).filter(([,u])=>u).map(([p,u])=>({path:p,text:async()=>dec.decode(u)}))}
async function loadData(fs,nm){IMP={nm,reading:1,t:'Opening…',v:0,n:0};bkOpen();try{const S=await ftData(fs,nm);if(!IMP||IMP.cancel)throw'cancel';if(!S){IMP=null;impChip();closeM();toast('No 5e.tools rules files were found there (races, classes, spells, items, feats, monsters).',false);return}
    SCAN=S;SCAN.book0='';bkProg(nm,'Checking what the SRD already has…',-1);await srdMark();if(!IMP||IMP.cancel)throw'cancel';IMP.reading=0;if(IMP.min)impChip();else scanReview()}catch(e){if(e==='cancel')return;console.error(e);IMP=null;impChip();closeM();toast('Could not read that folder.',false)}}
function loadDataI(fs,nm){if(IMP){toast('Finish or discard the import in progress first.',false);IMP.min=0;impChip();if(IMP.reading)bkOpen();else scanReview();return}return loadData(fs,nm)}
// big imports: pick by type and book instead of one row per entry
const BIGK={race:'Races & species',bg:'Backgrounds',class:'Classes',subclass:'Subclasses',spell:'Spells',feat:'Feats & optional features',item:'Equipment',magicitem:'Magic items',monster:'Monsters',table:'Name lists'};
function bigOn(d,k){const B=SCAN.bk;return!d._srd&&!B.k[k]&&!B.s[d.src]}
function bigCount(){let n=0;for(const k in BIGK)for(const d of SCAN[k]||[])if(bigOn(d,k))n++;return n}
function bigReview(){const B=SCAN.bk=SCAN.bk||{k:{},s:{}};const src={},kn={};let srd=0;for(const k in BIGK)for(const d of SCAN[k]||[]){if(d._srd){srd++;continue}src[d.src]=(src[d.src]||0)+1;kn[k]=(kn[k]||0)+1}
  const S=Object.entries(src).sort((a,b)=>b[1]-a[1]),n=bigCount();
  openM(`<h3>Found in ${esc(SCAN.src)}</h3><p class="note">${Object.values(kn).reduce((a,b)=>a+b,0)} entries from ${S.length} book${S.length===1?'':'s'}${srd?`, plus ${srd} the sheet already has from the SRD (skipped)`:''}.</p>
<h4 class="luh">Types</h4><div class="lu">${Object.keys(BIGK).filter(k=>kn[k]).map(k=>`<label class="lur"><input type="checkbox" data-bigk="${k}"${B.k[k]?'':' checked'}> <b>${BIGK[k]}</b> <span class="note">${kn[k]}</span></label>`).join('')}</div>
<h4 class="luh">Books <button class="sm2" data-a="bigall">All</button> <button class="sm2" data-a="bignone">None</button></h4><div class="lu">${S.map(([s,c])=>`<label class="lur"><input type="checkbox" data-bigs="${esc(s)}"${B.s[s]?'':' checked'}> <b>${esc(s)}</b> <span class="note">${c}</span></label>`).join('')}</div>
<div class="row stickb"><button class="go" data-a="scanok" id="scanokb">Import ${n} selected</button></div>`);impOwn()}
document.addEventListener('change',e=>{const t=e.target;if(!SCAN||!SCAN.big||!t.dataset)return;if(t.dataset.bigk)SCAN.bk.k[t.dataset.bigk]=!t.checked;else if(t.dataset.bigs)SCAN.bk.s[t.dataset.bigs]=!t.checked;else return;const b=$('scanokb');if(b)b.textContent=`Import ${bigCount()} selected`});
function bigAll(on){if(!SCAN||!SCAN.big)return;document.querySelectorAll('[data-bigs]').forEach(c=>{c.checked=on;SCAN.bk.s[c.dataset.bigs]=!on});const b=$('scanokb');if(b)b.textContent=`Import ${bigCount()} selected`}
function bigOk(){pgClose();R.lib=R.lib||{};const now=Date.now();let n=0;
  for(const k in BIGK){const L=R.lib[k]=R.lib[k]||[];const ix=new Map(L.map((x,i)=>[x.n.toLowerCase(),i]));for(const d of SCAN[k]||[]){if(!bigOn(d,k))continue;const c={...d};for(const f of Object.keys(c))if(f[0]==='_')delete c[f];delete c.on;delete c.own;c.custom=1;c._t=now;c.loc=1;const i=ix.get(c.n.toLowerCase());if(i!=null)L[i]=c;else{ix.set(c.n.toLowerCase(),L.length);L.push(c)}n++}}
  SCAN=null;IMP=null;closeM();impChip();saveMeta();mergeLib();render();renderSpells();toast(`Added ${n} to Homebrew. Find them in the Compendium, the pickers and the spell search.`,false);if(!$('p-compendium').hidden)renderComp()}
let IMPNEXT=null;
function loadBookI(f){const f1=Array.isArray(f)?{name:f[0].name+(f.length>1?` + ${f.length-1} more`:'')}:f;if(IMP){IMPNEXT=f;if(!$('ov').hidden&&$('ov').dataset.imp)closeM();IMP.min=1;impChip();openM(`<h3>Another import is open</h3><p>${esc(IMP.nm)} is still ${IMP.reading?'being read':'waiting for your review'}. Only one import can be open at a time.</p><div class="row stickb"><button class="go" data-a="impcur">Go to ${esc(IMP.nm.length>30?IMP.nm.slice(0,28)+'…':IMP.nm)}</button><button data-a="impswap">Discard it and import ${esc(f1.name.length>30?f1.name.slice(0,28)+'…':f1.name)}</button><button data-a="impnx">Cancel</button></div>`);return}return loadBook0(f)}
async function loadBook0(f){const FL=Array.isArray(f)?f:[];const many=FL.length>1;if(Array.isArray(f))f=f[0];const nm=many?`${f.name} + ${FL.length-1} more`:f.name||'file',fn=f.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim();IMP={nm,reading:1,t:'Opening…',v:0,n:0};try{if(many||/\.json$/i.test(f.name||'')||f.type.includes('json')){SCAN=await jsonScanAll(FL.length?FL:[f])}
  else{bkProg(nm,'Opening…',-1);await new Promise(r=>setTimeout(r,30));const PB=new Uint8Array(await f.arrayBuffer());const pr=await pdfProbe(PB.slice());if(!IMP||IMP.cancel)throw'cancel';IMP.t='Finding likely content pages…';IMP.v=0;IMP.n=pr.n;bkOpen();let range;try{range=await suggestContentRange(PB.slice(),pr.n,(p,n)=>bkProg(nm,`Checking page ${p} of ${n} for likely content…`,p,n))}catch(e){if(e==='cancel')throw e;console.warn('Page-range detection failed; using the full PDF.',e);range={from:1,to:pr.n,detected:false}}if(!IMP||IMP.cancel)throw'cancel';Object.assign(IMP,{choose:{PB,fn,...pr,range},t:'choose how to read it',n:0,v:0});if(IMP.min)impChip();else impChoose();return}SCAN.book0=SCAN.book;await srdMark();if(!IMP||IMP.cancel)throw'cancel';IMP.reading=0;if(IMP.min)impChip();else scanReview()}catch(e){if(e==='cancel')return;console.error(e);IMP=null;impChip();closeM();toast('Could not read that file as a book or homebrew pack.',false)}}
// fast import: use the text stored in the PDF
async function bookQuick(){const c=IMP&&IMP.choose;if(!c)return;scanRangeRead();const{PB,fn,range}=c,nm=IMP.nm;delete IMP.choose;IMP.t='Reading…';bkOpen();try{const P=await bookParas(PB.slice(),(p,n)=>bkProg(nm,`Reading selected pages ${p} of ${n}`,p-1,n),range);if(bkProg(nm,'Finding races, backgrounds, spells and classes…',0,0)===false)throw'cancel';await new Promise(r=>setTimeout(r,30));SCAN={src:nm,book:P.title&&P.title.length>3&&!/^\(?(untitled|anonymous)/i.test(P.title)?P.title:fn,...scanParas(P),pdf:PB,ocrT:!!P.ocr,noText:P.chars<(range.to-range.from+1)*20};scanTidy();if(ST('impRe')){await refineAll(SCAN,(i,n)=>bkProg(nm,`Re-reading entries by heading (${i} of ${n})`,i,n))}if(ST('impFix')){if(bkProg(nm,'Checking for mistakes…',0,0)===false)throw'cancel';await sanity(SCAN)}SCAN.book0=SCAN.book;await srdMark();if(!IMP||IMP.cancel)throw'cancel';IMP.reading=0;if(IMP.min)impChip();else scanReview()}catch(e){if(e==='cancel')return;console.error(e);IMP=null;impChip();closeM();toast('Could not read that PDF.',false)}}
// look at a few pages to see whether the PDF has usable text, and time it
async function pdfProbe(buf){const lib=await loadPdf(),doc=await lib.getDocument({data:buf}).promise,N=doc.numPages;let title='';try{title=((await doc.getMetadata()).info||{}).Title||''}catch(e){}
  await WORDS.load();const K=Math.min(N,10),t0=performance.now();let ch=0,tot=0,bad=0,scan=0;
  for(let i=0;i<K;i++){const n=1+Math.floor(i*(N-1)/Math.max(1,K-1));const pg=await doc.getPage(n),tc=await pg.getTextContent();const t=tc.items.map(x=>x.str||'').join(' ');if(i<4&&t.trim()){try{const ol=await pg.getOperatorList();const O=lib.OPS,v=pg.getViewport({scale:1}),A=v.width*v.height;let tf=null,tx=false;for(let j=0;j<ol.fnArray.length;j++){const f=ol.fnArray[j],g=ol.argsArray[j];if(f===O.setTextRenderingMode&&g[0]===3){scan++;break}if(f===O.showText||f===O.showSpacedText)tx=true;if(f===O.transform)tf=g;if(tx&&(f===O.paintImageXObject||f===O.paintJpegXObject)&&tf&&Math.abs(tf[0]*tf[3]-tf[1]*tf[2])>=A*0.7){scan++;break}}}catch(e){}}ch+=t.replace(/\s/g,'').length;for(const w of t.toLowerCase().match(/[a-z]{3,}/g)||[]){tot++;if(!isW(w))bad++}}
  const spp=(performance.now()-t0)/K/1000;try{doc.destroy()}catch(e){}return{n:N,title,cpp:ch/K,bad:tot?bad/tot:0,spp,scan:scan>0}}
async function suggestContentRange(buf,N,onp){const lib=await loadPdf(),doc=await lib.getDocument({data:buf}).promise,skip=/^(?:table of contents|contents|index|appendix(?:\s+[a-z0-9]+)?|appendices|foreword|preface|introduction|acknowledg(?:e)?ments|credits|legal|copyright|bibliography|references|glossary|about this book)\b/i,end=/^(?:index|appendix|appendices|bibliography|references|glossary)\b/i,signals=[/\b(?:skill|tool) proficiencies\b/i,/\b(?:casting time|components|duration)\s*:/i,/\b(?:armor class|hit points|challenge rating|saving throws)\b/i,/\b(?:creature type|ability score (?:increase|improvement)|speed)\b/i,/\b(?:requires attunement|wondrous item|weapon properties)\b/i,/\b(?:class features|subclass|racial traits|species traits|prerequisite)\b/i,/\b(?:cantrip|\d(?:st|nd|rd|th)-level spell)\b/i];let first=N,last=1,count=0,chars=0,endMatter=false;
  try{for(let p=1;p<=N;p++){const pg=await doc.getPage(p),tc=await pg.getTextContent(),t=tc.items.map(x=>x.str||'').join(' ').replace(/\s+/g,' ').trim();pg.cleanup&&pg.cleanup();chars+=t.length;const head=t.slice(0,500).replace(/^\W+/,'').replace(/^\d{1,4}\s*[|.:–-]?\s*/,'');if(end.test(head))endMatter=true;if(!endMatter&&t.length>100&&!skip.test(head)){const hits=signals.reduce((n,r)=>n+(r.test(t)?1:0),0);if(hits>=2||hits===1&&t.length>1000){first=Math.min(first,p);last=Math.max(last,p);count++}}if(onp&&onp(p,N)===false)throw'cancel'}
    const detected=chars>=500&&count>=2;return detected?{from:first,to:last,detected:true}:{from:1,to:N,detected:false}
  }finally{try{doc.destroy()}catch(e){}}}
const durTxt=s=>s<50?'Under a minute':s<90?'About a minute':`About ${Math.round(s/60)} minutes`;
function scanRangeRead(){const c=IMP&&IMP.choose;if(!c)return;const r=c.range||{from:1,to:c.n};let f=Math.max(1,Math.min(c.n,parseInt(($('scanfrom')||{}).value)||r.from)),t=Math.max(1,Math.min(c.n,parseInt(($('scanto')||{}).value)||r.to));if(f>t){if(document.activeElement&&document.activeElement.id==='scanfrom'){t=f;if($('scanto'))$('scanto').value=t}else{f=t;if($('scanfrom'))$('scanfrom').value=f}}c.range={...r,from:f,to:t};const pages=t-f+1,[lo,hi]=ocrMin(pages);if($('ocrguess'))$('ocrguess').textContent=`Roughly ${lo}–${hi} minutes for ${pages} selected pages`;if($('quickguess'))$('quickguess').textContent=durTxt(c.spp*pages*1.6+5)}
document.addEventListener('input',e=>{if(e.target.id==='scanfrom'||e.target.id==='scanto')scanRangeRead()});
function impChoose(){const c=IMP.choose,noText=c.cpp<20,garbled=!noText&&c.scan&&c.bad>0.05,recO=noText||garbled;const r=c.range||{from:1,to:c.n},[x,y]=ocrMin(r.to-r.from+1);c.range=r;
  const pc=Math.round(c.bad*100),why=noText?'This PDF has no text stored in it, only pictures of its pages.':garbled?`This looks like a scanned book, and about ${pc}% of the words in its stored text aren’t real words. Text recognition should read it much better.`:c.scan?`This looks like a scanned book, but its stored text reads well (only about ${pc}% of words not recognised), so the fast option should be fine.`:`This PDF’s stored text looks clean (only about ${pc}% of words not recognised, usually names and game terms), so the fast option should read it well.`;
  const card=(a,ttl,rec,body,est,dis)=>`<button class="impm${rec?' rec':''}" data-a="${a}"${dis?' disabled':''}><span><b>${ttl}</b>${rec?` <span class="tag ok" title="${esc(why)}" style="cursor:help">Recommended</span>`:''}</span><span>${body}</span><span class="note">${est}</span></button>`;
  openM(`<h3>How should we read this PDF?</h3><p class="note">${esc(IMP.nm)} · ${c.n} page${c.n>1?'s':''}</p><p class="note">${r.detected?'Likely content pages detected. Adjust the range if needed.':'Could not confidently identify the content boundaries; the full PDF is selected.'}</p><div class="rbr"><b>Pages to scan</b><input type="number" id="scanfrom" min="1" max="${c.n}" value="${r.from}" style="width:78px" aria-label="First page to scan"> to <input type="number" id="scanto" min="1" max="${c.n}" value="${r.to}" style="width:78px" aria-label="Last page to scan"></div><div class="impms">
${card('impquick','Use the PDF’s own text',!recO,'Fast. Uses the text already stored in the PDF. Best for digital PDFs made from a document, such as homebrew from GM Binder, Homebrewery or DMsGuild. Scanned books often store poor text with misread words.',noText?'This PDF has no text stored in it.':`<span id="quickguess">${durTxt(c.spp*(r.to-r.from+1)*1.6+5)}</span>`,noText)}
${card('impocr','Text recognition',recO,'Slow but accurate on scans. Reads the picture of each page, like a person would. Best for scanned or photographed books, or when the fast option gives garbled words. You can pick which pages to read.',`<span id="ocrguess">Roughly ${x}–${y} minutes for ${r.to-r.from+1} selected pages</span>`)}
</div><div class="row stickb"><button data-a="impdis">Cancel</button></div>`);impOwn()}
/* ---------- sanity check after a PDF scan: fix misread names, flag entries that look wrong ---------- */
const WORDS={S:null,async load(){if(this.S)return this.S;try{const r=await fetch('vendor/ocr/words-en.wasm');if(!r.ok)throw 0;const t=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();this.S=new Set(t.split('\n'))}catch(e){this.S=new Set()}return this.S}};
const FNW=/^(of|or|the|and|a|an|to|in|on|at|by|for|with|from)$/i;
function isW(w){const l=String(w).toLowerCase().replace(/['’]s$/,'');if(l.length<2)return/^[ai]$/.test(l);const h=x=>WORDS.S&&WORDS.S.has(x)||OCR.has(x);return h(l)||/s$/.test(l)&&h(l.slice(0,-1))}
function splitOf(x){const l=x.toLowerCase();let best=null;for(let i=1;i<=l.length-2;i++){const a=l.slice(0,i),b=l.slice(i);if((a.length>1||a==='a')&&isW(a)&&(isW(b)||OCR.cnt(b)>=3)){const fn=FNW.test(a);const sc=(fn?10:0)+Math.min(a.length,b.length);if(!best||sc>best.sc)best={sc,fn,p:[x.slice(0,i),x.slice(i)]}}}return best}
function nameCheck(n){const o=String(n||'').replace(/\s+/g,' ').trim();let w=o.split(' ');const ok=x=>isW(x)||/^[A-Z][a-z]+(?:['’]s|s['’])$/.test(x)||x.split(/[-/]/).every(y=>y&&isW(y));const al=x=>/^[A-Za-z'’]+$/.test(x);
  for(let i=0;i<w.length-1;i++){const a=w[i],b=w[i+1];if(!al(a)||!al(b))continue;const m=a+b.toLowerCase();if(!isW(m))continue;if(!ok(a)||!ok(b)||b.length===1&&!/^[aA]$/.test(b)||i+1===w.length-1&&FNW.test(b)&&!/^(of|the|and)$/i.test(b)){w.splice(i,2,m);i--}}
  w=w.flatMap(x=>{const core=x.replace(/^[(]|[),]$/g,'');if(!/^[A-Za-z]{4,}$/.test(core)||ok(core))return[x];const sp=splitOf(core);if(!sp)return[x];if(OCR.cnt(core.toLowerCase())>=3&&!sp.fn)return[x];return[x.replace(core,sp.p.join(' '))]});
  w=w.join(' ').split(' ').map(x=>{if(!/^[A-Za-z]{3,}$/.test(x)||ok(x)||OCR.cnt(x.toLowerCase())>=3)return x;const y=OCR.fix(x);return y&&isW(y)?y:x});
  let t=w.join(' ');const bad=w.map(x=>x.replace(/[^A-Za-z'’/-]/g,'')).filter(x=>/[A-Za-z]{2,}/.test(x)&&!ok(x)&&OCR.cnt(x.toLowerCase().replace(/['’]s$/,''))<3);
  if(t!==o||/^[a-z]/.test(t))t=titleCase(t);return{n:t,bad}}
// body text: rejoin words split by the scan ("dis tart ing" → "distorting") and fix misread letters ("lhal" → "that")
// scanned spell durations: "I h Ollr" → "1 hour", "Up to to minutes" → "Up to 10 minutes", "!nstantaneous" → "Instantaneous"
function duNorm(d){const U='(?=\\s*(?:minute|hour|day|round|week|month|year)s?\\b)';return d.replace(/\b(hou|minut|da|roun)\s+(rs?|es?|ys?|ds?)\b/i,'$1$2').replace(/^\W?[!\[\]|lI1]nstan\w*/i,'Instantaneous').replace(/\bInslan\w*/i,'Instantaneous').replace(/(\w)? ?Oll(?=[a-z])/g,(m,a)=>(a?a:'')+'ou').replace(/\bmioute/gi,'minute').replace(new RegExp('^((?:Up to )?)(?:to|la|lo|\\\\O|lO|IO|t0|1O)'+U,'i'),'$110').replace(new RegExp('^((?:Up to )?)[Il]'+U),'$11')}
const OCRSW={a:'o',o:'ae',e:'co',c:'eo',l:'ti',t:'l',i:'l',n:'u',u:'n',s:'e',r:'n',h:'b',b:'h'};
function swap1(w){const l=w.toLowerCase();for(let i=0;i<l.length;i++)for(const r of OCRSW[l[i]]||''){const x=l.slice(0,i)+r+l.slice(i+1);if(isW(x))return x}return null}
let FXL=null,BRKONLY=false;
function textFix(s){if(typeof s!=='string'||!/[A-Za-z]{2}/.test(s))return s;s=s.replace(/\bt O(?=[a-z]{2})/g,'to ').replace(/\b([A-Za-z]{2,})'l\b/g,"$1't");const T=s.split(/(\s+)/);const W=[];for(let i=0;i<T.length;i+=2)W.push({w:T[i],sp:T[i+1]||''});
  const core=x=>x.replace(/^[^A-Za-z]+|[^A-Za-z'’]+$/g,'');const al=x=>/^[A-Za-z]+$/.test(x);const lead=x=>x.match(/^[^A-Za-z]*/)[0],tail=x=>x.match(/[^A-Za-z'’]*$/)[0];
  const good=x=>{const l=x.toLowerCase();return isW(l)||/^[A-Za-z]+['’](?:s|t|ll|re|ve|d)$/i.test(x)&&isW(l.replace(/['’].*$/,''))};
  const asWord=j=>{const l=j.toLowerCase();if(isW(l)&&l.length>=4)return j;if(l.length<5)return null;const f=OCR.fix(j);if(f&&isW(f.toLowerCase())&&f.length===j.length)return f;const y=swap1(j);return y?(/^[A-Z]/.test(j)?y[0].toUpperCase()+y.slice(1):y):null};
  for(let i=0;i<W.length;i++){for(const n of[3,2]){if(i+n>W.length)continue;const g=W.slice(i,i+n);if(g.slice(0,-1).some(x=>!/^\s+$/.test(x.sp)||/\n/.test(x.sp)))continue;
      const cs=g.map((x,k)=>k===0?x.w.replace(/^[^A-Za-z]+/,''):k===n-1?x.w.replace(/[^A-Za-z]+$/,''):x.w);if(!cs.every(al)||cs.slice(0,-1).some((c,k)=>k>0&&/[^A-Za-z]/.test(g[k].w)))continue;
      const frag=cs.some((c,k)=>k===n-1&&k>0&&/^(ing|ings|tion|tions|sion|ment|ments|ness|ly|ed|ous|ive|able|ible|ful|less|ity|ance|ence|ted|ting)$/i.test(c)||k===0&&/^(dis|pre|con|com)$/i.test(c));if(cs.some(c=>/^[ai]$/i.test(c))||!frag&&(cs.every(c=>good(c)&&c.length>1)||cs.some(c=>!good(c)&&c.length>=4&&(OCR.fix(c)||swap1(c))))||cs.some((c,k)=>k>0&&/^[A-Z]/.test(c)&&!/^[A-Z]+$/.test(cs[0])))continue;const j=asWord(cs.join(''));if(!j)continue;
      FXL&&FXL.push([cs.join(' '),j]);W.splice(i,n,{w:lead(g[0].w)+j+g[n-1].w.slice(g[n-1].w.replace(/[^A-Za-z]+$/,'').length),sp:g[n-1].sp});break}}
  for(const x of W){const c=core(x.w);if(c.length<3||!/^[A-Za-z]+$/.test(c)||good(c)||OCR.cnt(c.toLowerCase())>=3&&OCR.has(c.toLowerCase()))continue;let r=null;const f=OCR.fix(c);const sp0=/^[a-z]{5,}$/.test(c)?splitOf(c):null;if(sp0&&sp0.fn&&isW(sp0.p[1])&&sp0.p[1].length>=3)r=sp0.p.join(' ');else if(/^[a-z]{3,}a$/.test(c)&&isW(c.slice(0,-1)))r=c.slice(0,-1)+' a';else if(f&&f.toLowerCase()!==c.toLowerCase()&&isW(f.toLowerCase()))r=f;else if(c.length>=5&&(r=swap1(c))){if(/^[A-Z]/.test(c))r=r[0].toUpperCase()+r.slice(1)}if(r){FXL&&FXL.push([c,r]);x.w=x.w.replace(c,r)}}
  return W.map(x=>x.w+x.sp).join('')}
function brkFix(s){if(typeof s!=='string'||!/[-­‐]\s|\n/.test(s))return s;
  s=s.replace(/(?<![A-Za-z0-9])([A-Za-z]{2,})[-­‐][ \t]*\n?[ \t]*([a-z]{2,})(?![A-Za-z]*[-‐][A-Za-z])/g,(m,a,b)=>{if(!/\s/.test(m)&&!/­/.test(m))return m;const j=a+b,lw=j.toLowerCase();let r;if(isW(lw)||!isW(a.toLowerCase())||!isW(b))r=isW(lw)||!(isW(a.toLowerCase())&&isW(b))?j:a+'-'+b;else r=a+'-'+b;if(r===m)return m;FXL&&FXL.push([m.replace(/\s+/g,' '),r]);return r});
  s=s.replace(/(\d(?:st|nd|rd|th))-[ \t]*\n?[ \t]*(level)\b/gi,(m,a,b)=>{if(!/\s/.test(m))return m;FXL&&FXL.push([m.replace(/\s+/g,' '),a+'-'+b]);return a+'-'+b});
  s=s.replace(/\b([a-z]+)[ \t]*\n[ \t]*(?=(\d+(?:d\d+|[ -](?:feet|foot|ft|minutes?|hours?|rounds?|days?|hit|gp|sp|cp|miles?|pounds?|lb|times|or|to|\+|levels?)\b)))/g,(m,a,b)=>{FXL&&FXL.push([a+' ↵ '+b,a+' '+b]);return a+' '});
  s=s.replace(/([A-Za-z,;'’)]+)[ \t]*\n[ \t]*(?=([a-z][A-Za-z'’]*))/g,(m,a,b,o,str)=>{if(/\n[ \t]*$/.test(str.slice(0,o)))return m;FXL&&FXL.push([a+' ↵ '+b,a+' '+b]);return a+' '});
  return s}
let FXP=null;function textFixAll(o,p){p=p||'';if(typeof o==='string'){const n0=FXL?FXL.length:0;let r=BRKONLY?brkFix(o):textFix(brkFix(o));if(!BRKONLY&&WORDS.S){try{const r2=chkTextS(r);if(r2!==r){if(FXL)for(const c of wdiff(r,r2))if(c[0]!==c[1]&&c[0].replace(/\s/g,'')!==c[1].replace(/\s/g,''))FXL.push(c);r=r2}}catch(e){}}if(FXL&&FXP)for(const[a,b]of FXL.slice(n0))FXP.push({p,a,b});return r}if(Array.isArray(o))return o.map((x,i)=>textFixAll(x,p?p+'.'+i:''+i));if(o&&typeof o==='object'){for(const q in o)if(!/^(_|n$|src$|cls$|k$|sc$|c$)/.test(q))o[q]=textFixAll(o[q],p?p+'.'+q:q);return o}return o}
async function sanity(sc){await WORDS.load();const sq=x=>String(x||'').toLowerCase().replace(/[^a-z]/g,'');
  for(const k of LIBK)for(const d of sc[k]||[])if(d&&typeof d==='object'){FXL=[];FXP=[];BRKONLY=!sc.ocrT;textFixAll(d);BRKONLY=false;if(FXL.length){d._fx=FXL.slice(0,12).map(([a,b])=>`read “${a}”, wrote “${b}”`).join(' · ')+(FXL.length>12?` and ${FXL.length-12} more`:'');d._fxp=FXP}FXL=null;FXP=null}
  for(const k of LIBK){const seen=new Set();for(const d of sc[k]||[]){if(typeof d.n!=='string')continue;const why=[];
    const r=nameCheck(d.n);if(r.n!==d.n){d._was=d.n;d.n=r.n}if(d.cls){const c=nameCheck(d.cls);d.cls=c.n}
    if(r.bad.length)why.push(`Name may be misread: ${r.bad.join(', ')}`);if(/\d/.test(d.n)||d.n.length>40)why.push('Odd name');
    const nf=o=>Object.values(o.lv||{}).reduce((a,v)=>a+(v.f||[]).length,0);let empty=false;
    if(k==='race'){if(!(d.t||[]).length&&!Object.values(d.ab||{}).some(Boolean)){why.push('No traits found');empty=true}else if(!d.sp)why.push('No speed found')}
    else if(k==='bg'){if(!(d.sk||[]).length)why.push('No skill proficiencies found');if(!(d.t||[]).length){why.push('No feature found');empty=empty||!(d.sk||[]).length}}
    else if(k==='spell'){if(d._canonFix)why.push(d._canonFix);if(!d.ct||!d.r||!d.du)why.push('Missing casting time, range or duration');if(!d.d||d.d.length<40){why.push('Little or no description');empty=true}}
    else if(k==='class'){const n=nf(d);if(n<4)why.push(`Only ${n} feature${n===1?'':'s'} found`);empty=!n;if(d._miss&&d._miss.length)why.push(`In the class table but no heading found (added without text): ${d._miss.join(', ')}`)}
    else if(k==='subclass'){const n=nf(d);if(!n){why.push('No features found');empty=true}if(!d.cls)why.push('Class not found: set it in Edit')}
    const key=sq(d.n);if(seen.has(key)){why.push('Appears twice in this import');d._off=1}seen.add(key);
    if(empty&&(r.bad.length>=Math.max(1,d.n.split(' ').length/2)||/\d/.test(d.n))){d._off=1;why.unshift('Looks like a scanning mistake, so it starts unticked')}
    if(why.length)d._chk=why}}}
/* ---------- text recognition for picture-only PDFs (tesseract.js, Apache 2.0, files in vendor/ocr/) ---------- */
const OCRSPP=2.2;let OCRW=null;
const ocrN=()=>Math.max(1,Math.min(3,(navigator.hardwareConcurrency||2)-1));
const ocrMin=pages=>{const m=pages*OCRSPP/ocrN()/60;return[Math.max(1,Math.round(m)),Math.max(2,Math.round(m*2.5))]};
function ocrEst(){const a=IMP&&IMP.ocrAsk;if(!a)return;const f=Math.max(1,Math.min(a.n,parseInt(($('ocrf')||{}).value)||1)),t=Math.max(f,Math.min(a.n,parseInt(($('ocrt')||{}).value)||a.n));a.from=f;a.to=t;const[x,y]=ocrMin(t-f+1);if($('ocre'))$('ocre').textContent=`Roughly ${x}–${y} minutes for ${t-f+1} page${t>f?'s':''}.`}
function ocrAskOpen(){const a=IMP.ocrAsk;openM(`<h3>${a.noText===false?'Text recognition':'No text in this PDF'}</h3><p class="note">${esc(IMP.nm)}</p><p>${a.noText===false?'Text recognition reads the picture of each page.':'It only has pictures of its pages. Text recognition can read them.'} It takes much longer than a normal import. ${a.rangeDetected?'The page range is preselected from likely content; review it and adjust as needed.':'No usable page text was available for detection, so the full PDF is selected. You can narrow it here.'}</p><div class="rbr"><b>Pages</b><input type="number" id="ocrf" min="1" max="${a.n}" value="${a.from}" style="width:80px" aria-label="From page"> to <input type="number" id="ocrt" min="1" max="${a.n}" value="${a.to}" style="width:80px" aria-label="To page"></div><div class="ocrpv"><figure><canvas id="ocrc1"></canvas><figcaption id="ocrl1"></figcaption></figure><figure><canvas id="ocrc2"></canvas><figcaption id="ocrl2"></figcaption></figure></div><p id="ocre" aria-live="polite"></p><div class="row stickb"><button class="go" data-a="ocrgo">Recognise text</button><button data-a="impdis">Cancel</button></div>`);impOwn();ocrEst();ocrPrev()}
document.addEventListener('input',e=>{if(e.target.id==='ocrf'||e.target.id==='ocrt'){ocrEst();clearTimeout(ocrPrev.t);ocrPrev.t=setTimeout(ocrPrev,250)}});
async function ocrPrev(){const a=IMP&&IMP.ocrAsk;if(!a||!a.PB||!$('ocrc1'))return;try{if(!a._doc){const lib=await loadPdf();a._doc=lib.getDocument({data:a.PB.slice(0)}).promise}const doc=await a._doc;
  for(const[i,p]of[[1,a.from],[2,a.to]]){const c=$('ocrc'+i),l=$('ocrl'+i);if(!c)return;if(c.dataset.p==String(p))continue;c.dataset.p=p;l.textContent=(i===1?'First: page ':'Last: page ')+p;const pg=await doc.getPage(p),v=pg.getViewport({scale:1}),sc=150/v.width,vp=pg.getViewport({scale:sc});if(c.dataset.p!=String(p))continue;c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise}}catch(e){}}
document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('#ocrc1,#ocrc2');if(c)ocrZoom(+c.dataset.p)});
async function ocrZoom(p){const a=IMP&&IMP.ocrAsk;if(!a||!a._doc)return;const doc=await a._doc;p=Math.max(1,Math.min(doc.numPages,p));let z=$('ocrz');if(!z){z=document.createElement('div');z.id='ocrz';z.setAttribute('role','dialog');document.body.appendChild(z)}z.dataset.p=p;z.setAttribute('aria-label','Page '+p);
  z.innerHTML=`<div class="ocrzh"><span><button data-z="-1" aria-label="Previous page"${p<=1?' disabled':''}>‹</button> <b>Page ${p} of ${doc.numPages}</b> <button data-z="1" aria-label="Next page"${p>=doc.numPages?' disabled':''}>›</button></span><span><button data-z="f">Set as first</button> <button data-z="l">Set as last</button> <button data-z="x" aria-label="Close zoom">✕ Close</button></span></div><canvas></canvas>`;
  try{const pg=await doc.getPage(p),v=pg.getViewport({scale:1}),dp=devicePixelRatio||1,sc=Math.min((innerWidth-24)/v.width,1.6)*dp,vp=pg.getViewport({scale:sc}),cv=z.querySelector('canvas');if(!cv||z.dataset.p!=String(p))return;cv.width=vp.width;cv.height=vp.height;cv.style.width=vp.width/dp+'px';await pg.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}catch(er){}}
document.addEventListener('click',e=>{const z=$('ocrz');if(!z||!e.target.closest)return;const b=e.target.closest('#ocrz [data-z]'),p=+z.dataset.p;
  if(b){const k=b.dataset.z;if(k==='x')z.remove();else if(k==='f'||k==='l'){const i=$(k==='f'?'ocrf':'ocrt');if(i){i.value=p;i.dispatchEvent(new Event('input',{bubbles:true}))}z.remove()}else ocrZoom(p+ +k);return}
  if(e.target===z||e.target.closest('#ocrz canvas'))z.remove()});
document.addEventListener('keydown',e=>{const z=$('ocrz');if(!z)return;if(e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();z.remove()}else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();ocrZoom(+z.dataset.p+(e.key==='ArrowRight'?1:-1))}},true);
(()=>{const st=document.createElement('style');st.textContent='.ocrpv{display:flex;gap:14px;justify-content:center;margin:8px 0}.ocrpv figure{margin:0;text-align:center}.ocrpv canvas{cursor:zoom-in;width:150px;border:1px solid var(--line);box-shadow:0 2px 6px rgba(0,0,0,.15);background:#fff;display:block}.ocrpv figcaption{font-size:12px;margin-top:4px}#ocrz{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.75);overflow:auto;text-align:center;padding:8px}#ocrz canvas{background:#fff;margin:0 auto;display:block;max-width:none}.ocrzh{position:sticky;top:0;display:flex;flex-wrap:wrap;gap:6px;justify-content:space-between;align-items:center;color:#fff;padding:4px 6px 8px;background:rgba(0,0,0,.6)}.ocrzh button:disabled{opacity:.4}.ocrzh button{min-height:0;padding:4px 10px;color:#222;background:#fff;border:0;border-radius:6px;cursor:pointer}#ocrz canvas{cursor:zoom-out}';document.head.appendChild(st)})();
function tessLoad(){return window.Tesseract?Promise.resolve(window.Tesseract):new Promise((ok,no)=>{const s=document.createElement('script');s.src='vendor/ocr/tesseract.min.js';s.onload=()=>ok(window.Tesseract);s.onerror=no;document.head.appendChild(s)})}
async function ocrPages(doc,from,to,onp){const T=await tessLoad();const base=new URL('vendor/ocr/',location.href).href;const ws=[];OCRW=ws;
  try{for(let i=0;i<ocrN();i++)ws.push(await T.createWorker('eng',1,{workerPath:base+'w.js',corePath:base,langPath:base.replace(/\/$/,''),gzip:true,cacheMethod:'none',workerBlobURL:false}));
    const N=to-from+1,out=new Array(N);let next=from,done=0,stop=false;const t0=Date.now();
    const run=async w=>{while(next<=to&&!stop){const p=next++;const pg=await doc.getPage(p),v1=pg.getViewport({scale:1}),s=2.4,vp=pg.getViewport({scale:s}),c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;pg.cleanup&&pg.cleanup();
      const r=await w.recognize(c,{},{blocks:true,text:false});c.width=c.height=0;const it=[];
      for(const b of r.data.blocks||[])for(const pa of b.paragraphs||[])for(const l of pa.lines||[]){const ws2=(l.words||[]).filter(w=>w.confidence>=35&&/[A-Zbdfhklt0-9]/.test(w.text)&&!/[gjpqy,;()|\/\[\]{}]/.test(w.text)).map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b);const all=(l.words||[]).map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b);const rh=ws2.length?ws2[ws2.length>>1]/0.72:all.length?all[all.length>>1]/0.95:(l.bbox.y1-l.bbox.y0);const z=Math.round(rh/s*2)/2;const by=l.baseline&&l.baseline.y0!=null?(l.baseline.y0+l.baseline.y1)/2:l.bbox.y1;
        for(const wd of l.words||[]){if(wd.confidence<35||!wd.text.trim())continue;it.push({s:wd.text,x:wd.bbox.x0/s,y:v1.height-by/s,w:(wd.bbox.x1-wd.bbox.x0)/s,z,f:'o'})}}
      out[p-from]={W:v1.width,H:v1.height,it,pn:p-1};done++;if(onp&&onp(done,N,Date.now()-t0)===false){stop=true;throw'cancel'}}};
    await Promise.all(ws.map(run));return out.filter(Boolean)}
  finally{for(const w of ws)w.terminate().catch(()=>{});OCRW=null}}
async function ocrGo(){const a=IMP&&IMP.ocrAsk;if(!a)return;ocrEst();const{from,to,PB,fn,title}=a;const nm=IMP.nm;delete IMP.ocrAsk;IMP.t='Starting text recognition…';IMP.n=0;bkOpen();
  try{const P=await bookParas(PB.slice(),null,{ocr:{from,to},onr:(d,N,ms)=>{const left=Math.ceil(ms/d*(N-d)/60000);return bkProg(nm,`Recognising text: page ${d} of ${N}${d<N?` · about ${left} min left`:''}`,d,N)}});
    if(bkProg(nm,'Finding races, backgrounds, spells and classes…',0,0)===false)throw'cancel';await new Promise(r=>setTimeout(r,30));
    SCAN={src:nm,book:title&&title.length>3&&!/^\(?(untitled|anonymous)/i.test(title)?title:fn,...scanParas(P),pdf:PB,ocrT:true,noText:P.chars<(to-from+1)*20};scanTidy();if(ST('impRe'))await refineAll(SCAN);if(ST('impFix'))await sanity(SCAN);SCAN.book0=SCAN.book;await srdMark();if(!IMP||IMP.cancel)throw'cancel';IMP.reading=0;if(IMP.min)impChip();else scanReview()}
  catch(e){if(e==='cancel')return;console.error(e);IMP=null;impChip();closeM();toast('Text recognition failed on this file.',false)}}
function bkProg(nm,t,v,n){if(!IMP||IMP.cancel)return false;if(v===-1){IMP.t=t;bkOpen();return}Object.assign(IMP,{t,v,n});const b=$('bkp');if(b&&!$('ov').hidden){$('bkt').textContent=t;if(n){b.max=n;b.value=v}else b.removeAttribute('value')}impChip()}
function bkOpen(){if(IMP&&IMP.choose)return impChoose();if(IMP&&IMP.ocrAsk)return ocrAskOpen();openM(`<h3>Importing</h3><p class="note">${esc(IMP.nm)}</p><progress id="bkp" style="width:100%"${IMP.n?` max="${IMP.n}" value="${IMP.v}"`:''}></progress><p id="bkt" class="note" aria-live="polite">${esc(IMP.t)}</p><p class="note">You can close this; it keeps going in the bar at the bottom.</p>`);impOwn()}
let PGV=null;var BKV=null;function pgBuf(){return SCAN&&SCAN.pdf||BKV&&BKV.buf||null}
async function pgOpen(n){const BUF=pgBuf();if(!BUF)return;{const r=$('pgre');if(r)r.remove()}let el=$('pgv');if(!el){el=document.createElement('div');el.id='pgv';el.setAttribute('role','region');el.setAttribute('aria-label','PDF page');el.innerHTML=`<div class="pgh"><button class="sm2" data-a="pgmv" data-k="-1" aria-label="Previous page">‹</button><span id="pgn"></span><button class="sm2" data-a="pgmv" data-k="1" aria-label="Next page">›</button><button class="sm2" data-a="pgz" data-k="-1" aria-label="Zoom out" title="Zoom out on the whole page">−</button><button class="sm2" data-a="pgz" data-k="1" aria-label="Zoom in" title="Zoom in on the whole page; hold Space and drag to pan">+</button><button class="sm2" data-a="pgx" aria-label="Close page view">✕</button></div><div class="pgb"><div class="pgw"><canvas id="pgc"></canvas><div id="pgr" hidden></div></div></div><div id="pgout" hidden></div>`;document.body.appendChild(el)}document.body.classList.add('pgon');
  try{if(!PGV||PGV.buf!==BUF){pgDrop();const lib=await loadPdf();PGV={buf:BUF,z:1,doc:await lib.getDocument({data:BUF.slice(0)}).promise}}
    const N=PGV.doc.numPages;n=Math.max(1,Math.min(N,+n||1));const same=PGV.p===n;PGV.p=n;$('pgn').textContent=`Page ${n} of ${N}`;const pg=await PGV.doc.getPage(n);if(PGV.p!==n)return;
    const box=el.querySelector('.pgb'),w=Math.max(200,box.clientWidth-6),v0=pg.getViewport({scale:1}),dpr=window.devicePixelRatio||1,sc=w/v0.width*(PGV.z||1),v=pg.getViewport({scale:sc*dpr}),c=$('pgc');PGV.pg=pg;PGV.vp=pg.getViewport({scale:sc});PGV.dpr=dpr;$('pgr').hidden=true;
    if(PGV.task)try{PGV.task.cancel()}catch(e){}c.width=v.width;c.height=v.height;c.style.width=v.width/dpr+'px';c.style.height=v.height/dpr+'px';PGV.task=pg.render({canvasContext:c.getContext('2d'),viewport:v});if(!same){box.scrollTop=0;box.scrollLeft=0}pgHlDraw();await PGV.task.promise}catch(e){if(!(e&&e.name==='RenderingCancelledException'))toast('Could not show that page.',false)}}
async function pgZoomBy(dir,x,y){if(!PGV)return;const box=$('pgv')?.querySelector('.pgb'),c=$('pgc');if(!box||!c)return;const r=box.getBoundingClientRect(),fx=x==null?box.clientWidth/2:x-r.left,fy=y==null?box.clientHeight/2:y-r.top,px=(box.scrollLeft+fx)/(c.clientWidth||1),py=(box.scrollTop+fy)/(c.clientHeight||1);PGV.z=Math.max(0.5,Math.min(5,(PGV.z||1)+dir*0.5));await pgOpen(PGV.p);const next=$('pgc');if(next){box.scrollLeft=px*next.clientWidth-fx;box.scrollTop=py*next.clientHeight-fy}}
document.addEventListener('wheel',e=>{if(!e.ctrlKey||!e.target.closest||!e.target.closest('#pgv .pgb')||!PGV)return;e.preventDefault();pgZoomBy(e.deltaY<0?1:-1,e.clientX,e.clientY)},{passive:false});
/* clicking a box in the editor outlines where its text came from on the page */
const pgNorm=t=>String(t||'').toLowerCase().replace(/[’']/g,'').match(/[a-z0-9]+/g)||[];
const pgEq=(a,b)=>{if(a===b)return true;if(a.length<4||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,e=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++e>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}return e+(a.length-i)+(b.length-j)<=1};
async function pgWords(n,X){X=X||PGV;X.wc=X.wc||{};if(X.wc[n])return X.wc[n];const pg=await X.doc.getPage(n),tc=await pg.getTextContent(),W=pg.getViewport({scale:1}).width;const its=[],ws=[];
  for(const i of tc.items){if(!i.str||!i.str.trim())continue;const t=i.transform,h=Math.hypot(t[2],t[3])||Math.hypot(t[0],t[1])||10;const k=its.length;its.push({s:i.str,x:t[4],y:t[5],w:i.width,h,col:t[4]+i.width/2<W/2?0:1});for(const w of pgNorm(SCAN&&SCAN.ocrT?OCR.line(i.str):i.str))ws.push({w,k})}
  return X.wc[n]={its,ws,H:pg.getViewport({scale:1}).height}}
// the entry's text on the page: from its heading down to the next heading as big as it (across columns and onto later pages)
async function entryFind(name,X){const own=!X;X=X||PGV;if(!X||!X.doc||!name)return null;const fw=pgNorm(name);if(!fw.length)return null;const N=X.doc.numPages,c=X.p;
  for(const n of [c,c+1,c-1,c+2].filter(n=>n>=1&&n<=N)){let P;try{P=await pgWords(n,X)}catch(e){continue}if(!P.ws.length)continue;
    let s0=-1,h0=0;for(let from=0;from<P.ws.length;){const k=pgSeek(P.ws,fw,from);if(k<0)break;const h=P.its[P.ws[k].k].h;if(h>h0){h0=h;s0=k}from=k+1}if(s0<0)continue;
    const body=its=>{const C={};for(const i of its){const q=Math.round(i.h*2)/2;C[q]=(C[q]||0)+i.s.length}return+(Object.entries(C).sort((a,b)=>b[1]-a[1])[0]||[10])[0]};
    const ord=Q=>Q.its.map((it,k)=>k).filter(k=>{const it=Q.its[k];return!(it.y>Q.H*0.95||it.y<Q.H*0.05)}).sort((a,b)=>Q.its[a].col-Q.its[b].col||Q.its[b].y-Q.its[a].y||Q.its[a].x-Q.its[b].x);
    const k0=P.ws[s0].k,y0=P.its[k0].y,c0=P.its[k0].col,bz=body(P.its);if(h0<=bz*1.05)h0=bz*1.06;const lines=[],runs=[];let pg=n,Q=P,O=ord(P),pos=O.indexOf(k0),started=false,cnt=0;
    while(cnt<4000){if(pos>=O.length){if(pg>=Math.min(N,n+2))break;pg++;try{Q=await pgWords(pg,X)}catch(e){break}O=ord(Q);pos=0;if(!O.length)break;continue}
      const it=Q.its[O[pos]];if(started&&it.h>=h0*0.93&&!(pg===n&&it.col===c0&&Math.abs(it.y-y0)<h0*0.6))break;started=true;cnt++;
      const L=lines[lines.length-1];if(L&&L.pg===pg&&L.col===it.col&&Math.abs(L.y-it.y)<it.h*0.5)L.its.push(it);else lines.push({pg,col:it.col,y:it.y,its:[it]});
      if(pg===n){const r=runs[runs.length-1];if(r&&r.col===it.col){r.x1=Math.min(r.x1,it.x);r.x2=Math.max(r.x2,it.x+it.w);r.y1=Math.min(r.y1,it.y-it.h*0.25);r.y2=Math.max(r.y2,it.y+it.h)}else runs.push({col:it.col,x1:it.x,x2:it.x+it.w,y1:it.y-it.h*0.25,y2:it.y+it.h})}pos++}
    const tl=lines.map(l=>{l.its.sort((a,b)=>a.x-b.x);let t='',e=null;for(const i of l.its){if(e!=null&&i.x-e>i.h*0.15&&!/\s$/.test(t))t+=' ';t+=i.s;e=i.x+i.w}t=t.replace(/\s+/g,' ').trim();return SCAN&&SCAN.ocrT?OCR.line(t):t});
    if(own){PGV.hl={n,runs};if(n!==PGV.p)await pgOpen(n);else pgHlDraw()}return pgJoin(tl)}
  return null}
// after a scan: re-read each subclass, race, background and spell from its heading to the next heading as big, and keep the result when it holds at least as much
async function refineAll(sc,prog){if(!sc||!sc.pdf||sc.noText)return 0;let doc;try{doc=await(await loadPdf()).getDocument({data:sc.pdf.slice(0)}).promise}catch(e){return 0}const X={doc,wc:{},p:1};let n=0,i=0;
  const all=['subclass','race','bg','spell'].flatMap(k=>(sc[k]||[]).filter(d=>d&&d._pg&&d.n&&!d._pf).map(d=>[k,d]));
  for(const[k,d]of all){i++;if(prog&&i%10===0&&prog(i,all.length)===false)break;X.p=d._pg;let t=null;try{t=await entryFind(d.n,X)}catch(e){}if(!t||t.length<20)continue;if(sc.ocrT){try{await WORDS.load();t=chkTextS(t)}catch(e){}}
    try{if(k==='subclass'){const F=subParse(t,d.n),old=Object.values(d.lv||{}).reduce((a,e)=>a+(e.f||[]).length,0);if(F.length&&F.length>=old){clsRe(d,F);if(F.desc&&!d.desc)d.desc=F.desc;d._re=1;n++}}
      else if(k==='race'||k==='bg'){const p=parseRB(t,k);if(p&&p.t.length>=(d.t||[]).length){for(const f in p)if(f!=='n'&&rimSet(f,p[f]))d[f]=p[f];d._re=1;n++}}
      else{const p=parseSpell(t);if(p&&p.d&&p.ct&&(p.d.length>=(d.d||'').length*0.8)){for(const f in p)if(f!=='n'&&rimSet(f,p[f]))d[f]=p[f];d._re=1;n++}}}catch(e){}}
  try{doc.destroy()}catch(e){}return n}
// one click: find the entry on the page, read it, check it, re-import it
async function entryFix(){const nm=(($('cen')||$('rbn')||{}).value||(document.querySelector('#cform [name=n],#cform #cfn')||{}).value||(($('mb').querySelector('h3')||{}).textContent)||'').trim();
  if(!$('pgv')){toast('Open the book page first.',false);return}const out=$('pgout');out.hidden=false;out.innerHTML='<p class="note">Finding “'+esc(nm)+'” on the page…</p>';
  let t=null;try{t=await entryFind(nm)}catch(e){}if(!t){out.innerHTML='';out.hidden=true;toast(`Couldn’t find “${nm}” on this page or the next two. Flip to its page, or drag over the text.`,false);return}
  t=await chkText(t);pgShow(t);if(typeof rimPrep==='function')await rimPrep();reimp(t);toast('Read the entry from the book, checked it and re-imported it. Check it, then save.',false)}
function pgSeek(ws,fw,from){const k=Math.min(8,fw.length),need=k<=2?k:Math.ceil(k*0.6);let best=-1,bs=0;
  for(let i=from;i<ws.length;i++){if(!pgEq(ws[i].w,fw[0])&&!(k>1&&ws[i+1]&&pgEq(ws[i+1].w,fw[1])))continue;let sc=0;for(let j=0;j<k&&i+j<ws.length;j++)if(pgEq(ws[i+j].w,fw[j]))sc++;if(sc>bs){bs=sc;best=i;if(sc===k)break}}
  return bs>=need?best:-1}
let PGHT=null;
async function pgLocate(txt){if(!PGV||!PGV.doc||!$('pgv'))return;const fw=pgNorm(txt);if(!fw.length||fw.join('').length<3){PGV.hl=null;pgHlDraw();return}
  const N=PGV.doc.numPages,c=PGV.p,order=[c,c+1,c-1,c+2].filter(n=>n>=1&&n<=N);
  for(const n of order){let P;try{P=await pgWords(n)}catch(e){continue}if(!P.ws.length)continue;const s0=pgSeek(P.ws,fw,0);if(s0<0)continue;
    let e0=-1;if(fw.length>8){const tail=fw.slice(-8);for(let i=s0;i<P.ws.length;i++){const k=pgSeek(P.ws,tail,i);if(k<0)break;e0=k+tail.length-1;break}}
    if(e0<0)e0=Math.min(P.ws.length-1,s0+fw.length-1);
    const a=P.ws[s0].k,b=P.ws[e0].k,runs=[];for(let k=a;k<=b;k++){const it=P.its[k],r=runs[runs.length-1];if(r&&r.col===it.col){r.x1=Math.min(r.x1,it.x);r.x2=Math.max(r.x2,it.x+it.w);r.y1=Math.min(r.y1,it.y-it.h*0.25);r.y2=Math.max(r.y2,it.y+it.h)}else runs.push({col:it.col,x1:it.x,x2:it.x+it.w,y1:it.y-it.h*0.25,y2:it.y+it.h})}
    PGV.hl={n,runs};if(n!==PGV.p)await pgOpen(n);else pgHlDraw();
    const f=document.querySelector('#pgv .pghl');if(f)f.scrollIntoView({block:'nearest',behavior:'smooth'});return}
  PGV.hl=null;pgHlDraw()}
function pgHlDraw(){const w=document.querySelector('#pgv .pgw');if(!w)return;w.querySelectorAll('.pghl').forEach(e=>e.remove());const h=PGV&&PGV.hl;if(!h||h.n!==PGV.p||!PGV.vp)return;
  for(const r of h.runs){const[a,b,c,d]=PGV.vp.convertToViewportRectangle([r.x1,r.y1,r.x2,r.y2]);const e=document.createElement('div');e.className='pghl';Object.assign(e.style,{left:Math.min(a,c)-3+'px',top:Math.min(b,d)-3+'px',width:Math.abs(c-a)+6+'px',height:Math.abs(d-b)+6+'px'});w.appendChild(e)}}
function pgTw(){if(!PGV.tw){const base=new URL('vendor/ocr/',location.href).href;PGV.tw=tessLoad().then(T=>T.createWorker('eng',1,{workerPath:base+'w.js',corePath:base,langPath:base.replace(/\/$/,''),gzip:true,cacheMethod:'none',workerBlobURL:false}))}return PGV.tw}
document.addEventListener('focusin',e=>{const t=e.target;if(!$('pgv')||!t.closest||!t.closest('#mb')||!(t.tagName==='TEXTAREA'||t.tagName==='INPUT'&&/^(text|search|)$/.test(t.type)))return;clearTimeout(PGHT);PGHT=setTimeout(()=>{if(PGV)PGV.hlEl=t;pgLocate(t.value)},120)});
function pgDrop(){if(PGV&&PGV.tw)PGV.tw.then(w=>w.terminate()).catch(()=>{});if(PGV&&PGV.doc)try{PGV.doc.destroy()}catch(e){}PGV=null}
function pgClose(){const lp=PGV&&PGV.p;const el=$('pgv');if(el)el.remove();document.body.classList.remove('pgon');pgDrop();if(lp&&pgBuf()&&!$('pgre')){const b=document.createElement('button');b.id='pgre';b.className='sm2';b.dataset.a='pgopen';b.dataset.k=lp;b.textContent='Show page '+lp;b.title='Open the PDF page view again';document.body.appendChild(b)}}
setInterval(()=>{const b=$('pgre');if(b&&(!pgBuf()||$('pgv')||$('ov').hidden))b.remove();if(BKV&&!SCAN&&$('ov').hidden){BKV=null;if($('pgv'))pgClose();const r=$('pgre');if(r)r.remove()}},800);
(()=>{const st=document.createElement('style');st.textContent='#pgre{position:fixed;right:12px;bottom:12px;z-index:10000;box-shadow:0 3px 10px rgba(0,0,0,.3);background:var(--paper,#fff)}';document.head.appendChild(st)})();
/* Drag over the page to read text. Hold Space or use the middle button to pan. */
let LASTF=null;document.addEventListener('focusin',e=>{const t=e.target;if(t.closest&&t.closest('#mb')&&(t.tagName==='TEXTAREA'||t.tagName==='INPUT'&&/^(text|search|)$/.test(t.type)))LASTF=t});
let PGPANKEY=false;document.addEventListener('keydown',e=>{if(e.code==='Space'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&$('pgv')){PGPANKEY=true;$('pgv').querySelector('.pgb')?.classList.add('panready');e.preventDefault()}});document.addEventListener('keyup',e=>{if(e.code==='Space'){PGPANKEY=false;$('pgv')?.querySelector('.pgb')?.classList.remove('panready')}});addEventListener('blur',()=>{PGPANKEY=false;$('pgv')?.querySelector('.pgb')?.classList.remove('panready')});
(()=>{let select=null,pan=null;
  document.addEventListener('pointerdown',e=>{const box=e.target.closest&&e.target.closest('#pgv .pgb'),page=e.target.closest&&e.target.closest('#pgv .pgw');if(!box)return;
    if(e.button===1||e.button===0&&(PGPANKEY||e.shiftKey)){e.preventDefault();pan={box,x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop};box.classList.add('panning');try{box.setPointerCapture(e.pointerId)}catch(_){}return}
    if(!page||e.button!==0)return;e.preventDefault();const r=page.getBoundingClientRect();select={page,box,r,x:e.clientX-r.left,y:e.clientY-r.top};const g=$('pgr');g.hidden=false;Object.assign(g.style,{left:select.x+'px',top:select.y+'px',width:'0px',height:'0px'});try{page.setPointerCapture(e.pointerId)}catch(_){} });
  document.addEventListener('pointermove',e=>{if(pan){e.preventDefault();pan.box.scrollLeft=pan.left-(e.clientX-pan.x);pan.box.scrollTop=pan.top-(e.clientY-pan.y);return}if(!select)return;e.preventDefault();const x=Math.max(0,Math.min(select.r.width,e.clientX-select.r.left)),y=Math.max(0,Math.min(select.r.height,e.clientY-select.r.top));select.x2=x;select.y2=y;Object.assign($('pgr').style,{left:Math.min(select.x,x)+'px',top:Math.min(select.y,y)+'px',width:Math.abs(x-select.x)+'px',height:Math.abs(y-select.y)+'px'})},{passive:false});
  const end=()=>{if(pan){pan.box.classList.remove('panning');pan=null;return}if(!select)return;const q=select;select=null;if(q.x2==null||Math.abs(q.x2-q.x)<8||Math.abs(q.y2-q.y)<8){$('pgr').hidden=true;return}const x1=Math.min(q.x,q.x2),y1=Math.min(q.y,q.y2),x2=Math.max(q.x,q.x2),y2=Math.max(q.y,q.y2);$('pgr').hidden=true;pgGrab(x1,y1,x2,y2)};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
function pgJoin(lines){const out=[];for(const l of lines){const t=l.trim();if(!t)continue;const p=out[out.length-1];const head=s=>s.length<45&&!/[.,;:!?)]$/.test(s)&&/^[A-Z]/.test(s)&&(s===s.toUpperCase()||s.split(' ').length<=4);
    if(p!=null&&!head(p)&&!head(t))out[out.length-1]=/[a-z]-$/.test(p)?p.slice(0,-1)+t:p+' '+t;else out.push(t)}
  return out.flatMap(p=>p.split(/(?<=[.!?)]) (?=[A-Z][\w'’-]*(?: (?:[A-Z][\w'’-]*|of|the|and|to|in|a)){0,4}\. [A-Z])/)).join('\n')}
async function pgGrab(x1,y1,x2,y2){if(!PGV||!PGV.pg)return;const out=$('pgout');const prev=!out.hidden&&$('pgtx')?$('pgtx').value.trim():'';out.hidden=false;out.innerHTML='<p class="note">Reading…</p>';let txt='';
  try{const vp=PGV.vp,[ax,ay]=vp.convertToPdfPoint(x1,y1),[bx,by]=vp.convertToPdfPoint(x2,y2),L=Math.min(ax,bx),Rr=Math.max(ax,bx),B=Math.min(ay,by),T=Math.max(ay,by);
    const tc=await PGV.pg.getTextContent();const its=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>{const h=Math.hypot(i.transform[2],i.transform[3])||10;return{s:i.str,x:i.transform[4],y:i.transform[5],w:i.width,h}}).filter(i=>i.x+i.w/2>=L&&i.x+i.w/2<=Rr&&i.y+i.h/3>=B&&i.y+i.h/3<=T).sort((a,b)=>b.y-a.y||a.x-b.x);
    if(its.length){const ls=[];for(const i of its){const l=ls[ls.length-1];if(l&&Math.abs(l.y-i.y)<i.h*0.5){l.items.push(i)}else ls.push({y:i.y,items:[i]})}
      const lines=ls.map(l=>{l.items.sort((a,b)=>a.x-b.x);let t='',e=null;for(const i of l.items){if(e!=null&&i.x-e>i.h*0.15&&!/\s$/.test(t))t+=' ';t+=i.s;e=i.x+i.w}t=t.replace(/\s+/g,' ').trim();return SCAN&&SCAN.ocrT?OCR.line(t):t});
      txt=pgJoin(lines)}
    else{out.innerHTML='<p class="note">No text here, so recognising it…</p>';const c=$('pgc'),k=PGV.dpr,sw=(x2-x1)*k,sh=(y2-y1)*k,up=Math.max(1,Math.min(3,1400/sw)),cv=document.createElement('canvas');cv.width=sw*up;cv.height=sh*up;cv.getContext('2d').drawImage(c,x1*k,y1*k,sw,sh,0,0,cv.width,cv.height);
      const r=await(await pgTw()).recognize(cv);await OCR.vocab();txt=pgJoin((r.data.text||'').split('\n').map(l=>OCR.line(l)))}}
  catch(e){console.error(e);txt=''}
  if(!txt.trim()){out.innerHTML='<p class="note">No text found in that box.</p><div class="row"><button class="sm2" data-a="pgoutx">Close</button></div>';return}
  if(prev)txt=prev+'\n\n'+txt;pgShow(txt)}
function pgShow(txt,fld){const out=$('pgout');out.hidden=false;const sc=scanCur(),bkf=!sc&&!SCAN&&BKV&&$('rbn')&&RBE,fill=!!sc&&sc.k!=='class'&&sc.k!=='subclass'||!!bkf,nw=!sc&&SCAN&&IMP;const lab=LASTF&&LASTF.isConnected?(LASTF.getAttribute('aria-label')||LASTF.placeholder||LASTF.name||'field'):'';
  out.innerHTML=`<textarea id="pgtx" aria-label="Text from the box" title="Draw another box to add more text">${esc(txt)}</textarea><div class="row" style="gap:6px;margin-top:6px">${fld?`<button class="sm2 go" data-a="pgfld" title="Put this text in the box you clicked, replacing what’s there">Use for this box</button>`:''}<button class="sm2" data-a="pgchk" title="Fix obvious misreads and stray line breaks">Check</button>${fill?'<button class="sm2 go" data-a="pgfill" title="Read this text and fill in the entry’s missing or extra fields">Fill in</button>'+(bkf?'':'<button class="sm2" data-a="pgrep" title="Import this entry again from just this text, replacing its fields">Replace</button>'):''}${sc&&(sc.k==='class'||sc.k==='subclass')?'<button class="sm2" data-a="pgrep" title="Import this entry again from just this text, replacing its features">Replace</button>':''}${nw?'<select id="pgnk" aria-label="Category" style="width:auto"><option value="race">Race</option><option value="bg">Background</option><option value="spell">Spell</option></select><button class="sm2 go" data-a="pgnew" title="Import this text as a new entry">Add as new</button>':''}${!sc&&!SCAN&&typeof RIM!=='undefined'&&RIM&&RIM.on()?'<button class="sm2 go" data-a="pgrim" title="Rebuild this entry from this text">Re-import</button>':''}${lab?`<button class="sm2" data-a="pgins" title="Add it to ${esc(lab)}">Insert into ${esc(lab.length>24?lab.slice(0,22)+'…':lab)}</button>`:''}<button class="sm2" data-a="pgcopy">Copy</button><button class="sm2" data-a="pgoutx" aria-label="Close">✕</button></div>`}
function pgFill(t){if($('cform')&&$('cform').dataset.scani!=null){const f=$('cform'),cur=cfRead(f),p=parseSpell(t),m={...cur};for(const k in p){const v=p[k];if(v!=null&&v!==''&&!(Array.isArray(v)&&!v.length)&&k!=='n')m[k]=v}if(!cur.n&&p.n)m.n=p.n;customForm(m.n,m,+f.dataset.scani);impOwn();scanRe();toast('Filled in from the selected text. Check each field.',false);return}
  if($('rbn')&&RBE&&(RBE._scanI!=null||BKV&&!SCAN)){const sc0=RBE._scanI!=null;const cur=rbRead();delete cur.on;const p=parseRB(t,cur.k);if(!p){toast('Could not find any traits in that text.',false);return}
    if(Object.values(p.ab||{}).some(Boolean))cur.ab=p.ab;for(const k of['sp','gp'])if(p[k])cur[k]=p[k];for(const k of['sk','tl','lang','eq','note'])if((p[k]||[]).length)cur[k]=[...new Set([...(cur[k]||[]),...p[k]])];
    const have=new Set((cur.t||[]).map(x=>(x[0]||'').toLowerCase()));for(const x of p.t||[])if(!have.has((x[0]||'').toLowerCase()))cur.t.push(x);if(p.ch)cur.ch={...(cur.ch||{}),...p.ch};if(!cur.n&&p.n)cur.n=p.n;
    rbEdit(cur);if(sc0){impOwn();scanRe()}else if(SF)SF.dirty=1;toast('Filled in from the selected text. Check each field.',false)}}
const fxWhy=d=>[...(d._chk||[]),...(d._was?[`Checker read “${d._was}”, wrote “${d.n}”`]:[]),...(d._fx?[`Checker ${d._fx}`]:[])];
function chkHere(d){if(!d)return;const top=[...(d._chk||[])];if(d._was){const ne=$('rbn')||$('cen')||($('cform')&&$('cform').querySelector('[name="n"]'));const t=`Checker read “${d._was}”, wrote “${d.n}”`;if(ne)(ne.closest('.rbr')||ne).insertAdjacentHTML('afterend',`<p class="note fxn">${esc(t)}</p>`);else top.push(t)}
  // checker word changes, shown under the box they were made in
  const G={};for(const x of d._fxp||[])(G[x.p]=G[x.p]||[]).push(x);const lost=[];
  const fl=(typeof CE!=='undefined'&&CE&&CE.map)||{};if(d.lv&&!Object.keys(fl).length){let n=0;for(const L of Object.keys(d.lv).map(Number).sort((a,b)=>a-b))(d.lv[L].f||[]).forEach((_,j)=>{fl[L+'.'+j]=n++})}
  const LB={d:'Description',h:'At higher levels',m:'Material',du:'Duration',r:'Range',ct:'Casting time',note:'Notes',eq:'Equipment',lang:'Languages',tl:'Proficiencies',sp:'Speed',prof:'Proficiencies'};
  for(const[p,xs]of Object.entries(G)){const q=p.split('.');let el=null;const mb=$('mb');
    if($('cform')&&/^(d|h|m)$/.test(p))el=$('cform').querySelector(`[name="${p}"]`);
    else if(q[0]==='t'&&q.length===3)el=mb.querySelector(`[data-${q[2]==='0'?'rbtn':'rbtt'}="${q[1]}"]`);
    else if(q[0]==='lv'&&q[2]==='f'&&fl[q[1]+'.'+q[3]]!=null)el=mb.querySelector(`[data-${q[4]==='0'?'cen':'cet'}="${fl[q[1]+'.'+q[3]]}"]`);
    else if(q[0]==='ch'&&q.length>=2)el=mb.querySelector(`[data-rbch="${q[1]}"]`);
    const txt=xs.map(x=>`read “${x.a}”, wrote “${x.b}”`).join(' · ');
    if(el)el.insertAdjacentHTML('afterend',`<p class="note fxn">Checker ${esc(txt)}</p>`);else lost.push(`${LB[q[0]]||(q[0]==='t'?'Trait':q[0]==='lv'?'Feature':q[0])}: ${txt}`)}
  if(lost.length)top.push('Checker changes: '+lost.join(' · '));
  const h=$('mb').querySelector('h3');if(h&&top.length)h.insertAdjacentHTML('afterend',`<p class="note" style="margin:4px 0 0">${esc(top.join(' · '))}</p>`)}

function capSplit(w){const W=WORDS.S;if(!W||W.has(w.toLowerCase()))return w;const ok=p=>W.has(p);const x=w.toLowerCase(),n=x.length,B=Array(n+1).fill(null);B[0]=[];for(let i=0;i<n;i++){if(!B[i])continue;for(let j=i+1;j<=Math.min(n,i+16);j++){const p=x.slice(i,j);if((p.length>1||p==='a')&&ok(p)&&(!B[j]||B[j].length>B[i].length+1))B[j]=[...B[i],p]}}return B[n]&&B[n].length>1?B[n].join(' ').toUpperCase():w}
function chkTextS(t){
  try{t=brkFix(t)}catch(e){}try{t=t.split('\n').map(l=>textFix(l)).join('\n')}catch(e){}
  {const W=WORDS.S||new Set(),ok=w=>W.has(w.toLowerCase());
   t=t.replace(/([a-z,;])[ \t]*\n(?:[ \t]*\n)+[ \t]*(?=[a-z])/g,'$1 ');
   t=t.replace(/\b([A-Za-z]{2,})[!|1](?=([.,;:!?)])|\s|$)/g,(m,w,p)=>{const f=!!p||!ok(w);return f&&ok(w+'t')?w+'t':f&&ok(w+'l')?w+'l':m});
   t=t.replace(/\b([a-z]{2,})\.([a-z]{3,})\b/g,(m,x,y)=>ok(x)&&ok(y)&&!/^(com|org|net|txt|pdf|e|g|i)$/.test(y)?x+'-'+y:m);
   const FX={lhe:'the',Lhe:'The',tbe:'the',Tbe:'The',ihe:'the',fram:'from',frorn:'from',wilh:'with',lhat:'that',lhis:'this',lhey:'they',lhem:'them',lheir:'their',lhere:'there',aud:'and',rnay:'may',rnore:'more',tirne:'time',arnong:'among',sarne:'same',frorn:'from',beiug:'being',wheu:'when',theu:'then'};
   t=t.replace(/\b[A-Za-z]+\b/g,w=>FX[w]||w);
   t=t.replace(/\bA[l1|I](?=\s*\d)/g,'At').replace(/\bA[l1|I]\s*(\d)/g,'At $1').replace(/\bi[l1|](?=\s+(?:is|was|has|can|does|will|takes?|ends?|hits?)\b|[.,;])/g,'it');
   t=t.replace(/\b(\d{1,2})[1l|I]h(?=leve|[^A-Za-z]|$)/g,'$1th').replace(/(\d(?:st|nd|rd|th))\s*leve[lI1|]\b/g,'$1 level').replace(/\b(an?|melee|weapon|spell|ranged|one|extra|opportunity|your|the|this|that)\s+a[tl1I]\s*[tl1I]ack/gi,'$1 attack').replace(/\bis bilby\b/g,'is hit by').replace(/\bbil by\b/g,'hit by').replace(/(\d(?:st|nd|rd|th))(level)\b/gi,'$1 $2');
   // misread letters (allack, Iighl, iJlusion, si/ence, Vou): try swaps at the suspect spots, fewest changes first, keep the first real word
   // glued capitals (SCHOOLOFENCHANTMENT): split into real words, fewest words wins
   t=t.replace(/\b[A-Z]{7,}\b/g,capSplit);
   const SUB={l:['t'],'1':['l','t','i'],'|':['l','t','i'],I:['l','t','i'],J:['l'],'/':['l'],'!':['l','t','i']};
   t=t.replace(/[A-Za-z1|/!]{3,}/g,w=>{if(/11|^1(st|nd|rd|th|d)/i.test(w)||!/[a-z]/.test(w)||/^[0-9|/!]/.test(w)&&!/^[1|]/.test(w)||ok(w))return w;const core=w.replace(/[!]+$/,'');if(core!==w&&ok(core))return w;
     const P=[];for(let i=0;i<w.length;i++){const o=(SUB[w[i]]||[]).slice();if(i===0&&w[0]==='V')o.push('Y');if(o.length)P.push([i,o])}if(!P.length||P.length>6)return w;
     let best=null;const go=(k,c,n)=>{if(best&&n>=best[1])return;if(k===P.length){if(n){const x=c.join('');if(ok(x))best=[x,n]}return}go(k+1,c,n);const[i,o]=P[k];for(const v of o){const c2=c.slice();c2[i]=v;go(k+1,c2,n+1)}};go(0,w.split(''),0);return best?best[0]:w});
   t=t.replace(/\blo(?= (?!and behold)[a-z]{2,})/g,'to').replace(/\bai(?=\s+\d|\s+(?:the|a|an|least|will|once)\b)/g,'at').replace(/\bStarling(?= (?:when|at|with|on|in)\b)/g,'Starting').replace(/\bstarling(?= (?:when|at|with|on|in)\b)/g,'starting')}
  t=t.replace(/\b(\d+)\s*fee[lt1]\b/gi,'$1 feet').replace(/(\d)(st|nd|rd|th)([-\s]?)[il1|]eve[il1|]\b/gi,(m,d,o,sp)=>d+o+(sp||'-')+'level').replace(/^(Casting Time:\s*)[Il|]\s+/im,'$11 ').replace(/\b[Il|] (action|bonus action|reaction|minute|hour|round)\b/g,'1 $1').replace(/\bup lo\b/g,'up to').replace(/\bac[l1]ion\b/gi,m=>m[0]==='A'?'Action':'action').replace(/([A-Za-z]{3,})\. (?=[a-z]{2,})/g,'$1, ').replace(/[ \t]{2,}/g,' ');
  return t}
async function chkText(t){try{await WORDS.load()}catch(e){}return chkTextS(t)}
function wdiff(t0,t){const a=t0.split(/\s+/).filter(Boolean),b=t.split(/\s+/).filter(Boolean);if(a.length*b.length>4e6)return[];const ch=[];{const n=a.length,m=b.length,L=Array.from({length:n+1},()=>new Uint16Array(m+1));for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)L[i][j]=a[i]===b[j]?L[i+1][j+1]+1:Math.max(L[i+1][j],L[i][j+1]);let i=0,j=0,ra=[],rb=[];const flush=()=>{if(ra.length||rb.length)ch.push([ra.join(' '),rb.join(' ')]);ra=[];rb=[]};while(i<n||j<m){if(i<n&&j<m&&a[i]===b[j]){flush();i++;j++}else if(j<m&&(i>=n||L[i][j+1]>=L[i+1][j]))rb.push(b[j++]);else ra.push(a[i++])}flush()}
  return ch}
async function pgCheck(id){const ta=$(id||'pgtx');if(!ta)return;const t0=ta.value;try{await WORDS.load()}catch(e){}let t=chkTextS(t0);const ch=wdiff(t0,t);
  ta.value=t;const brk=(t0.match(/\n/g)||[]).length-(t.match(/\n/g)||[]).length;const nid=id?id+'n':'pgchkn';let n=$(nid);if(!n){n=document.createElement('div');n.id=nid;n.className='note chkn';ta.insertAdjacentElement('afterend',n)}
  n.innerHTML='<button class="sm2 chknx" data-a="chknx" aria-label="Dismiss" title="Dismiss">✕</button>'+(ch.length||brk>0?[brk>0?`Joined ${brk} line break${brk>1?'s':''}.`:'',...ch.filter(c=>c[0]!==c[1]&&c[0].replace(/\s/g,'')!==c[1].replace(/\s/g,'')).slice(0,20).map(c=>`Checker read “${esc(c[0])}”, wrote “${esc(c[1])}”`)].filter(Boolean).join('<br>'):'Checker found nothing to fix.')}
function pgHere(n){if(!SCAN||!SCAN.pdf)return;n=n||1;const h=$('mb').querySelector('h3');if(h){if(!$('rimb')&&typeof rimHTML==='function')h.insertAdjacentHTML('afterend',rimHTML());if($('rimfx'))$('rimfx').hidden=false;h.insertAdjacentHTML('afterend',`<button class="sm2" style="margin-top:6px" data-a="pgtog" data-k="${n}" title="Show or hide this page of the PDF">Page ${n}</button>`)}if(!(IMP&&IMP.pgOff)&&!($('pgv')&&PGV&&PGV.p===n))pgOpen(n)}
// the entry being edited in the import review, if any
function scanCur(){const f=$('cform');if(f&&f.dataset.scani!=null)return{k:'spell',i:+f.dataset.scani};if($('rbn')&&RBE&&RBE._scanI!=null)return{k:RBE.k,i:RBE._scanI};if(CE&&CE.ctx&&CE.ctx.scan&&$('cen'))return{k:CE.ctx.scan[0],i:CE.ctx.scan[1]};return null}
function scanRe(){const c=scanCur();if(!c)return;const d=SCAN[c.k][c.i];if(d){chkHere(d);pgHere(d._pg)}}
// replace the open entry with what the boxed text says
function pgReplace(t){const c=scanCur();if(!c)return;
  if(c.k==='spell'){const f=$('cform'),cur=cfRead(f),p=parseSpell(t);if(!p.d&&!p.ct){toast('Could not read a spell from that text.',false);return}const m={...p,n:p.n&&p.n.length<40?p.n:cur.n};customForm(m.n,m,c.i);impOwn();scanRe();toast('Replaced with the selected text. Check each field.',false);return}
  if(c.k==='class'||c.k==='subclass'){const F=subParse(t,CE.d.n||'');if(!F.length&&!F.name&&!F.desc){toast('Could not find a name or any features in that text.',false);return}ceRead();const x=F.length?clsRe(CE.d,F):CE.d;if(F.name)x.n=F.name;if(F.desc)x.desc=F.desc;clsEdit(x,CE.ctx);impOwn();scanRe();toast('Replaced with the selected text. Check each feature.',false);return}
  if(c.k==='race'||c.k==='bg'){const cur=RBE,p=parseRB(t,cur.k);if(!p){toast('Could not find any traits in that text.',false);return}const keep={n:p.n&&p.n.length<40?p.n:cur.n,src:cur.src,k:cur.k,_scanI:cur._scanI,_pg:cur._pg,_off:cur._off};for(const q of Object.keys(cur))delete cur[q];Object.assign(cur,p,keep);rbEdit(cur);impOwn();scanRe();toast('Replaced with the selected text. Check each field.',false)}}
// add the boxed text as a new entry in the import
function pgNew(k,t){if(!SCAN)return;let d;if(k==='spell'){const p=parseSpell(t);if(!p.d&&!p.ct){toast('Could not read a spell from that text.',false);return}d={...p,k:'spell',lib:1,custom:1}}else{const p=parseRB(t,k);if(!p){toast('Could not find any traits in that text.',false);return}d={...p,k}}
  if(!d.n)d.n='New '+(k==='spell'?'spell':CATS[k].toLowerCase());d._pg=PGV&&PGV.p;(SCAN[k]=SCAN[k]||[]).push(d);scanEdit(k,SCAN[k].length-1)}
const CATS={race:'Race / species',bg:'Background',class:'Class',subclass:'Subclass'};
function catSel(k){return`<div class="rbr"><b>Category</b><select id="scancat" style="width:auto" aria-label="Category">${Object.entries(CATS).map(([v,l])=>`<option value="${v}"${v===k?' selected':''}>${l}</option>`).join('')}</select></div>`}
function scanEdit(kd,i){const d=SCAN[kd][i];if(kd==='spell'){customForm(d.n,d,i);impOwn();chkHere(d);pgHere(d._pg);return}if(kd==='class'||kd==='subclass'){clsEdit(d,{scan:[kd,i]});impOwn();chkHere(d);pgHere(d._pg);return}d._scanI=i;rbEdit(d);impOwn();chkHere(d);pgHere(d._pg)}
function scanMove(nk){if(!SCAN||!CATS[nk])return;let ok,i,x;
  if(CE&&CE.ctx&&CE.ctx.scan&&$('cen')){[ok,i]=CE.ctx.scan;x=ceRead();CE=null}else if(RBE&&RBE._scanI!=null&&$('rbn')){ok=RBE.k;i=RBE._scanI;x=rbRead();delete x._scanI;delete x.on}else return;
  if(ok===nk)return;const old=SCAN[ok][i],keep={_off:old._off,_pg:old._pg,src:x.src||old.src,n:x.n,v:0,custom:1};let y;
  const feats=o=>{const f=[];for(const L of Object.keys(o.lv||{}).map(Number).sort((a,b)=>a-b))for(const[n,t]of o.lv[L].f||[])f.push([n,t]);return f};
  const rbOf=o=>({ab:{},sk:[],tl:[],lang:[],note:[],t:feats(o),...(nk==='bg'?{eq:[],gp:0}:{})});
  const clsBase={hd:8,sv:[],prog:'none',ab:'',prep:'',subLv:0,subT:'',prof:''};
  if((ok==='race'||ok==='bg')&&(nk==='race'||nk==='bg'))y={...x,k:nk};
  else if(ok==='race'||ok==='bg'){const L=nk==='class'?1:3;const pr=[x.sk&&x.sk.length?'Skills: '+x.sk.join(', '):'',x.tl&&x.tl.length?'Tools: '+x.tl.join(', '):''].filter(Boolean).join('\n');y=nk==='class'?{k:'class',...clsBase,prof:pr,lv:{[L]:{f:(x.t||[]).slice()}}}:{k:'subclass',cls:'',lv:{[L]:{f:(x.t||[]).slice()}}}}
  else if(nk==='race'||nk==='bg')y={k:nk,...rbOf(x)};
  else if(nk==='subclass'){y={k:'subclass',cls:'',lv:{}};for(const L in x.lv||{})if((x.lv[L].f||[]).length)y.lv[L]={f:x.lv[L].f}}
  else{y={k:'class',...clsBase,lv:{}};for(const L in x.lv||{})if((x.lv[L].f||[]).length)y.lv[L]={f:x.lv[L].f}}
  Object.assign(y,keep);SCAN[ok].splice(i,1);(SCAN[nk]=SCAN[nk]||[]).push(y);scanEdit(nk,SCAN[nk].length-1);toast(`Moved to ${CATS[nk]}.`,false)}
document.addEventListener('change',e=>{if(e.target.id==='scancat')scanMove(e.target.value)});
function impOwn(){$('ov').dataset.imp='1';if(IMP){IMP.min=0;IMP.ask=0}impChip()}
window.__scanBook=async u8=>scanParas(await bookParas(u8));window.__bookParas=bookParas;window.__scanParas=scanParas;window.__SCAN=()=>SCAN;window.__parseRB=parseRB;

/* Book PDF → classes & subclasses */
// first pass over the whole book: find chapters and learn the heading style of each level (chapter > class title > subclass section > subclass > feature) from headings we can recognise, so the scanners know where each section starts and ends
const SECRX=/(archetypes|oaths|traditions|circles|domains|colleges|origins|patrons|schools|paths|conclaves|subclasses|disciplines|orders|bloodlines|specialists)$/i;
const HDRX=/\b(?:Hit|Ui[!t]|H[il1!]t)\s*(?:D[il1!]ce|Point Die)\s*:?\s*[1lI]?\s*d\s*[\dlIOoS]/i;
function hChapters(paras){const T=i=>paras[i].t.trim();const CHR=/^(?:chapter|appendix)\s+(?:\d+|[ivxlc]+|[a-z]|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b\s*[:.\-–—]?\s*(.*)$/i;
  const ch=[];paras.forEach((p,i)=>{if(!p.h||!CHR.test(T(i))||/\s:?\s?\d{1,3}$|\s\d{1,3}\s/.test(T(i)))return;const l=ch[ch.length-1];if(l&&paras[l.i].pn===p.pn)return;ch.push({i,t:T(i).match(CHR)[1]||T(i),pg:p.pn+1})});
  ch.forEach((c,k)=>{c.e=k+1<ch.length?ch[k+1].i:paras.length;for(let j=c.i+1;j<c.i+40&&j<c.e;j++){const q=paras[j];if(q.h&&q.pn===paras[c.i].pn&&Math.abs(q.z-paras[c.i].z)<1){c.t+=' '+T(j);break}}
    const t=c.t.toLowerCase(),n={class:0,race:0,bg:0,spell:0};for(let j=c.i;j<c.e;j++){const s=paras[j].t;if(HDRX.test(s))n.class+=3;if(paras[j].h&&/traits$/i.test(s))n.race++;if(/^Skill Proficiencies\s*:/i.test(s))n.bg++;if(/^Casting Time\s*:/i.test(s))n.spell++}
    c.k=/\bclass(es)?\b/.test(t)?'class':/\braces?\b|species|ancestr|lineage|peoples?\b|heritage|origins?\b/.test(t)?'race':/background/.test(t)?'bg':/\bspells\b/.test(t)?'spell':(Object.entries(n).sort((a,b)=>b[1]-a[1]).find(x=>x[1]>=3)||[''])[0]});
  // keep only chapters of a kind if the book has any of that kind; content before the first chapter counts as any kind
  ch.has=k=>ch.some(c=>c.k===k);ch.inK=(j,k)=>!ch.has(k)||j<ch[0].i||ch.some(c=>c.k===k&&j>=c.i&&j<c.e);ch.endOf=j=>{const c=ch.find(c=>j>=c.i&&j<c.e);return c?c.e:paras.length};return ch}
function hProfile(paras,an,CN,SKIP){const H=[];paras.forEach((p,i)=>{if(p.h)H.push(i)});const T=i=>paras[i].t.trim(),Z=i=>paras[i].z;
  const med=a=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)]};const mode=a=>{const c={};for(const x of a)c[x]=(c[x]||0)+1;return(Object.entries(c).sort((x,y)=>y[1]-x[1])[0]||[''])[0]};
  // font names only help when the PDF keeps them steady (scans name a new font on every page)
  const fonts=new Set(H.map(i=>paras[i].f||'')),pgs=new Set(H.map(i=>paras[i].pn));const fontOK=fonts.size>1&&fonts.size<=Math.max(12,pgs.size*0.25);const fam=i=>String(paras[i].f||'').replace(/^[A-Z]{6}\+/,'');
  const ch=hChapters(paras);const inCls=j=>ch.inK(j,'class');
  // class title style, learned from the class names we recognise
  const titled=a=>a.tz<99&&new RegExp('^(the )?'+reEsc(a.n)+'$','i').test(T(a.t));const tz=an.filter(a=>titled(a)&&inCls(a.t)).map(a=>a.t),zs=tz.map(Z);const classZ=med(zs);
  const tol=fontOK?0.6:Math.min(3,Math.max(1.5,zs.length>1?(Math.max(...zs)-Math.min(...zs))/2+0.5:1.5));const famC=fontOK?mode(tz.map(fam)):'';
  const isCT=j=>classZ!=null&&Math.abs(Z(j)-classZ)<=tol&&(!fontOK||fam(j)===famC);
  const S=new Set(tz);
  for(const j of H){if(S.has(j)||!inCls(j)||!isCT(j))continue;const t=T(j);if(SECRX.test(t)||SKIP.test(t)||/^(chapter|appendix|part)\b/i.test(t))continue;
    if(CN.has(t.toLowerCase().replace(/^the /,''))){S.add(j);continue}
    const nx=H.find(q=>q>j&&isCT(q));if(an.some(a=>a.i>j&&a.i<(nx??paras.length)&&!titled(a)&&a.i-j<200))S.add(j)}
  // a hit-dice line whose class title the PDF lost (PHB Monk): it starts a new class unless its block has no other hit-dice line; the block begins at its "Creating a Monk" run of intro headings
  for(const a of an){if(titled(a)||!inCls(a.i))continue;const s0=Math.max(-1,...[...S].filter(s=>s<=a.i));if(s0>=0&&!an.some(b=>b!==a&&b.i>=s0&&b.i<a.i))continue;
    let st=a.i,cz=null;const lo=Math.max(s0+1,a.i-150);for(let j=a.i-1;j>=lo;j--){if(!paras[j].h)continue;if(cz==null){if(new RegExp('^creating an? '+reEsc(a.n)+'$','i').test(T(j))){cz=Z(j);st=j}continue}if(Math.abs(Z(j)-cz)<=1)st=j;else break}S.add(st)}
  // a class title with no hit-dice line only starts a class in books whose classes mostly have one (PHB); in option books (Tasha's "Barbarian" section) it only ends the class before it
  // a class also ends at a heading naming another class at least as big as the class titles, or at any heading clearly bigger than them
  const cnm=j=>T(j).toLowerCase().replace(/[^a-z' -]/g,'').trim().replace(/^the /,'');const stops=classZ==null?[]:H.filter(j=>inCls(j)&&(CN.has(cnm(j))&&Z(j)>=classZ-tol||Z(j)>classZ+tol+0.5));
  const st=[...S].sort((x,y)=>x-y);const blocks=[];const bEnd=(s,k)=>{const sp=stops.find(j=>j>s);return Math.min(k+1<st.length?st[k+1]:paras.length,ch.endOf(s),sp??paras.length)};const hdOf=(s,k)=>{const e=bEnd(s,k);return an.find(x=>x.i>=s&&x.i<e)};
  const nHD=st.filter((s,k)=>hdOf(s,k)).length,full=nHD>=3&&nHD>=st.length*0.5;
  st.forEach((s,k)=>{let e=bEnd(s,k);const hd=an.find(x=>x.i>=s&&x.i<e);if(!hd&&!full)return;const tt=paras[s].h?titleCase(T(s).toLowerCase()):'';
    const K=Object.keys(CL).find(c=>c.toLowerCase()===tt.toLowerCase().replace(/^the /,''));const n=K||(hd?hd.n:tt);if(!n)return;
    blocks.push({i:hd?hd.i:s,hd:hd?hd.hd:K?CL[K][0]:8,n,t:s,tz:paras[s].h?Z(s):99,pend:e,noHD:!hd})});
  // subclass section in each class ("Sacred Oaths"): the biggest heading named like one; if a class has none, a heading as big as the other classes' sections
  for(const b of blocks){let best=-1;for(let j=b.i+1;j<b.pend;j++)if(paras[j].h&&SECRX.test(T(j))&&!SKIP.test(T(j))&&(best<0||Z(j)>Z(best)))best=j;b.sec=best}
  const secZ=med(blocks.filter(b=>b.sec>=0).map(b=>Z(b.sec)));
  for(const b of blocks)if(b.sec<0&&secZ!=null){let best=-1;for(let j=b.i+1;j<b.pend;j++)if(paras[j].h&&Z(j)>=secZ-tol&&!SKIP.test(T(j))&&!CN.has(T(j).toLowerCase())&&(best<0||Z(j)>Z(best)))best=j;b.sec=best}
  for(const b of blocks){b.secE=b.pend;if(b.sec<0)continue;const lim=Math.max(Z(b.sec),secZ!=null?secZ-0.5:0);for(let j=b.sec+1;j<b.pend;j++)if(paras[j].h&&Z(j)>=lim){b.secE=j;break}}
  // subclass name style = the first heading inside each section; feature style = the rest
  const first=[],rest=[];for(const b of blocks){if(b.sec<0)continue;let f=-1;for(let j=b.sec+1;j<b.secE;j++){if(!paras[j].h||/spells$/i.test(T(j)))continue;if(f<0){f=j;first.push(j)}else rest.push(j)}}
  const subZ=med(first.map(Z)),featZ=med(rest.map(Z));const subF=fontOK?mode(first.map(fam)):'',featF=fontOK?mode(rest.map(fam)):'';
  const byFont=fontOK&&subF&&subF!==featF,bySize=subZ!=null&&featZ!=null&&subZ-featZ>=0.8;const thr=bySize?(subZ+featZ)/2:null;
  const isSub=(j,b)=>{if(/spells$/i.test(T(j)))return false;if(byFont)return fam(j)===subF&&Math.abs(Z(j)-subZ)<=1.5;if(bySize)return Z(j)>=thr-0.01;let mx=0;for(let q=b.sec+1;q<b.secE;q++)if(paras[q].h&&!/spells$/i.test(T(q)))mx=Math.max(mx,Z(q));return Z(j)>=mx-1.2};
  const r1=x=>x==null?null:Math.round(x*10)/10;
  return{ch,blocks,isSub,fontOK,dbg:{chapters:ch.map(c=>({t:c.t,k:c.k,pg:c.pg})),classZ:r1(classZ),tol:r1(tol),secZ:r1(secZ),subZ:r1(subZ),featZ:r1(featZ),by:byFont?'font':bySize?'size':'biggest',fontOK}}}
// class table ("1st +2 Fighting Style, Second Wind"): rows in level order, used for feature levels and features whose heading the PDF lost
function clsTable(t){const o=['','1st','2nd','3rd'],ord=L=>L<4?o[L]:L+'th';const m=t.match(/\b1st\s*\+\s?2\b/);if(!m)return null;let pos=m.index;const rows={};let L=1;
  while(L<=20){const re=new RegExp('\\b'+ord(L)+'\\b','g');re.lastIndex=pos;const x=re.exec(t);if(!x||x.index-pos>700){if(L>1&&L<20){L++;continue}break}
    let nx=null;for(let k=L+1;k<=Math.min(20,L+3)&&nx==null;k++){const r2=new RegExp('\\b'+ord(k)+'\\b','g');r2.lastIndex=x.index+1;const y=r2.exec(t);if(y&&y.index-x.index<700)nx=y.index}
    rows[L]=t.slice(x.index+ord(L).length,nx==null?Math.min(t.length,x.index+160):nx).trim();pos=x.index+1;L++}
  return Object.keys(rows).length>=5?rows:null}
let HPROF=null;
function scanClasses(paras){const out={class:[],subclass:[]};const txt=(a,b)=>{const o=[];for(const p of paras.slice(a,b)){if(o.length&&!p.h&&(/^[a-z(]/.test(p.t)||/[a-z,;]$/.test(o[o.length-1])&&!/^[A-Z][\w' ]{0,30}[.:]/.test(p.t)))o[o.length-1]+=' '+p.t;else o.push(p.t)}return o.join('\n')};
  const nextH=i=>{let j=i+1;while(j<paras.length&&!paras[j].h)j++;return j};
  const LVR=/\b(?:at|starting at|beginning at|when you reach|by|from|once you reach|upon reaching|you reach)\s+(\d{1,2})(?:st|nd|rd|th)\s+level/i;
  const FEATL=/^(\d{1,2})(?:st|nd|rd|th)[- ]?level ([A-Za-z' -]+?) features?\b\.?\s*/i;const SUBX=/infusions?$|specialists$|spell list|options$|features?$|^optional/i;
  const tc=s=>s.replace(/\b\w/g,c=>c.toUpperCase());
  const AN={strength:'str',dexterity:'dex',constitution:'con',intelligence:'int',wisdom:'wis',charisma:'cha'};
  const used=new Set();const SECT=/^(feats|feat descriptions|(?:origin|general|fighting style|epic boon|racial) feats|magic items(?: a-z)?|adventuring gear|backgrounds|races|species|spells|spell descriptions)$/i;const SKIP=/^(hit points|proficiencies|equipment|(?:[\w' -]+ )?class features|quick build|starting equipment|multiclass|creating an?\b|core .* traits|becoming an?\b|optional class features|spell ?list|.* spell list)/i;
  const an=[];paras.forEach((p,i)=>{const m=p.t.match(/\b(?:Hit|Ui[!t]|H[il1!]t)\s*(?:D[il1!]ce|Point Die)\s*:?\s*[1lI]?\s*d\s*([\dlIOoS](?: ?[\dlIOoS]){0,2}?)\s*per\s+([A-Za-z][A-Za-z' -]*?)\s+lev/i);if(!m)return;let hd=parseInt(m[1].replace(/ /g,'').replace(/[lI]/g,'1').replace(/[Oo]/g,'0').replace(/S/g,'8'));if(![4,6,8,10,12].includes(hd))hd=8;if(!an.some(a=>a.n.toLowerCase()===m[2].trim().toLowerCase()))an.push({i,hd,n:tc(m[2].trim().toLowerCase())})});
  const CN=new Set([...Object.keys(CL),...an.map(a=>a.n),...((R.lib&&R.lib.class)||[]).map(d=>d.n)].map(x=>x.toLowerCase()));
  // title heading of each class = biggest heading in the 60 paragraphs before its hit-dice line; the class ends at the next heading that big
  for(const a of an){const lo=Math.max(0,a.i-150,an.indexOf(a)>0?an[an.indexOf(a)-1].i:0);let best=-1;for(let j=a.i-1;j>=lo;j--)if(paras[j].h&&new RegExp('^'+reEsc(a.n)+'$','i').test(paras[j].t.trim())){best=j;break}if(best<0)for(let j=a.i-1;j>=Math.max(lo,a.i-12);j--)if(paras[j].h&&/class features|core .* traits/i.test(paras[j].t)){best=j;break}a.t=best<0?a.i:best;a.tz=best<0?99:paras[best].z}
  // first pass: heading styles + chapters decide where each class starts and ends (setting impProf)
  const PF=ST('impProf')&&an.length?hProfile(paras,an,CN,SKIP):null;if(PF&&PF.blocks.length){an.length=0;an.push(...PF.blocks)}
  HPROF=PF?{...PF.dbg,classes:an.map(a=>({n:a.n,pg:paras[a.t].pn+1,to:a.pend<paras.length?paras[a.pend].pn+1:null,sec:a.sec>=0?paras[a.sec].t:null,secPg:a.sec>=0?paras[a.sec].pn+1:null,secEnd:a.secE<a.pend?paras[a.secE].t:null,noHD:!!a.noHD}))}:null;
  an.forEach((a,ai)=>{let end=a.pend!=null?a.pend:ai+1<an.length?an[ai+1].t:paras.length;if(a.pend==null)for(let j=a.i+1;j<end;j++)if(paras[j].h&&a.tz<99&&(paras[j].z>Math.max(a.tz,12)+1.5||paras[j].z>=a.tz-1.5&&CN.has(paras[j].t.trim().toLowerCase()))){end=j;break}
    {const hz=[];for(let j=a.i+1;j<end;j++)if(paras[j].h)hz.push(paras[j].z);hz.sort((x,y)=>x-y);const md=hz.length?hz[Math.floor(hz.length/2)]:99;
      for(let j=a.i+1;j<end;j++){const p=paras[j];if(p.h&&SECT.test(p.t.trim())&&(p.z>=a.tz-1.5||p.z>=md+2)){end=j;break}}}
    a.end=end;    const block=txt(a.i,end);
    const svm=block.match(/Saving Throws?(?: Proficiencies)?\s*:?\s*([A-Za-z ,]+?)(?:\n|$|\.|Skills)/i);const sv=svm?(svm[1].match(/strength|dexterity|constitution|intelligence|wisdom|charisma/gi)||[]).map(x=>AN[x.toLowerCase()]).slice(0,2):[];
    const prof=[];for(let j=a.i;j<Math.min(end,a.i+40);j++){const t=paras[j].t;const m=t.match(/^(Armor|Weapons|Tools|Skills|Armor Training|Weapon Proficiencies|Tool Proficiencies|Skill Proficiencies)\s*:\s*(.*)$/i);if(m){let v=m[2].trim();if(!v&&j+1<end&&!paras[j+1].h)v=paras[j+1].t.split(/\s+(?=[A-Z][a-z]+ [a-z]+ [a-z]+ )/)[0];prof.push(tc(m[1].toLowerCase())+': '+v.slice(0,160))}if(prof.length>=4)break}
    const abm=block.match(/(Strength|Dexterity|Constitution|Intelligence|Wisdom|Charisma) is your spellcasting ability/i);let prog='none';
    if(abm||/\bSpellcasting\b|Pact Magic/.test(block)){prog=/Pact Magic|Slot Level/i.test(block)?'pact':/1st\s+2nd\s+3rd\s+4th\s+5th\s+6th/i.test(block)?'full':/1st\s+2nd\s+3rd\s+4th\s+5th/i.test(block)?'half':/1st\s+2nd\s+3rd\s+4th/i.test(block)?'third':/half your \w+ level|half caster/i.test(block)?'half':'full'}
    const pm=block.match(/prepare[^.]{0,160}?(?:equal to|is) your \w+ modifier \+ (half )?your \w+ level/i);
    const C={k:'class',n:a.n,v:0,custom:1,hd:a.hd,sv,prog,ab:abm?AN[abm[1].toLowerCase()]:'',prep:pm?(pm[1]?'half':'full'):'',subLv:0,subT:'',prof:prof.join('\n'),lv:{},_pg:(paras[a.t]||paras[a.i]).pn+1};
    const zc={};for(let j=a.i;j<end;j++)if(!paras[j].h)zc[paras[j].z]=(zc[paras[j].z]||0)+1;const bz=+(Object.entries(zc).sort((x,y)=>y[1]-x[1])[0]||[10])[0];
    let fz=null,sfz=null,maxL=0,cur=C,last=null,pend=[],hh=a.i;const subs=[];
    const subNamed=n=>{n=fragFix(n);let s=subs.find(x=>x.n.toLowerCase().replace(/[^a-z]/g,'')===n.toLowerCase().replace(/[^a-z]/g,''));if(!s){s={k:'subclass',n,cls:a.n,v:0,custom:1,lv:{},_pg:paras[hh].pn+1};subs.push(s)}return s};
    const subNamedP=n=>{const s=subNamed(n);if(PF)s._pf=1;return s};const add=(o,L,n,t)=>{const F=(o.lv[L]=o.lv[L]||{f:[]}).f;const k=PF&&o!==C?F.findIndex(f=>f[0].toLowerCase()===String(n).toLowerCase()):-1;if(k>=0){if(t)F[k][1]=(F[k][1]?F[k][1]+'\n':'')+t;last={o,L,i:k};return}F.push([n,t]);last={o,L,i:F.length-1}};
    const app=t=>{if(last){const f=last.o.lv[last.L].f[last.i];f[1]=(f[1]?f[1]+'\n':'')+t}};
    // heading hierarchy: the class's subclass section ("Sacred Oaths", "Roguish Archetypes") is a heading clearly bigger than its feature headings; inside it, the biggest headings are subclasses and smaller ones their features
    let sec=-1;{const hz=[];for(let j=a.i;j<end;j++)if(paras[j].h)hz.push(paras[j].z);hz.sort((x,y)=>x-y);const fsz=hz.length?hz[Math.floor(hz.length/2)]:0;
      for(let j=a.i+1;j<end;j++){const p=paras[j];if(p.h&&p.z>=fsz+2&&/(archetypes|oaths|traditions|circles|domains|colleges|origins|patrons|schools|paths|conclaves|subclasses|disciplines|orders)$/i.test(p.t.trim()))sec=j}}
    if(PF)sec=a.sec!=null?a.sec:-1;if(sec>=end)sec=-1;
    const cend=sec>=0&&(PF||ST('impHier'))?sec:end;
    const nq=s=>String(s).toLowerCase().replace(/\([^)]*\)/g,'').replace(/[^a-z]+/g,' ').trim();const TB=PF?clsTable(txt(a.t,cend).replace(/\n/g,' ')):null;
    const tbL=n=>{if(!TB)return null;const k=nq(n);if(k.length<3)return null;for(const L in TB)if((' '+nq(TB[L])+' ').includes(' '+k+' '))return+L;return null};
    for(let h=a.i;h<cend;h++){const p=paras[h];if(!p.h)continue;hh=h;const e=Math.min(nextH(h),cend);let body=txt(h+1,e);let nm=p.t.trim();
      if(SKIP.test(nm)||new RegExp('^(the )?'+reEsc(a.n)+'s?( table)?$','i').test(nm)){continue}
      let L=null,sub=null;const lm=nm.match(/^Level\s+(\d{1,2})\s*:\s*(.+)$/i);const fl=body.match(FEATL);
      if(lm){L=+lm[1];nm=lm[2].trim()}else if(fl){L=+fl[1];body=body.slice(fl[0].length);if(!CN.has(fl[2].toLowerCase().trim()))sub=titleCase(fl[2].trim())}else{const m=body.slice(0,220).match(LVR);if(m)L=+m[1]}if(L==null&&TB)L=tbL(nm);
      nm=nm.replace(new RegExp('^'+reEsc(a.n)+'\\s+Subclass\\s*:\\s*','i'),'');
      if(L==null&&cur===C&&maxL<=1&&(fz==null||p.z>=fz-0.3))L=1;
      if(L==null||L<1||L>20){pend.push({nm,z:p.z,body});continue}
      if(fz==null&&p.z<bz-0.3){app(nm+'. '+body);continue}
      if(fz==null)fz=p.z;
      if(cur===C&&p.z<fz-0.3&&!(pend.some(x=>x.z>p.z+0.3)&&maxL&&L<maxL)){pend.push({nm,z:p.z,body});continue}
      for(let j=h;j<e;j++)used.add(j);
      if(sub){cur=subNamed(sub);pend=[];add(cur,L,nm,body);continue}
      const ffz=cur===C?fz:(sfz??p.z);
      if(cur!==C&&p.z>ffz+0.3&&p.z>=fz-0.3){cur=subNamed(nm);sfz=null;maxL=0;for(const x of pend)app(x.nm+'. '+x.body);pend=[];add(cur,L,'Bonus feature',body);maxL=L;continue}
      const bigP=pend.some(x=>cur===C?(x.z>p.z+0.3||x.z>=fz-0.3):x.z>(sfz??p.z)+0.3);
      if(bigP&&maxL&&L<maxL){const th=cur===C?(p.z<fz-0.3?p.z+0.3:fz-0.3):(sfz??p.z)+0.3;let bi=-1;for(let k=pend.length-1;k>=0;k--)if(pend[k].z>=th){bi=k;break}if(bi<0)bi=pend.length-1;
        for(const x of pend.slice(0,bi))app(x.nm+'. '+x.body);cur=subNamed(pend[bi].nm);if(!cur.desc&&pend[bi].body&&!LVR.test(pend[bi].body.slice(0,220)))cur.desc=pend[bi].body.trim();sfz=/spells$/i.test(nm)?null:p.z;maxL=0;last=null;for(const x of pend.slice(bi+1))add(cur,L,x.nm,x.body)}
      else if(cur===C&&maxL&&L<maxL&&p.z>fz+0.3){cur=subNamed(nm);sfz=null;maxL=0;last=null;for(const x of pend)app(x.nm+'. '+x.body);pend=[];add(cur,L,'Bonus feature',body);maxL=L;continue}
      else for(const x of pend){if(x.z>=(cur===C?fz:(sfz??x.z))-0.3&&last)add(cur,last.L,x.nm,x.body);else app(x.nm+'. '+x.body)}
      if(cur!==C&&sfz==null&&!/spells$/i.test(nm))sfz=p.z;
      pend=[];add(cur,L,nm,body);maxL=Math.max(maxL,L);
      if(/^ability score improvement/i.test(nm)){const ag=body.match(/and again at ([^.]+?) level/i);if(ag)for(const m of ag[1].matchAll(/(\d{1,2})(?:st|nd|rd|th)/g)){const l=+m[1];if(l>L&&l<=20)((cur.lv[l]=cur.lv[l]||{f:[]}).f).push([nm,body])}}
      if(cur===C&&!C.subLv&&/choose|choice/i.test(body)&&/grants? you (?:a )?features?|subclass|archetype|tradition|specialist|following options/i.test(body)&&L<=3){C.subLv=L;C.subT=nm}}
    for(const x of pend)app(x.nm+'. '+x.body);
    if(cend<end){for(const sb of subs.splice(0))for(const L in sb.lv)for(const f of sb.lv[L].f)((C.lv[L]=C.lv[L]||{f:[]}).f).push(f);
      // subclass features with no level phrase default to the level of the class feature named like the section ("Sacred Oaths" → Sacred Oath, 3rd)
      const sE=Math.min(PF&&a.secE!=null?a.secE:end,end);let L0=3;if(PF){const k=nq(paras[cend].t).replace(/s$/,'');let f0=null;for(const L in C.lv)if(C.lv[L].f.some(f=>nq(f[0])===k)){f0=+L;break}L0=f0||C.subLv||tbL(k)||3}
      const H=[];for(let j=cend+1;j<sE;j++)if(paras[j].h)H.push(j);const SZ=Math.max(0,...H.filter(j=>!/spells$|^breaking/i.test(paras[j].t.trim())).map(j=>paras[j].z));
      let cs=null,lastL=L0,inDesc=false;
      // books that tag each subclass feature ("3rd-level Alchemist feature") name the subclass from that line instead of heading size
      let fm=0;if(PF)for(let j=cend+1;j<sE;j++){const x=!paras[j].h&&paras[j].t.match(FEATL);if(x&&!CN.has(x[2].toLowerCase().trim()))fm++}const FM=fm>=2;let pd=null;
      // 2024 style "Lamplighter Subclass: Order of Embers": the section heading is the subclass, every heading inside is a feature
      const one=PF&&paras[cend].t.match(/\bsubclass\s*:\s*(.+)$/i);if(one){hh=cend;cs=subNamedP(titleCase(one[1].trim().toLowerCase()));inDesc=true}
      for(let j=cend+1;j<sE;j++){const p=paras[j];
        if(p.h&&FM){const nm=p.t.trim(),e=Math.min(nextH(j),sE),body=txt(j+1,e),fl=body.match(FEATL);
          if(fl&&!CN.has(fl[2].toLowerCase().trim())){const sn=titleCase(fragFix(fl[2].trim()).toLowerCase());if(!cs||cs.n.toLowerCase()!==sn.toLowerCase())hh=j;cs=subNamedP(sn);if(pd&&pd.t&&!cs.desc)cs.desc=pd.t.trim();pd=null;inDesc=false;lastL=Math.min(20,Math.max(1,+fl[1]));add(cs,lastL,nm,body.slice(fl[0].length));for(let q=j;q<e;q++)used.add(q);j=e-1;continue}
          if(PF.isSub(j,a)){pd={n:nm,t:''};inDesc=true;continue}
          if(!cs)continue;inDesc=false;const m=body.slice(0,220).match(LVR);if(m)lastL=Math.min(20,Math.max(1,+m[1]));add(cs,lastL,nm,body);for(let q=j;q<e;q++)used.add(q);j=e-1;continue}
        if(FM){if(inDesc&&pd)pd.t+=' '+p.t;continue}
        if(p.h){let nm=p.t.trim();const lv=PF&&nm.match(/^Level\s+(\d{1,2})\s*:\s*(.+)$/i);if(lv){nm=lv[2].trim();lastL=Math.min(20,Math.max(1,+lv[1]))}if(!one&&!lv&&(PF?PF.isSub(j,a):p.z>=SZ-1.2&&!/spells$/i.test(nm))){hh=j;cs=subNamedP(titleCase(nm.toLowerCase()));lastL=L0;inDesc=true;continue}
          // "War Domain Spells" inside Trickery Domain: the subclass heading was lost, its spell list names it
          if(PF&&cs){const sm=nm.match(/^(.+?)\s+spells$/i);if(sm){const x=sm[1].trim(),w=x.split(/\s+/),cw=cs.n.split(/\s+/),sq=s=>s.toLowerCase().replace(/[^a-z]/g,'');if(w.length>1&&!sq(cs.n).includes(sq(x))&&!sq(x).includes(sq(cs.n))&&(w[w.length-1].toLowerCase()===cw[cw.length-1].toLowerCase()||w[0].toLowerCase()===cw[0].toLowerCase())){hh=j;cs=subNamedP(titleCase(x.toLowerCase()));lastL=L0}}}
          if(!cs)continue;inDesc=false;const e=Math.min(nextH(j),sE);const body=txt(j+1,e);const m=lv?null:body.slice(0,220).match(LVR)||body.slice(0,160).match(/\b(\d{1,2})(?:st|nd|rd|th)[\s-]*le[vy][ec]/i);if(m)lastL=Math.min(20,Math.max(1,+m[1]));add(cs,lastL,nm,body);for(let q=j;q<e;q++)used.add(q);j=e-1;continue}
        if(cs&&inDesc)cs.desc=(cs.desc?cs.desc+' ':'')+p.t}
      // after the subclass section (Warlock "Eldritch Invocations"): option lists for a class feature of the same name
      if(PF&&sE<end){const k=nq(paras[sE].t);let tf=null;for(const L in C.lv)for(const f of C.lv[L].f)if(nq(f[0])===k)tf=f;if(tf){const o=[];let j=sE+1;const i0=nextH(sE);if(i0>j)o.push(txt(j,Math.min(i0,end)));for(j=i0;j<end;j=nextH(j)){if(!paras[j].h)break;o.push(paras[j].t.trim()+'. '+txt(j+1,Math.min(nextH(j),end)))}tf[1]=(tf[1]?tf[1]+'\n':'')+o.filter(Boolean).join('\n')}}}
    // features the class table lists but whose heading the PDF lost
    if(TB){const hv=[];for(const L in C.lv)for(const f of C.lv[L].f)hv.push(nq(f[0]));for(let j=a.t;j<cend;j++)if(paras[j].h)hv.push(nq(paras[j].t));const miss=[];
      for(const L in TB){const r=TB[L].replace(/^\+\s?\d\s*/,'').replace(/\([^)]*\)/g,'');if(/\d/.test(r))continue;for(let c of r.split(/,|\.\s|\s+and\s+/)){c=c.trim().replace(/\s+/g,' ').replace(/[.]$/,'');const k=nq(c),asi=/^ability s\w*\s?\w* ?improvement$/.test(k);if(!/^[A-Z][A-Za-z'’ :-]+$/.test(c)||k.length<3||c.split(' ').length>5||c.split(' ').some(w=>/^[a-z]/.test(w)&&!/^(of|the|and|on|in|a|an|to|with|from|for|by)$/.test(w))||!asi&&/\b(feature|improvements?)$/i.test(c))continue;if(hv.some(h=>h===k||h.length>3&&(h.includes(k)||k.includes(h))||Math.abs(h.length-k.length)<=2&&lev(h,k)<=Math.max(1,Math.floor(k.length/6))))continue;if(!asi&&miss.some(m=>nq(m[0])===k))continue;miss.push([asi?'Ability Score Improvement':c,+L])}}
      for(const[c,L]of miss)((C.lv[L]=C.lv[L]||{f:[]}).f).push([c,'']);if(miss.length)C._miss=[...new Set(miss.map(m=>m[0]))]}
    for(let j=a.i;j<end;j++)used.add(j);
    {const K=Object.keys(CL).find(k=>k.toLowerCase()===a.n.toLowerCase());if(K){const c=CL[K];C.hd=c[0];C.sv=c[1].slice();C.prog=c[2];C.ab=c[2]==='none'?'':c[3]}}
    if(Object.keys(C.lv).length)out.class.push(C);out.subclass.push(...subs.filter(s=>Object.keys(s.lv).length&&!SUBX.test(s.n)))});
  // subclasses printed outside a class chapter (Tasha's / Xanathar's style): "<heading>" + "3rd-level Path of the Beast feature"
  const loose=new Map();
  paras.forEach((p,i)=>{if(used.has(i)||p.h)return;const m=p.t.match(FEATL);if(!m)return;const sn=fragFix(m[2].trim());if(CN.has(sn.toLowerCase())||/^(class|subclass)$/i.test(sn)||SUBX.test(sn))return;
    let h=i-1;while(h>=0&&!paras[h].h&&i-h<3)h--;if(h<0||!paras[h].h)return;const e=nextH(i);const name=fragFix(paras[h].t.trim()),key=sn.toLowerCase().replace(/[^a-z]/g,'');
    if(!loose.has(key)){let cls='';for(let j=h;j>=Math.max(0,h-400);j--){if(paras[j].h&&CN.has(paras[j].t.trim().toLowerCase())){cls=tc(paras[j].t.trim().toLowerCase());break}const cm=paras[j].t.match(/^(?:At|When you reach) \d+\w* level, an? (\w+) gains/i);if(cm&&CN.has(cm[1].toLowerCase())){cls=tc(cm[1]);break}}
      loose.set(key,{k:'subclass',n:titleCase(sn),cls,v:0,custom:1,lv:{},_pg:paras[h].pn+1})}
    const s=loose.get(key),L=+m[1];if(L<1||L>20)return;(s.lv[L]=s.lv[L]||{f:[]}).f.push([name,[p.t.slice(m[0].length),txt(i+1,e)].filter(Boolean).join('\n')])});
  for(const s of loose.values())if(!out.subclass.some(x=>x.n.toLowerCase().replace(/[^a-z]/g,'')===s.n.toLowerCase().replace(/[^a-z]/g,'')))out.subclass.push(s);
  for(const s of out.subclass)for(const L in s.lv)for(const[n,t]of s.lv[L].f)if(/spells$/i.test(n)){for(const m of(t||'').matchAll(/(\d{1,2})(?:st|nd|rd|th)\s+(?:level\s+)?([A-Za-z][A-Za-z' ,]+?)(?=\s+\d{1,2}(?:st|nd|rd|th)\b|\n|$)/g)){const l=+m[1];if(l<1||l>20)continue;const ns=m[2].split(/,\s*|\s+and\s+/).map(z=>tc(z.trim())).filter(z=>z&&z.length>2&&z.length<30);if(ns.length)(s.lv[l]=s.lv[l]||{f:[]}).sp=[...(s.lv[l].sp||[]),...ns]}}
  out._cr=an.map(a=>[Math.min(a.t,a.i),a.end!=null?a.end:a.i+1]);return out}


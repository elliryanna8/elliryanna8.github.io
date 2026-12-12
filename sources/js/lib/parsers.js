/* Pure text parsers for the character-sheet importer.
 * Load this file before the application script in a browser, or require it in Node tests.
 */
(() => {
const AB = ['str','dex','con','int','wis','cha'];
const SK = ['Acrobatics','Animal Handling','Arcana','Athletics','Deception','History','Insight','Intimidation','Investigation','Medicine','Nature','Perception','Performance','Persuasion','Religion','Sleight of Hand','Stealth','Survival'].map(n => [n]);
const SCHOOLS = ['Abjuration','Conjuration','Divination','Enchantment','Evocation','Illusion','Necromancy','Transmutation'];
const DTYPES = ['acid','bludgeoning','cold','fire','force','lightning','necrotic','piercing','poison','psychic','radiant','slashing','thunder'];
const ABW={strength:'str',dexterity:'dex',constitution:'con',intelligence:'int',wisdom:'wis',charisma:'cha',str:'str',dex:'dex',con:'con',int:'int',wis:'wis',cha:'cha'};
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
function parseSpell(txt){const T=txt.replace(/\r/g,'').replace(/[‐-–—]/g,'-').trim();const L=T.split('\n').map(x=>x.trim()).filter(Boolean);
  const FIELD=/^(casting time|range|components?|duration|level|school|classes?|source)\b\s*:/i;
  const c={n:'',l:1,sc:'Evocation',ct:'1 action',r:'',c:'',m:'',du:'Instantaneous',co:0,ri:0,d:'',h:'',rolls:[],custom:1};
  let i=0;if(L[0]&&!FIELD.test(L[0])&&!/level|cantrip/i.test(L[0]))c.n=L[i++].replace(/[*#_]/g,'').trim();
  const fld=k=>{const x=L.find(l=>new RegExp('^'+k+'\\s*:','i').test(l));return x?x.replace(/^[^:]*:\s*/,'').trim():''};
  // Spell headers can be separated from the casting fields by page furniture or
  // extra layout lines. Read the whole header, stopping at the first real field,
  // instead of assuming its metadata is among the first eight extracted lines.
  const fieldStart=L.findIndex(l=>/^(casting time|range|components?|duration)\b\s*:/i.test(l));
  const meta=L.slice(0,fieldStart<0?Math.min(L.length,24):fieldStart);
  const head=meta.join(' \n '), schoolName=t=>SCHOOLS.find(s=>s.toLowerCase()===String(t||'').trim().toLowerCase());
  let m=head.match(/(\d+)\s*(?:st|nd|rd|th)[- ]*level\s+([A-Za-z]+)/i)||head.match(/level\s*(\d+)\s+([A-Za-z]+)/i);
  if(m){c.l=+m[1];if(schoolName(m[2]))c.sc=schoolName(m[2])}
  else if(/\bcantrips?\b/i.test(head))c.l=0;
  const labeledSchool=fld('school');
  const foundSchool=schoolName(labeledSchool)||schoolName((head.match(/\b(abjuration|conjuration|divination|enchantment|evocation|illusion|necromancy|transmutation)\b/i)||[])[1]);
  if(foundSchool)c.sc=foundSchool;
  const labeledLevel=fld('level');
  if(labeledLevel){const lm=labeledLevel.match(/\b(\d+)\s*(?:st|nd|rd|th)\b|\b(\d+)\b/i);if(lm)c.l=+(lm[1]||lm[2]);else if(/cantrip/i.test(labeledLevel))c.l=0}
  if(/\britual\b/i.test(head+' '+fld('casting time')))c.ri=1;
  let v=fld('casting time');if(v)c.ct=v.replace(/\s*\(?ritual\)?/i,'').replace(/^(\d+) (action|bonus action|reaction|minute|hour)s?\b/i,(a,n,u)=>`${n} ${u.toLowerCase()}${+n>1&&/minute|hour/i.test(u)?'s':''}`).replace(/^action$/i,'1 action').replace(/^bonus action$/i,'1 bonus action');
  v=fld('range');if(v){const a=v.match(/\((\d+)[- ]?(?:foot|feet|ft\.?)[- ]?(?:radius\s+)?(cone|cube|cylinder|emanation|line|sphere)\)/i);if(a){c.ae=`${a[1]}-ft ${a[2].toLowerCase()}`;v=v.replace(a[0],'').trim()}c.r=v.replace(/\bft\.?$/,'feet')}
  v=fld('components?');if(v){const mm=v.match(/\(([^)]*)\)/);if(mm){c.m=mm[1].trim();v=v.replace(mm[0],'')}c.c=['V','S','M'].filter(x=>new RegExp('\\b'+x+'\\b').test(v.toUpperCase())).join('')}
  v=fld('duration');if(v){const cm=v.match(/^\s*conc\w{5,11}[,.;:]?\s*(?:up\s*to\s*)?(.*)/i);if(cm){c.co=1;c.du='Up to '+cm[1].trim()}else c.du=v.replace(/^./,x=>x.toUpperCase())}
  let last=-1;L.forEach((l,j)=>{if(FIELD.test(l))last=j});const body=L.slice(Math.max(i,last+1)).filter(l=>!(/level|cantrip/i.test(l)&&l.length<60&&/^(\d|level|\w+ cantrip)/i.test(l)));
  const hi=body.findIndex(l=>/^(\*+|_+)?\s*(at higher levels|using a higher-level spell slot|cantrip upgrade)/i.test(l));
  c.d=(hi<0?body:body.slice(0,hi)).join('\n\n');c.h=hi<0?'':body.slice(hi).join(' ').replace(/^[*_\s]*(at higher levels|using a higher-level spell slot|cantrip upgrade)[.:*_\s]*/i,'');
  const all=c.d+' '+c.h;if(!c.n){const nm=L[0]||'';c.n=nm.slice(0,40)}
  if((m=c.d.match(/\b(ranged|melee) spell attack/i)))c.at=m[1].toLowerCase();
  if((m=c.d.match(/\b(strength|dexterity|constitution|intelligence|wisdom|charisma) saving throw/i))){c.dc=m[1].slice(0,3).toUpperCase();c.ds=/half as much|half damage|half the damage/i.test(c.d)?'half':'none'}
  if(!c.ae&&(m=c.d.match(/(\d+)-foot[- ](?:radius\s+)?(cone|cube|cylinder|emanation|line|sphere)/i)))c.ae=`${m[1]}-ft ${m[2].toLowerCase()}`;
  const seen=new Set(),DT=DTYPES.join('|');
  const re=new RegExp(`(\\d+)d(\\d+)(\\s*\\+\\s*your spellcasting ability modifier)?\\s+(${DT})\\s+damage`,'gi');
  for(const s of c.d.split(/(?<=[.!?])\s+/)){let r;re.lastIndex=0;while((r=re.exec(s))){const key=r[4].toLowerCase()+r[1]+'d'+r[2];if(seen.has(key))continue;seen.add(key);const lab=/on a hit/i.test(s)?'on a hit':/failed save|fail(s)? the save|on a failed|saving throw or take/i.test(s)?'on a failed save':/start of|end of|each of your turns|later turn/i.test(s)?'later turns':'';c.rolls.push({type:r[4].toLowerCase(),n:+r[1],die:+r[2],bonus:0,mod:!!r[3],lab,un:0,ud:+r[2]})}}
  if((m=c.d.match(/regains?\s+(?:a number of\s+)?hit points\s+(?:equal to\s+)?(\d+)d(\d+)(\s*\+\s*your spellcasting ability modifier)?/i)))c.rolls.push({type:'healing',n:+m[1],die:+m[2],bonus:0,mod:!!m[3],lab:'',un:0,ud:+m[2]});
  const up=new RegExp(`(?:(${DT}) damage|damage|healing|hit points)[^.]*?increases? by (\\d+)d(\\d+)`,'gi');let u;
  while((u=up.exec(c.h))){const t=(u[1]||'').toLowerCase();const r=c.rolls.find(r=>!r.un&&(t?r.type===t:true)&&(/healing|hit points/i.test(u[0])?r.type==='healing':true))||c.rolls.find(r=>!r.un);if(r){r.un=+u[2];r.ud=+u[3]}}
  if(c.l===0)for(const r of c.rolls)if(!r.un&&/increases by|when you reach (character )?level/i.test(all)){r.un=1;r.ud=r.die}
  return c}
function parseRB(txt,kind){let T=txt.replace(/\r/g,'').replace(/[‘’]/g,"'").replace(/\*\*|__/g,'').trim();if(!T)return null;const d={ab:{},sk:[],tl:[],lang:[],eq:[],gp:0,note:[],t:[]};let cur=null,got=0;if(kind==='bg'){const cp=chParse(T);T=cp.rest;if(cp.ch){d.ch=cp.ch;got++}}
  const lines=T.split('\n').map(x=>x.trim()).filter(Boolean);const ABR='(strength|dexterity|constitution|intelligence|wisdom|charisma|str|dex|con|int|wis|cha)';
  if(lines[0]&&lines[0].length<50&&!/[.:]/.test(lines[0])){d.n=lines.shift();got++}
  const skills=t=>SK.map(x=>x[0]).filter(n=>new RegExp('\\b'+n+'\\b','i').test(t));
  for(const l of lines){const m=l.match(/^([A-Z][\w' ()\-]{1,40}?)\s*[.:]\s+(.*)$/);const h=m?m[1].trim():'',body=m?m[2]:l,hl=h.toLowerCase();
    if(/ability score (increase|s)/.test(hl)){got++;const all=body.match(/each increases? by (\d)/i);if(all)AB.forEach(a=>d.ab[a]=+all[1]);
      for(const x of body.matchAll(new RegExp(ABR+'\\s*(?:score\\s*)?(?:increases?\\s*)?(?:by\\s*|\\+\\s*)(\\d)','gi')))d.ab[ABW[x[1].toLowerCase()]]=+x[2];
      for(const x of body.matchAll(new RegExp('\\+\\s*(\\d)\\s*(?:to\\s*)?(?:your\\s*)?'+ABR+'\\b','gi')))d.ab[ABW[x[2].toLowerCase()]]=+x[1];
      if(!Object.keys(d.ab).length){const ab=[...body.matchAll(new RegExp('\\b'+ABR+'\\b','gi'))].map(x=>ABW[x[1].toLowerCase()]);if(ab.length)d.abc=[...new Set(ab)];else d.note.push('Ability scores: '+body)}
      cur=null;continue}
    if(hl==='speed'){const n=body.match(/(\d+)\s*(?:feet|ft)/i)||body.match(/(\d+)/);if(n){d.sp=+n[1];got++}cur=null;continue}
    if(hl==='size')d.szd=body;if(hl==='size'||hl==='creature type'){d.note.push(`${h}: ${body}`);cur=null;continue}
    if(hl==='age')d.age=body;if(hl==='age'||hl==='alignment'){cur=null;continue}
    if(/^languages?$/.test(hl)){got++;const w=body.match(/(?:speak, read, and write|know)\s+(.*?)(?:\.|$)/i);d.lang=(w?w[1]:body).replace(/\band\b/g,',').split(',').map(x=>x.trim().replace(/\.$/,'')).filter(Boolean);cur=null;continue}
    if(/^skill proficienc/.test(hl)){d.sk=skills(body);got++;cur=null;continue}
    if(/^(tool|weapon|armor) proficienc/.test(hl)){d.tl.push(...body.split(/,\s*/).map(x=>x.trim().replace(/\.$/,'')).filter(Boolean));got++;cur=null;continue}
    if(/^equipment/.test(hl)){got++;let b=body.replace(/^choose a or b:\s*/i,'');const ab2=b.match(/\(A\)\s*(.*?);\s*or\s*\(B\)\s*(.*)$/i);if(ab2){b=ab2[1];d.note.push('Or instead: '+ab2[2])}
      for(const p of b.split(/,\s*(?![^()]*\))/)){const g=p.match(/^(?:and\s+)?(?:a belt pouch containing\s+)?(\d+)\s*gp\.?$/i);if(g)d.gp+=+g[1];else if(p.trim())d.eq.push(p.trim().replace(/^and\s+/,'').replace(/^(a|an|the)\s+/i,'').replace(/\.$/,'').replace(/^./,x=>x.toUpperCase()))}cur=null;continue}
    if(/^(feature|feat)$/.test(hl)||/^feature:/i.test(l)){const nm=body.split(/[.:]/)[0].trim();cur=[nm,body.slice(nm.length).replace(/^[.:]\s*/,'')];d.t.push(cur);got++;continue}
    if(m&&h.split(' ').length<=6&&/^[A-Z]/.test(h)){if(!d.sk.length){const sm=body.match(/proficiency in the ([\w ]+?) skill/i);if(sm)d.sk=skills(sm[1])}cur=[h,body];d.t.push(cur);got++;continue}
    if(cur)cur[1]+=(cur[1]?'\n':'')+l;else d.note.push(l)}
  if(got){const D=[];while(d.note.length&&/[.!?"”]$/.test(d.note[0])&&d.note[0].split(/\s+/).length>=3)D.push(d.note.shift());d.note=d.note.filter(x=>!/\b(traits|features)$/i.test(x));if(D.length)d.desc=D.join(' ')}
  return got?d:null}
function subParse(t,name){const L=t.replace(/\r/g,'').split('\n').map(x=>x.trim());const F=[];let cur=null,last=3;const nm=s=>s.toLowerCase().replace(/[^a-z]/g,'');
  const tc=s=>(s=/^[A-Z]{7,}$/.test(s)&&typeof capSplit==='function'?capSplit(s):s)===s.toUpperCase()?s.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/\b(Of|The|And|A|An|To|In|On)\b/g,(w,_,o)=>o?w.toLowerCase():w):s;
  const head=(l,nx)=>l&&l.length<=40&&!/[.,;:!?]$/.test(l)&&/^[A-Z]/.test(l)&&!/^(At|When|Starting|Beginning|You|Your|If|The|This|Once|As)\b/.test(l)&&l.split(/\s+/).length<=6&&!!nx;
  L.forEach((l,j)=>{if(!l)return;if(head(l,L.slice(j+1).find(Boolean))){if(!F.length&&!cur&&!F.name&&(nm(l)===nm(name)||/^(way|college|circle|domain|oath|path|school|tradition|archetype|patron|origin|conclave|order|the)|\b(of|the)\b/i.test(l))){F.name=tc(l);return}if(/tradition|features?$/i.test(l)&&!cur&&!F.length){cur=null;return}cur={n:tc(l),t:''};F.push(cur);return}if(cur)cur.t+=(cur.t?' ':'')+l;else if(F.name||!F.length)F.desc=(F.desc?F.desc+' ':'')+l});
  for(const f of F){f.t=f.t.replace(/\s+/g,' ').trim();const m=f.t.match(/\b(?:at|starting at|beginning at|when you reach|by)\s+(\d{1,2})(?:st|nd|rd|th)[\s-]*level\b/i)||f.t.match(/^(\d{1,2})(?:st|nd|rd|th)[\s-]*level\b/i);if(m)last=Math.min(20,+m[1]);f.L=last}
  const o=F.filter(f=>f.t);o.name=F.name;if(F.desc)o.desc=F.desc.replace(/\s+/g,' ').trim();return o}

const parsers = { parseRB, parseSpell, subParse };
if (typeof module !== 'undefined' && module.exports) module.exports = parsers;
if (typeof globalThis !== 'undefined') Object.assign(globalThis, parsers);
})();

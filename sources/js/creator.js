/* Character Creator wizard: loaded on demand by ccOpen() in js/sheet/library.js. Uses the sheet scripts' globals. */
const CCS=['Scores','Race','Class','Background','Skills','Equipment','Bio','Spells','Summary'];
const CCA=['str','dex','con','int','wis','cha'],CCN={str:'Strength',dex:'Dexterity',con:'Constitution',int:'Intelligence',wis:'Wisdom',cha:'Charisma'};
const CCPB={8:0,9:1,10:2,11:3,12:4,13:5,14:7,15:9},CCARR=[15,14,13,12,10,8];
const CCAL=['Lawful good','Neutral good','Chaotic good','Lawful neutral','Neutral','Chaotic neutral','Lawful evil','Neutral evil','Chaotic evil'];
let CC=null,CCD=null;
const ccTT=(l,t)=>t?`<span class="cctt" data-tip="raw" data-tt="${esc(t)}">${esc(l)}</span>`:esc(l);
const CCAD={str:'Physical power: melee attacks, Athletics, carrying.',dex:'Agility and reflexes: AC, initiative, ranged and finesse attacks, Acrobatics, Stealth.',con:'Health and stamina: hit points and concentration.',int:'Memory and reasoning: Arcana, History, Investigation. Wizards cast with it.',wis:'Awareness and insight: Perception, Insight. Clerics, druids and rangers cast with it.',cha:'Force of personality: Persuasion, Deception. Bards, sorcerers, warlocks and paladins cast with it.'};
const CCMD={arr:'Six fixed scores (15, 14, 13, 12, 10, 8) to place where you like.',pb:'Buy each score from 8 to 15 with 27 points. Higher scores cost more.',roll:'Roll 4d6 six times, drop the lowest die each time. Can be higher or lower than the array.',man:'Type in scores your DM gave you or that you rolled elsewhere.'};
const CCPRI={Barbarian:'str con dex wis cha int',Bard:'cha dex con wis int str',Cleric:'wis con str dex cha int',Druid:'wis con dex int cha str',Fighter:'str con dex wis int cha',Monk:'dex wis con str int cha',Paladin:'str cha con wis dex int',Ranger:'dex wis con str int cha',Rogue:'dex con wis cha int str',Sorcerer:'cha con dex wis int str',Warlock:'cha con dex wis int str',Wizard:'int con dex wis cha str',Artificer:'int con dex wis str cha'};
function ccPri(c){if(CCPRI[c])return CCPRI[c].split(' ');const m=myCls(c),f=[(m&&m.ab)||'str',...((m&&m.sv)||[]),'con','dex','wis','int','cha','str'];return[...new Set(f.filter(a=>CCA.includes(a)))]}
function ccPreset(c){const P=ccPri(c);if(CC.m==='pb'||CC.m==='man'){let v=CCA.map(a=>+CC.pb[a]||0).sort((x,y)=>y-x);if(v[0]===v[5])v=[...CCARR];P.forEach((a,i)=>CC.pb[a]=v[i])}else{const ix=CC.pool.map((v,i)=>[v,i]).sort((x,y)=>y[0]-x[0]).map(x=>x[1]);P.forEach((a,i)=>CC.as[a]=ix[i])}CC.pre=c}
function ccNew(){return{st:0,m:'arr',pool:[...CCARR],as:{str:0,dex:1,con:2,int:3,wis:4,cha:5},pb:{str:8,dex:8,con:8,int:8,wis:8,cha:8},race:null,bg:null,cls:'',sub:'',pick:[],xp:{},abx:[],swap:{},eq:{},fill:{},bio:{}}}
async function ccOpenI(){if(!CC)CC=ccNew();for(const k in FLTQ)if(k.startsWith("cc-"))delete FLTQ[k];CC.xp=CC.xp||{};CC.abx=CC.abx||[];const[rb,lv,cc,it]=await Promise.all([rbData(),lvlData(),DL.json('data/cc.json').catch(()=>({})),DL.json('data/item.json').catch(()=>[])]);const I=new Map();for(const r of[...(((R.lib||{}).item)||[]).map(x=>({...x,own:1})),...it.filter(x=>x.v!==2024),...it])if(r&&r.n&&!I.has(r.n.toLowerCase()))I.set(r.n.toLowerCase(),r);CCD={rb,lv:clsMerge(lv),cc,items:I};openM('<div id="ccw"></div>');ccDraw()}
// ---- data helpers
const ccList=k=>[...CCD.rb.filter(d=>d.k===k).map(d=>({d,g:String(d.v||2014),s:+d.v===2024?'SRD 5.2 (2024)':'SRD 5.1 (2014)'})),...(((R.lib||{})[k])||[]).map(d=>({d,g:'Homebrew',s:d.src||'Homebrew'}))];
const ccGet=k=>{const v=CC[k];return v?ccList(k).find(x=>x.g+'|'+x.d.n===v)?.d||null:null};
function ccBase(){const o={};if(CC.m==='pb'||CC.m==='man')for(const a of CCA)o[a]=+CC.pb[a]||0;else for(const a of CCA)o[a]=+CC.pool[CC.as[a]]||0;return o}
function ccSkInfo(c){const C=CCD.cc[c];if(C&&C.sk)return C.sk;const m=myCls(c);if(m&&m.sk)return m.sk;return{n:2,from:SK.map(x=>x[0])}}
const skN=n=>(SK.find(x=>x[0].toLowerCase()===String(n).toLowerCase())||[])[0];
// every skill grant with where it came from; swaps replace a repeated fixed grant
function ccGrants(){const g={},add=(n,src)=>{n=skN(n);if(n)(g[n]=g[n]||[]).push(src)};const r=ccGet('race'),b=ccGet('bg');
  for(const n of(r&&r.sk)||[])add(CC.swap['race|'+skN(n)]||n,'Race');for(const n of(b&&b.sk)||[])add(CC.swap['bg|'+skN(n)]||n,'Background');for(const n of CC.pick)add(n,'Class');for(const c of ccChoices())for(const n of(CC.xp[c.key]||[]))if(n)add(n,c.src);return g}
const CCW={one:1,two:2,three:3,four:4,a:1};
function ccChoices(){const o=[];for(const[k,src]of[['race','Race'],['bg','Background']]){const d=ccGet(k);if(!d)continue;(d.t||[]).forEach(([n,t],i)=>{t=String(t||'');let m=t.match(/proficiency (?:in|with) (one|two|three|four|a) skills? of your choice/i);
    if(m){o.push({key:k+'|'+i,src,tn:n,lab:`${d.n}: ${n}`,n:CCW[m[1].toLowerCase()],from:SK.map(x=>x[0])});return}
    m=t.match(/proficiency in the ([^.]*?) skill/i);if(m&&/\bor\b/.test(m[1])){const f=SK.map(x=>x[0]).filter(x=>new RegExp('\\b'+x+'\\b','i').test(m[1]));if(f.length>1)o.push({key:k+'|'+i,src,tn:n,lab:`${d.n}: ${n}`,n:1,from:f})}})}return o}
function ccAbx(){const r=ccGet('race');const m=((r&&r.note)||[]).join(' ').match(/\+(\d) to (\d) other ability scores/i);return m?{v:+m[1],n:+m[2]}:null}
function ccRepeats(){const g=ccGrants();return Object.keys(g).filter(n=>g[n].length>1)}
function ccRoll(){const r=()=>1+Math.floor(Math.random()*6);return Array.from({length:6},()=>{const d=[r(),r(),r(),r()].sort((a,b)=>b-a);return{t:d[0]+d[1]+d[2],d}})}
// ---- steps
function ccScores(){const m=CC.m,b=ccBase(),r=ccGet('race'),ab={...((r&&r.ab)||{})},X=ccAbx();if(X)for(const a of CC.abx)if(a)ab[a]=(ab[a]||0)+X.v;
  const M=[['arr','Standard array'],['pb','Point buy'],['roll','Roll'],['man','Type them in']].map(([k,l])=>`<label><input type="radio" name="ccm" data-cc="m" value="${k}"${m===k?' checked':''}> ${ccTT(l,CCMD[k])}</label>`).join(' ');
  let top='';if(m==='pb'){const used=CCA.reduce((s,a)=>s+(CCPB[CC.pb[a]]??99),0);top=`<p class="note"${used>27?' style="color:#b00"':''}>Points left: ${27-used} of 27 (each score 8 to 15)</p>`}
  if(m==='roll')top=ST('dice')?`<p><button data-cc="roll">🎲 Roll 4d6, drop the lowest, six times</button> ${CC.rolls?CC.rolls.map(x=>`<span class="tag" title="${x.d.join(', ')}">${x.t}</span>`).join(' '):''}</p>`:`<p class="note">Roll 4d6 six times, drop the lowest die each time, and enter the totals:</p><p>${CC.pool.map((v,i)=>`<input type="number" class="ccn" data-cc="pool" data-i="${i}" value="${v}">`).join(' ')}</p>`;
  const used=Object.values(CC.as);
  const row=a=>{const inp=m==='pb'||m==='man'?`<input type="number" class="ccn" data-cc="pb" data-k="${a}" value="${CC.pb[a]}"${m==='pb'?' min="8" max="15"':''}>`:`<select data-cc="as" data-k="${a}">${CC.pool.map((v,i)=>`<option value="${i}"${CC.as[a]===i?' selected':''}>${v}${used.filter(x=>x===i).length>1?' (twice)':''}</option>`).join('')}</select>`;
    const t=b[a]+(ab[a]||0);return`<tr><td>${ccTT(CCN[a],CCAD[a])}</td><td>${inp}</td><td class="note">${ab[a]?`${ab[a]>0?'+':''}${ab[a]} ${esc(r.n)}`:''}</td><td><b>${t}</b> (${t>=10?'+':''}${Math.floor((t-10)/2)})</td></tr>`};
  const cl=[...Object.keys(CL),...(((R.lib||{}).class)||[]).map(d=>d.n).filter(n=>!CL[n])],pc=CC.pre||CC.cls||'';
  const pre=`<p><label>Recommended for <select data-cc="pre"><option value="">pick a class…</option>${cl.map(c=>`<option${c===pc?' selected':''}>${esc(c)}</option>`).join('')}</select></label>${pc?` <span class="note">${ccPri(pc).map(a=>a.toUpperCase()).join(' › ')}</span>`:''}</p>`;
  const xs=X?`<p>${esc(r.n)}: +${X.v} to ${X.n} other scores ${Array.from({length:X.n},(_,j)=>`<select data-cc="abx" data-i="${j}"><option value="">choose…</option>${CCA.filter(a=>!(r.ab||{})[a]).map(a=>`<option value="${a}"${CC.abx[j]===a?' selected':''}${CC.abx.includes(a)&&CC.abx[j]!==a?' disabled':''}>${CCN[a]}</option>`).join('')}</select>`).join(' ')}</p>`:'';
  return`<p>${M}</p>${top}${pre}<table class="cct">${CCA.map(row).join('')}</table>${xs}${r?'':'<p class="note">Race bonuses appear here once you pick a race.</p>'}`}
function ccTbls(d){let loc=null;try{loc=tblLoc(d.n)}catch(e){}const bk=loc&&loc.book,h=[...new Set((d.t||[]).flatMap(t=>tblNames(t[1])))].map(n=>{const T=tblGet(n,bk);return T?tblHtml(T,n,T.own?T.src:''):''}).filter(Boolean).join(' ');return h?`<div style="margin-top:6px">${h}</div>`:''}
function ccPick(k){const cur=CC[k],L=ccList(k),G=[...new Set(L.map(x=>x.g))];
  const btn=x=>{const id=x.g+'|'+x.d.n;return`<button class="ccb${cur===id?' on':''}" data-cc="sel" data-k="${k}" data-v="${esc(id)}" data-fi="${esc(x.d.n)}">${esc(x.d.n)}</button>`};const fb=fltBox('cc-'+k,k==='bg'?'Search backgrounds…':'Search races…');
  const d=ccGet(k);let info='';if(d){const ab=Object.entries(d.ab||{}).map(([a,v])=>`${v>0?'+':''}${v} ${a.toUpperCase()}`).join(', ');
    info=`<div class="ccinf"><b>${esc(d.n)}</b>${[ab,d.sp?d.sp+' ft':'','',(d.lang||[]).length?'Languages: '+d.lang.join(', '):''].filter(Boolean).map(x=>`<div>${esc(x)}</div>`).join('')}${(d.sk||[]).length?`<div>Skills: ${d.sk.map(n=>ccTT(n,SKD[skN(n)])).join(', ')}</div>`:''}${(d.t||[]).length?`<div>${d.t.map(t=>ccTT(t[0],t[1])).join(' · ')}</div>`:''}${(d.note||[]).map(x=>`<div class="note">${esc(x)}</div>`).join('')}${ccTbls(d)}</div>`}
  if(k==='bg'){const SS=[...new Set(L.map(x=>x.s))].sort((a,b)=>(!/^SRD /.test(a))-(!/^SRD /.test(b))||(a==='Homebrew')-(b==='Homebrew')||a.localeCompare(b)),cs=(L.find(x=>x.g+'|'+x.d.n===cur)||{}).s,O=CC.open=CC.open||{};
    return info+`<div data-fltr>${fb}`+SS.map(g=>{const M=L.filter(x=>x.s===g),op=O[k+'|'+g]??(g===cs||SS.length===1);return`<details class="ccsrc" data-fg data-ccsrc="${esc(k+'|'+g)}"${op?' open':''}><summary>${esc(g)} <span class="note">(${M.length})</span>${g===cs?` <span class="note">· ${esc(ccGet(k).n)}</span>`:''}</summary><div class="ccg">${M.map(btn).join('')}</div></details>`}).join('')+'</div>'}
  return info+`<div data-fltr>${fb}`+G.map(g=>`<div data-fg><h4>${g}</h4><div class="ccg">${L.filter(x=>x.g===g).map(btn).join('')}</div></div>`).join('')+'</div>'}
function ccClass(){const own=((R.lib||{}).class||[]).map(d=>d.n),all=[...Object.keys(CL),...own.filter(n=>!CL[n])];
  let h=`<div data-fltr>${all.length>12?fltBox('cc-cls','Search classes…'):''}<div class="ccg">${all.map(c=>`<button class="ccb${CC.cls===c?' on':''}" data-cc="cls" data-v="${esc(c)}" data-fi="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>`;if(!CC.cls)return h;
  const c=CC.cls,m=myCls(c),hd=CL[c]?CL[c][0]:(m&&m.hd)||8,sv=CL[c]?CL[c][1]:(m&&m.sv)||[],sk=ccSkInfo(c),C=CCD.cc[c];
  const subs=subsFor(CCD.lv,c),kn=subs.some(x=>x.name===CC.sub),oth=CC.subO||CC.sub&&!kn;
  h+=`<div class="ccinf"><b>${esc(c)}</b><div>${ccTT('Hit die','Roll it for HP each level after 1st. At level 1 you get the max plus your Constitution modifier.')} d${hd} · ${ccTT('Saves','You add your proficiency bonus to these saving throws.')}: ${sv.map(a=>CCN[a]).join(', ')}</div><div>Skills: choose ${sk.n}${sk.from.length<18?' from '+sk.from.join(', '):''}</div>${C&&C.pr?`<div class="note">${esc(C.pr.join(', '))}</div>`:''}<div style="margin-top:6px">${clsBtn(c,CC.sub,`${c} class table`)} <span class="note">features, spells and more at every level</span></div></div>`;
  h+=`<p><label>Subclass <select data-cc="subs"><option value="">${subs.length?'Choose later':'None available yet'}</option>${subs.map(x=>`<option value="${esc(x.name)}"${!oth&&CC.sub===x.name?' selected':''}>${esc(x.name)}${x.min>1?` (level ${x.min})`:''}</option>`).join('')}<option value="\u0001"${oth?' selected':''}>Other (type it)…</option></select></label>${oth?` <input data-cc="sub" value="${esc(CC.sub)}" placeholder="Subclass name">`:''}</p>`;
  return h}
function ccSkills(){if(!CC.cls)return'<p class="note">Pick a class first.</p>';const g=ccGrants(),sk=ccSkInfo(CC.cls),rep=ccRepeats(),r=ccGet('race'),b=ccGet('bg');
  const fixed=(d,k)=>((d&&d.sk)||[]).map(skN).filter(Boolean).map(n=>[k,n]);
  const swaps=[...fixed(r,'race'),...fixed(b,'bg')].filter(([k,n])=>{const s=CC.swap[k+'|'+n];return s||(g[n]||[]).length>1});
  let h=`<p>Class skills: <b${CC.pick.length>sk.n?' style="color:#b00"':''}>${CC.pick.length} of ${sk.n}</b> chosen. ${rep.length?`<span class="tag warn">${rep.length} repeated</span> <span class="note">A repeat gives you nothing extra. Pick something else to cover more skills.</span>`:'<span class="tag">No repeats</span>'}</p>`;
  const CH=ccChoices();if(CH.length)h+=CH.map(c=>{const cur=CC.xp[c.key]||[];return`<p>${esc(c.lab)}: ${Array.from({length:c.n},(_,j)=>`<select data-cc="xp" data-k="${esc(c.key)}" data-i="${j}"><option value="">choose…</option>${c.from.map(x=>`<option value="${esc(x)}"${cur[j]===x?' selected':''}${(g[x]||[]).length&&cur[j]!==x?' style="color:#b00"':''}>${x}${SKA(x)}</option>`).join('')}</select>`).join(' ')}</p>`}).join('');
  h+=`<table class="cct">${SK.map(([n,a])=>{const src=g[n]||[],can=sk.from.includes(n),on=CC.pick.includes(n),dup=src.length>1,fx=src.filter(x=>x!=='Class');
    return`<tr class="${dup?'ccdup':src.length?'cchave':''}"><td>${can?`<label><input type="checkbox" data-cc="pick" data-v="${esc(n)}"${on?' checked':''}> ${ccTT(n,SKD[n])}</label>`:`<span style="padding-left:22px">${ccTT(n,SKD[n])}</span>`} <span class="note">${a.toUpperCase()}</span></td><td>${src.map(x=>`<span class="tag${dup?' warn':''}">${x}</span>`).join(' ')}${can&&!on&&fx.length?' <span class="note">already have</span>':''}</td></tr>`}).join('')}</table>`;
  if(swaps.length)h+=`<h4>Swap a repeated race or background skill</h4><p class="note">When two sources give the same skill, you can take any other skill instead.</p>`+swaps.map(([k,n])=>{const key=k+'|'+n,cur=CC.swap[key]||'';return`<p>${k==='race'?'Race':'Background'}: ${n} → <select data-cc="swap" data-k="${esc(key)}"><option value="">keep ${n}</option>${SK.map(x=>x[0]).filter(x=>x!==n&&(x===cur||!g[x])).map(x=>`<option value="${esc(x)}"${x===cur?' selected':''}>${x}${SKA(x)}</option>`).join('')}</select></p>`}).join('');
  return h}
function ccCat(p){const l=p.toLowerCase(),A=[...CCD.items.values()];let f=r=>!!r.cat;
  const FC=/arcane focus/.test(l)?'arcane foci':/druidic focus/.test(l)?'druidic foci':/holy symbol/.test(l)?'holy symbols':'';
  if(FC)f=r=>(r.cat||'').toLowerCase()===FC;else if(/musical instrument/.test(l))f=r=>/musical/i.test(r.cat||'');else if(/weapon/.test(l)){const sm=/simple/.test(l)?'simple':/martial/.test(l)?'martial':'',mr=/melee/.test(l)?'melee':/ranged/.test(l)?'ranged':'';f=r=>!!r.dmg&&(!sm||(r.cat||'').toLowerCase().includes(sm))&&(!mr||(r.cat||'').toLowerCase().includes(mr))}
  return A.filter(f).map(r=>r.n).sort()}
const ccItem=n=>CCD.items.get(String(n).trim().toLowerCase());
const ccFillN=p=>{const m=String(p).match(/^\s*(?:(two|three|four|2|3|4)\b|(\d+)\s*×)/i);return m?({two:2,three:3,four:4}[(m[1]||'').toLowerCase()]||+(m[1]||m[2])||1):1};const ccFillK=(i,j,m)=>i+'.'+j+(m?'.'+m:'');
const ccNeedFill=x=>/\bany\b|martial (melee )?weapons?|simple (melee )?weapons?|musical instrument|arcane focus|druidic focus|holy symbol/i.test(x);
function ccEquip(){if(!CC.cls)return'<p class="note">Pick a class first.</p>';const C=CCD.cc[CC.cls],b=ccGet('bg');if(!C)return`<p class="note">No starting equipment list for ${esc(CC.cls)}. Add items on the sheet afterwards.</p>`;
  const pk=t=>{let o=esc(t);for(const n in PACKC)if(t.includes(n))o=o.split(esc(n)).join(ccTT(n,packTxt({n})));return o};let h=C.eq.length?`<p>You get: ${pk(C.eq.join(', '))}</p>`:'';
  h+=C.opt.map((o,i)=>{const v=CC.eq[i]??0;const fill=o[v].split(' + ').map((p,j)=>[p,j]).filter(([p])=>ccNeedFill(p)).map(([p,j])=>{const N=ccFillN(p),L=ccCat(p);return Array.from({length:N},(_,m)=>{const K=ccFillK(i,j,m);CCDL[K]=L;return`<div class="ccdw" style="margin-left:22px"><input data-cc="fill" data-k="${K}" autocomplete="off" placeholder="${esc(p)}${N>1?` (${m+1} of ${N})`:''}: pick from the list or type any name" value="${esc(CC.fill[K]||'')}"><button type="button" class="ccdb" data-dl="${K}" tabindex="-1" aria-label="Show choices">▾</button><div class="ccdl" hidden></div></div>`}).join('')}).join('');
    return`<div class="ccopt">${o.map((x,j)=>`<label><input type="radio" name="cceq${i}" data-cc="eq" data-k="${i}" value="${j}"${v===j?' checked':''}> ${pk(x)}</label>`).join('<span class="note"> or </span>')}${fill}</div>`}).join('');
  if(b&&((b.eq||[]).length||b.gp))h+=`<p class="note">From ${esc(b.n)}: ${esc([...(b.eq||[]),b.gp?b.gp+' gp':''].filter(Boolean).join(', '))}</p>`;return h}
function ccU(f){const k=UN[f].k;return(CC.bio[k]||S[k])==='met'?'met':'imp'}
function ccUStep(f,d){CC.bio[f]=uNext(f,CC.bio[f],f==='age'?'':ccU(f),d);const i=document.querySelector(`#ccw [data-cc=bio][data-k="${f}"]`);if(i)i.value=CC.bio[f]}
function ccBio(){const v=k=>esc(CC.bio[k]||''),b=ccGet('bg'),ch=ccCh();const T=(k,l,n)=>`<label class="ccf"><span${TIPS[l]?` class="cctt" data-tip="raw" data-tt="${esc(TIPS[l]().replace(/<[^>]+>/g,''))}"`:''}>${l}</span><textarea data-cc="bio" data-k="${k}" rows="${n||2}">${v(k)}</textarea></label>`;
  const r=ccGet('race'),tr=n=>((r&&r.t)||[]).find(x=>new RegExp('^'+n+'\\b','i').test(x[0]||''))?.[1];
  const sz=r&&(r.szd||tr('size')||((r.note||[]).find(x=>/^size\s*:/i.test(x))||'').replace(/^size\s*:\s*/i,'')||(r.sz?`Size: ${r.sz}. No typical height or weight is given.`:'')),rt=!r?{}:{age:r.age||tr('age')||'No typical age range is given.',height:sz||'No typical height or weight is given.'};rt.weight=rt.height;
  const tip=k=>['age','height','weight'].includes(k)?` data-tip="raw" data-tt="${esc(r?`${r.n}: ${rt[k]}`:'Pick a race in step 2 to see its typical age, height and weight.')}"`:'';
  const sp=k=>`<span class="usp"><button type="button" data-us="${k}" data-ccus="1" data-d="1" aria-label="Increase ${k}" tabindex="-1">▴</button><button type="button" data-us="${k}" data-ccus="1" data-d="-1" aria-label="Decrease ${k}" tabindex="-1">▾</button></span>`;
  const I=k=>{const inp=`<input data-cc="bio" data-k="${k}" value="${v(k)}"${tip(k)}>`,ar=['age','height','weight'].includes(k);return`<label class="ccf"><span${tip(k)}${tip(k)?' class="cctt"':''}>${k[0].toUpperCase()+k.slice(1)}</span>${ar?`<span class="uw">${inp}${sp(k)}${UN[k]?`<button type="button" class="unitb" data-cc="unit" data-k="${k}" title="Switch units">${UN[k][ccU(k)]}</button>`:''}</span>`:inp}</label>`};
  const sug=(k,ck)=>(ch[ck]||[]).length?`<div style="display:flex;gap:6px"><select data-cc="sug" data-k="${k}"><option value="">Ideas from ${esc(b.n)}…</option>${ch[ck].map(x=>`<option>${esc(x)}</option>`).join('')}</select>${ST('dice')?` <button data-cc="rnd" data-k="${k}" data-v="${ck}" title="Add a random one you don’t have yet">🎲</button>`:''}</div>`:'';
  return`<div class="ccbio"><label class="ccf">Character name<span class="ccnm"><input data-cc="bio" data-k="name" value="${v('name')}"><button type="button" class="sm2" data-cc="rname" title="Random name from your name lists (matches the race when it can)" aria-label="Random name">🎲</button></span></label><label class="ccf">Player name<input data-cc="bio" data-k="playerName" value="${v('playerName')}"></label>
  <label class="ccf">Alignment<select data-cc="bio" data-k="alignment"><option value=""></option>${CCAL.map(a=>`<option${CC.bio.alignment===a?' selected':''}>${a}</option>`).join('')}</select></label>
  ${['age','height','weight','eyes','skin','hair'].map(I).join('')}</div>
  ${[['traits','Personality traits','pt'],['ideals','Ideals','id'],['bonds','Bonds','bo'],['flaws','Flaws','fl']].map(([k,l,c])=>T(k,l)+sug(k,c)).join('')}${T('appearance','Appearance')}${T('backstory','Backstory',4)}`}
function ccDraw(){const w=$('ccw');if(!w)return;const st=CC.st,rep=CC.cls?ccRepeats().length:0;
  const nav=CCS.map((s,i)=>`<button class="ccs${i===st?' on':''}" role="tab" aria-selected="${i===st}" data-cc="go" data-v="${i}" title="Step ${i+1}">${s}${i===4&&rep?' ⚠':''}${i===7&&ccSpShort()?' ⚠':''}</button>`).join('');
  const body=[ccScores,()=>ccPick('race'),ccClass,()=>ccPick('bg'),ccSkills,ccEquip,ccBio,ccSpells,ccSum][st]();
  const qo=ccQOn();w.innerHTML=`<div class="cch"><h3>Character Creator</h3><button class="ccqt${qo?' on':''}" data-cc="qtog" title="Show or hide Quick build">⤮ Quick build ${qo?'▴':'▾'}</button></div>${qo?ccQuick():''}<div class="ccnav" role="tablist">${nav}</div><div class="ccbody">${body}</div><div class="ccft"><button data-cc="reset" title="Clear every step">Start over</button><span style="flex:1"></span>${st?'<button data-cc="back">Back</button>':''}${st<CCS.length-1?'<button class="go" data-cc="next">Next</button>':'<button class="go" data-cc="make">Create character</button>'}</div>`;fltAll(w)}
// ---- Quick build: shuffle everything not kept (CC.lock), results stay editable
const CCLK=[['scores','Scores'],['race','Race'],['cls','Class'],['sub','Subclass'],['bg','Background'],['skills','Skills'],['eq','Equipment'],['bio','Bio'],['sp','Spells']];
const ccR=a=>a[Math.floor(Math.random()*a.length)],ccRN=(a,n)=>{const b=[...a],o=[];while(o.length<n&&b.length)o.push(b.splice(Math.floor(Math.random()*b.length),1)[0]);return o};
function ccQuick(){const L=CC.lock||{};return`<div class="ccq"><button data-cc="shuf" title="Pick everything that isn't kept at random. You can change any of it afterwards.">⤮ Shuffle</button><span class="note">Keep:</span>${CCLK.map(([k,l])=>`<label class="cclk${L[k]?' on':''}"><input type="checkbox" data-cc="lock" data-k="${k}"${L[k]?' checked':''}> ${l}</label>`).join('')}</div>`}
function ccShuffle(){const L=CC.lock||{},id=x=>x.g+'|'+x.d.n;
  const clr=k=>{for(const x in CC.xp)if(x.startsWith(k+'|'))delete CC.xp[x];for(const x in CC.swap)if(x.startsWith(k+'|'))delete CC.swap[x]};
  if(!L.race){const l=ccList('race');if(l.length){CC.race=id(ccR(l));clr('race');CC.abx=[]}}
  if(!L.cls){const all=[...Object.keys(CL),...(((R.lib||{}).class)||[]).map(d=>d.n).filter(n=>!CL[n])];const c=ccR(all);if(c!==CC.cls){CC.cls=c;CC.pick=[];CC.eq={};CC.fill={};if(!L.sub){CC.sub='';CC.subO=0}}}
  if(!L.sub&&CC.cls){const s=subsFor(CCD.lv,CC.cls);CC.sub=s.length?ccR(s).name:'';CC.subO=0}
  if(!L.bg){const l=ccList('bg');if(l.length){CC.bg=id(ccR(l));clr('bg')}}
  if(!L.scores){CC.m='arr';CC.pool=[...CCARR];CC.rolls=null;if(CC.cls)ccPreset(CC.cls);const X=ccAbx(),r=ccGet('race');if(X){const P=CC.cls?ccPri(CC.cls):CCA;CC.abx=P.filter(a=>!((r&&r.ab)||{})[a]).slice(0,X.n)}else CC.abx=[]}
  else{const X=ccAbx(),r=ccGet('race');if(X&&!CC.abx.filter(Boolean).length)CC.abx=(CC.cls?ccPri(CC.cls):CCA).filter(a=>!((r&&r.ab)||{})[a]).slice(0,X.n)}
  if(!L.skills){CC.swap={};CC.pick=[];for(const x in CC.xp)delete CC.xp[x]}
  for(const c of ccChoices()){const cur=(CC.xp[c.key]||[]).filter(Boolean);if(cur.length>=c.n)continue;const g=ccGrants();CC.xp[c.key]=[...cur,...ccRN(c.from.filter(x=>!g[x]&&!cur.includes(x)),c.n-cur.length)]}
  if(CC.cls&&(!L.skills||!CC.pick.length)){const sk=ccSkInfo(CC.cls),g=ccGrants();CC.pick=[...CC.pick,...ccRN(sk.from.filter(x=>!g[x]),sk.n-CC.pick.length)]}
  if(!L.sp&&CC.cls)ccSpRand();
  if(!L.eq&&CC.cls){const C=CCD.cc[CC.cls];CC.eq={};CC.fill={};if(C)C.opt.forEach((o,i)=>{const v=Math.floor(Math.random()*o.length);CC.eq[i]=v;o[v].split(' + ').forEach((p,j)=>{if(!ccNeedFill(p))return;const l=ccCat(p);for(let m=0;m<ccFillN(p);m++)if(l.length)CC.fill[ccFillK(i,j,m)]=ccR(l)})})}
  if(!L.bio){const ch=ccCh();CC.bio.traits=ccRN(ch.pt||[],2).join('\n');CC.bio.ideals=ccRN(ch.id||[],1).join('');CC.bio.bonds=ccRN(ch.bo||[],1).join('');CC.bio.flaws=ccRN(ch.fl||[],1).join('');CC.bio.alignment=ccR(CCAL);const nm=ccRandName();if(nm)CC.bio.name=nm}}
// characteristic tables of the chosen background; none: the same background from another source or edition that has them
function ccCh(){const b=ccGet('bg');if(!b)return{};const has=d=>d&&d.ch&&Object.values(d.ch).some(v=>(v||[]).length);if(has(b))return b.ch;const base=n=>String(n||'').replace(/\s*\([^)]*\)\s*$/,'').trim().toLowerCase(),o=ccList('bg').map(x=>x.d).find(d=>d!==b&&base(d.n)===base(b.n)&&has(d));return(o&&o.ch)||{}}

// ---- Quick build toggle, Spells step, Summary step
function ccQOn(){try{return localStorage.getItem('dnd5e-ccq')==='1'}catch(e){return false}}
function ccSpInfo(c){const o={c:0,k:0,kind:'',ab:'int'};if(!c)return o;const m=myCls(c),D=CCD.lv&&CCD.lv.cls&&CCD.lv.cls[c],L1=(D&&(D[1]||D['1']))||(m&&m.lv&&m.lv[1])||{};
  o.ab=(CL[c]&&CL[c][3])||(m&&m.ab)||'int';o.c=+L1.c||0;const fin=ccFinal(),md=Math.floor(((fin[o.ab]||10)-10)/2);
  if(c==='Wizard'){o.k=6;o.kind='book';o.prep=Math.max(1,md+1)}else if(+L1.k){o.k=+L1.k;o.kind='known'}
  else{const prep=c==='Cleric'||c==='Druid'?'full':c==='Artificer'?'half':m&&m.prep;const pg=(CL[c]&&CL[c][2])||(m&&m.prog)||'none';if(prep&&pg!=='none'){const lv=prep==='full'?1:c==='Artificer'?1:0;if(lv){o.k=Math.max(1,lv+md);o.kind='prep'}}}
  return o}
function ccFinal(){const b=ccBase(),r=ccGet('race'),X=ccAbx(),o={};for(const a of CCA)o[a]=(+b[a]||0)+(+((r&&r.ab)||{})[a]||0);if(X)for(const a of new Set(CC.abx||[]))if(a)o[a]+=X.v;return o}
function ccSpList(c,l){if(typeof SPL==='undefined'||!SPL||!SPL.length)return null;const A=SPL.filter(s=>(+s.l||0)===l&&(s.cl||[]).includes(c));let L=A.filter(s=>s.v!==2024);if(!L.length)L=A;return[...new Set(L.map(s=>s.n))].sort()}
function ccSpFix(){if(!CC.sp||CC.sp.cls!==CC.cls)CC.sp={cls:CC.cls,c:[],k:[]};const I=ccSpInfo(CC.cls);CC.sp.c=CC.sp.c.slice(0,I.c);CC.sp.k=CC.sp.k.slice(0,I.k)}
function ccSpShort(){if(!CC.cls||!CCD)return false;const I=ccSpInfo(CC.cls);if(!I.c&&!I.k)return false;const sp=CC.sp&&CC.sp.cls===CC.cls?CC.sp:{c:[],k:[]};return sp.c.length<I.c||sp.k.length<I.k}
function ccSpRand(){ccSpFix();const I=ccSpInfo(CC.cls);const a=ccSpList(CC.cls,0),b=ccSpList(CC.cls,1);if(a)CC.sp.c=ccRN(a,I.c);if(b)CC.sp.k=ccRN(b,I.k)}
function ccSpells(){if(!CC.cls)return'<p class="note">Pick a class first.</p>';ccSpFix();const I=ccSpInfo(CC.cls);
  if(!I.c&&!I.k)return`<p class="note">${esc(CC.cls)}s don’t get spells at level 1.${CC.sub?' Spells from your subclass are added automatically.':''}</p>`;
  if(!ccSpList(CC.cls,0)){setTimeout(()=>{if(CC&&CC.st===7)ccDraw()},800);return'<p class="note">Loading spells…</p>'}
  const sec=(l,v,n,lab)=>{if(!n)return'';const L=ccSpList(CC.cls,l)||[],ch=CC.sp[v];return`<h4>${lab}: ${ch.length} of ${n} chosen</h4>${L.length?`<div class="ccg">${L.map(x=>{const on=ch.includes(x);return`<button class="ccb${on?' on':''}" data-cc="spk" data-v="${v}" data-k="${esc(x)}" data-tip="spi:${esc(x)}"${!on&&ch.length>=n?' disabled':''}>${esc(x)}</button>`}).join('')}</div>`:'<p class="note">No spells for this class in the compendium. Add them on the sheet later.</p>'}`};
  const kl=I.kind==='book'?`1st-level spells for your spellbook (you prepare ${I.prep} of them each day)`:I.kind==='prep'?'1st-level spells you prepare (you can change them after a long rest)':'1st-level spells you know';
  return sec(0,'c',I.c,'Cantrips')+sec(1,'k',I.k,kl[0].toUpperCase()+kl.slice(1))}
function ccEqParts(c){const C=CCD.cc[c];if(!C)return[];const parts=[...C.eq];C.opt.forEach((o,i)=>o[CC.eq[i]??0].split(' + ').forEach((p,j)=>{const f=Array.from({length:ccFillN(p)},(_,m)=>(CC.fill[ccFillK(i,j,m)]||'').trim()).filter(Boolean).join(', ');if(ccNeedFill(p)){if(!f&&/focus|holy symbol/i.test(p))parts.push(p.replace(/^./,c=>c.toUpperCase()));if(f){const q=f.split(/\s*,\s*/).filter(Boolean);for(let x=0;x<q.length;x++){if(x+1<q.length&&ccItem(q[x]+', '+q[x+1])){parts.push(q[x]+', '+q[x+1]);x++}else parts.push(q[x])}}else if(!/focus|holy symbol/i.test(p))parts.push('⚠ '+p+' (not chosen)')}else parts.push(p)}));return parts}
function ccSum(){const r=ccGet('race'),b=ccGet('bg'),c=CC.cls,F=ccFinal(),X=ccAbx(),g=ccGrants(),rep=c?ccRepeats().length:0,bad=t=>`<span style="color:#b3261e">${t}</span>`;
  const row=(l,v,st)=>`<tr><td><b>${l}</b></td><td>${v}</td><td class="ccn"><button data-cc="go" data-v="${st}">Edit</button></td></tr>`;
  const ab=CCA.map(a=>{const m=Math.floor((F[a]-10)/2);return`${a[0].toUpperCase()+a.slice(1)} <b>${F[a]}</b> (${m>=0?'+':''}${m})`}).join(' · ');
  const rab=r?Object.entries(r.ab||{}).filter(x=>+x[1]).map(([a,v])=>`${a[0].toUpperCase()+a.slice(1)} +${v}`).concat(X?(CC.abx||[]).filter(Boolean).map(a=>`${a[0].toUpperCase()+a.slice(1)} +${X.v}`):[]).join(', '):'';
  const I=ccSpInfo(c),sp=CC.sp&&CC.sp.cls===c?CC.sp:{c:[],k:[]};const spv=!c?'':(!I.c&&!I.k)?'None at level 1':[I.c?`Cantrips: ${sp.c.map(esc).join(', ')||'none'}${sp.c.length<I.c?' '+bad(`(${I.c-sp.c.length} more to choose)`):''}`:'',I.k?`1st level: ${sp.k.map(esc).join(', ')||'none'}${sp.k.length<I.k?' '+bad(`(${I.k-sp.k.length} more to choose)`):''}`:''].filter(Boolean).join('<br>');
  const skN2=Object.keys(g).sort(),sk=c?ccSkInfo(c):null,skMiss=sk?sk.n-CC.pick.length:0,xpMiss=ccChoices().reduce((t,x)=>t+Math.max(0,x.n-(CC.xp[x.key]||[]).filter(Boolean).length),0);
  const hd=c?((CL[c]&&CL[c][0])||(myCls(c)||{}).hd||8):0,hp=c?Math.max(1,hd+Math.floor((F.con-10)/2)):0;
  const bio=['playerName','alignment','age','height','weight','eyes','skin','hair'].filter(k=>CC.bio[k]).map(k=>`${k==='playerName'?'Player':k[0].toUpperCase()+k.slice(1)}: ${esc(CC.bio[k])}`).join(' · ');
  const pers=['traits','ideals','bonds','flaws'].filter(k=>CC.bio[k]).map(k=>`<i>${k[0].toUpperCase()+k.slice(1)}:</i> ${esc(CC.bio[k]).replace(/\n/g,'; ')}`).join('<br>');
  const eq=c?ccEqParts(c):[];
  return`<table class="cct ccsum"><tr><td><b>Name</b></td><td><span class="ccnm"><input class="ccsn" data-cc="bio" data-k="name" value="${esc(CC.bio.name||'')}" placeholder="New adventurer" aria-label="Character name" title="Type a name, or leave it empty for “New adventurer”"><button type="button" class="sm2" data-cc="rname" title="Random name from your name lists (matches the race when it can)" aria-label="Random name">🎲</button></span></td><td class="ccn"></td></tr>
  ${row('Race',r?esc(r.n)+(rab?` <span class="note">(${rab})</span>`:''):bad('Not chosen'),1)}
  ${row('Class',c?esc(c)+(CC.sub?` · ${esc(CC.sub)}`:'')+` <span class="note">(level 1, ${hp} HP)</span>`:bad('Not chosen'),2)}
  ${row('Background',b?esc(b.n):bad('Not chosen'),3)}
  ${row('Ability scores',ab,0)}
  ${row('Skills',(skN2.map(esc).join(', ')||'None')+(skMiss>0||xpMiss>0?' '+bad(`(${skMiss+xpMiss} more to choose)`):'')+(rep?' '+bad(`(${rep} repeated)`):''),4)}
  ${row('Equipment',eq.length?eq.map(x=>x.startsWith('⚠')?bad(esc(x.slice(2))):esc(x)).join(', '):(c?'None':bad('Pick a class first')),5)}
  ${row('Spells',spv||bad('Pick a class first'),7)}
  ${bio?row('Details',bio,6):''}${pers?row('Personality',pers,6):''}</table>`}
// ---- events (inputs inside #ccw)
function ccEv(e){const t=e.target.closest('[data-cc]');if(!t||!t.closest('#ccw'))return;const a=t.dataset.cc,k=t.dataset.k,v=t.dataset.v??t.value;let redraw=true;
  if(e.type==='click'&&!/^(go|next|back|reset|make|roll|sel|cls|rnd|unit|shuf|qtog|spk|rname)$/.test(a))return;
  if(e.type==='input'&&!/^(bio|fill|sub)$/.test(a))return;
  switch(a){case'qtog':try{localStorage.setItem('dnd5e-ccq',ccQOn()?'0':'1')}catch(e){}break;
    case'spk':{ccSpFix();const L=CC.sp[v],I=ccSpInfo(CC.cls),mx=v==='c'?I.c:I.k;const i=L.indexOf(k);if(i>=0)L.splice(i,1);else if(L.length<mx)L.push(k);else{toast(`You can only choose ${mx}. Unselect one first.`,false);return}(CC.lock=CC.lock||{}).sp=true;break}
    case'shuf':ccShuffle();toast('Shuffled. Change anything you like, or tick Keep and shuffle again.',false);break;
    case'lock':CC.lock=CC.lock||{};CC.lock[k]=t.checked;break;
    case'go':CC.st=+v;break;case'next':CC.st++;break;case'back':CC.st--;break;
    case'reset':if(t.dataset.sure){CC=ccNew()}else{t.dataset.sure=1;t.textContent='Sure? Click again';return}break;
    case'm':CC.m=v;if(v==='arr')CC.pool=[...CCARR];if(v==='roll'&&!CC.rolls)CC.pool=[0,0,0,0,0,0];if(v==='pb')for(const x of CCA)CC.pb[x]=Math.min(15,Math.max(8,+CC.pb[x]||8));if(CC.pre)ccPreset(CC.pre);break;
    case'roll':CC.rolls=ccRoll();CC.pool=CC.rolls.map(x=>x.t);if(CC.pre)ccPreset(CC.pre);break;
    case'pre':if(v){ccPreset(v);if(ST('ccPreCls')&&CC.cls!==v){CC.cls=v;CC.pick=[];CC.eq={};CC.fill={};CC.sub='';CC.subO=0}}else CC.pre='';break;
    case'pool':CC.pool[+t.dataset.i]=parseInt(v)||0;break;
    case'pb':CC.pb[k]=parseInt(v)||0;break;
    case'as':{const i=+v,o=CCA.find(x=>x!==k&&CC.as[x]===i);if(o)CC.as[o]=CC.as[k];CC.as[k]=i;break}
    case'sel':CC[k]=CC[k]===v?null:v;(CC.lock=CC.lock||{})[k]=!!CC[k];for(const x in CC.xp)if(x.startsWith(k+'|'))delete CC.xp[x];if(k==='race')CC.abx=[];for(const s in CC.swap)if(s.startsWith(k+'|'))delete CC.swap[s];break;
    case'cls':(CC.lock=CC.lock||{}).cls=true;if(CC.cls!==v){CC.cls=v;CC.pick=[];CC.eq={};CC.fill={};CC.sub='';CC.subO=0}break;
    case'sub':CC.sub=v;redraw=false;break;
    case'subs':(CC.lock=CC.lock||{}).sub=!!v;if(v==='\u0001'){CC.subO=1;CC.sub=''}else{CC.subO=0;CC.sub=v}break;
    case'pick':CC.pick=t.checked?[...new Set([...CC.pick,v])]:CC.pick.filter(x=>x!==v);break;
    case'xp':{const a=[...(CC.xp[k]||[])];a[+t.dataset.i]=v;CC.xp[k]=a;break}
    case'abx':{const a=[...CC.abx];a[+t.dataset.i]=v;CC.abx=a;break}
    case'swap':if(v)CC.swap[k]=v;else delete CC.swap[k];break;
    case'eq':CC.eq[k]=+v;break;case'fill':CC.fill[k]=v;redraw=false;break;
    case'bio':CC.bio[k]=v;redraw=false;break;
    case'unit':{const u=ccU(k),n=u==='met'?'imp':'met',x=uParse(k,CC.bio[k],u);if(x!=null)CC.bio[k]=uFmt(k,x,n);CC.bio[UN[k].k]=n;break}
    case'sug':{if(v){CC.bio[k]=[String(CC.bio[k]||'').trim(),v].filter(Boolean).join('\n')}break}
    case'rnd':{const cur=String(CC.bio[k]||''),L=(ccCh()[v]||[]).filter(x=>!cur.includes(x));if(!L.length){toast('You already have all of them.',false);return}CC.bio[k]=[cur.trim(),L[Math.floor(Math.random()*L.length)]].filter(Boolean).join('\n');break}
    case'rname':{const nm=ccRandName();if(!nm){toast('No name lists yet. Import a 5e.tools data folder (menu, Import homebrew) to roll names.',false);return}CC.bio.name=nm;break}
    case'make':ccMake();return}
  if(redraw){const y=$('mb').scrollTop;ccDraw();$('mb').scrollTop=a==='go'||a==='next'||a==='back'?0:y}}
['click','change','input'].forEach(ev=>document.addEventListener(ev,ccEv));
document.addEventListener('toggle',e=>{const d=e.target;if(CC&&d.dataset&&d.dataset.ccsrc&&d.dataset.fo==null)(CC.open=CC.open||{})[d.dataset.ccsrc]=d.open},true);
// ---- random name from the imported name lists (tables tagged nm:{race,opt}); no list for the race: any race's lists
function ccRandName(){const T=(((R.lib||{}).table)||[]).filter(d=>d.nm&&d.r&&d.r.length);if(!T.length)return'';
  const rn=String((ccGet('race')||{}).n||'').toLowerCase(),W=rn.split(/[^a-z]+/).filter(Boolean),pick=a=>a[Math.floor(Math.random()*a.length)];
  // words in a list's name besides gender and kind, like Duergar or Githyanki: prefer lists that name the chosen race
  const q=t=>t.nm.opt.toLowerCase().split(/[^a-z]+/).filter(w=>w&&!/^(male|female|adult|child|clan|family|surname|names?|general|virtue)$/.test(w)),own=t=>q(t).some(w=>W.includes(w));
  // the race's own lists (the most specific match: Half-Orc before Orc), else a race whose lists name it (Duergar → Dwarf), else every race
  const hit=t=>{const x=t.nm.race.toLowerCase();return rn.includes(x)||W.some(w=>w.startsWith(x))};let M=T.filter(hit);
  if(M.length){const L=Math.max(...M.map(t=>t.nm.race.length));M=M.filter(t=>t.nm.race.length===L)}else{const rs=new Set(T.filter(own).map(t=>t.nm.race));M=rs.size?T.filter(t=>rs.has(t.nm.race)):T}
  const sets={};for(const t of M)(sets[t.nm.race+'|'+t.src]=sets[t.nm.race+'|'+t.src]||[]).push(t);const S=pick(Object.values(sets));
  const sur=t=>/clan|family|surname/i.test(t.nm.opt);let F=S.filter(t=>!sur(t)&&!/child/i.test(t.nm.opt));if(!F.length)F=S.filter(t=>!sur(t));if(F.some(own))F=F.filter(own);
  let C=S.filter(sur);C=C.some(own)?C.filter(own):C.filter(t=>!q(t).length);
  const one=L=>L.length?String(pick(pick(L).r)[1]||'').trim():'';return[one(F),one(C)].filter(Boolean).join(' ')}
// ---- build the character
function ccMake(){const c=CC.cls;if(!c){CC.st=2;ccDraw();toast('Pick a class first.',false);return}
  const base=ccBase(),r=ccGet('race'),b=ccGet('bg'),D=CCD.lv,C=CCD.cc[c],on=d=>({ab:1,sp:1,sk:1,tl:1,lang:1,eq:1,gp:1,t:(d.t||[]).map(()=>1),ch:{}});
  const ch=blank();ch.name=(CC.bio.name||'').trim()||'New adventurer';addChar(ch,'Character created');
  for(const a of CCA)S.abil[a]=base[a];applyClass(c);S.level=1;S.lvLog=[c];S.sub=CC.sub||'';
  for(const n of CC.pick)S.skills[n]=1;for(const c of ccChoices()){for(const n of(CC.xp[c.key]||[]))if(n)S.skills[n]=1;S.fsk=S.fsk||{};S.fsk[fbase(c.tn)]=Array.from({length:c.n},(_,j)=>(CC.xp[c.key]||[])[j]||'')}
  const ap=(d,k)=>{if(!d)return;const x=JSON.parse(JSON.stringify(d));x.sk=(x.sk||[]).map(n=>CC.swap[k+'|'+skN(n)]||n);const src=k==='race'?x.n:`${x.n} (background)`;rbApply(x,on(x),JSON.parse(JSON.stringify(d)),src,k==='race',1)};
  ap(r,'race');ap(b,'bg');{const X=ccAbx();if(X)for(const a of new Set(CC.abx))if(a)S.abil[a]=(+S.abil[a]||0)+X.v}
  if(C&&C.pr&&C.pr.length)S.profLang=[S.profLang.trim(),`${c}: ${C.pr.join(', ')}`].filter(Boolean).join('\n');
  const hd=S.hd||8,hp=Math.max(1,hd+mod('con'));S.hp.max=S.hp.cur=hp;S.hpGain={1:hp};S.hpDie={};delete S.hpAuto;
  const L1=(((D&&D.cls[c])||{})[1]||{}).f||[];const sd=CC.sub&&subsFor(D,c).find(x=>x.name.toLowerCase()===CC.sub.toLowerCase());const S1=sd?((sd.lv||{})[1]||{}):{};
  if(!ST('autoFeat'))for(const[n,t,u]of[...L1.map(x=>[x[0],x[1],x[2]]),...(S1.f||[]).map(x=>[x[0],x[1],x[2]])]){const g=u||guessGrant(n,t);S.feats.push({id:nid(),title:n,source:sd&&(S1.f||[]).some(x=>x[0]===n)?`${CC.sub} 1`:`${c} 1`,text:t||'',grant:g?{name:'',mt:g.mt||'fixed',max:+g.max||1,ma:g.ma||'cha',mul:g.mul,add:g.add,reset:g.reset||'long'}:null})}
  for(const n of S1.sp||[])if(!S.spells.some(s=>s.n===n))S.spells.push({n,p:1});
  {const I=ccSpInfo(c),sp=CC.sp&&CC.sp.cls===c?CC.sp:{c:[],k:[]};const addS=(n,p)=>{if(S.spells.some(s=>s.n===n))return;const L=SP&&SP[n];if(L&&L.lib&&!(S.custom||[]).some(x=>x.n===n)){const q={...L};delete q.lib;delete q.k;delete q.own;S.custom=[...(S.custom||[]),q]}S.spells.push(p?{n,p:1}:{n})};for(const n of sp.c)addS(n,0);sp.k.forEach((n,i)=>addS(n,I.kind!=='book'||i<I.prep))}
  if(C){const parts=ccEqParts(c).filter(x=>!x.startsWith('⚠'));
    for(const p of parts.flatMap(p=>{const P=PACKC[p]&&packOf({n:p});return P?P.map(([q,n])=>q>1?`${q} × ${n}`:n):[p]})){const m=p.match(/^(\d+) × (.+)$/),n=m?m[2]:p,r=ccItem(n),it=r?itemOf(r.own?'item':(r.k||'item'),r):{name:n,text:'',src:c};if(m){it.qty=+m[1];if(r&&/ammunition/i.test(r.cat||''))it.wt=+((+it.wt||0)/it.qty).toFixed(3)}it.eq=1;pushItem(it)}}
  {const seen={};for(const t of S.items){const a=armorOf(t);if(!a&&!isWpn(t)){t.eq=0;continue}if(a){const k=a.shield?'s':'b';if(seen[k])t.eq=0;seen[k]=1}}if(ST('equip'))S.ac=S.acAuto=acCalc().ac}
  for(const f of['height','weight'])S[UN[f].k]=ccU(f);
  for(const k of['playerName','alignment','age','height','weight','eyes','skin','hair','appearance','backstory'])if(CC.bio[k])S[k]=CC.bio[k];
  for(const k of['traits','ideals','bonds','flaws'])if(CC.bio[k])S[k]=[String(S[k]||'').trim(),CC.bio[k]].filter(Boolean).join('\n');
  closeM();CC=null;save();render();toast(`${S.name} is ready. Check the sheet and fill in anything the creator couldn’t (languages you choose).`,false)}
(()=>{const st=document.createElement('style');st.textContent=`#ccw .cch{display:flex;align-items:center;gap:10px;flex-wrap:wrap}#ccw .cch h3{margin:0}#ccw .ccqt{font-size:12px;padding:2px 8px}#ccw .ccqt.on{border-color:var(--act)}#ccw .ccsum td:first-child{white-space:nowrap;vertical-align:top}#ccw .ccsum td{vertical-align:top}#ccw .ccsum .ccsn{width:100%;max-width:340px;font-weight:700}#ccw .ccnm{display:flex;gap:6px;align-items:center}#ccw .ccnm input{flex:1;min-width:0}#ccw .ccnm button{flex:none}#ccw .ccb:disabled{opacity:.45}
#ccw .ccq{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:2px 0 6px;font-size:13px}#ccw .ccq button{font-size:13px;padding:3px 10px}#ccw .cclk{display:inline-flex;align-items:center;gap:3px;border:1px solid var(--line,#ccc);border-radius:999px;padding:1px 8px 1px 4px;cursor:pointer}#ccw .cclk.on{border-color:var(--act);font-weight:700}#ccw .ccnav{display:flex;flex-wrap:nowrap;gap:2px;margin:4px 0 10px;box-shadow:inset 0 -1.5px 0 var(--bd);overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}#ccw .ccs{flex:1 0 auto;font-size:13px;padding:4px 7px 3px;min-height:30px;border:1.5px solid var(--line,#ccc);border-bottom:0;border-radius:8px 8px 0 0;background:var(--soft,transparent);white-space:nowrap}#ccw .ccs:hover{border-color:var(--bd)}#ccw .ccs.on{background:var(--paper);border-color:var(--bd);font-weight:700;position:relative;padding-bottom:4.5px}#ccw .ccb.on{background:var(--ink);color:var(--bg,#fff)}#ccw .ccsrc{border:1px solid var(--line);border-radius:8px;padding:4px 8px;margin:0 0 6px}#ccw .ccsrc summary{cursor:pointer;font-weight:700;padding:2px 0}#ccw .ccsrc[open] summary{margin-bottom:6px}
#ccw .ccg{display:flex;flex-wrap:wrap;gap:4px}#ccw .ccb{font-size:14px;padding:3px 9px}#ccw h4{margin:10px 0 4px}#ccw .ccinf{border:1px solid var(--line);border-radius:8px;padding:6px 10px;margin:0 0 8px}
#ccw .cct{border-collapse:collapse;width:100%}#ccw .cct td{padding:3px 6px;border-bottom:1px solid var(--line)}#ccw .ccn{width:58px}#ccw tr.ccdup{background:#fff6e0}#ccw tr.cchave td:first-child{font-weight:700}
#ccw .ccopt{margin:6px 0;padding:6px 0;border-bottom:1px solid var(--line)}#ccw .ccft{display:flex;gap:6px;margin-top:12px;position:sticky;bottom:0;background:var(--paper);padding:6px 0}#ccw .ccft button{white-space:nowrap}
#ccw label:not(.ccf){white-space:nowrap;display:inline-flex;align-items:center;gap:6px;width:auto;margin:0}#ccw input[type=checkbox],#ccw input[type=radio]{width:auto;margin:0;flex:none}#ccw .ccopt label{display:inline-flex}#ccw td{vertical-align:middle}
#ccw select[data-cc=xp],#ccw select[data-cc=abx]{width:var(--selw);max-width:100%;display:inline-block;margin:2px 4px 2px 0}#ccw select[data-cc=abx]{width:var(--selwm)}#ccw .cctt{border-bottom:1px dotted;cursor:help;align-self:flex-start}#ccw .ccf .uw input{flex:1;min-width:0}#ccw .ccbio{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}#ccw .ccf{display:flex;flex-direction:column;font-size:13px;margin:4px 0}#ccw textarea{width:100%}#ccw .ccdw{position:relative;display:flex;align-items:center}#ccw .ccdw input{flex:1;padding-right:34px}#ccw .ccdb{position:absolute;right:4px;border:0;background:none;min-height:0;padding:4px 8px;cursor:pointer}#ccw .ccdl{position:absolute;left:0;right:0;top:100%;z-index:20;max-height:220px;overflow:auto;background:var(--paper);border:1.5px solid var(--bd);border-radius:8px;box-shadow:0 6px 18px rgba(0,0,0,.25);display:flex;flex-direction:column;padding:4px}#ccw .ccdl[hidden]{display:none}#ccw .ccdl button{flex-shrink:0;text-align:left;border:0;background:none;min-height:0;padding:6px 10px;border-radius:6px;cursor:pointer}#ccw .ccdl button:hover{background:var(--soft)}#ccw .ccdl .note{padding:6px 10px}`;document.head.appendChild(st)})();
document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('#ccw input[data-tip]'))showTip(e.target)});
// equipment "any simple weapon" picker: own list (native datalists don't open everywhere)
const CCDL={};function ccDlShow(inp){const w=inp.closest('.ccdw'),box=w&&w.querySelector('.ccdl');if(!box)return;const k=inp.dataset.k,q=inp.value.split(',').pop().trim().toLowerCase(),L=(CCDL[k]||[]).filter(n=>!q||n.toLowerCase().includes(q));box.innerHTML=L.length?L.map(n=>`<button type="button" data-dlv="${esc(n)}">${esc(n)}</button>`).join(''):'<span class="note">No match. Whatever you type is used as the item name.</span>';box.hidden=false}
function ccDlHide(){document.querySelectorAll('#ccw .ccdl').forEach(b=>b.hidden=true)}
document.addEventListener('focusin',e=>{const t=e.target;if(t.matches&&t.matches('#ccw input[data-cc=fill]'))ccDlShow(t)});
document.addEventListener('input',e=>{const t=e.target;if(t.matches&&t.matches('#ccw input[data-cc=fill]'))ccDlShow(t)});
document.addEventListener('focusout',e=>{const t=e.target;if(t.matches&&t.matches('#ccw input[data-cc=fill]'))setTimeout(()=>{if(!document.activeElement||!document.activeElement.closest||!document.activeElement.closest('.ccdw'))ccDlHide()},150)});
document.addEventListener('mousedown',e=>{const b=e.target.closest&&e.target.closest('#ccw [data-dlv],#ccw [data-dl]');if(!b)return;e.preventDefault();const w=b.closest('.ccdw'),inp=w.querySelector('input');if(b.dataset.dl!=null){const box=w.querySelector('.ccdl');if(box.hidden){inp.focus();ccDlShow(inp)}else box.hidden=true;return}const parts=inp.value.split(',');parts[parts.length-1]=(parts.length>1?' ':'')+b.dataset.dlv;inp.value=parts.join(',');CC.fill[inp.dataset.k]=inp.value;w.querySelector('.ccdl').hidden=true;inp.focus()});
document.addEventListener('focusout',e=>{if(e.target.matches&&e.target.matches('#ccw input[data-tip]'))hideTip()});

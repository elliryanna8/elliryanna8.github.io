/* Fill the free 2014 5e fillable character sheet (Wizards of the Coast) with a character snapshot.
   The sheet itself is never bundled: the player picks their own copy, this fills its form fields and
   hands back a still-editable PDF. Works with pdf-lib (vendor/pdflib) in the browser and in Node tests.
   Field names are matched loosely (case, extra spaces), since copies of the sheet differ in trailing spaces. */
(function(root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.SheetPdf=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const nk=s=>String(s||'').trim().replace(/\s+/g,' ').toLowerCase();
  const AB=['str','dex','con','int','wis','cha'];
  // [big box, small oval] by name; which is which is checked from the widget sizes (see abilBoxes)
  const ABF={str:['STR','STRmod'],dex:['DEX','DEXmod'],con:['CON','CONmod'],int:['INT','INTmod'],wis:['WIS','WISmod'],cha:['CHA','CHamod']};
  const SAVEF={str:['ST Strength','Check Box 11'],dex:['ST Dexterity','Check Box 18'],con:['ST Constitution','Check Box 19'],int:['ST Intelligence','Check Box 20'],wis:['ST Wisdom','Check Box 21'],cha:['ST Charisma','Check Box 22']};
  // the sheet's skill order (alphabetical) with its field names; proficiency boxes are Check Box 23 to 40 in this order
  const SKF=[['Acrobatics','Acrobatics'],['Animal Handling','Animal'],['Arcana','Arcana'],['Athletics','Athletics'],['Deception','Deception'],['History','History'],['Insight','Insight'],['Intimidation','Intimidation'],['Investigation','Investigation'],['Medicine','Medicine'],['Nature','Nature'],['Perception','Perception'],['Performance','Performance'],['Persuasion','Persuasion'],['Religion','Religion'],['Sleight of Hand','SleightofHand'],['Stealth','Stealth'],['Survival','Survival']];
  const WPN=[['Wpn Name','Wpn1 AtkBonus','Wpn1 Damage'],['Wpn Name 2','Wpn2 AtkBonus','Wpn2 Damage'],['Wpn Name 3','Wpn3 AtkBonus','Wpn3 Damage']];
  const DSS=['Check Box 12','Check Box 13','Check Box 14'],DSF=['Check Box 15','Check Box 16','Check Box 17'];
  // a PDF missing more than two of these isn't the 2014 sheet
  const CORE=['CharacterName','ClassLevel','STR','STRmod','DEXmod','Check Box 11','HPMax','AC','Equipment','Features and Traits','Spells 1014','SlotsTotal 19'];
  // text boxes that take paragraphs: wrapped, 6 to 10 pt, scrolling past the box rather than cut
  const LONG=['AttacksSpellcasting','ProficienciesLang','Equipment','Features and Traits','PersonalityTraits','Ideals','Bonds','Flaws','Allies','Backstory','Feat+Traits','Treasure'];
  // spell lines by level, top to bottom, for when the page layout can't be read (the sheet numbers them out of order)
  const R=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
  const SPELLS_BY_NAME={0:[1014,...R(1016,1022)],1:[1015,...R(1023,1033)],2:[1046,...R(1034,1045)],3:[1048,1047,...R(1049,1058)],4:[1061,1060,...R(1062,1070)],5:[1074,1073,...R(1075,1081)],6:[1083,1082,...R(1084,1090)],7:[1092,1091,...R(1093,1099)],8:[1101,1100,...R(1102,1106)],9:[1108,1107,...R(1109,1113)]};

  // characters the standard Helvetica font (WinAnsi) can't draw get a plain stand-in, never dropped silently
  const SUB={'\u2212':'-','\u2010':'-','\u2011':'-','\u00a0':' ','\u2009':' ','\u202f':' ','\u2605':'*','\u2606':'*','\u2713':'x','\u2714':'x','\u2717':'x','\u2265':'>=','\u2264':'<=','\u2192':'->','\u2190':'<-','\u00bd':'1/2','\u2153':'1/3','\u00bc':'1/4','\u2154':'2/3','\u00be':'3/4','\u2032':"'",'\u2033':'"','\u2248':'~','\u2260':'!=','\u2026':'...','\t':' '};
  function cleaner(charset){const ok=charset?new Set(charset):null;return s=>{s=String(s??'').replace(/\r\n?/g,'\n');if(!ok)return s;let o='';for(const ch of s){const c=ch.codePointAt(0);if(ch==='\n'||ok.has(c)){o+=ch;continue}if(SUB[ch]!=null){o+=SUB[ch];continue}const b=ch.normalize('NFKD').replace(/[\u0300-\u036f]/g,'');if(b&&b!==ch&&[...b].every(x=>ok.has(x.codePointAt(0)))){o+=b;continue}if(/\p{Extended_Pictographic}|[\u200b-\u200f\ufe0f]/u.test(ch))continue;o+='?'}return o}}

  // every form field by loose name
  function index(form){const m=new Map();for(const f of form.getFields()){const k=nk(f.getName());if(!m.has(k))m.set(k,f)}return m}
  function check(L,form){const I=index(form),missing=CORE.filter(n=>!I.has(nk(n)));return{ok:missing.length<=2,missing,count:I.size}}
  async function inspect(L,bytes){let doc;try{doc=await L.PDFDocument.load(bytes,{ignoreEncryption:true})}catch(e){return{ok:false,missing:CORE.slice(),count:0,error:'unreadable'}}let form;try{form=doc.getForm()}catch(e){return{ok:false,missing:CORE.slice(),count:0}}return check(L,form)}

  // where each field sits: {x,y,width,height,page}
  function geometry(L,doc){const pages=doc.getPages(),pageOf=new Map();pages.forEach((p,i)=>{let an=null;try{an=p.node.Annots()}catch(e){}if(!an)return;for(let j=0;j<an.size();j++)pageOf.set(String(an.get(j)),i)});
    return f=>{let ws=[];try{ws=f.acroField.getWidgets()}catch(e){}if(!ws.length)return null;let r;try{r=ws[0].getRectangle()}catch(e){return null}let ref=f.ref;try{const k=f.acroField.dict.get(L.PDFName.of('Kids'));if(k&&k.size&&k.size())ref=k.get(0)}catch(e){}let page=pageOf.has(String(ref))?pageOf.get(String(ref)):-1;if(page<0){try{const P=ws[0].P();if(P)page=pages.findIndex(p=>p.ref===P||String(p.ref)===String(P))}catch(e){}}return{x:r.x,y:r.y,width:r.width,height:r.height,page}}}
  const area=g=>g?g.width*g.height:0,cx=g=>g.x+g.width/2,cy=g=>g.y+g.height/2;

  // ability boxes: the modifier goes in the bigger box and the score in the smaller oval, whatever the names say
  function abilBoxes(I,G){const out={};for(const a of AB){const[p,q]=ABF[a],fp=I.get(nk(p)),fq=I.get(nk(q));if(!fp&&!fq)continue;const gp=fp&&G(fp),gq=fq&&G(fq);let big=fp,small=fq;if(gp&&gq&&Math.abs(area(gp)-area(gq))>1)[big,small]=area(gp)>=area(gq)?[fp,fq]:[fq,fp];out[a]={mod:big,score:small}}return out}

  // spell lines by level, read from the page: each line belongs to the nearest level header (its Slots Total box) above it
  // in the same column; lines above the 1st level header are cantrips. Falls back to the sheet's known numbering.
  function spellLines(I,G){
    const sp=[...I.entries()].filter(([k])=>/^spells \d+$/.test(k)).map(([k,f])=>({k,f,g:G(f),num:+k.split(' ')[1]}));
    const hd=[];for(let l=1;l<=9;l++){const f=I.get('slotstotal '+(18+l)),g=f&&G(f);if(g)hd.push({l,g})}
    const fromNames=()=>{const by={};for(let l=0;l<=9;l++)by[l]=SPELLS_BY_NAME[l].map(n=>{const f=I.get('spells '+n);return f?{f,g:f&&G(f)}:null}).filter(Boolean);return{by,how:'names'}};
    if(sp.length<30||hd.length<9||sp.some(s=>!s.g)||hd.some(h=>h.g.page!==sp[0].g.page))return fromNames();
    // columns from the line positions
    const xs=sp.map(s=>s.g.x).sort((a,b)=>a-b),cols=[];for(const x of xs){const c=cols[cols.length-1];if(c&&x-c.last<40)c.last=x;else cols.push({first:x,last:x})}
    for(const c of cols){const mem=sp.filter(s=>s.g.x>=c.first-1&&s.g.x<=c.last+1);c.min=Math.min(...mem.map(s=>s.g.x));c.max=Math.max(...mem.map(s=>s.g.x+s.g.width))}
    const colOf=g=>{const x=cx(g);let i=cols.findIndex(c=>x>=c.min-10&&x<=c.max+10);if(i<0){let best=1e9;cols.forEach((c,j)=>{const d=Math.abs(x-(c.min+c.max)/2);if(d<best){best=d;i=j}})}return i};
    const H=hd.map(h=>({...h,col:colOf(h.g)})),by={};for(let l=0;l<=9;l++)by[l]=[];
    for(const s of sp){const col=colOf(s.g),above=H.filter(h=>h.col===col&&cy(h.g)>cy(s.g));const h=above.sort((a,b)=>cy(a.g)-cy(b.g))[0];by[h?h.l:0].push(s)}
    for(let l=0;l<=9;l++)by[l].sort((a,b)=>cy(b.g)-cy(a.g)||a.g.x-b.g.x);
    if(by[0].length<4||by[0].length>12||[1,2,3,4,5,6,7,8,9].some(l=>by[l].length<4))return fromNames();
    return{by,how:'layout'};
  }
  // the prepared circle left of each spell line (same page, same row)
  function prepBoxes(I,G,lines,taken){const boxes=[];for(const[k,f]of I){if(taken.has(k)||!/^check ?box/.test(k))continue;const g=G(f);if(g)boxes.push({k,f,g})}
    const used=new Set(),out=new Map();for(let l=1;l<=9;l++)for(const s of lines[l]){if(!s.g)continue;let best=null,bd=1e9;for(const b of boxes){if(used.has(b.k)||b.g.page!==s.g.page)continue;const dy=Math.abs(cy(b.g)-cy(s.g)),dx=s.g.x-(b.g.x+b.g.width);if(dy>Math.max(4,s.g.height*.75)||dx<-6||dx>40)continue;const d=dy*3+Math.abs(dx);if(d<bd){bd=d;best=b}}if(best){used.add(best.k);out.set(s,best.f)}}return out}

  // word wrap at a size: lines that fit the width (a word longer than the width is split)
  function wrap(font,text,size,width){const W=new Map(),w=x=>{let v=W.get(x);if(v==null){v=font.widthOfTextAtSize(x,size);W.set(x,v)}return v},sp=w(' '),out=[];
    for(const para of String(text).split('\n')){if(!para){out.push('');continue}let line='',lw=0;for(let word of para.split(' ')){let ww=w(word);
        while(ww>width&&word.length>1){if(line){out.push(line);line='';lw=0}let i=1;while(i<word.length&&font.widthOfTextAtSize(word.slice(0,i+1),size)<=width)i++;out.push(word.slice(0,i));word=word.slice(i);ww=w(word)}
        if(!line){line=word;lw=ww}else if(lw+sp+ww<=width){line+=' '+word;lw+=sp+ww}else{out.push(line);line=word;lw=ww}}out.push(line)}return out}
  // the biggest size from 10 down to 6 pt that fits the box; at 6 pt the rest scrolls inside the box
  function fitText(font,text,width,height){width=Math.max(10,width);height=Math.max(6,height);let lines=[];for(let size=10;size>=6;size-=.5){lines=wrap(font,text,size,width);if(lines.length*font.heightAtSize(size)<=height||size<=6)return{size,lines}}return{size:6,lines}}

  // fill a copy of the sheet; d is a plain snapshot (see pdfSnap in js/sheet/pdfexport.js). Returns {bytes, missing, overflow, how}
  async function fill(L,bytes,d,opt={}){
    const doc=await L.PDFDocument.load(bytes,{ignoreEncryption:true});const form=doc.getForm();
    const chk=check(L,form);if(!chk.ok){const e=new Error('not the 2014 sheet');e.code='notSheet';e.missing=chk.missing;throw e}
    const I=index(form),G=geometry(L,doc),font=await doc.embedFont(L.StandardFonts.Helvetica),clean=cleaner(font.getCharacterSet?font.getCharacterSet():null);
    const missing=[],longSet=new Set(LONG.map(nk)),taken=new Set();
    // the real sheet's fields have no font setting of their own (they use the form's), and pdf-lib can only resize a field that has one
    let formDA='/Helv 0 Tf 0 g';try{const a=doc.catalog.lookup(L.PDFName.of('AcroForm')),v=a&&a.lookup(L.PDFName.of('DA'));if(v&&v.decodeText&&/Tf/.test(v.decodeText()))formDA=v.decodeText()}catch(e){}
    const ownDA=f=>{try{if(!f.acroField.getDefaultAppearance())f.acroField.setDefaultAppearance(formDA)}catch(e){}};
    // tick a box keeping the sheet's own look for it (pdf-lib would redraw it plainly and drop its empty look)
    const tickF=f=>{try{const on=f.acroField.getOnValue();const keeps=f.acroField.getWidgets().every(w=>{const ap=w.dict.lookup(L.PDFName.of('AP')),N=ap&&ap.lookup(L.PDFName.of('N'));return N&&N.get&&N.get(on)});if(on&&keeps){f.acroField.setValue(on);form.markFieldAsClean(f.ref);return}}catch(e){}f.check()};
    const isText=f=>f instanceof L.PDFTextField,isBox=f=>f instanceof L.PDFCheckBox;
    // long text: pdf-lib wraps text slowly (seconds for a long backstory), so wrap it here, draw the box from the wrapped
    // lines, then store the original text as the value, so the box still reflows when edited
    const wrapped=[];
    const putF=(f,v,name)=>{if(!f){missing.push(name);return}taken.add(nk(f.getName()));if(!isText(f)){missing.push(name);return}const t=clean(v);if(!t)return;ownDA(f);try{const ml=f.getMaxLength();if(ml!=null&&t.length>ml)f.setMaxLength(undefined)}catch(e){}
      if(longSet.has(nk(name))||t.includes('\n')){try{f.enableMultiline()}catch(e){}const g=G(f);if(g){const fit=fitText(font,t,g.width-6,g.height-4);try{f.setFontSize(fit.size)}catch(e){}f.setText(fit.lines.join('\n'));wrapped.push([f,t]);return}}
      // one line: shrink a fixed font size when the text is wider than the box (a size of 0 already shrinks to fit)
      try{const da=String(f.acroField.getDefaultAppearance()||''),m=da.match(/([\d.]+)\s+Tf/),ds=m?+m[1]:0,g=G(f);if(ds>0&&g){const wd=font.widthOfTextAtSize(t,ds);if(wd>g.width-4)f.setFontSize(Math.max(4,Math.floor((g.width-4)/wd*ds*2)/2))}}catch(e){}
      f.setText(t)};
    const put=(name,v)=>{if(v==null||v==='')return;putF(I.get(nk(name)),String(v),name)};
    const tick=(name,on)=>{const f=I.get(nk(name));if(f)taken.add(nk(name));if(!on)return;if(!f||!isBox(f)){missing.push(name);return}tickF(f)};
    const s=v=>v==null?'':String(v);
    // page 1
    put('CharacterName',d.name);put('ClassLevel',d.classLevel);put('Background',d.background);put('PlayerName',d.playerName);put('Race',d.race);put('Alignment',d.alignment);put('XP',d.xp);
    put('Inspiration',d.insp?'Yes':'');put('ProfBonus',d.pb);put('AC',d.ac);put('Initiative',d.init);put('Speed',d.speed);
    put('HPMax',d.hp&&d.hp.max);put('HPCurrent',d.hp&&d.hp.cur);put('HPTemp',d.hp&&+d.hp.temp?d.hp.temp:'');put('HDTotal',d.hdTotal);put('HD',d.hdLeft);
    const AX=abilBoxes(I,G);for(const a of AB){const v=(d.abil||{})[a];if(!v)continue;const x=AX[a];if(!x){missing.push(ABF[a][0]);continue}if(x.mod)putF(x.mod,s(v.mod),ABF[a][0]);if(x.score)putF(x.score,s(v.score),ABF[a][1])}
    for(const a of AB){const v=(d.saves||{})[a];if(!v)continue;put(SAVEF[a][0],v.v);tick(SAVEF[a][1],!!v.prof)}
    SKF.forEach(([n,fname],i)=>{const v=(d.skills||[]).find(x=>x.n===n);if(!v)return;put(fname,v.v);tick('Check Box '+(23+i),!!v.prof)});
    put('Passive',d.passive);
    DSS.forEach((n,i)=>tick(n,d.ds&&i<d.ds.s));DSF.forEach((n,i)=>tick(n,d.ds&&i<d.ds.f));
    const atks=(d.attacks||[]).filter(a=>a&&(a.name||a.bonus||a.dmg));atks.slice(0,3).forEach((a,i)=>{put(WPN[i][0],a.name);put(WPN[i][1],a.bonus);put(WPN[i][2],a.dmg)});
    put('AttacksSpellcasting',[atks.slice(3).map(a=>[a.name,a.bonus,a.dmg].map(x=>s(x).trim()||'-').join(' | ')).join('\n'),s(d.atkNotes).trim()].filter(Boolean).join('\n\n'));
    for(const c of['cp','sp','ep','gp','pp'])put(c.toUpperCase(),d.coins&&+d.coins[c]?d.coins[c]:'');
    put('ProficienciesLang',d.profLang);put('Equipment',d.equipment);put('Features and Traits',d.features);
    put('PersonalityTraits',d.traits);put('Ideals',d.ideals);put('Bonds',d.bonds);put('Flaws',d.flaws);
    // page 2
    put('CharacterName 2',d.name);for(const k of['Age','Height','Weight','Eyes','Skin','Hair'])put(k,d[k.toLowerCase()]);put('Allies',d.allies);put('Backstory',d.backstory);put('Treasure',d.treasure);
    // page 3
    const overflow=[];let how='none';
    if(d.cast){put('Spellcasting Class 2',d.cast.cls);put('SpellcastingAbility 2',d.cast.ab);put('SpellSaveDC 2',d.cast.dc);put('SpellAtkBonus 2',d.cast.atk);
      for(const x of d.slots||[]){if(!(x.l>=1&&x.l<=9))continue;if(+x.total)put('SlotsTotal '+(18+x.l),x.total);if(+x.used)put('SlotsRemaining '+(18+x.l),x.used)}
      const SL=spellLines(I,G);how=SL.how;const prep=SL.how==='layout'?prepBoxes(I,G,SL.by,taken):new Map();
      for(let l=0;l<=9;l++){const want=(d.spells||[]).filter(x=>(+x.l||0)===l),lines=SL.by[l]||[];want.forEach((x,i)=>{const ln=lines[i];if(!ln){overflow.push(x);return}putF(ln.f,x.n,ln.k);if(l&&x.p){const b=prep.get(ln);if(b&&isBox(b))tickF(b)}})}}
    // page 2's additional features also carry the spells that had no line left
    const more=overflow.length?'Spells that didn\u2019t fit on the spell page:\n'+[0,1,2,3,4,5,6,7,8,9].map(l=>{const a=overflow.filter(x=>(+x.l||0)===l);return a.length?`${l?'Level '+l:'Cantrips'}: ${a.map(x=>x.n+(l&&x.p?' (prepared)':'')).join(', ')}`:''}).filter(Boolean).join('\n'):'';
    put('Feat+Traits',[s(d.addFeatures).trim(),more].filter(Boolean).join('\n\n'));
    // the character picture, when the sheet has the picture button
    if(d.image&&d.image.bytes){const f=I.get('character image');if(f&&f instanceof L.PDFButton){try{const img=/png/i.test(d.image.type||'')?await doc.embedPng(d.image.bytes):await doc.embedJpg(d.image.bytes);f.setImage(img)}catch(e){missing.push('CHARACTER IMAGE')}}}
    for(const[f,t]of wrapped){try{f.updateAppearances(font);f.acroField.setValue(L.PDFHexString.fromText(t));form.markFieldAsClean(f.ref)}catch(e){f.setText(t)}}
    form.updateFieldAppearances(font);
    const out=await doc.save({updateFieldAppearances:false});
    return{bytes:out,missing:[...new Set(missing)],overflow,how};
  }
  return{fill,inspect,check,cleaner,index,CORE,LONG,SKF,SAVEF,ABF,WPN,SPELLS_BY_NAME,normKey:nk};
});

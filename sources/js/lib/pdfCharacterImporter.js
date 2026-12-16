/* Compendium-first helpers for importing filled 5e character sheets. */
(function(root, factory) {
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.PdfCharacterImporter=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const norm=s=>String(s||'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,"'").replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
  function distance(a,b){const p=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let prev=p[0];p[0]=i;for(let j=1;j<=b.length;j++){const old=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,prev+(a[i-1]===b[j-1]?0:1));prev=old}}return p[b.length]}
  function resolveEntry(name,entries){const q=norm(name);if(!q)return null;const list=(entries||[]).filter(x=>x&&x.n);const exact=list.find(x=>norm(x.n)===q);if(exact)return{entry:exact,match:'exact'};const candidates=list.map(entry=>({entry,d:distance(q,norm(entry.n))})).filter(x=>x.d>0&&x.d<=2&&q.length>=6).sort((a,b)=>a.d-b.d);if(candidates.length&&(!candidates[1]||candidates[0].d<candidates[1].d))return{entry:candidates[0].entry,match:'fuzzy'};return null}
  function quantityAndName(s){let x=String(s||'').trim(),qty=1;let m=x.match(/\s*[x×]\s*(\d+)\s*$/i)||x.match(/\s+(\d+)\s*$/);if(m){qty=Math.max(1,+m[1]);x=x.slice(0,m.index).trim()}return{name:x,qty}}
  // PDF equipment fields are often a single run-on string. Longest catalog names
  // are matched first; unmatched spans are retained as custom entries, never dropped.
  function parseEquipment(text,catalogs){
    const entries=[...(catalogs&&catalogs.items||[]),...(catalogs&&catalogs.magicitems||[])].filter(x=>x&&x.n).sort((a,b)=>norm(b.n).length-norm(a.n).length);
    const source=String(text||'').trim();if(!source)return[];
    const alias={'hempen rope':'Rope, hempen (50 feet)','common clothes':'Clothes, common'};
    const lines=source.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(lines.length>1)return lines.map(line=>{const q=quantityAndName(line),target=alias[norm(q.name)]||q.name,r=resolveEntry(target,entries);return r?{name:r.entry.n,qty:q.qty,entry:r.entry,match:r.match}:{name:q.name,qty:q.qty,custom:true}});
    let raw=source.replace(/\s+/g,' ').trim();
    const lower=raw.toLowerCase(),out=[];let i=0,customStart=0;
    const flushCustom=end=>{const part=raw.slice(customStart,end).trim().replace(/^[,;]+|[,;]+$/g,'').trim();if(part)out.push(...splitCustom(part));};
    const splitCustom=part=>{const chunks=part.split(/\s{2,}|\s*[,;]\s*/).map(x=>x.trim()).filter(Boolean);return chunks.map(x=>{const q=quantityAndName(x);return{name:q.name,qty:q.qty,custom:true}})};
    while(i<raw.length){let found=null;
      for(const e of entries){const n=e.n;const re=new RegExp('^'+n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|\\s|[,;])','i');const rest=raw.slice(i);const m=rest.match(re);const prev=raw.slice(0,i).match(/([A-Za-z]+)\s*$/);const next=rest.slice(m?m[0].length:0).match(/^\s+([A-Za-z]+)/);if(m&&!(norm(n)==='map'&&next&&next[1].toLowerCase()==='of')&&!(norm(n)==='rope'&&prev&&prev[1].toLowerCase()==='hempen')){found={entry:e,len:m[0].length};break}}
      if(found){flushCustom(i);let end=i+found.len;const tail=raw.slice(end);const qm=tail.match(/^\s*[x×]\s*(\d+)/i)||tail.match(/^\s+(\d+)(?=\s|$)/);let qty=1;if(qm){qty=Math.max(1,+qm[1]);end+=qm[0].length}out.push({name:found.entry.n,qty,entry:found.entry,match:'exact'});i=end;while(i<raw.length&&/[\s,;]+/.test(raw[i]))i++;customStart=i;continue}
      // Search ahead for the next catalog item, preserving the preceding custom span.
      let next=-1;for(let j=i+1;j<raw.length;j++){if(entries.some(e=>new RegExp('^'+e.n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?=$|\\s|[,;])','i').test(raw.slice(j)))){next=j;break}}
      if(next<0){i=raw.length;break}i=next;
    }
    flushCustom(raw.length);
    return out;
  }
  function resolveSpells(names,entries){return(names||[]).map(name=>({name,...(resolveEntry(name,entries)||{entry:null,match:'unmatched'})}));}
  // Trait names as the sheet compares them: "Darkvision (60 ft.)", "Darkvision 60 ft" and "Darkvision" are one trait.
  function traitKey(n){return norm(String(n||'').replace(/\s*\([^)]*\)\s*$/,'')).replace(/\s+\d+\s*(?:ft|feet)$/,'').trim()}
  // Features split from the PDF: ones the sheet already adds automatically (race, background, class levels) go to `auto`, the rest stay custom.
  function splitAutoTraits(feats,autoNames){const A=new Set((autoNames||[]).map(traitKey).filter(Boolean)),auto=[],custom=[];for(const f of feats||[])((f&&f.title&&!f.grant&&A.has(traitKey(f.title)))?auto:custom).push(f);return{auto,custom}}
  // "Quarterstaff(1h)", "Quarterstaff (2h)", "Daggers", "Dagger (thrown)" all belong to the weapon item.
  function attackMatchesWeapon(attack,item){const a=norm(attack),w=norm(String(item||'').replace(/\s*\([^)]*\)\s*$/,''));if(!a||!w||!a.startsWith(w))return false;return/^(?:s|es)?(?:\s+(?:1h|2h|one handed|two handed|versatile|thrown|melee|ranged))*$/.test(a.slice(w.length))}
  return{normalizeName:norm,distance,resolveEntry,parseEquipment,resolveSpells,traitKey,splitAutoTraits,attackMatchesWeapon};
});

const mod=a=>Math.floor((S.abil[a]-10)/2);
const pb=()=>2+Math.floor((S.level-1)/4);
const bn=(g,k)=>{const b=S.bon||{};return +((k!=null?(b[g]||{})[k]:b[g])||0)||0};
const skillV=(n,a)=>mod(a)+pb()*(S.skills[n]||0)+bn('sk',n);const saveV=a=>mod(a)+(S.saves.includes(a)?pb():0)+bn('sv',a);const initV=()=>mod('dex')+bn('init');const ppV=()=>10+skillV('Perception','wis')+bn('pp');
let CAB=null;const cab=()=>CAB||S.castAb;const cmod=()=>mod(cab());
// a spell from a second spellcasting class uses that class's ability
function spAb(sp){const cs=classes().filter(x=>x.prog&&x.prog!=='none');if(cs.length<2||!sp||!Array.isArray(sp.cl)||!sp.cl.length||sp.cl.includes(S.cls))return S.castAb;const m=cs.find(x=>sp.cl.includes(x.cls));return m?m.ab:S.castAb}
function withAb(sp,f){const o=CAB;CAB=spAb(sp);try{return f()}finally{CAB=o}}
const dc=()=>8+pb()+cmod();const atk=()=>pb()+cmod();
// multiclassing: S.cls/S.sub is the first class, S.mc the others [{cls,sub,lv}], S.level the character level
function mcSum(){return(S.mc||[]).reduce((a,m)=>a+(+m.lv||0),0)}
function clsInfo(c){const m=myCls(c);if(m)return{hd:m.hd||8,sv:m.sv||[],prog:m.prog||'none',ab:m.ab||'int'};if(CL[c]){const[h,sv,pr,ab]=CL[c];return{hd:h,sv,prog:pr,ab}}return{hd:8,sv:[],prog:'none',ab:'int'}}
function classes(){const r=[{cls:S.cls,sub:S.sub||'',lv:Math.max(1,S.level-mcSum()),prog:S.prog,ab:S.castAb,hd:S.hd,main:1}];for(const m of S.mc||[]){const i=clsInfo(m.cls);r.push({cls:m.cls,sub:m.sub||'',lv:+m.lv||1,prog:i.prog,ab:i.ab,hd:i.hd})}return r}
function withLv(list,c,d){const r=list.map(x=>({...x}));const x=r.find(x=>x.cls===c);if(x)x.lv+=d;else if(d>0){const i=clsInfo(c);r.push({cls:c,sub:'',lv:d,prog:i.prog,ab:i.ab,hd:i.hd})}return r.filter(x=>x.lv>0)}
function slotsOne(prog,L,cls){if(prog==='full')return FULL[L];if(prog==='half')return L<2?(/^artificer\b/i.test(cls||'')?FULL[1]:[]):FULL[Math.ceil(L/2)];if(prog==='third')return L<3?[]:FULL[Math.ceil(L/3)];return[]}
function casterLv(list){let L=0;for(const x of list)L+=x.prog==='full'?x.lv:x.prog==='half'?(/^artificer\b/i.test(x.cls)?Math.ceil(x.lv/2):Math.floor(x.lv/2)):x.prog==='third'?Math.floor(x.lv/3):0;return L}
function baseSlots(list){if(!Array.isArray(list))list=classes();const cs=list.filter(x=>/^(full|half|third)$/.test(x.prog));if(!cs.length)return[];if(cs.length===1)return slotsOne(cs[0].prog,cs[0].lv,cs[0].cls)||[];return FULL[Math.min(20,casterLv(cs))]||[]}
function hdText(){const g={};for(const x of classes())g[x.hd]=(g[x.hd]||0)+x.lv;return Object.keys(g).sort((a,b)=>b-a).map(d=>`${g[d]}d${d}`).join(' + ')}
function slotMax(){const b=baseSlots(),a=S.slotAdj||[];return Array.from({length:9},(_,i)=>Math.max(0,(b[i]||0)+(a[i+1]||0)))}
function pact(list){if(!Array.isArray(list))list=classes();const w=list.find(x=>x.prog==='pact');if(!w)return null;const p=pactAt(w.lv);return{n:Math.max(0,p.n+(S.pactAdj||0)),l:p.l}}
function pactAt(L){return{n:L<2?1:L<11?2:L<17?3:4,l:Math.min(5,Math.ceil(L/2))}}
function effBase(o){const L=S.level;switch(o.mt){case'level':return L;case'half':return Math.floor(L/2);case'halfup':return Math.ceil(L/2);case'pb':return pb();case'mod':return mod(o.ma||'cha');default:return+o.max||1}}
function effMax(o){const m=o.mul!=null&&o.mul!==''?+o.mul:1,a=+o.add||0;return Math.max(1,Math.floor(effBase(o)*(isNaN(m)?1:m))+a)}
function syncGrants(){const ids=new Set();for(const f of S.feats||[]){
    if(f.grant&&f.grant.autoDetected&&f.grant.detectedText!==String(f.text||'')){let known=null;try{known=autoGrant({n:f.title,t:f.text,src:f.source||''})}catch(e){}const d=known?{confidence:'high',resource:known}:ResourceDetector.detect(f.title,f.text);f.grant=d.confidence==='high'?{...d.resource,autoDetected:1,detectedText:String(f.text||'')}:null}
    if(!f.grant&&!f.resourceIgnored){let known=null;try{known=autoGrant({n:f.title,t:f.text,src:f.source||''})}catch(e){}const d=known?{confidence:'high',resource:known}:ResourceDetector.detect(f.title,f.text);if(d.confidence==='high')f.grant={...d.resource,autoDetected:1,detectedText:String(f.text||'')};}
    if(!f.grant)continue;ids.add(f.id);const g=f.grant;if(g.mt==='mod'&&g.add==null&&/equal to 1 \+ your/i.test(f.text||''))g.add=1;const mx=effMax(g);let r=S.res.find(r=>r.feat===f.id);if(!r){r={id:nid(),feat:f.id,cur:mx};S.res.push(r)}const full=r.max!=null&&r.cur>=r.max;Object.assign(r,{name:g.name||f.title||'Resource',mt:g.mt||'fixed',ma:g.ma||'cha',mul:g.mul,add:g.add,reset:g.reset||'long'});r.max=mx;r.cur=full?mx:Math.min(r.cur,mx)}
  S.res=S.res.filter(r=>!r.feat||ids.has(r.feat));for(const r of S.res)if(!r.feat&&r.mt&&r.mt!=='fixed'){const full=r.cur>=r.max;r.max=effMax(r);r.cur=full?r.max:Math.min(r.cur,r.max)}}
const USES=[['fixed','A fixed number'],['level','Your level'],['half','Half your level (round down)'],['halfup','Half your level (round up)'],['pb','Your proficiency bonus'],['mod','An ability modifier']];
function usesFields(o){return`<label>Uses<select id="gmt">${USES.map(([k,v])=>`<option value="${k}"${(o.mt||'fixed')===k?' selected':''}>${v}</option>`).join('')}</select></label><label>Number (if fixed)<input id="gmx" type="number" min="1" value="${+o.max||1}"></label><label>Times<input id="gmul" type="number" min="1" step="1" value="${o.mul||1}" title="Multiply, e.g. 5 × level for Lay on Hands"></label><label>Plus<input id="gadd" type="number" step="1" value="${+o.add||0}" title="Add, e.g. 1 + Charisma mod for Divine Sense"></label><label>Ability (if modifier)<select id="gma">${AB.map(a=>`<option value="${a}"${(o.ma||'cha')===a?' selected':''}>${ABN[a]}</option>`).join('')}</select></label><label>Resets on<select id="grs"><option value="short"${o.reset==='short'?' selected':''}>Short rest</option><option value="long"${o.reset!=='short'?' selected':''}>Long rest</option></select></label>`}
const readUses=()=>({mt:$('gmt').value,max:Math.max(1,parseInt($('gmx').value,10)||1),ma:$('gma').value,mul:Math.max(1,parseInt($('gmul').value,10)||1),add:parseInt($('gadd').value,10)||0,reset:$('grs').value});
const spell=n=>(S.custom||[]).find(x=>x.n===n)||(SP&&SP[n])||null;

// The demo character: never loaded by default, kept only in memory, never written to the saved roster
// (js/sheet/boot.js, js/sheet/core.js sample/noChar, js/sheet/storage.js save/memOnly, js/sheet/fields.js openCur/openDemo/addChar/restore)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const read = f => fs.readFileSync(path.join(__dirname, '../js/sheet', f), 'utf8');
const CORE = read('core.js').split('\n'), FIELDS = read('fields.js').split('\n'), STORAGE = read('storage.js').split('\n'), BOOT = read('boot.js').split('\n');
// a top-level function plus its indented continuation lines
function fn(src, name) { const i = src.findIndex(l => l.startsWith(`function ${name}(`)); assert.ok(i >= 0, `missing ${name}`); let j = i + 1; while (j < src.length && src[j].startsWith(' ')) j++; return src.slice(i, j).join('\n'); }
// from one top-level function up to the start of the next (sample() spans several unindented lines)
function upTo(src, name, next) { const i = src.findIndex(l => l.startsWith(`function ${name}(`)), j = src.findIndex(l => l.startsWith(`function ${next}(`)); assert.ok(i >= 0 && j > i, `missing ${name}`); return src.slice(i, j).join('\n'); }
function line(src, start) { const l = src.find(x => x.startsWith(start)); assert.ok(l, `missing ${start}`); return l; }
// boot.js lines that load the roster from storage and choose what to open
const bootLoad = [line(BOOT, 'if(!R||!R.chars)'), line(BOOT, 'for(const k in R.chars)'), line(BOOT, 'if(!R.chars[R.cur])'), line(BOOT, 'let S=')].join('\n').replace('let S=', 'S=');

function sandbox(stored) {
  const ctx = { stored: stored == null ? null : JSON.stringify(stored), writes: 0, idb: [], rendered: 0, toasts: [], hash: '' };
  vm.createContext(ctx);
  vm.runInContext(`
    const KEY='dnd5e-roster',OLD='dnd5e-old',PICM=new Map();let R=null,S=null,n=0;const hist=[],fut=[];
    const localStorage={getItem:k=>k===KEY?stored:null};
    const location={get hash(){return hash},set hash(v){hash=v}};
    const BASE={name:'',level:1,abil:{},pics:[],res:[],feats:[]};
    function norm(c){const o=JSON.parse(JSON.stringify(BASE));for(const k in c)if(c[k]!==undefined)o[k]=JSON.parse(JSON.stringify(c[k]));return o}
    function nid(){return 'n'+(++n)}
    function persist(){writes++;stored=JSON.stringify(R)}
    function picStore(id,d){PICM.set(id,d);idb.push(id)}
    function fxSync(){}function syncGrants(){}function syncAuto(){}function unre(){}
    function render(){rendered++}function toast(m){toasts.push(m)}
    ${line(STORAGE, 'const memOnly=')}
    ${fn(STORAGE, 'save')}
    ${upTo(CORE, 'sample', 'blank')}
    ${fn(CORE, 'blank')}
    ${fn(CORE, 'noChar')}
    ${['saveMeta', 'restore', 'switchTo', 'openCur', 'openDemo', 'addChar'].map(f => fn(FIELDS, f)).join('\n')}
    try{R=JSON.parse(localStorage.getItem(KEY))}catch(e){}
    ${bootLoad}
  `, ctx);
  return ctx;
}
const run = (ctx, code) => vm.runInContext(code, ctx);
const savedChars = ctx => ctx.stored ? Object.values(JSON.parse(ctx.stored).chars) : [];

test('an empty roster opens the start screen placeholder, not the demo', () => {
  const ctx = sandbox(null);
  assert.equal(run(ctx, 'R.cur'), null);
  assert.equal(run(ctx, 'S.isBlank'), 1);
  assert.equal(run(ctx, '!!S.isSample'), false);
  assert.equal(run(ctx, 'Object.keys(R.chars).length'), 0);
});

test('a demo left in storage by older versions is dropped on load', () => {
  const ctx = sandbox({ cur: 'sample', chars: { sample: { id: 'sample', isSample: 1, name: 'Wren Ashdown' } } });
  assert.equal(run(ctx, 'Object.keys(R.chars).length'), 0);
  assert.equal(run(ctx, 'S.isBlank'), 1);
});

test('a saved character opens as before', () => {
  const ctx = sandbox({ cur: 'a', chars: { a: { id: 'a', name: 'Mira' } } });
  assert.equal(run(ctx, 'S.name'), 'Mira');
  assert.equal(run(ctx, '!!S.isBlank'), false);
});

test('editing the demo or the placeholder never writes to the roster', () => {
  const ctx = sandbox(null);
  run(ctx, 'S.name="Typed on the start screen";save()');
  run(ctx, 'openDemo()');
  assert.equal(run(ctx, 'S.name'), 'Wren Ashdown');
  run(ctx, 'S.name="Changed";S.level=9;save();restore(JSON.stringify(S))');
  assert.equal(ctx.writes, 0);
  assert.equal(ctx.stored, null);
  assert.equal(run(ctx, 'Object.keys(R.chars).length'), 0);
});

test('reopening the demo starts fresh, so it cannot be saved over', () => {
  const ctx = sandbox(null);
  run(ctx, 'openDemo();S.name="Changed";save();openCur();openDemo()');
  assert.equal(run(ctx, 'S.name'), 'Wren Ashdown');
  assert.equal(run(ctx, 'S.level'), 5);
});

test('the demo leaves the saved roster and current character alone', () => {
  const ctx = sandbox({ cur: 'a', chars: { a: { id: 'a', name: 'Mira' } } });
  run(ctx, 'openDemo();S.name="Changed";save()');
  assert.equal(ctx.writes, 0);
  assert.equal(run(ctx, 'R.cur'), 'a');
  run(ctx, 'openCur()'); // "Start your own" goes back to the saved character
  assert.equal(run(ctx, 'S.name'), 'Mira');
  assert.deepEqual(savedChars(ctx).map(c => c.name), ['Mira']);
});

test('"Start your own" with no characters returns to the start screen', () => {
  const ctx = sandbox(null);
  run(ctx, 'openDemo();openCur()');
  assert.equal(run(ctx, 'S.isBlank'), 1);
});

test('a character made from the demo is a real, saved character', () => {
  const ctx = sandbox(null);
  run(ctx, 'openDemo();PICM.set("p1","data:image/jpeg;base64,AA");S.pics=["p1"];const c=JSON.parse(JSON.stringify(S));c.name="Copy";addChar(c,"Duplicated")');
  const saved = savedChars(ctx);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].name, 'Copy');
  assert.equal(saved[0].isSample, undefined);
  assert.deepEqual(ctx.idb, ['p1'], 'pictures added to the demo are stored once the copy is saved');
  run(ctx, 'S.level=7;save()');
  assert.equal(savedChars(ctx)[0].level, 7);
});

test('deleting the last character goes back to the start screen', () => {
  const ctx = sandbox({ cur: 'a', chars: { a: { id: 'a', name: 'Mira' } } });
  run(ctx, 'delete R.chars[S.id];R.cur=null;openCur()');
  assert.equal(run(ctx, 'S.isBlank'), 1);
  assert.deepEqual(savedChars(ctx), []);
});

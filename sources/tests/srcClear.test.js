// "Clear all custom sources" in the Custom sources popup (js/sheet/library.js srcView, js/sheet/events.js srcclr/srcclrok)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const LIB = fs.readFileSync(path.join(__dirname, '../js/sheet/library.js'), 'utf8').split('\n');
const EV = fs.readFileSync(path.join(__dirname, '../js/sheet/events.js'), 'utf8').split('\n');
function fn(src, name) { const i = src.findIndex(l => l.startsWith(`function ${name}(`)); assert.ok(i >= 0, `missing ${name}`); let j = i + 1; while (j < src.length && src[j].startsWith(' ')) j++; return src.slice(i, j).join('\n'); }
function kase(name) { const l = EV.find(x => x.startsWith(`  case'${name}':`)); assert.ok(l, `missing case ${name}`); return l; }

function sandbox(lib) {
  const ctx = { R: { lib }, fltBox: () => '', fltAll: () => {}, $: () => null, SRCG: [], LIBU: null, html: '', toasts: [], timers: [], pdfGone: [], refreshed: 0,
    DL: { KINDS: { spell: 'Spells', item: 'Items', monster: 'Monsters' } } };
  vm.createContext(ctx);
  vm.runInContext(`
    const LIBK=['race','bg','spell','monster','item','magicitem','feat','class','subclass','table'];
    function esc(s){return String(s)}
    function openM(h){html=h}
    function toast(m,u){LIBU=null;toasts.push([m,u])}
    function srcRefresh(){refreshed++}
    function pdfDel(s){pdfGone.push(s)}
    function setTimeout(f){timers.push(f)}
    function libPut(d){const L=R.lib[d.k]=R.lib[d.k]||[];L.push(d)}
    ${fn(LIB, 'srcGroups')}
    ${fn(LIB, 'srcView')}
    function act(a,k){switch(a){${kase('srcclr')}${kase('srcclrok')}}}
  `, ctx);
  return ctx;
}
const lib = () => ({
  spell: [{ k: 'spell', n: 'Zap', src: 'Book A' }, { k: 'spell', n: 'Mine', src: '' }],
  item: [{ k: 'item', n: 'Hat', src: 'Book B' }, { k: 'item', n: 'Cape', src: 'Book A' }],
  monster: [{ k: 'monster', n: 'Blob' }],
});

test('trash icon shows only when there are named sources', () => {
  let c = sandbox(lib()); c.srcView();
  assert.match(c.html, /class="mtr" data-a="srcclr" aria-label="Clear all custom sources"/);
  assert.ok(c.html.indexOf('mtr') < c.html.indexOf('<h3>'), 'trash icon sits before the title');
  c = sandbox({ spell: [{ k: 'spell', n: 'Mine', src: '' }] }); c.srcView();
  assert.doesNotMatch(c.html, /srcclr/);
});

test('confirm step names the source and entry counts', () => {
  const c = sandbox(lib()); c.act('srcclr');
  assert.match(c.html, /Clear all 2 custom sources\?/);
  assert.match(c.html, /removes 3 entries/);
  assert.match(c.html, /Characters keep what they already added/);
  assert.match(c.html, /Entries with no source stay/);
  assert.match(c.html, /class="bad" data-a="srcclrok">Clear all 2</);
  assert.doesNotMatch(c.html, /class="mtr"/);
  assert.match(c.html, /data-a="srcview">Cancel/);
});

test('clearing removes every sourced entry, keeps unsourced ones, offers undo, then drops kept PDFs', () => {
  const c = sandbox(lib()); c.srcView(); c.act('srcclrok');
  assert.deepEqual(c.R.lib.spell.map(d => d.n), ['Mine']);
  assert.deepEqual(c.R.lib.item, []);
  assert.deepEqual(c.R.lib.monster.map(d => d.n), ['Blob']);
  assert.equal(c.refreshed, 1);
  assert.deepEqual([...c.toasts.at(-1)], ['Cleared 2 custom sources (3). Characters keep what they added.', true]);
  assert.ok(c.LIBU && c.LIBU.spell.length === 1 && c.LIBU.item.length === 2);
  c.LIBU = null; c.timers[0]();
  assert.deepEqual([...c.pdfGone].sort(), ['Book A', 'Book B']);
});

test('no PDFs dropped when undo restored the entries', () => {
  const c = sandbox(lib()); c.srcView(); c.act('srcclrok');
  const g = c.LIBU; c.LIBU = null; for (const k in g) for (const d of g[k]) c.libPut(d);
  c.timers[0]();
  assert.deepEqual([...c.pdfGone], []);
});

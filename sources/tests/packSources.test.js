// pack import popup: entries that bring their own source are shown under it, and the button counts the real sources (js/importer.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '../js/importer.js'), 'utf8').split('\n');
function pick(names) {
  return names.map(n => { const l = SRC.find(x => x.startsWith(`function ${n}(`)); assert.ok(l, `missing ${n}`); return l; }).join('\n');
}
const LIBK = ['race', 'bg', 'spell', 'monster', 'item', 'magicitem', 'feat', 'class', 'subclass'];
// a pack like "Save homebrew as a pack" writes: most entries carry their source, one has none
function pack(extra = {}) {
  const S = { src: 'homebrew-pack.json', book: 'homebrew pack', book0: 'homebrew pack', ...extra };
  for (const k of LIBK) S[k] = [];
  S.race = [{ n: 'Aarakocra (MPMM)', src: 'Monsters of the Multiverse' }, { n: 'Plainfolk' }, { n: 'Aven', src: 'Plane Shift' }];
  S.feat = [{ n: 'Odd Feat', src: 'Monsters of the Multiverse' }, { n: 'Zany Feat', src: '' }];
  return S;
}
function sandbox(SCAN, lib = {}) {
  const boxes = {}, put = [];
  const ids = { scansrc: { value: SCAN.book }, scanokb: { textContent: '' }, 'p-compendium': { hidden: true } };
  for (const k of LIBK) SCAN[k].forEach((d, i) => { boxes[`${k}:${i}`] = { checked: !d._off, dataset: { scan: `${k}:${i}` } }; });
  const ctx = {
    SCAN, LIBK, R: { lib }, IMP: {}, put, boxes, ids,
    $: id => ids[id] || null,
    document: { querySelector: s => boxes[(s.match(/data-scan="([^"]+)"/) || [])[1]] || null, querySelectorAll: () => Object.values(boxes) },
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    libPut: c => put.push(c), ST: () => 0,
  };
  for (const f of ['pgClose', 'saveMeta', 'mergeLib', 'closeM', 'impChip', 'render', 'renderSpells', 'renderComp', 'toast', 'pdfMove']) ctx[f] = () => {};
  vm.createContext(ctx);
  vm.runInContext(pick(['scanB', 'scanOwnS', 'scanFb', 'scanDst', 'scanMulti', 'scanOrd', 'scanSrcHTML', 'scanOkLab', 'scanRead', 'scanOk']), ctx);
  return ctx;
}
const filed = c => Object.fromEntries(c.put.map(d => [d.n, d.src]));

test('button names every source the import really files into', () => {
  const c = sandbox(pack());
  assert.equal(c.scanOkLab(), 'Import selected into 3 sources');
  c.scanOk();
  assert.deepEqual(filed(c), { 'Aarakocra (MPMM)': 'Monsters of the Multiverse', Plainfolk: 'homebrew pack', Aven: 'Plane Shift', 'Odd Feat': 'Monsters of the Multiverse', 'Zany Feat': 'homebrew pack' });
});

test('the source box only names entries without a source', () => {
  const S = pack(), c = sandbox(S);
  const h = c.scanSrcHTML();
  assert.match(h, /keep the source they were saved with \(2 sources\)/);
  assert.match(h, /only names the 2 that have none/);
  assert.match(h, /<b>Source for the rest<\/b>/);
  c.ids.scansrc.value = 'My Stuff';
  assert.equal(c.scanFb(), 'My Stuff');
  c.scanOk();
  assert.equal(filed(c).Plainfolk, 'My Stuff');
  assert.equal(filed(c).Aven, 'Plane Shift');
});

test('unticking changes the count, and one source reads by name', () => {
  const c = sandbox(pack());
  c.boxes['race:2'].checked = false; c.boxes['race:1'].checked = false; c.boxes['feat:1'].checked = false;
  assert.equal(c.scanOkLab(), 'Import selected into new source “Monsters of the Multiverse”');
  c.boxes['race:1'].checked = true;
  assert.equal(c.scanOkLab(), 'Import selected into 2 sources');
});

test('rows are grouped by source, the box group last, with a heading where it changes', () => {
  const S = pack(), c = sandbox(S);
  const o = c.scanOrd('race', c.scanMulti()).map(([d, , h]) => [d.n, h]);
  assert.deepEqual(o, [['Aarakocra (MPMM)', 'Monsters of the Multiverse'], ['Aven', 'Plane Shift'], ['Plainfolk', 1]]);
});

test('a pack where every entry has its own source hides the box', () => {
  const S = pack(); S.race = [S.race[0]]; S.feat = [S.feat[0]];
  const c = sandbox(S, { race: [{ n: 'x', src: 'Monsters of the Multiverse' }] });
  assert.doesNotMatch(c.scanSrcHTML(), /scansrc/);
  assert.equal(c.scanOkLab(), 'Import selected into source “Monsters of the Multiverse”');
});

test('a book or pack with no sources of its own looks as before', () => {
  const S = pack(); S.race = [{ n: 'Plainfolk' }]; S.feat = [];
  const c = sandbox(S);
  assert.equal(c.scanMulti(), null);
  assert.match(c.scanSrcHTML(), /<b>Source<\/b><input id="scansrc"/);
  assert.equal(c.scanOkLab(), 'Import selected into new source “homebrew pack”');
  assert.deepEqual(c.scanOrd('race', null).map(x => x[2]), [0]);
});

test('editing an imported source keeps its old single-source wording', () => {
  const S = pack({ edit: 'homebrew pack', book0: 'homebrew pack' });
  const c = sandbox(S);
  assert.equal(c.scanMulti(), null);
  assert.equal(c.scanOkLab(), 'Save changes to “homebrew pack”');
});

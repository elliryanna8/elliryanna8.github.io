// homebrew entry editor in the compendium popup: every field editable, save flows into characters (js/sheet/compendium.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SRC = fs.readFileSync(path.join(__dirname, '../js/sheet/compendium.js'), 'utf8').split('\n');
function pick(names, vars) {
  const out = [];
  for (const v of vars) { const l = SRC.find(x => x.startsWith(`var ${v}=`)); assert.ok(l, `missing var ${v}`); let i = SRC.indexOf(l), j = i + 1; while (j < SRC.length && SRC[j].startsWith('  ')) j++; out.push(SRC.slice(i, j).join('\n')); }
  for (const n of names) {
    const i = SRC.findIndex(l => l.startsWith(`function ${n}(`));
    assert.ok(i >= 0, `missing ${n}`);
    let j = i + 1; while (j < SRC.length && SRC[j].startsWith('  ')) j++;
    out.push(SRC.slice(i, j).join('\n'));
  }
  return out.join('\n');
}
function sandbox() {
  const ctx = {
    ORD: ['Cantrip', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'],
    SCHOOLS: ['Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'],
    CTS: ['1 action'], RANGES: ['Sight'], DURS: ['10 days'],
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
  };
  vm.createContext(ctx);
  vm.runInContext(pick(['cEdHTML', 'cEdRead', 'cEdApply', 'cSpSync'], ['RARS', 'CEDF', 'CSPF']), ctx);
  return ctx;
}
const mirage = { n: 'Mirage Arcane', l: 7, sc: 'Illusion', ct: '10 minutes', r: '5ight', c: 'VS', m: '', du: '10 days', co: 0, ri: 0, d: 'You make terrain…', src: "D&D 5E Player's Handbook", pg: 261 };

test('spell editor shows every field as an input, filled in', () => {
  const h = sandbox().cEdHTML('spell', mirage);
  for (const f of ['n', 'l', 'sc', 'ct', 'r', 'ae', 'm', 'du', 'co', 'ri', 'cl', 'h']) assert.match(h, new RegExp(`data-cf="${f}"`), f);
  for (const c of ['V', 'S', 'M']) assert.match(h, new RegExp(`data-cf="c:${c}"`));
  assert.match(h, /<option value="7" selected>7th level<\/option>/);
  assert.match(h, /<option selected>Illusion<\/option>/);
  assert.match(h, /data-cf="r" value="5ight"/);
  assert.match(h, /data-cf="c:V" id="cf_cV" checked/);
  assert.doesNotMatch(h, /data-cf="c:M" id="cf_cM" checked/);
});

test('an unusual school stays selectable', () => {
  assert.match(sandbox().cEdHTML('spell', { ...mirage, sc: 'Chronurgy' }), /<option selected>Chronurgy<\/option>/);
});

test('item, magic item and feat editors', () => {
  const c = sandbox();
  assert.match(c.cEdHTML('item', { n: 'Club', cost: '1 sp', wt: 2 }), /data-cf="wt" value="2"/);
  assert.match(c.cEdHTML('magicitem', { n: 'Ring', rar: 'Rare', att: true }), /data-cf="att" checked/);
  assert.match(c.cEdHTML('feat', { n: 'Tough', pre: 'CON 13' }), /data-cf="pre" value="CON 13"/);
  assert.equal(c.cEdHTML('monster', {}), '');
});

test('saving reads level, school, components and the rest', () => {
  const c = sandbox(), d = JSON.parse(JSON.stringify(mirage));
  c.cEdApply(d, 'spell', { n: 'Mirage Arcane', l: '6', sc: 'Transmutation', ct: '1 action', r: 'Sight', ae: '', 'c:V': true, 'c:S': false, 'c:M': true, m: 'a pebble', du: 'Up to 1 hour', co: true, ri: false, cl: 'Wizard, Bard ,', h: 'More terrain.' });
  assert.equal(d.l, 6); assert.equal(d.sc, 'Transmutation'); assert.equal(d.r, 'Sight'); assert.equal(d.c, 'VM'); assert.equal(d.m, 'a pebble');
  assert.equal(d.co, 1); assert.equal(d.ri, 0); assert.deepEqual([...d.cl], ['Wizard', 'Bard']); assert.equal(d.h, 'More terrain.');
  assert.equal(d.d, 'You make terrain…'); assert.equal(d.pg, 261); assert.ok(!('ae' in d));
  const d2 = { ...d }; c.cEdApply(d2, 'spell', { n: 'X', l: '0', 'c:V': true, m: 'kept?', h: '' });
  assert.equal(d2.m, ''); assert.equal(d2.l, 0); assert.ok(!('h' in d2));
});

test('item numbers and magic item attunement', () => {
  const c = sandbox(), it = { n: 'Club' };
  c.cEdApply(it, 'item', { n: 'Big Club', cat: 'Simple Melee', cost: '2 sp', wt: '3.5', dmg: '1d6', dt: 'bludgeoning', two: '', acs: '', pr: 'Light' });
  assert.equal(it.n, 'Big Club'); assert.equal(it.wt, 3.5); assert.equal(it.dmg, '1d6'); assert.ok(!('two' in it));
  const mi = { n: 'Ring', att: true }; c.cEdApply(mi, 'magicitem', { n: 'Ring', cat: 'Ring', rar: 'Very rare', att: false });
  assert.equal(mi.att, false); assert.equal(mi.rar, 'Very rare');
});

test('edited spell flows into characters: renamed in their list, copy updated', () => {
  const c = sandbox();
  const a = { spells: [{ n: 'Mirage Arcane', p: 1 }], custom: [{ ...mirage, rolls: [] }] }, b = { spells: [{ n: 'Light' }], custom: [] };
  const d = { ...mirage, n: 'Grand Mirage', l: 6, r: 'Sight', c: 'VSM', m: 'jade' };
  assert.equal(c.cSpSync([a, b], 'Mirage Arcane', d), 1);
  assert.equal(a.spells[0].n, 'Grand Mirage'); assert.equal(a.custom[0].n, 'Grand Mirage'); assert.equal(a.custom[0].l, 6); assert.equal(a.custom[0].m, 'jade');
  assert.deepEqual(a.custom[0].rolls, []); assert.equal(b.spells[0].n, 'Light');
});

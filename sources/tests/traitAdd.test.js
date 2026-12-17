// Adding traits in ✎ mode (js/sheet/traits.js): no duplicates, and what "From compendium" offers
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function pick(file, names) {
  const SRC = fs.readFileSync(path.join(__dirname, '../js/sheet/' + file), 'utf8').replace(/\r/g, '').split('\n'), out = [];
  for (const n of names) { const i = SRC.findIndex(l => l.startsWith(/^(const|var) /.test(n) ? n : `function ${n}(`)); assert.ok(i >= 0, `missing ${n}`); let j = i + 1; while (j < SRC.length && SRC[j].startsWith('  ')) j++; out.push(SRC.slice(i, j).join('\n')); }
  return out.join('\n');
}
function sandbox() { const ctx = {}; vm.createContext(ctx); vm.runInContext(pick('traits.js', ['ftKey', 'featDupIn', 'const featSrc=', 'fcCands', 'fcFilter', 'const GCL=', 'const GLANG=', 'const GTOOL=', 'const gcSpReal=', 'gcParse']) + '\nthis.featSrc=featSrc;', ctx); return ctx; }

test('featDupIn finds your own cards and shown automatic traits by name', () => {
  const c = sandbox();
  const feats = [{ id: 'a', title: 'Lucky' }, { id: 'b', title: 'Fighting Style (Defense)' }];
  const auto = [{ n: 'Darkvision', src: 'Elf' }, { n: 'Fey Ancestry', src: 'Elf', hid: true }];
  assert.deepEqual({ ...c.featDupIn('  lucky ', feats, auto) }, { own: 1, n: 'Lucky' });
  assert.deepEqual({ ...c.featDupIn('Darkvision', feats, auto) }, { n: 'Darkvision', src: 'Elf' });
  assert.equal(c.featDupIn('Fey Ancestry', feats, auto), null, 'a hidden automatic trait can be replaced');
  assert.equal(c.featDupIn('Fighting Style (Archery)', feats, auto), null, 'different choice, different trait');
  assert.equal(c.featDupIn('Lucky', feats, auto, 'a'), null, 'a card does not clash with itself');
  assert.equal(c.featDupIn('', feats, auto), null);
});

test('fcCands gathers feats, species/background traits and class/subclass features', () => {
  const c = sandbox();
  const C = c.fcCands(
    [{ n: 'Grappler', pre: 'Strength 13', text: 'You grapple.', v: 2014 }, { n: 'Grappler', pre: 'Strength 13', text: 'You grapple.', v: 2014 }, { n: 'Moon Touched', own: 1, src: 'My Book', text: 'Glow.' }],
    [{ k: 'race', n: 'Elf', t: [['Darkvision', 'See in the dark.']] }, { k: 'bg', n: 'Urchin', t: [['City Secrets', 'Shortcuts.']] }],
    { Fighter: { 1: { f: [['Second Wind', 'Heal.'], ['Fighting Style', 'Pick one.']] }, 4: { f: [['Ability Score Improvement', '']] } } },
    [{ name: 'Champion', lv: { 3: { f: [['Improved Critical', '19-20.']] } } }]);
  const by = n => C.filter(x => x.n === n);
  assert.equal(by('Grappler').length, 1, 'same entry twice is listed once');
  assert.equal(by('Grappler')[0].t, 'Prerequisite: Strength 13\nYou grapple.');
  assert.equal(by('Moon Touched')[0].src, 'My Book feat');
  assert.equal(by('Grappler')[0].src, 'Feat (2014)', 'the card says which edition');
  assert.equal(by('Grappler')[0].tag, '2014 · SRD 5.1');
  assert.equal(by('Darkvision')[0].src, 'Elf');
  assert.equal(by('City Secrets')[0].src, 'Urchin (background)');
  assert.equal(by('Second Wind')[0].src, 'Fighter 1');
  assert.equal(by('Improved Critical')[0].src, 'Champion 3');
  assert.equal(by('Ability Score Improvement').length, 0);
  assert.deepEqual([...c.fcFilter(C, 'second', '').map(x => x.c.n)], ['Second Wind']);
  assert.deepEqual([...c.fcFilter(C, 'champion', '').map(x => x.c.n)], ['Improved Critical'], 'search matches the source too');
  assert.deepEqual([...c.fcFilter(C, '', 'Background').map(x => x.c.n)], ['City Secrets']);
});

test('compendium feats keep their edition: 2014 and 2024 both listed, source names the year', () => {
  const c = sandbox();
  const C = c.fcCands([{ n: 'Alert', text: 'Old.', v: 2014 }, { n: 'Alert', text: 'New.', v: 2024 }], [], {}, []);
  assert.deepEqual([...C.map(x => x.src)], ['Feat (2014)', 'Feat (2024)']);
  assert.equal(c.featSrc({ n: 'X', own: 1 }), 'Homebrew feat');
});

test('spell picks fire on real grants only, not Wild Magic Surge table rows', () => {
  const c = sandbox();
  const WMS = 'Starting when you choose this origin at 1st level, your spellcasting can unleash surges of untamed magic. Immediately after you cast a sorcerer spell of 1st level or higher, the DM can have you roll a d20.\n31-32 You cast fireball as a 3rd-level spell centered on yourself.\n33-34 You cast magic missile as a 5th-level spell.\n2024: You cast Fireball as a level 3 spell.';
  assert.equal(c.gcParse('Wild Magic Surge', WMS), null);
  assert.equal(c.gcParse('Spell Thing', 'You can cast it as a 2nd-level spell once per long rest.'), null);
  const fey = c.gcParse('Fey Touched', 'You learn the Misty Step spell and one 1st-level spell of your choice. The 1st-level spell must be from the divination or enchantment school of magic.');
  assert.equal(fey.length, 1); assert.equal(fey[0].lv, 1);
  const mi = c.gcParse('Magic Initiate (Wizard)', 'You learn two cantrips of your choice from the Wizard spell list. Choose a level 1 spell from the same list.');
  assert.deepEqual([...mi.map(p => p.lv)], [0, 1]);
});

// shape of a pasted 2024 subclass page (wording shortened and changed): a caption glued to the die header, tab-separated rows, 00 meaning 100
const SURGE = 'Chaos Sorcery Book p1\n\nLevel 3: Surge\n\nAfter you cast a spell with a slot, roll a d20. On a 20, roll on the Chaos Surge table.\nChaos Surge1d100\tEffect\n01-04\tRoll on this table each turn for a minute.\n05-50\tYou glow faintly.\n51-96\tA harmless spark pops.\n97-00\tYou regain 2d10 Hit Points.';
test('pasted tab tables become "a | b" rows the sheet shows as a table', () => {
  const c = {}; vm.createContext(c);
  const SRC = fs.readFileSync(path.join(__dirname, '../js/sheet/traits.js'), 'utf8').replace(/\r/g, '').split('\n');
  const fn = n => { const i = SRC.findIndex(l => l.startsWith(`function ${n}(`)); let j = i + 1; while (j < SRC.length && /^\s/.test(SRC[j])) j++; return SRC.slice(i, j).join('\n'); };
  vm.runInContext(['tblNorm', 'tblIn', 'tblStrip', 'tblNames'].map(fn).join('\n'), c);
  const t = c.tblNorm(SURGE);
  assert.match(t, /\nChaos Surge\nd100 \| Effect\n01-04 \| Roll on this table/);
  assert.ok(!t.includes('\t'));
  const T = c.tblIn(t);
  assert.equal(T.length, 1); assert.deepEqual([...T[0].h], ['d100', 'Effect']); assert.equal(T[0].r.length, 4); assert.equal(T[0].cap, 'Chaos Surge');
  assert.deepEqual([...T[0].r[3]], ['97-00', 'You regain 2d10 Hit Points.']);
  assert.deepEqual([...c.tblNames(t)], ['Chaos Surge']);
  const shown = c.tblStrip(t);
  assert.ok(!/01-04|Chaos Surge\n|Effect/.test(shown) && shown.endsWith('roll on the Chaos Surge table.'), 'card text drops the rows and the caption');
  assert.equal(c.tblNorm('Name\tValue'), 'Name\tValue', 'one tabbed line is not a table');
  assert.equal(c.tblNorm('a\tb\nc\td'), 'a | b\nc | d');
});

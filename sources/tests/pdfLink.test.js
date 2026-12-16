// PDF character import: traits, weapons and spell attacks link to what the sheet adds on its own (js/sheet/backup.js pdfLink)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const P = require('../js/lib/pdfCharacterImporter.js');

// pull top-level declarations (with their indented continuation lines) out of the sheet scripts
const lines = f => fs.readFileSync(path.join(__dirname, '../js/sheet', f), 'utf8').split('\n');
function pick(file, starts) {
  const SRC = lines(file), out = [];
  for (const s of starts) {
    const i = SRC.findIndex(l => l.startsWith(s));
    assert.ok(i >= 0, `missing ${s} in ${file}`);
    let j = i + 1; while (j < SRC.length && (SRC[j].startsWith('  ') || SRC[j] === '}')) j++;
    out.push(SRC.slice(i, j).join('\n'));
  }
  return out.join('\n');
}
const data = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../data', f), 'utf8'));

function sandbox() {
  const spells = [...data('spells.json'), ...data('spells24.json')];
  const ctx = {
    PdfCharacterImporter: P, console,
    R: { lib: {} }, RBD: [...data('races.json'), ...data('backgrounds.json')], LVD: data('lvl.json'),
    SP: Object.fromEntries(spells.map(s => [s.n, s])), SPL: spells,
    ST: () => true, S: { marker: 'current character' },
    // the real norm needs the whole sheet; the parts pdfLink reads are copied as they are
    norm: c => ({ feats: [], featHide: [], mc: [], ...c }),
    atkLive: a => a, lvlData: () => Promise.resolve(), rbData: () => Promise.resolve(), render: () => {},
    clsInfo: () => ({}),
  };
  vm.createContext(ctx);
  vm.runInContext([
    "let uid=0;const nid=()=>'id'+(uid++);",
    pick('core.js', ['function splitFeats(']),
    pick('items.js', ['const WPN=', 'function wpnLookup(', 'function wpnAttack(', 'function thrm(']),
    pick('classes.js', ['function mySubs(', 'function reEsc(', 'function subHit(', 'function clsLv(', 'function clsMerge(', 'function subOf(']),
    pick('rules.js', ['function mcSum(', 'function classes(']),
    pick('traits.js', ['const AFO=', 'const trLv=', 'let AFREADY=']),
    pick('backup.js', ['function matchSpell(', 'function pdfLink(']),
  ].join('\n'), ctx);
  return ctx;
}

// Arya's sheet as fromPdf reads it (her PDF is in the test pdf folder; the fixture holds its other fields).
// Feature texts are shortened here; only the names matter.
function arya() {
  const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/arya-pdf-fields.json'), 'utf8'));
  return {
    name: F.CharacterName, race: F.Race, background: F.Background, cls: 'Sorcerer', sub: 'Wild Magic', level: 2,
    features: [
      'Wild Magic Surge. Your spellcasting can unleash surges of untamed magic.',
      'Tides of Chaos. Once per long rest, gain advantage on one roll.',
      'Darkvision. You can see in dim light within 60 feet of you as if it were bright light.',
      'Fey Ancestry. You have advantage on saving throws against being charmed, and magic can’t put you to sleep.',
      'City Secrets. You can find passages through the city that others would miss.',
      'Font of Magic: You tap into a deep wellspring of magic within yourself.',
    ].join('\r\n\r\n').replace(/\r\n?/g, '\n'),
    items: [{ name: 'Quarterstaff', qty: 1, src: 'SRD 5.1' }, { name: 'Dagger', qty: 2, src: 'SRD 5.1' }, { name: 'Iron Coin (Arcane Focus)', qty: 1, src: 'Imported from PDF' }],
    attacks: [
      { name: 'Fire Bolt', bonus: '+5', dmg: '1d10 Fire' }, { name: 'Shocking Grasp', bonus: '+5', dmg: '1d8 Lightning' }, { name: 'Magic Missle', bonus: '-', dmg: '1d4+1 Force' },
      { name: 'Ice Knife', bonus: '+5', dmg: '1d10 piercing/2d6 cold' }, { name: 'Dagger', bonus: '+4', dmg: '1d4+2 Piercing' },
      { name: 'Quarterstaff(1h)', bonus: '+2', dmg: '1d6 Bludgeoning' }, { name: 'Quarterstaff(2h)', bonus: '+2', dmg: '1d8 Bludgeoning' },
      { name: 'Witch Bolt', bonus: '+5', dmg: '2d12 Lightning / 1d12 Lighting' },
    ],
    spells: [{ n: 'Fire Bolt', p: 1 }, { n: 'Shocking Grasp', p: 1 }, { n: 'Magic Missile', p: 1 }, { n: 'Ice Knife', p: 1 }, { n: 'Witch Bolt', p: 1 }],
  };
}

test('trait names compare without "(60 ft.)" style notes', () => {
  assert.equal(P.traitKey('Darkvision (60 ft.)'), 'darkvision');
  assert.equal(P.traitKey('Darkvision 60 ft'), 'darkvision');
  assert.equal(P.traitKey('Fey Ancestry'), 'fey ancestry');
});

test('weapon attack rows match their item, other names do not', () => {
  for (const a of ['Quarterstaff(1h)', 'Quarterstaff (2h)', 'Quarterstaff', 'Daggers', 'Dagger (thrown)']) assert.ok(P.attackMatchesWeapon(a, /dagger/i.test(a) ? 'Dagger' : 'Quarterstaff'), a);
  assert.ok(!P.attackMatchesWeapon('Daggerfall', 'Dagger'));
  assert.ok(!P.attackMatchesWeapon('Witch Bolt', 'Dagger'));
});

test('Arya: Half-Elf and Sorcerer traits import as auto traits, unknown ones stay custom', () => {
  const ctx = sandbox(), c = arya(), out = ctx.pdfLink(c);
  const custom = [...c.feats.map(f => f.title)];
  for (const n of ['Darkvision', 'Fey Ancestry', 'Font of Magic']) {
    assert.ok(out.traits.includes(n), `${n} should link to the auto trait`);
    assert.ok(!custom.includes(n), `${n} should not stay custom`);
  }
  // Wild Magic (not in the SRD) and Urchin (not in the SRD) have no auto traits here, so these stay custom
  assert.deepEqual(custom.sort(), ['City Secrets', 'Tides of Chaos', 'Wild Magic Surge']);
  assert.equal(c.features, '');
  assert.equal(ctx.S.marker, 'current character', 'the open character is put back');
});

test('Arya: weapons get their auto attacks, known spells drop their custom rows', () => {
  const ctx = sandbox(), c = arya(), out = ctx.pdfLink(c);
  const qs = c.items.find(i => i.name === 'Quarterstaff'), dg = c.items.find(i => i.name === 'Dagger'), coin = c.items.find(i => /Iron Coin/.test(i.name));
  const byId = id => c.attacks.find(a => a.id === id);
  assert.deepEqual([...qs.atk.map(id => byId(id).name)], ['Quarterstaff (1h)', 'Quarterstaff (2h)']);
  assert.ok(qs.atk.every(id => byId(id).auto && byId(id).w), 'quarterstaff attacks are worked out by the sheet');
  assert.deepEqual([...dg.atk.map(id => byId(id).name)], ['Dagger', 'Dagger (thrown)']);
  assert.equal(qs.eq, 1); assert.equal(dg.eq, 1);
  assert.ok(!coin.atk, 'a custom item gets no attack');
  const custom = [...c.attacks.filter(a => !a.auto).map(a => a.name)]; // arrays from the sandbox, copied so deepEqual compares values
  // Ice Knife and Witch Bolt aren't in the bundled spell lists, so their rows stay as typed
  assert.deepEqual(custom, ['Ice Knife', 'Witch Bolt']);
  for (const n of ['Fire Bolt', 'Shocking Grasp', 'Magic Missle', 'Dagger', 'Quarterstaff(1h)', 'Quarterstaff(2h)']) assert.ok(out.atk.includes(n), n);
});

test('a spell attack row stays custom when the spell is not on the character', () => {
  const ctx = sandbox(), c = arya();
  c.spells = c.spells.filter(s => s.n !== 'Fire Bolt');
  ctx.pdfLink(c);
  assert.ok(c.attacks.some(a => a.name === 'Fire Bolt' && !a.auto));
});

test('compendium items and items with sheet attacks count as automatic (shown in italics)', () => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext(pick('items.js', ['function itAuto(']), ctx);
  assert.ok(ctx.itAuto({ name: 'Quarterstaff', src: 'SRD 5.1', atk: [] }));
  assert.ok(ctx.itAuto({ name: 'Dagger', src: '', atk: ['a1'] }));
  assert.ok(!ctx.itAuto({ name: 'Tribe Horn', src: 'Imported from PDF', atk: [] }));
  assert.ok(!ctx.itAuto({ name: 'Lucky rock', src: '', atk: [] }));
});

test('import review: each line opens into matched (italic) and custom entries', () => {
  const ctx = sandbox(), c = arya();
  c.custom = [{ n: 'Witch Bolt' }, { n: 'Ice Knife' }];
  c.items.find(i => i.name === 'Iron Coin (Arcane Focus)');
  const link = ctx.pdfLink(c);
  let html = '';
  Object.assign(ctx, { esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), openM: h => { html = h } });
  vm.runInContext(pick('backup.js', ['let pendingPdfCharacter=', 'function pdfImpGroup(', 'function pdfImportPreview(']), ctx);
  ctx.pdfImportPreview(c, '', link);
  const group = t => html.split('<details').find(g => g.includes(`<b>${t}:</b>`)) || '';
  assert.match(group('Features &amp; traits'), /3 matched, 3 custom/);
  assert.match(group('Features &amp; traits'), /<li class="amg">Darkvision/);
  assert.match(group('Features &amp; traits'), /<li>City Secrets <span class="tag">custom/);
  assert.match(group('Equipment'), /<li class="amg">Dagger ×2/);
  assert.match(group('Equipment'), /<li>Iron Coin \(Arcane Focus\) <span class="tag">custom/);
  assert.match(group('Attacks'), /<li class="amg">Quarterstaff \(1h\)/);
  assert.match(group('Attacks'), /<li class="amg">Fire Bolt/);
  assert.match(group('Attacks'), /<li>Witch Bolt <span class="tag">custom/);
  assert.match(group('Spells'), /3 matched, 2 custom/);
  assert.match(group('Spells'), /^ class="pfi" open/, 'lines with custom entries start open');
});

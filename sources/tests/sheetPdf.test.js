// Export onto the 2014 fillable sheet (js/lib/sheetPdf.js), against a stand-in sheet built by tests/fixtures/sheet2014.js
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../vendor/pdflib/pdf-lib.min.js');
const SheetPdf = require('../js/lib/sheetPdf.js');
const makeSheet = require('./fixtures/sheet2014.js');

const snap = (over = {}) => ({
  name: 'Wren Ashdown', classLevel: 'Evoker Wizard 5', background: 'Sage', playerName: 'Elli', race: 'High Elf', alignment: 'Neutral Good', xp: '6500', insp: 1, pb: '+3',
  ac: '12', init: '+2', speed: '30 ft', hp: { max: 32, cur: 27, temp: 0 }, hdTotal: '5d6', hdLeft: 4, passive: 14, ds: { s: 2, f: 1 },
  abil: { str: { score: 8, mod: '\u22121' }, dex: { score: 14, mod: '+2' }, con: { score: 14, mod: '+2' }, int: { score: 17, mod: '+3' }, wis: { score: 12, mod: '+1' }, cha: { score: 10, mod: '+0' } },
  saves: { str: { v: '\u22121', prof: false }, dex: { v: '+2', prof: false }, con: { v: '+2', prof: false }, int: { v: '+6', prof: true }, wis: { v: '+4', prof: true }, cha: { v: '+0', prof: false } },
  skills: [{ n: 'Arcana', v: '+6', prof: true }, { n: 'Animal Handling', v: '+1', prof: false }, { n: 'Investigation', v: '+9', prof: true }, { n: 'Sleight of Hand', v: '+2', prof: false }, { n: 'Survival', v: '+1', prof: false }],
  attacks: [{ name: 'Quarterstaff', bonus: '+2', dmg: '1d6\u22121 bludgeoning' }, { name: 'Dagger', bonus: '+5', dmg: '1d4+2 piercing' }, { name: 'Fire Bolt', bonus: '+6', dmg: '2d10 fire' }, { name: 'Ray of Frost', bonus: '+6', dmg: '2d8 cold' }, { name: 'Burning Hands', bonus: 'DC 14 DEX', dmg: '3d6 fire' }],
  atkNotes: 'Sculpt Spells protects allies.', coins: { cp: 0, sp: 12, ep: 0, gp: 84, pp: 1 },
  profLang: 'Common, Elvish, Draconic\nDaggers, darts, slings, quarterstaffs, light crossbows', equipment: 'Quarterstaff\nDagger x2\nSpellbook',
  features: 'Arcane Recovery\nSculpt Spells\nResources: Arcane Recovery 1/1, long rest', traits: 'I use polysyllabic words.', ideals: 'Knowledge.', bonds: 'My spellbook.', flaws: 'Easily distracted by the promise of information.',
  age: '130', height: '5 ft 6 in', weight: '120 lb', eyes: 'Grey', skin: 'Pale', hair: 'Silver', allies: 'The Lantern Society', backstory: 'Long text. '.repeat(400), addFeatures: 'Arcane Recovery. Once per day...', treasure: 'A silver locket \u2605',
  cast: { cls: 'Wizard', ab: 'Intelligence', dc: '14', atk: '+6' },
  slots: [{ l: 1, total: 4, used: 1 }, { l: 2, total: 3, used: 1 }, { l: 3, total: 2, used: 0 }],
  spells: [{ n: 'Fire Bolt', l: 0 }, { n: 'Mage Hand', l: 0 }, { n: 'Ray of Frost', l: 0 }, { n: 'Magic Missile', l: 1, p: true }, { n: 'Shield', l: 1, p: true }, { n: 'Detect Magic', l: 1, p: false }, { n: 'Misty Step', l: 2, p: true }, { n: 'Fireball', l: 3, p: true }],
  ...over
});
async function read(bytes) {
  const doc = await L.PDFDocument.load(bytes), form = doc.getForm(), out = {};
  for (const f of form.getFields()) { const k = f.getName().trim().replace(/\s+/g, ' '); out[k] = f instanceof L.PDFTextField ? (f.getText() || '') : f instanceof L.PDFCheckBox ? f.isChecked() : '' }
  return { out, form };
}

test('fills the main page, saves, skills, attacks and keeps every field editable', async () => {
  const sheet = await makeSheet(L);
  const r = await SheetPdf.fill(L, sheet.bytes, snap());
  const { out, form } = await read(r.bytes);
  assert.equal(out.CharacterName, 'Wren Ashdown'); assert.equal(out['CharacterName 2'], 'Wren Ashdown'); assert.equal(out.ClassLevel, 'Evoker Wizard 5'); assert.equal(out.Race, 'High Elf');
  assert.equal(out.AC, '12'); assert.equal(out.Initiative, '+2'); assert.equal(out.HPMax, '32'); assert.equal(out.HPCurrent, '27'); assert.equal(out.HPTemp, ''); assert.equal(out.HD, '4'); assert.equal(out.HDTotal, '5d6');
  assert.equal(out.Inspiration, 'Yes'); assert.equal(out.ProfBonus, '+3'); assert.equal(out.Passive, '14');
  // modifier in the big box, score in the oval; the minus sign becomes one Helvetica can draw
  assert.equal(out.STR, '-1'); assert.equal(out.STRmod, '8'); assert.equal(out.CHA, '+0'); assert.equal(out.CHamod, '10'); assert.equal(out.DEXmod, '14');
  assert.equal(out['ST Intelligence'], '+6'); assert.equal(out['Check Box 20'], true); assert.equal(out['Check Box 21'], true); assert.equal(out['Check Box 11'], false);
  assert.equal(out.Arcana, '+6'); assert.equal(out['Check Box 25'], true); assert.equal(out.Animal, '+1'); assert.equal(out['Check Box 24'], false); assert.equal(out.Investigation, '+9'); assert.equal(out['Check Box 31'], true); assert.equal(out.SleightofHand, '+2');
  assert.equal(out['Check Box 12'], true); assert.equal(out['Check Box 13'], true); assert.equal(out['Check Box 14'], false); assert.equal(out['Check Box 15'], true); assert.equal(out['Check Box 16'], false);
  assert.equal(out['Wpn Name'], 'Quarterstaff'); assert.equal(out['Wpn1 Damage'], '1d6-1 bludgeoning'); assert.equal(out['Wpn Name 3'], 'Fire Bolt'); assert.equal(out['Wpn3 AtkBonus'], '+6');
  // attacks past the third go in the attacks box as "name | bonus | damage", which the PDF importer reads back
  assert.equal(out.AttacksSpellcasting, 'Ray of Frost | +6 | 2d8 cold\nBurning Hands | DC 14 DEX | 3d6 fire\n\nSculpt Spells protects allies.');
  assert.equal(out.GP, '84'); assert.equal(out.CP, ''); assert.equal(out.PP, '1');
  assert.equal(out.Equipment, 'Quarterstaff\nDagger x2\nSpellbook'); assert.equal(out.Treasure, 'A silver locket *');
  assert.equal(out.Backstory.length, 'Long text. '.repeat(400).trimEnd().length + 1, 'long text goes in whole, not cut');
  // not flattened: the form is still there and still editable
  assert.ok(form.getFields().length > 150); assert.equal(form.getTextField('CharacterName').isReadOnly(), false);
  assert.deepEqual(r.missing, []);
});

test('puts spells on the right level lines, prepared circles, slots and the casting header', async () => {
  const sheet = await makeSheet(L);
  const r = await SheetPdf.fill(L, sheet.bytes, snap());
  const { out } = await read(r.bytes);
  assert.equal(r.how, 'layout');
  const at = (l, i) => out[sheet.lines.filter(x => x.l === l)[i].name];
  assert.equal(at(0, 0), 'Fire Bolt'); assert.equal(at(0, 2), 'Ray of Frost'); assert.equal(at(1, 0), 'Magic Missile'); assert.equal(at(1, 2), 'Detect Magic'); assert.equal(at(2, 0), 'Misty Step'); assert.equal(at(3, 0), 'Fireball');
  assert.equal(out['Spells 1015'], 'Magic Missile'); assert.equal(out['Spells 1046'], 'Misty Step');
  assert.equal(out['Check Box 3000'], true); assert.equal(out['Check Box 3001'], true); assert.equal(out['Check Box 3002'], false);
  assert.equal(out['SlotsTotal 19'], '4'); assert.equal(out['SlotsRemaining 19'], '1'); assert.equal(out['SlotsTotal 21'], '2'); assert.equal(out['SlotsRemaining 21'], '');
  assert.equal(out['Spellcasting Class 2'], 'Wizard'); assert.equal(out['SpellcastingAbility 2'], 'Intelligence'); assert.equal(out['SpellSaveDC 2'], '14'); assert.equal(out['SpellAtkBonus 2'], '+6');
});

test('goes by where a spell line sits, not by its field number', async () => {
  const sheet = await makeSheet(L, { scramble: true });
  const r = await SheetPdf.fill(L, sheet.bytes, snap());
  const { out } = await read(r.bytes);
  assert.equal(r.how, 'layout');
  const at = (l, i) => out[sheet.lines.filter(x => x.l === l)[i].name];
  assert.equal(at(0, 1), 'Mage Hand'); assert.equal(at(1, 1), 'Shield'); assert.equal(at(3, 0), 'Fireball');
});

test('goes by box size for the ability score and modifier, whatever the names', async () => {
  const sheet = await makeSheet(L, { swapAbil: true });
  const { out } = await read((await SheetPdf.fill(L, sheet.bytes, snap())).bytes);
  assert.equal(out.STRmod, '-1'); assert.equal(out.STR, '8'); assert.equal(out.INTmod, '+3'); assert.equal(out.INT, '17');
});

test('spells with no line left go to page 2, listed by level', async () => {
  const sheet = await makeSheet(L);
  const many = Array.from({ length: 11 }, (_, i) => ({ n: 'Cantrip ' + (i + 1), l: 0 }));
  const r = await SheetPdf.fill(L, sheet.bytes, snap({ spells: [...many, { n: 'Shield', l: 1, p: true }] }));
  const { out } = await read(r.bytes);
  assert.equal(r.overflow.map(x => x.n).join(','), 'Cantrip 9,Cantrip 10,Cantrip 11');
  assert.match(out['Feat+Traits'], /^Arcane Recovery\. Once per day\.\.\.\n\nSpells that didn’t fit on the spell page:\nCantrips: Cantrip 9, Cantrip 10, Cantrip 11$/);
});

test('leaves the spell page blank for a character without spellcasting', async () => {
  const sheet = await makeSheet(L);
  const r = await SheetPdf.fill(L, sheet.bytes, snap({ cast: null, spells: [], slots: [] }));
  const { out } = await read(r.bytes);
  assert.equal(out['Spellcasting Class 2'], ''); assert.equal(out['Spells 1014'], ''); assert.equal(out['SlotsTotal 19'], ''); assert.equal(r.how, 'none');
});

test('says plainly when the PDF is not the 2014 sheet', async () => {
  const other = await L.PDFDocument.create(); const f = other.getForm(); f.createTextField('Name').addToPage(other.addPage(), { x: 10, y: 10, width: 100, height: 20 });
  const bytes = await other.save();
  const i = await SheetPdf.inspect(L, bytes); assert.equal(i.ok, false); assert.ok(i.missing.includes('CharacterName'));
  await assert.rejects(SheetPdf.fill(L, bytes, snap()), e => e.code === 'notSheet' && e.missing.includes('STR'));
  const junk = await SheetPdf.inspect(L, new Uint8Array([1, 2, 3])); assert.equal(junk.ok, false);
  const good = await makeSheet(L); assert.equal((await SheetPdf.inspect(L, good.bytes)).ok, true);
});

test('a sheet missing a few fields still fills, and reports what it skipped', async () => {
  const full = await makeSheet(L), names = (await L.PDFDocument.load(full.bytes)).getForm().getFields().map(f => f.getName().trim().replace(/\s+/g, ' '));
  const sheet = await makeSheet(L, { only: names.filter(n => n !== 'Passive' && n !== 'Treasure') });
  const r = await SheetPdf.fill(L, sheet.bytes, snap());
  assert.deepEqual(r.missing.sort(), ['Passive', 'Treasure']);
});

test('puts the character picture in the picture box', async () => {
  const sheet = await makeSheet(L);
  // a 1x1 png
  const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64'));
  const r = await SheetPdf.fill(L, sheet.bytes, snap({ image: { bytes: png, type: 'image/png' } }));
  assert.deepEqual(r.missing, []);
  const doc = await L.PDFDocument.load(r.bytes); assert.ok(doc.getForm().getButton('CHARACTER IMAGE'));
});

test('swaps characters Helvetica cannot draw for plain ones', () => {
  const c = SheetPdf.cleaner([...'abcf -*x?.'].map(x => x.codePointAt(0)).concat(10, 233));
  assert.equal(c('a\u2212b\u2605c\u2713'), 'a-b*cx'); assert.equal(c('caf\u00e9'), 'caf\u00e9'); assert.equal(c('a\r\nb'), 'a\nb'); assert.equal(c('a\u{1F409}'), 'a'); assert.equal(c('\u4e2d'), '?');
});

test('sizes long text on a sheet whose fields use the form\'s font setting, and keeps the boxes\' own look', async () => {
  const sheet = await makeSheet(L, { noDA: true });
  const r = await SheetPdf.fill(L, sheet.bytes, snap());
  const doc = await L.PDFDocument.load(r.bytes), form = doc.getForm();
  const size = n => +String(form.getTextField(n).acroField.getDefaultAppearance()).match(/([\d.]+)\s+Tf/)[1];
  for (const n of ['Features and Traits', 'ProficienciesLang', 'Backstory', 'Equipment']) { const s = size(n); assert.ok(s >= 6 && s <= 10, `${n} at ${s} pt`) }
  assert.equal(size('Backstory'), 6);
  const box = form.getCheckBox('Check Box 20'), N = box.acroField.getWidgets()[0].dict.lookup(L.PDFName.of('AP')).lookup(L.PDFName.of('N'));
  assert.equal(box.isChecked(), true); assert.ok(N.keys().map(String).includes('/Off'), 'the empty look is kept for when the box is unticked in a PDF app');
  assert.equal(form.getTextField('CharacterName').getText(), 'Wren Ashdown');
});

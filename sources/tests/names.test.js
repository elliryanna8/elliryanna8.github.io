// Random names: 5e.tools names.json imported as name-list tables (js/importer.js ftNames)
// and the creator's 🎲 that picks from them (js/creator.js ccRandName)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const IMP = fs.readFileSync(path.join(__dirname, '../js/importer.js'), 'utf8').split(/\r?\n/);
const CR = fs.readFileSync(path.join(__dirname, '../js/creator.js'), 'utf8').split(/\r?\n/);
function fn(src, name) { const i = src.findIndex(l => l.startsWith(`function ${name}(`)); assert.ok(i >= 0, `missing ${name}`); let j = i + 1; while (j < src.length && src[j].startsWith(' ')) j++; return src.slice(i, j).join('\n'); }

// shaped like 5e.tools data/names.json (each list cut down to a few names)
const rows = (...names) => names.map((result, i) => ({ min: i * 2 + 1, max: i * 2 + 2, result }));
const NAMES = [
  { name: 'Dwarf', source: 'XGE', page: 175, tables: [
    { option: 'Female', diceExpression: 'd100', table: rows('Anbera', 'Artin') },
    { option: 'Male', diceExpression: 'd100', table: rows('Adrik', 'Alberich') },
    { option: 'Clan', diceExpression: 'd100', table: rows('Aranore', 'Balderk') },
    { option: 'Duergar Clan', diceExpression: 'd12', table: rows('Ashhearth', 'Blackfist') }] },
  { name: 'Elf', source: 'XGE', tables: [
    { option: 'Child', table: rows('Ael', 'Ang') },
    { option: 'Female Adult', table: rows('Adrie', 'Ahinar') },
    { option: 'Male Adult', table: rows('Adran', 'Aelar') },
    { option: 'Family', table: rows('Abaartra', 'Alean') }] },
  { name: 'Gith', source: 'MTF', tables: [
    { option: 'Githyanki, Male', table: rows('Elirdain', 'Gaath') },
    { option: 'Githzerai, Male', table: rows('Dak', 'Duurth') }] },
  { name: 'Half-Orc', source: 'XGE', tables: [{ option: 'Male', table: rows('Argran', 'Braak') }] },
  { name: 'Tiefling', source: 'XGE', tables: [{ option: 'Virtue', table: [{ min: 1, max: 1, result: '{@i Hope}' }] }] },
];

function sandbox(race) {
  const ctx = { R: { lib: {} }, CC: { race: race ? 'x' : null }, race };
  vm.createContext(ctx);
  vm.runInContext(`${fn(IMP, 'ftNames')}\n${fn(CR, 'ccRandName')}\nconst ccGet=k=>k==='race'&&race?{n:race}:null;`, ctx);
  ctx.R.lib.table = vm.runInContext('ftNames', ctx)(NAMES);
  return ctx;
}
// roll many times and collect every result
function rollAll(race, n = 300) { const ctx = sandbox(race), out = new Set(); for (let i = 0; i < n; i++) out.add(vm.runInContext('ccRandName()', ctx)); return out; }
const firstNames = set => new Set([...set].map(x => x.split(' ')[0]));
const lastNames = set => new Set([...set].map(x => x.split(' ').slice(1).join(' ')));

test('names.json becomes one tagged table per list', () => {
  const T = sandbox(null).R.lib.table;
  assert.equal(T.length, 12);
  const d = JSON.parse(JSON.stringify(T.find(t => t.n === 'Dwarf names: Duergar Clan'))); // plain copy: the sandbox's objects have its own prototypes
  assert.deepEqual(d.nm, { race: 'Dwarf', opt: 'Duergar Clan' });
  assert.deepEqual(d.h, ['d12', 'Name']);
  assert.deepEqual(d.r[1], ['3–4', 'Blackfist']);
  assert.equal(d.src, 'XGE');
  assert.equal(T.find(t => t.n === 'Tiefling names: Virtue').r[0][1], 'Hope', '5e.tools tags are stripped');
});

test('a dwarf gets a dwarf first name and a clan name, never a duergar clan', () => {
  const got = rollAll('Hill Dwarf');
  for (const n of firstNames(got)) assert.ok(['Anbera', 'Artin', 'Adrik', 'Alberich'].includes(n), n);
  assert.deepEqual([...lastNames(got)].sort(), ['Aranore', 'Balderk']);
});

test('a duergar gets a duergar clan', () => {
  assert.deepEqual([...lastNames(rollAll('Duergar'))].sort(), ['Ashhearth', 'Blackfist']);
});

test('an elf gets an adult name and a family name, not a child name', () => {
  const got = rollAll('High Elf');
  for (const n of firstNames(got)) assert.ok(['Adrie', 'Ahinar', 'Adran', 'Aelar'].includes(n), n);
  assert.deepEqual([...lastNames(got)].sort(), ['Abaartra', 'Alean']);
});

test('the most specific race wins: half-orc uses half-orc lists, githyanki uses githyanki lists', () => {
  assert.deepEqual([...rollAll('Half-Orc')].sort(), ['Argran', 'Braak']);
  assert.deepEqual([...rollAll('Githyanki')].sort(), ['Elirdain', 'Gaath']);
});

test('a race with no lists, or no race yet, picks from every race', () => {
  for (const race of ['Aarakocra', null]) {
    const got = rollAll(race, 600), from = new Set();
    for (const n of firstNames(got)) from.add(NAMES.find(x => x.tables.some(t => t.table.some(r => r.result.replace(/\{@i (.*)\}/, '$1') === n))).name);
    assert.ok(from.size >= 4, `${race}: only ${[...from]}`);
  }
});

test('no name lists imported: returns an empty name', () => {
  const ctx = sandbox('Human'); ctx.R.lib.table = [{ k: 'table', n: 'My table', h: ['d6', 'x'], r: [['1', 'a']] }];
  assert.equal(vm.runInContext('ccRandName()', ctx), '');
});

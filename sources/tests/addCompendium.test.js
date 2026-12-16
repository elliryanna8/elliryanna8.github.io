// "Add to compendium" (js/sheet/compendium.js acKind/acBuild) and the spell search filters (js/sheet/spells.js spxOk)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const P = require('../js/lib/parsers.js');

function pick(file, names, vars = []) {
  const SRC = fs.readFileSync(path.join(__dirname, '../js/sheet/' + file), 'utf8').split('\n'), out = [];
  const grab = i => { let j = i + 1; while (j < SRC.length && SRC[j].startsWith('  ')) j++; out.push(SRC.slice(i, j).join('\n')); };
  for (const v of vars) { const i = SRC.findIndex(l => l.startsWith(`var ${v}=`)); assert.ok(i >= 0, `missing var ${v}`); grab(i); }
  for (const n of names) { const i = SRC.findIndex(l => l.startsWith(`function ${n}(`)); assert.ok(i >= 0, `missing ${n}`); grab(i); }
  return out.join('\n');
}
function sandbox() {
  const ctx = { ...P, CL: { Wizard: {}, Fighter: {} }, ORD: ['Cantrip', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'],
    SCHOOLS: ['Abjuration', 'Conjuration', 'Divination', 'Enchantment', 'Evocation', 'Illusion', 'Necromancy', 'Transmutation'],
    parseItem: t => ({ name: t.split('\n')[0], cost: '15 gp', wt: 3, text: 'A blade.', w: { dmg: '1d8', type: 'slashing', vers: '' } }) };
  vm.createContext(ctx);
  vm.runInContext(pick('compendium.js', ['clsRe', 'acTc', 'acKind', 'acBuild']) + '\n' + pick('spells.js', ['spxCt', 'spxOn', 'spxOk'], ['SPX']), ctx);
  return ctx;
}
const SPELL = 'ICE KNIFE\n1st-level conjuration\nCasting Time: 1 action\nRange: 60 feet\nComponents: S, M (a drop of water)\nDuration: Instantaneous\nYou create a shard of ice.';

test('acKind tells entry types apart', () => {
  const c = sandbox();
  assert.equal(c.acKind(SPELL), 'spell');
  assert.equal(c.acKind('Guild Artisan\nSkill Proficiencies: Insight, Persuasion\nTool Proficiencies: one type of artisan’s tools'), 'bg');
  assert.equal(c.acKind('Tiefling Traits\nAbility Score Increase. Your Charisma score increases by 2.'), 'race');
  assert.equal(c.acKind('Bladesinger\nHit Dice: 1d8 per bladesinger level\nHit Points at 1st Level: 8'), 'class');
  assert.equal(c.acKind('Way of Shadow\nShadow Arts\nStarting at 3rd level, you can use your ki.'), 'subclass');
  assert.equal(c.acKind('Cloak of Elvenkind\nWondrous item, uncommon (requires attunement)\nWhile you wear this cloak…'), 'magicitem');
  assert.equal(c.acKind('Grappler\nPrerequisite: Strength 13 or higher\nYou have advantage…'), 'feat');
  assert.equal(c.acKind('Longsword\n15 gp, 3 lb.\n1d8 slashing'), 'item');
});

test('acBuild fills in each type from text, and blank entries', () => {
  const c = sandbox();
  const s = c.acBuild('spell', SPELL);
  assert.equal(s.n, 'Ice Knife'); assert.equal(s.l, 1); assert.equal(s.k, 'spell'); assert.equal(s.custom, undefined);
  const m = c.acBuild('magicitem', 'Cloak of Elvenkind\nWondrous item, uncommon (requires attunement)\nWhile you wear this cloak…');
  assert.equal(m.n, 'Cloak of Elvenkind'); assert.equal(m.rar, 'Uncommon'); assert.equal(m.cat, 'Wondrous item'); assert.equal(m.att, true); assert.match(m.text, /While you wear/);
  const f = c.acBuild('feat', 'Grappler\nPrerequisite: Strength 13 or higher\nYou have advantage on attack rolls.');
  assert.equal(f.n, 'Grappler'); assert.equal(f.pre, 'Strength 13 or higher'); assert.equal(f.text, 'You have advantage on attack rolls.');
  const i = c.acBuild('item', 'Longsword\n15 gp, 3 lb.');
  assert.equal(i.dmg, '1d8'); assert.equal(i.dt, 'slashing'); assert.equal(i.wt, 3);
  const sc = c.acBuild('subclass', 'School of Frost\nA Wizard tradition of cold.\nIce Mastery\nStarting at 2nd level, your cold spells hit harder.');
  assert.equal(sc.n, 'School of Frost'); assert.equal(sc.cls, 'Wizard'); assert.ok(sc.lv[2] && sc.lv[2].f[0][0] === 'Ice Mastery');
  const cl = c.acBuild('class', 'Bladesinger\nHit Dice: 1d10 per level\nSong Blade\nAt 1st level, you sing.');
  assert.equal(cl.n, 'Bladesinger'); assert.equal(cl.hd, 10);
  for (const k of ['spell', 'race', 'bg', 'class', 'subclass', 'item', 'magicitem', 'feat']) { const b = c.acBuild(k, ''); assert.equal(b.k, k); assert.equal(b.n || '', ''); }
});

test('spell filters: level, school, casting time, concentration, ritual, components', () => {
  const c = sandbox();
  const bless = { n: 'Bless', l: 1, sc: 'Enchantment', ct: '1 action', c: 'VSM', co: 1, ri: 0 };
  const shield = { n: 'Shield', l: 1, sc: 'Abjuration', ct: '1 reaction, which you take…', c: 'VS', co: 0, ri: 0 };
  const alarm = { n: 'Alarm', l: 1, sc: 'abjuration', ct: '1 minute', c: 'VSM', co: 0, ri: 1 };
  assert.equal(c.spxOn(), false);
  const set = o => vm.runInContext(`SPX=${JSON.stringify({ l: 'all', sc: 'all', ct: 'all', co: 'any', ri: 'any', nc: [], ...o })}`, c);
  set({ sc: ['Abjuration'] }); assert.deepEqual([bless, shield, alarm].filter(c.spxOk).map(s => s.n), ['Shield', 'Alarm']); assert.equal(c.spxOn(), true);
  set({ ct: ['r'] }); assert.deepEqual([bless, shield, alarm].filter(c.spxOk).map(s => s.n), ['Shield']);
  set({ co: 'yes' }); assert.deepEqual([bless, shield, alarm].filter(c.spxOk).map(s => s.n), ['Bless']);
  set({ co: 'no', ri: 'yes' }); assert.deepEqual([bless, shield, alarm].filter(c.spxOk).map(s => s.n), ['Alarm']);
  set({ nc: ['M'] }); assert.deepEqual([bless, shield, alarm].filter(c.spxOk).map(s => s.n), ['Shield']);
  set({ l: ['0'] }); assert.deepEqual([bless, shield, alarm].filter(c.spxOk), []);
});

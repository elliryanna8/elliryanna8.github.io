// Resource math from the Dec 16 test report: twice-PB pools, 2024 breath weapon, level-gated 2024 traits, level steps, folded subclass options
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const RD = require('../js/lib/resourceDetector.js');

// a top-level declaration that starts with `head` plus its indented continuation lines
function pick(file, heads) {
  const L = fs.readFileSync(path.join(__dirname, '../js/sheet/' + file), 'utf8').replace(/\r/g, '').split('\n');
  return heads.map(h => { const i = L.findIndex(l => l.startsWith(h)); assert.ok(i >= 0, `missing ${h} in ${file}`); let j = i + 1; while (j < L.length && /^\s/.test(L[j])) j++; return L.slice(i, j).join('\n'); }).join('\n');
}
function box(extra = {}) {
  const ctx = { ResourceDetector: RD, S: { level: 3, abil: {} }, pb: () => 2, mod: () => 0, classes: () => [], tblVal: () => null, ...extra };
  vm.createContext(ctx);
  vm.runInContext([
    pick('level.js', ['function guessGrant(', 'function guessGrantD(', 'function guessGrant0(']),
    pick('rules.js', ['function effBase(', 'function effMax(']),
    pick('traits.js', ['const AFO=', 'const trLv=']),
    pick('storage.js', ['const KRES=', 'function autoGrant(']),
    pick('classes.js', ['const SUBF=', 'function subFold(']),
  ].join('\n') + '\nthis.trLv=trLv;this.KRES=KRES;this.fbase=fbase;', ctx);
  return ctx;
}
const PSI = 'You harbor a wellspring of psionic energy within yourself. This energy is represented by your Psionic Energy dice, which are each a d6. You have a number of these dice equal to twice your proficiency bonus, and they fuel various psionic powers you have. You regain all of your expended Psionic Energy dice when you finish a long rest. In addition, as a bonus action, you can regain one expended Psionic Energy die, but you can\'t do so again until you finish a short or long rest.';

test('Psionic Power: twice your proficiency bonus, refilled on a long rest', () => {
  const c = box();
  const g = c.guessGrant('Psionic Power', PSI);
  assert.equal(g.mt, 'pb'); assert.equal(g.mul, 2); assert.equal(g.reset, 'long');
  assert.equal(c.effMax(g), 4, 'level 3: prof +2, so 4 dice');
  const d = RD.detect('Psionic Power', PSI).resource;
  assert.equal(d.mt, 'pb'); assert.equal(d.mul, 2); assert.equal(d.reset, 'long');
});

test('2024 Dragonborn breath weapon uses PB per long rest; 2014 stays 1 per short rest', () => {
  const c = box();
  const t24 = 'When you take the Attack action on your turn, you can replace one of your attacks with an exhalation. You can use this Breath Weapon a number of times equal to your Proficiency Bonus, and you regain all expended uses when you finish a Long Rest.';
  const g = c.autoGrant({ n: 'Breath Weapon: Fire', t: t24, src: 'Dragonborn (Red)' });
  assert.equal(g.mt, 'pb'); assert.equal(g.reset, 'long'); assert.equal(c.effMax(g), 2);
  const o = c.autoGrant({ n: 'Breath Weapon', t: 'You can use your action to exhale destructive energy. After you use your breath weapon, you can\'t use it again until you complete a short or long rest.', src: 'Dragonborn' });
  assert.equal(o.max, 1); assert.equal(o.reset, 'short');
});

test('Rage at level 20 is unlimited', () => {
  const c = box({ classes: () => [{ cls: 'Barbarian', lv: 20 }] });
  const g = c.autoGrant({ n: 'Rage', t: '', src: 'Barbarian 1' });
  assert.equal(g.unl, 1);
  assert.equal(c.autoGrant({ n: 'Rage', t: '', src: 'Barbarian 1' }).max, 99);
});

test('2024 traits that start at character level 5 wait for it', () => {
  const c = box();
  assert.equal(c.trLv('Draconic Flight', 'When you reach character level 5, you can channel draconic magic to give yourself temporary flight.'), 5);
  assert.equal(c.trLv('Large Form', 'Starting at character level 5, you can change your size to Large.'), 5);
  assert.equal(c.trLv('Darkvision', 'You have Darkvision with a range of 60 feet. When you reach character level 3, ...'), 0, 'only an opening clause gates the trait');
  assert.equal(c.trLv('Something (level 3)', ''), 3);
});

test('a fixed count that grows with level follows those steps', () => {
  const t = 'You can use this feature twice. You gain an additional use at 6th level and again at 14th level. You regain all expended uses when you finish a long rest.';
  const c = box();
  const g = c.guessGrant('Favored Enemy', t);
  assert.deepEqual(g.st.map(x => [...x]), [[1, 2], [6, 3], [14, 4]]);
  for (const [L, want] of [[1, 2], [5, 2], [6, 3], [13, 3], [14, 4], [20, 4]]) { c.S.level = L; assert.equal(c.effMax(g), want, 'level ' + L); }
  assert.deepEqual(RD.levelSteps('you can use it twice per long rest. at 6th level you can use it three times, and at 14th level four times.', 2).map(x => [...x]), [[1, 2], [6, 3], [14, 4]]);
  assert.equal(RD.levelSteps('you can use it twice per long rest.', 2), null);
});

test('shorthand like (1/short rest) is a limited use', () => {
  const d = RD.detect('Heroic Presence', 'Heroic Presence (1/short rest). As a bonus action, you inspire nearby allies.');
  assert.equal(d.confidence, 'high'); assert.equal(d.resource.max, 1); assert.equal(d.resource.reset, 'short');
  assert.equal(RD.detect('X', 'You can do this 2/day.').resource.reset, 'long');
});

test('imported subclass options fold into the feature that says choose', () => {
  const c = box();
  const lv = { 3: { f: [['Spirit Seeker', 'Rituals.'], ['Totem Spirit', 'Choose a totem spirit and gain its feature.'], ['Bear', 'Resist all damage but psychic.'], ['Eagle', 'Dash as a bonus action.'], ['Wolf', 'Allies get advantage.']] },
    6: { f: [['Aspect of the Beast', 'Choose a totem animal and gain its feature.'], ['Bear', 'Carry more.'], ['Eagle', 'See far.'], ['Wolf', 'Track.']] } };
  const o = c.subFold(lv);
  assert.deepEqual([...o[3].f.map(f => f[0])], ['Spirit Seeker', 'Totem Spirit']);
  assert.match(o[3].f[1][1], /Choose one of the following:\nBear\. Resist all damage but psychic\.\nEagle\. /);
  assert.deepEqual([...o[6].f.map(f => f[0])], ['Aspect of the Beast']);
  const plain = { 3: { f: [['A', 'x'], ['B', 'y']] } };
  assert.equal(c.subFold(plain), plain, 'nothing to fold: same object');
});

// ---- max HP auto sync (bug 4): level 1 = first class's full die + CON, Dwarven Toughness and Tough added on top
function hpBox(S, cls = []) {
  const ctx = { S, mod: k => Math.floor(((S.abil[k] || 10) - 10) / 2), classes: () => cls, fbase: n => n };
  vm.createContext(ctx);
  vm.runInContext(pick('storage.js', ['function hpDice(', 'function hpPer(', 'function hpBonus(', 'function hpCalc(', 'function hpSync(']), ctx);
  return ctx;
}
const DT = 'Your hit point maximum increases by 1, and it increases by 1 every time you gain a level.';
test('HP: level 1 follows the class die and CON', () => {
  const S = { level: 1, hd: 10, abil: { con: 10 }, hp: { max: 10, cur: 10 }, feats: [] };
  const c = hpBox(S); c.hpSync([]);
  S.hd = 8; c.hpSync([]); assert.equal(S.hp.max, 8, 'fighter to bard: 10 to 8');
  S.abil.con = 14; c.hpSync([]); assert.equal(S.hp.max, 10, 'CON 14: +2');
});
test('HP: Dwarven Toughness and Tough add per level; hand edits stay', () => {
  const S = { level: 20, hd: 8, abil: { con: 14 }, hp: { max: 143, cur: 143 }, feats: [] };
  const c = hpBox(S);
  c.hpSync([{ n: 'Dwarven Toughness', t: DT, src: 'Hill Dwarf' }]);
  assert.equal(S.hp.max, 163);
  assert.equal(c.hpPer('Tough', 'Your hit point maximum increases by an amount equal to twice your level when you gain this feat.'), 40);
  S.hp.max = 170; c.hpSync([{ n: 'Dwarven Toughness', t: DT, src: 'Hill Dwarf' }]); assert.equal(S.hp.max, 170, 'no change, no drift');
  assert.equal(c.hpPer('Draconic Resilience', 'Your hit point maximum increases by 1 and increases by 1 again whenever you gain a level in this class.', 'Draconic Bloodline 1'), 20);
});

test('Alert: +5 (2014) or proficiency bonus (2024) to initiative', () => {
  const ctx = { S: { feats: [] }, AFLAST: [], pb: () => 3, sg: n => (n < 0 ? '' : '+') + n, fbase: n => n.toLowerCase() };
  vm.createContext(ctx);
  vm.runInContext(pick('rules.js', ['function trTexts(', 'function initFx(']), ctx);
  ctx.S.feats = [{ title: 'Alert', text: 'You gain a +5 bonus to initiative.' }];
  assert.equal(ctx.initFx().b, 5);
  ctx.S.feats = [];
  ctx.AFLAST = [{ n: 'Alert', t: '**Initiative Proficiency.** When you roll Initiative, you can add your Proficiency Bonus to the roll.' }];
  assert.equal(ctx.initFx().b, 3);
});

test('A trait proficiency line already covered by the race line is not added again', () => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(pick('storage.js', ['const prItems=']) + ';this.prItems=prItems', ctx);
  const have = ctx.prItems('Battleaxes, Handaxes, Light hammers, Warhammers');
  assert.ok([...ctx.prItems('battleaxe, handaxe, light hammer, and warhammer')].every(x => have.has(x)));
});

test('AC follows Unarmored Defense but a hand-typed AC stays', () => {
  const S = { ac: 10, abil: { dex: 14, con: 16 } };
  const ctx = { S, ST: () => true, mod: k => Math.floor(((S.abil[k] || 10) - 10) / 2), acCalc: () => ({ ac: 10 + ctx.mod('dex') + ctx.mod('con') }) };
  vm.createContext(ctx);
  vm.runInContext(pick('storage.js', ['function acSync(']), ctx);
  ctx.acSync(); assert.equal(S.ac, 15);
  S.abil.dex = 16; ctx.acSync(); assert.equal(S.ac, 16);
  S.ac = 19; S.abil.dex = 18; ctx.acSync(); assert.equal(S.ac, 19);
});

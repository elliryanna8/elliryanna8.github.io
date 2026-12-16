// linked tables in feat/trait cards: card shows a button, the table opens in the wide popup (js/sheet/traits.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

// pull top-level "function name(" declarations (with their indented continuation lines) out of the sheet script
const SRC = fs.readFileSync(path.join(__dirname, '../js/sheet/traits.js'), 'utf8').split('\n');
function pick(names) {
  const out = [];
  for (const n of names) {
    const i = SRC.findIndex(l => l.startsWith(`function ${n}(`));
    assert.ok(i >= 0, `missing ${n}`);
    let j = i + 1; while (j < SRC.length && SRC[j].startsWith('  ')) j++;
    out.push(SRC.slice(i, j).join('\n'));
  }
  return out.join('\n');
}

function sandbox(opts = {}) {
  const cls = new Set();
  const modal = { classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c) } };
  const ctx = {
    R: { lib: { table: opts.lib || [] } }, DRAC: { Red: ['fire', '15 ft. cone', 'dex'] }, ORD: {},
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    ST: k => k === 'dice', pdfHas: () => false, tblLoc: () => opts.loc || null,
    $: id => (id === 'ov' ? ov : id === 'ov2' ? ov2 : id === 'mb2' ? mb2 : null),
    document: { activeElement: null },
    opened: null, cls, TBLIN: {}, toast: m => { ctx.toasted = m; }, rnd: () => 6,
  };
  const ov = { hidden: !opts.under, querySelector: () => modal };
  const mb2 = { innerHTML: '' }, ov2 = { hidden: true, querySelector: () => ({ focus() {} }) };
  ctx.ov2 = ov2; ctx.mb2 = mb2;
  ctx.openM = h => { ctx.opened = h; cls.delete('mwide'); };
  vm.createContext(ctx);
  vm.runInContext(pick(['tblSRD', 'tblLib', 'tblNames', 'tblSplit', 'tblRows', 'tblHtml', 'tblGet', 'tblShow', 'tblOpen', 'tblX', 'tblFor', 'tblIn', 'tblStrip', 'tblRoll']), ctx);
  return ctx;
}

test('card shows a button for a linked table, not the table itself', () => {
  const c = sandbox();
  const h = c.tblFor('Wild Shape', 'Consult the Beast Shapes table to see which beasts you can become.', '');
  assert.match(h, /data-a="tblshow"/);
  assert.match(h, /data-k="Beast Shapes"/);
  assert.doesNotMatch(h, /<table/);
});

test('popup opens wide with the full table', () => {
  const c = sandbox();
  c.tblShow('Beast Shapes', '');
  assert.match(c.opened, /<h3>Beast Shapes table<\/h3>/);
  assert.match(c.opened, /<table class="ftab">/);
  assert.match(c.opened, /Giant eagle/);
  assert.ok(c.cls.has('mwide'));
  assert.doesNotMatch(c.opened, /Edit table/); // built-in table: not editable
});

test('saved book table: popup offers roll and edit, the card has no roll button', () => {
  const T = { n: 'Trinkets', src: 'My Book', h: ['d6', 'Trinket'], r: [['1', 'A key'], ['2-6', 'A coin']] };
  const c = sandbox({ lib: [T], loc: { book: 'My Book', pg: 3 } });
  const h = c.tblFor('Odd Find', 'Roll on the Trinkets table.', 'Urchin (background)');
  assert.match(h, /data-src="My Book"/);
  assert.doesNotMatch(h, /data-a="tblroll"/);
  assert.doesNotMatch(h, /<table/);
  c.tblShow('Trinkets', 'My Book');
  assert.match(c.opened, /A coin/);
  assert.match(c.opened, /data-a="tblroll"/);
  assert.match(c.opened, /data-a="tbledit"/);
});

const CC = 'Over the years, you have earned a friend. Roll a d8 and consult the Carnival Companion table to determine whom.\nThe DM can use the stat block.\nd8 | Companion\n1 | Old, cantankerous Witchlight hand\n2 | Young Witchlight hand\n6 | Old blink dog\n8 | Harmless wisp of light';

test('table written into the text: card gets a button named after the table, the rows leave the text', () => {
  const c = sandbox();
  const h = c.tblFor('Carnival Companion', CC, 'Witchlight Hand (background)');
  assert.match(h, /data-a="tblshow" data-k="Carnival Companion"/);
  assert.doesNotMatch(h, /tblroll/); // rolling lives in the popup
  assert.match(c.tblRows(c.tblGet('Carnival Companion'), 'Carnival Companion'), /<th scope="col"><button class="sm2 tbr" data-a="tblroll" data-k="Carnival Companion" data-i="0"[^>]*>🎲 d8<\/button>/);
  const t = c.tblStrip(CC);
  assert.doesNotMatch(t, /\|/);
  assert.match(t, /The DM can use the stat block\.$/);
  c.tblShow('Carnival Companion', '');
  assert.match(c.opened, /<th scope="col">Companion<\/th>/);
  assert.match(c.opened, /Old blink dog/);
  c.tblRoll('Carnival Companion');
  assert.equal(c.toasted, 'Carnival Companion: rolled 6 → Old blink dog');
});

test('text table with no "the X table" mention, markdown pipes, d100 ranges; dice off names the die', () => {
  const c = sandbox();
  const t = 'Surges happen.\n| d100 | Effect |\n|---|---|\n01–02 | Roll again\n03–07 | You see invisible creatures';
  const h = c.tblFor('Wild Magic', t, '');
  assert.match(h, /data-k="Effect"/);
  c.tblRoll('Effect');
  assert.equal(c.toasted, 'Effect: rolled 6 → You see invisible creatures');
  assert.equal(c.tblStrip(t), 'Surges happen.');
  assert.equal(c.tblIn('a | b\nc | d').length, 0); // two lines are not a table
  c.ST = () => false;
  const off = c.tblFor('Wild Magic', t, '');
  assert.match(off, /▦ Effect table \(d100\)/);
  c.tblShow('Effect', '');
  assert.doesNotMatch(c.opened, /tblroll/);
  assert.match(c.opened, /<th scope="col">d100<\/th>/);
});

test('several die tables in one (tab separated, Trait then Ideal): each gets its own table and roll button', () => {
  const c = sandbox();
  const t = 'Suggested characteristics.\nd8\tTrait\n1\tFey laughter\n6\tNew ideas\nd8\tIdeal\n1\tFriendship\n6\tHonor';
  c.tblFor('Witchlight Hand', t, '');
  c.tblShow('Trait', '');
  assert.equal((c.opened.match(/<table/g) || []).length, 2);
  assert.match(c.opened, /data-i="0"[^>]*>🎲 d8<\/button><\/th><th scope="col">Trait/);
  assert.match(c.opened, /data-i="1"[^>]*>🎲 d8<\/button><\/th><th scope="col">Ideal/);
  c.tblRoll('Trait', '1');
  assert.equal(c.toasted, 'Trait · Ideal: rolled 6 → Honor');
  c.tblRoll('Trait', '0');
  assert.equal(c.toasted, 'Trait · Trait: rolled 6 → New ideas');
});

test('unknown table name opens nothing', () => {
  const c = sandbox();
  c.tblShow('Nope', '');
  assert.equal(c.opened, null);
});

test('opened over another popup (creator, level up), the table goes on the second layer', () => {
  const T = { n: 'Trinkets', src: 'My Book', h: ['d6', 'Trinket'], r: [['1', 'A key']] };
  const c = sandbox({ under: true, lib: [T] });
  c.tblShow('Beast Shapes', '');
  assert.equal(c.opened, null); // the popup underneath is left alone
  assert.equal(c.ov2.hidden, false);
  assert.match(c.mb2.innerHTML, /Giant eagle/);
  c.tblShow('Trinkets', 'My Book');
  assert.doesNotMatch(c.mb2.innerHTML, /data-a="tbledit"/); // editing would replace the popup underneath
  assert.equal(c.tblX(), true);
  assert.equal(c.ov2.hidden, true);
  assert.equal(c.tblX(), false);
});

// class progression tables, from the real lvl.json
function pickFrom(file, names) {
  const L = fs.readFileSync(path.join(__dirname, '../js/sheet', file), 'utf8').split('\n');
  return names.map(n => {
    const i = L.findIndex(l => l.startsWith(`function ${n}(`) || l.startsWith(`const ${n}=`));
    assert.ok(i >= 0, `missing ${n} in ${file}`);
    let j = i + 1; while (j < L.length && L[j].startsWith('  ')) j++;
    return L.slice(i, j).join('\n');
  }).join('\n');
}
function clsBox(own = []) {
  const ctx = {
    R: { lib: { table: [], class: own } }, S: { sub: '' }, DRAC: {},
    LVD: JSON.parse(fs.readFileSync(path.join(__dirname, '../data/lvl.json'), 'utf8')),
    esc: s => String(s), toast: () => {},
  };
  vm.createContext(ctx);
  vm.runInContext([
    pickFrom('core.js', ['CL', 'FULL', 'ORD']).replace(/^const /gm, 'var '),
    pickFrom('classes.js', ['myCls', 'mySubs', 'reEsc', 'subHit', 'clsLv', 'clsMerge']),
    pickFrom('rules.js', ['clsInfo', 'slotsOne', 'pactAt']),
    pickFrom('level.js', ['subsFor']),
    pick(['tblSRD', 'lvOrd', 'clsTbl', 'clsBtn']),
  ].join('\n'), ctx);
  return ctx;
}
const col = (T, h) => T.h.indexOf(h);
const J = x => JSON.parse(JSON.stringify(x)); // vm arrays come from another realm

test('class table: levels 1 to 20 with proficiency, features and class columns', () => {
  const c = clsBox(), T = c.clsTbl('Barbarian');
  assert.equal(T.r.length, 20);
  assert.deepEqual(J(T.h.slice(0, 3)), ['Level', 'Prof.', 'Features']);
  assert.deepEqual(J(T.r.map(r => r[0]).slice(0, 4)), ['1st', '2nd', '3rd', '4th']);
  assert.equal(T.r[10][0], '11th'); assert.equal(T.r[11][0], '12th'); assert.equal(T.r[19][0], '20th');
  assert.equal(T.r[0][1], '+2'); assert.equal(T.r[4][1], '+3'); assert.equal(T.r[16][1], '+6');
  assert.match(T.r[0][2], /Rage/);
  assert.equal(T.r[0][col(T, 'Rage count')], '2');
  assert.ok(T.h.includes('Rage count'));
  assert.ok(!T.h.includes('1st')); // no spell slots for a barbarian
  assert.equal(T.sl, 0);
});

test('class table: full caster gets cantrips and slots, matching the slot rules', () => {
  const c = clsBox(), T = c.clsTbl('Wizard');
  assert.equal(T.sl, 9);
  assert.deepEqual(J(T.h.slice(-9)), ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th']);
  assert.equal(T.r[0][col(T, 'Cantrips')], '3');
  assert.equal(T.r[0][col(T, '1st')], '2');
  assert.equal(T.r[0][col(T, '2nd')], '—');
  assert.equal(T.r[4][col(T, '3rd')], '2');
  assert.equal(T.r[19][col(T, '9th')], '1');
  const B = c.clsTbl('Bard');
  assert.equal(B.r[4][col(B, 'Bardic inspiration die')], 'd8'); // die columns read as dice
});

test('class table: half caster has no slots at 1st level, warlock shows pact slots', () => {
  const c = clsBox(), P = c.clsTbl('Paladin');
  assert.equal(P.r[0][col(P, '1st')], '—');
  assert.equal(P.r[1][col(P, '1st')], '2');
  assert.equal(col(P, '6th'), -1); // paladins top out at 5th-level slots
  assert.equal(P.sl, 5); // the popup note says 1st to 5th, not 1st to 9th
  const W = c.clsTbl('Warlock');
  assert.deepEqual(J([W.r[0][col(W, 'Pact slots')], W.r[0][col(W, 'Slot level')]]), ['1', '1st']);
  assert.deepEqual(J([W.r[10][col(W, 'Pact slots')], W.r[10][col(W, 'Slot level')]]), ['3', '5th']);
  assert.equal(col(W, '1st'), -1);
});

test('class table: a picked subclass adds its features, marked', () => {
  const c = clsBox(), T = c.clsTbl('Barbarian', 'Path of the Berserker');
  assert.equal(T.sub, 'Berserker');
  assert.match(T.r[2][2], /Frenzy \(Berserker\)/);
  assert.doesNotMatch(c.clsTbl('Barbarian').r[2][2], /Frenzy/);
  assert.equal(c.clsTbl('Barbarian', 'Zealot').sub, ''); // unknown subclass: class features only
});

test('class table: your own class, unknown class, and "the X table" in feature text', () => {
  const own = { n: 'Witch', hd: 6, prog: 'full', lv: { 1: { f: [['Hex Craft', '']], c: 3 }, 2: { f: [['Familiar', '']] } } };
  const c = clsBox([own]), T = c.clsTbl('Witch');
  assert.equal(T.r.length, 20);
  assert.equal(T.r[0][2], 'Hex Craft'); assert.equal(T.r[1][2], 'Familiar');
  assert.equal(T.r[0][col(T, '1st')], '2');
  assert.equal(c.clsTbl('Nope'), null);
  assert.equal(c.tblSRD('Sorcerer').h[0], 'Level'); // feature text naming a class table still finds it
  assert.match(c.clsBtn('Bard', 'Lore'), /data-a="clstbl" data-k="Bard" data-sub="Lore"/);
});

test('popup table: header row and first column are real headers (pinned by css), long cells get room', () => {
  const c = sandbox();
  const h = c.tblRows({ h: ['Level', 'Features'], r: [['1st', 'A very long feature list that goes on and on, past forty characters']] });
  assert.match(h, /<thead><tr><th scope="col">Level<\/th>/);
  assert.match(h, /<tbody><tr><th scope="row">1st<\/th>/);
  assert.match(h, /<td class="lt">A very long/);
  const css = fs.readFileSync(path.join(__dirname, '../css/app.css'), 'utf8');
  assert.match(css, /\.tblm \.ftab th:first-child\{position:sticky;left:0/);
  assert.match(css, /\.ftab thead th\{position:sticky;top:0\}/);
});

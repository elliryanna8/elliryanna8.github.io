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
    $: id => (id === 'ov' ? { querySelector: () => modal } : null),
    opened: null, cls,
  };
  ctx.openM = h => { ctx.opened = h; cls.delete('mwide'); };
  vm.createContext(ctx);
  vm.runInContext(pick(['tblSRD', 'tblLib', 'tblNames', 'tblRows', 'tblRollB', 'tblHtml', 'tblGet', 'tblShow', 'tblFor']), ctx);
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

test('saved book table: popup offers roll and edit, card keeps the roll button', () => {
  const T = { n: 'Trinkets', src: 'My Book', h: ['d6', 'Trinket'], r: [['1', 'A key'], ['2-6', 'A coin']] };
  const c = sandbox({ lib: [T], loc: { book: 'My Book', pg: 3 } });
  const h = c.tblFor('Odd Find', 'Roll on the Trinkets table.', 'Urchin (background)');
  assert.match(h, /data-src="My Book"/);
  assert.match(h, /data-a="tblroll"/);
  assert.doesNotMatch(h, /<table/);
  c.tblShow('Trinkets', 'My Book');
  assert.match(c.opened, /A coin/);
  assert.match(c.opened, /data-a="tblroll"/);
  assert.match(c.opened, /data-a="tbledit"/);
});

test('unknown table name opens nothing', () => {
  const c = sandbox();
  c.tblShow('Nope', '');
  assert.equal(c.opened, null);
});

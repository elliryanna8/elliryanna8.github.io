// clickable rules terms and the stack of pinned tips (js/sheet/rtip.js)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const J = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../data', f), 'utf8'));
const RULES = J('rules.json'), SPELLS = J('spells.json').concat(J('spells24.json'));
const CONDT = {};
for (const c of J('condition.json')) (CONDT[c.n] = CONDT[c.n] || {})[c.v] = c.text;

function sandbox() {
  const ctx = {
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    DL: { json: () => new Promise(() => {}), load: () => new Promise(() => {}) }, condLoad() {}, spellsReady: new Promise(() => {}),
    SPL: SPELLS, SP: Object.fromEntries(SPELLS.map(s => [s.n, s])), CONDT, S: { custom: [], spells: [] },
    ORD: ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th'],
    document: { addEventListener() {} }, addEventListener() {}, setTimeout, Element: class {},
  };
  ctx.spell = n => ctx.SP[n] || null;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/sheet/rtip.js'), 'utf8'), ctx);
  vm.runInContext(`RTD=${JSON.stringify(RULES)}`, ctx);
  return { ctx, run: s => vm.runInContext(s, ctx) };
}
const keys = h => [...h.matchAll(/data-lk="([^"]+)"/g)].map(m => m[1].replace(/&#39;|&amp;/g, x => ({ '&#39;': "'", '&amp;': '&' })[x]));
const { ctx, run } = sandbox();
const link = (t, o) => ctx.rtLink(t, o || {});

test('conditions, rules terms and spells become clickable, text is escaped', () => {
  const h = link('You have advantage on saves against being frightened <b> and can cast magic missile.');
  assert.deepEqual(keys(h), ['r:advantage', 'c:Frightened', 's:Magic Missile']);
  assert.match(h, /&lt;b&gt;/);
  assert.match(h, /<span class="lk" role="button" tabindex="0" data-lk="c:Frightened">frightened<\/span>/);
});

test('each term is linked once, at its first match', () => {
  const h = link('Prone, then prone again, then Prone.');
  assert.equal(keys(h).length, 1);
  assert.equal((h.match(/class="lk"/g) || []).length, 1);
});

test('a tip never links its own term', () => {
  assert.deepEqual(keys(link('A grappled creature is grappled.', { self: 'c:Grappled' })), []);
  assert.deepEqual(keys(link('Grappled ends if the grappler is incapacitated.', { self: 'c:Grappled' })), ['c:Incapacitated']);
});

test('one-word spells that are ordinary words need "spell", "cantrip" or "cast" next to them', () => {
  assert.deepEqual(keys(link('It sheds bright light in a 20-foot radius.')), []);
  assert.deepEqual(keys(link('You learn the light cantrip.')), ['s:Light', 'r:cantrip']);
  assert.deepEqual(keys(link('You can cast Shield without a slot.')), ['s:Shield']);
  assert.deepEqual(keys(link('A fireball explodes.')), ['s:Fireball']);
});

test('a rules term wins over a spell of the same name unless the spell is named as one', () => {
  assert.deepEqual(keys(link('You have darkvision out to 60 feet.')), ['r:darkvision']);
  assert.deepEqual(keys(link('You can cast darkvision on yourself.')), ['s:Darkvision']);
  assert.deepEqual(keys(link('You have resistance to fire damage.')), ['r:resistance', 'r:dt-fire']);
});

test('case-sensitive terms only match as written', () => {
  assert.deepEqual(keys(link('Each creature in a 30-foot Line.')), ['r:line']);
  assert.deepEqual(keys(link('Stand in a line.')), []);
  assert.deepEqual(keys(link('A Light, Finesse weapon.')), ['r:wp-light', 'r:wp-finesse']);
  assert.deepEqual(keys(link('It is light to carry.')), []);
  assert.deepEqual(keys(link('Light armor and a Light crossbow.')), []);
  assert.deepEqual(keys(link('Domains such as Life, Light, Nature.')), []);
});

test('curly apostrophes and **bold** markup', () => {
  assert.deepEqual(keys(link('You can cast Hunter’s Mark.')), ["s:Hunter's Mark"]);
  const h = link('**Prone.** You fall down.', { md: true });
  assert.match(h, /^<b><span class="lk"[^>]*>Prone<\/span>\.<\/b>/);
});

test('loop rule: a term already open closes everything on top of its first copy', () => {
  const st = ks => ks.map(k => ({ k })), step = (...a) => ({ ...ctx.rtStep(...a) });
  // open A, then B from A, then C from B; clicking A inside C leaves only A
  assert.deepEqual(step(st(['A', 'B', 'C']), 'A', 2, false), { keep: 1, push: false });
  // clicking B inside C closes C, B stays on top
  assert.deepEqual(step(st(['A', 'B', 'C']), 'B', 2, false), { keep: 2, push: false });
  // a new term from A closes what was above A, then opens on top of it
  assert.deepEqual(step(st(['A', 'B', 'C']), 'D', 0, false), { keep: 1, push: true });
  // a new term from the sheet starts over
  assert.deepEqual(step(st(['A', 'B']), 'D', -1, false), { keep: 0, push: true });
  // clicking the same link again closes its tip
  assert.deepEqual(step(st(['A', 'B']), 'B', 0, true), { keep: 1, push: false });
});

test('tip bodies: condition with the other edition offered, spell with its details and no self link', () => {
  const c = ctx.rtBody('c:Prone', 2014);
  assert.equal(c.v, 2014); assert.equal(c.alt, 2024);
  assert.equal(ctx.rtBody('c:Prone', 2024).v, 2024);
  const s = ctx.rtBody('s:Fireball', 2014);
  assert.match(s.h, /3rd-level evocation/); assert.match(s.h, /Casting time/);
  assert.ok(!keys(s.h).includes('s:Fireball'));
  assert.ok(keys(s.h).includes('r:saving-throw') || keys(s.h).includes('r:dt-fire'));
  assert.equal(ctx.rtBody('s:Fireball', 2024).v, 2024);
  assert.equal(ctx.rtBody('r:nope', 2014), null);
});

test('every rules entry opens and every link in it opens too (no dead ends)', () => {
  const seen = new Set(), todo = [...new Set(RULES.map(r => 'r:' + r.k))];
  for (const v of [2014, 2024]) for (const k of todo) {
    const b = ctx.rtBody(k, v); assert.ok(b, k);
    for (const x of keys(b.h)) if (!seen.has(x)) { seen.add(x); assert.ok(ctx.rtBody(x, v), `${k} links ${x}`); }
  }
});

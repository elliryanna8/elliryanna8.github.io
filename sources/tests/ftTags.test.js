// 5e.tools {@tag} text: filter-style tags show their own words, never their filter arguments
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), vm = require('vm'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../js/sheet/homebrew.js'), 'utf8').split('\n');
const i = src.findIndex(l => l.startsWith('const FT=')); let j = i + 1; while (j < src.length && src[j].startsWith('  ')) j++;
const ctx = vm.createContext({}); vm.runInContext(src.slice(i, j).join('\n') + '\nthis.FT=FT;', ctx);
const tag = ctx.FT.tag;

test('filter tags keep their words (Fighting Style, Weapon Mastery)', () => {
  assert.equal(tag('gain a {@filter Fighting Style feat|feats|category=FS} of your choice'), 'gain a Fighting Style feat of your choice');
  assert.equal(tag('three kinds of {@filter Simple|items|type=simple weapon} or {@filter Martial|items|type=martial weapon} weapons'), 'three kinds of Simple or Martial weapons');
});
test('other tags still use their display text', () => {
  assert.equal(tag('{@item longsword|phb|long sword}'), 'long sword');
  assert.equal(tag('{@spell fire bolt}'), 'fire bolt');
  assert.equal(tag('{@quickref difficult terrain||3||rough ground}'), 'rough ground');
  assert.equal(tag('{@link the site|https://example.com}'), 'the site');
  assert.equal(tag('{@condition prone|xphb|Prone=x}'), 'prone');
});

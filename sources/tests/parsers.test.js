const test = require('node:test');
const assert = require('node:assert/strict');
const { parseRB, parseSpell, subParse } = require('../js/lib/parsers.js');

test('parseSpell extracts spell metadata and damage rolls', () => {
  const spell = parseSpell([
    'Fire Bolt', 'Evocation cantrip', 'Casting Time: 1 action',
    'Range: 120 feet', 'Components: V, S', 'Duration: Instantaneous',
    'You hurl a mote of fire. Make a ranged spell attack. On a hit, the target takes 1d10 fire damage.'
  ].join('\n'));
  assert.equal(spell.n, 'Fire Bolt');
  assert.equal(spell.l, 0);
  assert.equal(spell.r, '120 feet');
  assert.equal(spell.rolls[0].type, 'fire');
  assert.equal(spell.rolls[0].die, 10);
});

test('parseRB extracts background proficiencies and equipment', () => {
  const background = parseRB([
    'Acolyte', 'Skill Proficiencies: Insight, Religion',
    'Languages: Common and Celestial', 'Equipment: A holy symbol, 5 gp'
  ].join('\n'), 'bg');
  assert.equal(background.n, 'Acolyte');
  assert.deepEqual(background.sk, ['Insight', 'Religion']);
  assert.deepEqual(background.lang, ['Common', 'Celestial']);
  assert.equal(background.gp, 5);
});

test('subParse groups subclass features and assigns their levels', () => {
  const features = subParse([
    'Arcane Tradition', 'Evocation', 'Evocation Savant',
    'Beginning when you choose this school at 2nd level, the gold and time are reduced.'
  ].join('\n'), 'Wizard');
  assert.equal(features[0].n, 'Evocation Savant');
  assert.equal(features[0].L, 2);
});

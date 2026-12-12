const test = require('node:test');
const assert = require('node:assert/strict');
const {detect} = require('../js/lib/resourceDetector.js');

test('detects fixed uses per long rest', () => {
  const r=detect("Dragon's Wrath", 'You can unleash your draconic fury three times. You regain all expended uses when you finish a long rest.');
  assert.equal(r.confidence,'high'); assert.equal(r.resource.max,3); assert.equal(r.resource.reset,'long');
});
test('detects short-rest use', () => {
  const r=detect('Second Wind','You can use this feature once per short rest.');
  assert.equal(r.confidence,'high'); assert.equal(r.resource.max,1); assert.equal(r.resource.reset,'short');
});
test('detects proficiency bonus scaling', () => {
  const r=detect('Shadow Step','You can use this ability a number of times equal to your proficiency bonus, regaining all expended uses when you finish a long rest.');
  assert.equal(r.confidence,'high'); assert.equal(r.resource.mt,'pb');
});
test('detects ability modifier scaling', () => {
  const r=detect('Divine Sense','You can use this feature a number of times equal to 1 + your Charisma modifier. You regain all expended uses when you finish a long rest.');
  assert.equal(r.confidence,'high'); assert.equal(r.resource.mt,'mod'); assert.equal(r.resource.ma,'cha'); assert.equal(r.resource.add,1);
});
test('detects a named point pool', () => {
  const r=detect('Font of Magic','You have 2 sorcery points, and you regain all expended sorcery points when you finish a long rest.');
  assert.equal(r.confidence,'high'); assert.equal(r.resource.name,'Sorcery Points'); assert.equal(r.resource.max,2);
});
test('flags an incomplete resource for review', () => {
  const r=detect('Arcane Shield','You can expend one charge to reduce the damage you take.');
  assert.equal(r.confidence,'medium');
});
test('does not treat once per turn as a resource', () => {
  assert.equal(detect('Opportunity','Once per turn, when a creature leaves your reach...').confidence,'none');
});
test('does not treat passive traits as resources', () => {
  assert.equal(detect('Darkvision','You can see in dim light within 60 feet of you as if it were bright light.').confidence,'none');
});
test('detects explicitly stated pool', () => {
  const r=detect('Arcane Reserve','You have a pool of 5 mana points. You regain all expended mana points when you finish a long rest.');
  assert.equal(r.confidence,'high'); assert.equal(r.resource.max,5); assert.equal(r.resource.name,'Mana Points');
});

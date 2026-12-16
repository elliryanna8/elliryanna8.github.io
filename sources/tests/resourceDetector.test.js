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
test('detects a dice pool sized by 1 + an ability modifier (Death Coil)', () => {
  const r=detect('Death Coil',"You have a pool of d8s to fuel this ability. The number of dice in the pool equals one plus your Charisma modifier (minimum of one die). As a Bonus Action, you can force a creature to make a Constitution saving throw, expending dice from the pool. The maximum number of dice you can expend at once equals your Charisma modifier (minimum of one die). The target takes Necrotic damage equal to the roll's total. Your pool regains all expended dice when you finish a Long Rest.");
  assert.equal(r.confidence,'high'); assert.equal(r.resource.name,'Death Coil Dice');
  assert.equal(r.resource.mt,'mod'); assert.equal(r.resource.ma,'cha'); assert.equal(r.resource.add,1); assert.equal(r.resource.reset,'long');
});
test('detects twice proficiency bonus and half level rounded up', () => {
  const a=detect('X','You have a number of uses equal to twice your proficiency bonus, and you regain all expended uses when you finish a Long Rest.');
  assert.equal(a.resource.mt,'pb'); assert.equal(a.resource.mul,2);
  const b=detect('Y','This feature has a number of charges equal to half your Wizard level (rounded up). It regains all expended charges when you finish a Short or Long Rest.');
  assert.equal(b.confidence,'high'); assert.equal(b.resource.mt,'halfup'); assert.equal(b.resource.reset,'short');
});
test('healing equal to your level is not a level-sized pool', () => {
  const r=detect('Mend','You regain hit points equal to your Paladin level. Once you use this feature, you cannot use it again until you finish a long rest.');
  assert.equal(r.resource.mt,'fixed'); assert.equal(r.resource.max,1);
});

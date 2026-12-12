const test=require('node:test');const assert=require('node:assert/strict');
const {parseEquipment,resolveEntry,resolveSpells}=require('../js/lib/pdfCharacterImporter.js');
const items=[{n:'Quarterstaff',cost:'2 sp',wt:4,dmg:'1d6',dt:'bludgeoning'},{n:'Dagger',cost:'2 gp',wt:1,dmg:'1d4',dt:'piercing'},{n:"Dungeoneer's Pack",cost:'12 gp',wt:55},{n:'Crowbar',cost:'2 gp',wt:5},{n:'Hammer',cost:'1 gp',wt:3},{n:'Piton',cost:'5 cp',wt:.25},{n:'Torch',cost:'1 cp',wt:1},{n:'Tinderbox',cost:'5 sp',wt:1},{n:'Rations',cost:'5 sp',wt:2},{n:'Waterskin',cost:'2 sp',wt:5},{n:'Hempen Rope',cost:'1 gp',wt:10},{n:'Backpack',cost:'2 gp',wt:5},{n:'Small Knife',cost:'2 gp',wt:1},{n:'Common Clothes',cost:'5 sp',wt:3},{n:'Rope, hempen (50 feet)',cost:'1 gp',wt:10},{n:'Clothes, common',cost:'5 sp',wt:3}];
test('resolves exact and common typo spellings against compendium',()=>{const r=resolveEntry('Magic Missle',[{n:'Magic Missile'}]);assert.equal(r.entry.n,'Magic Missile');assert.equal(r.match,'fuzzy')});
test('parses run-on equipment, quantities and preserves custom entries',()=>{const out=parseEquipment("Quarterstaff Iron Coin (Arcane Focus) Dungeoneer's Pack Dagger x2 Backpack Crowbar Hammer Piton x10 Torch x10 Tinderbox Rations x10 Waterskin Hempen Rope Small Knife Map of the City Nibbles (Pet Mouse) Common Clothes Hooded Cloak Tribe Horn",{items,magicitems:[]});
 assert.ok(out.some(x=>x.name==='Quarterstaff'&&x.entry));assert.ok(out.some(x=>x.name==='Dagger'&&x.qty===2&&x.entry));assert.ok(out.some(x=>x.name==='Piton'&&x.qty===10&&x.entry));assert.ok(out.some(x=>x.name==='Iron Coin (Arcane Focus)'&&x.custom));assert.ok(out.some(x=>x.custom&&x.name.includes('Nibbles (Pet Mouse)')));assert.ok(out.some(x=>x.custom&&x.name.includes('Map of the City')));
});
test('does not silently discard unmatched equipment',()=>{const out=parseEquipment('My Strange Relic',{items,magicitems:[]});assert.equal(out[0].name,'My Strange Relic');assert.equal(out[0].custom,true)});
test('resolves spells as canonical catalogue entries',()=>{const r=resolveSpells(['Fire Bolt','Magic Missle'],[{n:'Fire Bolt',l:0},{n:'Magic Missile',l:1}]);assert.equal(r[0].entry.l,0);assert.equal(r[1].entry.n,'Magic Missile')});

test('uses real PDF line breaks to resolve Arya-style equipment individually',()=>{const text="Quarterstaff\r\nIron Coin (Arcane Focus)\r\nDungeoneer's Pack\r\nDagger x2\r\nPiton x10\r\nHempen Rope\r\nMap of the City\r\nNibbles (Pet Mouse)\r\nCommon Clothes\r\nHooded Cloak\r\nTribe Horn";const out=parseEquipment(text,{items,magicitems:[]});assert.ok(out.some(x=>x.name==='Dagger'&&x.qty===2&&x.entry));assert.ok(out.some(x=>x.name==='Piton'&&x.qty===10&&x.entry));assert.ok(out.some(x=>x.name==='Rope, hempen (50 feet)'&&x.entry));assert.ok(out.some(x=>x.name==='Clothes, common'&&x.entry));for(const n of ['Iron Coin (Arcane Focus)','Map of the City','Nibbles (Pet Mouse)','Hooded Cloak','Tribe Horn'])assert.ok(out.some(x=>x.name===n&&x.custom),n)});

test('imports the supplied Arya PDF field data against the bundled compendia',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const fields=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/arya-pdf-fields.json'),'utf8'));
 const realItems=require('../data/item.json'),realMagic=require('../data/magicitem.json');
 const realSpells=[...require('../data/spells.json'),...require('../data/spells24.json')];
 const eq=parseEquipment(fields.Equipment,{items:realItems,magicitems:realMagic});
 assert.equal(fields.CharacterName,'Arya');assert.equal(fields.ClassLevel,'Wild Magic Sorcerer 2');
 assert.ok(eq.find(x=>x.name==='Dagger'&&x.qty===2&&x.entry));
 assert.ok(eq.find(x=>x.name==='Piton'&&x.qty===10&&x.entry));
 assert.ok(eq.find(x=>x.name==='Rope, hempen (50 feet)'&&x.entry));
 assert.ok(eq.find(x=>x.name==='Iron Coin (Arcane Focus)'&&x.custom));
 const spellNames=Object.entries(fields).filter(([k,v])=>/^Spells \d+$/.test(k)&&v).map(([,v])=>v);
 const resolved=resolveSpells(spellNames,realSpells);
 assert.ok(resolved.find(x=>x.name==='Magic Missle'&&x.entry&&x.entry.n==='Magic Missile'));
 assert.ok(resolved.find(x=>x.name==='Witch Bolt'&&!x.entry));
});

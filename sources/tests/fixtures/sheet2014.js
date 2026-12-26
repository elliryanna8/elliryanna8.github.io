// A stand-in for the 2014 fillable character sheet: same field names (including the trailing and double spaces some
// copies have), laid out roughly like the real three pages. Built with pdf-lib at test time; no Wizards file is used.
// opt.scramble: shuffles which "Spells NNNN" name sits on which line (the filler must go by position, not number)
// opt.swapAbil: swaps the STR/STRmod names (the filler must go by box size)
// opt.only: build just these field names (for a sheet that's missing fields)
// opt.noDA: text fields without their own font setting, using the form's (as the real sheet has them)
module.exports = async function makeSheet(L, opt = {}) {
  const doc = await L.PDFDocument.create(), form = doc.getForm();
  const P = [doc.addPage([612, 792]), doc.addPage([612, 792]), doc.addPage([612, 792])];
  const want = n => !opt.only || opt.only.includes(n.trim().replace(/\s+/g, ' '));
  const T = (p, name, x, y, w, h, ml) => { if (!want(name)) return; const f = form.createTextField(name); if (ml) f.enableMultiline(); f.addToPage(P[p], { x, y, width: w, height: h, borderWidth: 0 }); return f };
  const C = (p, name, x, y, s = 8) => { if (!want(name)) return; form.createCheckBox(name).addToPage(P[p], { x, y, width: s, height: s, borderWidth: 0 }) };
  // page 1: header
  T(0, 'CharacterName', 40, 730, 200, 24); T(0, 'ClassLevel', 270, 740, 100, 14); T(0, 'Background', 380, 740, 100, 14); T(0, 'PlayerName', 490, 740, 100, 14);
  T(0, 'Race ', 270, 715, 100, 14); T(0, 'Alignment', 380, 715, 100, 14); T(0, 'XP', 490, 715, 100, 14);
  // ability column: big box above the small oval
  const big = opt.swapAbil ? 'mod' : '', small = opt.swapAbil ? '' : 'mod';
  [['STR', 'STR'], ['DEX', 'DEX'], ['CON', 'CON'], ['INT', 'INT'], ['WIS', 'WIS'], ['CHA', 'CHa']].forEach(([a, m], i) => {
    const y = 640 - i * 70, nm = s => s === 'mod' ? (m + 'mod' + (a === 'DEX' ? ' ' : '')) : a;
    T(0, nm(big), 30, y, 40, 30); T(0, nm(small), 37, y - 18, 26, 14);
  });
  T(0, 'Inspiration', 90, 660, 20, 16); T(0, 'ProfBonus', 90, 635, 20, 16);
  ['Strength', 'Dexterity', 'Constitution', 'Intelligence', 'Wisdom', 'Charisma'].forEach((a, i) => { T(0, 'ST ' + a, 100, 600 - i * 12, 18, 10); C(0, 'Check Box ' + [11, 18, 19, 20, 21, 22][i], 90, 601 - i * 12) });
  ['Acrobatics', 'Animal', 'Arcana', 'Athletics', 'Deception ', 'History ', 'Insight', 'Intimidation', 'Investigation ', 'Medicine', 'Nature', 'Perception ', 'Performance', 'Persuasion', 'Religion', 'SleightofHand', 'Stealth ', 'Survival']
    .forEach((s, i) => { T(0, s, 100, 500 - i * 12, 18, 10); C(0, 'Check Box ' + (23 + i), 90, 501 - i * 12) });
  T(0, 'Passive', 30, 270, 24, 16); T(0, 'ProficienciesLang', 30, 60, 170, 200, true);
  // middle column
  T(0, 'AC', 230, 640, 40, 30); T(0, 'Initiative', 285, 640, 40, 30); T(0, 'Speed', 340, 640, 40, 30);
  T(0, 'HPMax', 300, 610, 60, 12); T(0, 'HPCurrent', 230, 570, 150, 30); T(0, 'HPTemp', 230, 520, 150, 30);
  T(0, 'HDTotal', 245, 480, 50, 10); T(0, 'HD', 235, 455, 70, 20);
  [12, 13, 14].forEach((n, i) => C(0, 'Check Box ' + n, 340 + i * 12, 475)); [15, 16, 17].forEach((n, i) => C(0, 'Check Box ' + n, 340 + i * 12, 460));
  [['Wpn Name', 'Wpn1 AtkBonus', 'Wpn1 Damage'], ['Wpn Name 2', 'Wpn2 AtkBonus ', 'Wpn2 Damage '], ['Wpn Name 3', 'Wpn3 AtkBonus  ', 'Wpn3 Damage ']]
    .forEach((r, i) => { T(0, r[0], 230, 410 - i * 18, 60, 14); T(0, r[1], 295, 410 - i * 18, 30, 14); T(0, r[2], 330, 410 - i * 18, 55, 14) });
  T(0, 'AttacksSpellcasting', 230, 250, 155, 100, true);
  ['CP', 'SP', 'EP', 'GP', 'PP'].forEach((c, i) => T(0, c, 230, 200 - i * 26, 30, 18)); T(0, 'Equipment', 265, 60, 120, 160, true);
  // right column
  T(0, 'PersonalityTraits ', 400, 660, 180, 50, true); T(0, 'Ideals', 400, 600, 180, 40, true); T(0, 'Bonds', 400, 550, 180, 40, true); T(0, 'Flaws', 400, 500, 180, 40, true);
  T(0, 'Features and Traits', 400, 60, 180, 420, true);
  // page 2
  T(1, 'CharacterName 2', 40, 730, 200, 24); ['Age', 'Height', 'Weight', 'Eyes', 'Skin', 'Hair'].forEach((k, i) => T(1, k, 270 + (i % 3) * 110, 740 - Math.floor(i / 3) * 25, 100, 14));
  if (want('CHARACTER IMAGE')) { const b = form.createButton('CHARACTER IMAGE'); b.addToPage('', P[1], { x: 40, y: 480, width: 170, height: 200 }) }
  T(1, 'Allies', 230, 480, 350, 200, true); T(1, 'FactionName', 470, 660, 100, 14); T(1, 'Backstory', 40, 60, 170, 400, true); T(1, 'Feat+Traits', 230, 260, 350, 200, true); T(1, 'Treasure', 230, 60, 350, 180, true);
  // page 3: spellcasting header, then three columns of level blocks
  T(2, 'Spellcasting Class 2', 40, 730, 200, 24); T(2, 'SpellcastingAbility 2', 300, 735, 80, 20); T(2, 'SpellSaveDC  2', 400, 735, 80, 20); T(2, 'SpellAtkBonus 2', 500, 735, 80, 20);
  const lines = [], R = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const order = { 0: [1014, ...R(1016, 1022)], 1: [1015, ...R(1023, 1033)], 2: [1046, ...R(1034, 1045)], 3: [1048, 1047, ...R(1049, 1058)], 4: [1061, 1060, ...R(1062, 1070)], 5: [1074, 1073, ...R(1075, 1081)], 6: [1083, 1082, ...R(1084, 1090)], 7: [1092, 1091, ...R(1093, 1099)], 8: [1101, 1100, ...R(1102, 1106)], 9: [1108, 1107, ...R(1109, 1113)] };
  const colsL = [[0, 1, 2], [3, 4, 5], [6, 7, 8, 9]], X = [30, 222, 414];
  let box = 3000;
  colsL.forEach((ls, c) => { let y = 690; for (const l of ls) { if (l) { T(2, 'SlotsTotal ' + (18 + l), X[c] + 30, y, 30, 18); T(2, 'SlotsRemaining ' + (18 + l), X[c] + 70, y, 90, 18) } y -= 24; for (const n of order[l]) { lines.push({ l, n, x: X[c] + 12, y }); if (l) C(2, 'Check Box ' + (box++), X[c], y + 2, 7); y -= 14 } y -= 6 } });
  let names = lines.map(x => x.n);
  if (opt.scramble) { let s = 7; names = names.slice().sort(() => ((s = (s * 9301 + 49297) % 233280) / 233280) - .5) }
  lines.forEach((ln, i) => T(2, 'Spells ' + names[i], ln.x, ln.y, 160, 12));
  if (opt.noDA) { for (const f of form.getFields()) if (f instanceof L.PDFTextField) f.acroField.dict.delete(L.PDFName.of('DA')); form.acroForm.dict.set(L.PDFName.of('DA'), L.PDFString.of('/Helv 0 Tf 0 g')) }
  return { bytes: await doc.save({ updateFieldAppearances: false }), lines: lines.map((ln, i) => ({ ...ln, name: 'Spells ' + names[i] })) };
};

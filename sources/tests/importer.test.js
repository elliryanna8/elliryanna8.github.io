/* D&D 5e sheet: fixture tests for the book importer (importer.js).
   Node:    node tests/importer.test.js        run from the project folder (the one with index.html); paths below are from there
            node tests/importer.test.js --verbose    also list the cases that pass
            node tests/importer.test.js --only=feat  run only the groups whose name contains "feat"
            node tests/importer.test.js --file=js/importer.fixed.js   test another copy of the importer (the original passes 30 of 71)
   Browser: open index.html, then paste this file into the dev tools console (or add it with a <script> tag).
            It loads the importer if needed and prints the results. Your own library (R.lib) is in play there,
            so a homebrew class with a clashing name can change a class/subclass result.
   The tests call the real functions: OCR.line, OCR.pre, fragFix, nmFix, bookParas (fed a fake PDF), scanParas,
   and parseRB / parseSpell / subParse from the sheet scripts (pulled out by name in Node). */
(function () {
  'use strict';
  const NODE = typeof window === 'undefined' && typeof require === 'function';

  /* ---------- Node: load the sheet scripts' parsers and js/importer.js into a sandbox ---------- */
  // pull a named top-level declaration out of minified JS (skips strings, templates, comments and regex literals)
  function scanEnd(src, i, semi) {
    let depth = 0, last = '';
    const n = src.length;
    const reOK = () => !last || /[(,=:[!&|?{};+\-*%<>~^]$/.test(last) || /\b(return|typeof|case|in|of|new|delete|void|throw)$/.test(last);
    while (i < n) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); if (i < 0) return n; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '"' || c === "'") { i++; while (i < n && src[i] !== c) { if (src[i] === '\\') i++; i++; } i++; last = 'x'; continue; }
      if (c === '`') { i = skipTpl(src, i + 1); last = 'x'; continue; }
      if (c === '/' && reOK()) {
        i++; let cls = false;
        while (i < n) { const d = src[i]; if (d === '\\') { i += 2; continue; } if (d === '[') cls = true; else if (d === ']') cls = false; else if ((d === '/' && !cls) || d === '\n') break; i++; }
        i++; while (/[a-z]/i.test(src[i])) i++; last = 'x'; continue;
      }
      if (c === '{' || c === '(' || c === '[') depth++;
      else if (c === '}' || c === ')' || c === ']') { depth--; if (!depth && c === '}' && !semi) return i + 1; }
      else if (!depth && semi && (c === ';' || c === '\n')) return i;
      if (!/\s/.test(c)) last = /[\w$]/.test(c) ? (/[\w$]$/.test(last) ? last + c : c) : c;
      i++;
    }
    return n;
  }
  function skipTpl(src, i) {
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { i += 2; continue; }
      if (c === '`') return i + 1;
      if (c === '$' && src[i + 1] === '{') { i = scanEnd(src, i + 1, false); continue; }
      i++;
    }
    return i;
  }
  function extractDecl(src, name) {
    let m = new RegExp('(?:^|[;\\n}])\\s*((?:async\\s+)?function\\s+' + name + '\\s*\\()', 'm').exec(src);
    if (m) { const s = m.index + m[0].length - m[1].length; return src.slice(s, scanEnd(src, src.indexOf('{', s), false)); }
    m = new RegExp('(?:^|[;\\n}])\\s*((?:const|let|var)\\s+' + name + '\\s*=)', 'm').exec(src);
    if (m) { const s = m.index + m[0].length - m[1].length; return src.slice(s, scanEnd(src, s, true)); }
    return null;
  }
  const FROM_HTML = ['AB', 'SK', 'CL', 'ORD', 'SCHOOLS', 'DTYPES', 'ABW', 'SETS', 'ST', 'lev', 'reEsc', 'chRuns', 'chParse', 'parseRB', 'parseSpell', 'subParse'];
  const API = 'OCR,fragFix,nmFix,titleCase,bookParas,scanParas,parseRB,parseSpell,subParse';
  function nodeEnv(dir, file) {
    const fs = require('fs'), path = require('path'), vm = require('vm');
    const rd = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
    const json = (f) => JSON.parse(rd(f));
    const noop = () => {};
    const el = () => ({ style: {}, dataset: {}, classList: { add: noop, remove: noop, toggle: noop }, appendChild: noop, addEventListener: noop, setAttribute: noop, querySelector: () => null, querySelectorAll: () => [] });
    const ctx = {
      console, setTimeout, clearTimeout, queueMicrotask, setInterval: () => 0, clearInterval: noop, addEventListener: noop,
      document: { addEventListener: noop, createElement: el, head: el(), body: el(), getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
      navigator: { hardwareConcurrency: 2 }, localStorage: { getItem: () => null, setItem: noop },
      $: () => null, toast: noop, esc: (s) => String(s),
      DL: { json: async (f) => json(f), load: async (k) => json('data/' + k + '.json') },
      R: { set: {}, lib: {} },
      SPL: json('data/spells.json').concat(fs.existsSync(path.join(dir, 'data/spells24.json')) ? json('data/spells24.json') : []),
    };
    ctx.window = ctx;
    ctx.loadPdf = async () => FAKE_PDF;
    vm.createContext(ctx);
    // the page loads parsers.js first (parseRB, parseSpell and subParse moved there, along with helpers such as ABW);
    // run it the same way, then pull the rest out of the sheet scripts (js/sheet/*.js, in the order index.html loads them)
    const hasParsers = fs.existsSync(path.join(dir, 'js/lib/parsers.js'));
    const parsersSrc = hasParsers ? rd('js/lib/parsers.js') : '';
    if (hasParsers) vm.runInContext(parsersSrc, ctx, { filename: 'parsers.js' });
    const html = [...rd('index.html').matchAll(/<script src="(js\/sheet\/[^"]+)"><\/script>/g)].map((m) => rd(m[1])).join('\n');
    let code = '';
    for (const n of FROM_HTML) {
      const s = extractDecl(html, n);
      if (!s) {
        if (hasParsers && extractDecl(parsersSrc, n)) continue; // lives in parsers.js now
        throw new Error('sheet scripts: could not find ' + n);
      }
      code += s + ';\n';
    }
    vm.runInContext(code, ctx, { filename: 'js/sheet (parsers)' });
    vm.runInContext(rd(file || 'js/importer.js'), ctx, { filename: file || 'js/importer.js' });
    return vm.runInContext('({' + API + '})', ctx);
  }

  /* ---------- a fake pdf.js: bookParas reads these pages as if they came from a PDF ---------- */
  // page = { W, H, lines: [{ t, y, x?, z?, f?, col?, items? }] }; col 1 puts the line in the right-hand column
  // items lets one line mix fonts: [{ s, f?, z? }] (a bold lead-in like "Darkvision." then body text)
  const FAKE_PDF = {
    getDocument: ({ data }) => ({
      promise: Promise.resolve({
        numPages: data.pages.length,
        getMetadata: async () => ({ info: { Title: data.title || '' } }),
        getPage: async (p) => {
          const pg = data.pages[p - 1], W = pg.W || 612, H = pg.H || 792;
          return {
            getViewport: () => ({ width: W, height: H }),
            getTextContent: async () => ({
              items: pg.lines.flatMap((l) => {
                let x = l.x != null ? l.x : l.col ? W / 2 + 20 : 50;
                return (l.items || [{ s: l.t }]).map((it) => {
                  const z = it.z || l.z || 10, w = it.s.length * z * 0.45;
                  const o = { str: it.s, transform: [z, 0, 0, z, x, l.y], width: w, fontName: it.f || l.f || 'Body' };
                  x += w;
                  return o;
                });
              }),
            }),
          };
        },
      }),
    }),
  };
  // lines top to bottom: [text, size?, font?] or {t, z, f, items, col}; gap = line spacing
  function page(rows, o = {}) {
    let y = o.top || 740;
    const lines = [];
    for (const r of rows) {
      if (r === '') { y -= (o.gap || 12) * 1.5; continue; }
      const l = typeof r === 'string' ? { t: r } : Array.isArray(r) ? { t: r[0], z: r[1], f: r[2] } : { ...r };
      if (o.col != null && l.col == null) l.col = o.col;
      if (l.items && !l.t) l.t = l.items.map((i) => i.s).join('');
      l.y = l.y != null ? l.y : y;
      lines.push(l);
      y = l.y - (l.z && l.z > 12 ? l.z * 1.3 : o.gap || 12);
    }
    return { lines };
  }
  const book = (...pages) => ({ pages: pages.map((p) => (p.lines ? p : { lines: p })) });
  const twoCol = (left, right, o = {}) => ({ lines: [...page(left, { ...o, col: 0 }).lines, ...page(right, { ...o, col: 1 }).lines] });

  /* ---------- paragraphs for scanParas: H(text, size) is a heading, P(text) body text ---------- */
  let PN = 0;
  const H = (t, z = 14, o = {}) => ({ t, h: true, z, pn: o.pn != null ? o.pn : PN, f: o.f || 'Head', cp: 0, ...o });
  const P = (t, o = {}) => ({ t, h: false, z: 10, pn: o.pn != null ? o.pn : PN, ...o });
  const paras = (...a) => { const p = a.flat(Infinity); p.title = ''; p.ocr = false; p.chars = 1000; p.pages = 10; return p; };
  const pg = (n) => { PN = n; return []; };

  /* ---------- tiny assertion kit ---------- */
  class Fail extends Error {}
  const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v, null, 0));
  const t = {
    eq(a, b, m) { if (show(a) !== show(b)) throw new Fail((m ? m + ': ' : '') + 'expected ' + show(b) + ', got ' + show(a)); },
    ok(c, m) { if (!c) throw new Fail(m || 'expected true'); },
    no(c, m) { if (c) throw new Fail(m || 'expected false'); },
    has(s, sub, m) { if (!String(s).includes(sub)) throw new Fail((m ? m + ': ' : '') + 'expected ' + show(sub) + ' in ' + show(s)); },
    lacks(s, sub, m) { if (String(s).includes(sub)) throw new Fail((m ? m + ': ' : '') + 'did not expect ' + show(sub) + ' in ' + show(s)); },
    names: (arr) => (arr || []).map((d) => d.n),
  };
  const para = (P, re) => P.find((p) => re.test(p.t));
  const texts = (P) => P.map((p) => p.t);

  /* ====================================================================================
     CASES: [group, name, async (api, t) => {...}]
     ==================================================================================== */
  const CASES = [];
  const it = (g, n, f) => CASES.push([g, n, f]);

  // CASES_START
  /* ---------- OCR.line / OCR.pre: misreads in scanned text ---------- */
  const ocrDoc = (api, txt) => api.OCR.learn([txt || 'You gain the following benefits.']);
  it('ocr.line', 'lncrease → Increase in "Ability Score lncrease"', async ({ OCR }, t) => {
    ocrDoc({ OCR });
    t.eq(OCR.line('Ability Score lncrease. Your Strength score increases by 2.'), 'Ability Score Increase. Your Strength score increases by 2.');
  });
  it('ocr.line', 'lst / rnagic / actlon / spellcastlng', async ({ OCR }, t) => {
    ocrDoc({ OCR });
    t.eq(OCR.line('At lst level, you learn to cast rnagic.'), 'At 1st level, you learn to cast magic.');
    t.eq(OCR.line('As an actlon, you can touch a creature.'), 'As an action, you can touch a creature.');
    t.eq(OCR.line('Wisdom is your spellcastlng ability.'), 'Wisdom is your spellcasting ability.');
  });
  it('ocr.line', '"tbe" → "the" (the bundled text has a stray "tbe" that must not count as a word)', async ({ OCR }, t) => {
    ocrDoc({ OCR });
    t.eq(OCR.line('You gain tbe following benefits.'), 'You gain the following benefits.');
  });
  it('ocr.line', 'fused words are split: bonusaction, Thecreature, savingthrow', async ({ OCR }, t) => {
    ocrDoc({ OCR });
    t.eq(OCR.line('you can use a bonusaction'), 'you can use a bonus action');
    t.eq(OCR.line('Thecreature must succeed on a Wisdom savingthrow.'), 'The creature must succeed on a Wisdom saving throw.');
  });
  it('ocr.line', 'Al 3rd level → At 3rd level; Hit Points al 1st Level', async ({ OCR }, t) => {
    ocrDoc({ OCR });
    t.eq(OCR.line('Al 3rd level, you gain'), 'At 3rd level, you gain');
    t.eq(OCR.line('Hit Points al 1st Level'), 'Hit Points at 1st Level');
  });
  it('ocr.line', 'words the book uses often are left alone (Kalashtar, Warforged)', async ({ OCR }, t) => {
    OCR.learn(['The Kalashtar and the Warforged.', 'Kalashtar Traits', 'A Kalashtar is', 'Warforged Traits', 'Warforged are']);
    t.eq(OCR.line('Kalashtar Traits'), 'Kalashtar Traits');
    t.eq(OCR.line('Warforged Traits'), 'Warforged Traits');
  });
  it('ocr.pre', 'dice: 1d1O → 1d10, 2dl2 → 2d12, 1dl0 → 1d10', async ({ OCR }, t) => {
    t.eq(OCR.pre('Hit Dice: 1d1O per fighter level'), 'Hit Dice: 1d10 per fighter level');
    t.eq(OCR.pre('takes 2dl2 fire damage'), 'takes 2d12 fire damage');
    t.eq(OCR.pre('takes 1dl0 cold damage'), 'takes 1d10 cold damage');
  });
  it('ocr.pre', 'ordinals: 5lh-level → 5th-level, 1lh-level → 11th-level (never "1th"/"lth")', async ({ OCR }, t) => {
    t.eq(OCR.pre('a 5lh-level spell'), 'a 5th-level spell');
    t.eq(OCR.pre('when you reach 1lh-level'), 'when you reach 11th-level');
    t.eq(OCR.pre('lst level and 1Oth level'), '1st level and 10th level');
  });
  it('ocr.pre', 'Ui! Dice → Hit Dice, U!t Points → Hit Points', async ({ OCR }, t) => {
    t.has(OCR.pre('Ui! Dice: 1d8 per bard level'), 'Hit Dice');
    t.has(OCR.pre('U!t Points at 1st Level'), 'Hit Points');
  });

  /* ---------- OCR.seg / word: over-splitting of names the dictionary does not know ---------- */
  const NAMES = ['Moonweaver', 'Shadowblade', 'Ironhide', 'Owlin', 'Hexblade', 'Stormwrought', 'Nightbloom', 'Thornguard', 'Duskwalker', 'Brightblade', 'Frostborn', 'Wildfire'];
  for (const n of NAMES)
    it('ocr.seg', `capitalised name "${n}" is not split into two words`, async ({ OCR }, t) => {
      OCR.learn(['A ' + n + ' appears once in this book.']);
      t.eq(OCR.line('The ' + n + ' gains a bonus.'), 'The ' + n + ' gains a bonus.');
    });
  it('ocr.seg', 'McAllister / MacLeod are not split at the capital letter', async ({ OCR }, t) => {
    OCR.learn(['x']);
    t.eq(OCR.line('Captain McAllister and Brother MacLeod'), 'Captain McAllister and Brother MacLeod');
  });
  it('ocr.seg', 'OCR.seg is exposed and still splits real run-ons', async ({ OCR }, t) => {
    OCR.learn(['x']);
    t.ok(typeof OCR.seg === 'function', 'OCR.seg should be exported');
    t.eq(OCR.seg('bonusaction'), ['bonus', 'action']);
    t.eq(OCR.seg('yourspeed'), ['your', 'speed']);
  });

  /* ---------- fragFix / nmFix: names broken into pieces ---------- */
  it('fragFix', 'two pieces: Sor cerer, Wiz ard, Dragon born', async ({ OCR, fragFix }, t) => {
    OCR.learn(['x']);
    t.eq(fragFix('Sor cerer'), 'Sorcerer');
    t.eq(fragFix('Wiz ard'), 'Wizard');
    t.eq(fragFix('Dragon born Traits'), 'Dragonborn Traits');
  });
  it('fragFix', 'more than two pieces: Ar ti fi cer, Spell cast ing', async ({ OCR, fragFix }, t) => {
    OCR.learn(['x']);
    t.eq(fragFix('Ar ti fi cer'), 'Artificer');
    t.eq(fragFix('Spell cast ing Focus'), 'Spellcasting Focus');
  });
  it('fragFix', 'a piece followed by punctuation: "Dragon born," / "Half ling."', async ({ OCR, fragFix }, t) => {
    OCR.learn(['x']);
    t.eq(fragFix('Dragon born, Elf'), 'Dragonborn, Elf');
    t.eq(fragFix('Half ling.'), 'Halfling.');
  });
  it('fragFix', 'hyphen left by a line break: "Half- Elf" → "Half-Elf"', async ({ OCR, fragFix }, t) => {
    OCR.learn(['x']);
    t.eq(fragFix('Half- Elf Traits'), 'Half-Elf Traits');
  });
  it('fragFix', 'real two-word names are kept: Fire Bolt, Great Weapon Master, Circle of the Moon', async ({ OCR, fragFix }, t) => {
    OCR.learn(['x']);
    for (const s of ['Fire Bolt', 'Great Weapon Master', 'Circle of the Moon', 'Shield Master', 'With In Reach']) t.eq(fragFix(s), s);
  });
  it('nmFix', 'repairs and title-cases a broken name; leaves a good one alone', async ({ OCR, nmFix }, t) => {
    OCR.learn(['x']);
    t.eq(nmFix('Path ofthe Berserker'), 'Path of the Berserker');
    t.eq(nmFix('Ar ti fi cer'), 'Artificer');
    t.eq(nmFix('Oath of Devotion'), 'Oath of Devotion');
  });

  /* ---------- bookParas: lines → paragraphs (fake PDF pages) ---------- */
  const B = async (api, ...pages) => api.bookParas(book(...pages));
  it('bookParas', 'word hyphenated at a line end is rejoined: spell- / casting → spellcasting', async (api, t) => {
    const P = await B(api, page([['Bard', 18], 'Charisma is your spell-', 'casting ability for your bard spells.']));
    t.has(texts(P).join('\n'), 'Charisma is your spellcasting ability');
  });
  it('bookParas', 'compound kept at a line end: two- / handed → two-handed', async (api, t) => {
    const P = await B(api, page([['Greataxe', 18], 'You wield a heavy two-', 'handed weapon with both hands.']));
    t.has(texts(P).join('\n'), 'heavy two-handed weapon');
  });
  it('bookParas', 'capital after a line-end hyphen: Half- / Elf → Half-Elf', async (api, t) => {
    const P = await B(api, page([['Variants', 18], 'Some say the first Half-', 'Elf was born in the forest.']));
    t.has(texts(P).join('\n'), 'the first Half-Elf was born');
  });
  it('bookParas', 'number before a line-end hyphen: 1st- / level → 1st-level', async (api, t) => {
    const P = await B(api, page([['Spells', 18], 'You expend a 1st-', 'level spell slot to cast it.']));
    t.has(texts(P).join('\n'), 'a 1st-level spell slot');
  });
  it('bookParas', 'soft hyphen at a line end is removed: magi­ / cal → magical', async (api, t) => {
    const P = await B(api, page([['Items', 18], 'The sword is magi­', 'cal and glows faintly.']));
    t.has(texts(P).join('\n'), 'The sword is magical and glows');
  });
  it('bookParas', 'field that wraps onto a capitalised line stays one field (Skill Proficiencies)', async (api, t) => {
    const P = await B(api, page([['Acolyte', 18], 'Skill Proficiencies: Insight,', 'Religion', 'Languages: Two of your choice']));
    t.ok(para(P, /^Skill Proficiencies: Insight, Religion$/), 'got ' + show(texts(P)));
    t.ok(para(P, /^Languages: Two of your choice$/), 'Languages should be its own paragraph');
  });
  it('bookParas', 'field that wraps after "of": Tool Proficiencies: One type of / Artisan\'s Tools', async (api, t) => {
    const P = await B(api, page([['Guild Artisan', 18], 'Tool Proficiencies: One type of', "Artisan's Tools", 'Equipment: A set of tools']));
    t.ok(para(P, /^Tool Proficiencies: One type of Artisan's Tools$/), 'got ' + show(texts(P)));
  });
  it('bookParas', 'heading split over two lines ending in "of the" is one heading', async (api, t) => {
    const P = await B(api, page([['Circle of the', 16], ['Moon', 16], 'Druids of the Circle of the Moon are fierce guardians.']));
    const h = P.filter((p) => p.h).map((p) => p.t);
    t.eq(h, ['Circle of the Moon']);
  });
  it('bookParas', 'heading split after a hyphen: Half- / Orc Traits → Half-Orc Traits', async (api, t) => {
    const P = await B(api, page([['Half-', 16], ['Orc Traits', 16], 'Your half-orc character has certain traits.']));
    t.eq(P.filter((p) => p.h).map((p) => p.t), ['Half-Orc Traits']);
  });
  it('bookParas', 'two columns: a sentence runs from the left column into the right', async (api, t) => {
    const P = await B(api, twoCol([['Rogue', 18], 'Rogues rely on skill, stealth, and their', "foes' vulnerabilities to get the upper"], ['hand in any situation they face.', '', 'Most rogues work alone.']));
    t.has(texts(P).join('\n'), 'get the upper hand in any situation');
    t.ok(para(P, /^Most rogues work alone\.$/), 'new paragraph after the gap');
  });
  it('bookParas', 'a sentence carried over to the next page stays one paragraph', async (api, t) => {
    const P = await B(api, page([['Wizard', 18], 'Wizards are supreme magic-users, defined and united as a class by the', 'spells they cast. Drawing on the subtle weave of magic that permeates the']), page(['cosmos, wizards cast spells of explosive fire.']));
    t.has(texts(P).join('\n'), 'permeates the cosmos, wizards cast');
  });
  it('bookParas', 'running header and page numbers are dropped', async (api, t) => {
    const hdr = (n) => ({ lines: [{ t: "PLAYER'S HANDBOOK", y: 770, z: 8 }, ...page([['Section ' + n, 18], 'Body text for page number ' + n + ' goes here.']).lines, { t: String(10 + n), y: 30, z: 8 }] });
    const P = await B(api, hdr(1), hdr(2), hdr(3));
    t.no(texts(P).some((x) => /HANDBOOK/i.test(x)), 'header still there: ' + show(texts(P)));
    t.no(texts(P).some((x) => /^1[123]$/.test(x)), 'page number still there');
  });
  it('bookParas', 'a bold lead-in starts a new paragraph', async (api, t) => {
    const P = await B(api, page([['Elf Traits', 16], 'Your elf character has a variety of natural abilities.', { items: [{ s: 'Darkvision.', f: 'Bold' }, { s: ' You can see in dim light within 60 feet of you.', f: 'Body' }] }]));
    t.ok(para(P, /^Darkvision\. You can see/), 'got ' + show(texts(P)));
  });
  it('bookParas', 'a bigger line is a heading; body lines join', async (api, t) => {
    const P = await B(api, page([['Fighting Style', 16], 'You adopt a particular style of', 'fighting as your specialty.']));
    t.eq(P.map((p) => [p.t, !!p.h]), [['Fighting Style', true], ['You adopt a particular style of fighting as your specialty.', false]]);
  });
  it('bookParas', 'scanned page: misreads are fixed and a made-up name survives', async (api, t) => {
    const P = await B(api, page([['Moonweaver Traits', 16], 'Ability Score lncrease. Your Wisdom score', 'increases by 2, and tbe Moonweaver gains', 'darkvision. As an actlon, you can glow.', 'Speed. Your base walklng speed is 30 feet.']));
    const all = texts(P).join('\n');
    t.ok(P.ocr, 'should be treated as a scan');
    t.has(all, 'Ability Score Increase. Your Wisdom score increases by 2');
    t.has(all, 'the Moonweaver gains');
    t.has(all, 'As an action');
    t.ok(P.some((p) => p.h && p.t === 'Moonweaver Traits'), 'heading kept: ' + show(P.filter((p) => p.h).map((p) => p.t)));
  });

  /* ---------- parseRB / parseSpell / subParse (sheet scripts) on cleaned text ---------- */
  it('parseRB', 'race block: ability scores, speed, languages, traits', async ({ parseRB }, t) => {
    const d = parseRB('Hill Dwarf\nAbility Score Increase. Your Constitution score increases by 2, and your Wisdom score increases by 1.\nSpeed. Your base walking speed is 25 feet.\nDarkvision. You can see in dim light within 60 feet.\nLanguages. You can speak, read, and write Common and Dwarvish.', 'race');
    t.eq(d.ab, { con: 2, wis: 1 });
    t.eq(d.sp, 25);
    t.eq(d.lang, ['Common', 'Dwarvish']);
    t.ok(d.t.some((x) => x[0] === 'Darkvision'));
  });
  it('parseRB', 'background block: skills, tools, feature', async ({ parseRB }, t) => {
    const d = parseRB("Acolyte\nSkill Proficiencies: Insight, Religion\nTool Proficiencies: Calligrapher's supplies\nFeature: Shelter of the Faithful\nAs an acolyte, you command respect.", 'bg');
    t.eq(d.sk, ['Insight', 'Religion']);
    t.ok(d.t.some((x) => /Shelter of the Faithful/.test(x[0])), show(d.t));
  });
  it('parseSpell', 'cantrip: level 0, school, fields, damage', async ({ parseSpell }, t) => {
    const s = parseSpell('Fire Bolt\nEvocation cantrip\nCasting Time: 1 action\nRange: 120 feet\nComponents: V, S\nDuration: Instantaneous\nYou hurl a mote of fire. Make a ranged spell attack against the target. On a hit, the target takes 1d10 fire damage.');
    t.eq([s.n, s.l, s.sc, s.ct, s.r, s.c, s.du], ['Fire Bolt', 0, 'Evocation', '1 action', '120 feet', 'VS', 'Instantaneous']);
  });
  it('parseSpell', 'concentration and At Higher Levels', async ({ parseSpell }, t) => {
    const s = parseSpell('Bless\n1st-level enchantment\nCasting Time: 1 action\nRange: 30 feet\nComponents: V, S, M (a sprinkling of holy water)\nDuration: Concentration, up to 1 minute\nYou bless up to three creatures of your choice within range.\nAt Higher Levels. When you cast this spell using a spell slot of 2nd level or higher, you can target one additional creature.');
    t.eq([s.l, s.sc, s.co, s.du, s.m], [1, 'Enchantment', 1, 'Up to 1 minute', 'a sprinkling of holy water']);
    t.has(s.h, 'one additional creature');
  });
  it('parseSpell', 'spell metadata after extra extracted header lines', async ({ parseSpell }, t) => {
    const s = parseSpell('Acid Splash\nPlayer’s Handbook\nSchool of Magic\nSpell Details\nHeader line\nHeader line\nHeader line\nHeader line\nCantrip\nConjuration\nCasting Time: 1 action\nRange: 60 feet\nComponents: V, S\nDuration: Instantaneous\nYou hurl a bubble of acid at one creature you can see within range.');
    t.eq([s.l, s.sc], [0, 'Conjuration']);
  });
  it('parseSpell', 'explicit level and school labels', async ({ parseSpell }, t) => {
    const s = parseSpell('Blight\nLevel: 4th\nSchool: necromancy\nCasting Time: 1 action\nRange: 30 feet\nComponents: V, S\nDuration: Instantaneous\nNecromantic energy washes over a creature of your choice.');
    t.eq([s.l, s.sc], [4, 'Necromancy']);
  });
  it('subParse', 'subclass text: name, features, levels', async ({ subParse }, t) => {
    const F = subParse('Path of the Berserker\nFor some barbarians, rage is a means to an end.\nFrenzy\nStarting when you choose this path at 3rd level, you can go into a frenzy when you rage.\nMindless Rage\nBeginning at 6th level, you can\'t be charmed or frightened while raging.', 'Path of the Berserker');
    t.eq(F.name, 'Path of the Berserker');
    t.eq(F.map((f) => [f.n, f.L]), [['Frenzy', 3], ['Mindless Rage', 6]]);
  });

  /* ---------- scanParas fixtures (paragraphs as bookParas makes them) ---------- */
  const RACE = () => [pg(4), H('Dwarf', 22), P('Kingdoms rich in ancient grandeur, halls carved into the roots of mountains.'),
    H('Dwarf Traits', 14), P('Your dwarf character has an assortment of inborn abilities, part and parcel of dwarven nature.'),
    P('Ability Score Increase. Your Constitution score increases by 2.'), P('Age. Dwarves mature at the same rate as humans, but they are considered young until 50.'),
    P('Speed. Your base walking speed is 25 feet.'), P('Darkvision. You can see in dim light within 60 feet of you as if it were bright light.'),
    P('Languages. You can speak, read, and write Common and Dwarvish.'),
    H('Hill Dwarf', 12), P('As a hill dwarf, you have keen senses, deep intuition, and remarkable resilience.'),
    P('Ability Score Increase. Your Wisdom score increases by 1.'), P('Dwarven Toughness. Your hit point maximum increases by 1, and it increases by 1 every time you gain a level.')];
  const BG = () => [pg(20), H('Backgrounds', 22), H('Acolyte', 14), P('You have spent your life in the service of a temple to a specific god or pantheon of gods.'),
    P('Skill Proficiencies: Insight, Religion'), P('Languages: Two of your choice'),
    P('Equipment: A holy symbol, a prayer book, 5 sticks of incense, vestments, a set of common clothes, and a belt pouch containing 15 gp'),
    H('Feature: Shelter of the Faithful', 11), P('As an acolyte, you command the respect of those who share your faith.')];
  const BG24 = () => [pg(21), H('Background Descriptions', 18), H('Sage', 14), P('Ability Scores: Constitution, Intelligence, Wisdom'), P('Feat: Magic Initiate (Wizard) (see chapter 5)'),
    P('Skill Proficiencies: Arcana and History'), P("Tool Proficiency: Calligrapher's Supplies"),
    P("Equipment: Choose A or B: (A) Quarterstaff, Calligrapher's Supplies, Book (history), Parchment (8 sheets), Robe, 8 GP; or (B) 50 GP"),
    P('You spent your formative years traveling between manors and monasteries.')];
  const SPELL = () => [pg(30), H('Spells', 22), H('Fire Bolt', 12), P('Evocation cantrip'), P('Casting Time: 1 action'), P('Range: 120 feet'), P('Components: V, S'), P('Duration: Instantaneous'),
    P('You hurl a mote of fire at a creature or object within range. Make a ranged spell attack against the target. On a hit, the target takes 1d10 fire damage.'),
    H('Stoneskin', 12), P('4th-level abjuration'), P('Casting Time: 1 action'), P('Range: Touch'), P('Components: V, S, M (diamond dust worth 100 gp, which the spell consumes)'), P('Duration: Concentration, up to 1 hour'),
    P('This spell turns the flesh of a willing creature you touch as hard as stone.')];
  const FIGHTER = () => [pg(40), H('Fighter', 22), P('A human in clanging plate armor holds her shield before her as she runs toward the massed goblins.'),
    H('Class Features', 16), P('As a fighter, you gain the following class features.'),
    H('Hit Points', 13), P('Hit Dice: 1d10 per fighter level'), P('Hit Points at 1st Level: 10 + your Constitution modifier'),
    H('Proficiencies', 13), P('Armor: All armor, shields'), P('Weapons: Simple weapons, martial weapons'), P('Saving Throws: Strength, Constitution'),
    H('Fighting Style', 13), P('You adopt a particular style of fighting as your specialty. Choose one of the following options.'),
    H('Second Wind', 13), P('You have a limited well of stamina that you can draw on to protect yourself from harm.'),
    H('Action Surge', 13), P('Starting at 2nd level, you can push yourself beyond your normal limits for a moment.'),
    H('Martial Archetype', 13), P('At 3rd level, you choose an archetype that you strive to emulate in your combat styles and techniques. The archetype you choose grants you features at 3rd level and again at 7th, 10th, 15th, and 18th level.'),
    H('Ability Score Improvement', 13), P('When you reach 4th level, and again at 6th, 8th, 12th, 14th, 16th, and 19th level, you can increase one ability score of your choice by 2.'),
    H('Extra Attack', 13), P('Beginning at 5th level, you can attack twice, instead of once, whenever you take the Attack action on your turn.'),
    H('Martial Archetypes', 16), P('Different fighters choose different approaches to perfecting their fighting prowess.'),
    H('Champion', 14), P('The archetypal Champion focuses on the development of raw physical power honed to deadly perfection.'),
    H('Improved Critical', 12), P('Beginning when you choose this archetype at 3rd level, your weapon attacks score a critical hit on a roll of 19 or 20.'),
    H('Remarkable Athlete', 12), P('Starting at 7th level, you can add half your proficiency bonus to any Strength, Dexterity, or Constitution check you make.')];
  // a homebrew class with no subclass section, straight into a feats section of the same heading size
  const HOMEBREW = () => [pg(60), H('Gunslinger', 22), P('Gunslingers are masters of black powder.'),
    H('Hit Points', 13), P('Hit Dice: 1d8 per gunslinger level'), P('Hit Points at 1st Level: 8 + your Constitution modifier'),
    H('Quick Draw', 13), P('At 1st level, you can draw a firearm as part of any attack you make.'),
    H('Deadeye', 13), P('Starting at 2nd level, your ranged attacks ignore half cover.'),
    H('Feats', 22), P('A feat represents a talent or an area of expertise that gives a character special capabilities.'),
    H('Grappler', 13), P('Prerequisite: Strength 13 or higher'), P("You've developed the skills necessary to hold your own in close-quarters grappling. You gain the following benefits:"),
    P('You have advantage on attack rolls against a creature you are grappling.'),
    H('Sharpshooter', 13), P('You have mastered ranged weapons and can make shots that others find impossible. You gain the following benefits:'),
    P("Attacking at long range doesn't impose disadvantage on your ranged weapon attack rolls.")];
  const FEATS24 = () => [pg(80), H('Feat Descriptions', 18), P('The feats are presented in alphabetical order.'),
    H('Alert', 13), P('Origin Feat'), P('You gain the following benefits.'), P('Initiative Proficiency. When you roll Initiative, you can add your Proficiency Bonus to the roll.'),
    P('Initiative Swap. Immediately after you roll Initiative, you can swap your Initiative with the Initiative of one willing ally in the same combat.'),
    H('Great Weapon Master', 13), P('General Feat (Prerequisite: Level 4+, Strength 13+)'), P('You gain the following benefits.'),
    P('Ability Score Increase. Increase your Strength score by 1, to a maximum of 20.'), P('Heavy Weapon Mastery. When you hit a creature with a weapon that has the Heavy property as part of the Attack action on your turn, you can cause the weapon to deal extra damage to the target.'),
    H('Archery', 13), P('Fighting Style Feat (Prerequisite: Fighting Style Feature)'), P('You gain a +2 bonus to attack rolls you make with Ranged weapons.'),
    H('Boon of Combat Prowess', 13), P('Epic Boon Feat (Prerequisite: Level 19+)'), P('You gain the following benefits.'),
    P('Ability Score Increase. Increase one ability score of your choice by 1, to a maximum of 30.'), P('Peerless Aim. When you miss with an attack roll, you can hit instead.')];
  const FIGHTER24 = () => [pg(50), H('Fighter', 22), H('Core Fighter Traits', 13), P('Primary Ability: Strength or Dexterity'), P('Hit Point Die: D10 per Fighter level'),
    P('Saving Throw Proficiencies: Strength and Constitution'), P('Armor Training: Light, Medium, and Heavy armor and Shields'),
    H('Fighter Class Features', 16), P('As a Fighter, you gain the following class features when you reach the specified Fighter levels.'),
    H('Level 1: Fighting Style', 13), P('You have honed your martial prowess and gain a Fighting Style feat of your choice (see chapter 5). Defense is recommended.'),
    H('Level 1: Second Wind', 13), P('You have a limited well of physical and mental stamina that you can draw on.'),
    H('Level 2: Action Surge', 13), P('You can push yourself beyond your normal limits for a moment.'),
    H('Level 4: Ability Score Improvement', 13), P('You gain the Ability Score Improvement feat (see chapter 5) or another feat of your choice for which you qualify.'),
    H('Level 5: Extra Attack', 13), P('You can attack twice instead of once whenever you take the Attack action on your turn.')];
  const ELF_FEAT = () => [pg(10), H('Elf', 22), H('Elf Traits', 14), P('Ability Score Increase. Your Dexterity score increases by 2.'), P('Size. Elves range from under 5 to over 6 feet tall. Your size is Medium.'),
    P('Speed. Your base walking speed is 30 feet.'), P('Languages. You can speak, read, and write Common and Elvish.'),
    H('High Elf', 12), P('As a high elf, you have a keen mind.'), P('Ability Score Increase. Your Intelligence score increases by 1.'), P('Cantrip. You know one cantrip of your choice from the wizard spell list.'),
    H('Elven Accuracy', 12), P('Prerequisite: Elf or half-elf'), P('Ability Score Increase. Increase your Dexterity, Intelligence, Wisdom, or Charisma score by 1, to a maximum of 20.'),
    P('Whenever you have advantage on an attack roll using Dexterity, Intelligence, Wisdom, or Charisma, you can reroll one of the dice once.')];
  const WARLOCK = () => [pg(100), H('Warlock', 22), P('Warlocks are seekers of the knowledge that lies hidden in the fabric of the multiverse.'),
    H('Hit Points', 13), P('Hit Dice: 1d8 per warlock level'), P('Hit Points at 1st Level: 8 + your Constitution modifier'),
    H('Otherworldly Patron', 13), P('At 1st level, you have struck a bargain with an otherworldly being of your choice.'),
    H('Eldritch Invocations', 13), P('At 2nd level, you gain two eldritch invocations of your choice.'),
    H('Eldritch Invocations', 16), P('If an eldritch invocation has prerequisites, you must meet them to learn it.'),
    H('Agonizing Blast', 12), P('Prerequisite: eldritch blast cantrip'), P('When you cast eldritch blast, add your Charisma modifier to the damage it deals on a hit.'),
    H('Thirsting Blade', 12), P('Prerequisite: 5th level, Pact of the Blade feature'), P('You can attack with your pact weapon twice, instead of once.')];
  const INVOC24 = () => [pg(120), H('Eldritch Invocation Options', 16), H('Agonizing Blast', 12), P('Prerequisite: Level 2+ Warlock, Warlock Cantrip That Deals Damage'),
    P('Choose one of your known Warlock cantrips that deals damage. You can add your Charisma modifier to that spell\'s damage rolls.'),
    H('Lessons of the First Ones', 12), P('Prerequisite: Level 2+ Warlock'), P('You have received knowledge from an elder entity of the multiverse, allowing you to gain one Origin feat of your choice.')];
  const MAGIC = () => [pg(140), H('Magic Items A-Z', 22), H('Bag of Holding', 12), P('Wondrous item, uncommon'),
    P('This bag has an interior space considerably larger than its outside dimensions, roughly 2 feet in diameter at the mouth and 4 feet deep.'),
    H('Flame Tongue', 12), P('Weapon (any sword), rare (requires attunement)'), P("You can use a bonus action to speak this magic sword's command word, causing flames to erupt from the blade."),
    H('Potion of Healing', 12), P('Potion, common'), P('You regain 2d4 + 2 hit points when you drink this potion.'),
    H('Cloak of Protection', 12), P('Wondrous Item, Uncommon (Requires Attunement)'), P('You gain a +1 bonus to Armor Class and saving throws while you wear this cloak.'),
    H('Armor of Invulnerability', 12), P('Armor (plate), legendary (requires attunement)'), P('You have resistance to nonmagical damage while you wear this armor.')];
  const GEAR = () => [pg(160), H('Adventuring Gear', 16), P('This section describes items that have special rules or require further explanation.'),
    P('Acid (25 GP). When you take the Attack action, you can replace one of your attacks with throwing a vial of Acid.'),
    P('Antitoxin (50 GP). As a Bonus Action, you can drink a vial of Antitoxin to gain Advantage on saving throws to avoid or end the Poisoned condition for 1 hour.'),
    H('Sunrod', 12), P('Cost: 2 gp'), P('Weight: 1 lb.'), P('This 1-foot-long, gold-tipped, iron rod glows brightly when struck.')];
  const S = (api, ...a) => api.scanParas(paras(...a));
  const find = (arr, n) => (arr || []).find((d) => d.n === n);

  it('scan.race', 'race with a subrace: Dwarf (Hill)', async (api, t) => {
    const o = S(api, RACE());
    t.eq(t.names(o.race), ['Dwarf (Hill)']);
    t.eq(find(o.race, 'Dwarf (Hill)').ab, { con: 2, wis: 1 });
  });
  it('scan.bg', 'background: Acolyte (2014) and Sage (2024)', async (api, t) => {
    const o = S(api, BG(), BG24());
    t.eq(t.names(o.bg), ['Acolyte', 'Sage']);
    t.eq(find(o.bg, 'Acolyte').sk, ['Insight', 'Religion']);
  });
  it('scan.spell', 'spells: Fire Bolt (cantrip) and Stoneskin (4th)', async (api, t) => {
    const o = S(api, SPELL());
    t.eq(o.spell.map((s) => [s.n, s.l]), [['Fire Bolt', 0], ['Stoneskin', 4]]);
  });
  it('scan.spell', 'correct mismatched level and school from an exact bundled spell match', async (api, t) => {
    const o = S(api, [pg(31), H('Spells', 22), H('Acid Splash', 12), P('1st-level evocation'), P('Casting Time: 1 action'), P('Range: 60 feet'), P('Components: V, S'), P('Duration: Instantaneous'), P('You hurl a bubble of acid at one creature you can see within range.')]);
    const s = find(o.spell, 'Acid Splash');
    t.ok(s, 'Acid Splash should be found');
    t.eq([s.l, s.sc], [0, 'Conjuration']);
    t.ok(s._canonFix, 'the correction should be visible for review');
  });
  it('scan.class', 'class (2014): Fighter, d10, features by level', async (api, t) => {
    const o = S(api, FIGHTER());
    t.eq(t.names(o.class), ['Fighter']);
    const C = o.class[0], at = (L) => ((C.lv[L] || {}).f || []).map((f) => f[0]);
    t.eq(C.hd, 10);
    t.ok(at(1).includes('Second Wind'), 'level 1: ' + show(at(1)));
    t.ok(at(2).includes('Action Surge'), 'level 2: ' + show(at(2)));
    t.ok(at(5).includes('Extra Attack'), 'level 5: ' + show(at(5)));
  });
  it('scan.subclass', 'subclass inside the class chapter: Champion, Improved Critical at 3rd', async (api, t) => {
    const o = S(api, FIGHTER());
    const s = find(o.subclass, 'Champion');
    t.ok(s, 'subclasses: ' + show(t.names(o.subclass)));
    t.eq(((s.lv[3] || {}).f || []).map((f) => f[0]), ['Improved Critical']);
  });
  it('scan.subclass', 'loose subclass (Xanathar\'s style "3rd-level ... feature" lines)', async (api, t) => {
    const o = S(api, [pg(200), H('Path of the Ancestral Guardian', 14), P('Some barbarians hail from cultures that revere their ancestors.'),
      H('Ancestral Protectors', 12), P('3rd-level Path of the Ancestral Guardian feature'), P('Starting when you choose this path at 3rd level, spectral warriors appear when you enter your rage.'),
      H('Spirit Shield', 12), P('6th-level Path of the Ancestral Guardian feature'), P('Beginning at 6th level, the guardian spirits that aid you can provide supernatural protection.')]);
    const s = find(o.subclass, 'Path of the Ancestral Guardian');
    t.ok(s, 'subclasses: ' + show(t.names(o.subclass)));
    t.eq(Object.keys(s.lv), ['3', '6']);
  });
  it('scan.class', 'class (2024): Level N: headings, Hit Point Die', async (api, t) => {
    const o = S(api, FIGHTER24());
    t.eq(t.names(o.class), ['Fighter']);
    const C = o.class[0], at = (L) => ((C.lv[L] || {}).f || []).map((f) => f[0]);
    t.ok(at(1).includes('Second Wind') && at(2).includes('Action Surge') && at(5).includes('Extra Attack'), show(C.lv));
  });

  it('scan.feat', 'feat (2014): heading + Prerequisite line', async (api, t) => {
    const o = S(api, HOMEBREW());
    const f = find(o.feat, 'Grappler');
    t.ok(f, 'feats: ' + show(t.names(o.feat)));
    t.eq([f.k, f.pre], ['feat', 'Strength 13 or higher']);
    t.has(f.text, 'advantage on attack rolls');
  });
  it('scan.feat', 'feat (2014) with no prerequisite, inside a Feats section', async (api, t) => {
    const o = S(api, HOMEBREW());
    const f = find(o.feat, 'Sharpshooter');
    t.ok(f, 'feats: ' + show(t.names(o.feat)));
    t.eq(f.pre, '');
    t.has(f.text, 'long range');
  });
  it('scan.feat', 'feats (2024): Origin / General / Fighting Style / Epic Boon lines', async (api, t) => {
    const o = S(api, FEATS24());
    t.eq((o.feat || []).map((f) => [f.n, f.ty, f.pre]), [
      ['Alert', 'origin', ''],
      ['Great Weapon Master', 'general', 'Level 4+, Strength 13+'],
      ['Archery', 'fighting-style', 'Fighting Style Feature'],
      ['Boon of Combat Prowess', 'epic-boon', 'Level 19+'],
    ]);
    t.has(find(o.feat, 'Alert').text, 'Initiative Swap.');
  });
  it('scan.feat', 'a 2024 feat with "Ability Score Increase." is not read as a race', async (api, t) => {
    const o = S(api, FEATS24());
    t.eq(t.names(o.race), []);
  });
  it('scan.item', 'magic items: type line gives category, rarity, attunement', async (api, t) => {
    const o = S(api, MAGIC());
    t.eq((o.magicitem || []).map((d) => [d.n, d.cat, d.rar, d.att]), [
      ['Bag of Holding', 'Wondrous Items', 'Uncommon', false],
      ['Flame Tongue', 'Weapon', 'Rare', true],
      ['Potion of Healing', 'Potion', 'Common', false],
      ['Cloak of Protection', 'Wondrous Items', 'Uncommon', true],
      ['Armor of Invulnerability', 'Armor', 'Legendary', true],
    ]);
    t.has(find(o.magicitem, 'Flame Tongue').text, 'Weapon (any sword), rare (requires attunement)\nYou can use a bonus action');
  });
  it('scan.item', 'equipment: "Acid (25 GP)." lead-ins and a Cost: field', async (api, t) => {
    const o = S(api, GEAR());
    t.eq((o.item || []).map((d) => [d.n, d.cost]), [['Acid', '25 GP'], ['Antitoxin', '50 GP'], ['Sunrod', '2 gp']]);
    t.eq(find(o.item, 'Sunrod').wt, 1);
    t.has(find(o.item, 'Antitoxin').text, 'drink a vial of Antitoxin');
  });

  it('scan.disambig', 'Class vs Feat: feats after a class do not leak into its features', async (api, t) => {
    const o = S(api, HOMEBREW());
    t.eq(t.names(o.class), ['Gunslinger']);
    const all = JSON.stringify(o.class[0].lv);
    t.lacks(all, 'Prerequisite', 'feat text in class features');
    t.lacks(all, 'Grappler', 'feat name in class features');
    t.eq(t.names(o.feat), ['Grappler', 'Sharpshooter']);
  });
  it('scan.disambig', 'Class vs Feat: class features that mention feats stay class features (2024 Fighter + feats chapter)', async (api, t) => {
    const o = S(api, FIGHTER24(), FEATS24());
    t.eq(t.names(o.class), ['Fighter']);
    t.eq(t.names(o.feat), ['Alert', 'Great Weapon Master', 'Archery', 'Boon of Combat Prowess']);
    const fs = Object.values(o.class[0].lv).flatMap((x) => x.f.map((f) => f[0]));
    t.no(fs.some((n) => /Alert|Great Weapon Master|Boon of/.test(n)), 'feat in class: ' + show(fs));
  });
  it('scan.disambig', 'Class vs Feat: Eldritch Invocations (Prerequisite lines) are not feats', async (api, t) => {
    const o = S(api, WARLOCK());
    t.eq(t.names(o.class), ['Warlock']);
    t.eq(t.names(o.feat), []);
  });
  it('scan.disambig', 'Class vs Feat: 2024 invocations ("Level 2+ Warlock") outside the class are not feats', async (api, t) => {
    const o = S(api, INVOC24());
    t.eq(t.names(o.feat), []);
  });
  it('scan.disambig', 'Race vs Feat: a racial feat after a subrace is a feat, not another subrace', async (api, t) => {
    const o = S(api, ELF_FEAT());
    t.eq(t.names(o.race), ['Elf (High)']);
    t.eq((o.feat || []).map((f) => [f.n, f.pre]), [['Elven Accuracy', 'Elf or half-elf']]);
  });
  it('scan.disambig', 'Background vs Feat: "Feat: Magic Initiate" in a 2024 background is not a feat or item', async (api, t) => {
    const o = S(api, BG24());
    t.eq(t.names(o.bg), ['Sage']);
    t.eq(t.names(o.feat), []);
    t.eq(t.names(o.item), []);
  });
  it('scan.disambig', 'Spell vs Item: a costly material component does not make an item', async (api, t) => {
    const o = S(api, SPELL());
    t.eq(t.names(o.item), []);
    t.eq(t.names(o.magicitem), []);
  });
  it('scan.disambig', 'Class vs Subclass: Champion is a subclass, never a class', async (api, t) => {
    const o = S(api, FIGHTER());
    t.no(t.names(o.class).includes('Champion'));
    t.ok(t.names(o.subclass).includes('Champion'));
  });
  it('scan.disambig', 'whole mixed book: every kind lands in its own list', async (api, t) => {
    const o = S(api, RACE(), BG(), SPELL(), FIGHTER(), FEATS24(), MAGIC(), GEAR());
    t.eq(t.names(o.race), ['Dwarf (Hill)']);
    t.eq(t.names(o.bg), ['Acolyte']);
    t.eq(t.names(o.spell), ['Fire Bolt', 'Stoneskin']);
    t.eq(t.names(o.class), ['Fighter']);
    t.ok(t.names(o.subclass).includes('Champion'), show(t.names(o.subclass)));
    t.eq(t.names(o.feat), ['Alert', 'Great Weapon Master', 'Archery', 'Boon of Combat Prowess']);
    t.eq(t.names(o.magicitem), ['Bag of Holding', 'Flame Tongue', 'Potion of Healing', 'Cloak of Protection', 'Armor of Invulnerability']);
    t.eq(t.names(o.item), ['Acid', 'Antitoxin', 'Sunrod']);
  });
  // CASES_END

  /* ---------- runner ---------- */
  async function run(api, o = {}) {
    await api.OCR.vocab();
    const log = o.log || console.log;
    let pass = 0, fail = 0, err = 0;
    const byG = {};
    for (const [g, n, f] of CASES) {
      if (o.only && !g.includes(o.only)) continue;
      const G = (byG[g] = byG[g] || { pass: 0, fail: 0 });
      try {
        await f(api, t);
        pass++; G.pass++;
        if (o.verbose) log('  ok    ' + g + ' › ' + n);
      } catch (e) {
        G.fail++;
        if (e instanceof Fail) { fail++; log('  FAIL  ' + g + ' › ' + n + '\n        ' + e.message); }
        else { err++; log('  ERROR ' + g + ' › ' + n + '\n        ' + (e && e.stack ? e.stack.split('\n').slice(0, 3).join('\n        ') : e)); }
      }
    }
    log('');
    for (const g in byG) log(`  ${g.padEnd(18)} ${byG[g].pass} passed${byG[g].fail ? ', ' + byG[g].fail + ' failed' : ''}`);
    log(`\n${pass} passed, ${fail} failed${err ? ', ' + err + ' errors' : ''} (${pass + fail + err} cases)`);
    return fail + err;
  }

  if (NODE) {
    if (require.main === module) {
      const arg = (k) => (process.argv.find((a) => a.startsWith('--' + k + '=')) || '').split('=')[1];
      const api = nodeEnv(require('path').join(__dirname, '..'), arg('file'));
      run(api, { verbose: process.argv.includes('--verbose'), only: arg('only') }).then((n) => (process.exitCode = n ? 1 : 0));
    } else module.exports = { nodeEnv, run, CASES, FAKE_PDF, page, book };
  } else {
    (async () => {
      if (typeof scanParas !== 'function' && typeof impLoad === 'function') await impLoad();
      // eslint-disable-next-line no-undef
      const api = { OCR, fragFix, nmFix, titleCase, scanParas, parseRB, parseSpell, subParse,
        bookParas: async (...a) => { const real = window.loadPdf; window.loadPdf = async () => FAKE_PDF; try { return await bookParas(...a); } finally { window.loadPdf = real; } } };
      await run(api, { verbose: true });
    })();
  }
})();

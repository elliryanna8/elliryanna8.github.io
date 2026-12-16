/* Offline, deterministic detector for limited-use feature resources.
 * CommonJS + browser global so the same rules can be tested without the app.
 */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.ResourceDetector = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function() {
  'use strict';
  const ABILITIES = {strength:'str', dexterity:'dex', constitution:'con', intelligence:'int', wisdom:'wis', charisma:'cha'};
  const NUMBER = {once:1, twice:2, 'two times':2, 'three times':3, 'four times':4, 'five times':5, 'six times':6};
  const clean = s => String(s || '').replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();
  function recovery(text) {
    const s = clean(text).toLowerCase();
    // the pool's own refill wins over a side action's limit ('regain all ... long rest' + 'regain one, but not again until a short or long rest')
    const all = s.match(/\bregain (?:all|every)\b[^.]{0,80}?\b(?:finish(?:ing)? (?:a |your )|after a |at the end of a )(short or long|short|long) rest/);
    if (all) return /short/.test(all[1]) ? 'short' : 'long';
    if (/short or long rest|short\/long rest|either a short or long rest/.test(s)) return 'short';
    { const sh = shorthand(s); if (sh) return sh.reset; }
    if (/\bper short rest\b/.test(s)) return 'short';
    if (/\bper long rest\b/.test(s)) return 'long';
    if (/finish(?:ing)? (?:a |your )short rest|after a short rest|at the end of a short rest|when you finish a short rest/.test(s)) return 'short';
    if (/finish(?:ing)? (?:a |your )long rest|after a long rest|at the end of a long rest|when you finish a long rest|once per day|each dawn/.test(s)) return 'long';
    return null;
  }
  function namedResource(text, title) {
    const s = clean(text);
    const patterns = [
      /\b(sorcery points?)\b/i, /\b(ki points?)\b/i, /\b(mana points?)\b/i,
      /\b(focus points?)\b/i, /\b(superiority dice)\b/i, /\b(psi points?)\b/i,
      /\b( grit points?)\b/i, /\b( luck points?)\b/i,
      /\bpool of (?:[a-z0-9]+ )?(d\d+s?|dice)\b/i, /\b(?:number of|uses|equal to|plus) (?:[a-z0-9]+ )?(dice)\b/i,
      /\b(charges?)\b/i, /\b(?<!hit )(points?)\b/i, /\b(uses?)\b/i
    ];
    for (const p of patterns) { const m = s.match(p); if (m) {
      const n = m[1].replace(/\s+/g, ' ').trim();
      if (/^(?:d\d+s?|dice)$/i.test(n)) return `${title || 'Feature'} Dice`;
      if (/^charges?$/i.test(n)) return `${title || 'Feature'} Charges`;
      if (/^points?$/i.test(n)) return `${title || 'Feature'} Points`;
      if (/^uses?$/i.test(n)) return `${title || 'Feature'} Uses`;
      return n.replace(/\b\w/g, c => c.toUpperCase());
    }}
    return `${title || 'Feature'} Uses`;
  }
  const MULT = {twice:2, 'two times':2, 'three times':3, 'four times':4, 'five times':5, 'ten times':10};
  // "The number of dice in the pool equals one plus your Charisma modifier", "a number of uses equal to
  // twice your proficiency bonus", "charges equal to half your wizard level (rounded up)", and so on.
  // Skips healing/damage amounts and per-use caps ("the maximum number you can expend at once").
  function scaling(s) {
    const re = /\b(?:number of [a-z' ]{0,25}|uses|times|dice|points|charges)\b[^.;]{0,80}?\b(?:equals?|equal to)\s+((?:1|one)\s*(?:\+|plus)\s*)?((?:twice|two times|three times|four times|five times|ten times)\s+)?(?:(half)\s+)?your\s+(?:(strength|dexterity|constitution|intelligence|wisdom|charisma) modifier|(proficiency bonus)|(?:[a-z]+\s+)?(level))(\s*\(?\s*round(?:ed)? up)?/g;
    for (const m of s.matchAll(re)) {
      if (/hit points?|damage|at once|\bexpend|\bspend|\bcan (?:target|affect)|\bspell slot/.test(m[0])) continue;
      if (/(?:hit|temporary)\s*$/.test(s.slice(Math.max(0, m.index - 12), m.index))) continue;
      const add = m[1] ? 1 : 0, mul = m[2] ? MULT[m[2].trim()] : 1;
      if (m[4]) return {mt:'mod', ma:ABILITIES[m[4]], add, mul, reason:'Maximum scales with an ability modifier.'};
      if (m[5]) return {mt:'pb', add, mul, reason:'Maximum scales with proficiency bonus.'};
      if (m[6]) return {mt: m[3] ? (m[7] ? 'halfup' : 'half') : 'level', add, mul, reason:'Maximum scales with level.'};
    }
    return null;
  }
  // "1/short rest", "2/day", "(1/rest)": shorthand counts and refills
  function shorthand(s) {
    const m = s.match(/\b(\d+)\s*\/\s*(short rest|long rest|rest|day)\b/);
    return m ? {max:+m[1], reset: /short/.test(m[2]) || m[2] === 'rest' ? 'short' : 'long'} : null;
  }
  // a fixed count that grows with level: "an additional use at 6th level and again at 14th level",
  // "three times at 6th level", "increasing to 3 at 6th level and 4 at 14th level" → [[1,base],[6,3],[14,4]]
  const WN = {one:1, two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, once:1, twice:2};
  const num = x => WN[x] != null ? WN[x] : +x;
  function levelSteps(s, base) {
    const st = new Map();
    const LV = '(\\d{1,2})(?:st|nd|rd|th)(?: level)?';
    let m = s.match(new RegExp('\\b(?:an? )?(?:additional|extra|one more) uses? (?:of this (?:feature|trait) )?(?:when you reach|at|upon reaching) ' + LV + '((?:,? (?:and )?(?:again )?(?:at |when you reach )?\\d{1,2}(?:st|nd|rd|th)(?: level)?)*)'));
    if (m) { let v = base; const lv = [m[1], ...[...(m[2] || '').matchAll(/(\d{1,2})(?:st|nd|rd|th)/g)].map(x => x[1])].map(Number).sort((a, b) => a - b); for (const l of lv) st.set(l, ++v); }
    const W = '(one|two|three|four|five|six|seven|eight|\\d{1,2})';
    for (const x of s.matchAll(new RegExp('\\b(?:at|when you reach|upon reaching) ' + LV + ',? (?:you can (?:use|do) (?:it|this|so) |this (?:number )?increases to |the number (?:of uses )?(?:increases|becomes) |it increases to )?' + W + ' (?:times|uses)\\b', 'g'))) st.set(+x[1], num(x[2]));
    for (const x of s.matchAll(new RegExp('\\b(?:increas\\w* to|becomes?|rises to|and) ' + W + '(?: times| uses)? (?:at|when you reach|upon reaching) ' + LV, 'g'))) st.set(+x[2], num(x[1]));
    const out = [...st].filter(([l, v]) => l > 1 && l <= 20 && v > 0).sort((a, b) => a[0] - b[0]);
    return out.length && out.some(([, v]) => v !== base) ? [[1, base], ...out] : null;
  }
  function detect(title, description) {
    const name = clean(title) || 'Feature';
    const raw = clean(description);
    const s = raw.toLowerCase();
    if (!s) return {confidence:'none', reason:'No feature description.'};
    // These are action-economy restrictions, not trackable pools.
    if (/\bonce per (?:turn|round|attack)\b/.test(s) && !/rest|expended|charges?|points?|uses?/.test(s))
      return {confidence:'none', reason:'Turn-based restriction, not a replenishing resource.'};

    const reset = recovery(raw);
    let mt = 'fixed', max = null, ma = 'cha', add = 0, mul = 1;
    let reason = '';
    let m = s.match(/(?:a number of )?(?:uses|times) equal to (?:1\s*\+\s*)?your (strength|dexterity|constitution|intelligence|wisdom|charisma) modifier/);
    if (m) { mt='mod'; ma=ABILITIES[m[1]]; add=/equal to 1\s*\+/.test(m[0])?1:0; max=1; reason='Maximum scales with an ability modifier.'; }
    if (max == null) { const sc = scaling(s); if (sc) { ({mt, add, mul, reason} = sc); if (sc.ma) ma = sc.ma; max = 1; } }
    if (max == null && /(?:uses|times) equal to your proficiency bonus|a number of times equal to your proficiency bonus/.test(s)) {
      mt='pb'; max=1; reason='Maximum scales with proficiency bonus.';
    }
    if (max == null) {
      m = s.match(/\b(?:once|twice|two times|three times|four times|five times|six times)\b[^.]{0,100}\b(?:per|between|before you (?:finish|complete))\b/) || (reset && s.match(/\b(once|twice|two times|three times|four times|five times|six times)\b/));
      if (m) { const key=m[0].match(/once|twice|two times|three times|four times|five times|six times/)[0]; max=NUMBER[key]; reason='Explicit number of uses.'; }
    }
    if (max == null) {
      m = s.match(/\b(?:regain|recover|restore) all (?:of your )?(?:expended )?(?:uses|charges)\b/);
      if (m && reset) { max=1; reason='One-use ability with explicit recovery.'; }
    }
    if (max == null) { const sh = shorthand(s); if (sh) { max = sh.max; reason = 'Shorthand number of uses.'; } }
    if (max == null) {
      m = s.match(/\bpool of (\d+)\s+([a-z][a-z ]{0,24})/);
      if (m) { max=+m[1]; reason='Explicitly described resource pool.'; }
    }
    if (max == null) {
      m = s.match(/\b(\d+)\s+(sorcery points?|ki points?|mana points?|focus points?|charges?|uses?)\b/);
      if (m) { max=+m[1]; reason='Explicit resource quantity.'; }
    }
    const spends = /\b(?:expend|spend|consume|use)\b.{0,50}\b(?:charge|point|use)s?\b/.test(s);
    const restores = /\b(?:regain|recover|restore|recharge)\b/.test(s);
    const st = mt === 'fixed' && max != null ? levelSteps(s, max) : null;
    if (max != null && reset) {
      return {confidence:'high', reason, resource:{name:namedResource(raw,name), mt, max, ma, add, mul, reset, ...(st ? {st} : {})}};
    }
    if ((max != null && !reset) || spends || (restores && reset)) {
      return {confidence:'medium', reason: reason || 'A resource is referenced, but its maximum or recovery is incomplete.', resource:{name:namedResource(raw,name), mt, max:max||1, ma, add, mul, reset:reset||'long'}};
    }
    return {confidence:'none', reason:'No clear limited-use pool and recovery pattern found.'};
  }
  return {detect, recovery, clean, scaling, levelSteps, shorthand};
});

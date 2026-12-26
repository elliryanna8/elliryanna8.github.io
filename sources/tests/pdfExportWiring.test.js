// The 2014 sheet export is wired in: menu button, file picker, scripts in load order, and every app file in the offline cache
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');

test('menu button, file input and scripts are in index.html', () => {
  const html = read('index.html');
  assert.match(html, /data-a="pdfout"/); assert.match(html, /<input type="file" id="fsheet" accept="\.pdf,application\/pdf" hidden>/);
  const s = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
  assert.ok(s.indexOf('js/lib/sheetPdf.js') >= 0 && s.indexOf('js/sheet/pdfexport.js') > s.indexOf('js/sheet/backup.js') && s.indexOf('js/sheet/pdfexport.js') < s.indexOf('js/sheet/boot.js'));
  const ev = read('js/sheet/events.js'); for (const a of ['pdfout', 'pdfoutpick', 'pdfoutgo']) assert.ok(ev.includes(`case'${a}':`), a);
});

test('the offline cache lists every script the page loads, plus pdf-lib', () => {
  const html = read('index.html'), sw = read('service-worker.js');
  for (const [, s] of html.matchAll(/<script src="([^"]+)"/g)) assert.ok(sw.includes(`"./${s}"`), s);
  assert.ok(sw.includes('"./vendor/pdflib/pdf-lib.min.js"'));
  assert.ok(fs.existsSync(path.join(root, 'vendor/pdflib/LICENSE-pdf-lib.md')));
});

test('no Wizards sheet is bundled with the app', () => {
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  const pdfs = walk(root).filter(f => /\.pdf$/i.test(f));
  assert.deepEqual(pdfs, []);
});

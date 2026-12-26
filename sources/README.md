# D&D 5e Character Sheet Pro (offline)

## Run locally

On Windows, double-click **Start Offline.bat** in the project folder. It starts a local server and opens the app in your browser. Python 3 must be installed.

To start it manually, serve the `sources` directory over localhost (service workers do not work from `file://`):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser. Load the app once while online if you want the service worker to install its offline cache. On subsequent visits, the app and bundled data are served locally.

## Use it on a tablet or phone

The app is published to **https://elliryanna8.github.io/** by `.github/workflows/pages.yml` once GitHub Pages is switched on (Settings > Pages > Source: GitHub Actions). Every push to `main` runs the tests and, if they pass, updates the site.

Open the address once while online, then add it to the home screen (Safari: Share > Add to Home Screen; Chrome: menu > Install app). After that it opens like an app and works offline. Characters and homebrew are saved on that device only, so use **Export local backup** / **Restore from backup** to move them between devices.

## Layout

No build step: the page loads plain script files in order, and they share one global scope like the single inline script used to.

- `index.html`: markup only. The `<script>` tags at the bottom set the load order.
- `css/app.css`: all styles.
- `js/sheet/`: the main app, split by area (`core`, `data`, `homebrew`, `settings`, `rules`, `storage`, `fields`, `render`, `traits`, `spells`, `backup`, `events`, `layout`, `tips`, `items`, `attacks`, `level`, `racebg`, `order`, `rtip`, `library`, `compendium`, `classes`). These files only declare things and register event listeners.
- `js/sheet/boot.js`: start-up (load the roster and homebrew library, first render, spell list, offline cache). It loads last, so every function exists before anything runs. New start-up code goes here, not in the other sheet files.
- `js/lib/`: pure logic shared with the Node tests (`parsers`, `resourceDetector`, `pdfCharacterImporter`, `sheetPdf`).
- `js/importer.js`, `js/creator.js`: the book importer and Character Creator, loaded the first time they are needed.
- `data/`: bundled SRD datasets (spells, races, backgrounds, levels, plus the synced `data/*.json` sets and `manifest.json`). `rules.json` is the short rules glossary for clickable terms, built by `tools/build-rules.py` (in the repo root) from the same SRD source.
- `vendor/`: third-party files (`pdfjs/`, `ocr/` for tesseract.js and its language data, `pdflib/` for filling PDF forms).
- `tests/`: Node tests and fixtures.
- `service-worker.js`: offline cache. It stays next to `index.html` so it covers the whole app. Add every new app file to `PRECACHE` and bump `CACHE_VERSION`.

## Export to the official 2014 sheet

Open the menu and choose **Export to the official 2014 sheet (PDF)**. It fills the free 2014 fillable character sheet from Wizards of the Coast with the open character and downloads a copy whose fields stay editable in any PDF app, for pen-and-paper play or printing. It's a one-way snapshot.

The Wizards sheet is not part of this app or repository. Each player downloads it from Wizards' D&D Beyond page (https://www.dndbeyond.com/resources/1779-d-d-character-sheet, "Fillable Character Sheet") and picks it once; it's then kept on that device. `js/lib/sheetPdf.js` fills it with pdf-lib in the browser, matching fields by name and reading the spell page's layout to find each level's lines. The tests use a stand-in sheet built from the same field names (`tests/fixtures/sheet2014.js`), so no Wizards file is needed.

## PDF character import

Open the menu and choose **Import a filled PDF sheet**. The current importer supports fillable PDFs with AcroForm fields, including the supplied 2014-style three-page sheet. It resolves spell and equipment names against bundled and user-imported compendia, retains unmatched/custom entries, and presents a summary before adding the character.

Scanned/flattened character sheets without form fields are not yet supported by this character importer; OCR is currently used by the separate book-import workflow.

## Local backups

Open the menu and choose **Export local backup** to save the roster, app settings, layout preferences, and character pictures in one ZIP file. Choose whether to include the homebrew library. **Restore from backup** can merge the backup with this browser's data or replace its roster and settings; existing characters and homebrew entries with matching IDs or names are kept when merging. Built-in SRD 5.1 and 5.2 datasets ship with the app and are independent of this option. Kept source-book PDFs are not included in the backup.

## Clickable rules terms

Conditions, spells and game terms (advantage, concentration, opportunity attacks, weapon properties, damage types and so on) are underlined in feature and trait text, spell descriptions, compendium entries and the hover tips. Click or tap one to pin its rules text in a tip; terms inside that tip open another tip on top, so you can keep digging. Clicking a term that's already open closes every tip above its first copy, so loops never pile up. A tip never links its own term. Esc or ✕ closes the top tip, clicking elsewhere closes them all, and clicking a hover tip that has terms in it pins it. Linking lives in `js/sheet/rtip.js`.

## Resource detection

`resourceDetector.js` is a deterministic offline parser. High-confidence limited-use descriptions create linked resources automatically. Ambiguous descriptions are surfaced as suggestions for review. Known class-feature rules (including Font of Magic) continue to use the app's existing explicit rules.

## Tests

Requires Node.js 18 or newer. Run from this folder:

```bash
node --test tests/resourceMath.test.js tests/parsers.test.js tests/resourceDetector.test.js tests/pdfCharacterImporter.test.js tests/tablePopup.test.js tests/rtip.test.js tests/homebrewEdit.test.js tests/pdfLink.test.js tests/srcClear.test.js tests/ftTags.test.js
```

The book importer has its own fixture runner (71 cases, including feat, magic item and equipment detection):

```bash
node tests/importer.test.js
```

The PDF importer tests include a sanitized field-data fixture extracted from the supplied Arya character sheet, so they can run without the original PDF or a browser.

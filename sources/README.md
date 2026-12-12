# D&D 5e Character Sheet Pro (offline)

## Run locally

Serve the `sources` directory over localhost (service workers do not work from `file://`):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in a modern browser. Load the app once while online if you want the service worker to install its offline cache. On subsequent visits, the app and bundled data are served locally.

## PDF character import

Open the menu and choose **Import a filled PDF sheet**. The current importer supports fillable PDFs with AcroForm fields, including the supplied 2014-style three-page sheet. It resolves spell and equipment names against bundled and user-imported compendia, retains unmatched/custom entries, and presents a summary before adding the character.

Scanned/flattened character sheets without form fields are not yet supported by this character importer; OCR is currently used by the separate book-import workflow.

## Local backups

Open the menu and choose **Export local backup** to save the roster, app settings, layout preferences, and character pictures in one ZIP file. Choose whether to include the homebrew library. **Restore from backup** can merge the backup with this browser's data or replace its roster and settings; existing characters and homebrew entries with matching IDs or names are kept when merging. Built-in SRD 5.1 and 5.2 datasets ship with the app and are independent of this option. Kept source-book PDFs are not included in the backup.

## Resource detection

`resourceDetector.js` is a deterministic offline parser. High-confidence limited-use descriptions create linked resources automatically. Ambiguous descriptions are surfaced as suggestions for review. Known class-feature rules (including Font of Magic) continue to use the app's existing explicit rules.

## Tests

Requires Node.js 18 or newer:

```bash
node --test parsers.test.js resourceDetector.test.js pdfCharacterImporter.test.js
```

The book importer has its own fixture runner (71 cases, including feat, magic item and equipment detection):

```bash
node importer.test.js
```

The PDF importer tests include a sanitized field-data fixture extracted from the supplied Arya character sheet, so they can run without the original PDF or a browser.

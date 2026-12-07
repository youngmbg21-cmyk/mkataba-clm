# vendor/ — third-party code HaTi serves itself

Files here are **not ours** and are **not edited**. They are committed as bytes,
for the same reason `fonts/` is: the platform must render and work identically
offline, behind a corporate proxy, and inside a customer network that does not
let a browser reach the open internet.

**NOTHING IN HERE IS SWEPT BY OUR OWN SOURCE CHECKS**, and that is why it is a
top level directory rather than `js/vendor/`. Six tests walk `js/` recursively
(f148, f232 among them) on the assumption that everything under it is a HaTi
module somebody here wrote; a 205KB minified bundle under that roof is a trap
for every one of them, and for the next sweep somebody adds. `js/` means our
source. This does not.

## chart.umd.min.js — Chart.js 4.4.1, MIT

- **Where it came from:** the `chart.js@4.4.1` npm package, `dist/chart.umd.js`
  — byte-identical to the file cdnjs served, which is what this replaced.
- **What was changed:** one line removed, the trailing `sourceMappingURL`
  comment, because the `.map` file is not shipped and the browser would ask for
  it and get a 404 on every chart.
- **Licence:** MIT, stated in the banner at the top of the file. Free to embed
  and serve, nothing owed on screen.
- **Who loads it:** `js/aichart.js` fetches it on first use — a `<script>` tag,
  not an import — so a session that never opens a chart never pays the 205KB.
  It sets `window.Chart`, which is what `aiChartLib()` waits for.
- **Reached at `/vendor/chart.umd.min.js`**, served by the route beside `/fonts`
  in server/server.js. Cached hard: a version bump changes the file, and a file
  here is never edited in place.

### To upgrade it

    npm pack chart.js@<version> --pack-destination /tmp
    tar xzf /tmp/chart.js-<version>.tgz -C /tmp package/dist/chart.umd.js
    sed '/^\/\/# sourceMappingURL=/d' /tmp/package/dist/chart.umd.js > vendor/chart.umd.min.js

Then run `node test/chromium/analytics-verify.js` — it draws a real chart
against the real server, so it is what proves the new bytes work.

## en-words-1.txt — the spell check's English word list (28 Sep 2026)

- **What it is:** every word form of two Hunspell dictionaries, British and
  American English together, lower-cased, one per line, sorted — 124,325 words,
  1.2 MB. Both spellings are accepted on purpose: a contract that writes
  "licence" and one that writes "license" are both spelt correctly.
- **Where it came from:** the `dictionary-en-gb@3.0.0` and `dictionary-en@4.0.0`
  npm packages (wooorm/dictionaries, built from SCOWL). Their `index.aff`
  prefix/suffix rules were applied to every `index.dic` stem; a stem flagged
  only-in-compound (`1th`, `2th`) was left out, and only words made of letters
  and apostrophes were kept.
- **What was changed:** nothing in any word. The list is the two dictionaries'
  forms, merged.
- **Licence:** (MIT AND BSD), the packages' own; free to serve, nothing owed on
  screen.
- **Who loads it:** `js/spell.js` fetches it on the first Save that has new
  words to check — never on page load, so a reader who never saves a change
  never pays for it. Reached at `/vendor/en-words-1.txt`, cached hard like
  everything here; a new list is a NEW NAME (`en-words-2.txt`), never an edit.
- **Words it lacks that contracts use** (counterparty, indemnitee, majeure…)
  are the short `SPELL_LEGAL` list in `js/spell.js`, not an edit to this file.

### To rebuild it

    npm pack dictionary-en-gb@3.0.0 dictionary-en@4.0.0
    # untar both, then for each: read index.aff's PFX/SFX blocks, apply every
    # rule whose condition matches to every index.dic stem (prefixes also to the
    # suffixed forms where the rule says cross-product), lower-case, keep
    # /^[a-z][a-z']*$/, merge the two sets, sort, write one per line.

Then run `node --test test/f422-their-side-mirrors-ours.test.js`, which reads it.

## minisearch-7.2.0.umd.js — MiniSearch 7.2.0, MIT (18 Oct 2026)

- **What it is:** a small full-text search engine with typo-forgiving and
  prefix matching. Jambo's map (`js/jambomap.js`) uses it to match a sentence
  in everyday words against the ways people ask for HaTi's thirty commonest
  tasks.
- **Where it came from:** the `minisearch@7.2.0` npm package,
  `dist/umd/index.js` (github.com/lucaong/minisearch).
- **What was changed:** one line removed, the trailing `sourceMappingURL`
  comment, as for Chart.js. The UMD file carries no licence banner, so the
  package's own `LICENSE.txt` is kept beside it, unchanged, as
  `minisearch-7.2.0.LICENSE.txt` (MIT asks for the notice to travel with the
  code).
- **Who loads it:** `js/jambomap.js` asks for it once the page is idle — a
  `<script>` tag, not an import — and it sets `window.MiniSearch`. Until it
  has arrived the map answers nothing and an ask goes on as before. 86 KB,
  about 19 KB compressed. Reached at `/vendor/minisearch-7.2.0.umd.js`, cached
  hard; a new version is a NEW NAME, never an edit.

### To upgrade it

    npm pack minisearch@<version> --pack-destination /tmp
    tar xzf /tmp/minisearch-<version>.tgz -C /tmp package/dist/umd/index.js package/LICENSE.txt
    sed '/^\/\/# sourceMappingURL=/d' /tmp/package/dist/umd/index.js > vendor/minisearch-<version>.umd.js
    cp /tmp/package/LICENSE.txt vendor/minisearch-<version>.LICENSE.txt

Then change `JM_LIB_SRC` in `js/jambomap.js` and run
`node --test test/f705-jambos-map.test.js`, which loads it and asks the map
its exam.

## marks-fluent-flat-1.js — HaTi's marks, from Fluent Emoji (flat), MIT

- **Where it came from:** the `@iconify-json/fluent-emoji-flat@1.2.6` npm package, which carries Microsoft's
  Fluent Emoji (flat) as SVG. Only the pictures `js/marks.js` names are copied, each exactly as it is (the inside
  of a 32 by 32 `<svg>`), by `test/marks-build.js`. Never edited by hand.
- **Licence:** MIT, Copyright (c) Microsoft Corporation — `vendor/fluent-emoji.LICENSE.txt`. Nothing owed on screen.
- **Who loads it:** index.html, as a classic `<script>` BEFORE the app's modules, so the first frame has its
  pictures (the owner's rule, 2 Dec 2026: one mark looks the same on every phone and computer). It sets
  `window.MARK_ART`; `markHtml()` in js/marks.js is the only reader.
- **A new or changed picture is a new file number** (`marks-fluent-flat-2.js`): this folder is cached hard and
  never edited in place. Raise `MARK_ART_SRC` in js/marks.js, the `<script>` in index.html and the test harnesses.

## The scanning path's libraries — pdf.js, Tesseract.js, its engine and English data (7 Dec 2026)

Security round 2, E10: these four used to be fetched from cdnjs and jsDelivr when a scanned document arrived,
so the page's Content-Security-Policy had to trust those hosts for code (and keep `'unsafe-eval'`). They are
served from here now, and the CSP names no outside host for code, style or fonts. **Who loads them:**
`js/ocr.js` only (`OCR_VENDOR`, `ocrLibUrls()`), lazily, the first time a document needs OCR. Each folder is
named by its version; an upgrade is a NEW FOLDER, never an edit in place (cached hard like the rest).

- **`pdfjs-4.6.82/`** — `pdf.min.mjs` and `pdf.worker.min.mjs` from the `pdfjs-dist@4.6.82` npm package
  (`build/`), byte-identical; `LICENSE` (Apache-2.0, Mozilla). Loaded with `isEvalSupported:false`, so it never
  compiles code with `new Function`.
- **`tesseract-5.1.1/`** — `tesseract.min.js` and `worker.min.js` from `tesseract.js@5.1.1` (`dist/`), with the
  trailing `sourceMappingURL` line removed (the maps are not shipped); `LICENSE.md` (Apache-2.0) and the two
  `.LICENSE.txt` notices that travel with the bundles.
- **`tesseract-core-5.1.1/`** — `tesseract-core-simd-lstm.wasm.js` and `tesseract-core-lstm.wasm.js` from
  `tesseract.js-core@5.1.1`, byte-identical; `LICENSE` (Apache-2.0). Only the two LSTM builds: HaTi starts the
  recogniser in its default LSTM-only mode, and Tesseract picks SIMD or not by the browser. The engine is
  WebAssembly, which is why the CSP keeps `'wasm-unsafe-eval'` (compile WebAssembly, nothing else).
- **`tessdata-eng-4.0.0_best_int/eng.traineddata.gz`** — from `@tesseract.js-data/eng@1.0.0`
  (`4.0.0_best_int/`), byte-identical: the English data Tesseract fetched from jsDelivr by default. MIT (the
  package); the data itself is Google's Tesseract tessdata, Apache-2.0.

### To upgrade them

    npm pack pdfjs-dist@<v> tesseract.js@<v> tesseract.js-core@<v> @tesseract.js-data/eng --pack-destination /tmp

copy the same files into new version-named folders (remove the `sourceMappingURL` line from Tesseract's two
bundles), change `OCR_VENDOR` in `js/ocr.js`, and run `node --test audit-tests/e10-packages.test.js` (every
URL served, as JavaScript) and `node test/chromium/scan-verify.js` on GitHub.

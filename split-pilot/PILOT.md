# Writings split pilot

This branch is for review, not a release. It starts at `source` (7042e41) and uses live r587 (0395d3715525b6198915d9a8f4328f65b1d1f369) as its corpus baseline. `main`, both existing Pages workflows, r588/r589, and the proofreading merge are out of scope for this pilot.

## Build and review locally

From this directory:

```sh
python3 assemble.py
cd work/app
npm ci
python3 ../scripts/build-data.py
npm run build
python3 -m http.server 8080 --directory dist
```

Open `http://localhost:8080/`. The home page displays the 260 cards captured from r587. Three are local, with stable book-specific data destinations; the remaining cards link to the canonical reader. The app reuses the recovered React/Vite shell, helpers, and styles. `App-2026-12-14.tsx` and `main-2026-12-14.tsx` are the unmodified historical source, not alternative entrypoints. The old shared data literals are regular JSON and are not part of the application bundle or downloaded by the pilot home. `layout.json` maps these tracked, inspectable files to their local build locations. Search shards and the cache version are generated locally, not checked in. The pilot's search covers only the three migrated books.

- `#/lksy12`: OCR-gated serialized pages with inline and collected notes. 262 reading records.
- `#/ornach3?leaf=3`: six opening leaves, 239 body records addressed by PDF scan number, 24 subject leaves, 41 catalog leaves, and four end leaves (`#/ornach3/facsimiles?page=312` through 315); images are original extracted WebP bytes, separate from code and JSON.
- `#/tm3`: segmented print layout and bidirectional notes, 57 reading units, 365 distinct folios in the data, and 1,989 notes. Query `entry` is a pilot-only stable link for navigation/search; it does not replace a supported legacy query.

`declared-routes.json` lists the 342 literal route patterns in r587, 195 in the old application and the complete 147-pattern difference, including `reshimos2004v1`, `tm1`, `tm2`, and `tm3`. Counts of route patterns, home catalog cards, reading units and printed folios have different meanings. No claim is made that every route opens in this pilot.

`extract.py` validates the SHA-256 of the canonical r587 JavaScript, parses the selected data literals without evaluating JavaScript, and retrieves the three exact original gzip JSON payloads. `test.py` reconstructs an independent fresh extraction and compares all generated book files and original images byte for byte. After building, run `python3 work/scripts/test.py` from this directory with Playwright for Python and Google Chrome available. The two-width test checks no book loads on home, isolation of selected books, search, notes and return links, representative scan and facsimile links, and all 71 non-facsimile supplement leaves. It does not certify exact DOM/style parity for every reader or test every distinct query on the live catalog. Source attribution on unconverted cards remains unset pending migration. Specialized formatting and all-catalog route, search and workflow checks remain for a later pass, after Kalman's review.

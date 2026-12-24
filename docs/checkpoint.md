# Private checkpoint, 24.12.2026

State of the split build after the parity and search work. Nothing here is published:
`main` stays at `0395d3715525b6198915d9a8f4328f65b1d1f369` (r587), the live site still
serves r587, and the delivered chain on `split` is untouched at
`9f6bdf74c40360d139f05b5ff22a1b3f7f8880cf`.

## Tree

Branch `k67-parity`, on top of the delivered candidate:

```
0e98de5  split candidate
70672b9  K-5 reader presentation parity
7409605  K-6/K-7 catalog controls and reader chrome
c1fb0c7  search result list and status
ddc21b9  search results as book cards
623f8c1  folio destinations for tm51 and tm52
525cb5f  folio destinations for the remaining r587 folio rows
509b22c  folio destinations for tm3
177c148  documentation for the folio search bridge
```

`k5-parity` still points at `70672b9`. The publication rehearsal is a separate branch,
`pages-rehearsal` at `d195142c3c3537d8977bcf330fe4e2dafa2ae103`; it is not merged here
and has never run on the host.

## Verified on this tree

Clean checkout of `177c148` in a fresh worktree, built from scratch:

- `scripts/build-data.py` produced 260 cards, 260 local books, 106,704 search
  destinations and 405 postings shards - identical to the working tree.
- `vite build` produced the same 2,638 published files, byte for byte, with the same
  `index-DfP1Fy-Z.js` and `index-CtZTmaDW.css`.
- 342 of 342 local routes open. 341 have headings identical to live; the one delta is
  the deliberate Divrei Shalom reader heading `שוע״ר עם ביאור דברי שלום`, which matches
  r587 while the catalog card keeps `שולחן ערוך עם ביאור דברי שלום`.
- `scripts/compare-review.py`: 262 LKSY12 records, 57 TM3 units and 239 Nach III body
  pages match the live site, and the sampled readers match at 1280 and 360.
- `scripts/compare-reader-chrome.py`: catalog filter, the three index links, twelve
  picker controls, Nach III top links and OCR notice, the Divrei Shalom joined table of
  contents, the eight Shemot imprints and the twelve Bereishit II alternate-copy links
  all match at 390 and 1280.
- Search coverage: all 7,001 destinations of r587's 68 search-shard books have a local
  counterpart by page identity. Folio results open on the right folio at 390 and 1280
  (tm51 folio 200, tm52 folio 90, tm3 folios 64 and 100, tm12 folio 209א).

Book text and notes are unchanged. The compiled inventory differs from the newer
baseline only in `asset-versions.json`, the `reader.json` files of dshalom, ornach3 and
tm3, and search files.

## Before any cutover

1. Publication procedure and cutover still need the user's decision; the rehearsal on
   `pages-rehearsal` has not been installed or run.
2. Folio search destinations are a snapshot of the published index. After text edits,
   regenerate them as `docs/folio-search.md` describes.
3. The two marked private leaves stay on hold; the approved public Hemshech III
   supplement is unchanged.

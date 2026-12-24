# Folio-level search destinations

Some volumes in the published r587 site are searchable page by page: every printed
folio is its own search result, and opening it lands on that folio. The split build
stores those volumes as reading units, so its own text cannot produce folio-level
results. This note explains the search-only bridge and how to regenerate it.

## What the bridge is

`content/folio-search/<book>.json.gz` holds, for one book:

- `rows`: `[folio, unit title, part]` in the order the published index uses;
- `post`: `term -> [row index]`, the exact term-to-folio postings of the published
  index, taken from `https://williash7.github.io/chabad-writings/` at r587;
- `mode`: `replace` when the book is folio-indexed on the live site and the build
  should emit folio destinations instead of unit destinations, `add` when only a
  few folios are missing and the unit destinations stay.

`scripts/build-data.py` reads the file for each book and emits one search
destination per folio, `/<book>?page=<folio>`, labelled `<unit title> · <folio>`.
The reader already understands `?page=` and scrolls to that folio, so no reader or
book text changes are involved.

## Current books

`replace`: tm51, tm52, tm3.
`add`: tm1, tm2, tm9, tm12, tm16, tm18, tm22, tm25, tm26, tm30, tm43.

## Regenerating after a text edit

The postings are a snapshot of the published index. If a book's text is edited -
proofreading merged, OCR corrected, a page re-segmented - its folio map is stale
for the edited pages, and results for those pages still describe the old text.

1. Fetch the live search shards the site loads, for the book in question:
   `search-<book>...zip` from the site root. Despite the extension they are gzip,
   not zip: `gzip.decompress`.
2. Take the book's `rows` and `post` from that object.
3. Map each folio to its reading unit by `start <= folio <= end` in
   `content/books/<book>/records.jsonl`, so the label shows the unit title.
4. Write `{"mode": ..., "rows": [...], "post": {...}}` to
   `content/folio-search/<book>.json.gz`.
5. Rebuild: `python3 scripts/build-data.py && npx vite build`.
6. Re-run the census: every destination in the published shard must have a local
   counterpart by page identity, and a sample of folio results must open on the
   right folio at 390 and 1280.

If the edited book should instead be indexed from its own new text, drop its entry
from `content/folio-search/` and let the normal unit-level indexing apply; that
trades folio precision for text that follows the corpus.

## Why it is a snapshot

The alternative - deriving folio text from the split's records - is not possible
today: the folio blocks in these records carry page metadata only, and the text
sits on the unit. Regenerating from the live index keeps the published behaviour
exactly, at the cost of going stale when the text changes.

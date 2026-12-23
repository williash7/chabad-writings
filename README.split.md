# Writings site, split branch review

Origin: recovered `source` tree and content from the deployed r587 bundle at commit `0395d3715525b6198915d9a8f4328f65b1d1f369`. This is a branch review, not a publication or a change to Pages. The live site is the fallback for books not selected for this round.

From the root, with Node/npm and Python 3:

```sh
npm ci
npm run build
npm run preview
```

- `src/`: reader and catalog code. `recovered/`: recovered source kept as an editable historical reference.
- `content/books/<id>/card.json`: one card per book. `reader.json` configures any migrated reader. The text, notes and citations use one JSON object or array per line. Page images are separate files. Larger works can have as many data files as their parts need.
- `content/shared/`: datasets with separate, on-demand loads. `scripts/build-data.py` discovers cards and readers, indexes the available books, and generates the catalog, gzip-compressed JSONL assets, token shards, bounded search-result chunks, and per-file versions. Gzip is decoded by the browser independently of server compression. The build never fetches r587 or assembles a source archive.
- `reports/`: baseline evidence and the 342 vs. 195 literal route inventory. The inventory is not a claim that all those routes are implemented in this review. The other routes remain on the live site. References from selected books to a specific page of Likkutei Torah open that exact Pnimi source page because Likkutei Torah itself is outside this migration.

Scope: the three corrected books (Likkutei Sichot XII, Or HaTorah Neviim uKetuvim III, Torat Menachem III) and five additions (Tanya, Shulchan Aruch Admor HaZaken, Torah Or, Divrei Shalom, Reshimot IV). Nothing beyond these eight has been migrated. Other original repository files and prior commits are retained; no workflow changed.

Optional checks: `npm run check`, `python3 scripts/test-version-isolation.py`, and, with Playwright and Chrome installed, `python3 scripts/compare-review.py` after a build. The browser comparison expects r587 to remain live. It checks all 262 Likkutei Sichot pages, all 57 Torat Menachem units, 239 Nach body pages, and selected paths and source links on the five additions. Exact payload checks also use the original r587 archives and static literals, as recorded in `reports/`.

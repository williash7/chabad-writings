# Source recovery (branch `source`)

Recovered 2026-12-23 from the builder's workspace. This is NOT the source of the live site (r587).

- `app-source-2026-12-14.tar.gz`: last full React/Vite app source (App.tsx, data.ts, tanya.ts, refmap, styles, package.json + lock). Last modified 2026-12-14 19:08. Matches roughly release r259. The ~225 `src/*.zip` book data files are excluded; they exist in `main` under hashed names.
- `source-deltas-r174-r192.tar`, `source-deltas-r256-r259.tar`: per-release source deltas and verification scripts, r174-r259.
- `release-tools-r579-r589.tar.gz`: build/validate/publish scripts for r579-r589 (these patch the compiled bundle).
- Releases r260-r587 were produced by exact patches on the compiled `index-*.js` bundle, not by rebuilding from source. The current source of the app therefore exists only inside the bundle in `main` (`846-index-ae32fb1e.js` for r587).
- Scanned for secrets (tokens, keys, private keys): none found.

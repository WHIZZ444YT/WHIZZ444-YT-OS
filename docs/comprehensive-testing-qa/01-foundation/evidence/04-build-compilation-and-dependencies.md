# 04 · Build compilation and dependency testing

Baseline [`367f1b767e56a393122cc505ebe8243cc68299df`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/367f1b767e56a393122cc505ebe8243cc68299df) on `main`. The local audit reconstructed 671 tracked source blobs in independent directories and verified their Git object IDs. Each directory started without generated `dist/` output or installed Node dependencies. The release build ran with Python 3.12.10, Node 26.13.1 and npm 11.20.0. Ubuntu CI independently used the normal checkout and quality workflow. [Baseline quality run](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/47520319347)

## Case ledger

| Case | Expected and observed | Result |
|---|---|---|
| 04.1 Same-input rebuild | In each mode a second build produced the same 474 route IDs and identical hashes for all 610 public artifact files. The reproducibility gate also passed on the fix. | PASS |
| 04.2 Missing market registry | Removing `ict-futures/data/market-universe.json` made the baseline exit 1 with `KeyError: 'markets'` and remove the previous manifest. The candidate exits 1 with the registry path and keeps the entire previous artifact byte-for-byte. Restoring the input regenerates the accepted artifact. | FIXED |
| 04.3 Cutover boundary | The independent directories emitted `terminalCutover=false` and `terminalCutover=true` respectively. Each contained 474 manifest routes. The parity command approved only the expected `/ict-futures/` content difference and checked 19 terminal fragments. | PASS |
| 04.4 Release and lock cross-check | The two independent static builds preserved all 10 content-identity groups, including the 82 lesson records. The repository lock has 98 package entries and agrees with `package.json` on Wrangler 4.164.0. The Vercel-shaped command built 474 routes. The Ubuntu standard job installed locked packages and bundled the Worker using the existing dry-run step. The Python static build does not use Node dependencies. | PASS for static parity and the configured Worker build |

## Build fix

The required market registry previously went through the generic fallback loader, which returned an empty mapping for a missing or unreadable file. The build indexed `markets` only after removing `dist/`. The generator now reads the required file directly and validates that `markets` is a list before replacing any artifact. The diagnostic names the input for missing, unreadable, malformed and structurally invalid files. [Issue #260](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/260)

The new regression failed on the original generator and passes on the fix. It covers missing input, malformed JSON and a non-list `markets` value. The disposable integration fixture additionally verifies that all previous artifact file hashes remain the same on the failed build and that recovery succeeds in both modes.

## Verification boundaries

- `scripts/build_site.py` orchestrates static generation. The Academy and ICT Lab generators feed the resulting `dist/` pages and catalogs. The route manifest and clean-artifact checks verify the generated output. Both candidate modes passed the full `test_build.py` suite and structural validation.
- The Vercel build shape was exercised locally with `CONTRACT_LIFECYCLE_STATIC_HOST=1`. This workstream did not perform a hosted production deployment.
- Local offline npm installation lacked a locked package in cache. The online installer and `npm audit` encountered a registry DNS failure. Ubuntu CI supplies the locked-install and Worker bundle execution evidence. Advisory status remains unverified.
- The browser and database checks in PR CI are separate from the disposable build experiment. Staging authentication and live data were outside this case.

## Commands

```bash
python3 scripts/build_site.py
python3 scripts/check_clean_artifact.py
python3 -m unittest discover -s tests -p test_build.py -v
python3 scripts/validate.py
python3 scripts/check_release_parity.py "$STANDARD/dist/route-manifest.json" "$CUTOVER/dist/route-manifest.json"
python3 scripts/check_content_identity.py "$STANDARD/dist" "$CUTOVER/dist" "$QA_TMP/content.json"
CONTRACT_LIFECYCLE_STATIC_HOST=1 ICT_TERMINAL_CUTOVER=0 python3 scripts/build_site.py
npm ci --no-audit --no-fund
npm run worker:dry-run
```

Run the first four commands in each clean snapshot with its own `ICT_TERMINAL_CUTOVER` value. Capture each snapshot before running the Vercel-shaped build. Revert the PR to roll back the generator and test changes. No data rollback is required.

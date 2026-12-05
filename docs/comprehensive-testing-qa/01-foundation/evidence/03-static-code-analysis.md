# 03 · Static code analysis and code quality

Baseline [`f359c61bb5da503cf0eb7aef637a796adf783a5a`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/f359c61bb5da503cf0eb7aef637a796adf783a5a) on `main`. The local audit used a snapshot of 670 tracked source blobs verified against that Git tree. Generated artifacts were built with Python 3.12 and Node 26 on Windows. The pull request runs the repository's Ubuntu quality gates.

## Case ledger

| Case | Expected | Baseline and candidate evidence | Status |
|---|---|---|---|
| 03.1 | Shared shell and local static imports resolve in both modes. | Both baseline modes generated 474 HTML routes, including 469 with the shared shell. The static scan resolved 3,722 references in standard mode and 3,724 in cutover mode. It found zero duplicate shell tags and zero unresolved scanned paths. Both candidate modes passed structural validation and internal link checks. | PASS |
| 03.2 | A missing local module path is reported and the real path resolves. | The path resolver rejected the disposable reference `./qa-missing-command-palette.mjs` and resolved `./command-palette.mjs` from the built shell in both configurations. | PASS |
| 03.3 | Shell initialization succeeds on a document that omits Account and optional navigation controls. | The script completed with a minimal document and no Account, theme toggle or sidebar. Both candidate modes passed this fixture. | PASS |
| 03.4 | A mobile menu activation produces one update and focus attempt even when the same shell is loaded twice. | The baseline Node fixture produced two focus attempts. The candidate produced one and left the drawer open. The Chromium regression loads a second script tag on the generated homepage and checks a single `aria-expanded` mutation. | FIXED in the local fixture |

The maintained shell lives in `assets/site-shell.js`. Its callers include the public shell and standalone page generators in `scripts/build_site.py` and `scripts/build_academy.py`. The build emits the shell asset at `dist/assets/site-shell.js`. The application currently emits it once per using page. The duplicate initialization defect was reproduced in a disposable dual-entry fixture. [Issue #258](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/258)

Repeated evaluation created new callback functions and registered them on the same controls. Initialization now records a document-scoped marker before installing listeners. The existing navigation, search and theme handlers remain responsible for their normal actions. The Node fixture covers the duplicate and optional-control cases. The browser fixture checks the generated homepage's actual mobile menu.

## Static scope

| Area | Evidence and limits |
|---|---|
| JavaScript | `node --check` passed on 153 maintained scripts. The two artifact scans checked script tags and statically written local imports, including the shell's dynamic command-palette import. The shell review covered optional DOM access, listener registration, pending search import handling and event restoration. |
| Python | Parsed 57 maintained files with the Python AST parser. Both site builds and structural validators executed normally. |
| JSON and configuration | Parsed 22 JSON files, two web manifests, one TOML file and five GitHub workflow YAML files. |
| SQL | Tokenized 25 maintained SQL files. GitHub Database Contracts provide execution coverage for the configured migrations and assertions. Tokenization alone does not validate database behavior. |
| HTML and CSS | Parsed script and stylesheet references in 474 generated HTML pages per mode. Local stylesheet references and literal CSS imports resolve. Structural and link audits provide additional checks. |
| Scope limits | The scan excluded historical archives and vendored libraries. It did not establish whole-program proofs of reachability, resource lifetime, data races, DOM safety or rendering in every browser. Authenticated staging flows were outside these static and disposable shell fixtures. |

The existing offline tests cover stale cache replacement, private and terminal navigation falling through to the network, and failed first installation while offline. Synthetic duplicate entry testing does not exercise those network states. No production data, deployment or migration was needed.

## Reproduction

Run from the repository root in Bash.

```bash
set -euo pipefail
for mode in 0 1; do
  export ICT_TERMINAL_CUTOVER="$mode"
  python3 scripts/build_site.py
  node --test tests/public-shell.test.mjs
  python3 scripts/validate.py
  python3 scripts/audit_internal_links.py
done
node --check scripts/check_public_ui.mjs
node --test tests/*.mjs
```

On the pinned baseline, applying only the Node regression reproduces the duplicate focus attempt. Applying the shared shell guard makes the same fixture pass. Reverting the workstream commit restores the previous shell initialization behavior. No data rollback is required.

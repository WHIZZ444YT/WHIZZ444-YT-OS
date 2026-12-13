# QA37 — Documentation and learning content preservation

Baseline `main` [`fbacd260773547edad7fc684920df33f00090e61`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/fbacd260773547edad7fc684920df33f00090e61), the merge of QA36. The work used fresh generated artifacts and disposable fault copies. The release checklist now names the indexed and rendered lesson checks and the command to run them.

## Defect and fix

[Issue #338](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/338) covers a false pass in `scripts/check_content_identity.py`. The existing checker read stable IDs from the search index and checked manifest routes and media placements. It omitted the emitted lesson’s `data-academy-lesson` attribute, which the lesson workspace reads to bind progress and drafts to the lesson.

The candidate compares rendered lesson IDs together with their routes. For a removed identity, it reports the ID in readable form when the baseline publishes that ID at its canonical standalone Academy page. Other diagnostic values retain the existing fingerprint treatment. No renderer, course data, migration or storage code changed.

| Controlled artifact change on `/ict-futures/academy/market-structure.html` | Baseline | Candidate |
| --- | --- | --- |
| Identical build | Exit 0, 10 groups | Exit 0, 11 groups |
| Display title changed with identity and URL preserved | Exit 0 | Exit 0 |
| Search entry removed with original HTML intact | Exit 1 with an opaque fingerprint | Exit 1, `lesson-ids`, `market-structure` named |
| Rendered identity removed with display content and index intact | Exit 0 | Exit 1, `rendered-lesson-ids`, `market-structure` named |

## Case ledger

| Case | Result | Evidence |
| --- | --- | --- |
| 37.1 Baseline and candidate identities | PASS | The comparison checks indexed concepts, tutorial IDs, lab detail IDs and routes, anchors, rendered identities and exact YouTube route placements. |
| 37.2 Remove a catalogue ID | FIXED diagnostics | Deleting the `market-structure` row only in a disposable index fails and names the already-published ID. The original lesson still exists. |
| 37.3 Title-only boundary | PASS | A changed title retains the same stable ID and route, so the comparison still passes. |
| 37.4 Remove the rendered ID | FIXED | The normal checker fails after the HTML marker is removed, even though the candidate file still has its lesson heading and the search index is unchanged. |
| 37.5 Documentation and configuration | PASS for the scanned checks | Reviewed the README and architecture, implementation, environment, release, security and vendor documentation, along with roadmap, QA and API instructions. A scoped inline scan of 251 Markdown files found no missing destinations among 1,151 repository-relative paths and 476 Python/Node script references. It inventories external URLs and excludes illustrative root paths, reference-style links and fragment validation. The rendered site link audit is a separate check. |
| 37.6 Educational and financial provenance | PASS locally | Programme data includes 82 concepts, 10 tracks, nine tutorials, 56 lab lessons, 10 lab playbooks, six practice entries, 11 podcasts, 10 mentor entries and eight playbook entry models. The lab detail maps and exact learning placements are included in preservation checks. A SHA-256 comparison found 431 generated educational and source pages and nine catalogue and license files byte-identical between the baseline and cutover candidate. SEC EDGAR and BLS calendar destinations were spot-checked as public publisher references. |
| 37.7 License and bundled notices | PASS for preservation | The MIT license and third-party notices remain tracked. Lightweight Charts and Lucide notice paths resolve. No content rights, attribution, or source entitlement changes were introduced. |
| 37.8 Private data and release | BLOCKED for hosted verification | This work touches no storage schema or private-session code. The existing release record still reports hosted gates blocked, including staging owner sessions. No production user records were used. |

## Commands and evidence

- `python scripts/build_site.py`, `python scripts/validate.py`, and `python scripts/check_content_identity.py <baseline> dist <report>` for both `ICT_TERMINAL_CUTOVER` modes. Both modes passed all 187 validation checks, and each comparison passed 11 identity groups. Each comparison uses the pinned revision and canonical `SITE_URL`.
- `python -m unittest discover -s tests -p test_content_identity.py -v`. The added regression fails against the baseline. Both tests pass on the candidate, including the existing exact watch-offset and diagnostic redaction check.
- `python scripts/check_release_parity.py <standard>/route-manifest.json dist/route-manifest.json`, `python scripts/audit_internal_links.py` and `python scripts/check_ict_watch_urls.py` verified all 474 generated routes, 22,483 internal links with zero failures and 100 exact YouTube URL placements, including their offsets.
- One-off local fixture `python work/qa37-lesson-fixture.py <baseline-dist> <checker>` produced the before/after results above on Windows with Python 3.12.10. The GitHub PR runs the repository’s Linux workflow. No screenshots were needed to inspect these generated IDs and source records.

There is one P2 QA defect. The PR changes the checker, regression suite, release checklist and this report. Revert the commit to roll back. Merge, deployment and release verification remain separate maintainer actions.

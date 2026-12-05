# 05 · Unit and component testing

Baseline [`6700cbd619d801d7935ca19c03f4e2e4ea1d1908`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/6700cbd619d801d7935ca19c03f4e2e4ea1d1908) on `main`. The local source snapshot matched 672 tracked Git blobs. The baseline static build, 243 Node tests and 111 Python tests passed before adding the targeted regression.

## Case ledger

| Case | Boundary and evidence | Disposition |
|---|---|---|
| 05.1 Eligible lesson completion | The baseline controller did not subscribe at the clean lesson URL. The fix restores enrollment in guest progress tracking. The new browser case completes the actual generated lesson in an isolated 320 px browser context and checks the saved row after reload and the rendered progress metric. | Fixed at controller boundary and covered by the browser gate |
| 05.2 Foreign lesson | Model input included an unknown completed lesson, a null value, an empty string and a known lesson carrying an invalid timestamp. The numerator and activity calendar stayed empty. | PASS |
| 05.3 Repeat completion | The model received two completed observations for the same stable lesson at separate times. The numerator and module count stayed at one. The browser case also reopens and re-completes the exact lesson through its real controls. | PASS at model boundary and covered by the browser gate |
| 05.4 Serialization round trip | Encoding and decoding the completion preserved the lesson ID. Feeding the restored record and a second observation into the model still returned one completed lesson and one of two module concepts. The browser case reads the single durable guest record and checks the rendered numerator after reload. | PASS at model boundary and covered by the browser gate |

## Root cause and change

`assets/academy-dashboard.mjs` validated the current lesson pathname against the `.html` file URL before subscribing to `academy:progress-updated`. The public Vercel configuration serves clean URLs with trailing slashes. At those URLs the lesson can write its legacy per-page state while the dashboard tracker skips the guest progress record. The progress page reads that guest record through `readProgress` and derives completion in `assets/academy-progress-model.mjs`. [Issue #262](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/262)

The tracker now accepts the file URL and both clean variants for the exact lesson or tutorial ID. The module regression failed on the clean lesson forms and the clean tutorial form before the fix. It passes on all six pathname fixtures after the fix, including the unrelated lesson path that must remain excluded.

The lesson also published its quiz JSON in the document head while the controller searched only its main element. The controller now reads the head payload when the lesson has no scoped payload. The browser verifies that a wrong answer blocks completion even after the practice checklist and the other quiz answers are satisfied. [Issue #264](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/264)

The Chromium regression serves the original built lesson at the clean path in a disposable browser context. It completes the practice and quiz controls, checks one saved guest row, then reopens, completes and reloads the lesson before inspecting `/academy/progress/`. It uses the real browser storage adapter and no production account.

## Related unit and component coverage

| Area | Executed representative suites |
|---|---|
| Validation, parsing, invalid and empty input | `test_learning_backup.mjs`, `test_academy_assignment.mjs`, `test_academy_assessment.mjs`, `test_public_search.mjs` |
| Dates, formatting and deterministic output | `test_session_time.mjs`, `test_economic_calendar.mjs`, `test_academy_journal.mjs` |
| State transitions, learning and UI contracts | `test_learning_dashboard.mjs`, `test_academy_progress.mjs`, `test_practice_studio.mjs`, `test_frontend_smoke.mjs` |
| Synchronization boundaries | `test_account_home.mjs`, `test_learning_backup.mjs`, `public-shell.test.mjs` and the existing database contracts |
| Calculation boundaries and replay | `test_futures_risk_engine.mjs`, `test_strategy_backtest.mjs`, `test_chart_practice.mjs`, `ict-practice-state.test.mjs` |

The scope adds focused assertions rather than a coverage percentage. Existing device records are preserved. Pre-fix lesson snapshots that never reached guest storage may need the learner to save or re-complete the lesson. A migration between legacy storage and guest storage is outside this PR. Authenticated staging was not verified with two disposable owners. The guest browser case and database CI are separate evidence.

## Reproduction

```bash
QA_TMP=$(mktemp -d)
for mode in 0 1; do
  export ICT_TERMINAL_CUTOVER="$mode"
  python3 scripts/build_site.py
  python3 scripts/validate.py
done
node --test tests/test_learning_dashboard.mjs tests/test_academy_progress.mjs
node --test tests/*.mjs
python3 scripts/run_python_qa.py "$QA_TMP/python.json"
```

The changed paths are the Academy dashboard and quiz controllers, two existing test files, the public UI gate and this evidence. No route renames or database migrations are required. Revert the PR to restore the prior path-matching behavior.

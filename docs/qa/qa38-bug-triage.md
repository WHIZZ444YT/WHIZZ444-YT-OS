# QA38 — Bug triage and fix verification

Baseline [`03563afebb251a1a5e1a35a052311b6d2aa77909`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/03563afebb251a1a5e1a35a052311b6d2aa77909) was the current default branch `main`, with QA37 merged. The workstream's earlier document SHA was retained as context. The [baseline quality run](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49147613628) and [database contracts run](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49147613670) passed. The [production deployment record](https://vercel.com/whizz444yt-7353/finance-intelligence-os/CnByaFNFE3mh4zD1tqM4VcV61RWB) was Ready at that SHA. That is a deployment status observation.

## Case ledger

| Case | Result | Input and observation |
| --- | --- | --- |
| 38.1 Historical control | PASS | In disposable copies of a fresh build, remove only the Market Structure lesson's `data-academy-lesson` marker while leaving the search index and route intact. The pre-QA37 content checker exits 0. The checker on current `main` exits 1, naming `market-structure`. A title-only change exits 0 in both. [Original defect #338](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/338). |
| 38.2 Deduplication | PASS | Matched the control to closed #338 and its merged PR #339. Matched two browser timeouts to open #340. The QA issue ledger below links findings to their closing fixes. |
| 38.3 Revision boundary | FIXED | A complete synthetic record for revision A with a generated-manifest fixture for revision B previously gave `ready: true` and exit 0. Strict sign-off now exits 2. With matching revisions it exits 0 for the complete fixture. Without a manifest it exits 2. Historical record inspection still exits 0. [Issue #341](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/341). |
| 38.4 Shared symptom | PASS with open follow-up | Main CI jobs [151097477700](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49119550169/job/151097477700) and [151128960013](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/actions/runs/49129484966/job/151128960013) stopped at the same guest Liquidity checkpoint-to-Notebook transition in `scripts/check_public_ui.mjs`. Both belong to #340. Closed #324 concerns an offline selected-note reload owned by the service worker. It has a separate fixture and fix. |
| Hosted acceptance | BLOCKED | Two independently authorized, disposable staging owner sessions and fresh staging Worker/isolation evidence were unavailable. Baseline production deployment metadata did not establish migration, authenticated journey, provider or release approval. |

Four starter cases accounted for. The new P2 is the release CLI's missing candidate comparison. No open P0/P1 finding was identified in the reconciled QA issue set. The historical P1 decimal-tick issue has a merged fix.

## Open items and ownership

- [#340](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/340), P2, CI and Academy browser smoke owners. In the standard browser smoke, open the Liquidity video checkpoint, visit lesson practice, open `/academy/notes/?lesson=liquidity`, save a disposable note, return to the checkpoint and reopen practice and the Notebook. Expect the filtered Notebook and the same saved ID and body. Two previous Linux runs timed out on the second filtered navigation. Latest main CI and QA37 local repeats passed. First failing component was the browser smoke navigation wait. The cause and product impact remain unconfirmed. Preserve the end-to-end assertions when diagnosing this.
- Release owner, hosted acceptance. Recheck staging isolation, frontend and Worker revision, both private owners, public/private/provider and accessibility journeys, then record independent production observations and authorization. The checked-in JSON is historical and remains available in inspection mode.

## Verification and rollback

The maintained CLI is `scripts/check_release_acceptance.py`. The generated input is `dist/route-manifest.json`. The regression suite uses the real CLI with temporary JSON fixtures. Strict mode defaults to the built manifest and accepts an explicit manifest path for a separately stored candidate. The five original checks and the new regression pass. Commands run include `python scripts/build_site.py`, `python -m unittest discover -s tests -p 'test_release_acceptance.py' -v`, `python scripts/check_release_acceptance.py docs/release-acceptance.json --require-ready`, and `python scripts/validate.py`. Standard build and structure validation passed with 474 routes and 187 checks. Local commands used Windows/Python; the PR workflow supplies Linux verification. No runtime asset, stable ID, data record, migration or deployment is changed by this PR. Revert the PR commit to restore the previous CLI behavior.

## QA findings reconciled against merge history

These 36 closed issues were matched to merged PRs by closing reference. Each row records the owning surface from its original defect. This is a reconciliation of recorded fixes. Fresh replay in this workstream focused on #338, #340 history and the release CLI. Earlier workstreams with no accessible defect report are not counted as new retests.

| Issue | Owning surface and original failure | Merged fix |
| --- | --- | --- |
| [#338](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/338) | [P2][QA] Content preservation misses removed lesson IDs on emitted pages | [#339](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/339) |
| [#336](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/336) | [P2][QA] CI evidence can pass with required reports missing | [#337](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/337) |
| [#334](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/334) | [P3][QA] Frontend smoke misses soft 404s and broken deep-link redirects | [#335](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/335) |
| [#332](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/332) | [P2][Data freshness] Economic HTTP cache can outlast the snapshot’s fresh window | [#333](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/333) |
| [#330](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/330) | [P2][Reliability] News refresh overlaps snapshot polls when a response stalls | [#331](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/331) |
| [#327](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/327) | [P2][Performance] Search query navigation produces excessive layout shift | [#328](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/328) |
| [#325](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/325) | [P2][Charts] Large local CSV preview blocks the main thread | [#326](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/326) |
| [#324](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/324) | [P2][Academy] Selected notebook note fails to reload offline | [#323](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/323) |
| [#316](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/316) | [P2][Strategy Lab] A rejected final save still appears in private run history | [#317](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/317) |
| [#314](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/314) | [CI][P2] Fixed-date central-bank calendar fixture expires against the real clock | [#315](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/315) |
| [#312](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/312) | [P2][Account] Daily realised P&L chart uses hidden days for its axis and dates | [#313](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/313) |
| [#310](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/310) | [P1][Strategy Lab] Decimal tick touches can miss stops and targets | [#311](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/311) |
| [#308](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/308) | [P2][Sessions] Asian Range shows as passed during its evening window | [#309](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/309) |
| [#306](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/306) | [P2][Data Health] Fresh snapshot badge appears without a verifiable fetch time | [#307](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/307) |
| [#304](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/304) | [P2][Economic history] Malformed storage replies appear as fresh empty history | [#305](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/305) |
| [#302](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/302) | [P2][Economic gateway] Formatting-only provider values become zero | [#303](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/303) |
| [#300](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/300) | [P3][ICT Academy] Replay reset carries unsaved drawing fields into the new attempt | [#301](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/301) |
| [#296](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/296) | [P3][ICT Academy] A conflicting watch timestamp can be marked as a verified lesson video | [#297](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/297) |
| [#294](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/294) | [P3][SEO] Published homepage, Desk and Academy pages omit required Open Graph metadata | [#295](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/295) |
| [#291](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/291) | [P2][Compatibility] Command search fails before fetching on engines without optional AbortSignal helpers | [#292](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/292) |
| [#288](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/288) | [P2][A11y] Trade Journal labels and P&L captions fail theme contrast | [#290](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/290) |
| [#287](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/287) | [P2][A11y] Command palette loses keyboard focus during search retry | [#289](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/289) |
| [#283](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/283) | [P3][Responsive] Reports publisher selector is clipped at 320px | [#286](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/286) |
| [#284](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/284) | [P3][Responsive] Shared header clips theme and workspace controls at mobile breakpoints | [#285](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/285) |
| [#279](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/279) | [P2][UX] Account journal navigation skips the Account view on Browser Back | [#280](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/280) |
| [#281](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/281) | [P3][UX] Account still says Connecting after the workspace has loaded | [#282](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/282) |
| [#275](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/275) | [P3][UI] Futures Desk news panel scrolls sideways for long unbroken text | [#278](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/278) |
| [#276](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/276) | [P3][UI] Reports publisher cards clip long source names | [#277](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/277) |
| [#273](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/273) | [P2][QA] Frontend smoke passes when required Dashboard or Futures Desk assets are missing | [#274](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/274) |
| [#270](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/270) | [P2][Strategy Lab] Malformed quoted CSV values can change candle prices | [#272](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/272) |
| [#269](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/269) | [P2][Strategy Lab] CSV stop override ignores the 100,000-tick limit | [#271](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/271) |
| [#265](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/265) | [P2][Risk] Calculator sizes futures positions when tick size is missing | [#266](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/266) |
| [#264](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/264) | [Medium][Academy] Lesson controller skips quiz data in the generated document head | [#263](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/263) |
| [#262](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/262) | [Medium][Academy] Clean lesson URLs skip guest progress tracking | [#263](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/263) |
| [#260](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/260) | [Low][Build] Missing market registry reports an opaque KeyError | [#261](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/261) |
| [#258](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/issues/258) | [Low][QA] Duplicate shared shell initialization runs one menu action twice | [#259](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/259) |


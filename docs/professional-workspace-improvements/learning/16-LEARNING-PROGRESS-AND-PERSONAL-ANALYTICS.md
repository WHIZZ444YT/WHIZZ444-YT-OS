# 16 · Learning progress and personal analytics

## 1. Document metadata

| Field | Value |
|---|---|
| Repository and baseline | WHIZZ444YT/WHIZZ444-YT-OS · main · `3d21118dd3fa95e82b99d7d40d8d812443813a80` |
| Phase / version / priority | 4 / 1.0 / planned feature |
| Direct prerequisites | 06, 10, 11, 12, 13 |
| Product surface | /academy/ → /academy/progress/ (proposed) |
| Deliverable | Join evidence by content ID, explain each metric, link weak areas to relevant exercises and show the dates of observations. |

## 2. Autonomous agent role

Own learning progress and personal analytics as the product and integration engineer for Finance Intelligence OS.

## 3. Task objective

Join evidence by content ID, explain each metric, link weak areas to relevant exercises and show the dates of observations. Deliver the observable result through /academy/ → /academy/progress/ (proposed).

## 4. Existing repository analysis

paint separates legacy completion from current content; replay decisions carry a revision and visible boundary. Primary source: `assets/academy-learning.js`. The website uses Python generation, static HTML and progressive JavaScript. Review the current default branch before editing generated surfaces.

## 5. Reference HTML extraction

analytics() filters scores below 60 and counts manual done flags. State threshold, numerator, denominator and evidence separately. Reference symbols: `analytics()`, `toggleDone()`. These interaction requirements stand independently of the original reference file.

## 6. Exact feature requirements

Create a complete learning analytics system.

### Learning metrics

- Concepts completed.
- Modules completed.
- Playbooks studied.
- Practice attempts.
- Assignments submitted.
- Assessments attempted.
- Latest quiz score.
- Average quiz score.
- Best quiz score.
- Saved notes.
- Journal entries.
- Active study days.
- Recorded study time.
- Concepts requiring revision.

### Analytics visualizations

- Module progress bars.
- Assessment score trend.
- Learning activity calendar.
- Weekly study activity.
- Topic mastery evidence.
- Practice history.
- Completion breakdown.
- Learning goal progress.
- Weak-concept recommendations.

### Calculation rules

Define exact calculation formulas and data sources for every metric.

Distinguish:

- Not started.
- In progress.
- Studied.
- Practiced.
- Assessed.
- Completed.
- Needs revision.

Do not equate content completion with market proficiency or trading profitability.

Create deterministic recommendations based on available learning evidence. No paid AI API should be required.



## 7. Target UI/UX

| Context | Reading and interaction order |
|---|---|
| Desktop | Date range → counts and denominators → weak concepts and recommended practice. Keep the selected detail adjacent to its controlling list when space permits. |
| Mobile | Stack the same sequence in document order. Put the back action and context before the detail. Reflow controls at 320px and preserve selection across rotation. |

Render one primary action for the current task. Use labeled icons beside compact controls, 16px body text, 16–24px card padding and 8px control spacing. Reuse --os-bg, --os-text, --os-muted and --os-focus; express errors and progress with text plus color. Maintain visible keyboard focus, reduced-motion behavior and a recoverable error state.

## 8. Route mapping

Entry and destination: **/academy/ → /academy/progress/ (proposed)**. An arrow marked proposed identifies a new destination. Existing aliases, fragments, query dispatch and canonical tags follow the current manifest. Resolve catalog placeholders to existing IDs before linking. Add navigation at the closest owning section. For private information, guard reads with the active session even when the HTML shell is public.

## 9. Source file mapping

- `assets/academy-learning.js` — primary inspection and integration point.
- `scripts/build_academy.py` — related implementation or contract to preserve.
- `assets/ict-practice-state.mjs` — related implementation or contract to preserve.


## 10. Frontend implementation specification

Join evidence by content ID, explain each metric, link weak areas to relevant exercises and show the dates of observations. Derive displayed state from the underlying record or request. Announce asynchronous completion in a status region. Render user input as text. Keep descriptive anchors usable when enhancement fails. For data or verification phases, implement only the status and recovery surfaces required by this contract.

## 11. Backend implementation specification

Use the local adapter for newly introduced learning record types until phase 23 connects cloud synchronization. Preserve existing authenticated paths for progress and account records. Never send drafts through the public Worker.

## 12. Database specification

No new database migration belongs to this task. Preserve historical migrations and owner controls. New learning-domain data works locally before the shared cloud rollout. Existing supported account and progress fields continue through their current APIs.

## 13. Data and state contracts

Count distinct eligible lesson IDs; quizzes use graded attempts, average uses explicit denominator, missing score stays null.

Use a versioned record adapter with get/list/save/remove operations, owner scope (guest device or authenticated user UUID), record UUID, schemaVersion=1, revision starting at 1, opId, UTC updatedAt and optional tombstone. New collections start empty. IndexedDB transactions commit the record plus pending mutation together. Reuse the same opId on retry. A stale revision returns conflict and retains both values for review. Never auto-import guest records into an account. Keep guest drafts device-local until an explicit reviewed import. Under the local-only adapter show “Saved on this device”; show “Synced” only after server acknowledgement. Scope all reads and queues to the active principal, clear private in-memory data on logout and prevent late requests from painting the next session. Retain the legacy progress and replay adapters and keys.

| Metric | Calculation over selected owner, time range and content version |
|---|---|
| Concepts and modules complete | Distinct eligible current concept IDs with satisfied required evidence / eligible concepts; a nonempty module completes when every required member qualifies. Show numerator and denominator. |
| Playbooks studied, practice attempts, submissions, assessments | Count distinct playbook IDs with a study event, distinct saved attempt IDs with a decision, distinct assignment IDs with a submitted revision, and distinct submitted assessment attempt IDs respectively. Exclude drafts. |
| Latest, best and average scores | Use graded attempts only. Latest by submittedAt then ID, best maximum percentage, average arithmetic mean of attempt percentages. Disclose attempt count. No attempts → unavailable. |
| Notes, reflections, active days and time | Count distinct nondeleted record IDs by kind; active days are distinct learner-local dates with saved learning activity. Sum explicit nonoverlapping active intervals clipped to the selected period. Exclude idle or hidden time; untracked time is unknown. |
| Trends, calendar and goals | Group the same events by learner-local date/week. Goal progress = eligible count / positive target. Keep raw count even when the visual bar caps at 100%. |
| Topic review and state | Display studied, practiced and assessed as independent evidence flags. Not started has no event; in progress has activity and unmet required evidence. Recompute needs-revision from latest graded evidence below the configured, displayed threshold or a changed content version. Prioritize required prerequisites, then oldest review date, then stable ID. |

A module with one of two required concepts completed reads 1/2. Retakes at 80% and 40% produce latest 40%, best 80%, mean 60%. An ungraded reflection changes none of those values.

## 14. Integration instructions

Start from /academy/ → /academy/progress/ (proposed). paint separates legacy completion from current content; replay decisions carry a revision and visible boundary. Verify prerequisites 06, 10, 11, 12, 13 from merged behavior on the base branch. Use the verified source owners above and leave unrelated feature contracts to their assigned phase.

Only expose linked destinations and evidence types that exist at this phase. Register later features when their owning phase ships. A missing future feature must not produce a dead link or a zero-valued personal metric.

## 15. Step-by-step implementation

1. Check out the latest default branch, record its SHA and reproduce the current journey at the entry point. Capture IDs, URLs, visible actions and existing saved state.
2. Inspect `assets/academy-learning.js`, `scripts/build_academy.py`, `assets/ict-practice-state.mjs`. Confirm applicable dependencies and branch from the verified base.
3. Establish the contract in section 13 and write a focused regression for this condition: With two eligible lessons and one evidenced completion show 1/2; with zero graded attempts display unavailable, including after filtering.
4. Join evidence by content ID, explain each metric, link weak areas to relevant exercises and show the dates of observations.
5. Integrate the actual data path, navigation, responsive layout and failure recovery. Exercise keyboard, narrow viewport and reload.
6. Run section 18 and compare preservation baselines. Repair regressions, update the relevant documentation and submit one focused PR.

## 16. Security and privacy

Scope persisted drafts to their principal. Validate decoded data before use, sanitize exports and never include private content in public indexes, logs or shared caches. Use disposable fixtures for testing.

## 17. Performance

Load detail and history on selection; page long histories and debounce draft writes while flushing before navigation. Avoid duplicate fetches and remove listeners or timers when leaving a view. Disclose field-measurement gaps separately from laboratory evidence.

## 18. Testing commands

From the repository root on the CI Linux runtime:

```sh
npm ci
python3 scripts/build_site.py
python3 -m unittest discover -s tests -v
node --test tests/*.mjs
python3 scripts/validate.py
python3 scripts/audit_internal_links.py
```





## 19. Acceptance criteria

- With two eligible lessons and one evidenced completion show 1/2; with zero graded attempts display unavailable, including after filtering.
- From /academy/ → /academy/progress/ (proposed), exercise every requirement in section 6. Record one expected and observed result per requirement, including missing input or unavailable data.
- Verify a 320px phone viewport and a desktop viewport, keyboard-only interaction, reload and back navigation. Capture the applicable evidence with route and commit.
- The phase passes when its specific checks and applicable CI jobs pass and the preservation comparison has no unexplained differences.

## 20. Preservation requirements

Preserve stable concept, playbook, exercise and tutorial IDs; exact video URLs, timestamps, source attribution and deep links; versioned progress, journal, notes and watchlists; existing trade/risk calculations and public provider behavior. Compare both cutover modes where a route is affected. paint separates legacy completion from current content; replay decisions carry a revision and visible boundary.

## 21. Rollback and recovery

Revert the scoped application commit or restore its previous static artifact. Preserve persisted records and legacy readers; retain backups and pending writes. Disable any incompatible new writer, restore access through the prior reader and test the entry point before re-enabling writes. For database changes, retain owner protections and use additive forward repair.

## 22. Completion report

Return base and head SHA, changed paths, entry point, before/after behavior, test commands and exit codes, evidence, preservation differences, unresolved limitations, rollback action and PR URL. Mark untested environments explicitly.

## 23. Embedded autonomous execution prompt

> Work as the implementation owner for WHIZZ444YT/WHIZZ444-YT-OS, task 16, Learning progress and personal analytics. Read this supplied document in full. Check the latest default branch and dependencies 06, 10, 11, 12, 13. Inspect assets/academy-learning.js scripts/build_academy.py assets/ict-practice-state.mjs, reuse existing behavior and create a dedicated branch. Join evidence by content ID, explain each metric, link weak areas to relevant exercises and show the dates of observations. Implement sections 6–17, including accessible layouts, persistence, offline and error behavior where specified. Verify from /academy/ → /academy/progress/ (proposed). Required regression: With two eligible lessons and one evidenced completion show 1/2; with zero graded attempts display unavailable, including after filtering. Preserve educational material, routes, financial calculations and private records. Run the specified tests, resolve defects, audit the diff, update documentation and report evidence. Commit, push and open one focused PR against the default branch for manual merge. Use a closing keyword only for a matching issue fully resolved. If a prerequisite blocks verified behavior, record the specific gap. Deliver working behavior and truthful status for every action.

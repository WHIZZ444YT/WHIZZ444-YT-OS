# Academy learning analytics

Open **View learning progress** from the Academy dashboard. The personal view at `/academy/progress/` uses inclusive dates in the device time zone. The roadmap goals show the current day and Monday-based week independently of the date filter.

| Evidence | Handling |
| --- | --- |
| Lesson and module completion | The current version of a canonical lesson must have recorded completion. Modules require every eligible concept in the track. Lesson progress is a current snapshot, so the date filter uses the saved update date. |
| Assessments | Submitted attempts remain counted, including manual review and older rubrics. Latest, best and average scores use graded attempts on the current rubric. Latest uses submission time and then attempt ID. The average displays its denominator. |
| Topic review | The latest available current evidence can include lesson quick checks or item-level scores from graded assessments. Below 60% or an outdated version prompts a review link to the relevant lesson practice. Required prerequisites appear first, followed by oldest review date and stable ID. |
| Practice, work and activity | Replay counts use distinct attempts with dated decisions attributable to the current owner. Existing replay history remains readable in the lab. Playbooks and assignment briefs count once each. Notes use their latest saved date. Journal reflections use their stated study date. |
| Study timer | Start the timer inside a canonical lesson's practice section. The timer saves on Stop, loss of page focus or visibility, and after 60 seconds without input. The idle policy uses the last pointer, key or scroll activity. Range totals clip saved intervals and count overlapping time once. Dates without interval evidence show the metric as unavailable. |

Existing authenticated lesson progress still uses the current account API. The timer, assessments, assignments, notebook, reflections and goals use the device learning adapter. The analytics view checks the active owner before rendering and clears its private content when the session changes. There is no new migration or cloud writer in this phase.

Verify an incomplete two-concept module at 1/2, a filtered range without graded attempts, 80% and 40% retakes, revision links, and a recorded timer. Exercise the Academy entry, Back, reload, keyboard input, narrow and desktop widths, and a rejected session in both build modes.

Rollback by reverting the application commit or restoring the preceding static build. Retain the device learning database and legacy replay records so existing readers can continue to use them.

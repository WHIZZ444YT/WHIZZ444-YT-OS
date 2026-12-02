# Academy learning dashboard

Base `a5e302f02d977496d465d7eb20466860869aaed9` includes phases 04 and 05. On `/academy/`, the resume action comes before curriculum progress and recent work. The public catalog supplies stable concept IDs and versions. Current-version completions count toward curriculum modules. A fresh learner starts with the first available concept, a valid resume pointer opens its lesson, and an all-complete state links back to curriculum review.

Device records use owner-scoped IndexedDB transactions with a mutation receipt, revision checks and retained conflict values. Guest lesson visits and new progress are captured locally. The prior device-wide progress map stays in place for existing lesson readers. It has no reliable owner attribution and is therefore excluded from dashboard totals. Signed-in dashboard progress comes from the existing lesson-progress API after user verification. Expired or unavailable sessions show a retry state. The public shell contains only curriculum data.

| Evidence | Coverage |
|---|---|
| Continue, resume and recommendation | Public curriculum and saved pointer |
| Concepts and modules | Matching-version completion records |
| Recent work, quiz and revision | Actual dated progress and answered quizzes |
| Quick access | Existing Academy navigation and catalog |
| Notes, bookmarks, assignments, goals, enrollment management and calendar | Reserved for their owning phases. The dashboard omits these modules until their records and routes exist. |
| Study time, hosted authentication and field timing | Unverified. No estimated study-time metric is shown. |

Run both cutover builds, Python and Node suites, validation, links and Chromium. The new browser check exercises phone and desktop, keyboard navigation, Back and reload. The Node check verifies the all-complete fallback and stale IDs. Roll back by reverting the application changes while retaining the local record database and existing legacy storage.

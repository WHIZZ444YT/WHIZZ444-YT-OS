# Academy resource library

Phase 15 extends the Academy catalogue with a searchable resource shelf. Open
`/academy/podcasts/`, `/academy/mentors/`, or
`/ict-lab/resources/#resource-library`. The last URL retains the existing
redirect to `/academy/videos/`, including search parameters and fragments.

| Requirement | Expected | Observed in the implementation |
|---|---|---|
| Categories | Official, concept, playbook, Entry Model, chart practice, podcast, mentor and documentation. | Categories come from the existing Lab, Academy and editorial placements. Discovery and personal collections have separate filters. |
| Title, description, creator and attribution | Present the source and its placement. | Cards reuse recorded titles, uploaders and description, with a visible evidence and availability label. Unconfirmed creator fields remain explicit. |
| Difficulty, verified date, duration and timestamp | Show supplied values and identify missing metadata. | Cards show a source check date, duration and difficulty where recorded. They preserve the exact chapter URL and show a readable offset. |
| Open and related lesson | Keep source links usable without enhancement. | Cards render ordinary anchors and follow existing lesson identifiers. Missing URLs have an unavailable label and no source action. |
| Discovery | Search separately from direct media. | Discovery cards sit in their own section and their action is labelled Search YouTube. Existing video detail links and predecessor placements remain available. |
| Search and filters | Search by title or text, then narrow by creator, type or podcast format. | Controls use route-specific query parameters, so selections survive reload and Back. No-results feedback uses a status region. |
| Bookmark and recent resources | Keep personal collections local and separated by owner. | The shared IndexedDB adapter records bookmarks and source opens. Saved and recent collections are paged. Retries reuse operation IDs and stale revisions require a choice. |

Phase 08 and 09 are covered by [PR #229](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/229)
and [PR #230](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/230).
Base commit is `0fce7b7a3a9a206a98276aa96ab6904b75e759d3`.

Run the existing build, Python and Node suites, structural validation, link audit,
exact watch URL check and Chromium regression. The browser regression covers
320px and desktop, exact creator/type filtering, keyboard bookmarking, reload,
Back, and mentor and podcast entry points. Hosted sign-in, cold offline navigation
and field performance require separate evidence. The page can save locally once
loaded; sign-in verification relies on the existing account connection.

Rollback by reverting the scoped application commit or restoring the previous
public artifact. Retain the device learning database and pending writes.

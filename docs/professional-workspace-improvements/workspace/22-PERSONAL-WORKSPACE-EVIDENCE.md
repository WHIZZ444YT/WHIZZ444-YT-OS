# Task 22 personal workspace evidence

Base commit `05a9fa41b7e28c425a57ea0adc15a9aac768c55c` includes Tasks 06, 10 and 21. The entry points are **Account → Overview** and **Account → Watchlists → Private bookmarks**.

| Requirement | Expected result and evidence |
|---|---|
| Continue learning | The primary action opens the signed-in owner's saved lesson. The browser fixture stores IFVG as the owner's resume destination and checks the exact link. An account without a resume pointer can open a recent registered lesson or browse Academy. |
| Recent lessons | Use the verified cloud progress query and link only registered lesson slugs. Unknown rows are excluded and a failed query shows an unavailable state. |
| Recent notes | Show titles for the signed-in owner's non-archived notebook records. The browser fixture checks that the owner title appears and a guest title stays out of the account view. |
| Recent learning journal and trades | Link into the existing entity views using an owner-visible ID. The browser fixture opens a pinned trade, then returns to Watchlists with browser Back. Removing the pin issues no trade write. |
| Saved playbooks, favorite concepts and saved videos | Combine existing playbook and library bookmarks with explicitly pinned public destinations in the appropriate widgets. Bookmarked videos point to the exact resource card through its public catalog key. Pins are private records even when their targets are public. |
| Watchlists and recent research | Show the owner's existing account records and route to the corresponding private view. Empty groups display their empty state. |
| Pending assignments | Link to saved, nonempty assignment drafts without a prior submission. The model regression verifies that a recorded submission removes its draft from the pending widget. |
| Assessment history and practice | Show scored assessment attempts and dated practice evidence from the existing record types. Keep unknown values out of the displays. |
| Learning goals and preferences | Show explicitly saved daily and weekly learning goals and the account timezone and theme. Layout visibility and order belong to the device workspace. |
| Quick actions | Link to the existing notebook, learning journal, trade editor, Academy, practice, assessments, charts, Risk calculator and private bookmarks. The new-draft links open an empty editor and never auto-save. |
| Private bookmark identity and ordering | Repeating a pin leaves one entry. Keyboard moves persist across reload. The browser fixture checks a 320px viewport, keyboard movement, reload, stale-session sign-out and private label removal. |

Changes use the existing owner-scoped IndexedDB adapter. Each mutation carries its revision and operation ID. A transport retry reuses that ID, and a stale revision offers an explicit resolution. Typed learning records and cloud watchlists or trades remain with their current writers. Each dashboard preview is limited to five items and links to the full owning view.

Device state is available after Account verifies its user. Hosted sign-in, cross-device synchronization and screen-reader speech require separate acceptance. Roll back by reverting the application commit and retaining the owner-scoped workspace record, source records and pending operations.

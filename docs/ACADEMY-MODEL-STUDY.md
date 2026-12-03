# Academy playbooks and Entry Models

Phase 14 builds on the merged [learning roadmap](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/228)
and [canonical lesson workspace](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/229).
The reviewed base was `433316bd3f945a5d09617f9de36edf5e041d2eb6`.

| Check | Expected | Observed |
|---|---|---|
| Names, identities, prerequisites and overview | The ten Lab playbooks and eight Entry Models keep their distinct IDs and lesson routes. | The generated playbooks use the catalog titles, IDs and summaries. The Entry Models use the Academy definitions, named prerequisite lessons and ID-based crosswalk. |
| Market, timeframe, liquidity and session context | A learner can tell what context to record before testing a setup. | The original Lab market, timeframe, rule and session labels are visible. Entry Models show the Academy timeframe contexts and how to record an available liquidity objective and study window. |
| Sequence, checklist, invalidation and mistakes | Rules and disqualifiers are visible before chart practice. | The generated sections contain the ordered setup, model-specific Lab disqualifiers or Academy invalidation rules, and the existing catalog mistake examples. An empty record has no completed checks. |
| Directional example, worked chart and risk | Identify a hypothetical study, its invalidation and costs. | Three Lab illustrations are labeled synthetic. An exact worked chart unavailable state retains the annotated scenario, verified catalog text and relevant source links. Directional examples preserve the Buy and Sell Models as separate studies. |
| Tutorial, related concepts and practice | Use intact lesson, source and practice destinations. | The generated pages retain Academy model URLs and Lab aliases. Reciprocal links use IDs from `PUBLIC_MODELS`; the selected replay route is the Structure practice exercise. |
| Personal notes, bookmark and revision history | Saving records the checklist, study purpose and notes locally, with older versions available. | The workspace uses the shared IndexedDB owner adapter and offers paged revisions. Pending writes retain their operation ID on retry. A competing save shows the stored revision alongside the draft. |
| Private records | Guest and verified account scopes are separate. | The study record reads the active session before opening storage. Source pages and catalog indexes are public and contain no personal record data. |

Open `/academy/playbooks/` or `/entry-models/`, then open a model and expand **Personal notes, bookmark and revision history**. The saved purpose is educational or research context. A check records a learner observation. The record does not establish objective completion or trading performance.

The study uses the `model-study` collection in the existing device database. Opening a study form loads its record and newest five revisions. The tab keeps unsaved text while navigating or reloading, and **Save study record** adds a revision to durable storage. Signed-in reads require a verified session. Cloud sync is assigned to Phase 23.

Rollback by reverting the application commit or restoring the previous static artifact while retaining the device database and pending writes.

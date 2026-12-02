# Academy learning roadmap

Base `1d2379f02866844547554d5554fb8a2a8e3a44b9` includes Phase 06. Open Learning roadmap from `/academy/` or use `/academy/roadmap/` with a path fragment such as `#chart-practice`.

| Requirement | Evidence |
|---|---|
| Preserve curriculum inventory | The roadmap references the existing Academy tracks and Lab modules. The generator still validates 56 concepts, 10 modules, 10 playbooks, six practice modules, ten mentors, nine full podcasts and two clips. It validates every roadmap destination against an emitted file. |
| Eight flexible paths | The ordered path selector uses stable fragments. Each path shows its level, module summary, ordered items and recommended prerequisites. Their destinations are usable with JavaScript disabled. |
| Progression and prerequisites | Build validation reports missing path and content references and emits the complete cycle path. Prerequisites are recommendations, so all paths remain open. |
| Position and completion | Required items are Academy lessons and tutorials with versioned evidence. Lab concepts, practice modules and playbooks remain available as optional resources. Earlier-version completions are labeled separately, and reordering leaves completion attached to the stable ID. |
| Next and previous lessons | Each item links to the neighboring published lesson when one exists. The primary action opens the current required item or reviews a complete path. |
| Self-paced study and optional 30 days | The plan assigns all 30 days to eight focus blocks. Learners can carry unfinished work forward. Tutorial durations are labeled as catalog estimates. |
| Daily and weekly goals | Saving valid activity targets writes an owner-scoped IndexedDB record. The visible confirmation says Saved on this device. |
| Revision schedule | Review prompts cover the next day, the next week and the end of the month. |

The public HTML shows progress as unavailable until the guest store or verified account finishes loading. Existing cloud progress is read through the same account path as the dashboard. New goals stay device-local. Legacy keys and catalog files are preserved. Hosted sign-in, offline reload and field performance require separate evidence.

For rollback, revert this change or restore its previous static artifact. Keep earlier progress and the local learning database.

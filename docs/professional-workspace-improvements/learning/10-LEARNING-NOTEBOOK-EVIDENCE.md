# Academy knowledge notebook

Base `6d2bd4c58ca3282db8fbcdf065aa06823a1aaba2` includes the lesson workspace and video checkpoints. Open the notebook from a canonical lesson's Notes and drafts section. The notebook also opens directly at `/academy/notes/`.

| Requirement | Implementation and evidence |
|---|---|
| Multiple notes and lesson return | Each note has its own UUID. The lesson link applies a lesson filter and seeds new notes with that context. The editor links back to the actual lesson or selected resource. |
| Title, text and formatting | The editor stores Markdown as plain text. Preview supports headings, paragraphs, bullets, ordered lists, checklists, emphasis and code. Raw HTML remains text. Links accept rooted internal paths and HTTPS. |
| Tags, search, topic and filters | The notebook searches titles, body and tags. Topic, lesson, favorites and archive filters can be combined. Lists display 25 results at a time. |
| References | Notes can link to concepts, Entry Models, playbooks, videos, practice and assessments. Video references use the catalog URL and optional learner-entered seconds. Market research links to Account and keeps research records in their existing store. |
| Screenshot | The device note can hold an explicitly selected PNG, JPEG or WebP chart screenshot up to 384 KB. No screenshot is uploaded. |
| Save and recovery | The editor stages drafts by verified owner in the current tab and debounces device writes by 500 ms. Blur and panel changes flush pending edits. Failed writes retain the editor text and provide copy and retry actions. On reopening, the draft is shown before a newer revision can replace it. The shared store retains conflicts. |
| Edit timestamp and organization | An acknowledged device save displays the time of the last edit. Pin, favorite and archive are independent. Delete requires confirmation and records a tombstone for a saved note. |
| Export | Export the selected note or notebook as JSON, including local screenshot references and unsaved drafts available to the active owner. |
| Earlier notes | Phase 08's single draft remains available in the lesson. A learner can explicitly append its note text into a new or existing notebook note. The notebook keeps multiple independent study notes. |

There is no cloud note synchronization or new migration. Hosted authentication and field performance require separate evidence. If both browser storage mechanisms are denied, keep the editor open and copy or export the draft. Revert the PR or restore the previous static artifact to roll back. Keep the learning database and the legacy lesson and research records.

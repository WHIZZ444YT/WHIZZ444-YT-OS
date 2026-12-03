# Academy learning journal

Base `928ea90abaffefec235d501d13a42a3ab7003710` includes phases 08 and 10. The Learning journal link on `/academy/` opens the noindex shell at `/academy/journal/`.

| Requirement | Observable outcome |
|---|---|
| Daily, weekly and monthly reflections | Use the entry type selector. Each reflection gets a UUID, including multiple entries on one study date. |
| Structured reflection | Capture the learning session, concept, objective, takeaway, market observations, mistakes, difficult concepts, questions, application, optional confidence from 1 to 5, next study goal, references and tags. |
| Dates, calendar and reviews | Date defaults use the chosen IANA zone. The stored study date stays a local date and edits retain UTC instants. The calendar describes daily counts and filters the timeline. Weekly and monthly review counts exclude archived entries. |
| Timeline, search and filters | Timeline sorts descending by study date then edit time. Text and tags are searchable. Concept, date range and archive filters can be combined. Results display in groups of 30. |
| Edit and archive | Each entry opens independently. Archiving keeps the content and removes it from active counts. Archived entries remain accessible via the archive filter. |
| Related material | Lesson references resolve against the canonical lesson catalog. Optional attempt identifiers remain editable. Existing legacy replay attempts have no verified owner namespace, so those references remain unavailable here and link to the practice area. |
| Private drafts and export | Draft text is staged under the active principal and debounced to IndexedDB. Failed writes keep the editor available. A stale revision exposes the saved version for review. JSON export includes the active learner's reflections and recoverable drafts. |
| Trading Journal separation | The authenticated browser fixture creates and reloads two same-day reflections and confirms the Account trade table remains at two trades and net realized P&L at USD 60. |

Phase 23 owns private cloud synchronization. Phase 11 adds no database migration or trade write path. Keep the current tab open and use export or copy if both browser storage mechanisms are denied. Hosted sign-in, cold offline load and field performance require separate evidence. Revert the PR or restore the previous static artifact for rollback while retaining the device database and legacy records.

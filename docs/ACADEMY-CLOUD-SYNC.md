# Private Academy cloud synchronization

Base `573462a85e1508de67e36a696342e687725e49ec`. Phases 10, 11, 12, 13,
17, 21 and 22 are present on the base.

| Storage domain | Destination and behavior |
|---|---|
| Lesson completion and legacy lesson quiz state | Existing `lesson_progress`, versioning and existing sync adapter. |
| Trading journal and exchange research | Existing `journal_trades`, `research_notes`, version filters and exports. |
| Watchlists, alerts and account preferences | Existing owner-scoped tables and relationships. |
| Learning notes, lesson drafts, reflections and checkpoints | `learning_records`, typed payload with stable local UUIDs and content identifiers. |
| Graded attempts, assignment revisions, practice and scenarios | The same record table with insert-once submitted assessment and assignment data, and submitted practice protection. Draft and review types have separate local identities. |
| Goals, learning activity, resources and personal workspace | The same record table, preserving existing goals, device activity, resource bookmarks and workspace settings. |
| Guest and legacy replay records | Guest remains device-local. Legacy replay and progress keys are preserved. |

The staging catalog was examined read-only. Its migration ledger contains a
consolidated baseline and five supplemental migrations. RLS was enabled on its
26 public tables. Neither learning sync table was present. No hosted migration
is required to review the PR.

## SQL contract

`learning_records` uses the composite key `(user_id,id)`. Both columns are UUIDs
and the owner references Auth with cascade on deletion. The table stores bounded
JSONB payload, optional text content ID, schema version, revision, UTC update
timestamp, last operation UUID and a nullable tombstone timestamp. Indexes
support owner/type history, content queries, keyset paging and canonical
resource bookmarks. Static content IDs have no database foreign key.

`learning_mutations` uses `(user_id,op_id)` as its primary key and a composite
foreign key to the owner and learning record. It stores the request digest,
record UUID, acknowledged revision and server timestamp. Receipts are retained
for the lifetime of the account so existing offline retries never expire.
Receipts contain no user payload.

Authenticated clients can read their own rows through RLS. The transactional
RPC derives identity from Auth, checks payload shape and rejects credential
fields and attachment bytes. It grants no client table DML. A per-owner
transaction lock serializes compare-and-set and receipt creation, including
simultaneous first inserts. The same request and operation ID return the exact
original acknowledgement. A different request with that operation ID fails.
Deleting the Auth owner cascades to records and receipts. Tombstones propagate
individual deletions to other devices.

## Frontend and rollout

After the migration and staging sign-off, set `PUBLIC_LEARNING_CLOUD_SYNC=1`
for the intended frontend environment. Open **Academy cloud sync** from
`/account/` or the Academy editors. The panel shows the authentication,
offline, queued, conflict, unavailable and acknowledged states. Records from
another device become available to an already open editor on reload. Existing
signed-in local receipts can sync under that same owner. Guest records never
enter the cloud queue.

Conflicts leave both versions available in the panel. Replacing a cloud draft
requires an explicit choice; protected submissions cannot be rewritten.
A failed or expired session retains pending changes. Sync refreshes a rejected
session once; when that fails the learner can sign in again. The writer uses
the publishable key and the verified owner session.

Rollback by clearing the frontend flag and restoring the previous frontend
artifact if needed. Preserve IndexedDB, receipts, tombstones and owner policies.
Fix database issues with an additive migration before re-enabling sync.

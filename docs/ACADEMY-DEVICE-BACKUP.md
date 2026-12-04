# Academy device backup and offline recovery

Phase 24 extends the merged [Phase 23 device and cloud adapter](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/pull/245)
at base `462eee98555229fe13f32d334e02ef5091c77824`.

Open **Device backup and offline settings** from `/account/` or `/academy/`.
The Settings route is `/academy/settings/`. Public HTML contains no private
records. The browser verifies an authenticated owner before opening that
owner's records. A guest uses the existing guest scope. A cold offline
session can use guest storage, while an account with an unverified session
must reconnect. An already verified and loaded editor can keep device work
during disconnection.

| Requirement | Expected and observed check |
|---|---|
| Versioned local storage and guest learning | The shared IndexedDB v1 records and owner keys remain. Chromium opened the guest profile offline and found the restored record in the offline Notebook. |
| Browser drafts and unsaved notes | Existing editor draft recovery remains intact. Settings links to Notebook and explains that an unsaved tab draft must be saved before device export. |
| Offline progress and sync queue | Local lesson progress retains its existing writer. Settings reports pending operations separately from acknowledged cloud sync. The public settings and notebook shells can load after an online service worker install. |
| Retry and cloud state | The existing cloud panel displays offline, pending, acknowledged and failed states. Transient failures use capped exponential backoff with jitter. Authentication failures pause and conflicts remain for review. |
| Corrupt input and quota | A malformed backup makes zero writes. Storage failures surface errors, including quota exhaustion. An injected failure during the second insert proved that the confirmation transaction wrote no partial records. A retry kept the original pending operation IDs. |
| Legacy data | Existing local keys, practice journal migration and versioned restore remain available through the legacy journal. Device backup does not reinterpret or overwrite legacy storage. |
| JSON, CSV and Markdown exports | JSON preserves record identity, note content and supported local screenshots. CSV formula controls are neutralized. Markdown presents user-provided text in an indented code block. |
| Validation and duplicate detection | Format, version, size, scope, known record types, IDs, revision and related assignment identity are checked. Future versions and different owners fail before writes. |
| Preview and confirmation | Chromium showed counts before touching storage, required keyboard confirmation, preserved both conflict variants, and recovered an undo across reload. |
| Restore verification | Only new records are inserted. Verification reads back those records, then releases the prior snapshot and makes eligible imported operation IDs available to sync. Identical records are skipped and same-ID conflicts preserve the local copy. |
| Shared devices and caching | The backup import rejected a different owner. The service worker cache contained neither the Account page nor API paths. |

The format `finance-os-academy-device` v1 contains an owner scope, export time,
entity counts, typed records and eligible pending operations. The input limit is
8 MB with at most 3,000 records and 3,000 pending operations. Backup files
contain personal learning data in plain JSON, CSV, or Markdown.

Before confirmation there are no writes. Confirmation checks the preview
against current storage inside a single IndexedDB transaction. The previous
snapshot and staged conflict variants live under reserved owner-scoped keys in
the existing recovery store. Until verification, staged additions are protected
from edits and cloud refresh. Undo removes the staged additions only. Reviewed
conflicts remain downloadable as both versions. Existing guest records never
move to a signed-in scope automatically. The consolidated backup covers saved
Academy device records. The Account and legacy practice exports remain the
normal paths for cloud trading records and legacy journal entries.

The required build, Python and Node suites, structural checks, link audit,
disposable PostgreSQL migration contracts and Chromium all use the repository
CI workflows. Hosted sign-in, physical storage exhaustion and field
performance are separate verification environments.

Five local Chromium reloads with external requests stubbed gave these median
DOM-ready times. Settings is a new route.

| Existing route | 320px base → candidate | 1440px base → candidate |
|---|---:|---:|
| `/account/` | 76.4 → 65.2 ms | 85.2 → 74.8 ms |
| `/academy/notes/` | 53.4 → 61.0 ms | 58.5 → 66.1 ms |

Rollback by reverting the scoped application commit or restoring the previous
static artifact and service worker. Keep the existing IndexedDB data, pending
operations, and any downloaded backups. The prior adapter ignores the reserved
backup keys, so returning to this version can resume an unverified restore.

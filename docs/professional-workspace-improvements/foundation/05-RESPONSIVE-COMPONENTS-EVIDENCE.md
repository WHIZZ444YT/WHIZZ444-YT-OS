# Responsive components evidence

Base `7247b84e920c5dcded53a89ee8609c4d1650fc94` includes merged phases 02–04. This phase pilots shared patterns on Markets and the Account trade journal.

| Pattern | Contract and pilot |
|---|---|
| Metric, feature, learning, video, progress and resource cards | Preserve heading and link order, share surface and spacing, and wrap long content. Markets pilots the shared container. |
| Charts and video | Provide a labeled responsive container and retain source text and keyboard controls. Hosted playback is untested. |
| Table and pagination | Use a named, focusable scrolling region with headers and tabular numerals. Provide explicit page controls for paginated data. Trade ledger is the pilot. |
| Search, dropdowns, tabs and breadcrumbs | Keep native labels, selection and meaningful URLs. Markets filters retain their matching rules. |
| Tooltips, dialogs, drawers and confirmations | Keep essential text visible, name dialogs, focus the safe action and restore focus on dismissal. Trade confirmation rechecks ownership after closing. |
| Forms, checklists and progress bars | Retain values on invalid input. Associate feedback with the failing field and label completion. Trade journal is the form pilot. |
| Notifications, indicators, skeletons and empty/error/offline states | Use text and a named status region. Distinguish stale, empty and unavailable results. Existing provider and offline contracts are retained. |

The Account Chromium regression checks all nine widths, the 320px ledger scroll region and wrapping, keyboard Escape and focus restoration, and retained invalid quantity. Hosted private sign-in, field timing, and later component consumers remain untested. Rollback is a revert or restoration of the preceding static artifact.

# ICT Lab implementation specification

## Integration
Expose Learn, Playbooks, Practice, Podcasts and Mentors through the existing responsive futures shell. Keep all 82 Academy lesson routes, nine tutorial routes, ten learning tracks and existing entry-model links. Cross-reference matching Academy lessons. Generate counts from catalog records. Use semantic navigation, visible focus, direct lesson URLs, searchable aliases and browser history.

## Content
Preserve C01–C50 and P01–P09. Add Seek & Destroy and next-day bias to module 8, propulsion blocks to module 5, CBDR and the 08:30 New York open to module 6, and deviation projections to module 7. Add P10 One Shot One Kill. Maintain ten modules, 56 concepts, ten playbooks, six practice modules, ten mentors, nine full interviews and two clips.
Show definition and observable conditions before ranked YouTube links. Include a labeled valid example, invalid look-alike, practice question and related concepts. Each chart identifies instrument, sample, timeframe, session, timezone and source. Tag original ICT, creator interpretation and lab adaptation. C34 needs worked daily, weekly and monthly opens; its video covers daily references only. C55 needs separate source and midnight-anchored rules.
Playbooks include market, timeframe, prerequisites, entry, invalidation, objective, skip conditions, expiration and valid, invalid and no-trade examples.

## Practice
11 annotation with answer reveal; 12 session planner with date-aware New York and Kolkata times; 13 blind replay with decisions persisted before advancing and confirmed pivots delayed until known; 14 backtesting with costs, fills and separate evaluation samples; 15 contract-aware NQ/MNQ/ES/MES risk sizing; 16 journal with one primary playbook, secondary tags, separate adherence, decision quality and outcome including skip days. Reuse Strategy Lab, Risk and existing journal storage. Identify educational samples and respect existing data entitlement gates.

## Sources and release
Deduplicate video identity by YouTube ID. Keep distinct watch URLs and timestamp offsets on each lesson, playbook or podcast reference, and attach rank, chapter, purpose and coverage to those references. Record actual published title, uploader, language, source role, last check and availability. Preserve written lessons if playback fails. Link podcasts to chapters and lessons. Validate every internal path, external target and timestamp. Verify keyboard, narrow and wide layouts, search, back navigation and deployed deep links. Report outstanding source gaps by lesson ID.

## Catalog and media verification

Use the [canonical Lab catalog](../../ict-lab/catalog.json), [Academy crosswalk](../futures-market-improvements/04-academy-and-entry-model-crosswalk.md) and [video gap register](../futures-market-improvements/12-ict-video-gap-register-and-public-ux.md). At the 1 December 2026 source review the catalog contains 10 modules, 56 concepts, 10 playbooks, 6 practice records, 10 mentors, 11 podcast records, 13 Charter entries and 100 library records. These are source counts, not proof of playback or verified teaching coverage; regenerate displayed counts from the relevant records.

Run `python3 scripts/check_ict_watch_urls.py` from the repository root to check preservation of all 100 supplied exact watch URL variants and offsets. This does not test live playback, geographic availability, embed permissions or chapter accuracy. Record those separately by lesson ID. Never expose the future outcome of a blind practice fixture before the decision is saved; use independent worked examples or defer the reveal. Preserve stable concept/playbook IDs and legacy bookmarks when editing documentation.

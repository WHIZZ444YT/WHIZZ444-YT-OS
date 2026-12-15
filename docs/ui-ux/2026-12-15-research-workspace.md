# Research workspace review · 15 December 2026

Source baseline 33b700e, public site footer v1.1.0. The footer does not identify a deployment SHA.
Production checks below are desktop DOM and computed-style smoke checks before changes. They do not establish visual acceptance of the candidate.

| Public routes | Count | Baseline observation and candidate check |
| --- | ---: | --- |
| /, /search/ | 2 | Check priority markets, shortcuts, search and the lower research row with both unavailable and populated data. |
| /academy/, /entry-models/ | 2 | Academy extended over 9,000 CSS px. Check module links with filters and compact resource labels. |
| /futures-intelligence/, /markets/, /charts/, /contract-specs/ | 4 | Verify context width, reference links, chart controls and family selection. Check hidden families leave the jump list. |
| /news/, /research/reports/ | 2 | Header showed not yet fetched despite a dated unavailable result. Check retained data after retry and directory before the filing pilot. |
| /macro/, /macro/energy/, /macro/global/ | 3 | Inspect provider notes and labels with missing metrics. No changes to coverage or permissions. |
| /research/positioning/, /volume-open-interest/ | 2 | Check table scrolling, source notes and independent status labels. |
| /data-health/, /data-health/integrations/ | 2 | Distinguish gateway reachability from dataset availability. No provider setup changes. |
| /sessions/, /strategy-lab/, /risk/ | 3 | Check section links after event loading, strategy hints and four risk groups including cost evidence. |
| /ict-lab/practice/16/, /account/ | 2 | Check help disclosure and guest storage wording without entering credentials. |
| /academy/ children journal, progress, notes, assignments, roadmap, playbooks, practice, podcasts, mentors, videos | 10 | Check sync recovery and navigation. Roadmap and videos exceeded 21,000 and 13,000 CSS px respectively. |
| /status/, /docs/ | 2 | Inspect status definitions and card actions. |

## Findings and checks

- UX-01 to UX-03 (high) cover the overview grid, type hierarchy and narrow contract context. Preserve existing source links and real unavailable states.
- UX-04 (high) uses one response for header and results. Run `node --test tests/news_summary.test.mjs` for unavailable, duplicate, late, denied and rate-limited responses. Both tests passed locally.
- UX-05 to UX-07 (medium) cover risk groups, long-page navigation and guest recovery. Python compilation and JavaScript syntax checks passed on changed sources.
- UX-08 (medium) retains the public Futures Intelligence OS name. A product rename is outside this change.

## Preview evidence

On the first two revisions, 34/34 routes were checked for horizontal overflow at 320 and 1440 CSS px. Strategy Lab showed a transient 6 px difference on navigation at 320 and passed after load. Overview, Specs, News, Risk, Strategy Lab, Academy, Sessions and Account also passed at 360, 390, 768, 1024 and 1280. The Gold filter reduced the contract index from 15 links to one. Context used all 438 px of the measured grid. The News summary matched the unavailable gateway state. Both themes were sampled on Overview. This prompted a final adjustment moving funding beside the shorter data-source column, increasing strategy hint sizes and supporting the two Playbook sections.

Baseline smoke coverage was 22/22 sidebar destinations plus 12 additional destinations. No authenticated records, real devices or exhaustive nested-route checks were exercised. Verify candidate layouts in both themes, keyboard navigation, zoom, narrow widths and real provider states before rollout. Use repository CI for full build, tests, link and release checks. Revert the PR to roll back. There is no schema change.

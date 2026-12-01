# Documentation audit baseline

**Date:** 1 December 2026. **Baseline:** [`2eaada857ced`](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS/commit/2eaada857cedaca0e9d2969197d9265d9c2a0ea5). This records the inventory and repository-relative link pass. Full semantic, external and field acceptance remain open.

| Scope | Files |
|---|---:|
| Tracked files in repository | 680 |
| Markdown in repository | 194 |
| Generated Markdown in dist | 50 |
| Historical Markdown in legacy | 6 |
| Other Markdown | 138 |
| Additional root license/citation files | 2 |

## Maintained-source inventory by group

| Group | Markdown files |
|---|---:|
| `.github` | 2 |
| `docs` | 7 |
| `docs/free-api-integration` | 30 |
| `docs/free-finance-futures` | 27 |
| `docs/futures-market-improvements` | 13 |
| `docs/futures-only-roadmap` | 41 |
| `docs/ict-lab` | 1 |
| `docs/ui-ux-feature-improvements` | 11 |
| `integrations` | 1 |
| `root` | 5 |

## Findings and remaining work

- Root README, security/community, architecture, API, futures, ICT, UI and release documentation improvements are proposed in separate pull requests. Review their diffs and checks independently before accepting combined coverage.
- A Markdown parser checked repository-relative destinations and Markdown anchors in all 138 maintained files at the pinned baseline. The scan checked 696 relative references and found one broken BEA report path. The proposed #218 change repairs it. The combined documentation overlay checked 794 relative references across 140 maintained files and found none broken.
- 46 of the 50 tracked Markdown files under `dist/` match the corresponding source blobs. Four tracked copies differ. The ledger identifies their canonical sources. Rebuild the artifact from source for release verification.
- Four README SVGs parsed as XML, the citation file passed the CFF 1.2.0 JSON schema, and the exact ICT watch URL check confirmed all 100 supplied variants. Browser rendering, third-party availability and file-by-file claim verification are separate gates.
- The public About description at this baseline is `Finance Intelligence OS`, homepage is configured, and topics are empty. GitHub settings are separate from file commits; this record does not apply them.

## Remaining acceptance

- [x] Inventory every tracked Markdown path and scan maintained relative paths and Markdown anchors.
- [ ] Verify remaining file-level technical and financial claims, commands and external targets.
- [ ] Validate relative paths, anchors, external links, exact media URLs and diagrams.
- [ ] Recheck the combined diff after independent PRs merge; resolve overlaps and update the inventory.
- [ ] Run existing build, tests, quality workflow and route parity checks; record actual results.
- [ ] Verify repository About settings and social preview separately.

Do not manually edit generated output, alter the MIT license, remove educational resources, change production settings, or publish a new release merely to complete this documentation audit.

## File-level ledger

Paths are recorded against the pinned main tree. A link check covers repository-relative Markdown links and anchors. External URLs and live route behavior require separate evidence.

| File | Evidence |
|---|---|
| `.github/ISSUE_TEMPLATE/public-ui.md` | PR diff reviewed and repository-relative links checked |
| `.github/PULL_REQUEST_TEMPLATE.md` | PR diff reviewed and repository-relative links checked |
| `CHANGELOG.md` | PR diff reviewed and repository-relative links checked |
| `CONTRIBUTING.md` | PR diff reviewed and repository-relative links checked |
| `dist/docs/ARCHITECTURE.md` | Generated, source matches `docs/ARCHITECTURE.md` |
| `dist/docs/BUILD-REPORT.md` | Generated, source matches `docs/BUILD-REPORT.md` |
| `dist/docs/ENVIRONMENT.md` | Generated, tracked copy differs from source `docs/ENVIRONMENT.md` |
| `dist/docs/FINANCE_INTELLIGENCE_OS_COMPLETE_MASTER_REQUIREMENTS.md` | Generated, source matches `docs/FINANCE_INTELLIGENCE_OS_COMPLETE_MASTER_REQUIREMENTS.md` |
| `dist/docs/futures-only-roadmap/00-PROJECT-CHARTER-AND-EXECUTION-RULES.md` | Generated, source matches `docs/futures-only-roadmap/00-PROJECT-CHARTER-AND-EXECUTION-RULES.md` |
| `dist/docs/futures-only-roadmap/01-PART-0-BASELINE-AUDIT-AND-SCOPE-CLEANUP.md` | Generated, source matches `docs/futures-only-roadmap/01-PART-0-BASELINE-AUDIT-AND-SCOPE-CLEANUP.md` |
| `dist/docs/futures-only-roadmap/02-PART-1-PREMIUM-UI-AND-INFORMATION-ARCHITECTURE.md` | Generated, source matches `docs/futures-only-roadmap/02-PART-1-PREMIUM-UI-AND-INFORMATION-ARCHITECTURE.md` |
| `dist/docs/futures-only-roadmap/03-PART-2-COMPLETE-ICT-ACADEMY.md` | Generated, source matches `docs/futures-only-roadmap/03-PART-2-COMPLETE-ICT-ACADEMY.md` |
| `dist/docs/futures-only-roadmap/04-PART-3-FUTURES-CONTRACT-INTELLIGENCE.md` | Generated, source matches `docs/futures-only-roadmap/04-PART-3-FUTURES-CONTRACT-INTELLIGENCE.md` |
| `dist/docs/futures-only-roadmap/05-PART-4-SESSION-ENGINE-AND-ECONOMIC-CALENDAR.md` | Generated, source matches `docs/futures-only-roadmap/05-PART-4-SESSION-ENGINE-AND-ECONOMIC-CALENDAR.md` |
| `dist/docs/futures-only-roadmap/06-PART-5-FUTURES-NEWS-AND-DATA-GATEWAY.md` | Generated, source matches `docs/futures-only-roadmap/06-PART-5-FUTURES-NEWS-AND-DATA-GATEWAY.md` |
| `dist/docs/futures-only-roadmap/07-PART-6-VOLUME-OPEN-INTEREST-AND-COT.md` | Generated, source matches `docs/futures-only-roadmap/07-PART-6-VOLUME-OPEN-INTEREST-AND-COT.md` |
| `dist/docs/futures-only-roadmap/08-PART-7-STRATEGY-LAB-AND-ICT-BACKTESTING.md` | Generated, source matches `docs/futures-only-roadmap/08-PART-7-STRATEGY-LAB-AND-ICT-BACKTESTING.md` |
| `dist/docs/futures-only-roadmap/09-PART-8-RISK-AND-PROP-FIRM-INTELLIGENCE.md` | Generated, source matches `docs/futures-only-roadmap/09-PART-8-RISK-AND-PROP-FIRM-INTELLIGENCE.md` |
| `dist/docs/futures-only-roadmap/10-PART-9-JOURNAL-AND-PRIVATE-WORKSPACE.md` | Generated, source matches `docs/futures-only-roadmap/10-PART-9-JOURNAL-AND-PRIVATE-WORKSPACE.md` |
| `dist/docs/futures-only-roadmap/11-PRODUCTION-QA-SECURITY-AND-RELEASE.md` | Generated, source matches `docs/futures-only-roadmap/11-PRODUCTION-QA-SECURITY-AND-RELEASE.md` |
| `dist/docs/futures-only-roadmap/12-DATA-PROVIDER-REGISTER-AND-LICENSING.md` | Generated, source matches `docs/futures-only-roadmap/12-DATA-PROVIDER-REGISTER-AND-LICENSING.md` |
| `dist/docs/futures-only-roadmap/13-CHATGPT-EXECUTION-PROMPTS-AND-HANDOFF.md` | Generated, source matches `docs/futures-only-roadmap/13-CHATGPT-EXECUTION-PROMPTS-AND-HANDOFF.md` |
| `dist/docs/futures-only-roadmap/14-PDF-TO-PRODUCT-TRACEABILITY.md` | Generated, source matches `docs/futures-only-roadmap/14-PDF-TO-PRODUCT-TRACEABILITY.md` |
| `dist/docs/futures-only-roadmap/15-PART-0-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/15-PART-0-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/16-PART-1-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/16-PART-1-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/17-PART-2-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/17-PART-2-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/18-PART-3-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/18-PART-3-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/19-PART-4-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/19-PART-4-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/20-PART-5-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/20-PART-5-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/21-PART-6-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/21-PART-6-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/22-PART-7-MODEL-RULE-CARDS.md` | Generated, source matches `docs/futures-only-roadmap/22-PART-7-MODEL-RULE-CARDS.md` |
| `dist/docs/futures-only-roadmap/23-PART-7-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/23-PART-7-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/24-PART-8-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/24-PART-8-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/25-PART-9-EXECUTION-REPORT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/25-PART-9-EXECUTION-REPORT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/26-PRODUCTION-IMPLEMENTATION-AND-SITE-AUDIT-2026-11-19.md` | Generated, source matches `docs/futures-only-roadmap/26-PRODUCTION-IMPLEMENTATION-AND-SITE-AUDIT-2026-11-19.md` |
| `dist/docs/futures-only-roadmap/27-IMPLEMENTATION-STATUS-AND-REMAINING-WORK-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/27-IMPLEMENTATION-STATUS-AND-REMAINING-WORK-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/28-PART-4-CENTRAL-BANK-CALENDAR-EXPANSION-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/28-PART-4-CENTRAL-BANK-CALENDAR-EXPANSION-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/29-PART-2-ACADEMY-VIDEO-VERIFICATION-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/29-PART-2-ACADEMY-VIDEO-VERIFICATION-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/30-PART-3-CONTRACT-LIFECYCLE-REGISTRY-UPDATE-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/30-PART-3-CONTRACT-LIFECYCLE-REGISTRY-UPDATE-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/31-PART-2-ACADEMY-SILVER-BULLET-VIDEO-UPDATE-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/31-PART-2-ACADEMY-SILVER-BULLET-VIDEO-UPDATE-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/32-PART-4-BEA-RELEASE-CALENDAR-UPDATE-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/32-PART-4-BEA-RELEASE-CALENDAR-UPDATE-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/33-PART-2-ACADEMY-LIQUIDITY-VIDEO-UPDATE-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/33-PART-2-ACADEMY-LIQUIDITY-VIDEO-UPDATE-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/34-PART-3-LICENSE-GATED-CONTRACT-LIFECYCLE-IMPORT-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/34-PART-3-LICENSE-GATED-CONTRACT-LIFECYCLE-IMPORT-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/35-PART-2-ACADEMY-VIDEO-MAPPING-UPDATES-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/35-PART-2-ACADEMY-VIDEO-MAPPING-UPDATES-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/36-PART-4-WORKER-SCHEDULE-DIAGNOSTICS-2026-11-20.md` | Generated, source matches `docs/futures-only-roadmap/36-PART-4-WORKER-SCHEDULE-DIAGNOSTICS-2026-11-20.md` |
| `dist/docs/futures-only-roadmap/37-PART-4-WORKER-DEPLOYMENT-AND-LIVE-CHECK-2026-11-21.md` | Generated, source matches `docs/futures-only-roadmap/37-PART-4-WORKER-DEPLOYMENT-AND-LIVE-CHECK-2026-11-21.md` |
| `dist/docs/futures-only-roadmap/38-PART-4-CALENDAR-SOURCE-RECOVERY-STAGED-2026-11-21.md` | Generated, source matches `docs/futures-only-roadmap/38-PART-4-CALENDAR-SOURCE-RECOVERY-STAGED-2026-11-21.md` |
| `dist/docs/futures-only-roadmap/PART-0-BASELINE-AUDIT-AND-ROUTE-MAP.md` | Generated, source matches `docs/futures-only-roadmap/PART-0-BASELINE-AUDIT-AND-ROUTE-MAP.md` |
| `dist/docs/futures-only-roadmap/README.md` | Generated, tracked copy differs from source `docs/futures-only-roadmap/README.md` |
| `dist/docs/IMPLEMENTATION.md` | Generated, source matches `docs/IMPLEMENTATION.md` |
| `dist/docs/RELEASE-CHECKLIST.md` | Generated, tracked copy differs from source `docs/RELEASE-CHECKLIST.md` |
| `dist/docs/RELEASE-NOTES-v1.1.0.md` | Generated, source matches `docs/RELEASE-NOTES-v1.1.0.md` |
| `dist/README.md` | Generated, tracked copy differs from source `README.md` |
| `dist/SECURITY.md` | Generated, source matches `SECURITY.md` |
| `docs/ARCHITECTURE.md` | PR diff reviewed and repository-relative links checked |
| `docs/BUILD-REPORT.md` | Repository-relative links and Markdown anchors checked |
| `docs/ENVIRONMENT.md` | Repository-relative links and Markdown anchors checked |
| `docs/FINANCE_INTELLIGENCE_OS_COMPLETE_MASTER_REQUIREMENTS.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/delivery/23-SECURITY-AND-DATA-COMPLIANCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/delivery/24-TESTING-AND-QUALITY-ASSURANCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/delivery/25-DEPLOYMENT-AND-LIVE-VERIFICATION.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/delivery/26-IMPLEMENTATION-SEQUENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/foundation/00-REPOSITORY-AUDIT.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/foundation/01-PROVIDER-REGISTRY-AND-LICENSING.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/foundation/02-DATA-ARCHITECTURE-AND-API-GATEWAY.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/foundation/03-API-KEYS-AND-AUTHENTICATION.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/foundation/04-DATABASE-AND-DATA-CONTRACTS.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/markets/05-OVERVIEW-AND-FUTURES-DESK.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/markets/06-TRADINGVIEW-CHARTS-AND-WIDGETS.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/markets/07-MARKETS-AND-CONTRACT-INTELLIGENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/markets/08-VOLUME-OI-AND-MARKET-DATA.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/MASTER-IMPLEMENTATION-ROADMAP.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/platform/18-DATA-HEALTH-AND-SOURCE-DIRECTORY.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/platform/19-INTEGRATION-SETUP-AND-ADMIN.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/platform/20-SCHEDULING-CACHING-AND-FREE-LIMITS.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/platform/21-HISTORICAL-DATA-AND-STRATEGY-LAB.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/platform/22-UI-UX-AND-NAVIGATION.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/README.md` | PR diff reviewed and repository-relative links checked |
| `docs/free-api-integration/research/09-ECONOMIC-CALENDAR.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/10-FUTURES-NEWS-AND-RSS.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/11-US-MACRO-INTELLIGENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/12-TREASURY-AND-FED-INTELLIGENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/13-ENERGY-INTELLIGENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/14-GLOBAL-MACRO-AND-LIQUIDITY.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/15-CFTC-COT-AND-POSITIONING.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/16-AGRICULTURE-INTELLIGENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-api-integration/research/17-REPORTS-AND-PUBLICATIONS.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/00-executive-summary.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/01-free-only-scope.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/02-repository-audit.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/03-existing-api-inventory.md` | PR diff reviewed and repository-relative links checked |
| `docs/free-finance-futures/04-public-apis-research.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/05-no-key-public-apis.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/06-free-api-key-providers.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/07-non-api-data-sources.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/08-traditional-futures-data.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/09-crypto-futures-data.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/10-macro-economic-data.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/11-cot-positioning.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/12-financial-news-sec.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/13-youtube-academy.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/14-open-source-libraries.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/15-free-infrastructure-architecture.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/16-api-provider-selection-matrix.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/17-website-integration-map.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/18-data-architecture-and-caching.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/19-security-licensing-compliance.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/20-free-tier-limits-and-capacity.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/21-implementation-roadmap.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/22-testing-and-acceptance.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/23-files-to-modify.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/24-risks-and-open-questions.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/25-sources-and-references.md` | Repository-relative links and Markdown anchors checked |
| `docs/free-finance-futures/README.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/01-current-state-audit.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/02-public-site-and-terminal-migration.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/03-ict-curriculum-and-video-catalog.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/04-academy-and-entry-model-crosswalk.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/05-lesson-and-practice-specifications.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/06-futures-backlog-and-build-order.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/07-acceptance-and-release-plan.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/08-public-ui-and-repository-presentation.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/09-repository-review-and-findings.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/10-ict-editorial-import-and-learning-paths.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/11-official-ict-scope-and-mentor-resources.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/12-ict-video-gap-register-and-public-ux.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-market-improvements/README.md` | PR diff reviewed and repository-relative links checked |
| `docs/futures-only-roadmap/00-PROJECT-CHARTER-AND-EXECUTION-RULES.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/01-PART-0-BASELINE-AUDIT-AND-SCOPE-CLEANUP.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/02-PART-1-PREMIUM-UI-AND-INFORMATION-ARCHITECTURE.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/03-PART-2-COMPLETE-ICT-ACADEMY.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/04-PART-3-FUTURES-CONTRACT-INTELLIGENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/05-PART-4-SESSION-ENGINE-AND-ECONOMIC-CALENDAR.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/06-PART-5-FUTURES-NEWS-AND-DATA-GATEWAY.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/07-PART-6-VOLUME-OPEN-INTEREST-AND-COT.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/08-PART-7-STRATEGY-LAB-AND-ICT-BACKTESTING.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/09-PART-8-RISK-AND-PROP-FIRM-INTELLIGENCE.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/10-PART-9-JOURNAL-AND-PRIVATE-WORKSPACE.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/11-PRODUCTION-QA-SECURITY-AND-RELEASE.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/12-DATA-PROVIDER-REGISTER-AND-LICENSING.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/13-CHATGPT-EXECUTION-PROMPTS-AND-HANDOFF.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/14-PDF-TO-PRODUCT-TRACEABILITY.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/15-PART-0-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/16-PART-1-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/17-PART-2-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/18-PART-3-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/19-PART-4-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/20-PART-5-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/21-PART-6-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/22-PART-7-MODEL-RULE-CARDS.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/23-PART-7-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/24-PART-8-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/25-PART-9-EXECUTION-REPORT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/26-PRODUCTION-IMPLEMENTATION-AND-SITE-AUDIT-2026-11-19.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/27-IMPLEMENTATION-STATUS-AND-REMAINING-WORK-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/28-PART-4-CENTRAL-BANK-CALENDAR-EXPANSION-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/29-PART-2-ACADEMY-VIDEO-VERIFICATION-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/30-PART-3-CONTRACT-LIFECYCLE-REGISTRY-UPDATE-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/31-PART-2-ACADEMY-SILVER-BULLET-VIDEO-UPDATE-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/32-PART-4-BEA-RELEASE-CALENDAR-UPDATE-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/33-PART-2-ACADEMY-LIQUIDITY-VIDEO-UPDATE-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/34-PART-3-LICENSE-GATED-CONTRACT-LIFECYCLE-IMPORT-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/35-PART-2-ACADEMY-VIDEO-MAPPING-UPDATES-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/36-PART-4-WORKER-SCHEDULE-DIAGNOSTICS-2026-11-20.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/37-PART-4-WORKER-DEPLOYMENT-AND-LIVE-CHECK-2026-11-21.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/38-PART-4-CALENDAR-SOURCE-RECOVERY-STAGED-2026-11-21.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/PART-0-BASELINE-AUDIT-AND-ROUTE-MAP.md` | Repository-relative links and Markdown anchors checked |
| `docs/futures-only-roadmap/README.md` | One broken relative path on main, corrected in #218 |
| `docs/ict-lab/implementation.md` | PR diff reviewed and repository-relative links checked |
| `docs/IMPLEMENTATION.md` | Repository-relative links and Markdown anchors checked |
| `docs/RELEASE-CHECKLIST.md` | PR diff reviewed and repository-relative links checked |
| `docs/RELEASE-NOTES-v1.1.0.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/00-audit-baseline.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/delivery/08-consolidation-and-migration.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/delivery/09-execution-and-acceptance.md` | PR diff reviewed and repository-relative links checked |
| `docs/ui-ux-feature-improvements/foundation/01-shell-css-and-accessibility.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/learning/05-learning-and-models.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/learning/06-practice-and-media.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/public/02-home-and-search.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/public/03-markets-charts-and-sessions.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/public/04-research-and-provider-states.md` | Repository-relative links and Markdown anchors checked |
| `docs/ui-ux-feature-improvements/README.md` | PR diff reviewed and repository-relative links checked |
| `docs/ui-ux-feature-improvements/workspace/07-tools-and-account.md` | Repository-relative links and Markdown anchors checked |
| `GITHUB-UPLOAD-GUIDE.md` | PR diff reviewed and repository-relative links checked |
| `integrations/builder/README.md` | Repository-relative links and Markdown anchors checked |
| `legacy/previous-markdown/Finance_Intelligence_Master_Directory.md` | Historical archive |
| `legacy/previous-markdown/Finance_Intelligence_OS_Expanded_Global_Directory.md` | Historical archive |
| `legacy/previous-markdown/Finance_Intelligence_OS_Global_Market_Cockpit.md` | Historical archive |
| `legacy/previous-markdown/Finance_Intelligence_OS_News_and_Market_Movement.md` | Historical archive |
| `legacy/previous-markdown/Finance_Intelligence_OS_Ultimate_Global_Directory.md` | Historical archive |
| `legacy/previous-markdown/ICT_Futures_Intelligence_OS_Technical_Audit_3_0.md` | Historical archive |
| `README.md` | PR diff reviewed and repository-relative links checked |
| `SECURITY.md` | PR diff reviewed and repository-relative links checked |
| `docs/README.md` | Added by #219; repository-relative links checked |
| `docs/DOCUMENTATION-AUDIT.md` | Added by #219; repository-relative links checked |

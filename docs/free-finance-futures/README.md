# Free Finance and Futures Research Handbook

This handbook organizes the 28 November 2026 (IST) WHIZZ444 FREE API research for Finance Intelligence OS. It guides future decisions under a ₹0 additional subscription budget and preserves the [existing free-data implementation records](../free-api-integration/README.md).

## Reading order

Start with the executive summary, scope, repository audit and existing API inventory. Then read the provider research and matrix, the infrastructure and website mapping, security and capacity, followed by roadmap and acceptance.

| Document | Topic |
|---|---|
| [00](00-executive-summary.md) | Executive summary |
| [01](01-free-only-scope.md) | Free-only scope |
| [02](02-repository-audit.md) | Repository audit |
| [03](03-existing-api-inventory.md) | Existing API inventory |
| [04](04-public-apis-research.md) | Public APIs research |
| [05](05-no-key-public-apis.md) | No-key public APIs |
| [06](06-free-api-key-providers.md) | Free API key providers |
| [07](07-non-api-data-sources.md) | Non-API data sources |
| [08](08-traditional-futures-data.md) | Traditional futures data |
| [09](09-crypto-futures-data.md) | Crypto futures data |
| [10](10-macro-economic-data.md) | Macro economic data |
| [11](11-cot-positioning.md) | COT positioning |
| [12](12-financial-news-sec.md) | Financial news and SEC |
| [13](13-youtube-academy.md) | YouTube and Academy |
| [14](14-open-source-libraries.md) | Open-source libraries |
| [15](15-free-infrastructure-architecture.md) | Free infrastructure architecture |
| [16](16-api-provider-selection-matrix.md) | API provider selection matrix |
| [17](17-website-integration-map.md) | Website integration map |
| [18](18-data-architecture-and-caching.md) | Data architecture and caching |
| [19](19-security-licensing-compliance.md) | Security, licensing and compliance |
| [20](20-free-tier-limits-and-capacity.md) | Free-tier limits and capacity |
| [21](21-implementation-roadmap.md) | Implementation roadmap |
| [22](22-testing-and-acceptance.md) | Testing and acceptance |
| [23](23-files-to-modify.md) | Files to modify |
| [24](24-risks-and-open-questions.md) | Risks and open questions |
| [25](25-sources-and-references.md) | Sources and references |

## Coding-agent entry point

Supply this directory together with a checkout of WHIZZ444YT/WHIZZ444-YT-OS. Read this table, implement one slice per reviewed PR, and run its acceptance checks before moving to the next slice. The commands, routes, data fields and file owners below are included in the handbook. References support verification of current terms and provider behavior.

| Order | Build slice | Read next | Visible result on the live site |
|---|---|---|---|
| 0 | Verify frontend commit, Worker version, DB migration and RLS | [02](02-repository-audit.md), [22](22-testing-and-acceptance.md) | Data Health distinguishes deployed readiness from source presence |
| 1 | Establish shared contracts, cache and capability state | [03](03-existing-api-inventory.md), [18](18-data-architecture-and-caching.md), [19](19-security-licensing-compliance.md) | Timestamp, source and status beside every widget |
| 2 | Verify existing CFTC, macro, news and schedules | [05](05-no-key-public-apis.md), [08](08-traditional-futures-data.md), [10](10-macro-economic-data.md), [11](11-cot-positioning.md), [12](12-financial-news-sec.md) | Research renders on Futures Desk, Calendar, Macro, News and Positioning |
| 3 | Add SEC filing cards and supported video playback | [12](12-financial-news-sec.md), [13](13-youtube-academy.md) | Filings and videos viewable within Reports and Academy |
| 4 | Add native approved/user-data charts, then an approved crypto venue | [14](14-open-source-libraries.md), [09](09-crypto-futures-data.md) | Charts and a distinct Crypto Futures view |
| 5 | Run release acceptance and incrementally activate | [17](17-website-integration-map.md), [21](21-implementation-roadmap.md), [22](22-testing-and-acceptance.md), [24](24-risks-and-open-questions.md) | Live URL and evidence for each released slice |

Copy this brief into an agent: **Implement the next approved slice in the order above. Inspect the listed source owners in the current checkout, extend the existing handlers and page shell, add the required fixtures and smoke checks, and open a PR. Report exact live or preview URLs, the frontend SHA, the Worker version, the page states observed, and any remaining owner gate.** An unapproved integration can ship its explicitly disabled state and fixtures. Enable data only after the matching rights, credentials and runtime evidence are recorded. In-site data, charts and permitted playback are primary experiences. External links serve attribution and provider-blocked fallback.

## Research status and limitations

Source inspection covered [WHIZZ444 YT OS](https://github.com/WHIZZ444YT/WHIZZ444-YT-OS) and [Public APIs](https://github.com/public-apis/public-apis). The [production acceptance record](../free-api-integration/delivery/27-FINAL-ACCEPTANCE-CHECKLIST.md) distinguishes frontend evidence from unverified Worker and database rollout. Live CME redistribution, venue rights and regional crypto connectivity remain gated. Vercel Hobby is personal, non-commercial. No paid API, subscription, card-backed trial or paid hosting upgrade is in scope.

## Maintenance

Date new findings and distinguish source code, historical evidence, currently observed runtime and planned work. Keep source URLs and dataset-specific rights with findings. Update the topical owner document and cross-link related material. Keep implementation and deployment history in the existing free-data documentation.

## Related documents

[Executive summary](00-executive-summary.md) · [Repository audit](02-repository-audit.md) · [API provider selection matrix](16-api-provider-selection-matrix.md) · [Implementation roadmap](21-implementation-roadmap.md) · [Testing and acceptance](22-testing-and-acceptance.md)
